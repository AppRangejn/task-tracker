import type { Meta, StoryObj } from '@storybook/react-vite';
import { PriorityChip } from './PriorityChip';

const meta = {
  title: 'Tasks/PriorityChip',
  component: PriorityChip,
  args: { priority: 'MEDIUM' },
  argTypes: {
    priority: { control: 'inline-radio', options: ['LOW', 'MEDIUM', 'HIGH'] },
  },
} satisfies Meta<typeof PriorityChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Low: Story = { args: { priority: 'LOW' } };
export const Medium: Story = {};
export const High: Story = { args: { priority: 'HIGH' } };
