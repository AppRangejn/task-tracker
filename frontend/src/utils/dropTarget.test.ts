import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/factories';
import type { Task, TaskStatus } from '../types/task.types';
import { resolveDrop } from './dropTarget';

const card = (id: string, status: TaskStatus = 'TODO', position = 0) =>
  makeTask({ id, status, position });

const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id, index) =>
  card(id, 'TODO', (index + 1) * 1024),
);
const todo = [a, b, c, d];
const [x, y] = ['x', 'y'].map((id, index) =>
  card(id, 'DONE', (index + 1) * 1024),
);
const done = [x, y];

const ids = (target: ReturnType<typeof resolveDrop>) =>
  target && {
    status: target.status,
    above: target.above?.id,
    below: target.below?.id,
  };

describe('resolveDrop', () => {
  it('moving down a column puts the card below the hovered one', () => {
    expect(
      ids(resolveDrop(a, { kind: 'card', status: 'TODO', taskId: 'c' }, todo)),
    ).toEqual({ status: 'TODO', above: 'c', below: 'd' });
  });

  it('moving up a column puts the card above the hovered one', () => {
    expect(
      ids(resolveDrop(d, { kind: 'card', status: 'TODO', taskId: 'b' }, todo)),
    ).toEqual({ status: 'TODO', above: 'a', below: 'b' });
  });

  it('can move a card to the very top and the very bottom', () => {
    expect(
      ids(resolveDrop(c, { kind: 'card', status: 'TODO', taskId: 'a' }, todo)),
    ).toEqual({ status: 'TODO', above: undefined, below: 'a' });
    expect(
      ids(resolveDrop(b, { kind: 'card', status: 'TODO', taskId: 'd' }, todo)),
    ).toEqual({ status: 'TODO', above: 'd', below: undefined });
  });

  it('dropping on another column card puts it right above that card', () => {
    expect(
      ids(resolveDrop(b, { kind: 'card', status: 'DONE', taskId: 'y' }, done)),
    ).toEqual({ status: 'DONE', above: 'x', below: 'y' });
  });

  it('dropping on a column free area appends to it', () => {
    expect(
      ids(resolveDrop(b, { kind: 'column', status: 'DONE' }, done)),
    ).toEqual({ status: 'DONE', above: 'y', below: undefined });
    expect(ids(resolveDrop(b, { kind: 'column', status: 'DONE' }, []))).toEqual(
      {
        status: 'DONE',
        above: undefined,
        below: undefined,
      },
    );
  });

  it.each<[string, Task, Parameters<typeof resolveDrop>[1]]>([
    ['on itself', b, { kind: 'card', status: 'TODO', taskId: 'b' }],
    ['on its own column', b, { kind: 'column', status: 'TODO' }],
    [
      'on a card that is not shown',
      b,
      { kind: 'card', status: 'DONE', taskId: 'zzz' },
    ],
  ])('ignores a drop %s', (_, active, over) => {
    expect(
      resolveDrop(active, over, over.status === 'TODO' ? todo : done),
    ).toBeNull();
  });
});
