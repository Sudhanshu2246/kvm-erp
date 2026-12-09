import type { ReactNode } from 'react';
import { FiSearch } from 'react-icons/fi';
import { Input } from '@/components/ui';

export interface TableToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  actions?: ReactNode;
}

export function TableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  actions,
}: TableToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--line-2)] px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between [box-shadow:0_1px_0_rgba(255,255,255,0.85)]">
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {onSearchChange && (
          <div className="w-full sm:w-64">
            <Input
              leftIcon={<FiSearch className="h-4 w-4" />}
              value={searchValue ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
            />
          </div>
        )}
        {filters}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
