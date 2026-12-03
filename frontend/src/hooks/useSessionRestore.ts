import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { refreshAccessToken } from '../api/httpClient';
import { setInitialized } from '../store/slices/authSlice';
import { sessionHint } from '../utils/sessionHint';
import { useAppDispatch } from './hooks';


export function useSessionRestore() {
  const dispatch = useAppDispatch();
  const [failed, setFailed] = useState(false);

  const restore = useCallback(() => {
    if (!sessionHint.isSet()) {
      dispatch(setInitialized());
      return;
    }
    refreshAccessToken().catch((error: unknown) => {
      const status = isAxiosError(error) ? error.response?.status : undefined;

      if (status === 401 || status === 400) dispatch(setInitialized());
      else setFailed(true);
    });
  }, [dispatch]);

  useEffect(restore, [restore]);

  const retry = () => {
    setFailed(false);
    restore();
  };

  return { failed, retry };
}
