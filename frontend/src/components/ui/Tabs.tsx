import type { ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export interface TabItem {
  key: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
}

export interface TabsProps {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export function Tabs({ items, activeKey, onChange, className }: TabsProps) {
  return (
    <div
      className={classNames(
        'sk-well inline-flex flex-wrap gap-1 rounded-[12px] p-1',
        className
      )}
      role="tablist"
    >
      {items.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={classNames(
              'inline-flex items-center gap-2 rounded-[9px] px-3.5 py-1.5 text-sm font-semibold transition-all cursor-pointer',
              active
                ? 'sk-key text-[var(--ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={classNames(
                  'rounded-md px-1.5 py-0.5 text-[11px] font-bold',
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-black/10 text-[var(--muted)]'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
