import type { ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export interface StickyNoteProps {
  label?: string;
  title: string;
  body?: string;
  footer?: ReactNode;
  tone?: 'yellow' | 'blue' | 'pink';
  tiltDeg?: number;
  onClick?: () => void;
  className?: string;
}

export function StickyNote({
  label,
  title,
  body,
  footer,
  tone = 'yellow',
  tiltDeg = -1.2,
  onClick,
  className,
}: StickyNoteProps) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={{ '--tilt': `${tiltDeg}deg` } as React.CSSProperties}
      className={classNames(
        'sticky',
        tone === 'blue' && 'blue',
        tone === 'pink' && 'pink',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {label && (
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#6d5c3e] mb-1">
          {label}
        </p>
      )}
      <h4 className="font-['Caveat',cursive] text-[22px] font-bold leading-tight text-[#2b2216]">
        {title}
      </h4>
      {body && (
        <p className="mt-1 font-['Caveat',cursive] text-[18px] leading-snug text-[#463a28]">
          {body}
        </p>
      )}
      {footer && (
        <div className="mt-2.5 flex items-center justify-between text-xs font-sans font-semibold text-[#4e4230]">
          {footer}
        </div>
      )}
    </div>
  );
}
