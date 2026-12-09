import { Link } from 'react-router-dom';
import { FiLock } from 'react-icons/fi';
import { Button } from '@/components/ui';
import { useAuth } from '@/hooks';
import { ROLE_HOME_ROUTE } from '@/utils/constants';

export function ForbiddenPage() {
  const { user } = useAuth();
  const home = user ? ROLE_HOME_ROUTE[user.role] : '/login';

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-danger-600">
        <FiLock className="h-8 w-8" />
      </div>
      <h1 className="font-heading text-3xl font-bold text-text-main">
        403 — Access Denied
      </h1>
      <p className="mt-2 max-w-md text-sm text-text-muted">
        You do not have permission to view this page. Contact the Kamla Vidya
        Mandir administrator if you believe this is an error.
      </p>
      <Link to={home} className="mt-6">
        <Button>Back to Dashboard</Button>
      </Link>
    </div>
  );
}
