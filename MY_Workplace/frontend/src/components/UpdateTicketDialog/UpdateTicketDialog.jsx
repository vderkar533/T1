import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Card, CardContent, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { masterApi, ticketApi } from '../../api/services';
import Loader from '../Loader/Loader';
import PriorityBadge from '../PriorityBadge/PriorityBadge';
import TicketStatusBadge from '../TicketStatusBadge/TicketStatusBadge';
import TicketTimeline from '../TicketTimeline/TicketTimeline';
import { formatDate } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import AttachmentUploader from '../AttachmentUploader/AttachmentUploader';
import TicketAttachments from '../TicketAttachments/TicketAttachments';

function UpdateTicketDialog({ ticketId, open, onClose, onRefresh }) {
  const { role } = useAuth();
  const { register, handleSubmit, reset } = useForm();
  const [ticket, setTicket] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);

  const loadTicket = useCallback(() => {
    if (!ticketId) return;
    setLoading(true);
    Promise.all([ticketApi.get(ticketId), ticketApi.history(ticketId), masterApi.statuses()])
      .then(([ticketRes, historyRes, statusRes]) => {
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
      })
      .catch((error) => {
        toast.error('Failed to load ticket details');
        console.error(error);
      })
      .finally(() => setLoading(false));
  }, [ticketId, reset]);

  useEffect(() => {
    if (open && ticketId) {
      loadTicket();
    } else {
      setTicket(null);
      setStatuses([]);
      setHistory([]);
      setFiles([]);
    }
  }, [ticketId, open, loadTicket]);

  const handleRequestClose = async (remarks) => {
    try {
      await ticketApi.requestClose(ticketId, { remarks: remarks || 'Requested direct closure via quick update' });
      toast.success('Direct closure request submitted to superior');
      window.dispatchEvent(new CustomEvent('ticket-updated', { detail: { ticketId } }));
      try { localStorage.setItem('ticket-updated', JSON.stringify({ ticketId, at: Date.now() })); } catch { /* custom event still refreshes this window */ }
      loadTicket();
      if (onRefresh) onRefresh();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleApproveClose = async (remarks) => {
    try {
      await ticketApi.approveClose(ticketId, { remarks: remarks || 'Approved direct closure via quick update' });
      toast.success('Direct closure approved. Close option is now available.');
      window.dispatchEvent(new CustomEvent('ticket-updated', { detail: { ticketId } }));
      try { localStorage.setItem('ticket-updated', JSON.stringify({ ticketId, at: Date.now() })); } catch { /* custom event still refreshes this window */ }
      loadTicket();
      if (onRefresh) onRefresh();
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
      await ticketApi.status(ticketId, values);
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        await ticketApi.upload(ticketId, formData);
      }
      toast.success('Ticket updated successfully');
      setFiles([]);
      window.dispatchEvent(new CustomEvent('ticket-updated', { detail: { ticketId } }));
      try {
        localStorage.setItem('ticket-updated', JSON.stringify({ ticketId, at: Date.now() }));
      } catch {
        // The current window still receives the custom event when storage is unavailable.
      }
      if (onRefresh) onRefresh();
      onClose();
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (!open) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="lg" 
      fullWidth 
      scroll="body"
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
        }
      }}
    >
      <DialogTitle sx={{ m: 0, p: 3, borderBottom: '1px solid #e2e8f0' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack spacing={0.5}>
            {ticket && (
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" gap={1}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
                  Update Ticket {ticket.TicketNumber}
                </Typography>
                <PriorityBadge priority={ticket.PriorityName} />
                <TicketStatusBadge status={ticket.StatusName} />
              </Stack>
            )}
            <Typography variant="body2" color="text.secondary">
              Modify ticket status and add action remarks
            </Typography>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: 3, bgcolor: '#f8fafc' }}>
        {loading || !ticket ? (
          <Loader minHeight={300} />
        ) : (
          <Grid container spacing={3} mt={-1}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Stack spacing={3}>
                <Card sx={{ boxShadow: 'none', border: '1px solid #e2e8f0' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Grid container spacing={2.5} sx={{ mb: 5 }}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          Employee
                        </Typography>
                        <Typography fontWeight={700} variant="body2">
                          {ticket.EmployeeName}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          Resolution Due
                        </Typography>
                        <Typography fontWeight={700} variant="body2">
                          {formatDate(ticket.ResolutionDue)}
                        </Typography>
                      </Grid>
                      <Grid size={12}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          Description
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: 'text.primary', lineHeight: 1.6 }}>
                          {ticket.Description || '-'}
                        </Typography>
                      </Grid>
                    </Grid>

                    <TicketAttachments ticketId={ticketId} attachments={ticket.attachments} />

                    <form onSubmit={handleSubmit(onSubmit)}>
                      <Stack spacing={3}>
                        <TextField 
                          select 
                          label="New Status" 
                          defaultValue={ticket.StatusID} 
                          fullWidth
                          {...register('statusId', { required: true })}
                        >
                          {statuses.map((status) => (
                            <MenuItem key={status.StatusID} value={status.StatusID}>
                              {status.StatusName}
                            </MenuItem>
                          ))}
                          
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
                        <TextField 
                          multiline 
                          minRows={4} 
                          label="Remarks" 
                          fullWidth
                          placeholder="Provide details about the status update or actions taken..."
                          {...register('remarks')} 
                        />
                        <AttachmentUploader files={files} onChange={setFiles} />
                        <Button type="submit" variant="contained" size="large" sx={{ py: 1.5, fontWeight: 700 }}>
                          Update Ticket
                        </Button>
                      </Stack>
                    </form>
                  </CardContent>
                </Card>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TicketTimeline history={history} />
            </Grid>
          </Grid>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3, borderTop: '1px solid #e2e8f0' }}>
        <Button variant="outlined" onClick={onClose} sx={{ minWidth: 100 }}>
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default UpdateTicketDialog;
