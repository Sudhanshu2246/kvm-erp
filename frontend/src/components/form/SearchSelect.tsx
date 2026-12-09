import { useMemo, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { Input } from '@/components/ui';
import { classNames } from '@/utils/helpers';

export interface SearchSelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface SearchSelectProps {
  options: SearchSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchSelect({
  options,
  value,
  onChange,
  placeholder = 'Search...',
  className,
}: SearchSelectProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 20);
    return options
      .filter(
        (o) =>
          o.label.toLowerCase().includes(q) ||
          (o.sublabel && o.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 20);
  }, [options, query]);

  return (
    <div className={classNames('relative', className)}>
      <Input
        leftIcon={<FiSearch className="h-4 w-4" />}
        value={open ? query : selected?.label || ''}
        placeholder={placeholder}
        onFocus={() => {
          setOpen(true);
          setQuery('');
        }}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-border-soft bg-surface shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-text-muted">
              No matching records
            </div>
          ) : (
            filtered.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onMouseDown={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={classNames(
                  'flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-primary-100/60 cursor-pointer',
                  opt.value === value && 'bg-primary-100 font-medium text-primary-700'
                )}
              >
                <span>{opt.label}</span>
                {opt.sublabel && (
                  <span className="text-xs text-text-muted">{opt.sublabel}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
