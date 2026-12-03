import { Button } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'Common/EmptyState',
  component: EmptyState,
  args: {
    title: 'Проєктів ще немає',
    description: 'Створіть перший проєкт цього workspace.',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

export const WithAction: Story = {
  args: {
    title: 'У вас ще немає workspace',
    description:
      'Створіть перший, щоб додавати проєкти та запрошувати команду.',
    action: <Button variant="contained">Створити workspace</Button>,
  },
};
