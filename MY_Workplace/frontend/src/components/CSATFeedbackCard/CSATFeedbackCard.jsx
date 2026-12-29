import { Box, Card, CardContent, Chip, Rating, Stack, Typography } from '@mui/material';
import { FiMessageSquare, FiStar, FiClock } from 'react-icons/fi';
import { formatDate } from '../../utils/formatters';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

function CSATFeedbackCard({ ticket }) {
  if (!ticket) return null;

  const hasFeedback = ticket.FeedbackRating !== undefined && ticket.FeedbackRating !== null;
  const isClosedOrResolved = ['Resolved', 'Closed'].includes(ticket.StatusName);

  if (!hasFeedback && !isClosedOrResolved) {
    return null;
  }

  const ratingVal = Number(ticket.FeedbackRating);
  const ratingText = RATING_LABELS[ratingVal] || `${ratingVal} Stars`;

  return (
    <Card 
      sx={{ 
        boxShadow: 'none', 
        border: '1px solid',
        borderColor: hasFeedback ? '#cbd5e1' : '#e2e8f0',
        background: hasFeedback 
          ? 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)' 
          : '#f8fafc',
        borderRadius: 2,
        overflow: 'hidden'
      }}
    >
      <Box 
        sx={{ 
          bgcolor: hasFeedback ? 'primary.main' : '#64748b', 
          color: '#ffffff', 
          px: 2.5, 
          py: 1.2, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between' 
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <FiStar style={{ fontSize: '1.1rem' }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: '0.3px', color: '#ffffff' }}>
            CSAT Rating & Feedback
          </Typography>
        </Stack>
        {hasFeedback && (
          <Chip 
            label={`${ratingVal} / 5 · ${ratingText}`} 
            size="small"
            sx={{ 
              bgcolor: 'rgba(255, 255, 255, 0.2)', 
              color: '#ffffff', 
              fontWeight: 700,
              fontSize: '0.75rem'
            }} 
          />
        )}
      </Box>

      <CardContent sx={{ p: 2.5 }}>
        {hasFeedback ? (
          <Stack spacing={2}>
            <Stack direction="row" alignItems="center" spacing={2} justifyContent="space-between" flexWrap="wrap" gap={1}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Rating value={ratingVal} readOnly precision={0.5} size="medium" />
                <Typography fontWeight={700} color="text.primary" variant="body1">
                  {ratingText} ({ratingVal}/5)
                </Typography>
              </Stack>

              {ticket.FeedbackDate && (
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <FiClock style={{ fontSize: '0.85rem', color: '#64748b' }} />
                  <Typography variant="caption" color="text.secondary">
                    Submitted: {formatDate(ticket.FeedbackDate)}
                  </Typography>
                </Stack>
              )}
            </Stack>

            <Box 
              sx={{ 
                bgcolor: '#ffffff', 
                borderLeft: '4px solid #3b82f6', 
                p: 2, 
                borderRadius: '0 8px 8px 0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                border: '1px solid #e2e8f0',
                borderLeftWidth: '4px',
                borderLeftColor: 'primary.main'
              }}
            >
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <FiMessageSquare style={{ fontSize: '1rem', marginTop: '3px', color: '#3b82f6', flexShrink: 0 }} />
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Optional Comments / Feedback
                  </Typography>
                  <Typography variant="body2" sx={{ fontStyle: ticket.FeedbackComments ? 'normal' : 'italic', color: ticket.FeedbackComments ? 'text.primary' : 'text.secondary' }}>
                    {ticket.FeedbackComments ? `"${ticket.FeedbackComments}"` : 'No optional comments were provided with this rating.'}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Stack>
        ) : (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <FiClock style={{ fontSize: '1.2rem', color: '#f59e0b' }} />
            <Box>
              <Typography variant="body2" fontWeight={600} color="text.primary">
                CSAT Survey Sent (Feedback Pending)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                The employee has received the email invitation to rate and comment on this ticket.
              </Typography>
            </Box>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

export default CSATFeedbackCard;
