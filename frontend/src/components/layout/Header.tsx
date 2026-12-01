import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import {
  AppBar,
  Box,
  Button,
  IconButton,
  Toolbar,
  Typography,
} from '@mui/material';
import { Link } from 'react-router-dom';
import { useLogoutUserMutation } from '../../api/authApi';
import { useAppSelector } from '../../hooks/hooks';
import { ROUTES } from '../../constants';

export function Header({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const userName = useAppSelector((state) => state.auth.user?.name);
  const [logoutUser, { isLoading }] = useLogoutUserMutation();

  return (
    <AppBar
      position="fixed"
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}
    >
      <Toolbar sx={{ gap: 1 }}>
        <IconButton
          color="inherit"
          edge="start"
          aria-label="Відкрити меню"
          onClick={onToggleSidebar}
          sx={{ display: { md: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="h6"
            component={Link}
            to={ROUTES.workspaces}
            noWrap
            sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 600 }}
          >
            Task Tracker
          </Typography>
        </Box>

        <Typography
          variant="body2"
          noWrap
          sx={{ maxWidth: { xs: 90, sm: 240 } }}
        >
          {userName}
        </Typography>

        <Button
          color="inherit"
          startIcon={<LogoutIcon />}
          loading={isLoading}
          onClick={() => void logoutUser()}
        >
          Вийти
        </Button>
      </Toolbar>
    </AppBar>
  );
}
