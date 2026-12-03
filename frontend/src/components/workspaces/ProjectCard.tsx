import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import {
  Box,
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
  onEdit?: () => void;
  onDelete?: () => void;
}

export function ProjectCard({ project, onEdit, onDelete }: Props) {
  return (
    <Card variant="outlined" sx={{ position: 'relative' }}>
      <CardActionArea
        component={Link}
        to={projectPath(project.workspaceId, project.id)}
        sx={{ height: '100%', minHeight: PROJECT_CARD_HEIGHT }}
      >
        <CardContent sx={{ overflowWrap: 'anywhere' }}>
          <Typography
            variant="h6"
            component="h2"
            title={project.name}
            sx={{
              pr: (onEdit ? 5 : 0) + (onDelete ? 5 : 0),
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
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

      <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex' }}>
        {onEdit && (
          <Tooltip title="Редагувати проєкт">
            <IconButton
              aria-label={`Редагувати проєкт ${project.name}`}
              onClick={onEdit}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {onDelete && (
          <Tooltip title="Видалити проєкт">
            <IconButton
              aria-label={`Видалити проєкт ${project.name}`}
              onClick={onDelete}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Card>
  );
}
