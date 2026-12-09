import { resolveMediaUrl } from '@/utils/constants';
import { classNames, getInitials } from '@/utils/helpers';

export interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const resolvedSrc = resolveMediaUrl(src);
  if (resolvedSrc) {
    return (
      <img
        src={resolvedSrc}
        alt={name}
        className={classNames(
          'rounded-full object-cover border-2 border-[#c7a45c]/70 shadow-sm shrink-0',
          SIZE_MAP[size],
          className
        )}
      />
    );
  }

  return (
    <span
      className={classNames(
        'inline-flex items-center justify-center rounded-full border-2 border-[#c7a45c]/70 bg-gradient-to-b from-[#4b8b6b] to-[#1f4c37] font-bold text-[#fbf8f2] shadow-sm shrink-0',
        SIZE_MAP[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
