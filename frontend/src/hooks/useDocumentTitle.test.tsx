import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatDocumentTitle, useDocumentTitle } from './useDocumentTitle';

describe('useDocumentTitle', () => {
  it('formats the page title with the app name', () => {
    expect(formatDocumentTitle('Вхід')).toBe('Вхід | Task Tracker');
    expect(formatDocumentTitle(undefined)).toBe('Task Tracker');
  });

  it('follows the title and restores the app name on unmount', () => {
    const { rerender, unmount } = renderHook(
      ({ title }: { title?: string }) => useDocumentTitle(title),
      { initialProps: { title: undefined as string | undefined } },
    );
    expect(document.title).toBe('Task Tracker');

    rerender({ title: 'Core Platform' });
    expect(document.title).toBe('Core Platform | Task Tracker');

    unmount();
    expect(document.title).toBe('Task Tracker');
  });
});
