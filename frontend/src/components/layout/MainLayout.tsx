import { useState } from 'react';
import { Box, Drawer, Toolbar, Typography } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import { SIDEBAR_WIDTH } from '../../constants';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { useModalFocus } from '../../hooks/useModalFocus';
import { useActiveWorkspace } from '../../hooks/useActiveWorkspace';
import { useAppSelector } from '../../hooks/hooks';
import { useWorkspaceAccessWatcher } from '../../hooks/useWorkspaceAccessWatcher';
import { RealtimeProvider } from '../../realtime/RealtimeProvider';
import { NoticeSnackbar } from '../common/NoticeSnackbar';
import { WorkspaceFormDialog } from '../workspaces/WorkspaceFormDialog';
import { WorkspaceMembersDrawer } from '../workspaces/WorkspaceMembersDrawer';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function MainLayout() {

  const userId = useAppSelector((state) => state.auth.user?.id);
  return (
    <RealtimeProvider key={userId}>
      <LayoutShell />
    </RealtimeProvider>
  );
}

function LayoutShell() {
  const { workspace } = useActiveWorkspace();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [membersFor, setMembersFor] = useState<string | null>(null);

  const mobileFocus = useModalFocus(mobileOpen);
  const access = useWorkspaceAccessWatcher();
  const closeMobile = () => setMobileOpen(false);

  const sidebar = (
    <>
      <Toolbar />
      <Sidebar
        onNavigate={closeMobile}
        onCreateWorkspace={() => {
          closeMobile();
          setCreateOpen(true);
        }}
        onOpenMembers={() => {
          closeMobile();
          setMembersFor(workspace?.id ?? null);
        }}
      />
    </>
  );

  const paperSx = { width: SIDEBAR_WIDTH, boxSizing: 'border-box' } as const;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Header onToggleSidebar={() => setMobileOpen((open) => !open)} />

      <Box component="nav" sx={{ width: { md: SIDEBAR_WIDTH }, flexShrink: 0 }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={closeMobile}
          disableRestoreFocus={mobileFocus.disableRestoreFocus}
          sx={{ display: { xs: 'block', md: 'none' } }}
          slotProps={{
            paper: { sx: paperSx },
            transition: { onExited: mobileFocus.onExited },
          }}
        >
          {sidebar}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: 'none', md: 'block' } }}
          slotProps={{ paper: { sx: paperSx } }}
        >
          {sidebar}
        </Drawer>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Toolbar />
        <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, sm: 3 } }}>
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </Box>
        <Box
          component="footer"
          sx={{
            py: 1.5,
            borderTop: 1,
            borderColor: 'divider',
            textAlign: 'center',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Task Tracker © {new Date().getFullYear()}
          </Typography>
        </Box>
      </Box>

      <WorkspaceFormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <NoticeSnackbar
        message={access.notice}
        severity="warning"
        onClose={access.clearNotice}
      />

      {workspace && (
        <WorkspaceMembersDrawer
          open={membersFor === workspace.id}
          workspace={workspace}
          onClose={() => setMembersFor(null)}
        />
      )}
    </Box>
  );
}
