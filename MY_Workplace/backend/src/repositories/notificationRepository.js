const { query } = require('../config/db');

async function create({ ticketId, employeeId, type, text, channel = 'in_app' }) {
  await query(
    `INSERT INTO Notifications(TicketID, EmployeeID, NotificationType, NotificationText, Channel)
     VALUES(:ticketId, :employeeId, :type, :text, :channel)`,
    { ticketId, employeeId, type, text, channel }
  );
}

async function list(employeeId, onlyUnread = false) {
  return query(
    `SELECT * FROM Notifications
     WHERE EmployeeID = :employeeId AND (:onlyUnread = 0 OR IsRead = 0)
     ORDER BY SentDate DESC OFFSET 0 ROWS FETCH NEXT 100 ROWS ONLY`,
    { employeeId, onlyUnread }
  );
}

async function markRead(notificationId, employeeId) {
  await query(
    'UPDATE Notifications SET IsRead = 1 WHERE NotificationID = :notificationId AND EmployeeID = :employeeId',
    { notificationId, employeeId }
  );
}

module.exports = { create, list, markRead };
