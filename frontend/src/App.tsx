import { useEffect } from 'react';
import { refreshAccessToken } from './api/httpClient';
import { useAppDispatch, useAppSelector } from './hooks/hooks';
import { AppRoutes } from './routes';
import { logout, setInitialized } from './store/slices/authSlice';
import { getTokenSubject } from './utils/jwt';
import { REFRESH_TOKEN_KEY, tokenStorage } from './utils/tokenStorage';

function App() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);

  useEffect(() => {
    if (!tokenStorage.get()) {
      dispatch(setInitialized());
      return;
    }

    refreshAccessToken().catch(() => dispatch(setInitialized()));
  }, [dispatch]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== null && event.key !== REFRESH_TOKEN_KEY) return;

      const token = tokenStorage.get();
      if (!token) {
        dispatch(logout());
      } else if (getTokenSubject(token) !== userId) {
        refreshAccessToken().catch(() => {
        });
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [dispatch, userId]);

  return <AppRoutes />;
}

export default App;
