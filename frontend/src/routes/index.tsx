import {
  Navigate,
  useLocation,
  useRoutes,
  type Location,
} from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants';
import { useAppSelector } from '../hooks/hooks';
import { InvitationPage } from '../pages/InvitationPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProjectBoardPage } from '../pages/ProjectBoardPage';
import { RegisterPage } from '../pages/RegisterPage';
import { WorkspacesPage } from '../pages/WorkspacesPage';

interface LoginState {
  from?: Location;
}

export function AppRoutes() {
  const isAuth = useAppSelector((state) => Boolean(state.auth.user));
  const location = useLocation();
  const toHome = <Navigate to={ROUTES.workspaces} replace />;
  const toLogin = (
    <Navigate
      to={ROUTES.login}
      replace
      state={{ from: location } satisfies LoginState}
    />
  );
  const from = (location.state as LoginState | null)?.from;
  const afterLogin = from ? <Navigate to={from} replace /> : toHome;

  return useRoutes([
    { path: ROUTES.root, element: isAuth ? toHome : toLogin },
    { path: ROUTES.login, element: isAuth ? afterLogin : <LoginPage /> },
    { path: ROUTES.register, element: isAuth ? afterLogin : <RegisterPage /> },
    {
      element: isAuth ? <MainLayout /> : toLogin,
      children: [
        { path: ROUTES.workspaces, element: <WorkspacesPage /> },
        { path: ROUTES.workspace, element: <WorkspacesPage /> },
        { path: ROUTES.project, element: <ProjectBoardPage /> },
        { path: ROUTES.invitation, element: <InvitationPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]);
}
