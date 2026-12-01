import { useCallback, useLayoutEffect, useRef } from 'react';

let deferredTarget: HTMLElement | null = null;

const isFocusable = (element: HTMLElement | null): element is HTMLElement =>
  element !== null && element.isConnected && !element.hasAttribute('disabled');

export function useModalFocus(open: boolean) {
  const returnTarget = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      returnTarget.current = active;
      active.blur();
    }
  }, [open]);

  const restoreFocus = useCallback((node: HTMLElement) => {
    const target = returnTarget.current;
    returnTarget.current = null;

    const active = document.activeElement;
    const focusLost =
      active === null || active === document.body || node.contains(active);
    if (!focusLost) {
      deferredTarget = target;
      return;
    }

    const next = isFocusable(target) ? target : deferredTarget;
    deferredTarget = null;
    if (isFocusable(next)) next.focus({ preventScroll: true });
  }, []);

  return { disableRestoreFocus: true, onExited: restoreFocus };
}
