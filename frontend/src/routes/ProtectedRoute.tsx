import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks';
import { Spinner } from '@/components/ui';

export function ProtectedRoute() {
  const { isAuthenticated, initialized } = useAuth();

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-app">
        <Spinner size="lg" className="text-primary-700" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
