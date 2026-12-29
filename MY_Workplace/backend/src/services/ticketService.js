const dayjs = require('dayjs');
const masterRepository = require('../repositories/masterRepository');
const ticketRepository = require('../repositories/ticketRepository');
const employeeRepository = require('../repositories/employeeRepository');
const { AppError } = require('../utils/errors');
const slaService = require('./slaService');
const workflowService = require('./workflowService');
const notificationService = require('./notificationService');
const auditService = require('./auditService');

async function createTicket(input, user) {
  const sub = await masterRepository.getSubCategoryWithPriority(input.subCategoryId);
  if (!sub || Number(sub.CategoryID) !== Number(input.categoryId)) throw new AppError('Invalid category/subcategory combination', 400);
  const openId = await masterRepository.statusId('Open');
  const assignedId = await masterRepository.statusId('Assigned');
  const assignee = await workflowService.resolveAssignee(input.categoryId, input.subCategoryId);
  const statusId = assignee ? assignedId : openId;
  const { responseDue, resolutionDue } = slaService.calculateDueDates(sub);
  const { ticketId, ticketNumber } = await ticketRepository.createTicket({
    employeeId: user.employeeId,
    categoryId: input.categoryId,
    subCategoryId: input.subCategoryId,
    priorityId: sub.PriorityID,
    subject: input.subject,
    description: input.description || null,
    assignedTo: assignee,
    statusId,
    responseDue,
    resolutionDue
  }, { changedBy: user.employeeId, remarks: 'Ticket created' });
  const ticket = await ticketRepository.findById(ticketId);
  await auditService.record(user.employeeId, 'Ticket Created', 'Tickets', ticketId, { ticketNumber });

  const notifyTargetIds = [];
  if (assignee) {
    // Only notify the employee directly assigned to this ticket.
    notifyTargetIds.push(assignee);
  } else {
    try {
      const { query } = require('../config/db');
      const mappingRows = await query(
        'SELECT AssignedRoleID FROM WorkflowAssignment WHERE CategoryID = :categoryId AND SubCategoryID = :subCategoryId AND IsActive = 1',
        {
          categoryId: input.categoryId,
          subCategoryId: input.subCategoryId
        }
      );
      const assignedRoleId = mappingRows[0]?.AssignedRoleID || 2;
      const roleUser = await employeeRepository.findAvailableByRole(assignedRoleId);
      if (roleUser?.EmployeeID) {
        notifyTargetIds.push(roleUser.EmployeeID);
      }
    } catch (err) {
      console.error('Failed to resolve unassigned HR target:', err);
    }
  }

  const notifications = [
    { ticketId, employeeId: user.employeeId, type: 'TICKET_CREATED', text: `Ticket ${ticketNumber} has been created.` }
  ];
  for (const targetId of notifyTargetIds) {
    notifications.push({
      ticketId,
      employeeId: targetId,
      type: assignee ? 'TICKET_ASSIGNED' : 'NEW_TICKET_ALERT',
      text: assignee ? `Ticket ${ticketNumber} has been assigned to you.` : `A new ticket ${ticketNumber} has been logged in your category and requires attention.`
    });
  }
  await notificationService.notifyMany(notifications);

  return ticket;
}

async function listTickets(filters, user) {
  if (user.roleName === 'Employee') filters.employeeId = user.employeeId;
  const hasGlobalAccess = ['HR Head', 'Super Admin'].includes(user.roleName);
  if (user.roleName !== 'Employee' && !hasGlobalAccess) {
    filters.visibilityEmployeeId = user.employeeId;
    filters.visibilityRoleId = user.roleId;
  }
  // An explicit assigned queue includes tickets directly assigned to the user and
  // tickets escalated to them. The ticket remains one shared record, so actions
  // from either queue are immediately visible everywhere it is listed.
  if (filters.assignedOnly === true || filters.assignedOnly === 'true') {
    filters.assignedQueueEmployeeId = user.employeeId;
  }
  if (filters.escalationOnly === true || filters.escalationOnly === 'true') {
    filters.escalationEmployeeId = hasGlobalAccess ? null : user.employeeId;
    filters.hasEscalation = true;
  }
  delete filters.assignedOnly;
  delete filters.escalationOnly;
  return ticketRepository.list(filters);
}

