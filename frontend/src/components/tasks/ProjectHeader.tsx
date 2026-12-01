import { Box, Chip, Typography } from '@mui/material';
import { REALTIME_STATUS_VIEW } from '../../constants';
import type { RealtimeStatus } from '../../types/realtime.types';
import type { Project } from '../../types/workspace.types';

interface Props {
  project: Project;
  realtime: RealtimeStatus;
}

export function ProjectHeader({ project, realtime }: Props) {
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
        <Chip
          size="small"
          variant="outlined"
          role="status"
          {...REALTIME_STATUS_VIEW[realtime]}
        />
      </Box>
      {project.description && (
        <Typography color="text.secondary">{project.description}</Typography>
      )}
    </Box>
  );
}
