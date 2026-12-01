import { useCallback, useEffect, useState } from 'react';
import { refreshAccessToken } from '../api/httpClient';
import { setInitialized } from '../store/slices/authSlice';
import { tokenStorage } from '../utils/tokenStorage';
import { useAppDispatch } from './hooks';

export function useSessionRestore() {
  const dispatch = useAppDispatch();
  const [failed, setFailed] = useState(false);

  const restore = useCallback(() => {
    if (!tokenStorage.get()) {
      dispatch(setInitialized());
      return;
    }
    refreshAccessToken().catch(() => {
      if (tokenStorage.get()) setFailed(true);
      else dispatch(setInitialized());
    });
  }, [dispatch]);

  useEffect(restore, [restore]);

  const retry = () => {
    setFailed(false);
    restore();
  };

  return { failed, retry };
}