async function getTicket(ticketId, user) {
  const ticket = await ticketRepository.findById(ticketId);
  if (!ticket) throw new AppError('Ticket not found', 404);
  if (user.roleName === 'Employee' && ticket.EmployeeID !== user.employeeId) throw new AppError('Forbidden', 403);
  if (!['Employee', 'HR Head', 'Super Admin'].includes(user.roleName)) {
    const allowed = await ticketRepository.canUserAccess(ticketId, user.employeeId, user.roleId);
    if (!allowed) throw new AppError('Forbidden', 403);
  }

  const attachments = await ticketRepository.attachments(ticketId);
  ticket.attachments = attachments || [];
  return ticket;
}

async function changeStatus(ticketId, { statusId, remarks }, user) {
  const ticket = await getTicket(ticketId, user);
  if (Number(statusId) === 6) { // Closed
    if (ticket.StatusName !== 'Resolved') {
      throw new AppError('Ticket must be resolved before it can be closed.', 400);
    }
  }
  await ticketRepository.updateStatus({ ticketId, newStatusId: statusId, changedBy: user.employeeId, remarks });
  const updated = await ticketRepository.findById(ticketId);

  if (Number(statusId) === 6) { // Closed
    try {
      await notificationService.sendCsatRatingMail(ticketId);
    } catch (err) {
      console.error('Failed to send CSAT email:', err);
    }
  }
  await auditService.record(user.employeeId, 'Ticket Status Updated', 'Tickets', ticketId, { from: ticket.StatusName, to: updated.StatusName });

  const isHrAction = user.roleName !== 'Employee';

  if (isHrAction) {
    // Only notify the ticket requester (not unrelated HR team members).
    await notificationService.notifyMany([
      {
        ticketId,
        employeeId: ticket.EmployeeID,
        type: 'STATUS_CHANGED',
        text: `Ticket ${ticket.TicketNumber} status changed to ${updated.StatusName}.`,
        remarks
      }
    ]);
  } else {
    // Employee action
    await notificationService.notifyMany([
      {
        ticketId,
        employeeId: ticket.EmployeeID,
        type: 'STATUS_CHANGED',
        text: `Ticket ${ticket.TicketNumber} status changed to ${updated.StatusName}.`
      },
      ticket.AssignedTo && {
        ticketId,
        employeeId: ticket.AssignedTo,
        type: 'STATUS_CHANGED',
        text: `Ticket ${ticket.TicketNumber} status changed to ${updated.StatusName}.`
      }
    ].filter(Boolean));
  }
  return updated;
}

async function reassign(ticketId, { assignedTo, remarks }, user) {
  const ticket = await getTicket(ticketId, user);
  const assigned = await employeeRepository.findById(assignedTo);
  if (!assigned) throw new AppError('Assignee not found', 404);
  const assignedStatus = await masterRepository.statusId('Assigned');
  await ticketRepository.updateStatus({ ticketId, newStatusId: assignedStatus, changedBy: user.employeeId, remarks, assignedTo });
  await auditService.record(user.employeeId, 'Ticket Reassigned', 'Tickets', ticketId, { assignedTo });

  // Only notify the ticket requester and the new assignee (not unrelated HR team members).
  await notificationService.notifyMany([
    { ticketId, employeeId: ticket.EmployeeID, type: 'TICKET_REASSIGNED', text: `Ticket ${ticket.TicketNumber} has been reassigned to ${assigned.EmployeeName}. Remarks: ${remarks || ''}` },
    { ticketId, employeeId: assignedTo, type: 'TICKET_ASSIGNED', text: `Ticket ${ticket.TicketNumber} has been assigned to you.` }
  ]);
  return ticketRepository.findById(ticketId);
}

