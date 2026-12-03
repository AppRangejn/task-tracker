import CloseIcon from '@mui/icons-material/Close';
import {
  Box,
  IconButton,
  List,
  ListItem,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  useGetWorkspaceInvitationsQuery,
  useRevokeInvitationMutation,
} from '../../api/workspacesApi';
import { formatDateTime } from '../../utils/taskFormat';
import { FormError } from '../common/FormError';
import { RoleChip } from './RoleChip';


export function PendingInvitations({ workspaceId }: { workspaceId: string }) {
  const { currentData: invitations } =
    useGetWorkspaceInvitationsQuery(workspaceId);
  const [revoke, revokeState] = useRevokeInvitationMutation();

  if (!invitations?.length) return null;

  return (
    <Box component="section" aria-label="Надіслані запрошення">
      <Typography variant="subtitle2" gutterBottom>
        Надіслані запрошення
      </Typography>
      <FormError
        error={revokeState.error}
        fallback="Не вдалося скасувати запрошення"
        onClose={revokeState.reset}
      />
      <List disablePadding dense>
        {invitations.map((invitation) => (
          <ListItem key={invitation.id} disableGutters divider sx={{ gap: 1 }}>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="body2" noWrap title={invitation.email}>
                {invitation.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                до {formatDateTime(invitation.expiresAt)}
              </Typography>
            </Box>
            <RoleChip role={invitation.role} />
            <Tooltip title="Скасувати запрошення">
              <IconButton
                size="small"
                aria-label={`Скасувати запрошення ${invitation.email}`}
                disabled={revokeState.isLoading}
                onClick={() =>
                  void revoke({ workspaceId, invitationId: invitation.id })
                }
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </ListItem>
        ))}
      </List>
    </Box>
  );
}
