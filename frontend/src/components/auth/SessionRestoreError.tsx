import { Alert, Button, Container } from '@mui/material';
import { useAppDispatch } from '../../hooks/hooks';
import { logout } from '../../store/slices/authSlice';

export function SessionRestoreError({ onRetry }: { onRetry: () => void }) {
  const dispatch = useAppDispatch();

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Alert severity="error" sx={{ mb: 2 }}>
        Не вдалося відновити сесію. Перевірте зʼєднання з сервером.
      </Alert>
      <Button variant="contained" onClick={onRetry} sx={{ mr: 1 }}>
        Повторити
      </Button>
      <Button onClick={() => dispatch(logout())}>Увійти заново</Button>
    </Container>
  );
}
