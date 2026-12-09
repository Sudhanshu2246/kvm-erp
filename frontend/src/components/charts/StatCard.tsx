import type { ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  tone?: 'primary' | 'accent' | 'success' | 'danger';
  progress?: number;
  className?: string;
}

const TONE_COLOR = {
  primary: 'text-[var(--accent)]',
  accent: 'text-[var(--amber)]',
  success: 'text-[var(--green)]',
  danger: 'text-[var(--red)]',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'primary',
  progress,
  className,
}: StatCardProps) {
  return (
    <div
      className={classNames(
        'sk-card flex flex-col justify-between gap-2.5 min-w-0',
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        {icon && (
          <div className={classNames('sk-card-ic', TONE_COLOR[tone])}>
            {icon}
          </div>
        )}
        <p className="label-cap truncate">{title}</p>
      </div>

      <p className="font-heading text-[26px] sm:text-[30px] font-bold tracking-[-0.5px] leading-none text-[var(--ink)] tabular-nums [text-shadow:0_1px_0_#fff]">
        {value}
      </p>

      {progress !== undefined && (
        <div className="meter h-2">
          <i style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      )}

      {subtitle && (
        <p className="text-xs text-[var(--muted)] truncate">{subtitle}</p>
      )}
    </div>
  );
}
