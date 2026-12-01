import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  WORKSPACE_ACCESS_REVOKED,
  WorkspaceAccessRevokedEvent,
} from '../workspaces/events/workspace-access-revoked.event';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
export class WorkspaceAccessListener {
  constructor(private readonly gateway: RealtimeGateway) {}

  @OnEvent(WORKSPACE_ACCESS_REVOKED, { async: true, suppressErrors: true })
  async handle({ workspaceId, userIds, reason }: WorkspaceAccessRevokedEvent) {
    await this.gateway.revokeWorkspaceAccess(workspaceId, userIds, reason);
  }
}
