import { useEffect, useState } from 'react';
import { baseApi } from '../api/baseApi';
import {
  dropTask,
  reloadColumn,
  selectHasDetailsVersion,
  selectTaskColumnTags,
  upsertTask,
} from '../api/taskSync';
import {
  allColumnTags,
  commentsTag,
  historyTag,
  taskTag,
} from '../api/taskTags';
import {
  REALTIME_BATCH_MS,
  REALTIME_RETRY_MS,
  SOCKET_ERROR_CODES,
  SOCKET_EVENTS,
} from '../constants';
import type {
  RealtimeStatus,
  SocketErrorPayload,
} from '../types/realtime.types';
import type { Task, TaskStatus } from '../types/task.types';
import { useAppDispatch } from './hooks';
import { useRealtimeSocket } from './useRealtimeSocket';

export function useProjectSocket(
  projectId: string,
  workspaceId: string,
): RealtimeStatus {
  const dispatch = useAppDispatch();
  const socket = useRealtimeSocket();
  const [status, setStatus] = useState<RealtimeStatus>('connecting');

  useEffect(() => {
    if (!socket) return;
    let batchTimer: number | undefined;
    let retryTimer: number | undefined;
    let staleTags: Parameters<typeof baseApi.util.invalidateTags>[0] = [];

    const invalidate = (...tags: typeof staleTags) => {
      staleTags = [...staleTags, ...tags];
      batchTimer ??= window.setTimeout(() => {
        dispatch(baseApi.util.invalidateTags(staleTags));
        staleTags = [];
        batchTimer = undefined;
      }, REALTIME_BATCH_MS);
    };
    const projectsTag = { type: 'Projects', id: workspaceId } as const;

    const join = () => {
      window.clearTimeout(retryTimer);
      socket.emit(SOCKET_EVENTS.joinProject, { projectId });
    };
    const onJoined = (data: { projectId: string }) => {
      if (data.projectId !== projectId) return;
      setStatus('online');
      dispatch(
        baseApi.util.invalidateTags([
          ...allColumnTags(projectId),
          'Task',
          'TaskHistory',
          'Comments',
        ]),
      );
    };
    const onOffline = () => setStatus('offline');
    const onException = (error: SocketErrorPayload) => {
      if (error.projectId && error.projectId !== projectId) return;
      if (error.code === SOCKET_ERROR_CODES.accessDenied) {
        setStatus('denied');
        dispatch(baseApi.util.invalidateTags(['Workspaces']));
        return;
      }

      setStatus('offline');
      window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(() => {
        if (socket.connected) join();
      }, REALTIME_RETRY_MS);
    };
    const onSaved = (task: Task, isNew: boolean) => {
      if (task.projectId !== projectId) return;
      dispatch(upsertTask(task, isNew));
      if (isNew) invalidate(projectsTag);
      else if (!dispatch(selectHasDetailsVersion(task))) {
        invalidate(taskTag(task.id), historyTag(task.id));
      }
    };
    const onCreated = (task: Task) => onSaved(task, true);
    const onUpdated = (task: Task) => onSaved(task, false);
    const onDeleted = (data: { id: string; projectId: string }) => {
      if (data.projectId !== projectId) return;
      dispatch(dropTask(projectId, data.id));
      invalidate(taskTag(data.id), projectsTag);
    };
    const onReordered = (data: { projectId: string; status: TaskStatus }) => {
      if (data.projectId === projectId) {
        dispatch(reloadColumn(projectId, data.status));
      }
    };
    const onComment = ({ taskId }: { taskId: string }) => {
      invalidate(
        commentsTag(taskId),
        ...dispatch(selectTaskColumnTags(projectId, taskId)),
      );
    };

    socket.on('connect', join);
    socket.on('disconnect', onOffline);
    socket.on('connect_error', onOffline);
    socket.on(SOCKET_EVENTS.joinedProject, onJoined);
    socket.on(SOCKET_EVENTS.exception, onException);
    socket.on(SOCKET_EVENTS.taskCreated, onCreated);
    socket.on(SOCKET_EVENTS.taskUpdated, onUpdated);
    socket.on(SOCKET_EVENTS.taskDeleted, onDeleted);
    socket.on(SOCKET_EVENTS.tasksReordered, onReordered);
    socket.on(SOCKET_EVENTS.commentAdded, onComment);
    socket.on(SOCKET_EVENTS.commentUpdated, onComment);
    socket.on(SOCKET_EVENTS.commentDeleted, onComment);
    if (socket.connected) join();

    return () => {
      window.clearTimeout(batchTimer);
      window.clearTimeout(retryTimer);
      socket.off('connect', join);
      socket.off('disconnect', onOffline);
      socket.off('connect_error', onOffline);
      socket.off(SOCKET_EVENTS.joinedProject, onJoined);
      socket.off(SOCKET_EVENTS.exception, onException);
      socket.off(SOCKET_EVENTS.taskCreated, onCreated);
      socket.off(SOCKET_EVENTS.taskUpdated, onUpdated);
      socket.off(SOCKET_EVENTS.taskDeleted, onDeleted);
      socket.off(SOCKET_EVENTS.tasksReordered, onReordered);
      socket.off(SOCKET_EVENTS.commentAdded, onComment);
      socket.off(SOCKET_EVENTS.commentUpdated, onComment);
      socket.off(SOCKET_EVENTS.commentDeleted, onComment);
      if (socket.connected) {
        socket.emit(SOCKET_EVENTS.leaveProject, { projectId });
      }
    };
  }, [socket, projectId, workspaceId, dispatch]);

  return status;
}
