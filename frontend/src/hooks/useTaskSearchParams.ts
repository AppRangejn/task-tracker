import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  TASK_PRIORITIES,
  type TaskFilters,
  type TaskPriority,
} from '../types/task.types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useTaskSearchParams() {
  const [params, setParams] = useSearchParams();

  const assignee = params.get('assigneeId') ?? '';
  const priority = params.get('priority') as TaskPriority | null;
  const filters: TaskFilters = {
    assigneeId: UUID.test(assignee) ? assignee : undefined,
    priority:
      priority && TASK_PRIORITIES.includes(priority) ? priority : undefined,
  };
  const task = params.get('task') ?? '';
  const taskId = UUID.test(task) ? task : null;

  const setParam = useCallback(
    (key: 'assigneeId' | 'priority' | 'task', value: string | null) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: key !== 'task' },
      );
    },
    [setParams],
  );

  const resetFilters = useCallback(() => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('assigneeId');
        next.delete('priority');
        return next;
      },
      { replace: true },
    );
  }, [setParams]);

  return { filters, taskId, setParam, resetFilters };
}
