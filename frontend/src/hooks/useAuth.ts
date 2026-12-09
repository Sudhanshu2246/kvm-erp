import { useAppSelector } from '@/connection/store';
import { UserRole } from '@/types';

export function useAuth() {
  const { user, accessToken, isAuthenticated, initialized, loading } =
    useAppSelector((state) => state.auth);

  const hasRole = (...roles: UserRole[]) =>
    Boolean(user && roles.includes(user.role));

  return {
    user,
    accessToken,
    isAuthenticated,
    initialized,
    loading,
    hasRole,
  };
}
