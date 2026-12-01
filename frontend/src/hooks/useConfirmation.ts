import { useState } from 'react';

interface Options<T> {
  action: (target: T) => Promise<{ error?: unknown }>;
  reset: () => void;
  onSuccess?: (target: T) => void;
}

export function useConfirmation<T>({ action, reset, onSuccess }: Options<T>) {
  const [target, setTarget] = useState<T | null>(null);

  const cancel = () => {
    setTarget(null);
    reset();
  };

  const confirm = async () => {
    if (target === null) return;
    const result = await action(target);
    if (result.error) return;
    cancel();
    onSuccess?.(target);
  };

  return {
    target,
    isOpen: target !== null,
    request: setTarget,
    cancel,
    confirm: () => void confirm(),
  };
}
