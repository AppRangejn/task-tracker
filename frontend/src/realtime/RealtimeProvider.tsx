import { useEffect, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import { refreshAccessToken } from '../api/httpClient';
import { env } from '../config/env';
import {
  REALTIME_NAMESPACE,
  REALTIME_RETRY_MS,
  SOCKET_UNAUTHORIZED_MESSAGE,
} from '../constants';
import { useAppStore } from '../hooks/hooks';
import type { RealtimeSocket } from '../types/realtime.types';
import { RealtimeContext } from './RealtimeContext';

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const store = useAppStore();
  const [socket] = useState<RealtimeSocket>(() =>
    io(`${env.wsUrl}${REALTIME_NAMESPACE}`, {
      autoConnect: false,
      auth: (send) => send({ token: store.getState().auth.accessToken }),
    }),
  );

  useEffect(() => {
    let disposed = false;
    let refreshTried = false;
    let retryTimer: number | undefined;

    const reauthenticate = async () => {
      try {
        await refreshAccessToken();
        if (!disposed) socket.connect();
      } catch {
        if (disposed) return;
        refreshTried = false;
        retryTimer = window.setTimeout(
          () => socket.connect(),
          REALTIME_RETRY_MS,
        );
      }
    };
    const onConnect = () => {
      refreshTried = false;
    };

    const onDisconnect = (reason: string) => {
      if (reason === 'io server disconnect' && !disposed) socket.connect();
    };
    const onConnectError = (error: Error) => {
      if (error.message === SOCKET_UNAUTHORIZED_MESSAGE && !refreshTried) {
        refreshTried = true;
        void reauthenticate();
      }
    };

    socket.on('connect', onConnect);
    socket.on('connect_error', onConnectError);
    socket.on('disconnect', onDisconnect);
    socket.connect();

    return () => {
      disposed = true;
      window.clearTimeout(retryTimer);
      socket.off('connect', onConnect);
      socket.off('connect_error', onConnectError);
      socket.off('disconnect', onDisconnect);
      socket.disconnect();
    };
  }, [socket]);

  return <RealtimeContext value={socket}>{children}</RealtimeContext>;
}
