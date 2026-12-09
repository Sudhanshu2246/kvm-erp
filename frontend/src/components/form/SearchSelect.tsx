import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiCheck, FiSearch } from 'react-icons/fi';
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

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
}

export function SearchSelect({
  options,
  value,
  onChange,
  placeholder = 'Search...',
  className,
}: SearchSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 25);
    return options
      .filter(
        (o) =>
          o.label.toLowerCase().includes(q) ||
          (o.sublabel && o.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 25);
  }, [options, query]);

  const computePos = useCallback((): MenuPosition | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 240 && rect.top > spaceBelow;
    return {
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 200),
      openUp,
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const syncPos = () => {
      const pos = computePos();
      if (pos) setMenuPos(pos);
    };

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', syncPos, true);
    window.addEventListener('resize', syncPos);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', syncPos, true);
      window.removeEventListener('resize', syncPos);
    };
  }, [open, computePos]);

  return (
    <div ref={containerRef} className={classNames('relative', className)}>
      <Input
        leftIcon={<FiSearch className="h-4 w-4" />}
        value={open ? query : selected?.label || ''}
        placeholder={placeholder}
        onFocus={() => {
          const pos = computePos();
          if (pos) setMenuPos(pos);
          setOpen(true);
          setQuery('');
        }}
        onChange={(e) => {
          const pos = computePos();
          if (pos) setMenuPos(pos);
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {open &&
        menuPos &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 200,
              background: 'linear-gradient(180deg, #fffdf9 0%, #f4ede0 100%)',
              boxShadow: 'var(--shadow-pop)',
            }}
            className="max-h-60 overflow-y-auto rounded-[14px] border border-[#c7b69b] p-1.5 animate-[popOpen_0.18s_var(--spring)_both]"
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-[var(--muted)]">
                No matching records
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={classNames(
                      'flex w-full items-center justify-between gap-2 rounded-[9px] px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-deep)] shadow-[inset_0_0_0_1px_rgba(47,107,79,0.22)]'
                        : 'text-[var(--ink-2)] hover:bg-[#e9dfd0]/70 hover:text-[var(--ink)]'
                    )}
                  >
                    <span className="min-w-0 flex-1 flex flex-col">
                      <span className="truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="text-xs text-[var(--muted)] truncate">
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <FiCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
