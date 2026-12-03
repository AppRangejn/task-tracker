import { API_ENDPOINTS, WORKSPACE_ROLES } from '../constants';
import type {
  AcceptedInvitation,
  AssignableRole,
  CreatedWorkspace,
  Invitation,
  MyInvitation,
  Project,
  Workspace,
  WorkspaceDetails,
  WorkspaceMember,
} from '../types/workspace.types';
import { baseApi } from './baseApi';

const WORKSPACE_LIST = { type: 'Workspaces', id: 'LIST' } as const;
const membersTag = (id: string) => ({ type: 'WorkspaceMembers', id }) as const;
const projectsTag = (id: string) => ({ type: 'Projects', id }) as const;
const invitationsTag = (id: string) => ({ type: 'Invitations', id }) as const;
const MY_INVITATIONS = { type: 'MyInvitations', id: 'LIST' } as const;

export const workspacesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWorkspaces: builder.query<Workspace[], void>({
      query: () => ({ url: API_ENDPOINTS.workspaces }),
      providesTags: [WORKSPACE_LIST],
    }),

    createWorkspace: builder.mutation<CreatedWorkspace, { name: string }>({
      query: (data) => ({
        url: API_ENDPOINTS.workspaces,
        method: 'POST',
        data,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const { members, ...workspace } = data;
          dispatch(
            workspacesApi.util.updateQueryData(
              'getWorkspaces',
              undefined,
              (list) => {
                list.unshift({
                  ...workspace,
                  myRole: WORKSPACE_ROLES.owner,
                  _count: { members: members.length, projects: 0 },
                });
              },
            ),
          );
        } catch {}
      },
      invalidatesTags: (_result, error) => (error ? [] : [WORKSPACE_LIST]),
    }),

    updateWorkspace: builder.mutation<
      Pick<Workspace, 'id' | 'name'>,
      { workspaceId: string; name: string }
    >({
      query: ({ workspaceId, name }) => ({
        url: API_ENDPOINTS.workspace(workspaceId),
        method: 'PATCH',
        data: { name },
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        WORKSPACE_LIST,
        membersTag(workspaceId),
      ],
    }),

    deleteWorkspace: builder.mutation<{ message: string }, string>({
      query: (workspaceId) => ({
        url: API_ENDPOINTS.workspace(workspaceId),
        method: 'DELETE',
      }),
      async onQueryStarted(workspaceId, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(removeFromWorkspaceList(workspaceId));
        } catch {}
      },
      invalidatesTags: (_result, error) => (error ? [] : [WORKSPACE_LIST]),
    }),

    getWorkspaceMembers: builder.query<WorkspaceMember[], string>({
      query: (workspaceId) => ({ url: API_ENDPOINTS.workspace(workspaceId) }),
      transformResponse: (workspace: WorkspaceDetails) => workspace.members,
      providesTags: (_result, _error, workspaceId) => [membersTag(workspaceId)],
    }),

    inviteMember: builder.mutation<
      Invitation,
      { workspaceId: string; email: string; role: AssignableRole }
    >({
      query: ({ workspaceId, ...data }) => ({
        url: API_ENDPOINTS.workspaceInvitations(workspaceId),
        method: 'POST',
        data,
      }),
      invalidatesTags: (_result, error, { workspaceId }) =>
        error ? [] : [invitationsTag(workspaceId)],
    }),

    getWorkspaceInvitations: builder.query<Invitation[], string>({
      query: (workspaceId) => ({
        url: API_ENDPOINTS.workspaceInvitations(workspaceId),
      }),
      providesTags: (_result, _error, workspaceId) => [
        invitationsTag(workspaceId),
      ],
    }),

    revokeInvitation: builder.mutation<
      { message: string },
      { workspaceId: string; invitationId: string }
    >({
      query: ({ workspaceId, invitationId }) => ({
        url: API_ENDPOINTS.workspaceInvitation(workspaceId, invitationId),
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        invitationsTag(workspaceId),
      ],
    }),

    getMyInvitations: builder.query<MyInvitation[], void>({
      query: () => ({ url: API_ENDPOINTS.myInvitations }),
      providesTags: [MY_INVITATIONS],
    }),

    acceptInvitation: builder.mutation<AcceptedInvitation, string>({
      query: (invitationId) => ({
        url: API_ENDPOINTS.acceptInvitation(invitationId),
        method: 'POST',
      }),
      invalidatesTags: (_result, error) =>
        error ? [MY_INVITATIONS] : [MY_INVITATIONS, WORKSPACE_LIST],
    }),

    acceptInvitationByToken: builder.mutation<AcceptedInvitation, string>({
      query: (token) => ({
        url: API_ENDPOINTS.acceptInvitationByToken,
        method: 'POST',
        data: { token },
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : [MY_INVITATIONS, WORKSPACE_LIST],
    }),

    declineInvitation: builder.mutation<{ message: string }, string>({
      query: (invitationId) => ({
        url: API_ENDPOINTS.invitation(invitationId),
        method: 'DELETE',
      }),
      invalidatesTags: [MY_INVITATIONS],
    }),

    updateMemberRole: builder.mutation<
      WorkspaceMember,
      { workspaceId: string; userId: string; role: AssignableRole }
    >({
      query: ({ workspaceId, userId, role }) => ({
        url: API_ENDPOINTS.member(workspaceId, userId),
        method: 'PATCH',
        data: { role },
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        membersTag(workspaceId),
        WORKSPACE_LIST,
      ],
    }),

    removeWorkspaceMember: builder.mutation<
      { message: string },
      { workspaceId: string; userId: string; isSelf: boolean }
    >({
      query: ({ workspaceId, userId }) => ({
        url: API_ENDPOINTS.member(workspaceId, userId),
        method: 'DELETE',
      }),
      async onQueryStarted(
        { workspaceId, isSelf },
        { dispatch, queryFulfilled },
      ) {
        try {
          await queryFulfilled;
          if (isSelf) dispatch(removeFromWorkspaceList(workspaceId));
        } catch {}
      },

      invalidatesTags: (_result, error, { workspaceId, isSelf }) =>
        isSelf && !error
          ? [WORKSPACE_LIST]
          : [
              membersTag(workspaceId),
              WORKSPACE_LIST,
              ...(error ? [] : (['TaskColumn', 'Task'] as const)),
            ],
    }),

    getProjects: builder.query<Project[], string>({
      query: (workspaceId) => ({
        url: API_ENDPOINTS.workspaceProjects(workspaceId),
      }),
      providesTags: (_result, _error, workspaceId) => [
        projectsTag(workspaceId),
      ],
    }),

    createProject: builder.mutation<
      Project,
      { workspaceId: string; name: string; description?: string }
    >({
      query: ({ workspaceId, ...data }) => ({
        url: API_ENDPOINTS.workspaceProjects(workspaceId),
        method: 'POST',
        data,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        projectsTag(workspaceId),
        WORKSPACE_LIST,
      ],
    }),

    updateProject: builder.mutation<
      Project,
      {
        workspaceId: string;
        projectId: string;
        body: { name?: string; description?: string | null };
      }
    >({
      query: ({ projectId, body }) => ({
        url: API_ENDPOINTS.project(projectId),
        method: 'PATCH',
        data: body,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        projectsTag(workspaceId),
      ],
    }),

    deleteProject: builder.mutation<
      { message: string },
      { workspaceId: string; projectId: string }
    >({
      query: ({ projectId }) => ({
        url: API_ENDPOINTS.project(projectId),
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        projectsTag(workspaceId),
        WORKSPACE_LIST,
      ],
    }),
  }),
});

function removeFromWorkspaceList(workspaceId: string) {
  return workspacesApi.util.updateQueryData(
    'getWorkspaces',
    undefined,
    (list) => list.filter((workspace) => workspace.id !== workspaceId),
  );
}

export const {
  useGetWorkspacesQuery,
  useCreateWorkspaceMutation,
  useUpdateWorkspaceMutation,
  useDeleteWorkspaceMutation,
  useGetWorkspaceMembersQuery,
  useInviteMemberMutation,
  useGetWorkspaceInvitationsQuery,
  useRevokeInvitationMutation,
  useGetMyInvitationsQuery,
  useAcceptInvitationMutation,
  useAcceptInvitationByTokenMutation,
  useDeclineInvitationMutation,
  useUpdateMemberRoleMutation,
  useRemoveWorkspaceMemberMutation,
  useGetProjectsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
} = workspacesApi;
