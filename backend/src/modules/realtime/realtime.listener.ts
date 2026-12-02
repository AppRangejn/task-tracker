import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  USER_LOGGED_OUT,
  UserLoggedOutEvent,
} from '../auth/events/user-logged-out.event';
import {
  PROJECT_DELETED,
  ProjectDeletedEvent,
} from '../projects/events/project-deleted.event';
import {
  TASKS_UNASSIGNED,
  TasksUnassignedEvent,
} from '../workspaces/events/tasks-unassigned.event';
import {
  WORKSPACE_ACCESS_REVOKED,
  WorkspaceAccessRevokedEvent,
} from '../workspaces/events/workspace-access-revoked.event';
import { RealtimeEventsService } from './realtime-events.service';
import { RealtimeGateway } from './realtime.gateway';

/** Turns domain events from modules that can't depend on realtime into socket events. */
@Injectable()
export class RealtimeListener {
  constructor(
    private readonly gateway: RealtimeGateway,
    private readonly events: RealtimeEventsService,
  ) {}

  @OnEvent(WORKSPACE_ACCESS_REVOKED, { async: true, suppressErrors: true })
  async onAccessRevoked({
    workspaceId,
    userIds,
    reason,
  }: WorkspaceAccessRevokedEvent) {
    await this.gateway.revokeWorkspaceAccess(workspaceId, userIds, reason);
  }

  @OnEvent(TASKS_UNASSIGNED, { suppressErrors: true })
  onTasksUnassigned({ tasks }: TasksUnassignedEvent) {
    for (const task of tasks) this.events.taskUpdated(task);
  }

  @OnEvent(PROJECT_DELETED, { async: true, suppressErrors: true })
  async onProjectDeleted({ projectId, workspaceId }: ProjectDeletedEvent) {
    await this.gateway.closeProject(projectId, workspaceId);
  }

  @OnEvent(USER_LOGGED_OUT, { suppressErrors: true })
  onLoggedOut({ userId }: UserLoggedOutEvent) {
    this.gateway.disconnectUser(userId);
  }
}
