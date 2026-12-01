import { useEffect } from 'react';
import { refreshAccessToken } from '../api/httpClient';
import { STORAGE_KEYS } from '../constants';
import { logout } from '../store/slices/authSlice';
import { getTokenSubject } from '../utils/jwt';
import { tokenStorage } from '../utils/tokenStorage';
import { useAppDispatch, useAppSelector } from './hooks';

export function useSessionSync() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== null && event.key !== STORAGE_KEYS.refreshToken) return;

      const token = tokenStorage.get();
      if (!token) {
        dispatch(logout());
      } else if (getTokenSubject(token) !== userId) {
        refreshAccessToken().catch(() => {});
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [dispatch, userId]);
}
