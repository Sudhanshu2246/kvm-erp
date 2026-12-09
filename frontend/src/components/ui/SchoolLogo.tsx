import { classNames } from '@/utils/helpers';

export interface SchoolLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-10 h-10',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
};

export function SchoolLogo({ size = 'md', className }: SchoolLogoProps) {
  return (
    <div
      className={classNames('coin', SIZE_MAP[size], className)}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="relative z-10 h-5 w-5"
      >
        <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" />
        <path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" />
      </svg>
    </div>
  );
}
