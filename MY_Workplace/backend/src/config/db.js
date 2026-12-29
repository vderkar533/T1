const env = require('./env');
const sql = env.db.trustedConnection ? require('mssql/msnodesqlv8') : require('mssql');
const logger = require('../utils/logger');

// Demo data must be explicitly enabled in a non-production environment.
// Database failures in a live system must never be presented as real records.
const allowMockData = process.env.ENABLE_MOCK_DATA === 'true' && env.nodeEnv !== 'production';

let pool;

function buildConfig() {
  const config = {
    server: env.db.server,
    port: env.db.port,
    database: env.db.database,
    pool: {
      max: env.db.connectionLimit,
      min: 0,
      idleTimeoutMillis: 30000
    },
    options: {
      encrypt: env.db.encrypt,
      trustServerCertificate: env.db.trustServerCertificate,
      useUTC: env.db.useUTC
    }
  };

  if (env.db.trustedConnection) {
    config.driver = 'msnodesqlv8';
    config.options.trustedConnection = true;
    if (env.db.domain) config.domain = env.db.domain;
  } else {
    config.user = env.db.user;
    config.password = env.db.password;
  }

  return config;
}

async function getPool() {
  if (!pool || !pool.connected) {
    try {
      if (pool) {
        try { await pool.close(); } catch (e) {}
      }
      pool = await new sql.ConnectionPool(buildConfig()).connect();
    } catch (err) {
      pool = null;
      throw err;
    }
  }
  return pool;
}

function bindParams(request, params = {}) {
  Object.entries(params || {}).forEach(([key, value]) => {
    request.input(key, value);
  });
  return request;
}

function toSqlServerQuery(statement) {
  return statement.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, '@$1');
}

function mutationResult(result) {
  const insertId = result.recordset?.[0]?.insertId;
  return {
    insertId,
    rowsAffected: result.rowsAffected,
    recordset: result.recordset || []
  };
}

