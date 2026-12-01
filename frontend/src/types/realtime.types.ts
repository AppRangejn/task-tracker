import type { SOCKET_EVENTS } from '../constants';
import type { Task } from './task.types';

export type RealtimeStatus = 'connecting' | 'online' | 'offline' | 'denied';

type Events = typeof SOCKET_EVENTS;
type CommentHandler = (data: { taskId: string }) => void;

export type ServerEvents = {
  [K in Events['joinedProject']]: (data: { projectId: string }) => void;
} & {
  [K in Events['exception']]: (error: { message?: string }) => void;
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
};

export type ClientEvents = {
  [K in Events['joinProject']]: (data: { projectId: string }) => void;
};
