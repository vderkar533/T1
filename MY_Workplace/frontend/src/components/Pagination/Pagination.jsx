import { Box, Pagination as MuiPagination, Typography } from '@mui/material';

function Pagination({ page = 1, limit = 20, total = 0, onChange, onPageChange }) {
  const count = Math.max(Math.ceil(total / limit), 1);
  const handleChange = onChange || onPageChange;
  return (
    <Box display="flex" alignItems="center" justifyContent="space-between" mt={2}>
      <Typography variant="body2" color="text.secondary">{total} record(s)</Typography>
      {count > 1 && (
        <MuiPagination
          page={Math.min(Math.max(page, 1), count)}
          count={count}
          onChange={(_, value) => handleChange?.(value)}
          color="primary"
        />
      )}
    </Box>
  );
}

export default Pagination;
