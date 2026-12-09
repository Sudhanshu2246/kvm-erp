import { Link } from 'react-router-dom';
import { FiCompass } from 'react-icons/fi';
import { Button } from '@/components/ui';
import { useAuth } from '@/hooks';
import { ROLE_HOME_ROUTE } from '@/utils/constants';

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? ROLE_HOME_ROUTE[user.role] : '/login';

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-700">
        <FiCompass className="h-8 w-8" />
      </div>
      <h1 className="font-heading text-3xl font-bold text-text-main">
        404 — Page Not Found
      </h1>
      <p className="mt-2 max-w-md text-sm text-text-muted">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to={home} className="mt-6">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}
