import type {
  AssignableRole,
  CreatedWorkspace,
  Project,
  Workspace,
  WorkspaceDetails,
  WorkspaceMember,
} from '../types/workspace.types';
import { baseApi } from './baseApi';

const WORKSPACE_LIST = { type: 'Workspaces', id: 'LIST' } as const;
const membersTag = (id: string) => ({ type: 'WorkspaceMembers', id }) as const;
const projectsTag = (id: string) => ({ type: 'Projects', id }) as const;

export const workspacesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWorkspaces: builder.query<Workspace[], void>({
      query: () => ({ url: '/workspaces' }),
      providesTags: [WORKSPACE_LIST],
    }),

    createWorkspace: builder.mutation<CreatedWorkspace, { name: string }>({
      query: (data) => ({ url: '/workspaces', method: 'POST', data }),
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
                  myRole: 'OWNER',
                  _count: { members: members.length, projects: 0 },
                });
              },
            ),
          );
        } catch {
        }
      },
      invalidatesTags: (_result, error) => (error ? [] : [WORKSPACE_LIST]),
    }),

    deleteWorkspace: builder.mutation<{ message: string }, string>({
      query: (workspaceId) => ({
        url: `/workspaces/${workspaceId}`,
        method: 'DELETE',
      }),
      async onQueryStarted(workspaceId, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(removeFromWorkspaceList(workspaceId));
        } catch {
        }
      },
      invalidatesTags: (_result, error) => (error ? [] : [WORKSPACE_LIST]),
    }),

    getWorkspaceMembers: builder.query<WorkspaceMember[], string>({
      query: (workspaceId) => ({ url: `/workspaces/${workspaceId}` }),
      transformResponse: (workspace: WorkspaceDetails) => workspace.members,
      providesTags: (_result, _error, workspaceId) => [membersTag(workspaceId)],
    }),

    addWorkspaceMember: builder.mutation<
      WorkspaceMember,
      { workspaceId: string; email: string; role: AssignableRole }
    >({
      query: ({ workspaceId, ...data }) => ({
        url: `/workspaces/${workspaceId}/members`,
        method: 'POST',
        data,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        membersTag(workspaceId),
        WORKSPACE_LIST,
      ],
    }),

    updateMemberRole: builder.mutation<
      WorkspaceMember,
      { workspaceId: string; userId: string; role: AssignableRole }
    >({
      query: ({ workspaceId, userId, role }) => ({
        url: `/workspaces/${workspaceId}/members/${userId}`,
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
        url: `/workspaces/${workspaceId}/members/${userId}`,
        method: 'DELETE',
      }),
      async onQueryStarted(
        { workspaceId, isSelf },
        { dispatch, queryFulfilled },
      ) {
        try {
          await queryFulfilled;
          if (isSelf) dispatch(removeFromWorkspaceList(workspaceId));
        } catch {
        }
      },
      invalidatesTags: (_result, error, { workspaceId, isSelf }) =>
        isSelf && !error
          ? [WORKSPACE_LIST]
          : [membersTag(workspaceId), WORKSPACE_LIST],
    }),

    getProjects: builder.query<Project[], string>({
      query: (workspaceId) => ({
        url: `/workspaces/${workspaceId}/projects`,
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
        url: `/workspaces/${workspaceId}/projects`,
        method: 'POST',
        data,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        projectsTag(workspaceId),
        WORKSPACE_LIST,
      ],
    }),

    deleteProject: builder.mutation<
      { message: string },
      { workspaceId: string; projectId: string }
    >({
      query: ({ projectId }) => ({
        url: `/projects/${projectId}`,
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
  useDeleteWorkspaceMutation,
  useGetWorkspaceMembersQuery,
  useAddWorkspaceMemberMutation,
  useUpdateMemberRoleMutation,
  useRemoveWorkspaceMemberMutation,
  useGetProjectsQuery,
  useCreateProjectMutation,
  useDeleteProjectMutation,
} = workspacesApi;
