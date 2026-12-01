import { MEMBERS_DRAWER_WIDTH } from '../../constants';
import type { Workspace } from '../../types/workspace.types';
import { SideDrawer } from '../common/SideDrawer';
import { MembersPanel } from './MembersPanel';

interface Props {
  open: boolean;
  workspace: Workspace;
  onClose: () => void;
}

export function WorkspaceMembersDrawer({ open, workspace, onClose }: Props) {
  return (
    <SideDrawer open={open} width={MEMBERS_DRAWER_WIDTH} onClose={onClose}>
      <MembersPanel workspace={workspace} onClose={onClose} />
    </SideDrawer>
  );
}
