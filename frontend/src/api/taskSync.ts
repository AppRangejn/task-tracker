import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { DELETED_TASK_TTL_MS } from '../constants';
import type { Task } from '../types/task.types';
import {
  findTask,
  hasUnloadedPages,
  insertTask,
  matchesFilters,
  removeTask,
} from './taskCache';
import { taskQueries, type ColumnArg } from './taskQueries';
import { columnTag } from './taskTags';

type ApiState = Parameters<typeof taskQueries.util.selectCachedArgsForQuery>[0];
type SyncThunk<R = void> = (
  dispatch: ThunkDispatch<ApiState, unknown, UnknownAction>,
  getState: () => ApiState,
) => R;

export const selectColumns = (state: ApiState, projectId: string) =>
  taskQueries.util
    .selectCachedArgsForQuery(state, 'getColumnTasks')
    .filter((arg) => arg.projectId === projectId)
    .map((arg) => ({
      arg,
      ...taskQueries.endpoints.getColumnTasks.select(arg)(state),
    }));

export const patchColumn = (
  arg: ColumnArg,
  recipe: Parameters<
    typeof taskQueries.util.updateQueryData<'getColumnTasks'>
  >[2],
) => taskQueries.util.updateQueryData('getColumnTasks', arg, recipe);

const refetchColumns = (args: ColumnArg[]) =>
  taskQueries.util.invalidateTags(
    args.map((arg) => columnTag(arg.projectId, arg.status)),
  );


const deletedTasks = new Map<string, number>();

const markDeleted = (taskId: string) => {
  const now = Date.now();
  for (const [id, deletedAt] of deletedTasks) {
    if (now - deletedAt > DELETED_TASK_TTL_MS) deletedTasks.delete(id);
  }
  deletedTasks.set(taskId, now);
};

export const isRecentlyDeleted = (taskId: string) => {
  const deletedAt = deletedTasks.get(taskId);
  return (
    deletedAt !== undefined && Date.now() - deletedAt <= DELETED_TASK_TTL_MS
  );
};

export const upsertTask =
  (task: Task, isNew: boolean): SyncThunk =>
  (dispatch, getState) => {
    if (isRecentlyDeleted(task.id)) return;
    const columns = selectColumns(getState(), task.projectId);
    const copies = columns.flatMap(({ data }) =>
      data ? (findTask(data, task.id) ?? []) : [],
    );
    if (copies.some((copy) => copy.updatedAt > task.updatedAt)) return;

    const stale: ColumnArg[] = [];
    for (const { arg, data, isLoading } of columns) {
      if (isLoading) stale.push(arg);
      if (!data) continue;

      const contains = findTask(data, task.id) !== undefined;
      if (arg.status === task.status && matchesFilters(task, arg)) {
        dispatch(patchColumn(arg, (draft) => insertTask(draft, task)));
      } else {
        if (contains) {
          dispatch(patchColumn(arg, (draft) => removeTask(draft, task.id)));
        }
        if (
          hasUnloadedPages(data) &&
          (contains || (!isNew && !copies.length))
        ) {
          stale.push(arg);
        }
      }
    }
    if (stale.length > 0) dispatch(refetchColumns(stale));
  };

export const dropTask =
  (projectId: string, taskId: string): SyncThunk =>
  (dispatch, getState) => {
    markDeleted(taskId);
    const stale: ColumnArg[] = [];
    for (const { arg, data, isLoading } of selectColumns(
      getState(),
      projectId,
    )) {
      if (isLoading) stale.push(arg);
      if (!data) continue;
      dispatch(patchColumn(arg, (draft) => removeTask(draft, taskId)));
      if (hasUnloadedPages(data)) stale.push(arg);
    }
    if (stale.length > 0) dispatch(refetchColumns(stale));
  };

export const refillAfterMove =
  (before: Task): SyncThunk =>
  (dispatch, getState) => {
    const partial = selectColumns(getState(), before.projectId)
      .filter(
        ({ arg, data }) =>
          arg.status === before.status && data && hasUnloadedPages(data),
      )
      .map(({ arg }) => arg);
    if (partial.length > 0) dispatch(refetchColumns(partial));
  };

export const selectTaskColumnTags =
  (
    projectId: string,
    taskId: string,
  ): SyncThunk<ReturnType<typeof columnTag>[]> =>
  (_dispatch, getState) =>
    selectColumns(getState(), projectId)
      .filter(({ data }) => data && findTask(data, taskId))
      .map(({ arg }) => columnTag(arg.projectId, arg.status));

export const selectHasDetailsVersion =
  (task: Task): SyncThunk<boolean> =>
  (_dispatch, getState) =>
    taskQueries.endpoints.getTask.select(task.id)(getState()).data
      ?.updatedAt === task.updatedAt;
