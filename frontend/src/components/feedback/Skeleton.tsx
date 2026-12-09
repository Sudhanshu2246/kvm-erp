import { classNames } from '@/utils/helpers';

export interface SkeletonProps {
  className?: string;
  rows?: number;
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={classNames(
        'animate-pulse rounded-lg bg-slate-200/80',
        className
      )}
    />
  );
}

export function TableSkeleton({ rows = 6 }: SkeletonProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border-soft bg-surface p-4">
      <Skeleton className="h-9 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-11 w-full" />
      ))}
    </div>
  );
}
