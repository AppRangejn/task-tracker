import * as Yup from 'yup';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from '../types/task.types';
import { nameRule } from './rules';

export const taskSchema = Yup.object({
  title: nameRule(150, 'Назва обовʼязкова'),
  description: Yup.string()
    .trim()
    .max(2000, 'Максимум 2000 символів')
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
    .max(1000, 'Максимум 1000 символів')
    .required('Коментар не може бути порожнім'),
});

export type TaskFormValues = Yup.InferType<typeof taskSchema>;
export type CommentFormValues = Yup.InferType<typeof commentSchema>;
