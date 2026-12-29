const dayjs = require('dayjs');
const { query } = require('../config/db');

const VALID_PERIODS = new Set(['all', 'year', 'month', 'week', 'day']);

function normalizePeriod(period) {
  const value = String(period || 'all').trim().toLowerCase();
  return VALID_PERIODS.has(value) ? value : 'all';
}

function periodClause(period, alias = 't') {
  switch (period) {
    case 'day':
      return `CAST(${alias}.CreatedDate AS DATE) = CAST(GETDATE() AS DATE)`;
    case 'week':
      return `${alias}.CreatedDate >= DATEADD(DAY, -6, CAST(GETDATE() AS DATE))`;
    case 'month':
      return `YEAR(${alias}.CreatedDate) = YEAR(GETDATE()) AND MONTH(${alias}.CreatedDate) = MONTH(GETDATE())`;
    case 'year':
      return `YEAR(${alias}.CreatedDate) = YEAR(GETDATE())`;
    default:
      return null;
  }
}

function toBucketMap(rows) {
  const map = new Map();
  for (const row of rows || []) {
    const key = String(row.bucketKey);
    map.set(key, {
      total: Number(row.total || 0),
      resolved: Number(row.resolved || 0),
      pending: Number(row.pending || 0)
    });
  }
  return map;
}

function buildTrendSeries(rows, keysWithLabels) {
  const map = toBucketMap(rows);
  return keysWithLabels.map(({ key, label }) => {
    const found = map.get(key) || { total: 0, resolved: 0, pending: 0 };
    return { key, label, ...found };
  });
}

async function fetchTrends(baseWhereSql, params) {
  const dayStart = dayjs().subtract(13, 'day').format('YYYY-MM-DD');
  const dayWhere = baseWhereSql
    ? `${baseWhereSql} AND t.CreatedDate >= DATEADD(DAY, -13, CAST(GETDATE() AS DATE))`
    : 'WHERE t.CreatedDate >= DATEADD(DAY, -13, CAST(GETDATE() AS DATE))';

  const dayRows = await query(
    `SELECT CONVERT(VARCHAR(10), CAST(t.CreatedDate AS DATE), 23) AS bucketKey,
            COUNT(*) AS total,
            SUM(CASE WHEN st.StatusName IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved,
            SUM(CASE WHEN st.StatusName NOT IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS pending
     FROM Tickets t JOIN TicketStatus st ON st.StatusID = t.StatusID
     ${dayWhere}
     GROUP BY CAST(t.CreatedDate AS DATE)
     ORDER BY CAST(t.CreatedDate AS DATE) ASC`,
    params
  );

  // Day 0 in SQL Server (1900-01-01) is a Monday, so DATEDIFF(DAY, 0, d) % 7 is
  // locale-independent regardless of @@DATEFIRST.
  const weekWhere = baseWhereSql
    ? `${baseWhereSql} AND t.CreatedDate >= DATEADD(DAY, -(DATEDIFF(DAY, 0, GETDATE()) % 7) - 77, CAST(GETDATE() AS DATE))`
    : 'WHERE t.CreatedDate >= DATEADD(DAY, -(DATEDIFF(DAY, 0, GETDATE()) % 7) - 77, CAST(GETDATE() AS DATE))';

  const weekRows = await query(
    `SELECT CONVERT(VARCHAR(10), DATEADD(DAY, -(DATEDIFF(DAY, 0, t.CreatedDate) % 7), CAST(t.CreatedDate AS DATE)), 23) AS bucketKey,
            COUNT(*) AS total,
            SUM(CASE WHEN st.StatusName IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved,
            SUM(CASE WHEN st.StatusName NOT IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS pending
     FROM Tickets t JOIN TicketStatus st ON st.StatusID = t.StatusID
     ${weekWhere}
     GROUP BY DATEADD(DAY, -(DATEDIFF(DAY, 0, t.CreatedDate) % 7), CAST(t.CreatedDate AS DATE))
     ORDER BY bucketKey ASC`,
    params
  );

  const monthWhere = baseWhereSql
    ? `${baseWhereSql} AND t.CreatedDate >= DATEADD(MONTH, -11, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))`
    : 'WHERE t.CreatedDate >= DATEADD(MONTH, -11, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))';

  const monthRows = await query(
    `SELECT CONVERT(VARCHAR(7), DATEFROMPARTS(YEAR(t.CreatedDate), MONTH(t.CreatedDate), 1), 23) AS bucketKey,
            COUNT(*) AS total,
            SUM(CASE WHEN st.StatusName IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved,
            SUM(CASE WHEN st.StatusName NOT IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS pending
     FROM Tickets t JOIN TicketStatus st ON st.StatusID = t.StatusID
     ${monthWhere}
     GROUP BY YEAR(t.CreatedDate), MONTH(t.CreatedDate)
     ORDER BY YEAR(t.CreatedDate) ASC, MONTH(t.CreatedDate) ASC`,
    params
  );

  const yearWhere = baseWhereSql
    ? `${baseWhereSql} AND YEAR(t.CreatedDate) >= YEAR(GETDATE()) - 4`
    : 'WHERE YEAR(t.CreatedDate) >= YEAR(GETDATE()) - 4';

  const yearRows = await query(
    `SELECT CAST(YEAR(t.CreatedDate) AS VARCHAR(4)) AS bucketKey,
            COUNT(*) AS total,
            SUM(CASE WHEN st.StatusName IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved,
            SUM(CASE WHEN st.StatusName NOT IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS pending
     FROM Tickets t JOIN TicketStatus st ON st.StatusID = t.StatusID
     ${yearWhere}
     GROUP BY YEAR(t.CreatedDate)
     ORDER BY YEAR(t.CreatedDate) ASC`,
    params
  );

  const dayKeys = Array.from({ length: 14 }, (_, idx) => {
    const d = dayjs(dayStart).add(idx, 'day');
    return { key: d.format('YYYY-MM-DD'), label: d.format('DD MMM') };
  });

  const todayDow = dayjs().day(); // 0=Sun..6=Sat
  const daysSinceMonday = (todayDow + 6) % 7;
  const currentWeekMonday = dayjs().startOf('day').subtract(daysSinceMonday, 'day');
  const weekKeys = Array.from({ length: 12 }, (_, idx) => {
    const start = currentWeekMonday.subtract(11 - idx, 'week');
    return { key: start.format('YYYY-MM-DD'), label: start.format('DD MMM') };
  });

  const currentMonth = dayjs().startOf('month');
  const monthKeys = Array.from({ length: 12 }, (_, idx) => {
    const m = currentMonth.subtract(11 - idx, 'month');
    return { key: m.format('YYYY-MM'), label: m.format('MMM YY') };
  });

  const currentYear = dayjs().year();
  const yearKeys = Array.from({ length: 5 }, (_, idx) => {
    const y = String(currentYear - 4 + idx);
    return { key: y, label: y };
  });

  return {
    day: buildTrendSeries(dayRows, dayKeys),
    week: buildTrendSeries(weekRows, weekKeys),
    month: buildTrendSeries(monthRows, monthKeys),
    year: buildTrendSeries(yearRows, yearKeys)
  };
}

