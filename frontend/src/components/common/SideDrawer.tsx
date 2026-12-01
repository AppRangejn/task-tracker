import type { ReactNode } from 'react';
import { Drawer } from '@mui/material';

interface Props {
  open: boolean;
  width: number;
  onClose: () => void;
  children: ReactNode;
}

export function SideDrawer({ open, width, onClose, children }: Props) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 2 }}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: width } } } }}
    >
      {children}
    </Drawer>
  );
}
