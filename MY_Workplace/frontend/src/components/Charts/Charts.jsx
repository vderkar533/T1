import { Box, Card, CardContent, Chip, Grid, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import {
  ArcElement, BarElement, CategoryScale, Chart as ChartJS,
  Legend, LinearScale, Tooltip
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { FiCalendar, FiLayers, FiPieChart, FiStar, FiTrendingUp } from 'react-icons/fi';
import PriorityBadge from '../PriorityBadge/PriorityBadge';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const CHART_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899',
  '#06b6d4', '#f97316', '#84cc16', '#6366f1', '#a855f7'
];

const CARD_SX = {
  borderRadius: 2.5,
  border: '1px solid #e2e8f0',
  boxShadow: '0 2px 10px rgba(15,23,42,0.03)',
  height: '100%',
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden'
};

const CONTENT_SX = {
  p: '14px 18px !important',
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column'
};

const HEADER_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 1.5,
  mb: 1.25,
  flexShrink: 0
};

const ICON_BOX_SX = (bg, color) => ({
  width: 30,
  height: 30,
  borderRadius: 2,
  bgcolor: bg,
  color,
  display: 'grid',
  placeItems: 'center',
  fontSize: '0.95rem',
  flexShrink: 0
});

const CHIP_SX = {
  bgcolor: '#f8fafc',
  color: '#475569',
  border: '1px solid #e2e8f0',
  fontWeight: 700,
  height: 22,
  fontSize: '0.67rem',
  flexShrink: 0
};

function CardHeader({ icon: Icon, iconBg, iconColor, title, subtitle, chipLabel, chipColor }) {
  return (
    <Box sx={HEADER_SX}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
        <Box sx={ICON_BOX_SX(iconBg, iconColor)}>
          <Icon />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, fontSize: '0.86rem', lineHeight: 1.2, color: '#0f172a' }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" noWrap sx={{ display: 'block', color: '#64748b', fontSize: '0.66rem', lineHeight: 1.3, mt: 0.1 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      {chipLabel && (
        <Chip
          label={chipLabel}
          size="small"
          color={chipColor || 'default'}
          sx={chipColor ? { fontWeight: 700, height: 22, fontSize: '0.67rem', flexShrink: 0 } : CHIP_SX}
        />
      )}
    </Box>
  );
}

