const nodemailer = require('nodemailer');
const env = require('../config/env');
const logger = require('../utils/logger');

let transporter;

const MY_WORKPLACE_LOGO_URL = buildAssetUrl('my_workplace_email_logo.jpg');
const LLOYDS_LOGO_URL = buildAssetUrl('lloyds_metals_logo.jpg');

function buildAssetUrl(filename) {
  const baseUrl = String(env.emailAssetBaseUrl || env.appUrl || '').replace(/\/+$/, '');
  return `${baseUrl}/email-assets/${filename}`;
}

function getTransporter() {
  if (!env.mail.host || !env.mail.user) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 2,
      maxMessages: 100,
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: { user: env.mail.user, pass: env.mail.pass }
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text, html, attachments = [] }) {
  const tx = getTransporter();
  if (!tx || !to) {
    logger.info({ to, subject }, 'Email skipped; SMTP is not configured');
    return null;
  }
  
  const mailOptions = {
    from: env.mail.from,
    to,
    subject,
    text,
    html,
    attachments
  };
  const result = await tx.sendMail(mailOptions);
  logger.info(`Email accepted by SMTP for ${to}: ${subject} (${result.messageId || 'no message id'})`);
  return result;
}

function buildAttractiveEmailHtml({ title, greeting = 'Dear Sir/Mam,', contentHtml }) {
  return `
<div style="font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #334155; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05); background-color: #ffffff;">
  <!-- Header with public image URLs for Gmail image proxy compatibility -->
  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #0f172a; border-bottom: 4px solid #dc2626; padding: 18px 30px; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;">
    <tr>
      <td align="left" valign="middle">
        <table cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td valign="middle" style="padding-right: 14px;">
              <img src="${MY_WORKPLACE_LOGO_URL}" alt="MY WORKPLACE" width="58" height="58" style="display: block; width: 58px; height: 58px; border-radius: 50%; border: 0; outline: none; text-decoration: none;" />
            </td>
            <td valign="middle" style="line-height: 1.2;">
              <span style="font-size: 24px; font-weight: 900; letter-spacing: 3px; color: #ffffff; text-transform: uppercase; display: block; white-space: nowrap;">MY WORKPLACE</span>
              <span style="font-size: 11px; font-weight: 600; letter-spacing: 1.3px; color: #94a3b8; text-transform: uppercase; display: block; margin-top: 2px;">HR TICKETING SYSTEM</span>
            </td>
          </tr>
        </table>
      </td>
      <td align="right" valign="middle">
        <img src="${LLOYDS_LOGO_URL}" alt="Lloyds Metals" width="170" style="display: block; width: 170px; max-width: 170px; height: auto; border: 0; outline: none; text-decoration: none;" />
      </td>
    </tr>
  </table>
  
  <!-- Body Container -->
  <div style="padding: 32px 24px; line-height: 1.6; background-color: #ffffff;">
    ${title ? `<h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px;">${title}</h2>` : ''}
    <p style="font-size: 15px; margin-top: 0; color: #0f172a; font-weight: 600;">${greeting}</p>
    <div style="font-size: 15px; color: #334155;">
      ${contentHtml}
    </div>
  </div>
  
  <!-- Footer -->
  <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center;">
    <p style="margin: 0; font-size: 13px; font-weight: 700; color: #0f172a;">Thanks & Regards,</p>
    <p style="margin: 4px 0 0 0; font-size: 13px; font-weight: 600; color: #64748b;">MY WORKPLACE TEAM</p>
    <p style="margin: 2px 0 0 0; font-size: 13px; font-weight: 600; color: #dc2626;">Hr Ticketing System</p>
    <p style="margin: 16px 0 0 0; font-size: 11px; color: #94a3b8; line-height: 1.4;">
      This is an automated system notification from the MY WORKPLACE HR TICKETING SYSTEM. Please do not reply directly to this email.
    </p>
  </div>
</div>
  `;
}

module.exports = { sendMail, buildAttractiveEmailHtml };
