import type { InfiniteData } from '@reduxjs/toolkit/query';
import { TASK_POSITION_GAP } from '../constants';
import type { PaginatedTasks, Task, TaskFilters } from '../types/task.types';

export type ColumnData = InfiniteData<PaginatedTasks, string>;


const matchesSearch = (task: Task, search: string | undefined) => {
  const term = search?.trim().toLowerCase();
  if (!term) return true;
  return (
    task.title.toLowerCase().includes(term) ||
    (task.description?.toLowerCase().includes(term) ?? false)
  );
};

export const matchesFilters = (task: Task, filters: TaskFilters) =>
  (!filters.assigneeId || task.assigneeId === filters.assigneeId) &&
  (!filters.priority || task.priority === filters.priority) &&
  matchesSearch(task, filters.search);

export const findTask = (data: ColumnData, taskId: string) =>
  data.pages.flatMap((page) => page.items).find((item) => item.id === taskId);


export const hasUnloadedPages = (data: ColumnData) =>
  Boolean(data.pages.at(-1)?.meta.nextCursor);


export const comesBefore = (a: Task, b: Task) =>
  a.position === b.position ? a.id < b.id : a.position < b.position;

const addToTotal = (data: ColumnData, delta: number) => {
  for (const { meta } of data.pages) meta.total += delta;
};


export function removeTask(data: ColumnData, taskId: string): void {
  let removed = false;
  for (const page of data.pages) {
    const before = page.items.length;
    page.items = page.items.filter((item) => item.id !== taskId);
    removed ||= page.items.length !== before;
  }
  if (removed) addToTotal(data, -1);
}


export function insertTask(data: ColumnData, task: Task): void {
  removeTask(data, task.id);
  const page = data.pages.find((candidate) =>
    candidate.items.some((item) => comesBefore(task, item)),
  );
  if (page) {
    const index = page.items.findIndex((item) => comesBefore(task, item));
    page.items.splice(index, 0, task);
  } else if (!hasUnloadedPages(data)) {
    data.pages.at(-1)?.items.push(task);
  }
  addToTotal(data, 1);
}


export function positionBetween(above?: Task, below?: Task): number {
  if (above && below) return (above.position + below.position) / 2;
  if (above) return above.position + TASK_POSITION_GAP;
  if (below) return below.position - TASK_POSITION_GAP;
  return 0;
}
