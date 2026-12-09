import type { ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={classNames('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)] [text-shadow:0_1px_0_#fff]"
      >
        {label}
        {required && <span className="ml-1 text-[var(--red)]">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-[var(--red)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--muted)]">{hint}</p>
      ) : null}
    </div>
  );
}
