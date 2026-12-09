import { useEffect } from 'react';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiInfo,
  FiX,
  FiXCircle,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { removeToast, type ToastVariant } from '@/connection/slices/toastSlice';
import { classNames } from '@/utils/helpers';

const ICON_MAP: Record<ToastVariant, typeof FiInfo> = {
  success: FiCheckCircle,
  error: FiXCircle,
  warning: FiAlertTriangle,
  info: FiInfo,
};

const ICON_COLOR: Record<ToastVariant, string> = {
  success: 'text-[var(--green)]',
  error: 'text-[var(--red)]',
  warning: 'text-[var(--amber)]',
  info: 'text-[var(--accent)]',
};

export function ToastContainer() {
  const items = useAppSelector((state) => state.toast.items);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (items.length === 0) return;
    const timers = items.map((item) =>
      setTimeout(() => dispatch(removeToast(item.id)), 4000)
    );
    return () => timers.forEach(clearTimeout);
  }, [items, dispatch]);

  if (items.length === 0) return null;

  return (
    <div
      className="fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {items.map((item) => {
        const Icon = ICON_MAP[item.variant];
        return (
          <div
            key={item.id}
            className="sk-card !p-3.5 !rounded-2xl flex items-start gap-3 [box-shadow:var(--shadow-pop)]"
          >
            <Icon className={classNames('mt-0.5 h-5 w-5 shrink-0', ICON_COLOR[item.variant])} />
            <div className="flex-1 text-sm">
              {item.title && <p className="font-semibold text-[var(--ink)]">{item.title}</p>}
              <p className="text-[var(--ink-2)]">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dispatch(removeToast(item.id))}
              className="rounded p-1 text-[var(--muted)] hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
