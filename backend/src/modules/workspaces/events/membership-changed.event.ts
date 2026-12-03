export const MEMBERSHIP_CHANGED = 'workspace.membership-changed';


export class MembershipChangedEvent {
  constructor(
    readonly workspaceId: string,
    readonly userIds: string[],
  ) {}
}

export const INVITATIONS_CHANGED = 'workspace.invitations-changed';


export class InvitationsChangedEvent {
  constructor(readonly userIds: string[]) {}
}
