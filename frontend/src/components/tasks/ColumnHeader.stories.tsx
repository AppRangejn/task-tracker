import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { ColumnHeader } from './ColumnHeader';

const meta = {
  title: 'Tasks/ColumnHeader',
  component: ColumnHeader,
  args: { status: 'IN_PROGRESS', total: 8, onCreate: fn() },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ColumnHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithTotal: Story = {};
export const Loading: Story = { args: { total: undefined } };
export const Empty: Story = { args: { status: 'DONE', total: 0 } };
