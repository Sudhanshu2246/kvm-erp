import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ leftIcon, rightElement, hasError, className, ...props }, ref) => {
    return (
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 text-[var(--muted)]">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          className={classNames(
            'sk-well h-[40px] w-full rounded-[11px] border-0 px-3 text-sm text-[var(--ink)] placeholder:text-[var(--faint)] transition-shadow',
            'focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30',
            'disabled:opacity-65 disabled:cursor-not-allowed',
            hasError && 'ring-2 ring-[var(--red)]/60',
            Boolean(leftIcon) && 'pl-9',
            Boolean(rightElement) && 'pr-10',
            className
          )}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-2.5 flex items-center">
            {rightElement}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
