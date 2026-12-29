const { query } = require('../config/db');
const employeeRepository = require('../repositories/employeeRepository');

async function resolveAssignee(categoryId, subCategoryId) {
  const rows = await query(
    `SELECT * FROM WorkflowAssignment
     WHERE CategoryID = :categoryId AND SubCategoryID = :subCategoryId AND IsActive = 1`,
    { categoryId, subCategoryId }
  );
  const workflow = rows[0];
  if (!workflow) return null;
  if (workflow.AssignedEmployeeID) return workflow.AssignedEmployeeID;
  const employee = await employeeRepository.findAvailableByRole(workflow.AssignedRoleID || 2);
  return employee?.EmployeeID || null;
}

async function resolveClosureApprover(categoryId, subCategoryId) {
  const rows = await query(
    `SELECT EscalationRoleID, EscalationEmployeeID,
            EscalationRoleID2, EscalationEmployeeID2
     FROM WorkflowAssignment
     WHERE CategoryID = :categoryId AND SubCategoryID = :subCategoryId
       AND IsActive = 1 AND IsApprovalRequired = 1`,
    { categoryId, subCategoryId }
  );
  const workflow = rows[0];
  if (!workflow) return null;

  // Closure approval belongs to the last configured escalation level.
  // Level 2 takes precedence over Level 1, whether it has a specific user
  // or is configured for automatic allocation by role.
  const levels = [
    { employeeId: workflow.EscalationEmployeeID2, roleId: workflow.EscalationRoleID2 },
    { employeeId: workflow.EscalationEmployeeID, roleId: workflow.EscalationRoleID }
  ];

  for (const level of levels) {
    if (level.employeeId) {
      const employee = await employeeRepository.findById(level.employeeId);
      if (employee?.IsActive) return employee;
    }
    if (level.roleId) {
      const employee = await employeeRepository.findAvailableByRole(level.roleId);
      if (employee) return employee;
    }
  }
  return null;
}

module.exports = { resolveAssignee, resolveClosureApprover };
