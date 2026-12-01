import { TASK_DRAWER_WIDTH } from '../../constants';
import type { Workspace, WorkspaceMember } from '../../types/workspace.types';
import { SideDrawer } from '../common/SideDrawer';
import { TaskPanel } from './TaskPanel';

interface Props {
  taskId: string | null;
  projectId: string;
  workspace: Workspace;
  members: WorkspaceMember[];
  onClose: () => void;
}

export function TaskDetailsDrawer({ taskId, onClose, ...props }: Props) {
  return (
    <SideDrawer
      open={taskId !== null}
      width={TASK_DRAWER_WIDTH}
      onClose={onClose}
    >
      {taskId && (
        <TaskPanel key={taskId} taskId={taskId} onClose={onClose} {...props} />
      )}
    </SideDrawer>
  );
}
