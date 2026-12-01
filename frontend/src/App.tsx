import { FullScreenLoader } from './components/common/FullScreenLoader';
import { SessionRestoreError } from './components/auth/SessionRestoreError';
import { useAppSelector } from './hooks/hooks';
import { useSessionRestore } from './hooks/useSessionRestore';
import { useSessionSync } from './hooks/useSessionSync';
import { AppRoutes } from './routes';

function App() {
  const isInitialized = useAppSelector((state) => state.auth.isInitialized);
  const session = useSessionRestore();
  useSessionSync();

  if (!isInitialized) {
    return session.failed ? (
      <SessionRestoreError onRetry={session.retry} />
    ) : (
      <FullScreenLoader />
    );
  }

  return <AppRoutes />;
}

export default App;
