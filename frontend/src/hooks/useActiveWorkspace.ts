import { useParams } from 'react-router-dom';
import { useGetWorkspacesQuery } from '../api/workspacesApi';

export function useActiveWorkspace() {
  const { workspaceId } = useParams();
  const query = useGetWorkspacesQuery();
  const workspaces = query.data;
  const workspace = workspaces?.find((item) => item.id === workspaceId);

  return { ...query, workspaces, workspaceId, workspace };
}
