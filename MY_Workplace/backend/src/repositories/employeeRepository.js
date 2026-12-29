const { query, transaction } = require('../config/db');

const baseSelect = `
  SELECT e.*, r.RoleName AS roleName
  FROM Employees e
  LEFT JOIN Roles r ON r.RoleID = e.RoleID
`;

async function findById(employeeId) {
  const rows = await query(`${baseSelect} WHERE e.EmployeeID = :employeeId`, { employeeId });
  return rows[0] || null;
}

async function findByEmail(email) {
  const rows = await query(`${baseSelect} WHERE e.Email = :email`, { email });
  return rows[0] || null;
}

async function findHrByEmail(email) {
  const rows = await query(
    `${baseSelect}
     WHERE LOWER(LTRIM(RTRIM(e.Email))) = LOWER(:email)
       AND e.RoleID <> 1
     ORDER BY e.IsActive DESC`,
    { email }
  );
  return rows[0] || null;
}

async function upsert(employee, { preserveExistingRole = false } = {}) {
  const params = {
    EmployeeID: employee.EmployeeID,
    EmployeeName: employee.EmployeeName,
    Email: employee.Email || null,
    Mobile: employee.Mobile || null,
    DepartmentName: employee.DepartmentName || null,
    GradeCode: employee.GradeCode || null,
    GradeTitle: employee.GradeTitle || null,
    RoleID: employee.RoleID,
    IsActive: employee.IsActive ?? true,
    PasswordHash: employee.PasswordHash || null
  };
  await query(
    `MERGE Employees AS target
     USING (SELECT :EmployeeID AS EmployeeID, :EmployeeName AS EmployeeName, :Email AS Email, :Mobile AS Mobile,
                   :DepartmentName AS DepartmentName, :GradeCode AS GradeCode, :GradeTitle AS GradeTitle,
                   :RoleID AS RoleID, :IsActive AS IsActive, :PasswordHash AS PasswordHash) AS source
       ON target.EmployeeID = source.EmployeeID
     WHEN MATCHED THEN UPDATE SET
       EmployeeName = source.EmployeeName,
       Email = source.Email,
       Mobile = source.Mobile,
       DepartmentName = source.DepartmentName,
       GradeCode = source.GradeCode,
       GradeTitle = source.GradeTitle,
       RoleID = ${preserveExistingRole ? 'COALESCE(target.RoleID, source.RoleID)' : 'source.RoleID'},
       IsActive = source.IsActive,
       PasswordHash = COALESCE(source.PasswordHash, target.PasswordHash)
     WHEN NOT MATCHED THEN
       INSERT (EmployeeID, EmployeeName, Email, Mobile, DepartmentName, GradeCode, GradeTitle, RoleID, IsActive, PasswordHash)
       VALUES (source.EmployeeID, source.EmployeeName, source.Email, source.Mobile, source.DepartmentName, source.GradeCode, source.GradeTitle, source.RoleID, source.IsActive, source.PasswordHash);`,
    params
  );
  return findById(employee.EmployeeID);
}

async function list({ search, roleId, isActive, limit = 20, offset = 0, excludeRoleIds }) {
  const safeLimit = Math.max(1, Number(limit) || 20);
  const safeOffset = Math.max(0, Number(offset) || 0);
  const params = { search: `%${search || ''}%`, roleId, isActive, limit: safeLimit, offset: safeOffset };
  const where = [];
  if (search) where.push(`(e.EmployeeName LIKE :search OR e.Email LIKE :search OR e.EmployeeID LIKE :search
    OR e.DepartmentName LIKE :search OR e.GradeCode LIKE :search OR e.GradeTitle LIKE :search OR e.Mobile LIKE :search)`);
  if (roleId) where.push('e.RoleID = :roleId');
  if (isActive !== undefined) where.push('e.IsActive = :isActive');

  if (excludeRoleIds) {
    const ids = typeof excludeRoleIds === 'string'
      ? excludeRoleIds.split(',').map(id => id.trim()).filter(Boolean)
      : Array.isArray(excludeRoleIds) ? excludeRoleIds : [];
    if (ids.length) {
      const conditions = [];
      ids.forEach((id, idx) => {
        const paramKey = `excludeRoleId_${idx}`;
        params[paramKey] = Number(id) || id;
        conditions.push(`e.RoleID != :${paramKey}`);
      });
      where.push(`(${conditions.join(' AND ')})`);
    }
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await query(`${baseSelect} ${whereSql} ORDER BY e.CreatedDate DESC OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`, params);
  const count = await query(`SELECT COUNT(*) total FROM Employees e ${whereSql}`, params);
  return { rows, total: count[0].total };
}

async function findAvailableByRole(roleId) {
  const rows = await query(
    `SELECT e.EmployeeID FROM Employees e
     WHERE e.RoleID = :roleId AND e.IsActive = 1
     ORDER BY e.EmployeeID OFFSET 0 ROWS FETCH NEXT 1 ROWS ONLY`,
    { roleId }
  );
  return rows[0] || null;
}

async function remove(employeeId) {
  await query('UPDATE Employees SET IsActive = 0 WHERE EmployeeID = :employeeId', { employeeId });
}

async function permanentlyDelete(employeeId) {
  return transaction(async (conn) => {
    await conn.execute('UPDATE dbo.workflowassignment SET AssignedEmployeeID = NULL WHERE AssignedEmployeeID = :employeeId', { employeeId });
    await conn.execute('UPDATE dbo.workflowassignment SET EscalationEmployeeID = NULL WHERE EscalationEmployeeID = :employeeId', { employeeId });
    await conn.execute('UPDATE dbo.workflowassignment SET EscalationEmployeeID2 = NULL WHERE EscalationEmployeeID2 = :employeeId', { employeeId });
    await conn.execute('DELETE FROM dbo.notifications WHERE EmployeeID = :employeeId', { employeeId });
    await conn.execute('UPDATE dbo.ticketattachments SET UploadedBy = NULL WHERE UploadedBy = :employeeId', { employeeId });
    await conn.execute('UPDATE dbo.escalations SET EscalatedTo = NULL WHERE EscalatedTo = :employeeId', { employeeId });
    await conn.execute('UPDATE dbo.tickets SET AssignedTo = NULL WHERE AssignedTo = :employeeId', { employeeId });
    await conn.execute('DELETE FROM dbo.employees WHERE EmployeeID = :employeeId', { employeeId });
  });
}

async function updatePassword(employeeId, passwordHash) {
  await query('UPDATE Employees SET PasswordHash = :passwordHash WHERE EmployeeID = :employeeId', { employeeId, passwordHash });
}

module.exports = { findById, findByEmail, findHrByEmail, upsert, list, findAvailableByRole, remove, permanentlyDelete, updatePassword };
