import { describe, expect, it } from 'vitest';
import { makePage, makeTask } from '../test/factories';
import type { Task } from '../types/task.types';
import { insertTask, removeTask, type ColumnData } from './taskCache';

const tasks = (count: number, prefix = 't') =>
  Array.from({ length: count }, (_, index) =>
    makeTask({
      id: `${prefix}-${index}`,
      status: 'DONE',
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, count - index)).toISOString(),
    }),
  );

const column = (pages: Task[][], total: number, limit = 20): ColumnData => ({
  pages: pages.map((items, index) =>
    makePage(items, {
      total,
      limit,
      page: index + 1,
      totalPages: Math.ceil(total / limit),
    }),
  ),
  pageParams: pages.map((_, index) => index + 1),
});

const ids = (data: ColumnData) =>
  data.pages.flatMap((page) => page.items.map((item) => item.id));

describe('taskCache', () => {
  const all = tasks(30);
  const older = makeTask({
    id: 'old',
    status: 'DONE',
    createdAt: '2025-01-01T00:00:00.000Z',
  });

  it('does not append a task that belongs to an unloaded page', () => {
    const data = column([all.slice(0, 20)], 30);

    insertTask(data, older);

    expect(ids(data)).not.toContain('old');
    expect(data.pages[0].items).toHaveLength(20);
    expect(data.pages[0].meta).toMatchObject({ total: 31, totalPages: 2 });
  });

  it('does not overflow a full last page when everything is loaded', () => {
    const data = column([all.slice(0, 20)], 20);

    insertTask(data, older);

    expect(data.pages[0].items).toHaveLength(20);
    expect(data.pages[0].meta).toMatchObject({ total: 21, totalPages: 2 });
  });

  it('appends to a last page that has room', () => {
    const data = column([all.slice(0, 5)], 5);

    insertTask(data, older);

    expect(ids(data).at(-1)).toBe('old');
    expect(data.pages[0].meta.total).toBe(6);
  });

  it('inserts a newer task in order and pushes the overflow to the next page', () => {
    const data = column([all.slice(0, 20), all.slice(20)], 30);
    const newest = makeTask({
      id: 'new',
      status: 'DONE',
      createdAt: '2027-01-01T00:00:00.000Z',
    });

    insertTask(data, newest);

    expect(ids(data)[0]).toBe('new');
    expect(data.pages[0].items).toHaveLength(20);
    expect(data.pages[1].items[0].id).toBe(all[19].id);
    expect(data.pages[0].meta.total).toBe(31);
  });

  it('removes every copy of a task and counts it out once', () => {
    const duplicate = all[25];
    const data = column([[...all.slice(0, 19), duplicate], all.slice(20)], 30);

    removeTask(data, duplicate.id);

    expect(ids(data)).not.toContain(duplicate.id);
    expect(data.pages[0].meta.total).toBe(29);
  });

  it('leaves the total alone when the task is not cached', () => {
    const data = column([all.slice(0, 20)], 30);

    removeTask(data, 'missing');

    expect(data.pages[0].meta.total).toBe(30);
  });
});
