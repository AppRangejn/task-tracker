import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import {
  Card,
  CardActionArea,
  CardContent,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import { Link } from 'react-router-dom';
import { PROJECT_CARD_HEIGHT, projectPath } from '../../constants';
import type { Project } from '../../types/workspace.types';

interface Props {
  project: Project;
  onDelete?: () => void;
}

export function ProjectCard({ project, onDelete }: Props) {
  return (
    <Card variant="outlined" sx={{ position: 'relative' }}>
      <CardActionArea
        component={Link}
        to={projectPath(project.workspaceId, project.id)}
        sx={{ height: '100%', minHeight: PROJECT_CARD_HEIGHT }}
      >
        <CardContent sx={{ overflowWrap: 'anywhere' }}>
          <Typography variant="h6" component="h2" sx={{ pr: 5 }}>
            {project.name}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              mb: 1,
            }}
          >
            {project.description || 'Без опису'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Задач: {project._count.tasks}
          </Typography>
        </CardContent>
      </CardActionArea>

      {onDelete && (
        <Tooltip title="Видалити проєкт">
          <IconButton
            aria-label={`Видалити проєкт ${project.name}`}
            onClick={onDelete}
            sx={{ position: 'absolute', top: 8, right: 8 }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Card>
  );
}
