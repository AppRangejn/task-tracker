import { Navigate, useRoutes } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants';
import { useAppSelector } from '../hooks/hooks';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProjectBoardPage } from '../pages/ProjectBoardPage';
import { RegisterPage } from '../pages/RegisterPage';
import { WorkspacesPage } from '../pages/WorkspacesPage';

export function AppRoutes() {
  const isAuth = useAppSelector((state) => Boolean(state.auth.user));
  const toHome = <Navigate to={ROUTES.workspaces} replace />;
  const toLogin = <Navigate to={ROUTES.login} replace />;

  return useRoutes([
    { path: ROUTES.root, element: isAuth ? toHome : toLogin },
    { path: ROUTES.login, element: isAuth ? toHome : <LoginPage /> },
    { path: ROUTES.register, element: isAuth ? toHome : <RegisterPage /> },
    {
      element: isAuth ? <MainLayout /> : toLogin,
      children: [
        { path: ROUTES.workspaces, element: <WorkspacesPage /> },
        { path: ROUTES.workspace, element: <WorkspacesPage /> },
        { path: ROUTES.project, element: <ProjectBoardPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]);
}
