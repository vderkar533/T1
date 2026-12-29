import { Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { ticketApi } from '../../../api/services';
import EmptyState from '../../../components/EmptyState/EmptyState';
import Loader from '../../../components/Loader/Loader';
import TicketTable from '../../../components/TicketTable/TicketTable';
import Pagination from '../../../components/Pagination/Pagination';
import { escalationLevels } from '../../../constants/brdData';

function Escalations() {
  const [tickets, setTickets] = useState(null);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0 });
  const [page, setPage] = useState(1);

  const handleRefresh = useCallback((silent = false) => {
    ticketApi.list(
      { page, limit: 20, escalationOnly: true, sortBy: 'ResolutionDue', sortOrder: 'ASC' },
      silent ? { skipLoader: true } : {}
    ).then((res) => {
      setTickets(res.data || []);
      setMeta(res.meta || { page, limit: 20, total: 0 });
    }).catch(() => setTickets([]));
  }, [page]);

  useEffect(() => {
    handleRefresh(false);
  }, [handleRefresh]);

  useEffect(() => {
    const refresh = () => handleRefresh(true);
    const handleStorage = (event) => {
      if (event.key === 'ticket-updated') refresh();
    };
    window.addEventListener('ticket-updated', refresh);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refresh);
    const intervalId = window.setInterval(refresh, 60000);
    return () => {
      window.removeEventListener('ticket-updated', refresh);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refresh);
      window.clearInterval(intervalId);
    };
  }, [handleRefresh]);

  if (!tickets) return <Loader />;

  return (
    <Stack spacing={2}>
      <Card>
        <CardContent>
          <Typography className="section-title">Escalation Queue</Typography>
          <Typography variant="body2" color="text.secondary">Tickets escalated to you, including their latest status and actions.</Typography>
        </CardContent>
      </Card>
      <Grid container spacing={2}>
        {escalationLevels.map((level) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={level.level}>
            <Card>
              <CardContent>
                <Typography fontWeight={800}>{level.level}</Typography>
                <Typography color="primary" fontWeight={700}>{level.owner}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {tickets.length ? <TicketTable tickets={tickets} updatePath={(ticket) => `/hr-executive/tickets/${ticket.TicketID}/update`} onRefresh={handleRefresh} /> : <EmptyState title="No escalations" message="SLA escalation tickets will appear here." />}
      <Pagination {...meta} onChange={setPage} />
    </Stack>
  );
}

export default Escalations;
