import type { ChipProps } from '@mui/material';
import type { AssignableRole, WorkspaceRole } from '../types/workspace.types';

export const WORKSPACE_ROLES = {
  owner: 'OWNER',
  admin: 'ADMIN',
  member: 'MEMBER',
} as const satisfies Record<string, WorkspaceRole>;

export const ASSIGNABLE_ROLES: readonly AssignableRole[] = [
  WORKSPACE_ROLES.admin,
  WORKSPACE_ROLES.member,
];

export const ROLE_COLORS: Record<WorkspaceRole, ChipProps['color']> = {
  OWNER: 'primary',
  ADMIN: 'info',
  MEMBER: 'default',
};