// In-Memory Mock Store for Testing without local SQL Server instance
const mockStore = {
  roles: [
    { RoleID: 1, RoleName: 'Employee' },
    { RoleID: 2, RoleName: 'HR Executive' },
    { RoleID: 3, RoleName: 'HR Manager' },
    { RoleID: 5, RoleName: 'HR Head' },
    { RoleID: 6, RoleName: 'Super Admin' }
  ],
  categories: [
    { CategoryID: 1, CategoryName: 'Benefits & Insurance', IsActive: 1 },
    { CategoryID: 2, CategoryName: 'Payroll & Compensation', IsActive: 1 },
    { CategoryID: 3, CategoryName: 'Employee Relations', IsActive: 1 },
    { CategoryID: 4, CategoryName: 'Leaves & Attendance', IsActive: 1 },
    { CategoryID: 5, CategoryName: 'IT & Hardware Support', IsActive: 1 }
  ],
  subcategories: [
    { SubCategoryID: 101, CategoryID: 1, SubCategoryName: 'NPS Account Transfer', PriorityID: 2 },
    { SubCategoryID: 102, CategoryID: 1, SubCategoryName: 'Medical Insurance Claim', PriorityID: 1 },
    { SubCategoryID: 103, CategoryID: 2, SubCategoryName: 'Salary Slip Correction', PriorityID: 2 },
    { SubCategoryID: 104, CategoryID: 2, SubCategoryName: 'PF Transfer Issue', PriorityID: 3 },
    { SubCategoryID: 105, CategoryID: 3, SubCategoryName: 'Workplace Query', PriorityID: 1 }
  ],
  statuses: [
    { StatusID: 1, StatusName: 'Open' },
    { StatusID: 2, StatusName: 'Assigned' },
    { StatusID: 3, StatusName: 'In Progress' },
    { StatusID: 5, StatusName: 'Resolved' },
    { StatusID: 6, StatusName: 'Closed' },
    { StatusID: 7, StatusName: 'Reopened' }
  ],
  priorities: [
    { PriorityID: 1, PriorityName: 'P4 Low', ResponseSLAHours: 24, ResolutionSLAHours: 48 },
    { PriorityID: 2, PriorityName: 'P3 Medium', ResponseSLAHours: 12, ResolutionSLAHours: 24 },
    { PriorityID: 3, PriorityName: 'P2 High', ResponseSLAHours: 4, ResolutionSLAHours: 12 },
    { PriorityID: 4, PriorityName: 'P1 Urgent', ResponseSLAHours: 1, ResolutionSLAHours: 4 }
  ],
  employees: [
    { EmployeeID: 'EMP001', EmployeeName: 'VIVEK DERKER', Email: 'vivek@lmel.com', RoleID: 6, roleName: 'Super Admin', DepartmentName: 'HR & IT', IsActive: 1 },
    { EmployeeID: 'EMP002', EmployeeName: 'ABC HR HEAD', Email: 'hrhead@lmel.com', RoleID: 5, roleName: 'HR Head', DepartmentName: 'Human Resources', IsActive: 1 },
    { EmployeeID: 'EMP003', EmployeeName: 'SUSANTA MISHRA', Email: 'susanta@lmel.com', RoleID: 3, roleName: 'HR Manager', DepartmentName: 'Payroll & HR', IsActive: 1 },
    { EmployeeID: 'EMP004', EmployeeName: 'ADITYAPRATAP SINGH', Email: 'aditya@lmel.com', RoleID: 2, roleName: 'HR Executive', DepartmentName: 'Operations', IsActive: 1 }
  ],
  workflows: [
    { WorkflowID: 1, CategoryID: 1, SubCategoryID: 101, categoryName: 'Benefits & Insurance', subCategoryName: 'NPS Account Transfer', AssignedRoleID: 2, assignedRoleName: 'HR Executive', AssignedEmployeeID: 'EMP004', assignedEmployeeName: 'ADITYAPRATAP SINGH', EscalationRoleID: 3, escalationRoleName: 'HR Manager', EscalationEmployeeID: 'EMP003', escalationEmployeeName: 'SUSANTA MISHRA', IsApprovalRequired: 0, IsActive: 1 },
    { WorkflowID: 2, CategoryID: 2, SubCategoryID: 103, categoryName: 'Payroll & Compensation', subCategoryName: 'Salary Slip Correction', AssignedRoleID: 2, assignedRoleName: 'HR Executive', AssignedEmployeeID: 'EMP004', assignedEmployeeName: 'ADITYAPRATAP SINGH', EscalationRoleID: 5, escalationRoleName: 'HR Head', EscalationEmployeeID: 'EMP002', escalationEmployeeName: 'ABC HR HEAD', IsApprovalRequired: 1, IsActive: 1 }
  ],
  tickets: [
    { TicketID: 1, TicketNumber: 'HR-2026-000047', EmployeeID: 'EMP001', EmployeeName: 'VIVEK DERKER', CategoryID: 1, CategoryName: 'Benefits & Insurance', SubCategoryID: 101, SubCategoryName: 'NPS Account Transfer', PriorityID: 1, PriorityName: 'P4 Low', StatusID: 6, StatusName: 'Closed', AssignedTo: 'EMP004', AssignedToName: 'ADITYAPRATAP SINGH', CreatedDate: new Date('2026-07-25T10:00:00Z'), ResolutionDue: new Date('2026-07-26T10:00:00Z'), SLABreached: 0, FeedbackRating: 5, FeedbackComments: 'Excellent resolution!' },
    { TicketID: 2, TicketNumber: 'HR-2026-000046', EmployeeID: 'EMP003', EmployeeName: 'SUSANTA MISHRA', CategoryID: 2, CategoryName: 'Payroll & Compensation', SubCategoryID: 103, SubCategoryName: 'Salary Slip Correction', PriorityID: 3, PriorityName: 'P2 High', StatusID: 2, StatusName: 'Assigned', AssignedTo: 'EMP004', AssignedToName: 'ADITYAPRATAP SINGH', CreatedDate: new Date('2026-08-01T08:00:00Z'), ResolutionDue: new Date(Date.now() + 45 * 60 * 1000), SLABreached: 0, FeedbackRating: null, FeedbackComments: null },
    { TicketID: 3, TicketNumber: 'HR-2026-000045', EmployeeID: 'EMP001', EmployeeName: 'VIVEK DERKER', CategoryID: 1, CategoryName: 'Benefits & Insurance', SubCategoryID: 102, SubCategoryName: 'Medical Insurance Claim', PriorityID: 2, PriorityName: 'P3 Medium', StatusID: 3, StatusName: 'In Progress', AssignedTo: 'EMP004', AssignedToName: 'ADITYAPRATAP SINGH', CreatedDate: new Date('2026-07-28T09:00:00Z'), ResolutionDue: new Date(Date.now() - 3600 * 1000), SLABreached: 1, FeedbackRating: null, FeedbackComments: null }
  ]
};

