import { useState } from 'react';
import { useFormik } from 'formik';
import { useCreateTaskMutation, useUpdateTaskMutation } from '../api/tasksApi';
import type { Task, TaskStatus } from '../types/task.types';
import { toCreateBody, toFormValues, toUpdateBody } from '../utils/taskForm';
import { taskSchema, type TaskFormValues } from '../validation/task.schemas';

interface Options {
  projectId: string;
  workspaceId: string;
  task: Task | null;
  initialStatus?: TaskStatus;
  onSaved: () => void;
}

export function useTaskForm({
  projectId,
  workspaceId,
  task,
  initialStatus,
  onSaved,
}: Options) {
  const [createTask, createState] = useCreateTaskMutation();
  const [updateTask, updateState] = useUpdateTaskMutation();
  const [initial] = useState(() => ({
    task,
    values: toFormValues(task, initialStatus),
  }));

  const save = async (values: TaskFormValues) => {
    if (!initial.task) {
      return createTask({
        projectId,
        workspaceId,
        body: toCreateBody(values),
      });
    }
    const body = toUpdateBody(initial.values, values);
    if (Object.keys(body).length === 0) return {};
    return updateTask({ task: initial.task, body });
  };

  const formik = useFormik<TaskFormValues>({
    initialValues: initial.values,
    validationSchema: taskSchema,
    onSubmit: async (values) => {
      const result = await save(values);
      if (!('error' in result && result.error)) onSaved();
    },
  });

  return { formik, error: createState.error ?? updateState.error };
}
