const { query, transaction } = require('../config/db');
const { buildTicketNumber } = require('../utils/ticketNumber');

const ticketSelect = `
  SELECT t.*, e.EmployeeName, e.Email, c.CategoryName, s.SubCategoryName,
         p.PriorityName, p.ResponseSLAHours, p.ResolutionSLAHours, st.StatusName,
         assignee.EmployeeName AS AssignedToName,
         CAST(COALESCE(w.IsApprovalRequired, 0) AS BIT) AS IsApprovalRequired,
         f.FeedbackID, f.Rating AS FeedbackRating, f.Comments AS FeedbackComments, f.SubmittedDate AS FeedbackDate
  FROM Tickets t
  JOIN Employees e ON e.EmployeeID = t.EmployeeID
  JOIN Categories c ON c.CategoryID = t.CategoryID
  JOIN SubCategories s ON s.SubCategoryID = t.SubCategoryID
  JOIN Priorities p ON p.PriorityID = t.PriorityID
  JOIN TicketStatus st ON st.StatusID = t.StatusID
  LEFT JOIN Employees assignee ON assignee.EmployeeID = t.AssignedTo
  LEFT JOIN WorkflowAssignment w ON w.CategoryID = t.CategoryID
    AND w.SubCategoryID = t.SubCategoryID AND w.IsActive = 1
  LEFT JOIN Feedback f ON f.TicketID = t.TicketID
`;

async function nextSequenceForYear(year, conn) {
  const sql = `SELECT MAX(TRY_CAST(SUBSTRING(TicketNumber, 9, 6) AS INT)) AS maxSeq
               FROM Tickets WHERE TicketNumber LIKE :prefix`;
  const [rows] = await conn.execute(sql, { prefix: `HR-${year}-%` });
  return (rows[0].maxSeq || 0) + 1;
}

async function createTicket(data, history) {
  return transaction(async (conn) => {
    const sequence = await nextSequenceForYear(new Date().getFullYear(), conn);
    const ticketNumber = buildTicketNumber(sequence);
    const [result] = await conn.execute(
      `INSERT INTO Tickets(TicketNumber, EmployeeID, CategoryID, SubCategoryID, PriorityID, Subject, Description,
        AssignedTo, StatusID, ResponseDue, ResolutionDue)
       OUTPUT INSERTED.TicketID AS insertId
       VALUES(:ticketNumber, :employeeId, :categoryId, :subCategoryId, :priorityId, :subject, :description,
        :assignedTo, :statusId, :responseDue, :resolutionDue)`,
      { ...data, ticketNumber }
    );
    const ticketId = result.insertId;
    await conn.execute(
      `INSERT INTO TicketHistory(TicketID, OldStatus, NewStatus, ChangedBy, Remarks)
       VALUES(:ticketId, NULL, :statusId, :changedBy, :remarks)`,
      { ticketId, statusId: data.statusId, changedBy: history.changedBy, remarks: history.remarks }
    );
    return { ticketId, ticketNumber };
  });
}

async function findById(ticketId) {
  const rows = await query(`${ticketSelect} WHERE t.TicketID = :ticketId`, { ticketId });
  return rows[0] || null;
}

async function findByNumber(ticketNumber) {
  const rows = await query(`${ticketSelect} WHERE t.TicketNumber = :ticketNumber`, { ticketNumber });
  return rows[0] || null;
}

async function canUserAccess(ticketId, employeeId, roleId) {
  const rows = await query(
    `SELECT TOP 1 1 AS HasAccess
     FROM Tickets t
     WHERE t.TicketID = :ticketId
       AND (
         t.AssignedTo = :employeeId
         OR EXISTS (
           SELECT 1 FROM WorkflowAssignment w
           WHERE w.CategoryID = t.CategoryID
             AND w.SubCategoryID = t.SubCategoryID
             AND w.IsActive = 1
             AND (
               w.AssignedEmployeeID = :employeeId
               OR (w.AssignedEmployeeID IS NULL AND w.AssignedRoleID = :roleId)
               OR w.EscalationEmployeeID = :employeeId
               OR (w.EscalationEmployeeID IS NULL AND w.EscalationRoleID = :roleId)
               OR w.EscalationEmployeeID2 = :employeeId
               OR (w.EscalationEmployeeID2 IS NULL AND w.EscalationRoleID2 = :roleId)
             )
         )
         OR EXISTS (
           SELECT 1 FROM Escalations x
           WHERE x.TicketID = t.TicketID AND x.EscalatedTo = :employeeId
         )
       )`,
    { ticketId, employeeId, roleId }
  );
  return Boolean(rows[0]);
}

