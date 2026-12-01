import { Box, CircularProgress } from '@mui/material';

export function FullScreenLoader() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
      <CircularProgress />
    </Box>
  );
}
