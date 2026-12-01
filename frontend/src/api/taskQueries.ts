import type {
  PaginatedTasks,
  TaskComment,
  TaskDetails,
  TaskFilters,
  TaskStatus,
} from '../types/task.types';
import { baseApi } from './baseApi';
import { columnTag, commentsTag, taskTag } from './taskTags';

export const TASKS_PAGE_SIZE = 20;

export interface ColumnArg extends TaskFilters {
  projectId: string;
  status: TaskStatus;
}

export const taskQueries = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getColumnTasks: builder.infiniteQuery<PaginatedTasks, ColumnArg, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (lastPage) =>
          lastPage.meta.page < lastPage.meta.totalPages
            ? lastPage.meta.page + 1
            : undefined,
      },
      query: ({ queryArg, pageParam }) => {
        const { projectId, ...filters } = queryArg;
        return {
          url: `/projects/${projectId}/tasks`,
          params: { ...filters, page: pageParam, limit: TASKS_PAGE_SIZE },
        };
      },
      providesTags: (_result, _error, { projectId, status }) => [
        columnTag(projectId, status),
      ],
    }),

    getTask: builder.query<TaskDetails, string>({
      query: (taskId) => ({ url: `/tasks/${taskId}` }),
      providesTags: (_result, _error, taskId) => [taskTag(taskId)],
    }),

    getComments: builder.query<TaskComment[], string>({
      query: (taskId) => ({ url: `/tasks/${taskId}/comments` }),
      providesTags: (_result, _error, taskId) => [commentsTag(taskId)],
    }),
  }),
});
