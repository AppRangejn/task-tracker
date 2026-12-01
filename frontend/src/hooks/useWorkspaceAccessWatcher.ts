import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { workspacesApi } from '../api/workspacesApi';
import { ACCESS_REVOKED_MESSAGES, ROUTES, SOCKET_EVENTS } from '../constants';
import type { AccessRevokedPayload } from '../types/realtime.types';
import { useAppDispatch } from './hooks';
import { useRealtimeSocket } from './useRealtimeSocket';

/**
 * Reacts to losing access to a workspace: drops it from the cache and, if the
 * user is inside it, leaves to the workspace list with a notice.
 */
export function useWorkspaceAccessWatcher() {
  const socket = useRealtimeSocket();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { workspaceId } = useParams();
  const currentWorkspace = useRef(workspaceId);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    currentWorkspace.current = workspaceId;
  }, [workspaceId]);

  useEffect(() => {
    if (!socket) return;

    const onRevoked = ({
      workspaceId: revoked,
      reason,
    }: AccessRevokedPayload) => {
      dispatch(workspacesApi.util.invalidateTags(['Workspaces', 'Projects']));
      dispatch(
        workspacesApi.util.updateQueryData('getWorkspaces', undefined, (list) =>
          list.filter((workspace) => workspace.id !== revoked),
        ),
      );
      if (currentWorkspace.current !== revoked) return;
      setNotice(ACCESS_REVOKED_MESSAGES[reason]);
      void navigate(ROUTES.workspaces, { replace: true });
    };

    socket.on(SOCKET_EVENTS.accessRevoked, onRevoked);
    return () => {
      socket.off(SOCKET_EVENTS.accessRevoked, onRevoked);
    };
  }, [socket, dispatch, navigate]);

  return { notice, clearNotice: () => setNotice(null) };
}
