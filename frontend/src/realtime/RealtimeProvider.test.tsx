import { act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SOCKET_UNAUTHORIZED_MESSAGE } from '../constants';
import { createFakeSocket, type FakeSocket } from '../test/fakeSocket';
import { renderWithStore } from '../test/renderWithStore';
import { RealtimeProvider } from './RealtimeProvider';

const mocks = vi.hoisted(() => ({
  socket: null as FakeSocket | null,
  refreshAccessToken: vi.fn(),
}));

vi.mock('socket.io-client', () => ({ io: () => mocks.socket }));
vi.mock('../api/httpClient', () => ({
  refreshAccessToken: mocks.refreshAccessToken,
}));

const renderProvider = () => {
  const socket = createFakeSocket({ connected: false });
  mocks.socket = socket;
  const view = renderWithStore(
    <RealtimeProvider>
      <span />
    </RealtimeProvider>,
  );
  expect(socket.connect).toHaveBeenCalledTimes(1);
  return { socket, ...view };
};

describe('RealtimeProvider', () => {
  beforeEach(() => {
    mocks.refreshAccessToken.mockReset().mockResolvedValue('new-token');
  });

  it('reconnects when the server ends the connection (token expired, logout elsewhere)', () => {
    const { socket } = renderProvider();

    act(() => socket.receive('disconnect', 'io server disconnect'));

    expect(socket.connect).toHaveBeenCalledTimes(2);
  });

  it('does not reconnect after a disconnect it caused itself', () => {
    const { socket } = renderProvider();

    act(() => socket.receive('disconnect', 'io client disconnect'));

    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('refreshes the access token when the handshake is rejected, then connects', async () => {
    const { socket } = renderProvider();

    act(() =>
      socket.receive('connect_error', new Error(SOCKET_UNAUTHORIZED_MESSAGE)),
    );

    expect(mocks.refreshAccessToken).toHaveBeenCalledOnce();
    await waitFor(() => expect(socket.connect).toHaveBeenCalledTimes(2));
  });

  it('refreshes only once until a connection succeeds', () => {
    const { socket } = renderProvider();
    const reject = () =>
      socket.receive('connect_error', new Error(SOCKET_UNAUTHORIZED_MESSAGE));

    act(reject);
    act(reject);
    expect(mocks.refreshAccessToken).toHaveBeenCalledOnce();

    act(() => socket.receive('connect'));
    act(reject);
    expect(mocks.refreshAccessToken).toHaveBeenCalledTimes(2);
  });

  it('disconnects and stops listening on unmount', () => {
    const { socket, unmount } = renderProvider();

    unmount();

    expect(socket.disconnect).toHaveBeenCalled();
    expect(socket.listenerCount('disconnect')).toBe(0);
    expect(socket.listenerCount('connect_error')).toBe(0);
  });
});
