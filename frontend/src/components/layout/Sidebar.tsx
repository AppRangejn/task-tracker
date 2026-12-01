import AddIcon from '@mui/icons-material/Add';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import {
  Alert,
  Box,
  Button,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGetProjectsQuery } from '../../api/workspacesApi';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import { projectPath, workspacePath } from '../../constants';

interface Props {
  onCreateWorkspace: () => void;
  onOpenMembers: () => void;
  onNavigate: () => void;
}

export function Sidebar({
  onCreateWorkspace,
  onOpenMembers,
  onNavigate,
}: Props) {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { workspaces = [], workspace } = useActiveWorkspace();
  const {
    currentData: projects,
    isFetching,
    error,
  } = useGetProjectsQuery(workspace?.id ?? '', { skip: !workspace });

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <TextField
        select
        fullWidth
        size="small"
        label="Workspace"
        value={workspace?.id ?? ''}
        disabled={workspaces.length === 0}
        onChange={(event) => {
          void navigate(workspacePath(event.target.value));
          onNavigate();
        }}
      >
        {workspaces.map((item) => (
          <MenuItem key={item.id} value={item.id}>
            {item.name}
          </MenuItem>
        ))}
      </TextField>

      <Button
        variant="outlined"
        size="small"
        startIcon={<AddIcon />}
        onClick={onCreateWorkspace}
      >
        Новий workspace
      </Button>

      <Button
        size="small"
        startIcon={<GroupOutlinedIcon />}
        disabled={!workspace}
        onClick={onOpenMembers}
        sx={{ justifyContent: 'flex-start' }}
      >
        Учасники та ролі
      </Button>

      <Divider />

      <Typography variant="overline" color="text.secondary" sx={{ px: 1 }}>
        Проєкти
      </Typography>

      {workspace && !projects && isFetching && <Skeleton height={40} />}
      {Boolean(error) && (
        <Alert severity="error">{getApiErrorMessage(error)}</Alert>
      )}
      {projects?.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ px: 1 }}>
          Проєктів ще немає
        </Typography>
      )}

      <List dense disablePadding>
        {projects?.map((project) => (
          <ListItemButton
            key={project.id}
            component={Link}
            to={projectPath(project.workspaceId, project.id)}
            selected={project.id === projectId}
            onClick={onNavigate}
            sx={{ borderRadius: 1, mb: 0.5 }}
          >
            <ListItemIcon sx={{ minWidth: 32 }}>
              <FolderOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={project.name}
              slotProps={{ primary: { noWrap: true } }}
            />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );
}
