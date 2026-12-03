import { logout, setCredentials } from '../store/slices/authSlice';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from '../types/auth';
import { baseApi } from './baseApi';
import { postWithRefreshCookie, withAuthLock } from './httpClient';
import { AUTH_ENDPOINTS } from '../constants';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: AUTH_ENDPOINTS.login,
        method: 'POST',
        data: credentials,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {}
      },
    }),
    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (payload) => ({
        url: AUTH_ENDPOINTS.register,
        method: 'POST',
        data: payload,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {}
      },
    }),
    logoutUser: builder.mutation<null, void>({
      queryFn: (_arg, { dispatch }) =>
        withAuthLock(async () => {
          try {
            await postWithRefreshCookie(AUTH_ENDPOINTS.logout);
          } catch {
          } finally {
            dispatch(logout());
          }
          return { data: null };
        }),
    }),
  }),
});

export const { useLoginMutation, useRegisterMutation, useLogoutUserMutation } =
  authApi;
