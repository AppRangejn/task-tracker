import { Alert, Button } from '@mui/material';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';

interface Props {
  error: unknown;
  fallback: string;
  onRetry: () => void;
}

export function QueryError({ error, fallback, onRetry }: Props) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Повторити
        </Button>
      }
    >
      {getApiErrorMessage(error, fallback)}
    </Alert>
  );
}
