import { Alert, Snackbar } from '@mui/material';
import { SNACKBAR_DURATION_MS } from '../../constants';

interface Props {
  message: string | null;
  onClose: () => void;
}

export function ErrorSnackbar({ message, onClose }: Props) {
  return (
    <Snackbar
      open={message !== null}
      autoHideDuration={SNACKBAR_DURATION_MS}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity="error" variant="filled" onClose={onClose}>
        {message}
      </Alert>
    </Snackbar>
  );
}
