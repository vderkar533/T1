const axios = require('axios');
const bcrypt = require('bcryptjs');
const https = require('https');
const env = require('../config/env');
const employeeRepository = require('../repositories/employeeRepository');
const { issueToken } = require('./tokenService');
const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');
const auditService = require('./auditService');
const employeeSsoService = require('./employeeSsoService');

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return {};
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(jsonPayload);
  } catch (e) {
    return {};
  }
}

function sanitizeEmployee(employee) {
  if (!employee) return employee;
  const { PasswordHash: _passwordHash, ...safeEmployee } = employee;
  return safeEmployee;
}

// HR staff use two distinct personas on the same employee record. SSO always
// creates an Employee session; HR login uses the stored HR role.
function asEmployeePersona(employee) {
  return {
    ...sanitizeEmployee(employee),
    RoleID: 1,
    roleName: 'Employee'
  };
}

function normalizeOfficialEmail(value) {
  const candidate = Array.isArray(value) ? value.find((item) => typeof item === 'string' && item.trim()) : value;
  if (typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.toUpperCase() === 'ZZZ' || !trimmed.includes('@')) return null;
  return trimmed;
}

function normalizeEmployeeSsoUser(loginData, lookupData, fallbackEmployeeId) {
  const accessToken = loginData?.accessToken || '';
  const decoded = decodeJwtPayload(accessToken);
  const user = loginData?.user || {};
  const hr = lookupData || {};

  const employeeId = user.employeeId || hr.employeeId || decoded.employeeId || decoded.employee_id || decoded.sub || fallbackEmployeeId;
  const fullName = user.name || hr.fullName || decoded.name || String(employeeId);
  const email = normalizeOfficialEmail(user.email || hr.officeEmail || decoded.email);

  return {
    EmployeeID: String(employeeId).slice(0, 20),
    EmployeeName: fullName,
    Email: email,
    Mobile: hr.mobile || hr.mobileNumber || decoded.mobile || null,
    DepartmentName: hr.department || decoded.department || null,
    GradeCode: hr.grade || decoded.grade || null,
    GradeTitle: hr.designation || decoded.grade_title || null,
    RoleID: 1,
    IsActive: true,
    refreshToken: loginData?.refreshToken || null,
    expiresIn: loginData?.expiresIn || null
  };
}

function normalizeLegacySsoUser(payload, fallbackIdentifier) {
  const token = payload?.accessToken || payload?.idToken || payload?.data?.accessToken || '';
  const decoded = decodeJwtPayload(token);
  const data = payload?.data?.user || payload?.user || payload?.data || payload || {};

  const userId = data.employeeId || data.userId || decoded.user_id || decoded.employee_id || decoded.sub || fallbackIdentifier;
  const name = data.name || data.fullName || decoded.name || String(fallbackIdentifier);
  const userEmail = normalizeOfficialEmail(data.email || decoded.email || fallbackIdentifier);
  const mobile = typeof (data.mobileNumber || data.mobile || decoded.mobile || decoded.phone) === 'string'
    ? (data.mobileNumber || data.mobile || decoded.mobile || decoded.phone).trim() || null
    : null;
  const departmentName = typeof (data.departmentName || decoded.department || data.department) === 'string'
    ? (data.departmentName || decoded.department || data.department).trim() || null
    : null;
  const gradeCode = typeof (data.gradeCode || decoded.grade) === 'string'
    ? (data.gradeCode || decoded.grade).trim() || null
    : null;
  const gradeTitle = typeof (data.gradeTitle || decoded.grade_title || data.gradetitle || data.gradetirle || data.designation) === 'string'
    ? (data.gradeTitle || decoded.grade_title || data.gradetitle || data.gradetirle || data.designation).trim() || null
    : null;

  return {
    EmployeeID: String(userId).slice(0, 20),
    EmployeeName: name,
    Email: userEmail,
    Mobile: mobile,
    DepartmentName: departmentName,
    GradeCode: gradeCode,
    GradeTitle: gradeTitle,
    RoleID: 1,
    IsActive: true,
    refreshToken: payload?.refreshToken || payload?.data?.refreshToken || data.refreshToken || null,
    expiresIn: payload?.expiresIn || payload?.data?.expiresIn || null
  };
}

