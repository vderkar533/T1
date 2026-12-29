import { 
  Box, Button, Card, CardContent, Dialog, DialogContent, 
  Grid, Rating, Stack, TextField, Typography 
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { FiCheckCircle } from 'react-icons/fi';
import { feedbackApi } from '../../api/services';

function Feedback() {
  const { register, handleSubmit, reset, setValue } = useForm();
  const [rating, setRating] = useState(5);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  const onSubmit = async (values) => {
    try {
      await feedbackApi.create({ ...values, rating });
      toast.success('Feedback submitted successfully');
      setShowSuccessPopup(true);
      reset();
      setRating(5);
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <Grid container spacing={2} justifyContent="center">
      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h2" sx={{ fontWeight: 800, mb: 0.5 }}>Submit CSAT Feedback</Typography>
            <Typography color="text.secondary" mb={3}>
              Submit rating and optional comments in this form to help HR improve service quality.
            </Typography>
            
            <form onSubmit={handleSubmit(onSubmit)}>
              <Stack spacing={2.5}>
                <TextField 
                  label="Ticket ID" 
                  type="number" 
                  fullWidth
                  {...register('ticketId', { required: true })} 
                />
                
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Service Rating
                  </Typography>
                  <Rating 
                    value={rating} 
                    precision={1}
                    size="large"
                    onChange={(_, value) => { setRating(value || 1); setValue('rating', value || 1); }} 
                  />
                </Box>

                <TextField 
                  multiline 
                  minRows={4} 
                  label="Comments (optional)" 
                  placeholder="Provide any detailed feedback or suggestions..."
                  fullWidth
                  {...register('comments')} 
                />
                
                <Button type="submit" variant="contained" size="large" sx={{ py: 1.5, fontWeight: 700 }}>
                  Submit CSAT Feedback
                </Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Grid>

      <Dialog 
        open={showSuccessPopup} 
        onClose={() => setShowSuccessPopup(false)}
        PaperProps={{
          sx: {
            borderRadius: 4,
            p: 2,
            textAlign: 'center',
            maxWidth: 400
          }
        }}
      >
        <DialogContent>
          <Box sx={{ color: 'success.main', mb: 2 }}>
            <FiCheckCircle style={{ fontSize: '3.5rem' }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: 'text.primary' }}>
            Feedback Submitted Successfully!
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Thank you for rating our service. Your rating and optional comments have been recorded for the HR team.
          </Typography>
          <Button 
            variant="contained" 
            fullWidth 
            onClick={() => setShowSuccessPopup(false)}
            sx={{ fontWeight: 700, py: 1.2 }}
          >
            Done
          </Button>
        </DialogContent>
      </Dialog>
    </Grid>
  );
}

export default Feedback;
