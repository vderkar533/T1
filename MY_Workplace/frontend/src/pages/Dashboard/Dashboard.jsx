import { Box, Button, ButtonGroup, Stack, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiClock, FiFileText, FiStar } from 'react-icons/fi';
import { dashboardApi } from '../../api/services';
import DashboardCards from '../../components/DashboardCards/DashboardCards';
import { DashboardCharts } from '../../components/Charts/Charts';
import Loader from '../../components/Loader/Loader';
import { useAuth } from '../../context/AuthContext';

const PERIOD_OPTIONS = [
  { key: 'all', label: 'All Time', hint: 'All time' },
  { key: 'year', label: 'Year', hint: 'This year' },
  { key: 'month', label: 'Month', hint: 'This month' },
  { key: 'week', label: 'Week', hint: 'Last 7 days' },
  { key: 'day', label: 'Day', hint: 'Today' }
];

function Dashboard() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('all');
  const [metrics, setMetrics] = useState(null);
  const [loadError, setLoadError] = useState('');

  const loadMetrics = useCallback(async (activePeriod = period, silent = false) => {
    try {
      const res = await dashboardApi.me(activePeriod, silent ? { skipLoader: true } : {});
      setMetrics(res.data);
      setLoadError('');
    } catch (error) {
      if (!silent) setLoadError(error.message || 'Dashboard data could not be loaded.');
    }
  }, [period]);

  useEffect(() => {
    if (role === 'Employee') {
      navigate('/tickets/create', { replace: true });
      return;
    }
    loadMetrics(period, false);
    const silentRefresh = () => loadMetrics(period, true);
    window.addEventListener('focus', silentRefresh);
    const intervalId = window.setInterval(silentRefresh, 60000);
    return () => {
      window.removeEventListener('focus', silentRefresh);
      window.clearInterval(intervalId);
    };
  }, [role, navigate, period, loadMetrics]);

  if (!metrics && !loadError) return <Loader />;
  if (!metrics) {
    return (
      <Stack alignItems="center" justifyContent="center" sx={{ height: '100%' }} spacing={1}>
        <Typography color="error" fontWeight={700}>Dashboard data could not be loaded.</Typography>
        <Button variant="contained" onClick={() => loadMetrics(period, false)}>Retry</Button>
      </Stack>
    );
  }

  const counts = metrics.counts || {};
  const currentRole = role || 'Employee';
  const periodHint = PERIOD_OPTIONS.find((item) => item.key === period)?.hint || 'All time';

  const total = counts.total ?? 0;
  const resolved = (Number(counts.resolved) || 0) + (Number(counts.closed) || 0);
  const pending = Math.max(0, total - resolved);
  const csatVal = metrics.csat?.averageRating !== undefined && metrics.csat?.averageRating !== null
    ? `${metrics.csat.averageRating} / 5`
    : 'N/A';
  const csatResponses = metrics.csat?.responses ?? 0;

  const roleCards = {
    Employee: [
      { label: 'Open Tickets', value: counts.open ?? 0, icon: FiFileText, helper: `${periodHint} • awaiting HR action` },
      { label: 'Pending Tickets', value: pending, icon: FiClock, helper: `${periodHint} • assigned or in progress` },
      { label: 'Resolved Tickets', value: resolved, icon: FiCheckCircle, helper: `${periodHint} • resolved or closed` },
      { label: 'CSAT Score', value: csatVal, icon: FiStar, helper: `${csatResponses} response(s)` }
    ],
    'HR Executive': [
      { label: 'Total Tickets', value: total, icon: FiFileText, helper: `${periodHint} • assigned queue` },
      { label: 'Resolved Tickets', value: resolved, icon: FiCheckCircle, helper: `${periodHint} • resolved or closed` },
      { label: 'Pending Tickets', value: pending, icon: FiClock, helper: `${periodHint} • open or in-progress` },
      { label: 'CSAT Rating', value: csatVal, icon: FiStar, helper: `${csatResponses} rating response(s)` }
    ],
    'HR Manager': [
      { label: 'Total Tickets', value: total, icon: FiFileText, helper: `${periodHint} • assigned queue` },
      { label: 'Resolved Tickets', value: resolved, icon: FiCheckCircle, helper: `${periodHint} • resolved or closed` },
      { label: 'Pending Tickets', value: pending, icon: FiClock, helper: `${periodHint} • active pending` },
      { label: 'CSAT Rating', value: csatVal, icon: FiStar, helper: `${csatResponses} rating response(s)` }
    ],
    'HR Head': [
      { label: 'Total Tickets', value: total, icon: FiFileText, helper: `${periodHint} • across organization` },
      { label: 'Resolved Tickets', value: resolved, icon: FiCheckCircle, helper: `${periodHint} • resolved & closed` },
      { label: 'Pending Tickets', value: pending, icon: FiClock, helper: `${periodHint} • active pending` },
      { label: 'CSAT Rating', value: csatVal, icon: FiStar, helper: `${csatResponses} rating response(s)` }
    ],
    Admin: [
      { label: 'Total Tickets', value: total, icon: FiFileText, helper: `${periodHint} • visible ticket volume` },
      { label: 'Resolved Tickets', value: resolved, icon: FiCheckCircle, helper: `${periodHint} • resolved & closed` },
      { label: 'Pending Tickets', value: pending, icon: FiClock, helper: `${periodHint} • active pending` },
      { label: 'CSAT Rating', value: csatVal, icon: FiStar, helper: `${csatResponses} rating response(s)` }
    ],
    'Super Admin': [
      { label: 'Total Tickets', value: total, icon: FiFileText, helper: `${periodHint} • global ticket volume` },
      { label: 'Resolved Tickets', value: resolved, icon: FiCheckCircle, helper: `${periodHint} • global resolved & closed` },
      { label: 'Pending Tickets', value: pending, icon: FiClock, helper: `${periodHint} • global active pending` },
      { label: 'CSAT Rating', value: csatVal, icon: FiStar, helper: `${csatResponses} rating response(s)` }
    ]
  };

  const cards = roleCards[currentRole] || roleCards['HR Executive'];

  return (
    <Box
      sx={{
        height: { xs: 'auto', md: 'calc(100vh - 100px)' },
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        overflow: { xs: 'visible', md: 'hidden' }
      }}
    >
      {/* Single clean header bar with one period control aligned right */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          flexShrink: 0,
          width: '100%'
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '1.05rem', lineHeight: 1.2 }}>
          Dashboard Analytics
        </Typography>

        <ButtonGroup
          size="small"
          aria-label="Dashboard period filter"
          sx={{
            bgcolor: '#ffffff',
            borderRadius: 2,
            boxShadow: '0 1px 3px rgba(15,23,42,0.06)'
          }}
        >
          {PERIOD_OPTIONS.map((opt) => (
            <Button
              key={opt.key}
              variant={period === opt.key ? 'contained' : 'outlined'}
              onClick={() => setPeriod(opt.key)}
              sx={{
                px: 1.75,
                py: 0.45,
                fontSize: '0.74rem',
                fontWeight: 700,
                textTransform: 'none',
                borderColor: '#e2e8f0'
              }}
            >
              {opt.label}
            </Button>
          ))}
        </ButtonGroup>
      </Box>

      <Box sx={{ flexShrink: 0 }}>
        <DashboardCards cards={cards} />
      </Box>

      <DashboardCharts metrics={metrics} selectedPeriod={period} />
    </Box>
  );
}

export default Dashboard;
