import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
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

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      options,
      placeholder,
      hasError,
      className,
      value,
      defaultValue,
      onChange,
      onBlur,
      disabled,
      name,
      id,
      required,
      ...props
    },
    forwardedRef
  ) => {
    const nativeSelectRef = useRef<HTMLSelectElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(
      forwardedRef,
      () => nativeSelectRef.current as HTMLSelectElement
    );

    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState<string>(() => {
      if (value !== undefined) return String(value);
      if (defaultValue !== undefined) return String(defaultValue);
      return placeholder ? '' : options[0]?.value || '';
    });

    const [open, setOpen] = useState(false);
    const [activeIdx, setActiveIdx] = useState(-1);
    const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

    const allOptions = useMemo<SelectOption[]>(() => {
      if (!placeholder) return options;
      return [{ value: '', label: placeholder }, ...options];
    }, [options, placeholder]);

    // Sync with DOM <select> value when used uncontrolled via react-hook-form register()
    useEffect(() => {
      if (isControlled) return;
      const raf = requestAnimationFrame(() => {
        const domVal = nativeSelectRef.current?.value;
        if (domVal !== undefined) {
          setInternalValue(domVal);
        }
      });
      return () => cancelAnimationFrame(raf);
    }, [isControlled, options, defaultValue]);

    const currentValue = isControlled ? String(value) : internalValue;
    const selectedOption = allOptions.find((o) => o.value === currentValue);
    const displayLabel =
      selectedOption?.label ||
      placeholder ||
      options[0]?.label ||
      'Select an option';

    const computeMenuPosition = useCallback((): MenuPosition | null => {
      const btn = triggerRef.current;
      if (!btn) return null;
      const rect = btn.getBoundingClientRect();
      const estimatedMenuHeight = Math.min(264, allOptions.length * 38 + 16);
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < estimatedMenuHeight && rect.top > spaceBelow;

      return {
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: rect.left,
        width: Math.max(rect.width, 160),
        openUp,
      };
    }, [allOptions.length]);

    const openMenu = (highlightIndex: number) => {
      const pos = computeMenuPosition();
      if (pos) setMenuPos(pos);
      setActiveIdx(highlightIndex);
      setOpen(true);
    };

    useEffect(() => {
      if (!open) return;

      const syncPos = () => {
        const pos = computeMenuPosition();
        if (pos) setMenuPos(pos);
      };

      const onMouseDown = (e: MouseEvent) => {
        const target = e.target as Node;
        if (
          triggerRef.current?.contains(target) ||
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
          triggerRef.current?.focus();
        }
      };

      const onViewportChange = (e: Event) => {
        if (e.target && menuRef.current?.contains(e.target as Node)) return;
        syncPos();
      };

      document.addEventListener('mousedown', onMouseDown);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('scroll', onViewportChange, true);
      window.addEventListener('resize', syncPos);
      return () => {
        document.removeEventListener('mousedown', onMouseDown);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('scroll', onViewportChange, true);
        window.removeEventListener('resize', syncPos);
      };
    }, [open, computeMenuPosition]);

    const commitValue = (nextVal: string) => {
      if (!isControlled) {
        setInternalValue(nextVal);
      }

      const selectEl = nativeSelectRef.current;
      if (selectEl) {
        selectEl.value = nextVal;
        const syntheticEvent = {
          target: selectEl,
          currentTarget: selectEl,
          type: 'change',
        } as ChangeEvent<HTMLSelectElement>;
        onChange?.(syntheticEvent);
      }
      setOpen(false);
      triggerRef.current?.focus();
    };

    const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) {
          const curIdx = allOptions.findIndex((o) => o.value === currentValue);
          openMenu(curIdx >= 0 ? curIdx : 0);
          return;
        }
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        setActiveIdx((prev) => {
          let next = prev;
          for (let i = 0; i < allOptions.length; i++) {
            next = (next + delta + allOptions.length) % allOptions.length;
            if (!allOptions[next]?.disabled) return next;
          }
          return prev;
        });
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (
          open &&
          activeIdx >= 0 &&
          allOptions[activeIdx] &&
          !allOptions[activeIdx].disabled
        ) {
          e.preventDefault();
          commitValue(allOptions[activeIdx].value);
        }
      }
    };

    return (
      <div className="relative w-full">
        {/* Non-visual native <select> keeps full compatibility with react-hook-form register() */}
        <select
          ref={nativeSelectRef}
          name={name}
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
          required={required}
          value={isControlled ? currentValue : undefined}
          defaultValue={!isControlled ? defaultValue : undefined}
          onChange={onChange}
          onBlur={onBlur}
          style={{
            position: 'fixed',
            opacity: 0,
            pointerEvents: 'none',
            width: 0,
            height: 0,
            margin: 0,
            padding: 0,
            border: 0,
          }}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => {
            if (disabled) return;
            if (open) {
              setOpen(false);
            } else {
              const curIdx = allOptions.findIndex((o) => o.value === currentValue);
              openMenu(curIdx);
            }
          }}
          onKeyDown={handleTriggerKeyDown}
          className={classNames(
            'sk-well flex h-[40px] w-full items-center justify-between gap-2 rounded-[11px] border-0 pl-3 pr-1.5 text-left text-sm transition-shadow cursor-pointer',
            'focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30',
            'disabled:opacity-65 disabled:cursor-not-allowed',
            open && 'ring-2 ring-[var(--accent)]/35',
            hasError && 'ring-2 ring-[var(--red)]/60',
            className
          )}
        >
          <span
            className={classNames(
              'truncate',
              !selectedOption?.value && placeholder
                ? 'text-[var(--faint)]'
                : 'text-[var(--ink)] font-medium'
            )}
          >
            {displayLabel}
          </span>
          <span className="sk-key flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-[var(--ink-2)]">
            <FiChevronDown
              className={classNames(
                'h-3.5 w-3.5 transition-transform duration-200',
                open && 'rotate-180 text-[var(--accent)]'
              )}
            />
          </span>
        </button>

        {open &&
          menuPos &&
          createPortal(
            <div
              ref={menuRef}
              role="listbox"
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
              className="max-h-64 overflow-y-auto rounded-[14px] border border-[#c7b69b] p-1.5 animate-[popOpen_0.18s_var(--spring)_both]"
            >
              {allOptions.length === 0 ? (
                <div className="px-3 py-2 text-xs text-[var(--muted)]">
                  No options available
                </div>
              ) : (
                allOptions.map((opt, idx) => {
                  const isSelected = opt.value === currentValue;
                  const isHighlighted = idx === activeIdx;
                  return (
                    <button
                      key={`${opt.value}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        if (!opt.disabled) commitValue(opt.value);
                      }}
                      className={classNames(
                        'flex w-full items-center justify-between gap-2 rounded-[9px] px-3 py-2 text-left text-sm transition-colors',
                        opt.disabled
                          ? 'opacity-45 cursor-not-allowed text-[var(--muted)]'
                          : 'cursor-pointer',
                        isSelected
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-deep)] shadow-[inset_0_0_0_1px_rgba(47,107,79,0.22)]'
                          : isHighlighted
                            ? 'bg-[#e9dfd0] text-[var(--ink)]'
                            : 'text-[var(--ink-2)] hover:bg-[#e9dfd0]/70 hover:text-[var(--ink)]'
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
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
);

Select.displayName = 'Select';
