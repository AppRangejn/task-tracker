import * as Yup from 'yup';
import { FIELD_LIMITS, TASK_PRIORITIES, TASK_STATUSES } from '../constants';
import type { TaskPriority, TaskStatus } from '../types/task.types';
import { maxLength, nameRule } from './rules';

export const taskSchema = Yup.object({
  title: nameRule(FIELD_LIMITS.taskTitleMax, 'Назва обовʼязкова'),
  description: Yup.string()
    .trim()
    .max(
      FIELD_LIMITS.taskDescriptionMax,
      maxLength(FIELD_LIMITS.taskDescriptionMax),
    )
    .default(''),
  status: Yup.string<TaskStatus>().oneOf(TASK_STATUSES).required(),
  priority: Yup.string<TaskPriority>().oneOf(TASK_PRIORITIES).required(),
  assigneeId: Yup.string().default(''),
  deadline: Yup.string()
    .default('')
    .test(
      'date',
      'Некоректна дата',
      (value) => !value || !Number.isNaN(Date.parse(value)),
    ),
});

export const commentSchema = Yup.object({
  content: Yup.string()
    .trim()
    .max(FIELD_LIMITS.commentMax, maxLength(FIELD_LIMITS.commentMax))
    .required('Коментар не може бути порожнім'),
});

export type TaskFormValues = Yup.InferType<typeof taskSchema>;
export type CommentFormValues = Yup.InferType<typeof commentSchema>;
