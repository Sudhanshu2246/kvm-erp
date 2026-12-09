import { FiAlertCircle, FiRefreshCw } from 'react-icons/fi';
import { Button } from '@/components/ui';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load data',
  message = 'An unexpected error occurred while fetching information.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/40 px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-danger-600">
        <FiAlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-text-main">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-text-muted">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          leftIcon={<FiRefreshCw className="h-4 w-4" />}
          onClick={onRetry}
        >
          Retry
        </Button>
      )}
    </div>
  );
}
