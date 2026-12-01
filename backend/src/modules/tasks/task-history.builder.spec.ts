import { buildHistoryEntries } from './task-history.builder';

describe('buildHistoryEntries', () => {
  const deadline = new Date('2027-01-15T14:30:00.000Z');
  const task = {
    id: 'task-id',
    title: 'Title',
    description: null,
    status: 'TODO',
    priority: 'LOW',
    assigneeId: null,
    deadline,
  };

  it('ignores fields that were not sent', () => {
    expect(buildHistoryEntries(task, {}, 'user-id')).toEqual([]);
  });

  it('ignores values equal to the current ones, including dates', () => {
    expect(
      buildHistoryEntries(
        task,
        { title: 'Title', deadline: new Date(deadline), description: null },
        'user-id',
      ),
    ).toEqual([]);
  });

  it('records who changed what, from which value to which', () => {
    expect(
      buildHistoryEntries(task, { status: 'DONE', deadline: null }, 'user-id'),
    ).toEqual([
      {
        taskId: 'task-id',
        changedById: 'user-id',
        field: 'status',
        oldValue: 'TODO',
        newValue: 'DONE',
      },
      {
        taskId: 'task-id',
        changedById: 'user-id',
        field: 'deadline',
        oldValue: deadline.toISOString(),
        newValue: null,
      },
    ]);
  });
});
