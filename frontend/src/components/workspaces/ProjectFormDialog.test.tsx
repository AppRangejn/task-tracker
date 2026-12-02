import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderWithStore } from '../../test/renderWithStore';
import type { Project } from '../../types/workspace.types';
import { ProjectFormDialog } from './ProjectFormDialog';

const project: Project = {
  id: 'project-1',
  workspaceId: 'workspace-1',
  name: 'Core',
  description: 'Old description',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  _count: { tasks: 0 },
};

const renderDialog = () => {
  const onClose = vi.fn();
  const dialog = (current: Project) => (
    <ProjectFormDialog
      open
      workspaceId="workspace-1"
      project={current}
      onClose={onClose}
    />
  );
  const view = renderWithStore(dialog(project));
  return {
    ...view,
    onClose,
    rerenderWith: (current: Project) => view.rerender(dialog(current)),
  };
};

describe('ProjectFormDialog (edit)', () => {
  it('sends only changed fields and clears an emptied description', async () => {
    const request = mockApi(() => project);
    const { user, onClose } = renderDialog();

    await user.clear(screen.getByRole('textbox', { name: /Опис/ }));
    await user.click(screen.getByRole('button', { name: 'Зберегти' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(request.mock.calls[0][0]).toMatchObject({
      method: 'PATCH',
      url: '/projects/project-1',
      data: { description: null },
    });
  });

  it('validates the name and does not call the API without changes', async () => {
    const request = mockApi(() => project);
    const { user, onClose } = renderDialog();
    const name = screen.getByRole('textbox', { name: 'Назва' });

    await user.clear(name);
    await user.click(screen.getByRole('button', { name: 'Зберегти' }));
    expect(await screen.findByText('Назва обовʼязкова')).toBeInTheDocument();

    await user.type(name, 'Core');
    await user.click(screen.getByRole('button', { name: 'Зберегти' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(request).not.toHaveBeenCalled();
  });

  it('does not revert a rename made by someone else while the dialog is open', async () => {
    const request = mockApi(() => project);
    const { user, onClose, rerenderWith } = renderDialog();


    rerenderWith({ ...project, name: 'Platform' });
    const description = screen.getByRole('textbox', { name: /Опис/ });
    await user.clear(description);
    await user.type(description, 'New description');
    await user.click(screen.getByRole('button', { name: 'Зберегти' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(request.mock.calls[0][0]).toMatchObject({
      data: { description: 'New description' },
    });
    expect(request.mock.calls[0][0].data).not.toHaveProperty('name');
  });
});
