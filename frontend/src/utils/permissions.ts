import { WORKSPACE_ROLES } from '../constants';
import type { WorkspaceRole } from '../types/workspace.types';

export const isOwner = (role: WorkspaceRole) => role === WORKSPACE_ROLES.owner;

export const canManage = (role: WorkspaceRole) =>
  isOwner(role) || role === WORKSPACE_ROLES.admin;

export const canRemoveMember = (
  myRole: WorkspaceRole,
  targetRole: WorkspaceRole,
) =>
  isOwner(myRole)
    ? !isOwner(targetRole)
    : myRole === WORKSPACE_ROLES.admin && targetRole === WORKSPACE_ROLES.member;
