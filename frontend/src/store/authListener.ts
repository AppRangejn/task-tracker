import { createListenerMiddleware } from '@reduxjs/toolkit';
import { baseApi } from '../api/baseApi';
import { authChannel } from '../utils/authChannel';
import { sessionHint } from '../utils/sessionHint';
import { logout, setCredentials, type AuthState } from './slices/authSlice';

export const authListener = createListenerMiddleware();

authListener.startListening({
  actionCreator: setCredentials,
  effect: (action, api) => {
    sessionHint.set();
    const previous = (api.getOriginalState() as { auth: AuthState }).auth.user;
    if (previous?.id !== action.payload.user.id) {
      authChannel.post({ type: 'session', userId: action.payload.user.id });
    }
    if (previous && previous.id !== action.payload.user.id) {
      api.dispatch(baseApi.util.resetApiState());
    }
  },
});

authListener.startListening({
  actionCreator: logout,
  effect: (_action, api) => {
    sessionHint.clear();
    const previous = (api.getOriginalState() as { auth: AuthState }).auth.user;

    if (previous) authChannel.post({ type: 'logout' });
    api.dispatch(baseApi.util.resetApiState());
  },
});
