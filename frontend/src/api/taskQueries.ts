import type {
  PaginatedTasks,
  TaskComment,
  TaskDetails,
  TaskFilters,
  TaskHistoryPage,
  TaskStatus,
} from '../types/task.types';
import { baseApi } from './baseApi';
import { columnTag, commentsTag, historyTag, taskTag } from './taskTags';
import {
  API_ENDPOINTS,
  HISTORY_PAGE_SIZE,
  TASKS_PAGE_SIZE,
} from '../constants';

export interface ColumnArg extends TaskFilters {
  projectId: string;
  status: TaskStatus;
}

export interface HistoryArg {
  taskId: string;
  field?: 'status';
}


const FIRST_PAGE = '';

export const taskQueries = baseApi.injectEndpoints({
  endpoints: (builder) => ({

    getColumnTasks: builder.infiniteQuery<PaginatedTasks, ColumnArg, string>({
      infiniteQueryOptions: {
        initialPageParam: FIRST_PAGE,
        getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
      },
      query: ({ queryArg, pageParam }) => {
        const { projectId, ...filters } = queryArg;
        return {
          url: API_ENDPOINTS.projectTasks(projectId),
          params: {
            ...filters,
            limit: TASKS_PAGE_SIZE,
            ...(pageParam && { cursor: pageParam }),
          },
        };
      },
      providesTags: (_result, _error, { projectId, status }) => [
        columnTag(projectId, status),
      ],
    }),

    getTask: builder.query<TaskDetails, string>({
      query: (taskId) => ({ url: API_ENDPOINTS.task(taskId) }),
      providesTags: (_result, _error, taskId) => [taskTag(taskId)],
    }),

    getTaskHistory: builder.infiniteQuery<TaskHistoryPage, HistoryArg, string>({
      infiniteQueryOptions: {
        initialPageParam: FIRST_PAGE,
        getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
      },
      query: ({ queryArg: { taskId, field }, pageParam }) => ({
        url: API_ENDPOINTS.taskHistory(taskId),
        params: {
          field,
          limit: HISTORY_PAGE_SIZE,
          ...(pageParam && { cursor: pageParam }),
        },
      }),
      providesTags: (_result, _error, { taskId }) => [historyTag(taskId)],
    }),

    getComments: builder.query<TaskComment[], string>({
      query: (taskId) => ({ url: API_ENDPOINTS.comments(taskId) }),
      providesTags: (_result, _error, taskId) => [commentsTag(taskId)],
    }),
  }),
});
