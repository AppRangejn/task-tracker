import { act, screen } from '@testing-library/react';
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { workspacesApi } from '../api/workspacesApi';
import {
  ACCESS_REVOKED_MESSAGES,
  PROJECT_DELETED_MESSAGE,
  projectPath,
  ROUTES,
  SOCKET_EVENTS,
  workspacePath,
} from '../constants';
import { RealtimeContext } from '../realtime/RealtimeContext';
import {
  asRealtimeSocket,
  createFakeSocket,
  type FakeSocket,
} from '../test/fakeSocket';
import { mockApi } from '../test/mockApi';
import { renderWithStore } from '../test/renderWithStore';
import type { Project } from '../types/workspace.types';
import { useWorkspaceAccessWatcher } from './useWorkspaceAccessWatcher';

const WORKSPACE = 'workspace-1';

const project = (id: string): Project => ({
  id,
  workspaceId: WORKSPACE,
  name: `Project ${id}`,
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  _count: { tasks: 0 },
});

/** Mirrors MainLayout: the watcher lives in the layout around all pages. */
function Layout() {
  const { notice } = useWorkspaceAccessWatcher();
  const { pathname } = useLocation();
  return (
    <>
      <p data-testid="path">{pathname}</p>
      {notice && <p role="alert">{notice}</p>}
      <Outlet />
    </>
  );
}

const renderAt = (socket: FakeSocket, path: string) =>
  renderWithStore(
    <RealtimeContext value={asRealtimeSocket(socket)}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Layout />}>
            <Route path={ROUTES.workspaces} element={null} />
            <Route path={ROUTES.workspace} element={null} />
            <Route path={ROUTES.project} element={null} />
          </Route>
        </Routes>
      </MemoryRouter>
    </RealtimeContext>,
  );

const path = () => screen.getByTestId('path').textContent;

describe('useWorkspaceAccessWatcher', () => {
  it('leaves the board of a deleted project for its workspace with a notice', () => {
    mockApi(() => []);
    const socket = createFakeSocket();
    renderAt(socket, projectPath(WORKSPACE, 'p-1'));

    act(() =>
      socket.receive(SOCKET_EVENTS.projectDeleted, {
        projectId: 'p-1',
        workspaceId: WORKSPACE,
      }),
    );

    expect(path()).toBe(workspacePath(WORKSPACE));
    expect(screen.getByRole('alert')).toHaveTextContent(
      PROJECT_DELETED_MESSAGE,
    );
  });

  it('stays on the board when another project is deleted', () => {
    mockApi(() => []);
    const socket = createFakeSocket();
    renderAt(socket, projectPath(WORKSPACE, 'p-2'));

    act(() =>
      socket.receive(SOCKET_EVENTS.projectDeleted, {
        projectId: 'p-1',
        workspaceId: WORKSPACE,
      }),
    );

    expect(path()).toBe(projectPath(WORKSPACE, 'p-2'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('drops the deleted project from the cached project list at once', async () => {
    let projects = [project('p-1'), project('p-2')];
    mockApi(() => projects);
    const socket = createFakeSocket();
    const { store } = renderAt(socket, workspacePath(WORKSPACE));
    const subscription = store.dispatch(
      workspacesApi.endpoints.getProjects.initiate(WORKSPACE),
    );
    await subscription;
    const cached = () =>
      workspacesApi.endpoints.getProjects
        .select(WORKSPACE)(store.getState())
        .data?.map(({ id }) => id);
    expect(cached()).toEqual(['p-1', 'p-2']);

    projects = [project('p-2')];
    act(() =>
      socket.receive(SOCKET_EVENTS.projectDeleted, {
        projectId: 'p-1',
        workspaceId: WORKSPACE,
      }),
    );

    // Before any refetch resolves.
    expect(cached()).toEqual(['p-2']);
    subscription.unsubscribe();
  });

  it('leaves a workspace the user lost access to', () => {
    mockApi(() => []);
    const socket = createFakeSocket();
    renderAt(socket, projectPath(WORKSPACE, 'p-1'));

    act(() =>
      socket.receive(SOCKET_EVENTS.accessRevoked, {
        workspaceId: WORKSPACE,
        reason: 'removed',
      }),
    );

    expect(path()).toBe(ROUTES.workspaces);
    expect(screen.getByRole('alert')).toHaveTextContent(
      ACCESS_REVOKED_MESSAGES.removed,
    );
  });

  it('ignores revocation of a workspace the user is not in', () => {
    mockApi(() => []);
    const socket = createFakeSocket();
    renderAt(socket, projectPath(WORKSPACE, 'p-1'));

    act(() =>
      socket.receive(SOCKET_EVENTS.accessRevoked, {
        workspaceId: 'workspace-2',
        reason: 'deleted',
      }),
    );

    expect(path()).toBe(projectPath(WORKSPACE, 'p-1'));
  });
});
