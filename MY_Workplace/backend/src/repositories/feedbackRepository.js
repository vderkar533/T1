const { query } = require('../config/db');

async function create({ ticketId, rating, comments }) {
  await query(
    `MERGE Feedback AS target
     USING (SELECT :ticketId AS TicketID, :rating AS Rating, :comments AS Comments) AS source
       ON target.TicketID = source.TicketID
     WHEN MATCHED THEN UPDATE SET Rating = source.Rating, Comments = source.Comments, SubmittedDate = GETDATE()
     WHEN NOT MATCHED THEN INSERT (TicketID, Rating, Comments) VALUES (source.TicketID, source.Rating, source.Comments);`,
    { ticketId, rating, comments }
  );
}

async function metrics() {
  const rows = await query('SELECT COUNT(*) totalResponses, ROUND(AVG(Rating), 2) averageRating FROM Feedback');
  return rows[0];
}

module.exports = { create, metrics };