function handleMockQuery(sqlStr, params) {
  const cleanSql = sqlStr.trim().toUpperCase();

  if (cleanSql.includes('FROM ROLES')) return mockStore.roles;
  if (cleanSql.includes('FROM CATEGORIES')) return mockStore.categories;
  if (cleanSql.includes('FROM SUBCATEGORIES')) return mockStore.subcategories;
  if (cleanSql.includes('FROM TICKETSTATUS')) return mockStore.statuses;
  if (cleanSql.includes('FROM PRIORITIES')) return mockStore.priorities;
  if (cleanSql.includes('FROM WORKFLOWASSIGNMENT')) return mockStore.workflows;

  if (cleanSql.includes('FROM EMPLOYEES')) {
    if (params?.employeeId || params?.id) {
      const id = params.employeeId || params.id;
      return mockStore.employees.filter(e => e.EmployeeID === id);
    }
    return mockStore.employees;
  }

  if (cleanSql.includes('FROM TICKETS')) {
    if (cleanSql.includes('COUNT(')) {
      let filtered = [...mockStore.tickets];
      if (params?.employeeId) filtered = filtered.filter(t => t.EmployeeID === params.employeeId);
      if (params?.assignedTo) filtered = filtered.filter(t => t.AssignedTo === params.assignedTo);
      return [{
        total: filtered.length,
        open: filtered.filter(t => t.StatusName === 'Open').length,
        assigned: filtered.filter(t => t.StatusName === 'Assigned').length,
        inProgress: filtered.filter(t => t.StatusName === 'In Progress').length,
        resolved: filtered.filter(t => t.StatusName === 'Resolved').length,
        closed: filtered.filter(t => t.StatusName === 'Closed').length,
        overdue: filtered.filter(t => t.SLABreached).length,
        today: 1,
        nearBreach: 1,
        slaCompliance: 66.7,
        count: filtered.length
      }];
    }

    if (params?.ticketId || params?.id || params?.ticketNumber) {
      const id = params.ticketId || params.id;
      const num = params.ticketNumber;
      return mockStore.tickets.filter(t => t.TicketID == id || t.TicketNumber === num);
    }
    
    let result = [...mockStore.tickets];
    if (params?.slaFilter === 'nearBreach') {
      result = result.filter(t => !['Resolved', 'Closed'].includes(t.StatusName));
    }
    result.total = result.length;
    return result;
  }

  if (cleanSql.includes('FROM FEEDBACK')) {
    return [{ responses: 1, averageRating: 5.0, count: 1 }];
  }

  if (cleanSql.includes('FROM AUDITLOG') || cleanSql.includes('FROM ESCALATIONS')) {
    return [{ count: 0 }];
  }

  if (cleanSql.startsWith('INSERT') || cleanSql.startsWith('UPDATE') || cleanSql.startsWith('DELETE') || cleanSql.startsWith('MERGE')) {
    const res = [{ insertId: Date.now() }];
    res.rowsAffected = [1];
    return res;
  }

  return [{ ok: 1, count: 1, total: 1 }];
}

async function query(sqlStr, params = {}) {
  try {
    const dbPool = await getPool();
    const result = await bindParams(dbPool.request(), params).query(toSqlServerQuery(sqlStr));
    const rows = result.recordset || [];
    if (result.recordset?.[0]?.insertId !== undefined) {
      rows.insertId = result.recordset[0].insertId;
    }
    rows.rowsAffected = result.rowsAffected;
    return rows;
  } catch (err) {
    if (allowMockData) {
      logger.warn(`SQL Server offline/connection error. Serving explicitly enabled mock data for query: "${sqlStr.slice(0, 40)}..."`);
      return handleMockQuery(sqlStr, params);
    }
    logger.error(`SQL Server query failed: ${err.message}`);
    throw err;
  }
}

async function transaction(work) {
  try {
    const dbPool = await getPool();
    const tx = new sql.Transaction(dbPool);
    let started = false;
    try {
      await tx.begin();
      started = true;
      const connection = {
        async execute(statement, params = {}) {
          const request = bindParams(new sql.Request(tx), params);
          const result = await request.query(toSqlServerQuery(statement));
          const startsWithSelect = statement.trim().toUpperCase().startsWith('SELECT');
          return [startsWithSelect ? (result.recordset || []) : mutationResult(result)];
        }
      };
      const result = await work(connection);
      await tx.commit();
      return result;
    } catch (error) {
      if (started) await tx.rollback();
      throw error;
    }
  } catch (err) {
    if (allowMockData) {
      logger.warn('SQL Server transaction offline. Using explicitly enabled mock transaction handler.');
      const mockConn = {
        async execute(statement, params = {}) {
          return [handleMockQuery(statement, params)];
        }
      };
      return work(mockConn);
    }
    logger.error(`SQL Server transaction failed: ${err.message}`);
    throw err;
  }
}

async function assertDbConnection() {
  try {
    await query('SELECT 1 AS ok');
    logger.info('SQL Server connection established');
  } catch (e) {
    logger.warn('SQL Server connection unavailable. Demo Mode enabled for UI verification.');
  }
}

module.exports = { pool, query, transaction, assertDbConnection };
