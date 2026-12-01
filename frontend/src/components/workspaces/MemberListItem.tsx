import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import {
  Box,
  Button,
  IconButton,
  ListItem,
  MenuItem,
  Select,
  Tooltip,
  Typography,
} from '@mui/material';
import { ASSIGNABLE_ROLES } from '../../constants';
import type {
  AssignableRole,
  WorkspaceMember,
  WorkspaceRole,
} from '../../types/workspace.types';
import { canRemoveMember, isOwner } from '../../utils/permissions';
import { RoleChip } from './RoleChip';

interface Props {
  member: WorkspaceMember;
  myRole: WorkspaceRole;
  isSelf: boolean;
  isUpdating: boolean;
  onRoleChange: (role: AssignableRole) => void;
  onRemove: () => void;
}

export function MemberListItem({
  member,
  myRole,
  isSelf,
  isUpdating,
  onRoleChange,
  onRemove,
}: Props) {
  const { role, user } = member;
  const isTargetOwner = isOwner(role);
  const canRemove = !isSelf && canRemoveMember(myRole, role);

  return (
    <ListItem disableGutters divider sx={{ gap: 1 }}>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" noWrap>
          {user.name}
          {isSelf && ' (ви)'}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          component="p"
          noWrap
        >
          {user.email}
        </Typography>
      </Box>

      {isOwner(myRole) && !isTargetOwner ? (
        <Select<AssignableRole>
          size="small"
          value={role}
          disabled={isUpdating}
          inputProps={{ 'aria-label': `Роль: ${user.email}` }}
          onChange={(event) => onRoleChange(event.target.value)}
        >
          {ASSIGNABLE_ROLES.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
      ) : (
        <RoleChip role={role} />
      )}

      {canRemove && (
        <Tooltip title="Видалити учасника">
          <IconButton
            size="small"
            aria-label={`Видалити ${user.email}`}
            onClick={onRemove}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
      {isSelf && !isTargetOwner && (
        <Button size="small" color="error" onClick={onRemove}>
          Вийти
        </Button>
      )}
    </ListItem>
  );
}
