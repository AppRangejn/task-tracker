import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeTask, member } from '../../test/factories';
import { httpError, mockApi } from '../../test/mockApi';
import { renderWithStore } from '../../test/renderWithStore';
import type { Task } from '../../types/task.types';
import { TaskFormDialog } from './TaskFormDialog';

const renderDialog = (task: Task | null = null) => {
  const onClose = vi.fn();
  const view = renderWithStore(
    <TaskFormDialog
      open
      task={task}
      projectId="project-1"
      workspaceId="workspace-1"
      members={[member]}
      onClose={onClose}
    />,
  );
  return {
    ...view,
    onClose,
    title: screen.getByRole('textbox', { name: 'Назва' }),
    submit: screen.getByRole('button', {
      name: task ? 'Зберегти' : 'Створити',
    }),
  };
};

describe('TaskFormDialog', () => {
  it('does not submit an empty form', async () => {
    const request = mockApi(() => makeTask());
    const { user, submit, title, onClose } = renderDialog();

    await user.click(submit);

    expect(await screen.findByText('Назва обовʼязкова')).toBeInTheDocument();
    expect(title).toHaveAttribute('aria-invalid', 'true');
    expect(request).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    ['only spaces', '     ', 'Мінімум 2 символи'],
    ['one character', 'a', 'Мінімум 2 символи'],
    ['151 characters', 'a'.repeat(151), 'Максимум 150 символів'],
  ])('rejects a title with %s', async (_case, value, message) => {
    const request = mockApi(() => makeTask());
    const { user, submit, title } = renderDialog();

    await user.click(title);
    await user.paste(value);
    await user.click(submit);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it('creates a task with trimmed values and closes', async () => {
    const request = mockApi(() => makeTask());
    const { user, submit, title, onClose } = renderDialog();

    await user.type(title, '  Ship the release  ');
    await user.click(screen.getByRole('combobox', { name: 'Пріоритет' }));
    await user.click(screen.getByRole('option', { name: 'Високий' }));
    await user.click(screen.getByRole('combobox', { name: 'Виконавець' }));
    await user.click(screen.getByRole('option', { name: 'Olena Koval' }));
    await user.click(submit);

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toMatchObject({
      method: 'POST',
      url: '/projects/project-1/tasks',
    });
    expect(request.mock.calls[0][0].data).toEqual({
      title: 'Ship the release',
      status: 'TODO',
      priority: 'HIGH',
      assigneeId: 'user-1',
    });
  });

  it('keeps the dialog open and shows the server error', async () => {
    mockApi(() => {
      throw httpError(400, 'Assignee must be a member of this workspace');
    });
    const { user, submit, title, onClose } = renderDialog();

    await user.type(title, 'Ship the release');
    await user.click(submit);

    expect(
      await screen.findByText('Assignee must be a member of this workspace'),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(title).toHaveValue('Ship the release');
  });

  it('sends only the changed fields when editing', async () => {
    const task = makeTask({ description: 'Old description' });
    const request = mockApi(() => task);
    const { user, submit, title, onClose } = renderDialog(task);
    expect(title).toHaveValue('Design the API');

    await user.clear(title);
    await user.type(title, 'Design the REST API');
    await user.click(submit);

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(request.mock.calls[0][0]).toMatchObject({
      method: 'PATCH',
      url: '/tasks/task-1',
    });
    expect(request.mock.calls[0][0].data).toEqual({
      title: 'Design the REST API',
    });
  });
});
