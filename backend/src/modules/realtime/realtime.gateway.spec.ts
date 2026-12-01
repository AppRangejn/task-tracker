import { WS_EVENTS } from '../../common/constants';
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
