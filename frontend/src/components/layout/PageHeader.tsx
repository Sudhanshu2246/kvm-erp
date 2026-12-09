import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  const words = title.trim().split(/\s+/);

  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-[28px] sm:text-[34px] font-semibold tracking-[-0.5px] leading-[1.1] text-[var(--desk-ink)] [text-shadow:var(--desk-emboss)]">
          {words.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className="page-title-word"
              style={{ animationDelay: `${idx * 65}ms` }}
            >
              {word}
            </span>
          ))}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-sm text-[var(--desk-muted)] [text-shadow:var(--desk-emboss)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </div>
  );
}
