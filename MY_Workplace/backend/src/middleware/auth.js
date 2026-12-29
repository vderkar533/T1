const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError('Authentication token required', 401));

  try {
    req.user = jwt.verify(token, env.jwt.secret);
    next();
  } catch (error) {
    next(new AppError('Invalid or expired token', 401));
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    // Super Admin has global access regardless of the role list declared by
    // an individual route. Route-level authorization still applies to every
    // other profile.
    if (req.user.roleName === 'Super Admin') return next();
    if (!roles.includes(req.user.roleName)) return next(new AppError('Insufficient permissions', 403));
    next();
  };
}

module.exports = { authenticate, authorize };
