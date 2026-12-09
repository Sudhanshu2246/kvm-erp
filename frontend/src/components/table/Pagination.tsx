import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { Button } from '@/components/ui';
import type { PaginationMeta } from '@/types';

export interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  const { page, totalPages, total, limit } = meta;
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 sm:flex-row">
      <p className="text-xs text-[var(--muted)]">
        Showing <span className="font-semibold text-[var(--ink)]">{start}</span> to{' '}
        <span className="font-semibold text-[var(--ink)]">{end}</span> of{' '}
        <span className="font-semibold text-[var(--ink)]">{total}</span> records
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          leftIcon={<FiChevronLeft className="h-4 w-4" />}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </Button>
        <span className="px-2 text-xs font-semibold text-[var(--ink-2)]">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          rightIcon={<FiChevronRight className="h-4 w-4" />}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
