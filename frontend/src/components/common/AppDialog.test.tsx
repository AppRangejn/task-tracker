import { useState } from 'react';
import { DialogContent, TextField } from '@mui/material';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppDialog } from './AppDialog';

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <AppDialog open={open} onClose={() => setOpen(false)}>
        <DialogContent>
          <TextField autoFocus label="Name" />
        </DialogContent>
      </AppDialog>
    </>
  );
}

describe('AppDialog', () => {
  it('moves focus into the dialog and back to the trigger after closing', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const trigger = screen.getByRole('button', { name: 'Open' });

    await user.click(trigger);
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus(),
    );
    expect(trigger).not.toHaveFocus();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
