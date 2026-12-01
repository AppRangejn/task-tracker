import { logout, setCredentials } from '../store/slices/authSlice';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from '../types/auth';
import { tokenStorage } from '../utils/tokenStorage';
import { baseApi } from './baseApi';
import { httpClient, withAuthLock } from './httpClient';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        data: credentials,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
        }
      },
    }),
    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (payload) => ({
        url: '/auth/register',
        method: 'POST',
        data: payload,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
  
        }
      },
    }),
    logoutUser: builder.mutation<null, void>({
      queryFn: (_arg, { dispatch }) =>
        withAuthLock(async () => {
          const refreshToken = tokenStorage.get();
          try {
            if (refreshToken) {
              await httpClient.post('/auth/logout', { refreshToken });
            }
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
