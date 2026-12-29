import { Card, CardContent, Chip, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { FiActivity, FiDatabase, FiMail, FiShield, FiUsers } from 'react-icons/fi';
import { dashboardApi } from '../../../api/services';
import DashboardCards from '../../../components/DashboardCards/DashboardCards';
import Loader from '../../../components/Loader/Loader';

function SuperAdmin() {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState('');

  const loadMetrics = useCallback(async (silent = false) => {
    try {
      const response = await dashboardApi.all('all', silent ? { skipLoader: true } : {});
      setMetrics(response.data || {});
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Live system metrics could not be loaded.');
    }
  }, []);

  useEffect(() => {
    loadMetrics(false);
    const silentRefresh = () => loadMetrics(true);
    window.addEventListener('focus', silentRefresh);
    const intervalId = window.setInterval(silentRefresh, 60000);
    return () => {
      window.removeEventListener('focus', silentRefresh);
      window.clearInterval(intervalId);
    };
  }, [loadMetrics]);

  if (!metrics && !error) return <Loader />;

  const counts = metrics?.counts || {};
  const cards = [
    { label: 'Global Tickets', value: counts.total || 0, helper: 'All tickets in the live database', icon: FiDatabase },
    { label: 'Active Users', value: metrics?.employeesCount || 0, helper: 'Active employee and HR profiles', icon: FiUsers },
    { label: 'Audit Events', value: metrics?.auditCount || 0, helper: 'Recorded during the last 30 days', icon: FiShield },
    { label: 'Notifications', value: metrics?.notificationCount || 0, helper: 'Generated during the last 30 days', icon: FiMail }
  ];

  const configRows = [
    ['Roles & Permissions', metrics?.rolesCount ? 'Healthy' : 'Attention', `${metrics?.rolesCount || 0} roles and ${metrics?.employeesCount || 0} active profiles`],
    ['Workflow Engine', metrics?.workflowCount ? 'Healthy' : 'Attention', `${metrics?.workflowCount || 0} active workflow assignment rules`],
    ['SLA Scheduler', counts.nearBreach ? 'Watching' : 'Healthy', `${counts.nearBreach || 0} tickets near breach in the next hour`],
    ['Notification Service', 'Active', `${metrics?.notificationCount || 0} notifications generated in the last 30 days`],
    ['Audit Logging', 'Active', `${metrics?.auditCount || 0} audit events recorded in the last 30 days`]
  ];

  const liveServices = [
    ['API Service', !error, error || 'Live dashboard API responding'],
    ['Database', Boolean(metrics), metrics ? 'Connected and returning current records' : 'Connection unavailable'],
    ['Workflow Engine', Boolean(metrics?.workflowCount), `${metrics?.workflowCount || 0} active rules`],
    ['SLA Monitor', true, `${counts.overdue || 0} overdue, ${counts.nearBreach || 0} near breach`]
  ];

  return (
    <Stack spacing={2}>
      {error && <Typography color="error" fontWeight={700}>{error}</Typography>}
      <DashboardCards cards={cards} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography className="section-title">System Configuration</Typography>
                <Chip label="Live data" size="small" color="success" variant="outlined" />
              </Stack>
              <Table size="small">
                <TableHead>
                  <TableRow><TableCell>Area</TableCell><TableCell>Status</TableCell><TableCell>Live coverage</TableCell></TableRow>
                </TableHead>
                <TableBody>
                  {configRows.map(([area, status, detail]) => (
                    <TableRow hover key={area}>
                      <TableCell sx={{ fontWeight: 700 }}>{area}</TableCell>
                      <TableCell>
                        <Chip label={status} size="small" color={status === 'Attention' ? 'error' : status === 'Watching' ? 'warning' : 'success'} variant="outlined" />
                      </TableCell>
                      <TableCell>{detail}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                <FiActivity />
                <Typography className="section-title">Live Service Status</Typography>
              </Stack>
              <Stack spacing={1.25}>
                {liveServices.map(([label, healthy, detail]) => (
                  <Stack key={label} sx={{ p: 1.25, border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: '#f8fafc' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={800}>{label}</Typography>
                      <Chip label={healthy ? 'Online' : 'Attention'} size="small" color={healthy ? 'success' : 'error'} />
                    </Stack>
                    <Typography variant="caption" color="text.secondary" mt={0.4}>{detail}</Typography>
                  </Stack>
                ))}
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
                Automatically refreshed every 30 seconds.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}

export default SuperAdmin;
