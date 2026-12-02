import CloseIcon from '@mui/icons-material/Close';
import {
  Alert,
  Box,
  Divider,
  IconButton,
  Skeleton,
  Typography,
} from '@mui/material';
import { useGetTaskQuery } from '../../api/tasksApi';
import type { Workspace, WorkspaceMember } from '../../types/workspace.types';
import { QueryError } from '../common/QueryError';
import { CommentsSection } from './CommentsSection';
import { StatusHistory } from './StatusHistory';
import { TaskActions } from './TaskActions';
import { TaskSummary } from './TaskSummary';

interface Props {
  taskId: string;
  projectId: string;
  workspace: Workspace;
  members: WorkspaceMember[];
  onClose: () => void;
}

const isGone = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'status' in error &&
  (error.status === 404 || error.status === 403);

export function TaskPanel({
  taskId,
  projectId,
  workspace,
  members,
  onClose,
}: Props) {
  const { currentData: task, error, refetch } = useGetTaskQuery(taskId);
  const unavailable =
    isGone(error) || (task !== undefined && task.projectId !== projectId);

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

      {unavailable ? (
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
            <>
              <TaskSummary task={task} />
              <TaskActions
                task={task}
                workspace={workspace}
                members={members}
                onDeleted={onClose}
              />
              <Divider />
              <CommentsSection task={task} />
              <Divider />
              <StatusHistory history={task.statusHistory} />
            </>
          )}
        </>
      )}
    </Box>
  );
}
