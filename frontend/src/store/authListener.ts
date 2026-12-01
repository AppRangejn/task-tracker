import { createListenerMiddleware } from '@reduxjs/toolkit';
import { baseApi } from '../api/baseApi';
import { tokenStorage } from '../utils/tokenStorage';
import { logout, setCredentials, type AuthState } from './slices/authSlice';

export const authListener = createListenerMiddleware();

authListener.startListening({
  actionCreator: setCredentials,
  effect: (action, api) => {
    tokenStorage.set(action.payload.refreshToken);

    const previous = (api.getOriginalState() as { auth: AuthState }).auth.user;
    if (previous && previous.id !== action.payload.user.id) {
      api.dispatch(baseApi.util.resetApiState());
    }
  },
});

authListener.startListening({
  actionCreator: logout,
  effect: (_action, api) => {
    tokenStorage.clear();
    api.dispatch(baseApi.util.resetApiState());
  },
});
