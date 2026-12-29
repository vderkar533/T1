import { Box, Card, CardContent, Grid, Typography } from '@mui/material';
import { compactNumber } from '../../utils/formatters';

const CARD_COLORS = {
  'Total Tickets': { bg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', text: '#1e40af', iconBg: '#3b82f6', border: '#bfdbfe' },
  'Resolved Tickets': { bg: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', text: '#065f46', iconBg: '#10b981', border: '#a7f3d0' },
  'Pending Tickets': { bg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', text: '#92400e', iconBg: '#f59e0b', border: '#fde68a' },
  'CSAT Rating': { bg: 'linear-gradient(135deg, #fefce8 0%, #fef9c3 100%)', text: '#854d0e', iconBg: '#eab308', border: '#fde047' },
  'CSAT Score': { bg: 'linear-gradient(135deg, #fefce8 0%, #fef9c3 100%)', text: '#854d0e', iconBg: '#eab308', border: '#fde047' },
  'Open Tickets': { bg: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)', text: '#991b1b', iconBg: '#ef4444', border: '#fecaca' }
};

function DashboardCards({ cards = [] }) {
  return (
    <Grid container spacing={1.5}>
      {cards.map((card) => {
        const Icon = card.icon;
        const styleTheme = CARD_COLORS[card.label] || CARD_COLORS['Total Tickets'];

        return (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={card.label}>
            <Card
              sx={{
                borderRadius: 2.5,
                border: `1px solid ${styleTheme.border}`,
                boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                background: styleTheme.bg,
                height: '100%'
              }}
            >
              <CardContent
                sx={{
                  p: '14px 16px !important',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5
                }}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    variant="caption"
                    noWrap
                    sx={{
                      display: 'block',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      color: styleTheme.text,
                      opacity: 0.85,
                      fontSize: '0.68rem'
                    }}
                  >
                    {card.label}
                  </Typography>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 900,
                      color: styleTheme.text,
                      mt: 0.25,
                      lineHeight: 1.15,
                      fontSize: '1.55rem'
                    }}
                  >
                    {typeof card.value === 'number' ? compactNumber(card.value) : card.value}
                  </Typography>
                  {card.helper && (
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{
                        color: styleTheme.text,
                        opacity: 0.78,
                        display: 'block',
                        mt: 0.4,
                        fontSize: '0.68rem',
                        fontWeight: 600
                      }}
                    >
                      {card.helper}
                    </Typography>
                  )}
                </Box>
                {Icon && (
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: '12px',
                      bgcolor: styleTheme.iconBg,
                      color: '#ffffff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '1.15rem',
                      flexShrink: 0,
                      boxShadow: '0 6px 14px rgba(15, 23, 42, 0.14)'
                    }}
                  >
                    <Icon />
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}

export default DashboardCards;
