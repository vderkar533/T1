import { Chip, IconButton, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip } from '@mui/material';
import { useState } from 'react';
import { FiEye, FiEdit3, FiStar } from 'react-icons/fi';
import PriorityBadge from '../PriorityBadge/PriorityBadge';
import TicketStatusBadge from '../TicketStatusBadge/TicketStatusBadge';
import EmptyState from '../EmptyState/EmptyState';
import { formatDate } from '../../utils/formatters';
import TicketDetailsDialog from '../TicketDetailsDialog/TicketDetailsDialog';
import UpdateTicketDialog from '../UpdateTicketDialog/UpdateTicketDialog';

function TicketTable({ tickets = [], updatePath, onRefresh }) {
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [selectedUpdateTicketId, setSelectedUpdateTicketId] = useState(null);

  if (!tickets.length) return <EmptyState title="No tickets found" message="Tickets matching your filters will appear here." />;

  return (
    <TableContainer component={Paper} sx={{ border: '1px solid #e2e8f0', boxShadow: 'none' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Ticket No</TableCell>
            <TableCell>Subject</TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>Employee ID</TableCell>
            <TableCell>Employee</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Priority</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>CSAT Rating</TableCell>
            <TableCell>Resolution Due</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tickets.map((ticket) => {
            const hasRating = ticket.FeedbackRating !== undefined && ticket.FeedbackRating !== null;
            return (
              <TableRow hover key={ticket.TicketID}>
                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{ticket.TicketNumber}</TableCell>
                <TableCell>{ticket.Subject}</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>{ticket.EmployeeID || '-'}</TableCell>
                <TableCell>{ticket.EmployeeName || '-'}</TableCell>
                <TableCell>{ticket.CategoryName}</TableCell>
                <TableCell><PriorityBadge priority={ticket.PriorityName} /></TableCell>
                <TableCell><TicketStatusBadge status={ticket.StatusName} /></TableCell>
                <TableCell>
                  {hasRating ? (
                    <Tooltip title={ticket.FeedbackComments ? `Comment: "${ticket.FeedbackComments}"` : 'No comments'}>
                      <Chip 
                        icon={<FiStar style={{ fontSize: '0.85rem', color: '#eab308' }} />}
                        label={`${ticket.FeedbackRating} / 5`}
                        size="small"
                        sx={{ fontWeight: 700, bgcolor: '#fef9c3', color: '#854d0e', border: '1px solid #fef08a' }}
                      />
                    </Tooltip>
                  ) : (
                    '-'
                  )}
                </TableCell>
                <TableCell>
                  {(() => {
                    const dueTime = ticket.ResolutionDue ? new Date(ticket.ResolutionDue).getTime() : null;
                    const now = Date.now();
                    const isClosed = ['Resolved', 'Closed'].includes(ticket.StatusName);
                    const isOverdue = dueTime && dueTime < now && !isClosed;
                    const isNearBreach = dueTime && dueTime > now && (dueTime - now) <= (120 * 60 * 1000) && !isClosed;

                    return (
                      <Stack spacing={0.5} alignItems="flex-start">
                        <span style={{ fontWeight: isOverdue || isNearBreach ? 700 : 400, color: isOverdue ? '#dc2626' : isNearBreach ? '#d97706' : 'inherit' }}>
                          {formatDate(ticket.ResolutionDue)}
                        </span>
                        {isOverdue && (
                          <Chip label="🚨 Overdue" size="small" color="error" sx={{ height: 18, fontSize: '0.68rem', fontWeight: 800 }} />
                        )}
                        {isNearBreach && (
                          <Chip label="⏰ Near Breach" size="small" color="warning" sx={{ height: 18, fontSize: '0.68rem', fontWeight: 800 }} />
                        )}
                      </Stack>
                    );
                  })()}
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="View details">
                    <IconButton size="small" onClick={() => setSelectedTicketId(ticket.TicketID)}><FiEye /></IconButton>
                  </Tooltip>
                  {updatePath && (
                    <Tooltip title="Update ticket">
                      <IconButton size="small" onClick={() => setSelectedUpdateTicketId(ticket.TicketID)}><FiEdit3 /></IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <TicketDetailsDialog 
        ticketId={selectedTicketId} 
        open={!!selectedTicketId} 
        onClose={() => setSelectedTicketId(null)} 
        onRefresh={onRefresh} 
      />
      <UpdateTicketDialog 
        ticketId={selectedUpdateTicketId} 
        open={!!selectedUpdateTicketId} 
        onClose={() => setSelectedUpdateTicketId(null)} 
        onRefresh={onRefresh} 
      />
    </TableContainer>
  );
}

export default TicketTable;
