import type { Socket } from 'socket.io-client';
import type { SOCKET_EVENTS } from '../constants';
import type { Task, TaskStatus } from './task.types';

export type RealtimeStatus = 'connecting' | 'online' | 'offline' | 'denied';

export type AccessRevokedReason = 'removed' | 'left' | 'deleted';

export interface AccessRevokedPayload {
  workspaceId: string;
  reason: AccessRevokedReason;
}

export interface ProjectDeletedPayload {
  projectId: string;
  workspaceId: string;
}

export interface SocketErrorPayload {
  message?: string;
  code?: string;
  projectId?: string;
}

type Events = typeof SOCKET_EVENTS;
type CommentHandler = (data: { taskId: string }) => void;

export type ServerEvents = {
  [K in Events['joinedProject']]: (data: { projectId: string }) => void;
} & {
  [K in Events['exception']]: (error: SocketErrorPayload) => void;
} & {
  [K in Events['taskCreated' | 'taskUpdated']]: (task: Task) => void;
} & {
  [K in Events['taskDeleted']]: (data: {
    id: string;
    projectId: string;
  }) => void;
} & {
  [
    K in Events['commentAdded' | 'commentUpdated' | 'commentDeleted']
  ]: CommentHandler;
} & {
  [K in Events['accessRevoked']]: (data: AccessRevokedPayload) => void;
} & {
  [K in Events['projectDeleted']]: (data: ProjectDeletedPayload) => void;
} & {
  [K in Events['tasksReordered']]: (data: {
    projectId: string;
    status: TaskStatus;
  }) => void;
} & {
  [K in Events['membersChanged']]: (data: { workspaceId: string }) => void;
} & {
  [K in Events['invitationsChanged']]: () => void;
};

export type RealtimeSocket = Socket<ServerEvents, ClientEvents>;

export type ClientEvents = {
  [K in Events['joinProject' | 'leaveProject']]: (data: {
    projectId: string;
  }) => void;
};
