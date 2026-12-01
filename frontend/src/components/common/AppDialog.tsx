import { Dialog, type DialogProps } from '@mui/material';
import { useModalFocus } from '../../hooks/useModalFocus';

type Props = Omit<DialogProps, 'disableRestoreFocus'> & { open: boolean };

export function AppDialog({ open, slotProps, ...props }: Props) {
  const { disableRestoreFocus, onExited } = useModalFocus(open);

  return (
    <Dialog
      {...props}
      open={open}
      disableRestoreFocus={disableRestoreFocus}
      slotProps={{ ...slotProps, transition: { onExited } }}
    />
  );
}
