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
import type { Task } from '../types/task.types';
import { useAppDispatch, useAppStore } from './hooks';

export type RealtimeStatus = 'connecting' | 'online' | 'offline' | 'denied';

interface ServerEvents {
  joinedProject: (data: { projectId: string }) => void;
  exception: (error: { message?: string }) => void;
  'task.created': (task: Task) => void;
  'task.updated': (task: Task) => void;
  'task.deleted': (data: { id: string; projectId: string }) => void;
  'task.comment_added': (data: { taskId: string }) => void;
  'task.comment_updated': (data: { taskId: string }) => void;
  'task.comment_deleted': (data: { taskId: string }) => void;
}

interface ClientEvents {
  joinProject: (data: { projectId: string }) => void;
}

const BATCH_MS = 1_000;
const RETRY_MS = 5_000;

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
      `${env.wsUrl}/realtime`,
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
      }, BATCH_MS);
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
          retryTimer = window.setTimeout(() => socket.connect(), RETRY_MS);
        }
      }
    };

    socket.on('connect', () => {
      refreshTried = false;
      socket.emit('joinProject', { projectId });
    });

    socket.on('joinedProject', () => {
      setStatus('online');
      dispatch(
        baseApi.util.invalidateTags([
          ...allColumnTags(projectId),
          'Task',
          'Comments',
        ]),
      );
    });

    socket.on('exception', () => {
      setStatus('denied');
      dispatch(baseApi.util.invalidateTags(['Workspaces']));
    });

    socket.on('connect_error', (error) => {
      setStatus('offline');
      if (error.message === 'Unauthorized' && !refreshTried) {
        refreshTried = true;
        void reauthenticate();
      }
    });

    socket.on('disconnect', () => {
      setStatus('offline');
    });

    socket.on('task.created', (task) => onSaved(task, true));
    socket.on('task.updated', (task) => onSaved(task, false));
    socket.on('task.deleted', ({ id }) => {
      dispatch(dropTask(projectId, id));
      invalidate(taskTag(id), projectsTag);
    });
    const onComment = ({ taskId }: { taskId: string }) => {
      invalidate(
        commentsTag(taskId),
        ...dispatch(selectTaskColumnTags(projectId, taskId)),
      );
    };
    socket.on('task.comment_added', onComment);
    socket.on('task.comment_updated', onComment);
    socket.on('task.comment_deleted', onComment);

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
