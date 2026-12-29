const dayjs = require('dayjs');
const env = require('../config/env');
const masterRepository = require('../repositories/masterRepository');
const ticketRepository = require('../repositories/ticketRepository');
const employeeRepository = require('../repositories/employeeRepository');
const notificationService = require('./notificationService');
const auditService = require('./auditService');

function calculateDueDates(priority, baseDate = new Date()) {
  return {
    responseDue: dayjs(baseDate).add(priority.ResponseSLAHours, 'hour').toDate(),
    resolutionDue: dayjs(baseDate).add(priority.ResolutionSLAHours, 'hour').toDate()
  };
}

async function resolveEscalationTarget(employeeId, roleId) {
  if (employeeId) {
    const employee = await employeeRepository.findById(employeeId);
    if (employee?.IsActive) return employee;
  }
  if (roleId) {
    const available = await employeeRepository.findAvailableByRole(roleId);
    if (available?.EmployeeID) {
      return employeeRepository.findById(available.EmployeeID);
    }
  }
  return null;
}

function buildEscalationNotifications(ticket, escUser, level) {
  // Only notify people directly related to the ticket: the requester,
  // the current assignee (if any), and the single escalation target.
  const notifyTargets = new Set([ticket.EmployeeID]);
  if (ticket.AssignedTo) notifyTargets.add(ticket.AssignedTo);
  notifyTargets.add(escUser.EmployeeID);

  return Array.from(notifyTargets).map((targetId) => ({
    ticketId: ticket.TicketID,
    employeeId: targetId,
    type: 'SLA_BREACH',
    text: targetId === escUser.EmployeeID
      ? `Ticket ${ticket.TicketNumber} has breached resolution SLA. It is now escalated (Level ${level}) to you.`
      : `Ticket ${ticket.TicketNumber} has breached resolution SLA. It has been escalated (Level ${level}) to ${escUser.EmployeeName}.`
  }));
}

async function processSlaWarningsAndBreaches() {
  const warningMinutes = Number(await masterRepository.configValue('SLA_WARNING_MINUTES', env.sla.warningMinutes));
  const tickets = await ticketRepository.slaCandidates(warningMinutes);
  for (const ticket of tickets) {
    const overdue = dayjs(ticket.ResolutionDue).isBefore(dayjs());
    if (overdue) {
      const isInitialBreach = !ticket.SLABreached;
      const isLevel2Due = Boolean(ticket.SLABreached && ticket.Level1EscalationDate);
      if (isInitialBreach) {
        await ticketRepository.markSlaBreached(ticket.TicketID);
      }

      let escUser = null;
      let escUser2 = null;
      try {
        const { query } = require('../config/db');
        const mappingRows = await query(`
          SELECT EscalationRoleID, EscalationEmployeeID, EscalationRoleID2, EscalationEmployeeID2
          FROM WorkflowAssignment
          WHERE CategoryID = :categoryId AND SubCategoryID = :subCategoryId AND IsActive = 1
        `, {
          categoryId: ticket.CategoryID,
          subCategoryId: ticket.SubCategoryID
        });
        const mapping = mappingRows[0];
        if (mapping) {
          escUser = await resolveEscalationTarget(mapping.EscalationEmployeeID, mapping.EscalationRoleID);
          escUser2 = await resolveEscalationTarget(mapping.EscalationEmployeeID2, mapping.EscalationRoleID2);
        }
      } catch (err) {
        console.error('Failed to resolve escalation targets:', err);
      }

      if (isInitialBreach && escUser) {
        const level1Created = await ticketRepository.addEscalation({
          ticketId: ticket.TicketID,
          level: 1,
          escalatedTo: escUser.EmployeeID,
          reason: 'Resolution SLA breached (Level 1)'
        });
        if (!level1Created) continue;

        await notificationService.notifyMany(buildEscalationNotifications(ticket, escUser, 1));
      }

      if (isLevel2Due && escUser2) {
        const level2Created = await ticketRepository.addEscalation({
          ticketId: ticket.TicketID,
          level: 2,
          escalatedTo: escUser2.EmployeeID,
          reason: 'Resolution SLA breached (Level 2)'
        });
        if (!level2Created) continue;

        await notificationService.notifyMany(buildEscalationNotifications(ticket, escUser2, 2));
      }
      if (isInitialBreach) {
        await auditService.record('SYSTEM', 'SLA breached', 'Tickets', ticket.TicketID, { ticketNumber: ticket.TicketNumber });
      } else if (isLevel2Due && escUser2) {
        await auditService.record('SYSTEM', 'SLA escalated to Level 2', 'Tickets', ticket.TicketID, { ticketNumber: ticket.TicketNumber });
      }
    } else {
      await ticketRepository.markSlaWarningSent(ticket.TicketID);
      await notificationService.notifyMany([
        {
          ticketId: ticket.TicketID,
          employeeId: ticket.EmployeeID,
          type: 'SLA_WARNING',
          text: `Ticket ${ticket.TicketNumber} is approaching resolution SLA.`
        },
        ticket.AssignedTo && {
          ticketId: ticket.TicketID,
          employeeId: ticket.AssignedTo,
          type: 'SLA_WARNING',
          text: `Ticket ${ticket.TicketNumber} is approaching resolution SLA. Please take immediate action.`
        }
      ]);
    }
  }
  return tickets.length;
}

async function autoCloseResolvedTickets() {
  const hours = Number(await masterRepository.configValue('AUTO_CLOSE_HOURS', env.sla.autoCloseHours));
  const closeStatusId = await masterRepository.statusId('Closed');
  const tickets = await ticketRepository.resolvedForAutoClose(hours);
  for (const ticket of tickets) {
    await ticketRepository.updateStatus({
      ticketId: ticket.TicketID,
      newStatusId: closeStatusId,
      changedBy: 'SYSTEM',
      remarks: `Auto-closed after ${hours} hours in Resolved status`
    });
    await notificationService.notify({
      ticketId: ticket.TicketID,
      employeeId: ticket.EmployeeID,
      type: 'AUTO_CLOSED',
      text: `Ticket ${ticket.TicketNumber} has been auto-closed.`
    });
    try {
      await notificationService.sendCsatRatingMail(ticket.TicketID);
    } catch (err) {
      console.error('Failed to send CSAT email:', err);
    }
  }
  return tickets.length;
}

module.exports = { calculateDueDates, processSlaWarningsAndBreaches, autoCloseResolvedTickets };
