const axios = require('axios');
const https = require('https');
const env = require('../config/env');
const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');

const httpsAgent = new https.Agent({
  rejectUnauthorized: env.employeeSso.rejectUnauthorized
});

const KNOWN_STATUS_CODES = new Set([400, 401, 403, 404, 409, 422, 429, 500, 503]);

function buildUrl(path, { usePrefix = true } = {}) {
  const base = env.employeeSso.baseUrl.replace(/\/+$/, '');
  const prefix = usePrefix ? `/${env.employeeSso.apiPrefix.replace(/^\/+|\/+$/g, '')}` : '';
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${prefix}${suffix}`;
}

function handleSsoError(error, fallbackMessage, context = {}) {
  const status = error.response?.status;
  const data = error.response?.data;
  const message = data?.message || fallbackMessage || 'Lloyds SSO request failed';

  if (!status || status >= 500) {
    logger.error(`Lloyds SSO request failed (${context.method || 'REQUEST'} ${context.url || ''}): status=${status || 'NONE'} code=${error.code || 'NONE'} message=${error.message}`);
  }

  if (status && KNOWN_STATUS_CODES.has(status)) {
    throw new AppError(message, status, data);
  }

  throw new AppError(message, status ? 502 : 503, data);
}

async function request(method, path, payload, { usePrefix = true, fallbackMessage } = {}) {
  const url = buildUrl(path, { usePrefix });
  try {
    const response = await axios({
      method,
      url,
      data: payload,
      headers: { 'Content-Type': 'application/json' },
      timeout: env.employeeSso.timeoutMs,
      proxy: false,
      httpsAgent
    });
    return response.data;
  } catch (error) {
    handleSsoError(error, fallbackMessage, { method: method.toUpperCase(), url });
  }
}

module.exports = {
  health: () => request('get', '/health', undefined, { usePrefix: false, fallbackMessage: 'SSO service unavailable' }),
  lookup: ({ employeeId, requestType }) => request('post', '/lookup', {
    employeeId: String(employeeId).trim(),
    ...(requestType ? { requestType } : {})
  }, { fallbackMessage: 'Employee lookup failed' }),
  createRequest: ({ employeeId, requestType }) => request('post', '/requests', {
    employeeId: String(employeeId).trim(),
    requestType
  }, { fallbackMessage: 'Failed to create SSO request' }),
  verifyEmail: ({ token }) => request('post', '/verify', { token }, { fallbackMessage: 'Email verification failed' }),
  managerDecision: ({ token, decision }) => request('post', '/manager-decision', { token, decision }, { fallbackMessage: 'Manager decision failed' }),
  resumeRegistration: ({ employeeId, dateOfBirth }) => request('post', '/registration/resume', {
    employeeId: String(employeeId).trim(),
    dateOfBirth
  }, { fallbackMessage: 'Failed to resume registration' }),
  resendRegistrationVerification: ({ employeeId, dateOfBirth }) => request('post', '/registration/resend-verification', {
    employeeId: String(employeeId).trim(),
    dateOfBirth
  }, { fallbackMessage: 'Failed to resend verification email' }),
  resendRegistrationPending: ({ employeeId, dateOfBirth }) => request('post', '/registration/resend-pending', {
    employeeId: String(employeeId).trim(),
    dateOfBirth
  }, { fallbackMessage: 'Failed to resend manager approval email' }),
  resumePasswordReset: ({ employeeId, dateOfBirth }) => request('post', '/password-reset/resume', {
    employeeId: String(employeeId).trim(),
    dateOfBirth
  }, { fallbackMessage: 'Failed to resume password reset' }),
  resendPasswordResetVerification: ({ employeeId, dateOfBirth }) => request('post', '/password-reset/resend-verification', {
    employeeId: String(employeeId).trim(),
    dateOfBirth
  }, { fallbackMessage: 'Failed to resend password reset verification email' }),
  resendPasswordResetPending: ({ employeeId, dateOfBirth }) => request('post', '/password-reset/resend-pending', {
    employeeId: String(employeeId).trim(),
    dateOfBirth
  }, { fallbackMessage: 'Failed to resend password reset approval email' }),
  completePassword: ({ token, password }) => request('post', '/complete-password', { token, password }, { fallbackMessage: 'Failed to set password' }),
  login: ({ employeeId, password }) => request('post', '/login', {
    employeeId: String(employeeId).trim(),
    password
  }, { fallbackMessage: 'SSO authentication failed' }),
  refresh: ({ refreshToken }) => request('post', '/refresh', { refreshToken }, { fallbackMessage: 'Failed to refresh session' }),
  logout: ({ refreshToken }) => request('post', '/logout', { refreshToken }, { fallbackMessage: 'SSO logout failed' })
};
