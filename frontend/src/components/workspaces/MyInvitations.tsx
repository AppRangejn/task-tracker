import { Alert, Box, Button, Stack } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  useAcceptInvitationMutation,
  useDeclineInvitationMutation,
  useGetMyInvitationsQuery,
} from '../../api/workspacesApi';
import { workspacePath } from '../../constants';
import { FormError } from '../common/FormError';


export function MyInvitations() {
  const navigate = useNavigate();
  const { currentData: invitations } = useGetMyInvitationsQuery();
  const [accept, acceptState] = useAcceptInvitationMutation();
  const [decline, declineState] = useDeclineInvitationMutation();
  const busy = acceptState.isLoading || declineState.isLoading;

  if (!invitations?.length) return null;

  return (
    <Stack
      component="section"
      aria-label="Мої запрошення"
      spacing={1}
      sx={{ mb: 3 }}
    >
      <FormError
        error={acceptState.error ?? declineState.error}
        fallback="Не вдалося обробити запрошення"
        onClose={() => {
          acceptState.reset();
          declineState.reset();
        }}
      />
      {invitations.map((invitation) => (
        <Alert
          key={invitation.id}
          severity="info"
          sx={{
            overflowWrap: 'anywhere',
            '& .MuiAlert-message': { flexGrow: 1 },
          }}
        >
          {invitation.invitedBy.name} запрошує вас у «
          {invitation.workspace.name}» ({invitation.role})
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
            <Button
              variant="contained"
              size="small"
              disabled={busy}
              onClick={() =>
                void accept(invitation.id).then((result) => {
                  if (result.data) {
                    void navigate(workspacePath(result.data.workspace.id));
                  }
                })
              }
            >
              Прийняти
            </Button>
            <Button
              color="inherit"
              size="small"
              disabled={busy}
              onClick={() => void decline(invitation.id)}
            >
              Відхилити
            </Button>
          </Box>
        </Alert>
      ))}
    </Stack>
  );
}
