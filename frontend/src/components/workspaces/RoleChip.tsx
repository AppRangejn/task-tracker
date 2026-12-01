import { Chip, type ChipProps } from '@mui/material';
import type { WorkspaceRole } from '../../types/workspace.types';

const COLORS: Record<WorkspaceRole, ChipProps['color']> = {
  OWNER: 'primary',
  ADMIN: 'info',
  MEMBER: 'default',
};

export function RoleChip({ role }: { role: WorkspaceRole }) {
  return <Chip size="small" label={role} color={COLORS[role]} />;
}
