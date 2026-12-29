const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const authService = require('../services/authService');
const employeeSsoService = require('../services/employeeSsoService');

exports.ssoLogin = asyncHandler(async (req, res) => {
  const result = await authService.ssoLogin(req.body);
  success(res, result, 'Login successful');
});

exports.ssoRefresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshEmployeeSso(req.body.refreshToken);
  success(res, result, 'Session refreshed');
});

exports.ssoHealth = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.health();
  res.status(200).json(result);
});

exports.ssoLookup = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.lookup(req.body);
  success(res, result?.data ?? result, 'Employee lookup successful');
});

exports.ssoCreateRequest = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.createRequest(req.body);
  success(res, result?.data ?? result, 'Request submitted successfully', 202);
});

exports.ssoVerify = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.verifyEmail(req.body);
  success(res, result?.data ?? result, 'Verification processed');
});

exports.ssoManagerDecision = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.managerDecision(req.body);
  success(res, result?.data ?? result, 'Manager decision processed');
});

exports.ssoResumeRegistration = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.resumeRegistration(req.body);
  success(res, result?.data ?? result, 'Registration status fetched');
});

exports.ssoResendRegistrationVerification = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.resendRegistrationVerification(req.body);
  success(res, result?.data ?? result, 'Verification email resent');
});

exports.ssoResendRegistrationPending = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.resendRegistrationPending(req.body);
  success(res, result?.data ?? result, 'Approval email resent');
});

exports.ssoResumePasswordReset = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.resumePasswordReset(req.body);
  success(res, result?.data ?? result, 'Password reset status fetched');
});

exports.ssoResendPasswordResetVerification = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.resendPasswordResetVerification(req.body);
  success(res, result?.data ?? result, 'Password reset verification email resent');
});

exports.ssoResendPasswordResetPending = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.resendPasswordResetPending(req.body);
  success(res, result?.data ?? result, 'Password reset approval email resent');
});

exports.ssoCompletePassword = asyncHandler(async (req, res) => {
  const result = await employeeSsoService.completePassword(req.body);
  success(res, result?.data ?? result, 'Password set successfully');
});

exports.portalSsoLogin = asyncHandler(async (req, res) => {
  const result = await authService.portalSsoLogin(req.headers.authorization);
  success(res, result, 'Portal SSO login successful');
});

exports.profileLogin = asyncHandler(async (req, res) => {
  const result = await authService.hrSsoLogin(req.body);
  success(res, result, 'Login successful');
});

exports.logout = asyncHandler(async (req, res) => {
  await authService.logout(req.body.refreshToken, req.body.authProvider);
  success(res, null, 'Logout successful');
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  success(res, result, 'Forgot password request processed');
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  success(res, result, 'Password reset successfully');
});
