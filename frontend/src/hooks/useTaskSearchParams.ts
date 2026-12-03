import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FIELD_LIMITS,
  SEARCH_PARAMS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  UUID_PATTERN,
} from '../constants';
import type { TaskFilters, TaskStatus } from '../types/task.types';

export type FilterKey = 'status' | 'assigneeId' | 'priority' | 'search';

const FILTER_KEYS: readonly FilterKey[] = [
  'status',
  'assigneeId',
  'priority',
  'search',
];


const searchOrUndefined = (value: string | null) =>
  value?.trim().slice(0, FIELD_LIMITS.searchMax) || undefined;

const oneOf = <T extends string>(options: readonly T[], value: string | null) =>
  options.find((option) => option === value);

const uuidOrNull = (value: string | null) =>
  value && UUID_PATTERN.test(value) ? value : null;

export function useTaskSearchParams() {
  const [params, setParams] = useSearchParams();

  const status: TaskStatus | undefined = oneOf(
    TASK_STATUSES,
    params.get(SEARCH_PARAMS.status),
  );
  const filters: TaskFilters = {
    assigneeId: uuidOrNull(params.get(SEARCH_PARAMS.assigneeId)) ?? undefined,
    priority: oneOf(TASK_PRIORITIES, params.get(SEARCH_PARAMS.priority)),
    search: searchOrUndefined(params.get(SEARCH_PARAMS.search)),
  };
  const taskId = uuidOrNull(params.get(SEARCH_PARAMS.task));

  const update = useCallback(
    (changes: [string, string | null][], replace: boolean) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of changes) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  const setFilter = useCallback(
    (key: FilterKey, value: string) =>
      update([[SEARCH_PARAMS[key], value]], true),
    [update],
  );

  const resetFilters = useCallback(
    () =>
      update(
        FILTER_KEYS.map((key) => [SEARCH_PARAMS[key], null]),
        true,
      ),
    [update],
  );

  const openTask = useCallback(
    (id: string | null) => update([[SEARCH_PARAMS.task, id]], false),
    [update],
  );

  return { status, filters, taskId, setFilter, resetFilters, openTask };
}