async function reopen(ticketId, remarks, user) {
  const ticket = await getTicket(ticketId, user);
  if (ticket.StatusName !== 'Resolved') {
    throw new AppError('Only a resolved ticket that has not been closed can be reopened.', 400);
  }
  const reopenedId = await masterRepository.statusId('Reopened');
  await ticketRepository.updateStatus({ ticketId, newStatusId: reopenedId, changedBy: user.employeeId, remarks });
  await auditService.record(user.employeeId, 'Ticket Reopened', 'Tickets', ticketId, {});

  const isHrAction = user.roleName !== 'Employee';
  if (isHrAction) {
    // Only notify the ticket requester (not unrelated HR team members).
    await notificationService.notifyMany([
      { ticketId, employeeId: ticket.EmployeeID, type: 'TICKET_REOPENED', text: `Ticket ${ticket.TicketNumber} has been reopened. Remarks: ${remarks || ''}` }
    ]);
  } else {
    await notificationService.notifyMany([
      { ticketId, employeeId: ticket.EmployeeID, type: 'TICKET_REOPENED', text: `Ticket ${ticket.TicketNumber} has been reopened. Remarks: ${remarks || ''}` },
      ticket.AssignedTo && { ticketId, employeeId: ticket.AssignedTo, type: 'TICKET_REOPENED', text: `Ticket ${ticket.TicketNumber} has been reopened. Remarks: ${remarks || ''}` }
    ].filter(Boolean));
  }
  return ticketRepository.findById(ticketId);
}

async function addAttachment(ticketId, file, user) {
  if (!file) throw new AppError('Attachment file is required', 400);
  const ticket = await getTicket(ticketId, user);
  if (user.roleName === 'Employee') {
    const historyCount = await ticketRepository.historyCount(ticketId);
    if (historyCount !== 1) {
      throw new AppError('Employees can add attachments only while creating the ticket.', 403);
    }
  }
  await ticketRepository.addAttachment({
    ticketId,
    fileName: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    filePath: file.path,
    uploadedBy: user.employeeId
  });
  await auditService.record(user.employeeId, 'Attachment Uploaded', 'TicketAttachments', ticketId, { file: file.originalname });
  return ticketRepository.attachments(ticketId);
}

async function getHistory(ticketId, user) {
  await getTicket(ticketId, user);
  return ticketRepository.history(ticketId);
}

async function getAttachment(ticketId, attachmentId, user) {
  await getTicket(ticketId, user);
  const attachment = await ticketRepository.attachmentById(ticketId, attachmentId);
  if (!attachment) throw new AppError('Attachment not found', 404);
  return attachment;
}

async function requestClose(ticketId, { remarks }, user) {
  const ticket = await getTicket(ticketId, user);
  if (!ticket.IsApprovalRequired) {
    throw new AppError('This workflow does not require closure approval. Select Closed directly.', 400);
  }
  await ticketRepository.requestClose(ticketId, user.employeeId, remarks || 'Requested direct closure');
  const closureApprover = await workflowService.resolveClosureApprover(ticket.CategoryID, ticket.SubCategoryID);
  if (closureApprover) {
    await notificationService.notify({
      ticketId,
      employeeId: closureApprover.EmployeeID,
      type: 'CLOSE_APPROVAL_REQUEST',
      text: `User ${user.employeeId} has requested direct closure approval for Ticket ${ticket.TicketNumber}. Remarks: ${remarks}`,
      emailSubject: `Direct Closure Approval Request - Ticket ${ticket.TicketNumber}`
    });
  }
  return ticketRepository.findById(ticketId);
}

async function approveClose(ticketId, { remarks }, user) {
  if (!['HR Head', 'HR Manager', 'Super Admin'].includes(user.roleName)) throw new AppError('Only HR Managers, Heads, and Super Admin can approve direct closure.', 403);
  const ticket = await getTicket(ticketId, user);
  await ticketRepository.approveClose(ticketId, user.employeeId, remarks || 'Approved direct closure');

  await notificationService.notify({
    ticketId,
    employeeId: ticket.EmployeeID,
    type: 'CLOSE_APPROVAL_APPROVED',
    text: `Direct closure approval for Ticket ${ticket.TicketNumber} has been approved. You can now close the ticket.`,
    emailSubject: `Direct Closure Approved - Ticket ${ticket.TicketNumber}`
  });
  return ticketRepository.findById(ticketId);
}

module.exports = {
  createTicket, listTickets, getTicket, changeStatus, reassign, reopen,
  addAttachment, getAttachment, getHistory, requestClose, approveClose
};
