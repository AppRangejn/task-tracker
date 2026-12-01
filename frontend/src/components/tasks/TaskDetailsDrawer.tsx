import { useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import {
  Alert,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  Skeleton,
  Typography,
} from '@mui/material';
import { useDeleteTaskMutation, useGetTaskQuery } from '../../api/tasksApi';
import type { TaskDetails } from '../../types/task.types';
import type { Workspace, WorkspaceMember } from '../../types/workspace.types';
import { formatDateTime, STATUS_LABELS } from '../../utils/taskFormat';
import { canManage } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { QueryError } from '../common/QueryError';
import { CommentsSection } from './CommentsSection';
import { PriorityChip } from './PriorityChip';
import { StatusHistory } from './StatusHistory';
import { TaskFormDialog } from './TaskFormDialog';

interface Props {
  taskId: string | null;
  projectId: string;
  workspace: Workspace;
  members: WorkspaceMember[];
  onClose: () => void;
}

export function TaskDetailsDrawer({ taskId, onClose, ...props }: Props) {
  return (
    <Drawer
      anchor="right"
      open={taskId !== null}
      onClose={onClose}
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 2 }}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 480 } } } }}
    >
      {taskId && (
        <TaskPanel key={taskId} taskId={taskId} onClose={onClose} {...props} />
      )}
    </Drawer>
  );
}

function TaskPanel({
  taskId,
  projectId,
  workspace,
  members,
  onClose,
}: Props & { taskId: string }) {
  const { currentData: task, error, refetch } = useGetTaskQuery(taskId);
  const missing =
    error &&
    'status' in error &&
    (error.status === 404 || error.status === 403);

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Typography variant="overline" color="text.secondary">
          Деталі задачі
        </Typography>
        <IconButton onClick={onClose} aria-label="Закрити">
          <CloseIcon />
        </IconButton>
      </Box>

      {missing || (task && task.projectId !== projectId) ? (
        <Alert severity="warning">Задачу видалено або вона недоступна.</Alert>
      ) : (
        <>
          {Boolean(error) && (
            <QueryError
              error={error}
              fallback="Не вдалося завантажити задачу"
              onRetry={() => void refetch()}
            />
          )}
          {!task && !error && <Skeleton variant="rounded" height={200} />}
          {task && (
            <TaskContent
              task={task}
              workspace={workspace}
              members={members}
              onClose={onClose}
            />
          )}
        </>
      )}
    </Box>
  );
}

function TaskContent({
  task,
  workspace,
  members,
  onClose,
}: {
  task: TaskDetails;
  workspace: Workspace;
  members: WorkspaceMember[];
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteTask, deleteState] = useDeleteTaskMutation();

  const confirmDelete = async () => {
    const result = await deleteTask({ task, workspaceId: workspace.id });
    if (!result.error) onClose();
  };

  const details = [
    ['Статус', STATUS_LABELS[task.status]],
    ['Виконавець', task.assignee?.name ?? 'Без виконавця'],
    ['Дедлайн', task.deadline ? formatDateTime(task.deadline) : '—'],
    ['Створено', formatDateTime(task.createdAt)],
  ];

  return (
    <>
      <Box sx={{ overflowWrap: 'anywhere' }}>
        <Typography variant="h5" component="h2" gutterBottom>
          {task.title}
        </Typography>
        <PriorityChip priority={task.priority} />
        <Typography sx={{ mt: 1.5, whiteSpace: 'pre-wrap' }}>
          {task.description || 'Без опису'}
        </Typography>
      </Box>

      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: 1,
          columnGap: 2,
        }}
      >
        {details.map(([term, value]) => (
          <Box key={term} sx={{ display: 'contents' }}>
            <Typography component="dt" variant="body2" color="text.secondary">
              {term}
            </Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0 }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant="outlined"
          startIcon={<EditIcon />}
          onClick={() => setEditing(true)}
        >
          Редагувати
        </Button>
        {canManage(workspace.myRole) && (
          <Button
            color="error"
            startIcon={<DeleteOutlineIcon />}
            onClick={() => setConfirming(true)}
          >
            Видалити
          </Button>
        )}
      </Box>

      <Divider />
      <CommentsSection task={task} />
      <Divider />
      <StatusHistory history={task.history} />

      <TaskFormDialog
        open={editing}
        task={task}
        projectId={task.projectId}
        workspaceId={workspace.id}
        members={members}
        onClose={() => setEditing(false)}
      />
      <ConfirmDialog
        open={confirming}
        title="Видалити задачу?"
        message={`«${task.title}» буде видалено разом із коментарями та історією.`}
        confirmLabel="Видалити"
        isLoading={deleteState.isLoading}
        error={deleteState.error}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          setConfirming(false);
          deleteState.reset();
        }}
      />
    </>
  );
}
