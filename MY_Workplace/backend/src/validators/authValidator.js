const { body } = require('express-validator');

const employeeIdRule = body('employeeId')
  .trim()
  .matches(/^\d{1,20}$/)
  .withMessage('Employee ID must be 1 to 20 digits');

const dobRule = body('dateOfBirth')
  .trim()
  .matches(/^\d{4}-\d{2}-\d{2}$/)
  .withMessage('Date of birth must be in YYYY-MM-DD format')
  .custom((value) => {
    const [y, m, d] = value.split('-').map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d));
    if (
      parsed.getUTCFullYear() !== y ||
      parsed.getUTCMonth() !== m - 1 ||
      parsed.getUTCDate() !== d
    ) {
      throw new Error('Date of birth must be a valid calendar date');
    }
    return true;
  });

exports.ssoLogin = [
  body('employeeId')
    .optional({ values: 'falsy' })
    .isString()
    .trim(),
  body('email')
    .optional({ values: 'falsy' })
    .isString()
    .trim(),
  body().custom((value) => {
    const employeeId = String(value?.employeeId || '').trim();
    const email = String(value?.email || '').trim();
    const identifier = employeeId || email;
    if (!identifier) {
      throw new Error('Employee ID or Email is required');
    }
    const isValidEmployeeId = /^\d{1,20}$/.test(identifier);
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    if (!isValidEmployeeId && !isValidEmail) {
      throw new Error('Enter a valid Employee ID (1 to 20 digits) or Email address');
    }
    return true;
  }),
  body('password').isString().notEmpty().withMessage('Password is required')
];

exports.ssoRefresh = [
  body('refreshToken').isString().notEmpty().withMessage('Refresh token is required')
];

exports.ssoLookup = [
  employeeIdRule,
  body('requestType')
    .optional()
    .isIn(['REGISTER', 'PASSWORD_RESET'])
    .withMessage('requestType must be REGISTER or PASSWORD_RESET')
];

exports.ssoCreateRequest = [
  employeeIdRule,
  body('requestType')
    .isIn(['REGISTER', 'PASSWORD_RESET'])
    .withMessage('requestType must be REGISTER or PASSWORD_RESET')
];

exports.ssoVerify = [
  body('token').isString().notEmpty().withMessage('Verification token is required')
];

exports.ssoManagerDecision = [
  body('token').isString().notEmpty().withMessage('Manager approval token is required'),
  body('decision')
    .isIn(['approve', 'reject'])
    .withMessage('decision must be approve or reject')
];

exports.ssoResume = [
  employeeIdRule,
  dobRule
];

exports.ssoCompletePassword = [
  body('token').isString().notEmpty().withMessage('Password setup token is required'),
  body('password')
    .isString()
    .isLength({ min: 12 })
    .withMessage('Password must contain at least 12 characters')
];

exports.profileLogin = [
  body('email')
    .optional({ values: 'falsy' })
    .isString()
    .trim(),
  body('employeeId')
    .optional({ values: 'falsy' })
    .isString()
    .trim(),
  body().custom((value) => {
    const identifier = String(value?.email || value?.employeeId || '').trim();
    if (!identifier) {
      throw new Error('Email or Employee ID is required');
    }
    return true;
  }),
  body('password').isString().notEmpty().withMessage('Password is required')
];
