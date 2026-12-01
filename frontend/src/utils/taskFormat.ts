import { COMPLETED_TASK_STATUS } from '../constants';
import type { Task } from '../types/task.types';

const dateTime = new Intl.DateTimeFormat('uk-UA', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export function toDateTimeInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const isOverdue = ({
  status,
  deadline,
}: Pick<Task, 'status' | 'deadline'>) =>
  status !== COMPLETED_TASK_STATUS &&
  deadline !== null &&
  new Date(deadline) < new Date();
