import { vi } from 'vitest';
import type { RealtimeSocket } from '../types/realtime.types';

type Listener = (...args: unknown[]) => void;

/**
 * In-memory stand-in for the socket.io client: records what the app emits
 * and lets a test deliver server events with `receive`.
 */
export function createFakeSocket({ connected = true } = {}) {
  const listeners = new Map<string, Set<Listener>>();

  const socket = {
    connected,
    on: vi.fn((event: string, listener: Listener) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)?.add(listener);
      return socket;
    }),
    off: vi.fn((event: string, listener: Listener) => {
      listeners.get(event)?.delete(listener);
      return socket;
    }),
    emit: vi.fn(),
    connect: vi.fn(() => socket),
    disconnect: vi.fn(() => socket),
    /** Delivers an event as if it came from the server. */
    receive(event: string, ...args: unknown[]) {
      for (const listener of [...(listeners.get(event) ?? [])]) {
        listener(...args);
      }
    },
    listenerCount: (event: string) => listeners.get(event)?.size ?? 0,
    /** Calls of `emit` for one event, newest last. */
    emitted: (event: string) =>
      socket.emit.mock.calls.filter(([name]) => name === event),
  };

  return socket;
}

export type FakeSocket = ReturnType<typeof createFakeSocket>;

export const asRealtimeSocket = (socket: FakeSocket) =>
  socket as unknown as RealtimeSocket;
