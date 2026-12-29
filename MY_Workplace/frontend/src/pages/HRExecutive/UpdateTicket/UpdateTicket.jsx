import { Button, Card, CardContent, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { masterApi, ticketApi } from '../../../api/services';
import Loader from '../../../components/Loader/Loader';
import PriorityBadge from '../../../components/PriorityBadge/PriorityBadge';
import TicketStatusBadge from '../../../components/TicketStatusBadge/TicketStatusBadge';
import TicketTimeline from '../../../components/TicketTimeline/TicketTimeline';
import CSATFeedbackCard from '../../../components/CSATFeedbackCard/CSATFeedbackCard';
import { formatDate } from '../../../utils/formatters';
import { useAuth } from '../../../context/AuthContext';
import AttachmentUploader from '../../../components/AttachmentUploader/AttachmentUploader';
import TicketAttachments from '../../../components/TicketAttachments/TicketAttachments';

function UpdateTicket() {
  const { id } = useParams();
  const { role } = useAuth();
  const { register, handleSubmit, reset } = useForm();
  const [ticket, setTicket] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [history, setHistory] = useState([]);
  const [files, setFiles] = useState([]);
  const navigate = useNavigate();

  const loadTicket = useCallback(() => {
    Promise.all([ticketApi.get(id), ticketApi.history(id), masterApi.statuses()]).then(([ticketRes, historyRes, statusRes]) => {
      const ticketData = ticketRes.data;
      setTicket(ticketData);
      setHistory(historyRes.data || []);
      
      const isResolved = ticketData.StatusName === 'Resolved';
      const isApproved = ticketData.CloseApproved;
      const requiresApproval = Boolean(ticketData.IsApprovalRequired);
      const allowedStatuses = statusRes.data || [];
      const filtered = allowedStatuses.filter((s) => {
        if (s.StatusName === 'Reopened') return false;
        if (s.StatusName === 'Closed' && requiresApproval && !isResolved && !isApproved) return false;
        return true;
      });
      setStatuses(filtered);
      reset({ statusId: ticketData.StatusID, remarks: '' });
    });
  }, [id, reset]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleRequestClose = async (remarks) => {
    try {
      await ticketApi.requestClose(id, { remarks: remarks || 'Requested direct closure' });
      toast.success('Direct closure request submitted to superior');
      window.dispatchEvent(new CustomEvent('ticket-updated', { detail: { ticketId: id } }));
      try { localStorage.setItem('ticket-updated', JSON.stringify({ ticketId: id, at: Date.now() })); } catch { /* custom event still refreshes this window */ }
      loadTicket();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleApproveClose = async (remarks) => {
    try {
      await ticketApi.approveClose(id, { remarks: remarks || 'Approved direct closure' });
      toast.success('Direct closure approved. Close option is now available.');
      window.dispatchEvent(new CustomEvent('ticket-updated', { detail: { ticketId: id } }));
      try { localStorage.setItem('ticket-updated', JSON.stringify({ ticketId: id, at: Date.now() })); } catch { /* custom event still refreshes this window */ }
      loadTicket();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const onSubmit = async (values) => {
    if (values.statusId === 'request_close') {
      await handleRequestClose(values.remarks);
      return;
    }
    if (values.statusId === 'approve_close') {
      await handleApproveClose(values.remarks);
      return;
    }
    if (values.statusId === 'request_close_pending') {
      return;
    }
    try {
      await ticketApi.status(id, values);
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        await ticketApi.upload(id, formData);
      }
      toast.success('Ticket updated');
      setFiles([]);
      window.dispatchEvent(new CustomEvent('ticket-updated', { detail: { ticketId: id } }));
      try {
        localStorage.setItem('ticket-updated', JSON.stringify({ ticketId: id, at: Date.now() }));
      } catch {
        // The current window still receives the custom event when storage is unavailable.
      }
      navigate(`/tickets/${id}`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (!ticket) return <Loader />;

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 8 }}>
        <Stack spacing={2}>
          {(ticket.FeedbackRating !== undefined && ticket.FeedbackRating !== null || ['Resolved', 'Closed'].includes(ticket.StatusName)) && (
            <CSATFeedbackCard ticket={ticket} />
          )}

          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" mb={2}>
                <div>
                  <Typography variant="h2">{ticket.TicketNumber}</Typography>
                  <Typography color="text.secondary">{ticket.Subject}</Typography>
                </div>
                <Stack direction="row" spacing={1}><PriorityBadge priority={ticket.PriorityName} /><TicketStatusBadge status={ticket.StatusName} /></Stack>
              </Stack>
              <Grid container spacing={1.5} mb={2}>
                <Grid size={{ xs: 12, sm: 6 }}><Typography variant="caption">Employee</Typography><Typography fontWeight={700}>{ticket.EmployeeName}</Typography></Grid>
                <Grid size={{ xs: 12, sm: 6 }}><Typography variant="caption">Resolution Due</Typography><Typography fontWeight={700}>{formatDate(ticket.ResolutionDue)}</Typography></Grid>
                <Grid size={12}><Typography variant="caption">Description</Typography><Typography>{ticket.Description || '-'}</Typography></Grid>
              </Grid>

              <TicketAttachments ticketId={id} attachments={ticket.attachments} />

              <form onSubmit={handleSubmit(onSubmit)}>
                <Stack spacing={2}>
                  <TextField select label="New Status" defaultValue={ticket.StatusID} {...register('statusId', { required: true })}>
                    {statuses.map((status) => <MenuItem key={status.StatusID} value={status.StatusID}>{status.StatusName}</MenuItem>)}
                    
                    {Boolean(ticket.IsApprovalRequired) && ticket.StatusName !== 'Resolved' && ticket.StatusName !== 'Closed' && !ticket.CloseApproved && (
                      !ticket.CloseApprovalPending ? (
                        <MenuItem value="request_close" sx={{ color: 'warning.dark', fontWeight: 600 }}>
                          Closed (Request Approval)
                        </MenuItem>
                      ) : (
                        [
                          <MenuItem key="pending" value="request_close_pending" disabled>
                            Closed (Approval Pending...)
                          </MenuItem>,
                          ['HR Head', 'HR Manager'].includes(role) && (
                            <MenuItem key="approve" value="approve_close" sx={{ color: 'success.main', fontWeight: 600 }}>
                              Approve Direct Closure
                            </MenuItem>
                          )
                        ].filter(Boolean)
                      )
                    )}
                  </TextField>
                  <TextField multiline minRows={4} label="Remarks" {...register('remarks')} />
                  <AttachmentUploader files={files} onChange={setFiles} />
                  <Button type="submit" variant="contained">Update Ticket</Button>
                </Stack>
              </form>
            </CardContent>
          </Card>
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}><TicketTimeline history={history} /></Grid>
    </Grid>
  );
}

export default UpdateTicket;
