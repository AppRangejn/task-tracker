import type { ChipProps } from '@mui/material';
import type {
  AccessRevokedReason,
  RealtimeStatus,
} from '../types/realtime.types';

export const REALTIME_NAMESPACE = '/realtime';
export const REALTIME_BATCH_MS = 1_000;
export const REALTIME_RETRY_MS = 5_000;
export const SOCKET_UNAUTHORIZED_MESSAGE = 'Unauthorized';

export const SOCKET_EVENTS = {
  joinProject: 'joinProject',
  leaveProject: 'leaveProject',
  joinedProject: 'joinedProject',
  exception: 'exception',
  taskCreated: 'task.created',
  taskUpdated: 'task.updated',
  taskDeleted: 'task.deleted',
  tasksReordered: 'tasks.reordered',
  commentAdded: 'task.comment_added',
  commentUpdated: 'task.comment_updated',
  commentDeleted: 'task.comment_deleted',
  accessRevoked: 'workspace.access_revoked',
  projectDeleted: 'project.deleted',
  membersChanged: 'workspace.members_changed',
  invitationsChanged: 'invitations.changed',
} as const;

export const SOCKET_ERROR_CODES = {
  accessDenied: 'ACCESS_DENIED',
  joinFailed: 'JOIN_FAILED',
} as const;

export const PROJECT_DELETED_MESSAGE = 'Цей проєкт видалено.';

export const ACCESS_REVOKED_MESSAGES: Record<AccessRevokedReason, string> = {
  removed: 'Вас видалили з цього workspace, доступ до нього закрито.',
  left: 'Ви вийшли з цього workspace.',
  deleted: 'Цей workspace видалено.',
};

export const REALTIME_STATUS_VIEW: Record<
  RealtimeStatus,
  { label: string; color: ChipProps['color'] }
> = {
  connecting: { label: 'Підключення…', color: 'default' },
  online: { label: 'Онлайн', color: 'success' },
  offline: { label: 'Офлайн', color: 'warning' },
  denied: { label: 'Немає доступу', color: 'error' },
};
