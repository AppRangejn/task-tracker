import type { InfiniteData } from '@reduxjs/toolkit/query';
import type { PaginatedTasks, Task, TaskFilters } from '../types/task.types';

export type ColumnData = InfiniteData<PaginatedTasks, number>;

export const matchesFilters = (task: Task, filters: TaskFilters) =>
  (!filters.assigneeId || task.assigneeId === filters.assigneeId) &&
  (!filters.priority || task.priority === filters.priority);

export const findTask = (data: ColumnData, taskId: string) =>
  data.pages.flatMap((page) => page.items).find((item) => item.id === taskId);

export const hasUnloadedPages = (data: ColumnData) => {
  const meta = data.pages.at(-1)?.meta;
  return meta !== undefined && meta.page < meta.totalPages;
};

const comesBefore = (a: Task, b: Task) =>
  a.createdAt === b.createdAt ? a.id > b.id : a.createdAt > b.createdAt;

const addToTotal = (data: ColumnData, delta: number) => {
  for (const { meta } of data.pages) {
    meta.total += delta;
    meta.totalPages = Math.ceil(meta.total / meta.limit);
  }
};

export function removeTask(data: ColumnData, taskId: string): void {
  for (const page of data.pages) {
    const index = page.items.findIndex((item) => item.id === taskId);
    if (index !== -1) {
      page.items.splice(index, 1);
      addToTotal(data, -1);
      return;
    }
  }
}

export function insertTask(data: ColumnData, task: Task): void {
  removeTask(data, task.id);
  const page = data.pages.find((candidate) =>
    candidate.items.some((item) => comesBefore(task, item)),
  );
  if (page) {
    const index = page.items.findIndex((item) => comesBefore(task, item));
    page.items.splice(index, 0, task);
  } else {
    data.pages.at(-1)?.items.push(task);
  }
  addToTotal(data, 1);
  trimPages(data, task.id);
}

function trimPages(data: ColumnData, keepId: string): void {
  data.pages.forEach((page, index) => {
    while (page.items.length > page.meta.limit) {
      const last = page.items.at(-1);
      if (!last || last.id === keepId) return;
      page.items.pop();
      data.pages[index + 1]?.items.unshift(last);
    }
  });
}
