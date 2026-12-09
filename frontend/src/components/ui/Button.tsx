import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { classNames } from '@/utils/helpers';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'sk-solid',
  secondary: 'sk-brass font-semibold',
  outline: 'sk-key text-[var(--ink)]',
  danger: 'sk-danger',
  ghost:
    'bg-transparent text-[var(--ink-2)] hover:bg-white/45 [box-shadow:inset_0_0_0_1px_var(--line-2)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-[9px]',
  md: 'h-[38px] px-4 text-[13.5px] gap-2 rounded-[11px]',
  lg: 'h-11 px-5 text-[14.5px] gap-2 rounded-[13px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classNames(
        'inline-flex items-center justify-center font-semibold whitespace-nowrap cursor-pointer transition-all',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
