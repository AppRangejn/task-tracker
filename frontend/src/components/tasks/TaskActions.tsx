import { useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import { Box, Button } from '@mui/material';
import { useDeleteTaskMutation } from '../../api/tasksApi';
import { useConfirmation } from '../../hooks/useConfirmation';
import type { Task } from '../../types/task.types';
import type { Workspace, WorkspaceMember } from '../../types/workspace.types';
import { canManage } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { TaskFormDialog } from './TaskFormDialog';

interface Props {
  task: Task;
  workspace: Workspace;
  members: WorkspaceMember[];
  onDeleted: () => void;
}

export function TaskActions({ task, workspace, members, onDeleted }: Props) {
  const [editing, setEditing] = useState(false);
  const [deleteTask, deleteState] = useDeleteTaskMutation();
  const deletion = useConfirmation<Task>({
    action: (target) => deleteTask({ task: target, workspaceId: workspace.id }),
    reset: deleteState.reset,
    onSuccess: onDeleted,
  });

  return (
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
          onClick={() => deletion.request(task)}
        >
          Видалити
        </Button>
      )}

      <TaskFormDialog
        open={editing}
        task={task}
        projectId={task.projectId}
        workspaceId={workspace.id}
        members={members}
        onClose={() => setEditing(false)}
      />
      <ConfirmDialog
        open={deletion.isOpen}
        title="Видалити задачу?"
        message={`«${task.title}» буде видалено разом із коментарями та історією.`}
        confirmLabel="Видалити"
        isLoading={deleteState.isLoading}
        error={deleteState.error}
        onConfirm={deletion.confirm}
        onClose={deletion.cancel}
      />
    </Box>
  );
}
