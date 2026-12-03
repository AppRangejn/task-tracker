import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { workspacesApi } from '../api/workspacesApi';
import {
  ACCESS_REVOKED_MESSAGES,
  PROJECT_DELETED_MESSAGE,
  ROUTES,
  SOCKET_EVENTS,
  workspacePath,
} from '../constants';
import type {
  AccessRevokedPayload,
  ProjectDeletedPayload,
} from '../types/realtime.types';
import { useAppDispatch } from './hooks';
import { useRealtimeSocket } from './useRealtimeSocket';

export function useWorkspaceAccessWatcher() {
  const socket = useRealtimeSocket();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { workspaceId, projectId } = useParams();
  const current = useRef({ workspaceId, projectId });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    current.current = { workspaceId, projectId };
  }, [workspaceId, projectId]);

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
      if (current.current.workspaceId !== revoked) return;
      setNotice(ACCESS_REVOKED_MESSAGES[reason]);
      void navigate(ROUTES.workspaces, { replace: true });
    };

    const onProjectDeleted = ({
      projectId: deleted,
      workspaceId: owner,
    }: ProjectDeletedPayload) => {
      dispatch(
        workspacesApi.util.updateQueryData('getProjects', owner, (list) =>
          list.filter((project) => project.id !== deleted),
        ),
      );
      dispatch(
        workspacesApi.util.invalidateTags([
          { type: 'Projects', id: owner },
          'Workspaces',
        ]),
      );
      if (current.current.projectId !== deleted) return;
      setNotice(PROJECT_DELETED_MESSAGE);
      void navigate(workspacePath(owner), { replace: true });
    };


    const onMembersChanged = ({
      workspaceId: changed,
    }: {
      workspaceId: string;
    }) =>
      dispatch(
        workspacesApi.util.invalidateTags([
          { type: 'Workspaces', id: 'LIST' },
          { type: 'WorkspaceMembers', id: changed },
          { type: 'Invitations', id: changed },
        ]),
      );
    const onInvitationsChanged = () =>
      dispatch(
        workspacesApi.util.invalidateTags([
          { type: 'MyInvitations', id: 'LIST' },
        ]),
      );

    socket.on(SOCKET_EVENTS.accessRevoked, onRevoked);
    socket.on(SOCKET_EVENTS.projectDeleted, onProjectDeleted);
    socket.on(SOCKET_EVENTS.membersChanged, onMembersChanged);
    socket.on(SOCKET_EVENTS.invitationsChanged, onInvitationsChanged);
    return () => {
      socket.off(SOCKET_EVENTS.accessRevoked, onRevoked);
      socket.off(SOCKET_EVENTS.projectDeleted, onProjectDeleted);
      socket.off(SOCKET_EVENTS.membersChanged, onMembersChanged);
      socket.off(SOCKET_EVENTS.invitationsChanged, onInvitationsChanged);
    };
  }, [socket, dispatch, navigate]);

  return { notice, clearNotice: () => setNotice(null) };
}
