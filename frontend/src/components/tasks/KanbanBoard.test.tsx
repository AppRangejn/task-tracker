import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TASK_STATUSES } from '../../constants';
import { makePage, makeTask, member } from '../../test/factories';
import { httpError, mockApi } from '../../test/mockApi';
import { renderWithStore } from '../../test/renderWithStore';
import type { Task, TaskFilters, TaskStatus } from '../../types/task.types';
import { KanbanBoard } from './KanbanBoard';

const todo = makeTask({
  id: 'todo-1',
  title: 'Design the API',
  priority: 'HIGH',
  assigneeId: member.userId,
  assignee: member.user,
  _count: { comments: 3 },
});
const inProgress = makeTask({
  id: 'progress-1',
  title: 'Write the docs',
  status: 'IN_PROGRESS',
  priority: 'LOW',
});

const serveTasks = (tasks: Task[]) =>
  mockApi(({ params }) => {
    const { status } = params as { status: TaskStatus };
    return makePage(tasks.filter((task) => task.status === status));
  });

const renderBoard = (filters: TaskFilters = {}) => {
  const onOpen = vi.fn();
  const onCreate = vi.fn();
  const view = renderWithStore(
    <KanbanBoard
      projectId="project-1"
      statuses={TASK_STATUSES}
      filters={filters}
      onOpen={onOpen}
      onCreate={onCreate}
    />,
  );
  return { ...view, onOpen, onCreate };
};

const column = (name: string) => within(screen.getByRole('region', { name }));

describe('KanbanBoard', () => {
  it('renders the three columns and requests each status', async () => {
    const request = serveTasks([]);
    renderBoard();

    for (const name of ['To Do', 'In Progress', 'Done']) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument();
    }
    await screen.findAllByText('Задач немає');
    expect(request.mock.calls.map(([config]) => config.params)).toEqual(
      TASK_STATUSES.map((status) => ({ status, limit: 20 })),
    );
  });

  it('puts each card in its column with title, priority and assignee', async () => {
    serveTasks([todo, inProgress]);
    renderBoard();

    const first = column('To Do');
    expect(await first.findByText('Design the API')).toBeInTheDocument();
    expect(first.getByText('Високий')).toBeInTheDocument();
    expect(first.getByText('Olena Koval')).toBeInTheDocument();
    expect(first.getByLabelText('Коментарів: 3')).toBeInTheDocument();
    expect(first.queryByText('Write the docs')).not.toBeInTheDocument();

    const second = column('In Progress');
    expect(await second.findByText('Write the docs')).toBeInTheDocument();
    expect(second.getByText('Низький')).toBeInTheDocument();
    expect(second.getByText('Без виконавця')).toBeInTheDocument();
  });

  it('shows the empty state only in columns without tasks', async () => {
    serveTasks([todo]);
    renderBoard();

    expect(await column('Done').findByText('Задач немає')).toBeInTheDocument();
    expect(column('To Do').queryByText('Задач немає')).not.toBeInTheDocument();
  });

  it('explains an empty column when filters are applied, and sends them', async () => {
    const request = serveTasks([]);
    renderBoard({ priority: 'HIGH' });

    expect(await screen.findAllByText('Немає задач за фільтрами')).toHaveLength(
      3,
    );
    expect(request.mock.calls[0][0].params).toMatchObject({
      priority: 'HIGH',
    });
  });

  it('opens a task by click and by the Enter key', async () => {
    serveTasks([todo]);
    const { user, onOpen } = renderBoard();
    const title = await screen.findByText('Design the API');

    await user.click(title);
    expect(onOpen).toHaveBeenLastCalledWith('todo-1');

    screen.getByTestId('task-card').focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('asks to create a task in the chosen column', async () => {
    serveTasks([]);
    const { user, onCreate } = renderBoard();

    await user.click(
      screen.getByRole('button', { name: 'Додати задачу в Done' }),
    );

    expect(onCreate).toHaveBeenCalledWith('DONE');
  });

  it('loads the next page of a column by cursor', async () => {
    const request = mockApi(({ params }) => {
      const { status, cursor } = params as {
        status: TaskStatus;
        cursor?: string;
      };
      if (status !== 'TODO') return makePage([]);
      return cursor
        ? makePage([makeTask({ id: 'older', title: 'Older one' })], {
            total: 2,
          })
        : makePage([todo], { total: 2, nextCursor: 'after-todo' });
    });
    const { user } = renderBoard();

    await user.click(
      await screen.findByRole('button', { name: 'Показати ще' }),
    );

    expect(await screen.findByText('Older one')).toBeInTheDocument();
    expect(screen.getByText('Design the API')).toBeInTheDocument();
    expect(request.mock.calls.map(([config]) => config.params)).toContainEqual(
      expect.objectContaining({ status: 'TODO', cursor: 'after-todo' }),
    );
    expect(
      screen.queryByRole('button', { name: 'Показати ще' }),
    ).not.toBeInTheDocument();
  });

  it('shows an error with a working retry', async () => {
    let failing = true;
    mockApi(({ params }) => {
      if (failing) throw httpError(500, 'Server is down');
      const { status } = params as { status: TaskStatus };
      return makePage(status === 'TODO' ? [todo] : []);
    });
    const { user } = renderBoard();
    const first = column('To Do');
    expect(await first.findByText('Server is down')).toBeInTheDocument();

    failing = false;
    await user.click(first.getByRole('button', { name: 'Повторити' }));

    expect(await first.findByText('Design the API')).toBeInTheDocument();
    expect(first.queryByText('Server is down')).not.toBeInTheDocument();
  });
});
