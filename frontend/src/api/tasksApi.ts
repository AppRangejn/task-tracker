import { API_ENDPOINTS } from '../constants';
import type {
  CreateTaskBody,
  Task,
  TaskComment,
  TaskStatus,
  UpdateTaskBody,
} from '../types/task.types';
import {
  insertTask,
  matchesFilters,
  positionBetween,
  removeTask,
} from './taskCache';
import { taskQueries } from './taskQueries';
import { dropTask, patchColumn, selectColumns, upsertTask } from './taskSync';
import {
  allColumnTags,
  columnTag,
  commentsTag,
  historyTag,
  taskTag,
} from './taskTags';

const projectsTag = (workspaceId: string) =>
  ({ type: 'Projects', id: workspaceId }) as const;

export const tasksApi = taskQueries.injectEndpoints({
  endpoints: (builder) => ({
    createTask: builder.mutation<
      Task,
      { projectId: string; workspaceId: string; body: CreateTaskBody }
    >({
      query: ({ projectId, body }) => ({
        url: API_ENDPOINTS.projectTasks(projectId),
        method: 'POST',
        data: body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(upsertTask(data, true));
        } catch {}
      },
      invalidatesTags: (_result, error, { workspaceId }) =>
        error ? [] : [projectsTag(workspaceId)],
    }),

    updateTask: builder.mutation<Task, { task: Task; body: UpdateTaskBody }>({
      query: ({ task, body }) => ({
        url: API_ENDPOINTS.task(task.id),
        method: 'PATCH',
        data: body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(upsertTask(data, false));
        } catch {}
      },
      invalidatesTags: (_result, error, { task }) => [
        taskTag(task.id),
        historyTag(task.id),
        ...(error ? allColumnTags(task.projectId) : []),
      ],
    }),


    moveTask: builder.mutation<
      Task,
      { task: Task; status: TaskStatus; above?: Task; below?: Task }
    >({
      query: ({ task, status, above }) => ({
        url: API_ENDPOINTS.taskPosition(task.id),
        method: 'PATCH',
        data: { status, afterTaskId: above?.id ?? null },
      }),
      async onQueryStarted({ task, status, above, below }, lifecycle) {
        const { dispatch, queryFulfilled } = lifecycle;
        const moved: Task = {
          ...task,
          status,
          position: positionBetween(above, below),
        };
        const patches = selectColumns(lifecycle.getState(), task.projectId)
          .map(({ arg }) => arg)
          .filter((arg) => arg.status === task.status || arg.status === status)
          .map((arg) =>
            dispatch(
              patchColumn(arg, (draft) => {
                if (arg.status === status && matchesFilters(moved, arg)) {
                  insertTask(draft, moved);
                } else {
                  removeTask(draft, task.id);
                }
              }),
            ),
          );

        try {
          const { data } = await queryFulfilled;
          dispatch(upsertTask(data, false));
        } catch {
          for (const patch of patches) patch.undo();
        }
      },
      invalidatesTags: (_result, error, { task, status }) => [
        taskTag(task.id),
        historyTag(task.id),
        ...(error
          ? [
              columnTag(task.projectId, task.status),
              columnTag(task.projectId, status),
            ]
          : []),
      ],
    }),

    deleteTask: builder.mutation<
      { message: string },
      { task: Task; workspaceId: string }
    >({
      query: ({ task }) => ({
        url: API_ENDPOINTS.task(task.id),
        method: 'DELETE',
      }),
      async onQueryStarted({ task }, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(dropTask(task.projectId, task.id));
        } catch {}
      },
      invalidatesTags: (_result, error, { task, workspaceId }) =>
        error
          ? [columnTag(task.projectId, task.status)]
          : [projectsTag(workspaceId)],
    }),

    addComment: builder.mutation<TaskComment, { task: Task; content: string }>({
      query: ({ task, content }) => ({
        url: API_ENDPOINTS.comments(task.id),
        method: 'POST',
        data: { content },
      }),
      invalidatesTags: (_result, _error, { task }) => [
        commentsTag(task.id),
        columnTag(task.projectId, task.status),
      ],
    }),

    updateComment: builder.mutation<
      TaskComment,
      { taskId: string; commentId: string; content: string }
    >({
      query: ({ taskId, commentId, content }) => ({
        url: API_ENDPOINTS.comment(taskId, commentId),
        method: 'PATCH',
        data: { content },
      }),
      invalidatesTags: (_result, _error, { taskId }) => [commentsTag(taskId)],
    }),

    deleteComment: builder.mutation<
      { message: string },
      { task: Task; commentId: string }
    >({
      query: ({ task, commentId }) => ({
        url: API_ENDPOINTS.comment(task.id, commentId),
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { task }) => [
        commentsTag(task.id),
        columnTag(task.projectId, task.status),
      ],
    }),
  }),
});

export const {
  useGetColumnTasksInfiniteQuery,
  useGetTaskQuery,
  useGetTaskHistoryInfiniteQuery,
  useGetCommentsQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useMoveTaskMutation,
  useDeleteTaskMutation,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} = tasksApi;
