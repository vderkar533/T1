import { Box, CircularProgress, Typography } from '@mui/material';

function Loader({ minHeight = 220, text }) {
  return (
    <Box display="grid" minHeight={minHeight} sx={{ placeItems: 'center', gap: 1.5 }}>
      <CircularProgress size={32} />
      {text ? (
        <Typography color="text.secondary" fontWeight={600}>
          {text}
        </Typography>
      ) : null}
    </Box>
  );
}

export default Loader;