async function list(filters) {
  const where = [];
  const params = { ...filters, search: `%${filters.search || ''}%` };
  if (filters.employeeId) where.push('t.EmployeeID = :employeeId');
  if (filters.assignedTo) where.push('t.AssignedTo = :assignedTo');
  if (filters.assignedQueueEmployeeId) {
    where.push(`(
      t.AssignedTo = :assignedQueueEmployeeId
      OR EXISTS (
        SELECT 1 FROM Escalations aq
        WHERE aq.TicketID = t.TicketID AND aq.EscalatedTo = :assignedQueueEmployeeId
      )
    )`);
  }
  if (filters.hasEscalation) {
    where.push(`EXISTS (
      SELECT 1 FROM Escalations eq
      WHERE eq.TicketID = t.TicketID
        AND (:escalationEmployeeId IS NULL OR eq.EscalatedTo = :escalationEmployeeId)
    )`);
  }
  if (filters.visibilityEmployeeId) {
    where.push(`(
      t.AssignedTo = :visibilityEmployeeId
      OR EXISTS (
        SELECT 1 FROM WorkflowAssignment vw
        WHERE vw.CategoryID = t.CategoryID AND vw.SubCategoryID = t.SubCategoryID AND vw.IsActive = 1
          AND (vw.AssignedEmployeeID = :visibilityEmployeeId
            OR (vw.AssignedEmployeeID IS NULL AND vw.AssignedRoleID = :visibilityRoleId)
            OR vw.EscalationEmployeeID = :visibilityEmployeeId
            OR (vw.EscalationEmployeeID IS NULL AND vw.EscalationRoleID = :visibilityRoleId)
            OR vw.EscalationEmployeeID2 = :visibilityEmployeeId
            OR (vw.EscalationEmployeeID2 IS NULL AND vw.EscalationRoleID2 = :visibilityRoleId))
      )
      OR EXISTS (SELECT 1 FROM Escalations vx WHERE vx.TicketID = t.TicketID AND vx.EscalatedTo = :visibilityEmployeeId)
    )`);
  }
  if (filters.statusId) where.push('t.StatusID = :statusId');
  if (filters.categoryId) where.push('t.CategoryID = :categoryId');
  if (filters.priorityId) where.push('t.PriorityID = :priorityId');
  if (filters.fromDate) where.push('CAST(t.CreatedDate AS DATE) >= :fromDate');
  if (filters.toDate) where.push('CAST(t.CreatedDate AS DATE) <= :toDate');
  if (filters.search) where.push('(t.TicketNumber LIKE :search OR t.Subject LIKE :search OR t.EmployeeID LIKE :search OR e.EmployeeName LIKE :search)');

  if (filters.slaFilter === 'nearBreach') {
    where.push("t.ResolutionDue > GETDATE() AND t.ResolutionDue <= DATEADD(MINUTE, 120, GETDATE()) AND st.StatusName NOT IN ('Resolved', 'Closed')");
  } else if (filters.slaFilter === 'breached') {
    where.push("t.ResolutionDue < GETDATE() AND st.StatusName NOT IN ('Resolved', 'Closed')");
  } else if (filters.slaFilter === 'compliant') {
    where.push("t.ResolutionDue >= GETDATE() AND st.StatusName NOT IN ('Resolved', 'Closed')");
  } else if (filters.slaFilter === 'closestBreach') {
    where.push("st.StatusName NOT IN ('Resolved', 'Closed')");
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  let sortSql = `ORDER BY t.${filters.sortBy || 'CreatedDate'} ${filters.sortOrder || 'DESC'}`;
  if (filters.slaFilter === 'nearBreach' || filters.slaFilter === 'closestBreach') {
    sortSql = `ORDER BY t.ResolutionDue ASC, t.CreatedDate DESC`;
  } else if (filters.sortBy === 'ResolutionDue') {
    sortSql = `ORDER BY t.ResolutionDue ${filters.sortOrder || 'ASC'}, t.CreatedDate DESC`;
  }

  const rows = await query(
    `${ticketSelect} ${whereSql} ${sortSql} OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
    params
  );
  const count = await query(
    `SELECT COUNT(*) total FROM Tickets t JOIN Employees e ON e.EmployeeID = t.EmployeeID JOIN TicketStatus st ON st.StatusID = t.StatusID ${whereSql}`,
    params
  );
  return { rows, total: count[0].total };
}

async function updateStatus({ ticketId, newStatusId, changedBy, remarks, assignedTo = undefined }) {
  return transaction(async (conn) => {
    const [existingRows] = await conn.execute('SELECT * FROM Tickets WITH (UPDLOCK, ROWLOCK) WHERE TicketID = :ticketId', { ticketId });
    const ticket = existingRows[0];
    const updateParts = ['StatusID = :newStatusId'];
    if (assignedTo !== undefined) updateParts.push('AssignedTo = :assignedTo');
    if ([2, 3].includes(Number(newStatusId))) updateParts.push('FirstResponseDate = COALESCE(FirstResponseDate, GETDATE())');
    if (Number(newStatusId) === 5) updateParts.push('ResolvedDate = GETDATE()');
    if (Number(newStatusId) === 6) updateParts.push('ClosedDate = GETDATE()');
    if (Number(newStatusId) === 7) updateParts.push('ClosedDate = NULL, ResolvedDate = NULL');
    await conn.execute(`UPDATE Tickets SET ${updateParts.join(', ')} WHERE TicketID = :ticketId`, {
      ticketId, newStatusId, assignedTo
    });
    await conn.execute(
      `INSERT INTO TicketHistory(TicketID, OldStatus, NewStatus, ChangedBy, Remarks)
       VALUES(:ticketId, :oldStatus, :newStatus, :changedBy, :remarks)`,
      { ticketId, oldStatus: ticket.StatusID, newStatus: newStatusId, changedBy, remarks }
    );
  });
}

async function addAttachment(file) {
  await query(
    `INSERT INTO TicketAttachments(TicketID, FileName, OriginalName, MimeType, FileSize, FilePath, UploadedBy)
     VALUES(:ticketId, :fileName, :originalName, :mimeType, :fileSize, :filePath, :uploadedBy)`,
    file
  );
}

async function attachments(ticketId) {
  return query(
    `SELECT a.*, r.RoleName AS UploadedByRole, e.EmployeeName AS UploadedByName
     FROM TicketAttachments a
     LEFT JOIN Employees e ON e.EmployeeID = a.UploadedBy
     LEFT JOIN Roles r ON r.RoleID = e.RoleID
     WHERE a.TicketID = :ticketId
     ORDER BY a.UploadedDate DESC`,
    { ticketId }
  );
}

async function attachmentById(ticketId, attachmentId) {
  const rows = await query(
    'SELECT * FROM TicketAttachments WHERE TicketID = :ticketId AND AttachmentID = :attachmentId',
    { ticketId, attachmentId }
  );
  return rows[0] || null;
}

async function history(ticketId) {
  return query(
    `SELECT h.*, os.StatusName OldStatusName, ns.StatusName NewStatusName, e.EmployeeName ChangedByName
     FROM TicketHistory h
     LEFT JOIN TicketStatus os ON os.StatusID = h.OldStatus
     LEFT JOIN TicketStatus ns ON ns.StatusID = h.NewStatus
     LEFT JOIN Employees e ON e.EmployeeID = h.ChangedBy
     WHERE h.TicketID = :ticketId ORDER BY h.ChangedDate DESC`,
    { ticketId }
  );
}

async function historyCount(ticketId) {
  const rows = await query('SELECT COUNT(*) AS total FROM TicketHistory WHERE TicketID = :ticketId', { ticketId });
  return Number(rows[0]?.total || 0);
}

async function addEscalation({ ticketId, level, escalatedTo, reason }) {
  const result = await query(
    `INSERT INTO Escalations(TicketID, EscalationLevel, EscalatedTo, Reason)
     SELECT :ticketId, :level, :escalatedTo, :reason
     WHERE NOT EXISTS (
       SELECT 1 FROM Escalations WITH (UPDLOCK, HOLDLOCK)
       WHERE TicketID = :ticketId AND EscalationLevel = :level
     )`,
    { ticketId, level, escalatedTo, reason }
  );
  return Number(result.rowsAffected?.[0] || 0) > 0;
}

async function slaCandidates(warningMinutes) {
  return query(
    `SELECT t.*, level1.EscalationDate AS Level1EscalationDate
     FROM Tickets t
     OUTER APPLY (
       SELECT TOP 1 e.EscalationDate
       FROM Escalations e
       WHERE e.TicketID = t.TicketID AND e.EscalationLevel = 1
       ORDER BY e.EscalationDate ASC
     ) level1
     WHERE t.StatusID NOT IN (5,6)
       AND t.ResolutionDue IS NOT NULL
       AND (
         (t.ResolutionDue <= GETDATE() AND t.SLABreached = 0)
         OR
         (t.ResolutionDue > GETDATE() AND t.ResolutionDue <= DATEADD(MINUTE, :warningMinutes, GETDATE()) AND t.SlaWarningSent = 0)
         OR
         (t.SLABreached = 1
           AND level1.EscalationDate <= DATEADD(HOUR, -5, GETDATE())
           AND NOT EXISTS (
             SELECT 1 FROM Escalations e2
             WHERE e2.TicketID = t.TicketID AND e2.EscalationLevel = 2
           ))
       )`,
    { warningMinutes }
  );
}

async function markSlaBreached(ticketId) {
  await query('UPDATE Tickets SET SLABreached = 1 WHERE TicketID = :ticketId', { ticketId });
}

async function markSlaWarningSent(ticketId) {
  await query('UPDATE Tickets SET SlaWarningSent = 1 WHERE TicketID = :ticketId', { ticketId });
}

async function resolvedForAutoClose(hours) {
  return query(
    `SELECT * FROM Tickets WHERE StatusID = 5 AND ResolvedDate <= DATEADD(HOUR, -:hours, GETDATE())`,
    { hours }
  );
}

async function requestClose(ticketId, changedBy, remarks) {
  return transaction(async (conn) => {
    await conn.execute('UPDATE Tickets SET CloseApprovalPending = 1, CloseApproved = 0 WHERE TicketID = :ticketId', { ticketId });
    await conn.execute(
      `INSERT INTO TicketHistory(TicketID, OldStatus, NewStatus, ChangedBy, Remarks)
       VALUES(:ticketId, NULL, NULL, :changedBy, :remarks)`,
      { ticketId, changedBy, remarks }
    );
  });
}

async function approveClose(ticketId, changedBy, remarks) {
  return transaction(async (conn) => {
    await conn.execute('UPDATE Tickets SET CloseApproved = 1, CloseApprovalPending = 0 WHERE TicketID = :ticketId', { ticketId });
    await conn.execute(
      `INSERT INTO TicketHistory(TicketID, OldStatus, NewStatus, ChangedBy, Remarks)
       VALUES(:ticketId, NULL, NULL, :changedBy, :remarks)`,
      { ticketId, changedBy, remarks }
    );
  });
}

module.exports = {
  nextSequenceForYear, createTicket, findById, findByNumber, canUserAccess, list, updateStatus,
  addAttachment, attachments, attachmentById, history, historyCount, addEscalation, slaCandidates, markSlaBreached, resolvedForAutoClose,
  requestClose, approveClose, markSlaWarningSent
};
