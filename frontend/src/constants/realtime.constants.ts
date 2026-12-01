import type { ChipProps } from '@mui/material';
import type { RealtimeStatus } from '../types/realtime.types';

export const REALTIME_NAMESPACE = '/realtime';
export const REALTIME_BATCH_MS = 1_000;
export const REALTIME_RETRY_MS = 5_000;
export const SOCKET_UNAUTHORIZED_MESSAGE = 'Unauthorized';

export const SOCKET_EVENTS = {
  joinProject: 'joinProject',
  joinedProject: 'joinedProject',
  exception: 'exception',
  taskCreated: 'task.created',
  taskUpdated: 'task.updated',
  taskDeleted: 'task.deleted',
  commentAdded: 'task.comment_added',
  commentUpdated: 'task.comment_updated',
  commentDeleted: 'task.comment_deleted',
} as const;

export const REALTIME_STATUS_VIEW: Record<
  RealtimeStatus,
  { label: string; color: ChipProps['color'] }
> = {
  connecting: { label: 'Підключення…', color: 'default' },
  online: { label: 'Онлайн', color: 'success' },
  offline: { label: 'Офлайн', color: 'warning' },
  denied: { label: 'Немає доступу', color: 'error' },
};
