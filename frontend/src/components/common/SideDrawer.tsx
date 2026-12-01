import type { ReactNode } from 'react';
import { Drawer } from '@mui/material';
import { useModalFocus } from '../../hooks/useModalFocus';

interface Props {
  open: boolean;
  width: number;
  onClose: () => void;
  children: ReactNode;
}

export function SideDrawer({ open, width, onClose, children }: Props) {
  const { disableRestoreFocus, onExited } = useModalFocus(open);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      disableRestoreFocus={disableRestoreFocus}
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 2 }}
      slotProps={{
        paper: { sx: { width: { xs: '100%', sm: width } } },
        transition: { onExited },
      }}
    >
      {children}
    </Drawer>
  );
}
