import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { makeTask, member } from '../../test/factories';
import { TaskFormDialog } from './TaskFormDialog';

const meta = {
  title: 'Tasks/TaskFormDialog',
  component: TaskFormDialog,
  args: {
    open: true,
    task: null,
    initialStatus: 'TODO',
    projectId: 'project-1',
    workspaceId: 'workspace-1',
    members: [member],
    onClose: fn(),
  },
} satisfies Meta<typeof TaskFormDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = {};

export const Edit: Story = {
  args: {
    task: makeTask({
      title: 'Оновити документацію API',
      description: 'Додати приклади запитів у Swagger.',
      priority: 'HIGH',
      assigneeId: member.userId,
      assignee: member.user,
      deadline: '2030-03-15T15:00:00.000Z',
    }),
  },
};
