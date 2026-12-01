import { Chip } from '@mui/material';
import { ROLE_COLORS } from '../../constants';
import type { WorkspaceRole } from '../../types/workspace.types';

export function RoleChip({ role }: { role: WorkspaceRole }) {
  return <Chip size="small" label={role} color={ROLE_COLORS[role]} />;
}
