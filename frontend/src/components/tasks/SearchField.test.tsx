import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEARCH_DEBOUNCE_MS } from '../../constants';
import { SearchField } from './SearchField';

describe('SearchField', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('applies the trimmed term once typing pauses', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SearchField value="" onChange={onChange} />);

    await user.type(screen.getByRole('searchbox', { name: 'Пошук' }), ' api ');
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith('api');
  });

  it('follows an outside reset', () => {
    const { rerender } = render(<SearchField value="api" onChange={vi.fn()} />);
    expect(screen.getByRole('searchbox')).toHaveValue('api');

    rerender(<SearchField value="" onChange={vi.fn()} />);

    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});
