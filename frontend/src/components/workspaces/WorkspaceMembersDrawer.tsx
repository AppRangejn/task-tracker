import { useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import {
  Alert,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  MenuItem,
  Select,
  Skeleton,
  Tooltip,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  useGetWorkspaceMembersQuery,
  useRemoveWorkspaceMemberMutation,
  useUpdateMemberRoleMutation,
} from '../../api/workspacesApi';
import { useAppSelector } from '../../hooks/hooks';
import type {
  AssignableRole,
  Workspace,
  WorkspaceMember,
} from '../../types/workspace.types';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { canManage, isOwner } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { InviteMemberForm } from './InviteMemberForm';
import { RoleChip } from './RoleChip';

interface Props {
  open: boolean;
  workspace: Workspace;
  onClose: () => void;
}

export function WorkspaceMembersDrawer({ open, workspace, onClose }: Props) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      // Above the fixed AppBar.
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 2 }}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 420 } } } }}
    >
      <MembersPanel workspace={workspace} onClose={onClose} />
    </Drawer>
  );
}

function MembersPanel({ workspace, onClose }: Omit<Props, 'open'>) {
  const navigate = useNavigate();
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const {
    data: members,
    isLoading,
    error,
    refetch,
  } = useGetWorkspaceMembersQuery(workspace.id);
  const [updateRole, roleState] = useUpdateMemberRoleMutation();
  const [removeMember, removeState] = useRemoveWorkspaceMemberMutation();
  const [removing, setRemoving] = useState<WorkspaceMember | null>(null);

  const { myRole } = workspace;
  const isLeaving = removing?.userId === currentUserId;

  const closeConfirm = () => {
    setRemoving(null);
    removeState.reset();
  };

  const confirmRemove = async () => {
    if (!removing) return;
    const result = await removeMember({
      workspaceId: workspace.id,
      userId: removing.userId,
      isSelf: isLeaving,
    });
    if (result.error) return;
    closeConfirm();
    if (isLeaving) {
      onClose();
      await navigate('/workspaces', { replace: true });
    }
  };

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

      {canManage(myRole) && (
        <>
          <InviteMemberForm workspaceId={workspace.id} myRole={myRole} />
          <Divider />
        </>
      )}

      {Boolean(roleState.error) && (
        <Alert severity="error" onClose={roleState.reset}>
          {getApiErrorMessage(roleState.error, 'Не вдалося змінити роль')}
        </Alert>
      )}

      {isLoading && (
        <Box>
          <Skeleton height={56} />
          <Skeleton height={56} />
        </Box>
      )}

      {Boolean(error) && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              Повторити
            </Button>
          }
        >
          {getApiErrorMessage(error, 'Не вдалося завантажити учасників')}
        </Alert>
      )}

      <List disablePadding>
        {members?.map((member) => {
          const isSelf = member.userId === currentUserId;
          const isTargetOwner = member.role === 'OWNER';
          const canRemove = !isTargetOwner && !isSelf && canManage(myRole);

          return (
            <ListItem
              key={member.userId}
              disableGutters
              divider
              sx={{ gap: 1 }}
            >
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap>
                  {member.user.name}
                  {isSelf && ' (ви)'}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  component="p"
                  noWrap
                >
                  {member.user.email}
                </Typography>
              </Box>

              {isOwner(myRole) && !isTargetOwner ? (
                <Select<AssignableRole>
                  size="small"
                  value={member.role as AssignableRole}
                  disabled={roleState.isLoading}
                  inputProps={{ 'aria-label': `Роль: ${member.user.email}` }}
                  onChange={(event) => {
                    void updateRole({
                      workspaceId: workspace.id,
                      userId: member.userId,
                      role: event.target.value,
                    });
                  }}
                >
                  <MenuItem value="ADMIN">ADMIN</MenuItem>
                  <MenuItem value="MEMBER">MEMBER</MenuItem>
                </Select>
              ) : (
                <RoleChip role={member.role} />
              )}

              {canRemove && (
                <Tooltip title="Видалити учасника">
                  <IconButton
                    size="small"
                    aria-label={`Видалити ${member.user.email}`}
                    onClick={() => setRemoving(member)}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              {isSelf && !isTargetOwner && (
                <Button
                  size="small"
                  color="error"
                  onClick={() => setRemoving(member)}
                >
                  Вийти
                </Button>
              )}
            </ListItem>
          );
        })}
      </List>

      <ConfirmDialog
        open={removing !== null}
        title={isLeaving ? 'Вийти з workspace?' : 'Видалити учасника?'}
        message={
          isLeaving
            ? `Ви втратите доступ до «${workspace.name}».`
            : `${removing?.user.name ?? ''} втратить доступ, а призначені на цю людину задачі залишаться без виконавця.`
        }
        confirmLabel={isLeaving ? 'Вийти' : 'Видалити'}
        isLoading={removeState.isLoading}
        error={removeState.error}
        onConfirm={() => void confirmRemove()}
        onClose={closeConfirm}
      />
    </Box>
  );
}