async function authenticateWithLloydsSso({ employeeId, password }) {
  const ssoPayload = await employeeSsoService.login({ employeeId, password });
  const loginData = ssoPayload?.data || ssoPayload || {};

  let lookupData = null;
  try {
    const lookupResponse = await employeeSsoService.lookup({ employeeId });
    lookupData = lookupResponse?.data || lookupResponse || null;
  } catch {
    // Profile enrichment via /lookup is optional; login succeeds with /login payload.
  }

  return {
    normalized: normalizeEmployeeSsoUser(loginData, lookupData, employeeId),
    ssoPayload,
    authProvider: 'lloyds-sso'
  };
}

async function authenticateWithLegacySso({ email, password }) {
  try {
    const response = await axios.post(
      env.legacySso.loginUrl,
      { email, password, clientId: env.legacySso.clientId },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: env.legacySso.timeoutMs,
        proxy: false
      }
    );
    return {
      normalized: normalizeLegacySsoUser(response.data, email),
      ssoPayload: response.data,
      authProvider: 'legacy-sso'
    };
  } catch (error) {
    const status = error.response?.status;
    if (!status || status >= 500) {
      logger.error(`Legacy SSO login failed (POST ${env.legacySso.loginUrl}): status=${status || 'NONE'} code=${error.code || 'NONE'} message=${error.message}`);
    }
    throw new AppError(
      error.response?.data?.message || 'Legacy SSO authentication failed',
      status === 401 ? 401 : status ? 502 : 503,
      error.response?.data
    );
  }
}

async function authenticateWithSsoFallback({ identifier, password }) {
  const cleanId = String(identifier || '').trim();
  const isEmail = cleanId.includes('@');
  const isNumericEmployeeId = /^\d{1,20}$/.test(cleanId);
  const errors = [];

  if (isEmail) {
    // 1. Try Legacy SSO first for email identifiers.
    try {
      return await authenticateWithLegacySso({ email: cleanId, password });
    } catch (legacyErr) {
      errors.push(legacyErr);
      logger.warn(`Legacy SSO failed for "${cleanId}" (${legacyErr.statusCode}); trying Lloyds SSO fallback if Employee ID is known.`);
    }

    // 2. Fall back to Lloyds SSO if a local numeric Employee ID maps to this email.
    try {
      const localRecord = await employeeRepository.findByEmail(cleanId);
      if (localRecord?.EmployeeID && /^\d{1,20}$/.test(String(localRecord.EmployeeID))) {
        return await authenticateWithLloydsSso({ employeeId: String(localRecord.EmployeeID), password });
      }
    } catch (lloydsErr) {
      errors.push(lloydsErr);
    }
  } else {
    // 1. Try Lloyds SSO first for numeric Employee IDs.
    if (isNumericEmployeeId) {
      try {
        return await authenticateWithLloydsSso({ employeeId: cleanId, password });
      } catch (lloydsErr) {
        errors.push(lloydsErr);
        logger.warn(`Lloyds SSO failed for "${cleanId}" (${lloydsErr.statusCode}); trying Legacy SSO fallback.`);
      }
    }

    // 2. Fall back to Legacy SSO using stored email if present, else the identifier itself.
    let legacyEmail = cleanId;
    try {
      const localRecord = await employeeRepository.findById(cleanId);
      if (localRecord?.Email) legacyEmail = localRecord.Email;
    } catch {
      // Proceed with identifier directly if local lookup fails.
    }

    try {
      return await authenticateWithLegacySso({ email: legacyEmail, password });
    } catch (legacyErr) {
      errors.push(legacyErr);
    }
  }

  // Prefer returning 401 when either provider rejected credentials; otherwise return the last upstream error.
  const authFailure = errors.find((err) => err.statusCode === 401);
  if (authFailure) throw authFailure;
  throw errors[errors.length - 1] || new AppError('SSO authentication failed', 503);
}

