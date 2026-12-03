import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import { isAxiosError, type AxiosRequestConfig } from 'axios';
import { httpClient } from './httpClient';

export type AxiosBaseQueryArgs = Pick<
  AxiosRequestConfig,
  'url' | 'method' | 'data' | 'params'
>;

export interface ApiError {
  status: number | 'FETCH_ERROR';
  message: string | string[];
}

function toApiError(error: unknown): ApiError {
  if (isAxiosError<{ message?: string | string[] }>(error) && error.response) {
    return {
      status: error.response.status,
      message: error.response.data?.message ?? error.message,
    };
  }
  return {
    status: 'FETCH_ERROR',
    message: error instanceof Error ? error.message : 'Network error',
  };
}

const axiosBaseQuery: BaseQueryFn<
  AxiosBaseQueryArgs,
  unknown,
  ApiError
> = async (args, { signal }) => {
  try {
    const { data } = await httpClient.request<unknown>({ ...args, signal });
    return { data };
  } catch (error) {
    return { error: toApiError(error) };
  }
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery,
  tagTypes: [
    'Workspaces',
    'WorkspaceMembers',
    'Projects',
    'TaskColumn',
    'Task',
    'TaskHistory',
    'Comments',
    'Invitations',
    'MyInvitations',
  ],
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});
