import type {
  CreateTaskBody,
  Task,
  TaskStatus,
  UpdateTaskBody,
} from '../types/task.types';
import type { TaskFormValues } from '../validation/task.schemas';
import { toDateTimeInput } from './taskFormat';
import { DEFAULT_TASK_PRIORITY, DEFAULT_TASK_STATUS } from '../constants';

export const toFormValues = (
  task: Task | null,
  status: TaskStatus = DEFAULT_TASK_STATUS,
): TaskFormValues => ({
  title: task?.title ?? '',
  description: task?.description ?? '',
  status: task?.status ?? status,
  priority: task?.priority ?? DEFAULT_TASK_PRIORITY,
  assigneeId: task?.assigneeId ?? '',
  deadline: toDateTimeInput(task?.deadline ?? null),
});

const toIso = (value: string) => new Date(value).toISOString();

export const toCreateBody = (values: TaskFormValues): CreateTaskBody => ({
  title: values.title.trim(),
  description: values.description.trim() || undefined,
  status: values.status,
  priority: values.priority,
  assigneeId: values.assigneeId || undefined,
  deadline: values.deadline ? toIso(values.deadline) : undefined,
});

export function toUpdateBody(
  initial: TaskFormValues,
  values: TaskFormValues,
): UpdateTaskBody {
  const body: UpdateTaskBody = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (title !== initial.title) body.title = title;
  if (description !== initial.description) {
    body.description = description || null;
  }
  if (values.status !== initial.status) body.status = values.status;
  if (values.priority !== initial.priority) body.priority = values.priority;
  if (values.assigneeId !== initial.assigneeId) {
    body.assigneeId = values.assigneeId || null;
  }
  if (values.deadline !== initial.deadline) {
    body.deadline = values.deadline ? toIso(values.deadline) : null;
  }
  return body;
}
