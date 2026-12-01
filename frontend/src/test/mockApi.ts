import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { vi } from 'vitest';
import { httpClient } from '../api/httpClient';

type Handler = (config: AxiosRequestConfig) => unknown;

export function mockApi(handler: Handler) {
  return vi
    .spyOn(httpClient, 'request')
    .mockImplementation((config) =>
      Promise.resolve().then(
        () => ({ data: handler(config) }) as AxiosResponse,
      ),
    );
}

export function httpError(status: number, message: string) {
  const response = { status, data: { message } } as AxiosResponse;
  return new AxiosError(message, undefined, undefined, undefined, response);
}
