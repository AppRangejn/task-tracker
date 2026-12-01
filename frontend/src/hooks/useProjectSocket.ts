import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { baseApi } from '../api/baseApi';
import { refreshAccessToken } from '../api/httpClient';
import {
  dropTask,
  selectHasDetailsVersion,
  selectTaskColumnTags,
  upsertTask,
} from '../api/taskSync';
import { allColumnTags, commentsTag, taskTag } from '../api/taskTags';
import { env } from '../config/env';
import {
  REALTIME_BATCH_MS,
  REALTIME_NAMESPACE,
  REALTIME_RETRY_MS,
  SOCKET_EVENTS,
  SOCKET_UNAUTHORIZED_MESSAGE,
} from '../constants';
import type {
  ClientEvents,
  RealtimeStatus,
  ServerEvents,
} from '../types/realtime.types';
import type { Task } from '../types/task.types';
import { useAppDispatch, useAppStore } from './hooks';

export function useProjectSocket(
  projectId: string,
  workspaceId: string,
): RealtimeStatus {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const [status, setStatus] = useState<RealtimeStatus>('connecting');

  useEffect(() => {
    let disposed = false;
    let refreshTried = false;
    let retryTimer: number | undefined;
    let batchTimer: number | undefined;
    let staleTags: Parameters<typeof baseApi.util.invalidateTags>[0] = [];

    const socket: Socket<ServerEvents, ClientEvents> = io(
      `${env.wsUrl}${REALTIME_NAMESPACE}`,
      {
        auth: (send) => send({ token: store.getState().auth.accessToken }),
      },
    );

    const invalidate = (...tags: typeof staleTags) => {
      staleTags = [...staleTags, ...tags];
      batchTimer ??= window.setTimeout(() => {
        dispatch(baseApi.util.invalidateTags(staleTags));
        staleTags = [];
        batchTimer = undefined;
      }, REALTIME_BATCH_MS);
    };
    const projectsTag = { type: 'Projects', id: workspaceId } as const;

    const onSaved = (task: Task, isNew: boolean) => {
      dispatch(upsertTask(task, isNew));
      if (isNew) invalidate(projectsTag);
      else if (!dispatch(selectHasDetailsVersion(task))) {
        invalidate(taskTag(task.id));
      }
    };

    const reauthenticate = async () => {
      try {
        await refreshAccessToken();
        if (!disposed) socket.connect();
      } catch {
        if (!disposed) {
          refreshTried = false;
          retryTimer = window.setTimeout(
            () => socket.connect(),
            REALTIME_RETRY_MS,
          );
        }
      }
    };

    socket.on('connect', () => {
      refreshTried = false;
      socket.emit(SOCKET_EVENTS.joinProject, { projectId });
    });

    socket.on(SOCKET_EVENTS.joinedProject, () => {
      setStatus('online');
      dispatch(
        baseApi.util.invalidateTags([
          ...allColumnTags(projectId),
          'Task',
          'Comments',
        ]),
      );
    });

    socket.on(SOCKET_EVENTS.exception, () => {
      setStatus('denied');
      dispatch(baseApi.util.invalidateTags(['Workspaces']));
    });

    socket.on('connect_error', (error) => {
      setStatus('offline');
      if (error.message === SOCKET_UNAUTHORIZED_MESSAGE && !refreshTried) {
        refreshTried = true;
        void reauthenticate();
      }
    });

    socket.on('disconnect', () => {
      setStatus('offline');
    });

    socket.on(SOCKET_EVENTS.taskCreated, (task) => onSaved(task, true));
    socket.on(SOCKET_EVENTS.taskUpdated, (task) => onSaved(task, false));
    socket.on(SOCKET_EVENTS.taskDeleted, ({ id }) => {
      dispatch(dropTask(projectId, id));
      invalidate(taskTag(id), projectsTag);
    });
    const onComment = ({ taskId }: { taskId: string }) => {
      invalidate(
        commentsTag(taskId),
        ...dispatch(selectTaskColumnTags(projectId, taskId)),
      );
    };
    socket.on(SOCKET_EVENTS.commentAdded, onComment);
    socket.on(SOCKET_EVENTS.commentUpdated, onComment);
    socket.on(SOCKET_EVENTS.commentDeleted, onComment);

    return () => {
      disposed = true;
      window.clearTimeout(retryTimer);
      window.clearTimeout(batchTimer);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [projectId, workspaceId, dispatch, store]);

  return status;
}