async function ssoLogin({ employeeId, email, password }) {
  const identifier = String(employeeId || email || '').trim();
  if (!identifier) throw new AppError('Employee ID or Email is required', 400);
  if (!password) throw new AppError('Password is required', 400);

  const { normalized, ssoPayload, authProvider } = await authenticateWithSsoFallback({ identifier, password });
  // SSO identifies the employee but must not downgrade an existing HR role to
  // the base Employee role. HR roles inherit normal employee capabilities.
  const employee = await employeeRepository.upsert(normalized, { preserveExistingRole: true });
  await auditService.record(employee.EmployeeID, 'User Logged In', 'Employees', null, {
    method: 'sso',
    provider: authProvider
  });
  const employeePersona = asEmployeePersona(employee);
  return {
    token: issueToken(employeePersona),
    employee: employeePersona,
    refreshToken: normalized.refreshToken,
    expiresIn: normalized.expiresIn,
    authProvider,
    sso: ssoPayload
  };
}

async function refreshEmployeeSso(refreshToken) {
  if (!refreshToken) throw new AppError('Refresh token required', 400);
  const ssoPayload = await employeeSsoService.refresh({ refreshToken });
  const data = ssoPayload?.data || ssoPayload || {};
  const decoded = decodeJwtPayload(data.accessToken || '');
  const employeeId = data.user?.employeeId || decoded.employeeId || decoded.employee_id || decoded.sub || null;

  let employeePersona = null;
  let token = null;
  if (employeeId) {
    const employee = await employeeRepository.findById(String(employeeId).slice(0, 20));
    if (employee && employee.IsActive) {
      employeePersona = asEmployeePersona(employee);
      token = issueToken(employeePersona);
    }
  }

  return {
    token,
    employee: employeePersona,
    refreshToken: data.refreshToken || null,
    expiresIn: data.expiresIn || null,
    authProvider: 'lloyds-sso',
    sso: ssoPayload
  };
}

async function hasLocalHrPassword(identifier) {
  const byId = await employeeRepository.findById(identifier);
  if (byId) return Boolean(byId.PasswordHash);

  if (!identifier.includes('@')) return false;
  const { query } = require('../config/db');
  const rows = await query(`
    SELECT TOP 1 e.EmployeeID
    FROM Employees e
    WHERE LOWER(LTRIM(RTRIM(e.Email))) = LOWER(:email)
      AND e.RoleID <> 1
      AND e.IsActive = 1
      AND e.PasswordHash IS NOT NULL
  `, { email: identifier });
  return rows.length > 0;
}

async function hrSsoLogin({ email, employeeId, password }) {
  const identifier = String(employeeId || email || '').trim();
  if (!identifier) throw new AppError('Email or Employee ID is required', 400);
  if (!password) throw new AppError('Password is required', 400);

  // Local HR/Admin profiles with a stored PasswordHash (e.g. superadmin@lmel.com,
  // SADMIN01) authenticate directly via bcrypt without calling external SSO.
  if (await hasLocalHrPassword(identifier)) {
    return localProfileLogin({ email: identifier, password });
  }

  // Otherwise, authenticate via dual SSO (Lloyds :98 <-> Legacy :83 fallback).
  const { normalized, ssoPayload, authProvider } = await authenticateWithSsoFallback({ identifier, password });

  // SSO owns authentication and identity. HR Ticketing owns authorization,
  // so an HR role must already be assigned locally.
  let employee = await employeeRepository.findById(normalized.EmployeeID);
  if ((!employee || Number(employee.RoleID) === 1) && normalized.Email) {
    employee = await employeeRepository.findHrByEmail(normalized.Email);
  }

  if (!employee || Number(employee.RoleID) === 1) {
    throw new AppError('User does not have HR access', 403);
  }
  if (!employee.IsActive) {
    throw new AppError('User is inactive', 401);
  }

  employee = await employeeRepository.upsert({
    ...normalized,
    EmployeeID: employee.EmployeeID,
    RoleID: employee.RoleID
  }, { preserveExistingRole: true });

  await auditService.record(employee.EmployeeID, 'User Logged In', 'Employees', null, {
    method: 'hr-sso',
    provider: authProvider
  });
  return {
    token: issueToken(employee),
    employee: sanitizeEmployee(employee),
    refreshToken: normalized.refreshToken,
    expiresIn: normalized.expiresIn,
    authProvider,
    sso: ssoPayload
  };
}

