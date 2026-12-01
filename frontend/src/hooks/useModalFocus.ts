import { useCallback, useLayoutEffect, useRef } from 'react';

let deferredTarget: HTMLElement | null = null;

const isFocusable = (element: HTMLElement | null): element is HTMLElement =>
  element !== null && element.isConnected && !element.hasAttribute('disabled');

export function useModalFocus(open: boolean) {
  const returnTarget = useRef<HTMLElement | null>(null);
  const fallbackTarget = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      returnTarget.current = active;
      fallbackTarget.current = active.closest<HTMLElement>('[role="dialog"]');
      active.blur();
    }
  }, [open]);

  const restoreFocus = useCallback((node: HTMLElement) => {
    const target = returnTarget.current;
    const fallback = fallbackTarget.current;
    returnTarget.current = null;
    fallbackTarget.current = null;

    const active = document.activeElement;
    const focusLost =
      active === null || active === document.body || node.contains(active);
    if (!focusLost) {
      deferredTarget = target;
      return;
    }

    const next = [target, deferredTarget, fallback].find(isFocusable);
    deferredTarget = null;
    next?.focus({ preventScroll: true });
  }, []);

  return { disableRestoreFocus: true, onExited: restoreFocus };
}
