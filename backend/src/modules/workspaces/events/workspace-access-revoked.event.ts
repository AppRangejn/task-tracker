export const WORKSPACE_ACCESS_REVOKED = 'workspace.access-revoked';

export type AccessRevokedReason = 'removed' | 'left' | 'deleted';

export class WorkspaceAccessRevokedEvent {
  constructor(
    readonly workspaceId: string,
    readonly userIds: string[],
    readonly reason: AccessRevokedReason,
  ) {}
}
