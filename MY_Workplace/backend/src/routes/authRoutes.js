const router = require('express').Router();
const controller = require('../controllers/authController');
const validator = require('../validators/authValidator');
const validate = require('../middleware/validate');

router.post('/sso-login', validator.ssoLogin, validate, controller.ssoLogin);
router.get('/sso-login', controller.portalSsoLogin);
router.post('/refresh', validator.ssoRefresh, validate, controller.ssoRefresh);
router.get('/sso/health', controller.ssoHealth);
router.post('/sso/lookup', validator.ssoLookup, validate, controller.ssoLookup);
router.post('/sso/requests', validator.ssoCreateRequest, validate, controller.ssoCreateRequest);
router.post('/sso/verify', validator.ssoVerify, validate, controller.ssoVerify);
router.post('/sso/manager-decision', validator.ssoManagerDecision, validate, controller.ssoManagerDecision);
router.post('/sso/registration/resume', validator.ssoResume, validate, controller.ssoResumeRegistration);
router.post('/sso/registration/resend-verification', validator.ssoResume, validate, controller.ssoResendRegistrationVerification);
router.post('/sso/registration/resend-pending', validator.ssoResume, validate, controller.ssoResendRegistrationPending);
router.post('/sso/password-reset/resume', validator.ssoResume, validate, controller.ssoResumePasswordReset);
router.post('/sso/password-reset/resend-verification', validator.ssoResume, validate, controller.ssoResendPasswordResetVerification);
router.post('/sso/password-reset/resend-pending', validator.ssoResume, validate, controller.ssoResendPasswordResetPending);
router.post('/sso/complete-password', validator.ssoCompletePassword, validate, controller.ssoCompletePassword);
router.post('/profile-login', validator.profileLogin, validate, controller.profileLogin);
router.post('/login', validator.profileLogin, validate, controller.profileLogin);
router.post('/logout', controller.logout);
router.post('/forgot-password', controller.forgotPassword);
router.post('/reset-password', controller.resetPassword);

module.exports = router;
