const asyncHandler = require('../utils/asyncHandler');
const { success, created } = require('../utils/apiResponse');
const { getPagination, getSort } = require('../utils/pagination');
const ticketService = require('../services/ticketService');
const path = require('path');

exports.create = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.body, req.user);
  created(res, ticket, 'Ticket created');
});

exports.list = asyncHandler(async (req, res) => {
  const page = getPagination(req.query);
  const sort = getSort(req.query, ['CreatedDate', 'UpdatedDate', 'ResolutionDue', 'TicketID']);
  const result = await ticketService.listTickets({ ...req.query, ...page, ...sort }, req.user);
  success(res, result.rows, 'Tickets fetched', 200, { page: page.page, limit: page.limit, total: result.total });
});

exports.get = asyncHandler(async (req, res) => success(res, await ticketService.getTicket(req.params.id, req.user)));

exports.updateStatus = asyncHandler(async (req, res) => {
  success(res, await ticketService.changeStatus(req.params.id, req.body, req.user), 'Ticket status updated');
});

exports.reassign = asyncHandler(async (req, res) => {
  success(res, await ticketService.reassign(req.params.id, req.body, req.user), 'Ticket reassigned');
});

exports.reopen = asyncHandler(async (req, res) => {
  success(res, await ticketService.reopen(req.params.id, req.body.remarks, req.user), 'Ticket reopened');
});

exports.upload = asyncHandler(async (req, res) => {
  success(res, await ticketService.addAttachment(req.params.id, req.file, req.user), 'Attachment uploaded');
});

exports.history = asyncHandler(async (req, res) => {
  success(res, await ticketService.getHistory(req.params.id, req.user), 'Ticket history fetched');
});

exports.requestClose = asyncHandler(async (req, res) => {
  success(res, await ticketService.requestClose(req.params.id, req.body, req.user), 'Direct closure request submitted');
});

exports.approveClose = asyncHandler(async (req, res) => {
  success(res, await ticketService.approveClose(req.params.id, req.body, req.user), 'Direct closure request approved');
});

