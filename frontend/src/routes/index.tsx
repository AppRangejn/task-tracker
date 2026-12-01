import { Box, CircularProgress } from '@mui/material';
import { Navigate, useRoutes } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { useAppSelector } from '../hooks/hooks';
import { LoginPage } from '../pages/LoginPage';
import { ProjectBoardPage } from '../pages/ProjectBoardPage';
import { RegisterPage } from '../pages/RegisterPage';
import { WorkspacesPage } from '../pages/WorkspacesPage';

export function AppRoutes() {
  const { user, isInitialized } = useAppSelector((state) => state.auth);
  const isAuth = Boolean(user);

  const routes = useRoutes([
    {
      path: '/',
      element: <Navigate to={isAuth ? '/workspaces' : '/login'} replace />,
    },
    {
      path: '/login',
      element: !isAuth ? <LoginPage /> : <Navigate to="/workspaces" replace />,
    },
    {
      path: '/register',
      element: !isAuth ? (
        <RegisterPage />
      ) : (
        <Navigate to="/workspaces" replace />
      ),
    },
    {
      element: isAuth ? <MainLayout /> : <Navigate to="/login" replace />,
      children: [
        { path: '/workspaces', element: <WorkspacesPage /> },
        { path: '/workspaces/:workspaceId', element: <WorkspacesPage /> },
        {
          path: '/workspaces/:workspaceId/projects/:projectId',
          element: <ProjectBoardPage />,
        },
      ],
    },
    {
      path: '*',
      element: <Navigate to={isAuth ? '/workspaces' : '/login'} replace />,
    },
  ]);

  if (!isInitialized) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  return routes;
}
