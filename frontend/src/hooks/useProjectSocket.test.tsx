import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KanbanBoard } from '../components/tasks/KanbanBoard';
import {
  REALTIME_RETRY_MS,
  SOCKET_ERROR_CODES,
  SOCKET_EVENTS,
  TASK_STATUSES,
} from '../constants';
import { RealtimeContext } from '../realtime/RealtimeContext';
import { makePage, makeTask } from '../test/factories';
import {
  asRealtimeSocket,
  createFakeSocket,
  type FakeSocket,
} from '../test/fakeSocket';
import { mockApi } from '../test/mockApi';
import { renderWithStore } from '../test/renderWithStore';
import type { Task, TaskStatus } from '../types/task.types';
import { useProjectSocket } from './useProjectSocket';

const PROJECT = 'project-1';

function Status() {
  return <output>{useProjectSocket(PROJECT, 'workspace-1')}</output>;
}

const renderHook = (socket: FakeSocket, withBoard = false) =>
  renderWithStore(
    <RealtimeContext value={asRealtimeSocket(socket)}>
      <Status />
      {withBoard && (
        <KanbanBoard
          projectId={PROJECT}
          statuses={TASK_STATUSES}
          filters={{}}
          onOpen={vi.fn()}
          onCreate={vi.fn()}
        />
      )}
    </RealtimeContext>,
  );

const status = () => screen.getByRole('status').textContent;
const joins = (socket: FakeSocket) =>
  socket.emitted(SOCKET_EVENTS.joinProject).length;

describe('useProjectSocket', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('joins the project room and goes online when the server confirms', () => {
    mockApi(() => makePage([]));
    const socket = createFakeSocket();
    renderHook(socket);

    expect(socket.emitted(SOCKET_EVENTS.joinProject)).toEqual([
      [SOCKET_EVENTS.joinProject, { projectId: PROJECT }],
    ]);
    expect(status()).toBe('connecting');

    act(() =>
      socket.receive(SOCKET_EVENTS.joinedProject, { projectId: PROJECT }),
    );
    expect(status()).toBe('online');
  });

  it('shows "denied" only for ACCESS_DENIED of this project', () => {
    mockApi(() => []);
    const socket = createFakeSocket();
    renderHook(socket);

    act(() =>
      socket.receive(SOCKET_EVENTS.exception, {
        code: SOCKET_ERROR_CODES.accessDenied,
        projectId: 'another-project',
      }),
    );
    expect(status()).toBe('connecting');

    act(() =>
      socket.receive(SOCKET_EVENTS.exception, {
        code: SOCKET_ERROR_CODES.accessDenied,
        projectId: PROJECT,
      }),
    );
    expect(status()).toBe('denied');
  });

  it('treats a failed join as temporary and retries it', () => {
    vi.useFakeTimers();
    mockApi(() => makePage([]));
    const socket = createFakeSocket();
    renderHook(socket);
    expect(joins(socket)).toBe(1);

    act(() =>
      socket.receive(SOCKET_EVENTS.exception, {
        code: SOCKET_ERROR_CODES.joinFailed,
        projectId: PROJECT,
      }),
    );
    expect(status()).toBe('offline');

    act(() => {
      vi.advanceTimersByTime(REALTIME_RETRY_MS - 1);
    });
    expect(joins(socket)).toBe(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(joins(socket)).toBe(2);

    act(() =>
      socket.receive(SOCKET_EVENTS.joinedProject, { projectId: PROJECT }),
    );
    expect(status()).toBe('online');
  });

  it('joins again after the socket reconnects', () => {
    mockApi(() => makePage([]));
    const socket = createFakeSocket();
    renderHook(socket);

    act(() => socket.receive('disconnect', 'io server disconnect'));
    expect(status()).toBe('offline');
    act(() => socket.receive('connect'));

    expect(joins(socket)).toBe(2);
  });

  it('leaves the room and removes its listeners on unmount', () => {
    mockApi(() => makePage([]));
    const socket = createFakeSocket();
    const { unmount } = renderHook(socket);

    unmount();

    expect(socket.emitted(SOCKET_EVENTS.leaveProject)).toEqual([
      [SOCKET_EVENTS.leaveProject, { projectId: PROJECT }],
    ]);
    expect(socket.listenerCount(SOCKET_EVENTS.taskUpdated)).toBe(0);
    expect(socket.listenerCount(SOCKET_EVENTS.exception)).toBe(0);
  });

  describe('board cache', () => {
    const task = makeTask({ id: 'task-1', title: 'Design the API' });
    const serve = (tasks: Task[]) =>
      mockApi(({ params }) => {
        const { status: column } = params as { status: TaskStatus };
        return makePage(tasks.filter((item) => item.status === column));
      });
    const later = (minutes: number) =>
      new Date(Date.parse(task.updatedAt) + minutes * 60_000).toISOString();

    it('applies task.updated to the board', async () => {
      serve([task]);
      const socket = createFakeSocket();
      renderHook(socket, true);
      await screen.findByText('Design the API');

      act(() =>
        socket.receive(SOCKET_EVENTS.taskUpdated, {
          ...task,
          title: 'Renamed task',
          updatedAt: later(1),
        }),
      );

      expect(await screen.findByText('Renamed task')).toBeInTheDocument();
    });

    it('does not bring back a task deleted before a late update arrives', async () => {
      const control = makeTask({
        id: 'task-2',
        title: 'Control task',
        createdAt: '2025-12-01T10:00:00.000Z',
      });
      serve([task, control]);
      const socket = createFakeSocket();
      renderHook(socket, true);
      await screen.findByText('Design the API');

      act(() =>
        socket.receive(SOCKET_EVENTS.taskDeleted, {
          id: task.id,
          projectId: PROJECT,
        }),
      );
      await waitFor(() =>
        expect(screen.queryByText('Design the API')).not.toBeInTheDocument(),
      );

      // e.g. the PATCH response of an edit saved while it was being deleted
      act(() =>
        socket.receive(SOCKET_EVENTS.taskUpdated, {
          ...task,
          title: 'Edited meanwhile',
          updatedAt: later(1),
        }),
      );
      // An update sent after it is rendered, so the board has caught up.
      act(() =>
        socket.receive(SOCKET_EVENTS.taskUpdated, {
          ...control,
          title: 'Control renamed',
          updatedAt: later(2),
        }),
      );
      await screen.findByText('Control renamed');

      expect(screen.queryByText('Edited meanwhile')).not.toBeInTheDocument();
    });
  });
});
