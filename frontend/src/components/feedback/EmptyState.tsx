import type { ReactNode } from 'react';
import { FiInbox } from 'react-icons/fi';

export interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your filters or create a new record.',
  action,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
      <div className="sk-well mb-3 flex h-12 w-12 items-center justify-center rounded-full text-[var(--muted)]">
        {icon || <FiInbox className="h-5 w-5" />}
      </div>
      <h3 className="font-heading text-base font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
