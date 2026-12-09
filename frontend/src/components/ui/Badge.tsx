import type { ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export type BadgeVariant =
  | 'primary'
  | 'accent'
  | 'success'
  | 'danger'
  | 'warning'
  | 'neutral';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  primary:
    'text-[#274673] [background:linear-gradient(180deg,#eef2f8,#dee4ee)] [box-shadow:inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(53,89,143,0.22),0_1px_1px_rgba(60,40,20,0.08)]',
  accent:
    'text-[#7d6024] [background:linear-gradient(180deg,#f7f0dc,#efe4c9)] [box-shadow:inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(168,132,60,0.28),0_1px_1px_rgba(60,40,20,0.08)]',
  success:
    'text-[#265c37] [background:linear-gradient(180deg,#eff5ec,#e1eadb)] [box-shadow:inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(59,125,79,0.25),0_1px_1px_rgba(60,40,20,0.08)]',
  danger:
    'text-[#8b3022] [background:linear-gradient(180deg,#f9efe9,#f2dfd6)] [box-shadow:inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(166,64,47,0.25),0_1px_1px_rgba(60,40,20,0.08)]',
  warning:
    'text-[#845c14] [background:linear-gradient(180deg,#f9f1de,#f2e5c8)] [box-shadow:inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(165,118,31,0.26),0_1px_1px_rgba(60,40,20,0.08)]',
  neutral:
    'text-[#4a423a] [background:linear-gradient(180deg,#f2f3f0,#e2e4e2)] [box-shadow:inset_0_1px_0_rgba(255,255,255,0.8),0_0_0_1px_rgba(91,104,112,0.2),0_1px_1px_rgba(60,40,20,0.08)]',
};

export function Badge({
  variant = 'neutral',
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap [text-shadow:0_1px_0_rgba(255,255,255,0.6)]',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