async function portalSsoLogin(authorizationHeader) {
  const header = authorizationHeader || '';
  const portalToken = header.startsWith('Bearer ')
    ? header.slice(7)
    : null;

  if (!portalToken) {
    throw new AppError('Portal SSO token required', 401);
  }

  let portalUser;

  try {
    const response = await axios.get(
      env.sso.portalMeUrl || 'https://myassist.lloyds.in/api/auth/me',
      {
        headers: {
          Authorization: `Bearer ${portalToken}`
        },
        timeout: 15000,
        proxy: false,
        httpsAgent: new https.Agent({
          rejectUnauthorized: false
        })
      }
    );

    portalUser = response.data;
  } catch (error) {
    console.error('Portal token validation failed:', error.response?.data || error.message);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new AppError('Invalid Portal SSO token', 401, error.response.data);
    }

    throw new AppError(
      'Portal SSO validation service is unavailable',
      502,
      error.response?.data
    );
  }

  portalUser = portalUser?.data?.user || portalUser?.data || portalUser?.user || portalUser;

  if (!portalUser || !portalUser.employeeId) {
    throw new AppError('Invalid Portal SSO user', 401);
  }

  const normalized = {
    EmployeeID: String(portalUser.employeeId).slice(0, 20),
    EmployeeName: String(portalUser.name || portalUser.fullName || normalizeOfficialEmail(portalUser.email) || portalUser.employeeId),
    Email: normalizeOfficialEmail(portalUser.email),
    Mobile: typeof portalUser.mobileNumber === 'string' ? portalUser.mobileNumber.trim() || null : null,
    DepartmentName: typeof (portalUser.departmentName || portalUser.department) === 'string'
      ? (portalUser.departmentName || portalUser.department).trim() || null
      : null,
    GradeCode: typeof portalUser.gradeCode === 'string' ? portalUser.gradeCode.trim() || null : null,
    GradeTitle: typeof portalUser.gradeTitle === 'string' ? portalUser.gradeTitle.trim() || null : null,
    RoleID: 1,
    IsActive: true,
    refreshToken: null
  };

  // Portal SSO always reports the base Employee role; retain any HR role that
  // was assigned through profile administration.
  const employee = await employeeRepository.upsert(normalized, { preserveExistingRole: true });

  await auditService.record(
    employee.EmployeeID,
    'User Logged In',
    'Employees',
    null,
    { method: 'portal-sso' }
  );

  const employeePersona = asEmployeePersona(employee);
  const token = issueToken(employeePersona);

  return {
    token,
    accessToken: token,
    employee: employeePersona,
    user: {
      employeeId: employeePersona.EmployeeID,
      name: employeePersona.EmployeeName,
      email: employeePersona.Email,
      role: 'Employee',
      roleName: 'Employee',
      departmentName: employeePersona.DepartmentName || normalized.DepartmentName || '',
      department: employeePersona.DepartmentName || normalized.DepartmentName || ''
    },
    loginType: 'USER'
  };
}

async function localProfileLogin({ email, password }) {
  if (!email) throw new AppError('Email or Employee ID is required', 400);
  if (!password) throw new AppError('Password is required', 400);

  const identifier = String(email).trim();

  // 1. Try lookup by unique Employee ID first
  let employee = await employeeRepository.findById(identifier);
  if (employee) {
    if (!employee.IsActive) throw new AppError('User not found or inactive', 401);
    if (Number(employee.RoleID) === 1) throw new AppError('User does not have HR access', 403);
    if (employee.PasswordHash) {
      const match = await bcrypt.compare(password, employee.PasswordHash);
      if (!match) throw new AppError('Invalid credentials', 401);
    } else {
      throw new AppError('This profile is not configured for local login', 401);
    }
    await auditService.record(employee.EmployeeID, 'User Logged In', 'Employees', null, { method: 'local' });
    return { token: issueToken(employee), employee: sanitizeEmployee(employee), authProvider: 'local' };
  }

  // 2. If not found by Employee ID, lookup all HR/Admin profiles sharing this Email
  const { query } = require('../config/db');
  const rows = await query(`
    SELECT e.*, r.RoleName AS roleName
    FROM Employees e
    LEFT JOIN Roles r ON r.RoleID = e.RoleID
    WHERE LOWER(LTRIM(RTRIM(e.Email))) = LOWER(:email) AND e.RoleID <> 1 AND e.IsActive = 1
  `, { email: identifier });

  if (rows.length === 0) {
    throw new AppError('User not found or inactive', 401);
  }

  // Scan candidates to find the one matching the password
  for (const candidate of rows) {
    if (candidate.PasswordHash) {
      const match = await bcrypt.compare(password, candidate.PasswordHash);
      if (match) {
        employee = candidate;
        break;
      }
    }
  }

  if (!employee) {
    throw new AppError('Invalid credentials', 401);
  }

  await auditService.record(employee.EmployeeID, 'User Logged In', 'Employees', null, { method: 'local' });
  return { token: issueToken(employee), employee: sanitizeEmployee(employee), authProvider: 'local' };
}