async function metrics(filters = {}) {
  const period = normalizePeriod(filters.period);
  const baseWhere = [];
  const params = { ...filters };
  delete params.period;

  if (filters.employeeId) baseWhere.push('t.EmployeeID = :employeeId');
  if (filters.assignedTo) baseWhere.push('t.AssignedTo = :assignedTo');
  if (filters.visibilityEmployeeId) {
    baseWhere.push(`(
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
  const baseWhereSql = baseWhere.length ? `WHERE ${baseWhere.join(' AND ')}` : '';

  const where = [...baseWhere];
  const dateFilter = periodClause(period, 't');
  if (dateFilter) where.push(dateFilter);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [counts] = await query(
    `SELECT COUNT(*) AS [total],
      SUM(CASE WHEN st.StatusName = 'Open' THEN 1 ELSE 0 END) AS [open],
      SUM(CASE WHEN st.StatusName = 'Assigned' THEN 1 ELSE 0 END) AS [assigned],
      SUM(CASE WHEN st.StatusName = 'In Progress' THEN 1 ELSE 0 END) AS [inProgress],
      SUM(CASE WHEN st.StatusName = 'Resolved' THEN 1 ELSE 0 END) AS [resolved],
      SUM(CASE WHEN st.StatusName = 'Closed' THEN 1 ELSE 0 END) AS [closed],
      SUM(CASE WHEN st.StatusName = 'Reopened' THEN 1 ELSE 0 END) AS [reopened],
      SUM(CASE WHEN t.ResolutionDue < GETDATE() AND st.StatusName NOT IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS [overdue],
      SUM(CASE WHEN CAST(t.CreatedDate AS DATE) = CAST(GETDATE() AS DATE) OR CAST(t.ResolutionDue AS DATE) = CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS [today],
      SUM(CASE WHEN t.ResolutionDue > GETDATE() AND t.ResolutionDue <= DATEADD(MINUTE, 60, GETDATE()) AND st.StatusName NOT IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS [nearBreach],
      ROUND(100.0 * SUM(CASE WHEN t.SLABreached = 0 THEN 1 ELSE 0 END) / NULLIF(COUNT(*),0), 2) AS [slaCompliance]
     FROM Tickets t JOIN TicketStatus st ON st.StatusID = t.StatusID ${whereSql}`,
    params
  );

  const categoryDistribution = await query(
    `SELECT c.CategoryName, COUNT(*) total
     FROM Tickets t JOIN Categories c ON c.CategoryID=t.CategoryID ${whereSql}
     GROUP BY c.CategoryName ORDER BY total DESC`,
    params
  );

  const priorityDistribution = await query(
    `SELECT p.PriorityName, COUNT(*) total
     FROM Tickets t JOIN Priorities p ON p.PriorityID=t.PriorityID ${whereSql}
     GROUP BY p.PriorityName ORDER BY total DESC`,
    params
  );

  const statusDistribution = await query(
    `SELECT st.StatusName, COUNT(*) total
     FROM Tickets t JOIN TicketStatus st ON st.StatusID=t.StatusID ${whereSql}
     GROUP BY st.StatusName ORDER BY total DESC`,
    params
  );

  const csatBreakdown = await query(
    `SELECT f.Rating, COUNT(*) total
     FROM Feedback f JOIN Tickets t ON t.TicketID=f.TicketID ${whereSql}
     GROUP BY f.Rating ORDER BY f.Rating DESC`,
    params
  );

  const [csat] = await query(
    `SELECT COUNT(f.FeedbackID) responses, ROUND(AVG(CAST(f.Rating AS FLOAT)), 2) averageRating
     FROM Feedback f JOIN Tickets t ON t.TicketID=f.TicketID ${whereSql}`,
    params
  );

  const recentTickets = await query(
    `SELECT TOP 8 t.TicketID, t.TicketNumber, t.Subject, t.CreatedDate,
            c.CategoryName, st.StatusName, p.PriorityName, e.EmployeeName
     FROM Tickets t
     JOIN Categories c ON c.CategoryID = t.CategoryID
     JOIN TicketStatus st ON st.StatusID = t.StatusID
     JOIN Priorities p ON p.PriorityID = t.PriorityID
     JOIN Employees e ON e.EmployeeID = t.EmployeeID ${whereSql}
     ORDER BY t.CreatedDate DESC`,
    params
  );

  const trends = await fetchTrends(baseWhereSql, params);

  const [executivesCount] = await query(
    `SELECT COUNT(DISTINCT e.EmployeeID) AS count FROM Employees e WHERE e.RoleID = 2 AND e.IsActive = 1`
  );
  const [employeesCount] = await query(
    `SELECT COUNT(*) AS count FROM Employees WHERE IsActive = 1`
  );
  const [auditCount] = await query(
    `SELECT COUNT(*) AS count FROM AuditLog WHERE ActionDate >= DATEADD(DAY, -30, GETDATE())`
  );
  const [loginCount] = await query(
    `SELECT COUNT(*) AS count FROM AuditLog WHERE ActionPerformed = 'User Logged In' AND ActionDate >= DATEADD(DAY, -30, GETDATE())`
  );
  const [rolesCount] = await query('SELECT COUNT(*) AS count FROM Roles');
  const [workflowCount] = await query('SELECT COUNT(*) AS count FROM WorkflowAssignment WHERE IsActive = 1');
  const [notificationCount] = await query(
    `SELECT COUNT(*) AS count FROM Notifications WHERE SentDate >= DATEADD(DAY, -30, GETDATE())`
  );
  const [escalationsCount] = await query(
    `SELECT COUNT(DISTINCT e.TicketID) AS count
     FROM Escalations e
     JOIN Tickets t ON t.TicketID = e.TicketID
     JOIN TicketStatus st ON st.StatusID = t.StatusID
     ${baseWhereSql ? `${baseWhereSql} AND` : 'WHERE'} st.StatusName NOT IN ('Resolved', 'Closed')`,
    params
  );

  const formattedCounts = {};
  if (counts) {
    for (const key in counts) {
      formattedCounts[key] = counts[key] === null ? 0 : Number(counts[key]);
    }
  }

  return {
    period,
    counts: formattedCounts,
    categoryDistribution: categoryDistribution || [],
    priorityDistribution: priorityDistribution || [],
    statusDistribution: statusDistribution || [],
    csatBreakdown: csatBreakdown || [],
    recentTickets: recentTickets || [],
    trends,
    csat: csat || {},
    executivesCount: executivesCount?.count || 0,
    employeesCount: employeesCount?.count || 0,
    auditCount: auditCount?.count || 0,
    loginCount: loginCount?.count || 0,
    rolesCount: rolesCount?.count || 0,
    workflowCount: workflowCount?.count || 0,
    notificationCount: notificationCount?.count || 0,
    escalationsCount: escalationsCount?.count || 0
  };
}

module.exports = { metrics, normalizePeriod };
