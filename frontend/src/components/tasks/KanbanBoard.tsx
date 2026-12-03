import {
  closestCenter,
  DndContext,
  DragOverlay,
  pointerWithin,
  type Collision,
  type CollisionDetection,
  type DroppableContainer,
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

const isCard = (collision: Collision) =>
  (collision.data?.droppableContainer as DroppableContainer | undefined)?.data
    .current?.type === 'task';


const collisionDetection: CollisionDetection = (args) => {
  const underPointer = pointerWithin(args);
  const cards = underPointer.filter(isCard);
  if (cards.length > 0) return cards;
  if (underPointer.length > 0) return underPointer;
  // Keyboard dragging has no pointer.
  return closestCenter(args);
};

export function KanbanBoard({
  projectId,
  statuses,
  filters,
  onOpen,
  onCreate,
}: Props) {
  const drag = useTaskDragAndDrop(projectId, filters);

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
