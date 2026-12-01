import { Alert, Snackbar, type AlertColor } from '@mui/material';
import { SNACKBAR_DURATION_MS } from '../../constants';

interface Props {
  message: string | null;
  severity?: AlertColor;
  onClose: () => void;
}

export function NoticeSnackbar({
  message,
  severity = 'error',
  onClose,
}: Props) {
  return (
    <Snackbar
      open={message !== null}
      autoHideDuration={SNACKBAR_DURATION_MS}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity={severity} variant="filled" onClose={onClose}>
        {message}
      </Alert>
    </Snackbar>
  );
}
