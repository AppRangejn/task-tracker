import CloseIcon from '@mui/icons-material/Close';
import {
  Box,
  Divider,
  IconButton,
  List,
  Skeleton,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  useGetWorkspaceMembersQuery,
  useRemoveWorkspaceMemberMutation,
  useUpdateMemberRoleMutation,
} from '../../api/workspacesApi';
import { ROUTES } from '../../constants';
import { useAppSelector } from '../../hooks/hooks';
import { useConfirmation } from '../../hooks/useConfirmation';
import type { Workspace, WorkspaceMember } from '../../types/workspace.types';
import { canManage } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FormError } from '../common/FormError';
import { QueryError } from '../common/QueryError';
import { InviteMemberForm } from './InviteMemberForm';
import { MemberListItem } from './MemberListItem';
import { PendingInvitations } from './PendingInvitations';

interface Props {
  workspace: Workspace;
  onClose: () => void;
}

export function MembersPanel({ workspace, onClose }: Props) {
  const navigate = useNavigate();
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const {
    currentData: members,
    error,
    refetch,
  } = useGetWorkspaceMembersQuery(workspace.id);
  const [updateRole, roleState] = useUpdateMemberRoleMutation();
  const [removeMember, removeState] = useRemoveWorkspaceMemberMutation();

  const removal = useConfirmation<WorkspaceMember>({
    action: ({ userId }) =>
      removeMember({
        workspaceId: workspace.id,
        userId,
        isSelf: userId === currentUserId,
      }),
    reset: removeState.reset,
    onSuccess: ({ userId }) => {
      if (userId !== currentUserId) return;
      onClose();
      void navigate(ROUTES.workspaces, { replace: true });
    },
  });
  const isLeaving = removal.target?.userId === currentUserId;

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'start', gap: 1 }}>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2">
            Учасники та ролі
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {workspace.name}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Закрити">
          <CloseIcon />
        </IconButton>
      </Box>

      {canManage(workspace.myRole) && (
        <>
          <InviteMemberForm
            workspaceId={workspace.id}
            myRole={workspace.myRole}
          />
          <PendingInvitations workspaceId={workspace.id} />
          <Divider />
        </>
      )}

      <FormError
        error={roleState.error}
        fallback="Не вдалося змінити роль"
        onClose={roleState.reset}
      />

      {error ? (
        <QueryError
          error={error}
          fallback="Не вдалося завантажити учасників"
          onRetry={() => void refetch()}
        />
      ) : (
        !members && (
          <Box aria-busy="true">
            <Skeleton height={56} />
            <Skeleton height={56} />
          </Box>
        )
      )}

      <List disablePadding>
        {members?.map((member) => (
          <MemberListItem
            key={member.userId}
            member={member}
            myRole={workspace.myRole}
            isSelf={member.userId === currentUserId}
            isUpdating={roleState.isLoading}
            onRoleChange={(role) =>
              void updateRole({
                workspaceId: workspace.id,
                userId: member.userId,
                role,
              })
            }
            onRemove={() => removal.request(member)}
          />
        ))}
      </List>

      <ConfirmDialog
        open={removal.isOpen}
        title={isLeaving ? 'Вийти з workspace?' : 'Видалити учасника?'}
        message={
          isLeaving
            ? `Ви втратите доступ до «${workspace.name}».`
            : `${removal.target?.user.name ?? ''} втратить доступ, а призначені на цю людину задачі залишаться без виконавця.`
        }
        confirmLabel={isLeaving ? 'Вийти' : 'Видалити'}
        isLoading={removeState.isLoading}
        error={removeState.error}
        onConfirm={removal.confirm}
        onClose={removal.cancel}
      />
    </Box>
  );
}
