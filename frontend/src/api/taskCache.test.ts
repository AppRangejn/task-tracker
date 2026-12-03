import { describe, expect, it } from 'vitest';
import { makePage, makeTask } from '../test/factories';
import type { Task } from '../types/task.types';
import {
  insertTask,
  matchesFilters,
  positionBetween,
  removeTask,
  type ColumnData,
} from './taskCache';


const tasks = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeTask({
      id: `t-${String(index).padStart(2, '0')}`,
      status: 'DONE',
      position: (index + 1) * 1024,
    }),
  );


const column = (pages: Task[][], total: number, more = false): ColumnData => ({
  pages: pages.map((items, index) =>
    makePage(items, {
      total,
      nextCursor: index === pages.length - 1 && !more ? null : `c${index}`,
    }),
  ),
  pageParams: pages.map((_, index) => (index === 0 ? '' : `c${index - 1}`)),
});

const ids = (data: ColumnData) =>
  data.pages.flatMap((page) => page.items.map((item) => item.id));

describe('taskCache', () => {
  const all = tasks(30);
  const at = (position: number, id = 'x') =>
    makeTask({ id, status: 'DONE', position });

  it('does not show a card that belongs to the part not loaded yet', () => {
    const data = column([all.slice(0, 20)], 30, true);

    insertTask(data, at(99_999));

    expect(ids(data)).not.toContain('x');
    expect(data.pages[0].meta.total).toBe(31);
  });

  it('appends at the end when the whole column is loaded', () => {
    const data = column([all.slice(0, 20)], 20);

    insertTask(data, at(99_999));

    expect(ids(data).at(-1)).toBe('x');
    expect(data.pages[0].meta.total).toBe(21);
  });

  it('inserts by position, also into a later page', () => {
    const data = column([all.slice(0, 20), all.slice(20)], 30);

    insertTask(data, at(1));
    insertTask(data, at(1024 * 21 + 1, 'y'));

    expect(ids(data)[0]).toBe('x');
    expect(data.pages[1].items.map(({ id }) => id).slice(0, 3)).toEqual([
      't-20',
      'y',
      't-21',
    ]);
    expect(data.pages[0].meta.total).toBe(32);
  });

  it('breaks position ties by id, like the API', () => {
    const data = column([[at(10, 'b')]], 1);

    insertTask(data, at(10, 'a'));
    insertTask(data, at(10, 'c'));

    expect(ids(data)).toEqual(['a', 'b', 'c']);
  });

  it('moves a card already in the column instead of duplicating it', () => {
    const data = column([all.slice(0, 5)], 5);

    insertTask(data, { ...all[4], position: 0 });

    expect(ids(data)).toEqual(['t-04', 't-00', 't-01', 't-02', 't-03']);
    expect(data.pages[0].meta.total).toBe(5);
  });

  it('removes every copy of a task and counts it out once', () => {
    const duplicate = all[25];
    const data = column([[...all.slice(0, 19), duplicate], all.slice(20)], 30);

    removeTask(data, duplicate.id);

    expect(ids(data)).not.toContain(duplicate.id);
    expect(data.pages[0].meta.total).toBe(29);
  });

  it('leaves the total alone when the task is not cached', () => {
    const data = column([all.slice(0, 20)], 30, true);

    removeTask(data, 'missing');

    expect(data.pages[0].meta.total).toBe(30);
  });

  it('computes a drop position between neighbours like the server', () => {
    expect(positionBetween(at(1024), at(2048))).toBe(1536);
    expect(positionBetween(at(1024), undefined)).toBe(2048);
    expect(positionBetween(undefined, at(1024))).toBe(0);
    expect(positionBetween()).toBe(0);
  });

  it('matches the search case-insensitively in title or description', () => {
    const task = makeTask({ title: 'Deploy API', description: 'Use Docker' });

    expect(matchesFilters(task, { search: 'api' })).toBe(true);
    expect(matchesFilters(task, { search: '  DOCKER ' })).toBe(true);
    expect(matchesFilters(task, { search: 'kubernetes' })).toBe(false);
  });
});
