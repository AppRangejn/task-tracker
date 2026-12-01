import type { WorkspaceRole } from '../types/workspace.types';

export const canManage = (role: WorkspaceRole) =>
  role === 'OWNER' || role === 'ADMIN';

export const isOwner = (role: WorkspaceRole) => role === 'OWNER';
