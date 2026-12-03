import { useEffect } from 'react';
import { refreshAccessToken } from '../api/httpClient';
import { logout } from '../store/slices/authSlice';
import { authChannel } from '../utils/authChannel';
import { useAppDispatch, useAppSelector } from './hooks';


export function useSessionSync() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);

  useEffect(
    () =>
      authChannel.subscribe((message) => {
        if (message.type === 'logout') {
          if (userId) dispatch(logout());
        } else if (message.userId !== userId) {

          refreshAccessToken().catch(() => {});
        }
      }),
    [dispatch, userId],
  );
}
