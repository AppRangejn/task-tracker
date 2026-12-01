import {
  DndContext,
  DragOverlay,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
} from '@dnd-kit/core';
import { Box, Card } from '@mui/material';
import { SINGLE_COLUMN_MAX_WIDTH } from '../../constants';
import { useTaskDragAndDrop } from '../../hooks/useTaskDragAndDrop';
import type { TaskFilters, TaskStatus } from '../../types/task.types';
import { NoticeSnackbar } from '../common/NoticeSnackbar';
import { KanbanColumn } from './KanbanColumn';
import { TaskCardView } from './TaskCardView';

interface Props {
  projectId: string;
  statuses: readonly TaskStatus[];
  filters: TaskFilters;
  onOpen: (taskId: string) => void;
  onCreate: (status: TaskStatus) => void;
}

const collisionDetection: CollisionDetection = (args) => {
  const underPointer = pointerWithin(args);
  return underPointer.length > 0 ? underPointer : rectIntersection(args);
};

export function KanbanBoard({
  projectId,
  statuses,
  filters,
  onOpen,
  onCreate,
}: Props) {
  const drag = useTaskDragAndDrop();

  return (
    <DndContext
      sensors={drag.sensors}
      collisionDetection={collisionDetection}
      {...drag.handlers}
    >
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'start',
          maxWidth: statuses.length === 1 ? SINGLE_COLUMN_MAX_WIDTH : 'none',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: `repeat(${statuses.length}, minmax(0, 1fr))`,
          },
        }}
      >
        {statuses.map((status) => (
          <KanbanColumn
            key={status}
            projectId={projectId}
            status={status}
            filters={filters}
            movingIds={drag.movingIds}
            onOpen={onOpen}
            onCreate={onCreate}
          />
        ))}
      </Box>

      <DragOverlay>
        {drag.activeTask && (
          <Card elevation={6} sx={{ cursor: 'grabbing' }}>
            <TaskCardView task={drag.activeTask} />
          </Card>
        )}
      </DragOverlay>

      <NoticeSnackbar message={drag.moveError} onClose={drag.clearMoveError} />
    </DndContext>
  );
}
