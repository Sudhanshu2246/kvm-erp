import { forwardRef, type SelectHTMLAttributes } from 'react';
import { classNames } from '@/utils/helpers';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ options, placeholder, hasError, className, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={classNames(
          'sk-well h-[40px] w-full rounded-[11px] border-0 px-3 text-sm text-[var(--ink)] transition-shadow',
          'focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30',
          'disabled:opacity-65 disabled:cursor-not-allowed',
          hasError && 'ring-2 ring-[var(--red)]/60',
          className
        )}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }
);

Select.displayName = 'Select';
