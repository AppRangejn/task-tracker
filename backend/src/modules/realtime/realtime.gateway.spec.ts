import { ForbiddenException } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { WS_ERROR_CODES, WS_EVENTS } from '../../common/constants';
import { ProjectsService } from '../projects/projects.service';
import { RealtimeGateway } from './realtime.gateway';
import { SocketAuthService } from './socket-auth.service';

describe('RealtimeGateway.revokeWorkspaceAccess', () => {
  const makeSocket = (projects: Record<string, string>) => ({
    data: { projects },
    leave: jest.fn(),
  });

  it('leaves only the rooms of that workspace and notifies the user', async () => {
    const socket = makeSocket({ 'p-1': 'ws-1', 'p-2': 'ws-1', 'p-3': 'ws-2' });
    const emit = jest.fn();
    const server = {
      in: jest.fn(() => ({ fetchSockets: () => Promise.resolve([socket]) })),
      to: jest.fn(() => ({ emit })),
    };
    const gateway = new RealtimeGateway(
      {} as SocketAuthService,
      {} as ProjectsService,
    );
    Object.assign(gateway, { server });

    await gateway.revokeWorkspaceAccess('ws-1', ['user-1'], 'removed');

    expect(server.in).toHaveBeenCalledWith('user:user-1');
    expect(socket.leave.mock.calls).toEqual([['project:p-1'], ['project:p-2']]);
    expect(socket.data.projects).toEqual({ 'p-3': 'ws-2' });
    expect(server.to).toHaveBeenCalledWith('user:user-1');
    expect(emit).toHaveBeenCalledWith(WS_EVENTS.accessRevoked, {
      workspaceId: 'ws-1',
      reason: 'removed',
    });
  });
});

describe('RealtimeGateway.handleJoinProject', () => {
  const projectId = '11111111-1111-4111-8111-111111111111';
  const makeClient = () => ({
    data: { user: { sub: 'user-1', email: 'u@example.com' } } as {
      user: { sub: string; email: string };
      projects?: Record<string, string>;
    },
    join: jest.fn(),
    leave: jest.fn(),
  });
  const makeGateway = (findByIdAndAssertMember: jest.Mock) =>
    new RealtimeGateway(
      {} as SocketAuthService,
      {
        findByIdAndAssertMember,
      } as unknown as ProjectsService,
    );
  const join = (
    gateway: RealtimeGateway,
    client: ReturnType<typeof makeClient>,
  ) => gateway.handleJoinProject(client as never, { projectId });
  const errorOf = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (error) {
      return (error as WsException).getError();
    }
    throw new Error('expected a WsException');
  };

  it('joins and records the room when the user is a member', async () => {
    const check = jest.fn().mockResolvedValue({ workspaceId: 'ws-1' });
    const client = makeClient();

    await expect(join(makeGateway(check), client)).resolves.toEqual({
      event: WS_EVENTS.joinedProject,
      data: { projectId },
    });
    expect(client.join).toHaveBeenCalledWith(`project:${projectId}`);
    expect(client.data.projects).toEqual({ [projectId]: 'ws-1' });
  });

  it('leaves again when membership is revoked during the join', async () => {
    const check = jest
      .fn()
      .mockResolvedValueOnce({ workspaceId: 'ws-1' })
      .mockRejectedValueOnce(new ForbiddenException());
    const client = makeClient();

    await expect(errorOf(join(makeGateway(check), client))).resolves.toEqual(
      expect.objectContaining({ code: WS_ERROR_CODES.accessDenied, projectId }),
    );
    expect(client.leave).toHaveBeenCalledWith(`project:${projectId}`);
    expect(client.data.projects).toEqual({});
  });

  it('reports other failures as JOIN_FAILED, not as access denied', async () => {
    const check = jest.fn().mockRejectedValue(new Error('db down'));

    await expect(
      errorOf(join(makeGateway(check), makeClient())),
    ).resolves.toEqual(
      expect.objectContaining({ code: WS_ERROR_CODES.joinFailed, projectId }),
    );
  });
});

describe('RealtimeGateway.closeProject', () => {
  it('notifies the room and removes its sockets', async () => {
    const socket = {
      data: { projects: { 'p-1': 'ws-1', 'p-2': 'ws-1' } },
      leave: jest.fn(),
    };
    const emit = jest.fn();
    const server = {
      in: jest.fn(() => ({ fetchSockets: () => Promise.resolve([socket]) })),
      to: jest.fn(() => ({ emit })),
    };
    const gateway = new RealtimeGateway(
      {} as SocketAuthService,
      {} as ProjectsService,
    );
    Object.assign(gateway, { server });

    await gateway.closeProject('p-1', 'ws-1');

    expect(server.to).toHaveBeenCalledWith('project:p-1');
    expect(emit).toHaveBeenCalledWith(WS_EVENTS.projectDeleted, {
      projectId: 'p-1',
      workspaceId: 'ws-1',
    });
    expect(socket.leave.mock.calls).toEqual([['project:p-1']]);
    expect(socket.data.projects).toEqual({ 'p-2': 'ws-1' });
  });
});
