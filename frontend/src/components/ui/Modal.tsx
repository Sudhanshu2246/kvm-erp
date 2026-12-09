import { useEffect, type ReactNode } from 'react';
import { FiX } from 'react-icons/fi';
import { classNames } from '@/utils/helpers';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
  footer?: ReactNode;
}

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24160d]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className={classNames(
          'w-full rounded-[22px] [background:var(--mat-paper)] [box-shadow:var(--shadow-pop)] flex flex-col max-h-[90vh] animate-[modalIn_0.3s_var(--ease)_both]',
          SIZE_MAP[size]
        )}
      >
        <div className="flex items-start justify-between border-b border-[var(--line-2)] px-6 py-4 [box-shadow:0_1px_0_rgba(255,255,255,0.85)]">
          <div>
            <h3
              id="modal-title"
              className="font-heading text-lg font-semibold text-[var(--ink)] [text-shadow:0_1px_0_#fff]"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="sk-key flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-2)] cursor-pointer"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-4">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--line)] px-6 py-3.5 bg-[var(--soft)]/60 rounded-b-[22px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
