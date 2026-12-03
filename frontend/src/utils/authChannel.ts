import { AUTH_CHANNEL_NAME } from '../constants';

export type AuthMessage =
  { type: 'session'; userId: string } | { type: 'logout' };


const channel =
  typeof BroadcastChannel === 'undefined'
    ? null
    : new BroadcastChannel(AUTH_CHANNEL_NAME);

export const authChannel = {
  post: (message: AuthMessage) => channel?.postMessage(message),
  subscribe(listener: (message: AuthMessage) => void) {
    const handler = (event: MessageEvent<AuthMessage>) => listener(event.data);
    channel?.addEventListener('message', handler);
    return () => channel?.removeEventListener('message', handler);
  },
};
