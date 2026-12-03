import { configureStore } from '@reduxjs/toolkit';
import { Axios } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTH_ENDPOINTS, CSRF_HEADER, STORAGE_KEYS } from '../constants';
import { authListener } from '../store/authListener';
import authReducer from '../store/slices/authSlice';
import { baseApi } from './baseApi';
import { attachStore, httpClient, refreshAccessToken } from './httpClient';
import { httpError } from '../test/mockApi';

const user = {
  id: 'user-1',
  email: 'olena@example.com',
  name: 'Olena',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const makeStore = () => {
  const store = configureStore({
    reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) =>
      getDefault().prepend(authListener.middleware).concat(baseApi.middleware),
  });
  attachStore(store);
  return store;
};


const postSpy = () => vi.spyOn(Axios.prototype, 'request');

describe('refreshAccessToken (httpOnly cookie)', () => {
  afterEach(() => localStorage.clear());

  it('sends the cookie (withCredentials) and the CSRF header, never a token in the body', async () => {
    const store = makeStore();
    const post = postSpy().mockResolvedValue({
      data: { user, accessToken: 'new-access' },
    });

    await expect(refreshAccessToken()).resolves.toBe('new-access');

    const [config] = post.mock.calls[0] as [
      { url: string; method: string; data: unknown; headers: unknown },
    ];
    expect(config).toMatchObject({
      url: AUTH_ENDPOINTS.refresh,
      method: 'post',
      headers: { [CSRF_HEADER]: '1' },
    });
    expect(config.data).toBeUndefined();
    expect(httpClient.defaults.withCredentials).toBe(true);
    expect(store.getState().auth.accessToken).toBe('new-access');
    expect(localStorage.getItem(STORAGE_KEYS.sessionHint)).toBe('1');
  });

  it('logs out and forgets the session when the cookie is rejected', async () => {
    const store = makeStore();
    localStorage.setItem(STORAGE_KEYS.sessionHint, '1');
    postSpy().mockRejectedValue(httpError(401, 'Refresh token revoked'));

    await expect(refreshAccessToken()).rejects.toThrow();

    expect(store.getState().auth).toMatchObject({
      user: null,
      isInitialized: true,
    });
    expect(localStorage.getItem(STORAGE_KEYS.sessionHint)).toBeNull();
  });

  it('keeps the session on a network error so it can be retried', async () => {
    const store = makeStore();
    localStorage.setItem(STORAGE_KEYS.sessionHint, '1');
    postSpy().mockRejectedValue(new Error('Network Error'));

    await expect(refreshAccessToken()).rejects.toThrow('Network Error');

    expect(store.getState().auth.isInitialized).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.sessionHint)).toBe('1');
  });
});
