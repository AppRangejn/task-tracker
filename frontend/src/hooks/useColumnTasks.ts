import { useGetColumnTasksInfiniteQuery } from '../api/tasksApi';
import type { ColumnArg } from '../api/taskQueries';

export function useColumnTasks(arg: ColumnArg) {
  const query = useGetColumnTasksInfiniteQuery(arg, { refetchOnFocus: false });
  const pages = query.currentData?.pages;

  const tasks = [
    ...new Map(
      pages?.flatMap((page) => page.items).map((task) => [task.id, task]),
    ).values(),
  ];

  return {
    ...query,
    tasks,
    total: pages?.at(-1)?.meta.total,
    isLoaded: pages !== undefined,
  };
}
