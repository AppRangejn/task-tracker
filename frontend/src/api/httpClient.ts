import axios, { AxiosHeaders, isAxiosError } from 'axios';
import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';
import { env } from '../config/env';
import {
  logout,
  setCredentials,
  type AuthState,
} from '../store/slices/authSlice';
import type { AuthResponse } from '../types/auth';
import { tokenStorage } from '../utils/tokenStorage';
import {
  AUTH_ENDPOINTS,
  AUTH_LOCK_NAME,
  REQUEST_TIMEOUT_MS,
} from '../constants';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retried?: boolean;
  }
}

interface AuthStore {
  getState: () => { auth: AuthState };
  dispatch: Dispatch<UnknownAction>;
}

let authStore: AuthStore | null = null;

export function attachStore(store: AuthStore): void {
  authStore = store;
}

function getStore(): AuthStore {
  if (!authStore) {
    throw new Error('attachStore() must be called before using httpClient');
  }
  return authStore;
}

const baseConfig = { baseURL: env.apiUrl, timeout: REQUEST_TIMEOUT_MS };

export const httpClient = axios.create(baseConfig);
const refreshClient = axios.create(baseConfig);

const NO_REFRESH_URLS: readonly string[] = Object.values(AUTH_ENDPOINTS);

async function rotateTokens(): Promise<string> {
  const refreshToken = tokenStorage.get();
  if (!refreshToken) {
    getStore().dispatch(logout());
    throw new Error('No refresh token');
  }

  try {
    const { data } = await refreshClient.post<AuthResponse>(
      AUTH_ENDPOINTS.refresh,
      {
        refreshToken,
      },
    );
    if (tokenStorage.get() !== refreshToken) {
      throw new Error('Session changed during token refresh');
    }
    getStore().dispatch(setCredentials(data));
    return data.accessToken;
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (
      (status === 400 || status === 401) &&
      tokenStorage.get() === refreshToken
    ) {
      getStore().dispatch(logout());
    }
    throw error;
  }
}

export async function withAuthLock<T>(task: () => Promise<T>): Promise<T> {
  return 'locks' in navigator
    ? await navigator.locks.request(AUTH_LOCK_NAME, task)
    : await task();
}

let refreshPromise: Promise<string> | null = null;

export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= withAuthLock(rotateTokens).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

httpClient.interceptors.request.use((config) => {
  const token = getStore().getState().auth.accessToken;
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

httpClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error)) throw error;

  const { config, response } = error;
  if (
    response?.status !== 401 ||
    !config ||
    config._retried ||
    NO_REFRESH_URLS.includes(config.url ?? '')
  ) {
    throw error;
  }
  config._retried = true;

  const current = getStore().getState().auth.accessToken;
  const sent = AxiosHeaders.from(config.headers).get('Authorization');
  if (!current || sent === `Bearer ${current}`) {
    try {
      await refreshAccessToken();
    } catch {
      throw error;
    }
  }

  return httpClient(config);
});
