import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAcceptInvitationByTokenMutation } from '../api/workspacesApi';
import { ROUTES, workspacePath } from '../constants';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

const errorText = (error: unknown) => {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? error.status
      : undefined;
  if (status === 404) return 'Запрошення не знайдено або його вже використано.';
  if (status === 410)
    return 'Термін дії запрошення минув. Попросіть надіслати нове.';
  return getApiErrorMessage(error, 'Не вдалося прийняти запрошення');
};


export function InvitationPage() {
  useDocumentTitle('Запрошення');
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const [accept, { isLoading, error, data }] =
    useAcceptInvitationByTokenMutation();

  const onAccept = async () => {
    const result = await accept(token);
    if (result.data) {
      void navigate(workspacePath(result.data.workspace.id), { replace: true });
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: 4 }}>
      <Paper variant="outlined" sx={{ p: 3, maxWidth: 480, width: '100%' }}>
        <Typography variant="h5" component="h1" gutterBottom>
          Запрошення до робочого простору
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Вас запросили приєднатися до workspace у Task Tracker. Після прийняття
          ви побачите його проєкти й задачі.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorText(error)}
          </Alert>
        )}
        {data && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Ви приєдналися до «{data.workspace.name}».
          </Alert>
        )}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            loading={isLoading}
            disabled={Boolean(data)}
            onClick={() => void onAccept()}
          >
            Прийняти запрошення
          </Button>
          <Button component={Link} to={ROUTES.workspaces}>
            До моїх workspace
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
