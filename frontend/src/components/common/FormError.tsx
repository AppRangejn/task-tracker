import { Alert, type AlertProps } from '@mui/material';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';

interface Props extends Omit<AlertProps, 'severity' | 'children'> {
  error: unknown;
  fallback?: string;
}

export function FormError({ error, fallback, sx, ...props }: Props) {
  if (!error) return null;

  return (
    <Alert severity="error" sx={{ mb: 1, ...(sx as object) }} {...props}>
      {getApiErrorMessage(error, fallback)}
    </Alert>
  );
}
