import { WorkspaceRole } from '../../generated/prisma/client';

export const MANAGER_ROLES: readonly WorkspaceRole[] = [
  WorkspaceRole.OWNER,
  WorkspaceRole.ADMIN,
];

export const OWNER_ROLES: readonly WorkspaceRole[] = [WorkspaceRole.OWNER];

export const ASSIGNABLE_ROLES: WorkspaceRole[] = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.MEMBER,
];


export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const INVITATION_TOKEN_BYTES = 32;
