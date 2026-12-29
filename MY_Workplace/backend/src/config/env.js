const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 5000),
  appUrl: process.env.APP_URL || 'http://localhost:5000',
  emailAssetBaseUrl: process.env.EMAIL_ASSET_BASE_URL || process.env.APP_URL || 'http://localhost:5000',
  db: {
    server: process.env.DB_SERVER || process.env.DB_HOST || 'localhost',
    port: toNumber(process.env.DB_PORT, 1433),
    user: process.env.DB_USER || '',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || process.env.DB_NAME || 'hr_ticketing_db',
    connectionLimit: toNumber(process.env.DB_CONNECTION_LIMIT, 10),
    encrypt: String(process.env.DB_ENCRYPT || 'true').toLowerCase() === 'true',
    trustServerCertificate: String(process.env.DB_TRUST_SERVER_CERTIFICATE || 'true').toLowerCase() === 'true',
    // SQL Server DATETIME values are stored in the server's local timezone (IST),
    // not UTC. Prevent the driver from incorrectly appending a UTC interpretation.
    useUTC: String(process.env.DB_USE_UTC || 'false').toLowerCase() === 'true',
    trustedConnection: String(process.env.DB_TRUSTED_CONNECTION || 'false').toLowerCase() === 'true',
    domain: process.env.DB_DOMAIN || ''
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-only-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  },
  sso: {
    loginUrl: process.env.SSO_LOGIN_URL || 'https://myassist.lloyds.in:98/api/auth/login',
    logoutUrl: process.env.SSO_LOGOUT_URL || 'https://myassist.lloyds.in:98/api/auth/logout',
    clientId: process.env.SSO_CLIENT_ID || 'internal-portal',
    portalMeUrl: process.env.SSO_VALIDATE_URL || process.env.PORTAL_SSO_ME_URL || 'https://myassist.lloyds.in/api/auth/me'
  },
  legacySso: {
    loginUrl: process.env.LEGACY_SSO_LOGIN_URL || 'http://45.114.143.183:83/api/auth/login',
    logoutUrl: process.env.LEGACY_SSO_LOGOUT_URL || 'http://45.114.143.183:83/api/auth/logout',
    clientId: process.env.LEGACY_SSO_CLIENT_ID || process.env.SSO_CLIENT_ID || 'internal-portal',
    timeoutMs: toNumber(process.env.LEGACY_SSO_TIMEOUT_MS, 10000)
  },
  employeeSso: {
    baseUrl: (process.env.EMPLOYEE_SSO_BASE_URL || 'https://myassist.lloyds.in:98').replace(/\/+$/, ''),
    apiPrefix: process.env.EMPLOYEE_SSO_API_PREFIX || '/api/auth',
    rejectUnauthorized: String(process.env.EMPLOYEE_SSO_REJECT_UNAUTHORIZED || 'true').toLowerCase() === 'true',
    timeoutMs: toNumber(process.env.EMPLOYEE_SSO_TIMEOUT_MS, 15000)
  },
  hono: {
    baseUrl: process.env.HONO_API_URL || 'https://lloyds.honohr.com/sapi/Fetch_employees/getAllEmployeeInfo',
    token: process.env.HONO_API_TOKEN || '',
    compcode: process.env.HONO_COMPCODE || 'lloyds'
  },
  sla: {
    autoCloseHours: toNumber(process.env.AUTO_CLOSE_HOURS, 24),
    warningMinutes: toNumber(process.env.SLA_WARNING_MINUTES, 60)
  },
  cron: {
    sla: process.env.CRON_SLA || '*/15 * * * *',
    autoClose: process.env.CRON_AUTO_CLOSE || '* * * * *'
  },
  mail: {
    host: process.env.SMTP_HOST,
    port: toNumber(process.env.SMTP_PORT, 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'hr-ticketing@example.com'
  },
  uploadMaxMb: Math.min(5, Math.max(1, toNumber(process.env.UPLOAD_MAX_MB, 5))),
  corsOrigin: process.env.CORS_ORIGIN || 'https://myassist.lloyds.in,http://45.114.143.183:91,https://myassist.lloyds.in:91'
};
