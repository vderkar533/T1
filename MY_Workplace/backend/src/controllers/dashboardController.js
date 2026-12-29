const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const dashboardRepository = require('../repositories/dashboardRepository');

exports.myDashboard = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  const filters = { period: req.query.period };
  if (req.user.roleName === 'Employee') filters.employeeId = req.user.employeeId;
  if (!['Employee', 'HR Head', 'Super Admin'].includes(req.user.roleName)) {
    filters.visibilityEmployeeId = req.user.employeeId;
    filters.visibilityRoleId = req.user.roleId;
  }
  success(res, await dashboardRepository.metrics(filters));
});

exports.all = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  success(res, await dashboardRepository.metrics({ period: req.query.period }));
});
