import EditIcon from '@mui/icons-material/EditOutlined';
import { Box, Chip, IconButton, Tooltip, Typography } from '@mui/material';
import { REALTIME_STATUS_VIEW } from '../../constants';
import type { RealtimeStatus } from '../../types/realtime.types';
import type { Project } from '../../types/workspace.types';

interface Props {
  project: Project;
  realtime: RealtimeStatus;
  onEdit?: () => void;
}

export function ProjectHeader({ project, realtime, onEdit }: Props) {
  return (
    <Box sx={{ overflowWrap: 'anywhere', mb: 2 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexWrap: 'wrap',
        }}
      >
        <Typography variant="h4" component="h1">
          {project.name}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            size="small"
            variant="outlined"
            role="status"
            {...REALTIME_STATUS_VIEW[realtime]}
          />
          {onEdit && (
            <Tooltip title="Редагувати проєкт">
              <IconButton aria-label="Редагувати проєкт" onClick={onEdit}>
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>
      {project.description && (
        <Typography color="text.secondary">{project.description}</Typography>
      )}
    </Box>
  );
}