function CategoryDistributionChart({ data = [] }) {
  const totalTickets = data.reduce((acc, curr) => acc + Number(curr.total || 0), 0);

  return (
    <Card sx={CARD_SX}>
      <CardContent sx={CONTENT_SX}>
        <CardHeader
          icon={FiPieChart}
          iconBg="#eff6ff"
          iconColor="#2563eb"
          title="Category Distribution"
          subtitle="Tickets by HR category"
          chipLabel={`${totalTickets} Total`}
          chipColor="primary"
        />

        {!data.length ? (
          <Box sx={{ flex: 1, minHeight: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2, bgcolor: '#f8fafc', border: '1px dashed #e2e8f0' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>No category data for this period.</Typography>
          </Box>
        ) : (
          <Grid container spacing={1.5} sx={{ flex: 1, minHeight: 0, alignItems: 'center' }}>
            <Grid size={5} sx={{ height: '100%', minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Box sx={{ width: '100%', height: '100%', maxHeight: 165, maxWidth: 165, position: 'relative' }}>
                <Doughnut
                  data={{
                    labels: data.map((item) => item.CategoryName),
                    datasets: [{
                      data: data.map((item) => item.total),
                      backgroundColor: CHART_COLORS.slice(0, data.length),
                      borderWidth: 2,
                      borderColor: '#ffffff'
                    }]
                  }}
                  options={{
                    plugins: { legend: { display: false } },
                    cutout: '66%',
                    responsive: true,
                    maintainAspectRatio: false
                  }}
                />
              </Box>
            </Grid>

            <Grid size={7} sx={{ height: '100%', minHeight: 0, display: 'flex', alignItems: 'center' }}>
              <Stack spacing={0.6} sx={{ width: '100%', maxHeight: '100%', overflowY: 'auto', pr: 0.5 }}>
                {data.slice(0, 6).map((item, idx) => {
                  const val = Number(item.total || 0);
                  const pct = totalTickets ? Math.round((val / totalTickets) * 100) : 0;
                  return (
                    <Box key={item.CategoryName} sx={{ p: '4px 8px', borderRadius: 1.25, bgcolor: '#f8fafc', border: '1px solid #f1f5f9' }}>
                      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto auto', columnGap: 1, alignItems: 'center' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: CHART_COLORS[idx % CHART_COLORS.length], flexShrink: 0 }} />
                          <Typography variant="caption" fontWeight={600} noWrap sx={{ fontSize: '0.7rem', color: '#1e293b' }}>{item.CategoryName}</Typography>
                        </Box>
                        <Typography variant="caption" fontWeight={800} noWrap sx={{ fontSize: '0.7rem', color: '#0f172a' }}>{val}</Typography>
                        <Typography variant="caption" fontWeight={700} color="text.secondary" noWrap sx={{ minWidth: 30, textAlign: 'right', fontSize: '0.67rem' }}>{pct}%</Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            </Grid>
          </Grid>
        )}
      </CardContent>
    </Card>
  );
}

function CSATAnalyticsCard({ csat = {}, csatBreakdown = [] }) {
  const avgRating = csat.averageRating !== undefined && csat.averageRating !== null ? Number(csat.averageRating) : null;
  const totalResponses = Number(csat.responses || 0);

  return (
    <Card sx={CARD_SX}>
      <CardContent sx={CONTENT_SX}>
        <CardHeader
          icon={FiStar}
          iconBg="#fefce8"
          iconColor="#ca8a04"
          title="Customer Satisfaction"
          subtitle="Resolution feedback score"
          chipLabel={`${totalResponses} response${totalResponses === 1 ? '' : 's'}`}
        />

        {!totalResponses ? (
          <Box sx={{ flex: 1, minHeight: 110, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 2, bgcolor: '#fafafa', border: '1px dashed #e2e8f0', textAlign: 'center', px: 2 }}>
            <Box sx={{ width: 38, height: 38, borderRadius: '50%', bgcolor: '#fef9c3', color: '#ca8a04', display: 'grid', placeItems: 'center', fontSize: '1.15rem', mb: 0.75 }}>{'\u2605'}</Box>
            <Typography variant="caption" fontWeight={800} sx={{ color: '#0f172a' }}>No feedback yet</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.66rem', mt: 0.25 }}>Ratings appear after closed tickets receive feedback.</Typography>
          </Box>
        ) : (
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Paper variant="outlined" sx={{ px: 2, py: 2.25, textAlign: 'center', borderRadius: 2.5, bgcolor: '#fefce8', borderColor: '#fef08a', minWidth: 108, flexShrink: 0 }}>
              <Typography variant="h4" sx={{ fontWeight: 900, color: '#a16207', lineHeight: 1, fontSize: '2rem' }}>
                {avgRating?.toFixed(1)}
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#ca8a04', display: 'block', mt: 0.6, fontSize: '0.66rem' }}>
                {avgRating !== null ? 'Out of 5.0 ★' : 'No Ratings'}
              </Typography>
            </Paper>

            <Stack spacing={0.9} sx={{ flex: 1, minWidth: 0 }}>
              {[5, 4, 3, 2, 1].map((stars) => {
                const found = csatBreakdown.find((item) => Number(item.Rating) === stars);
                const count = found ? Number(found.total) : 0;
                const pct = totalResponses ? Math.round((count / totalResponses) * 100) : 0;
                return (
                  <Box key={stars} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="caption" fontWeight={700} sx={{ width: 26, fontSize: '0.69rem', flexShrink: 0, color: '#334155' }}>{stars}★</Typography>
                    <Box sx={{ flex: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 7,
                          borderRadius: 99,
                          bgcolor: '#f1f5f9',
                          '& .MuiLinearProgress-bar': { bgcolor: stars >= 4 ? '#10b981' : stars === 3 ? '#f59e0b' : '#ef4444', borderRadius: 99 }
                        }}
                      />
                    </Box>
                    <Typography variant="caption" fontWeight={800} sx={{ width: 22, textAlign: 'right', fontSize: '0.69rem', flexShrink: 0, color: '#334155' }}>{count}</Typography>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function PriorityBreakdownCard({ priorityData = [], counts = {} }) {
  const sumPriorities = priorityData.reduce((acc, p) => acc + Number(p.total || 0), 0);
  const total = sumPriorities || Number(counts.total || 0);
  const safeDenom = total || 1;
  const priorityStyles = {
    P1: { color: '#dc2626', track: '#fee2e2' },
    P2: { color: '#ea580c', track: '#ffedd5' },
    P3: { color: '#2563eb', track: '#dbeafe' },
    P4: { color: '#059669', track: '#d1fae5' }
  };
  const sortedPriorities = [...priorityData]
    .sort((a, b) => ['P1', 'P2', 'P3', 'P4'].indexOf(a.PriorityName) - ['P1', 'P2', 'P3', 'P4'].indexOf(b.PriorityName))
    .slice(0, 4);

  return (
    <Card sx={CARD_SX}>
      <CardContent sx={CONTENT_SX}>
        <CardHeader
          icon={FiTrendingUp}
          iconBg="#fff7ed"
          iconColor="#ea580c"
          title="Priority Distribution"
          subtitle="Tickets by SLA urgency"
          chipLabel={`${total} total`}
        />

        {!priorityData.length ? (
          <Box sx={{ flex: 1, minHeight: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2, bgcolor: '#f8fafc', border: '1px dashed #e2e8f0' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>No priority metrics for this period.</Typography>
          </Box>
        ) : (
          <Stack spacing={1.25} sx={{ flex: 1, justifyContent: 'center', minHeight: 0 }}>
            {sortedPriorities.map((p) => {
              const count = Number(p.total || 0);
              const pct = Math.round((count / safeDenom) * 100);
              const style = priorityStyles[p.PriorityName] || { color: '#64748b', track: '#e2e8f0' };
              return (
                <Box key={p.PriorityName}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                      <PriorityBadge priority={p.PriorityName} />
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {count} ticket{count === 1 ? '' : 's'}
                      </Typography>
                    </Box>
                    <Typography variant="caption" fontWeight={800} sx={{ fontSize: '0.72rem', color: '#334155', flexShrink: 0 }}>{pct}%</Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={pct}
                    sx={{
                      height: 6,
                      borderRadius: 99,
                      bgcolor: style.track,
                      '& .MuiLinearProgress-bar': { bgcolor: style.color, borderRadius: 99 }
                    }}
                  />
                </Box>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

const TREND_META = {
  all: { bucketKey: 'month', title: 'Monthly Ticket Trend', subtitle: 'Last 12 months overview', chip: 'Month-wise' },
  year: { bucketKey: 'year', title: 'Yearly Ticket Trend', subtitle: 'Last 5 years overview', chip: 'Year-wise' },
  month: { bucketKey: 'month', title: 'Monthly Ticket Trend', subtitle: 'Last 12 months overview', chip: 'Month-wise' },
  week: { bucketKey: 'week', title: 'Weekly Ticket Trend', subtitle: 'Last 12 weeks overview', chip: 'Week-wise' },
  day: { bucketKey: 'day', title: 'Daily Ticket Trend', subtitle: 'Last 14 days overview', chip: 'Day-wise' }
};

function TimeAnalyticsChart({ trends = {}, selectedPeriod = 'all' }) {
  const meta = TREND_META[selectedPeriod] || TREND_META.all;
  const series = Array.isArray(trends?.[meta.bucketKey]) ? trends[meta.bucketKey] : [];
  const totalInRange = series.reduce((sum, item) => sum + Number(item.total || 0), 0);

  return (
    <Card sx={CARD_SX}>
      <CardContent sx={CONTENT_SX}>
        <CardHeader
          icon={FiCalendar}
          iconBg="#eff6ff"
          iconColor="#2563eb"
          title={meta.title}
          subtitle={`${meta.subtitle} • ${totalInRange} ticket${totalInRange === 1 ? '' : 's'}`}
          chipLabel={meta.chip}
        />

        {!series.length ? (
          <Box sx={{ flex: 1, minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography variant="caption" color="text.secondary">No trend data available.</Typography>
          </Box>
        ) : (
          <Box sx={{ flex: 1, minHeight: 130, width: '100%', position: 'relative' }}>
            <Bar
              data={{
                labels: series.map((item) => item.label),
                datasets: [
                  {
                    label: 'Total',
                    data: series.map((item) => Number(item.total || 0)),
                    backgroundColor: '#3b82f6',
                    borderRadius: 5,
                    maxBarThickness: 24
                  },
                  {
                    label: 'Pending',
                    data: series.map((item) => Number(item.pending || 0)),
                    backgroundColor: '#f59e0b',
                    borderRadius: 5,
                    maxBarThickness: 24
                  },
                  {
                    label: 'Resolved',
                    data: series.map((item) => Number(item.resolved || 0)),
                    backgroundColor: '#10b981',
                    borderRadius: 5,
                    maxBarThickness: 24
                  }
                ]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                  legend: {
                    position: 'top',
                    align: 'end',
                    labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, padding: 12, font: { size: 10.5, weight: 600 } }
                  }
                },
                scales: {
                  x: { grid: { display: false }, ticks: { font: { size: 10, weight: 600 }, color: '#475569' } },
                  y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { precision: 0, font: { size: 9.5 } } }
                }
              }}
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function StatusBreakdownChart({ data = [], counts = {} }) {
  const statusCounts = Object.fromEntries(data.map((item) => [item.StatusName, Number(item.total || 0)]));
  const total = Number(counts.total ?? data.reduce((sum, item) => sum + Number(item.total || 0), 0));
  const resolved = Number(counts.resolved ?? statusCounts.Resolved ?? 0) + Number(counts.closed ?? statusCounts.Closed ?? 0);
  const pending = Math.max(0, total - resolved);

  return (
    <Card sx={CARD_SX}>
      <CardContent sx={CONTENT_SX}>
        <CardHeader
          icon={FiLayers}
          iconBg="#ecfdf5"
          iconColor="#059669"
          title="Status Analytics"
          subtitle="Total vs pending vs resolved"
          chipLabel={`${total} ticket${total === 1 ? '' : 's'}`}
        />

        <Box sx={{ flex: 1, minHeight: 130, width: '100%', position: 'relative' }}>
          <Bar
            data={{
              labels: ['Total Tickets', 'Pending', 'Resolved'],
              datasets: [{
                label: 'Tickets',
                data: [total, pending, resolved],
                backgroundColor: ['#3b82f6', '#f59e0b', '#10b981'],
                borderRadius: 6,
                barThickness: 32
              }]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { grid: { display: false }, ticks: { font: { size: 10.5, weight: 600 }, color: '#475569' } },
                y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { precision: 0, font: { size: 9.5 } } }
              }
            }}
          />
        </Box>
      </CardContent>
    </Card>
  );
}

export function DashboardCharts({ metrics, selectedPeriod = 'all' }) {
  if (!metrics) return null;

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'grid',
        gridTemplateRows: { xs: 'auto', md: 'minmax(0, 1fr) minmax(0, 1.05fr)' },
        gap: 1.5
      }}
    >
      {/* Row 1: Category | CSAT | Priority */}
      <Grid container spacing={1.5} sx={{ minHeight: 0, height: '100%' }}>
        <Grid size={{ xs: 12, md: 4 }} sx={{ minHeight: { xs: 220, md: 0 }, height: { md: '100%' } }}>
          <CategoryDistributionChart data={metrics.categoryDistribution} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} sx={{ minHeight: { xs: 220, md: 0 }, height: { md: '100%' } }}>
          <CSATAnalyticsCard csat={metrics.csat} csatBreakdown={metrics.csatBreakdown} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} sx={{ minHeight: { xs: 220, md: 0 }, height: { md: '100%' } }}>
          <PriorityBreakdownCard priorityData={metrics.priorityDistribution} counts={metrics.counts} />
        </Grid>
      </Grid>

      {/* Row 2: Time-Wise Trend (wide) | Status Analytics */}
      <Grid container spacing={1.5} sx={{ minHeight: 0, height: '100%' }}>
        <Grid size={{ xs: 12, md: 8 }} sx={{ minHeight: { xs: 230, md: 0 }, height: { md: '100%' } }}>
          <TimeAnalyticsChart trends={metrics.trends} selectedPeriod={selectedPeriod} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} sx={{ minHeight: { xs: 230, md: 0 }, height: { md: '100%' } }}>
          <StatusBreakdownChart data={metrics.statusDistribution} counts={metrics.counts} />
        </Grid>
      </Grid>
    </Box>
  );
}
