import { Card } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { makeTask, member } from '../../test/factories';
import { TaskCardView } from './TaskCardView';

const meta = {
  title: 'Tasks/TaskCardView',
  component: TaskCardView,
  decorators: [
    (Story) => (
      <Card variant="outlined" sx={{ maxWidth: 320 }}>
        <Story />
      </Card>
    ),
  ],
  args: { task: makeTask({ title: 'Налаштувати CI для бекенду' }) },
} satisfies Meta<typeof TaskCardView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unassigned: Story = {};

export const AssignedWithComments: Story = {
  args: {
    task: makeTask({
      title: 'Реалізувати drag & drop',
      priority: 'HIGH',
      assigneeId: member.userId,
      assignee: member.user,
      deadline: '2030-03-15T15:00:00.000Z',
      _count: { comments: 4 },
    }),
  },
};

export const Overdue: Story = {
  args: {
    task: makeTask({
      title: 'Прострочена задача',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      deadline: '2025-01-10T09:00:00.000Z',
    }),
  },
};

export const DoneAfterDeadline: Story = {
  name: 'Done (no overdue mark)',
  args: {
    task: makeTask({
      title: 'Виконана після дедлайну',
      status: 'DONE',
      deadline: '2025-01-10T09:00:00.000Z',
    }),
  },
};

export const LongContent: Story = {
  args: {
    task: makeTask({
      title:
        'Superlongwordwithoutanyspacesthatcouldbreakthelayoutofthecard_and_a_very_long_tail',
      assignee: {
        id: 'u-2',
        email: 'long@example.com',
        name: 'Олександра Костянтинівна Велика-Довгоназвенко',
      },
      assigneeId: 'u-2',
      priority: 'LOW',
    }),
  },
};