exports.publicClose = asyncHandler(async (req, res) => {
  const jwt = require('jsonwebtoken');
  const env = require('../config/env');
  const { query } = require('../config/db');
  const { token } = req.query;
  
  const renderHtmlPage = (title, message, isSuccess) => `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          background-color: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100vh;
          margin: 0;
        }
        .card {
          background-color: #ffffff;
          padding: 40px;
          border-radius: 16px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
          text-align: center;
          max-width: 440px;
          width: 100%;
        }
        .icon {
          font-size: 64px;
          margin-bottom: 24px;
          display: inline-block;
          color: ${isSuccess ? '#10b981' : '#ef4444'};
        }
        h1 {
          color: #0f172a;
          font-size: 24px;
          margin: 0 0 12px 0;
          font-weight: 800;
        }
        p {
          color: #64748b;
          font-size: 15px;
          line-height: 1.6;
          margin: 0;
        }
        .brand {
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          color: #b91c1c;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="icon">${isSuccess ? '✓' : '✗'}</div>
        <h1>${title}</h1>
        <p>${message}</p>
        <div class="brand">MY WORKPLACE</div>
      </div>
    </body>
    </html>
  `;

  if (!token) {
    return res.status(400).send(renderHtmlPage('Invalid Link', 'No ticket closure token provided.', false));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch (error) {
    return res.status(400).send(renderHtmlPage('Link Expired or Invalid', 'This ticket closure link is invalid or has expired.', false));
  }

  const { ticketId } = decoded;
  if (!ticketId) {
    return res.status(400).send(renderHtmlPage('Invalid Action', 'The token does not specify a valid action.', false));
  }

  // Fetch ticket details
  const ticketRows = await query('SELECT * FROM Tickets WHERE TicketID = :ticketId', { ticketId });
  const ticket = ticketRows[0];
  if (!ticket) {
    return res.status(404).send(renderHtmlPage('Not Found', 'The requested ticket does not exist.', false));
  }

  // Fetch StatusName of ticket
  const statusRows = await query('SELECT StatusName FROM TicketStatus WHERE StatusID = :statusId', { statusId: ticket.StatusID });
  const statusName = statusRows[0]?.StatusName;

  if (statusName === 'Closed') {
    return res.status(200).send(renderHtmlPage('Already Closed', `Ticket #${ticket.TicketNumber} is already closed in the system.`, true));
  }

  if (statusName !== 'Resolved') {
    return res.status(400).send(renderHtmlPage(
      'Resolution Required',
      `Ticket #${ticket.TicketNumber} must be resolved before it can be closed.`,
      false
    ));
  }

  // Update ticket to Closed (StatusID = 6)
  await query(`
    UPDATE Tickets 
    SET StatusID = 6, 
        CloseApproved = 1, 
        CloseApprovalPending = 0, 
        ClosedDate = CURRENT_TIMESTAMP 
    WHERE TicketID = :ticketId
  `, { ticketId });

  // Record Ticket History
  await query(`
    INSERT INTO TicketHistory(TicketID, OldStatus, NewStatus, ChangedBy, Remarks)
    VALUES(:ticketId, :oldStatus, 6, 'Email Link', 'Ticket directly closed and approved via email link.')
  `, { ticketId, oldStatus: ticket.StatusID });

  // Send notifications
  const notificationService = require('../services/notificationService');
  
  await notificationService.notify({
    ticketId: ticket.TicketID,
    employeeId: ticket.EmployeeID,
    type: 'TICKET_CLOSED',
    text: `Ticket ${ticket.TicketNumber} has been approved and closed via direct email approval.`,
    emailSubject: `Ticket Closed - ${ticket.TicketNumber}`
  });

  // Notified to user only, not the HR team/assignee per routing rules.

  try {
    await notificationService.sendCsatRatingMail(ticket.TicketID);
  } catch (err) {
    console.error('Failed to send CSAT email:', err);
  }

  return res.status(200).send(renderHtmlPage('Ticket Closed', `Ticket #${ticket.TicketNumber} has been successfully closed.`, true));
});

exports.publicRate = asyncHandler(async (req, res) => {
  const crypto = require('crypto');
  const jwt = require('jsonwebtoken');
  const env = require('../config/env');
  const { query } = require('../config/db');
  const { token, rating } = req.query;
  const scriptNonce = crypto.randomBytes(18).toString('base64');
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${scriptNonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'`);
  const escapeHtml = (value = '') => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const renderHtmlPage = (title, content, isSuccess = true) => `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          background-color: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          padding: 20px;
          box-sizing: border-box;
        }
        .card {
          background-color: #ffffff;
          padding: 40px 32px;
          border-radius: 20px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08);
          text-align: left;
          max-width: 520px;
          width: 100%;
          box-sizing: border-box;
        }
        h1 {
          color: #0f172a;
          font-size: 22px;
          margin: 0 0 12px 0;
          font-weight: 800;
          text-align: center;
        }
        p {
          color: #64748b;
          font-size: 15px;
          line-height: 1.6;
          margin: 0;
        }
        .rating-options {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 8px;
          margin-top: 10px;
        }
        .rating-option input {
          position: absolute;
          opacity: 0;
        }
        .rating-option span {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          color: #334155;
          cursor: pointer;
          display: block;
          font-size: 13px;
          font-weight: 700;
          padding: 10px 4px;
          text-align: center;
          transition: all 0.2s ease;
        }
        .rating-option input:checked + span {
          background-color: #b91c1c;
          border-color: #b91c1c;
          color: #ffffff;
          box-shadow: 0 4px 8px rgba(185, 28, 28, 0.2);
        }
        .field-label {
          color: #0f172a;
          display: block;
          font-size: 14px;
          font-weight: 700;
          margin-top: 18px;
        }
        textarea {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          box-sizing: border-box;
          color: #0f172a;
          font-family: inherit;
          font-size: 14px;
          margin-top: 8px;
          padding: 12px;
          resize: vertical;
          width: 100%;
        }
        textarea:focus {
          outline: none;
          border-color: #b91c1c;
        }
        button {
          background-color: #b91c1c;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          cursor: pointer;
          font-size: 15px;
          font-weight: 700;
          margin-top: 20px;
          padding: 13px 24px;
          width: 100%;
          transition: background 0.2s;
        }
        button:hover {
          background-color: #991b1b;
        }
        .brand {
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          color: #b91c1c;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          text-align: center;
        }
        @media (max-width: 560px) {
          .card { padding: 28px 20px; }
          .rating-options { grid-template-columns: 1fr; }
        }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>${title}</h1>
        <div style="margin-top: 12px;">${content}</div>
        <div class="brand">MY WORKPLACE</div>
      </div>
    </body>
    </html>
  `;

  if (!token) {
    return res.status(400).send(renderHtmlPage('Invalid Link', '<p>No feedback token provided.</p>', false));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch (error) {
    return res.status(400).send(renderHtmlPage('Link Expired or Invalid', '<p>This feedback link is invalid or has expired.</p>', false));
  }

  const { ticketId } = decoded;
  if (!ticketId) {
    return res.status(400).send(renderHtmlPage('Invalid Action', '<p>The token does not specify a valid action.</p>', false));
  }

  const ticketRows = await query('SELECT * FROM Tickets WHERE TicketID = :ticketId', { ticketId });
  const ticket = ticketRows[0];
  if (!ticket) {
    return res.status(404).send(renderHtmlPage('Not Found', '<p>The requested ticket does not exist.</p>', false));
  }

  const feedbackRows = await query('SELECT * FROM Feedback WHERE TicketID = :ticketId', { ticketId });
  const feedback = feedbackRows[0];

  if (feedback && feedback.Comments !== null && feedback.Comments !== undefined) {
    return res.status(200).send(renderHtmlPage('Feedback Submitted', '<p>Thank you! Your feedback has already been recorded.</p>', true));
  }

  const requestedRating = parseInt(rating, 10);
  const selectedRating = feedback?.Rating || (requestedRating >= 1 && requestedRating <= 5 ? requestedRating : 5);
  const ratingOptions = [
    [1, '1 - Poor'],
    [2, '2 - Fair'],
    [3, '3 - Good'],
    [4, '4 - Very Good'],
    [5, '5 - Excellent']
  ].map(([value, label]) => `
    <label class="rating-option">
      <input type="radio" name="rating" value="${value}" ${selectedRating === value ? 'checked' : ''} required />
      <span>${label}</span>
    </label>
  `).join('');

  const feedbackFormHtml = `
    <p>Ticket <strong>#${escapeHtml(ticket.TicketNumber)}</strong> has been closed. Please share your CSAT rating and any optional comments in one form.</p>
    <form id="csat-feedback-form" action="/api/tickets/public-rate-comment" method="POST" accept-charset="UTF-8" style="margin-top: 16px;">
      <input type="hidden" name="token" value="${escapeHtml(token)}" />
      <label class="field-label">Rating</label>
      <div class="rating-options">${ratingOptions}</div>
      <label class="field-label" for="comments">Comments <span style="color: #64748b; font-weight: 500;">(optional)</span></label>
      <textarea id="comments" name="comments" placeholder="Write comments or suggestions..." rows="4"></textarea>
      <button type="submit">Submit Feedback</button>
      <p id="submit-error" role="alert" style="display:none; color:#b91c1c; margin-top:12px; text-align:center;"></p>
    </form>
    <script nonce="${scriptNonce}">
      (() => {
        const form = document.getElementById('csat-feedback-form');
        const button = form.querySelector('button[type="submit"]');
        const errorMessage = document.getElementById('submit-error');

        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const originalText = button.textContent;
          button.disabled = true;
          button.textContent = 'Submitting...';
          errorMessage.style.display = 'none';

          try {
            const response = await fetch('/api/tickets/public-rate-comment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
              body: new URLSearchParams(new FormData(form)).toString(),
              credentials: 'same-origin'
            });
            const html = await response.text();
            document.open();
            document.write(html);
            document.close();
          } catch (error) {
            // Fall back to the browser's native form submission. This keeps the
            // public survey usable if fetch is unavailable or blocked upstream.
            form.submit();
          }
        });
      })();
    </script>
  `;

  return res.status(200).send(renderHtmlPage('Submit CSAT Feedback', feedbackFormHtml, true));
});

exports.downloadAttachment = asyncHandler(async (req, res) => {
  const attachment = await ticketService.getAttachment(req.params.id, req.params.attachmentId, req.user);
  res.download(path.resolve(attachment.FilePath), attachment.OriginalName);
});
exports.publicRateComment = asyncHandler(async (req, res) => {
  const jwt = require('jsonwebtoken');
  const env = require('../config/env');
  const { query } = require('../config/db');
  const { token, comments, rating } = req.body;
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');

  const renderHtmlPage = (title, message, isSuccess) => `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          background-color: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          padding: 20px;
          box-sizing: border-box;
        }
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(15, 23, 42, 0.45);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          backdrop-filter: blur(4px);
          animation: fadeIn 0.3s ease;
        }
        .card {
          background-color: #ffffff;
          padding: 44px 36px;
          border-radius: 20px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.18);
          text-align: center;
          max-width: 440px;
          width: 100%;
          position: relative;
          animation: scaleUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleUp { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .icon-circle {
          width: 80px;
          height: 80px;
          background-color: ${isSuccess ? '#dcfce7' : '#fee2e2'};
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 24px auto;
          box-shadow: ${isSuccess ? '0 10px 20px rgba(22, 163, 74, 0.15)' : '0 10px 20px rgba(220, 38, 38, 0.15)'};
        }
        .icon {
          font-size: 42px;
          color: ${isSuccess ? '#16a34a' : '#dc2626'};
          line-height: 1;
        }
        h1 {
          color: #0f172a;
          font-size: 24px;
          margin: 0 0 12px 0;
          font-weight: 800;
        }
        p {
          color: #64748b;
          font-size: 15px;
          line-height: 1.6;
          margin: 0;
        }
        .brand {
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          color: #b91c1c;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .toast-popup {
          position: fixed;
          top: 24px;
          left: 50%;
          transform: translateX(-50%);
          background-color: #10b981;
          color: #ffffff;
          border-radius: 10px;
          box-shadow: 0 10px 25px rgba(16, 185, 129, 0.25);
          font-size: 15px;
          font-weight: 700;
          padding: 14px 26px;
          z-index: 200;
          display: flex;
          align-items: center;
          gap: 10px;
          animation: dropDown 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes dropDown { from { transform: translate(-50%, -40px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
      </style>
    </head>
    <body>
      ${isSuccess ? '<div class="toast-popup"><span>✓</span> CSAT Feedback Submitted Successfully</div>' : ''}
      <div class="modal-overlay">
        <div class="card">
          <div class="icon-circle">
            <div class="icon">${isSuccess ? '✓' : '✕'}</div>
          </div>
          <h1>${title}</h1>
          <p>${message}</p>
          <div class="brand">MY WORKPLACE</div>
        </div>
      </div>
    </body>
    </html>
  `;

  if (!token) {
    return res.status(400).send(renderHtmlPage('Invalid Request', 'Missing request token.', false));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch (error) {
    return res.status(400).send(renderHtmlPage('Link Expired or Invalid', 'This link has expired.', false));
  }

  const { ticketId } = decoded;
  if (!ticketId) {
    return res.status(400).send(renderHtmlPage('Invalid Request', 'Invalid token claims.', false));
  }

  const ticketRows = await query('SELECT TicketID, TicketNumber FROM Tickets WHERE TicketID = :ticketId', { ticketId });
  const ticket = ticketRows[0];
  if (!ticket) {
    return res.status(404).send(renderHtmlPage('Not Found', 'The requested ticket does not exist.', false));
  }

  const submittedRating = parseInt(rating, 10);
  const resolvedRating = submittedRating >= 1 && submittedRating <= 5 ? submittedRating : null;
  const submittedComments = typeof comments === 'string' ? comments.trim() : '';

  if (!resolvedRating) {
    return res.status(400).send(renderHtmlPage('Invalid Rating', 'Please select a rating between 1 and 5.', false));
  }

  try {
    await query(
      `MERGE Feedback AS target
       USING (SELECT CAST(:ticketId AS INT) AS TicketID, CAST(:resolvedRating AS INT) AS Rating, CAST(:comments AS NVARCHAR(MAX)) AS Comments) AS source
         ON target.TicketID = source.TicketID
       WHEN MATCHED THEN UPDATE SET Rating = source.Rating, Comments = source.Comments, SubmittedDate = GETDATE()
       WHEN NOT MATCHED THEN INSERT (TicketID, Rating, Comments) VALUES (source.TicketID, source.Rating, source.Comments);`,
      { ticketId, resolvedRating, comments: submittedComments }
    );

    const savedRows = await query(
      'SELECT Rating, Comments FROM Feedback WHERE TicketID = :ticketId',
      { ticketId }
    );
    const savedFeedback = savedRows[0];
    if (!savedFeedback || Number(savedFeedback.Rating) !== resolvedRating) {
      throw new Error('Feedback could not be verified after saving.');
    }
  } catch (error) {
    console.error('Failed to submit public CSAT feedback:', error);
    return res.status(500).send(renderHtmlPage(
      'Feedback Not Submitted',
      'We could not save your feedback. Please try again or contact the HR team if the problem continues.',
      false
    ));
  }

  return res.status(200).send(renderHtmlPage(
    'Feedback Submitted Successfully',
    `Thank you! Your CSAT rating and feedback for Ticket #${ticket.TicketNumber} have been saved successfully.`,
    true
  ));
});
