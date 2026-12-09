import type { ReactNode } from 'react';
import loginBg from '@/assets/login-bg.png';
import { SCHOOL_NAME } from '@/utils/constants';

export interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div
      className="relative flex min-h-screen w-full flex-col justify-between bg-[#efe7d8] bg-cover bg-center bg-no-repeat px-4 py-6 sm:px-8 lg:px-12 lg:py-8"
      style={{ backgroundImage: `url(${loginBg})` }}
    >
      {/* Subtle mobile readability veil while keeping desktop crisp */}
      <div
        className="pointer-events-none fixed inset-0 bg-[#f6efe2]/35 lg:bg-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-1 items-center">
        {children}
      </div>

      <p className="relative z-10 mt-6 text-center text-xs font-medium text-[#5e5041] drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
        © {new Date().getFullYear()} {SCHOOL_NAME}. All rights reserved.
      </p>
    </div>
  );
}
