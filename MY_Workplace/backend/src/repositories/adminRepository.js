const { query } = require('../config/db');

async function createCategory(name) {
  const result = await query('INSERT INTO Categories(CategoryName) OUTPUT INSERTED.CategoryID AS insertId VALUES(:name)', { name });
  return result.insertId;
}

async function updateCategory(id, data) {
  await query('UPDATE Categories SET CategoryName = COALESCE(:name, CategoryName), IsActive = COALESCE(:isActive, IsActive) WHERE CategoryID = :id', {
    id, name: data.name || null, isActive: data.isActive
  });
}

async function createSubCategory(data) {
  const result = await query(
    'INSERT INTO SubCategories(CategoryID, SubCategoryName, PriorityID) OUTPUT INSERTED.SubCategoryID AS insertId VALUES(:categoryId, :name, :priorityId)',
    data
  );
  return result.insertId;
}

async function upsertWorkflow(data) {
  // Bind only the scalar values referenced by the MERGE statement. The workflow
  // endpoint also accepts `subCategoryIds` as an array for bulk assignment; if
  // the whole request payload is passed to mssql, the driver tries to bind that
  // unused array and fails with "Invalid string" before executing the query.
  const params = {
    categoryId: data.categoryId,
    subCategoryId: data.subCategoryId,
    assignedRoleId: data.assignedRoleId,
    assignedEmployeeId: data.assignedEmployeeId,
    escalationRoleId: data.escalationRoleId,
    escalationEmployeeId: data.escalationEmployeeId,
    escalationRoleId2: data.escalationRoleId2,
    escalationEmployeeId2: data.escalationEmployeeId2,
    isApprovalRequired: data.isApprovalRequired,
    isActive: data.isActive
  };

  await query(
    `MERGE WorkflowAssignment AS target
     USING (SELECT :categoryId AS CategoryID, :subCategoryId AS SubCategoryID,
                   :assignedRoleId AS AssignedRoleID, :assignedEmployeeId AS AssignedEmployeeID,
                   :escalationRoleId AS EscalationRoleID, :escalationEmployeeId AS EscalationEmployeeID,
                   :escalationRoleId2 AS EscalationRoleID2, :escalationEmployeeId2 AS EscalationEmployeeID2,
                   :isApprovalRequired AS IsApprovalRequired, :isActive AS IsActive) AS source
       ON target.CategoryID = source.CategoryID AND target.SubCategoryID = source.SubCategoryID
     WHEN MATCHED THEN UPDATE SET
       AssignedRoleID = source.AssignedRoleID,
       AssignedEmployeeID = source.AssignedEmployeeID,
       EscalationRoleID = source.EscalationRoleID,
       EscalationEmployeeID = source.EscalationEmployeeID,
       EscalationRoleID2 = source.EscalationRoleID2,
       EscalationEmployeeID2 = source.EscalationEmployeeID2,
       IsApprovalRequired = source.IsApprovalRequired,
       IsActive = source.IsActive
     WHEN NOT MATCHED THEN
       INSERT (CategoryID, SubCategoryID, AssignedRoleID, AssignedEmployeeID, EscalationRoleID, EscalationEmployeeID,
               EscalationRoleID2, EscalationEmployeeID2, IsApprovalRequired, IsActive)
       VALUES (source.CategoryID, source.SubCategoryID, source.AssignedRoleID, source.AssignedEmployeeID,
               source.EscalationRoleID, source.EscalationEmployeeID, source.EscalationRoleID2,
               source.EscalationEmployeeID2, source.IsApprovalRequired, source.IsActive);`,
    params
  );
}

async function upsertConfig(key, value, description) {
  await query(
    `MERGE SystemConfig AS target
     USING (SELECT :key AS ConfigKey, :value AS ConfigValue, :description AS Description) AS source
       ON target.ConfigKey = source.ConfigKey
     WHEN MATCHED THEN UPDATE SET ConfigValue = source.ConfigValue, Description = source.Description, UpdatedDate = GETDATE()
     WHEN NOT MATCHED THEN INSERT (ConfigKey, ConfigValue, Description) VALUES (source.ConfigKey, source.ConfigValue, source.Description);`,
    { key, value, description }
  );
}

async function listWorkflows() {
  const rows = await query(`
    SELECT w.*, 
           c.CategoryName AS categoryName, 
           s.SubCategoryName AS subCategoryName, 
           r.RoleName AS assignedRoleName, 
           er.RoleName AS escalationRoleName, 
           er2.RoleName AS escalationRoleName2,
           e.EmployeeName AS assignedEmployeeName,
           ee.EmployeeName AS escalationEmployeeName,
           ee2.EmployeeName AS escalationEmployeeName2
    FROM WorkflowAssignment w
    JOIN Categories c ON c.CategoryID = w.CategoryID
    JOIN SubCategories s ON s.SubCategoryID = w.SubCategoryID
    LEFT JOIN Roles r ON r.RoleID = w.AssignedRoleID
    LEFT JOIN Roles er ON er.RoleID = w.EscalationRoleID
    LEFT JOIN Roles er2 ON er2.RoleID = w.EscalationRoleID2
    LEFT JOIN Employees e ON e.EmployeeID = w.AssignedEmployeeID
    LEFT JOIN Employees ee ON ee.EmployeeID = w.EscalationEmployeeID
    LEFT JOIN Employees ee2 ON ee2.EmployeeID = w.EscalationEmployeeID2
    ORDER BY c.CategoryName, s.SubCategoryName
  `);
  return rows;
}

async function deleteWorkflow(id) {
  await query('DELETE FROM WorkflowAssignment WHERE WorkflowID = :id', { id });
}

module.exports = { createCategory, updateCategory, createSubCategory, upsertWorkflow, upsertConfig, listWorkflows, deleteWorkflow };