async function logout(refreshToken, authProvider) {
  if (!refreshToken || authProvider === 'local') return;
  if (authProvider === 'legacy-sso') {
    await axios.post(
      env.legacySso.logoutUrl,
      { refreshToken },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: env.legacySso.timeoutMs,
        proxy: false
      }
    );
    return;
  }
  await employeeSsoService.logout({ refreshToken });
}

const verificationCodes = new Map();

async function forgotPassword({ email }) {
  if (!email) throw new AppError('Email or Employee ID is required', 400);

  let employee = await employeeRepository.findById(email);
  if (!employee) {
    employee = await employeeRepository.findByEmail(email);
  }
  if (!employee) throw new AppError('Account not found', 404);

  // Enforce that only HR/Admin team members can reset passwords via this flow
  if (employee.RoleID === 1) {
    throw new AppError('Employee accounts must use the Employee Login portal to reset their password.', 403);
  }

  const targetEmail = employee.Email;
  if (!targetEmail) throw new AppError('No email address associated with this profile', 400);

  // Generate 6-digit random code
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  // Store code in memory (valid for 10 minutes)
  verificationCodes.set(targetEmail.toLowerCase(), {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000
  });

  const emailService = require('./emailService');
  const htmlContent = emailService.buildAttractiveEmailHtml({
    title: 'Password Reset Verification',
    greeting: 'Dear Sir/Mam,',
    contentHtml: `
      <p>You have requested to reset your password. Please use the following 6-digit verification code to complete the reset:</p>
      <div style="text-align: center; margin: 24px 0;">
        <span style="font-size: 28px; font-weight: 800; color: #dc2626; letter-spacing: 4px; padding: 12px 28px; background-color: #f8fafc; display: inline-block; border-radius: 8px; border: 1px dashed #cbd5e1;">
          ${code}
        </span>
      </div>
      <p>This verification code is valid for 10 minutes.</p>
      <p>If you did not request this change, please ignore this email.</p>
    `
  });

  await emailService.sendMail({
    to: targetEmail,
    subject: 'HR Ticketing - Password Reset Verification Code',
    text: `Your password reset verification code is: ${code}`,
    html: htmlContent
  });

  return { isEmployee: false, message: 'Verification code has been sent to your email.' };
}

async function resetPassword({ email, code, newPassword }) {
  if (!email || !code || !newPassword) {
    throw new AppError('Email or Employee ID, verification code, and new password are required', 400);
  }

  let employee = await employeeRepository.findById(email);
  if (!employee) {
    employee = await employeeRepository.findByEmail(email);
  }
  if (!employee) {
    throw new AppError('User not found', 404);
  }

  const targetEmail = employee.Email;
  if (!targetEmail) throw new AppError('No email associated with this profile', 400);

  const record = verificationCodes.get(targetEmail.toLowerCase());
  if (!record) {
    throw new AppError('Verification code not requested or expired', 400);
  }

  if (record.code !== String(code).trim()) {
    throw new AppError('Invalid verification code', 400);
  }

  if (Date.now() > record.expiresAt) {
    verificationCodes.delete(targetEmail.toLowerCase());
    throw new AppError('Verification code has expired', 400);
  }

  // Hash the new password
  const passwordHash = await bcrypt.hash(newPassword, 10);

  // Update password in database
  await employeeRepository.updatePassword(employee.EmployeeID, passwordHash);

  // Clean up verification memory
  verificationCodes.delete(targetEmail.toLowerCase());

  await auditService.record(employee.EmployeeID, 'Password Reset', 'Employees', null, { method: 'forgot-password' });
  return { success: true, message: 'Password has been reset successfully.' };
}

module.exports = {
  ssoLogin,
  refreshEmployeeSso,
  hrSsoLogin,
  portalSsoLogin,
  localProfileLogin,
  logout,
  forgotPassword,
  resetPassword
};
