import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  FiCheck,
  FiEye,
  FiEyeOff,
  FiLock,
  FiLogIn,
  FiUser,
} from 'react-icons/fi';
import { useAppDispatch } from '@/connection/store';
import { loginThunk } from '@/connection/thunks/authThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth } from '@/hooks';
import { ROLE_HOME_ROUTE, SCHOOL_NAME } from '@/utils/constants';
import { classNames } from '@/utils/helpers';
import { Modal, Spinner } from '@/components/ui';
import { AuthLayout } from '@/components/layout';
import { LoginHeroPanel } from './components/LoginHeroPanel';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LaurelBookCrest() {
  return (
    <div className="mx-auto flex items-center justify-center gap-1.5 text-[#5b442c]">
      {/* Left laurel branch */}
      <svg viewBox="0 0 36 48" className="h-11 w-9 text-[#c4a777]" fill="currentColor" aria-hidden="true">
        <path d="M27 42c-9-4-16-12-18-22 2 2 4 5 5 8-3-4-5-9-5-14 2 2 4 5 5 8-1-5-1-10 1-14 2 3 3 6 3 9 2-3 4-5 7-7-2 4-3 8-2 12 2-2 5-3 7-4-3 3-4 7-4 11 2-1 5-2 7-2-3 3-5 6-5 10 2 0 4 0 6 1-4 1-7 3-7 6z" />
      </svg>

      {/* Center open book */}
      <svg
        viewBox="0 0 32 32"
        className="h-9 w-9 text-[#382718]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 6h9a4 4 0 0 1 4 4v15a3 3 0 0 0-3-3H3z" fill="#f7f1e6" />
        <path d="M29 6h-9a4 4 0 0 0-4 4v15a3 3 0 0 1 3-3h10z" fill="#f7f1e6" />
        <path d="M7 11h4M7 15h4M21 11h4M21 15h4" strokeWidth="1.6" />
      </svg>

      {/* Right laurel branch */}
      <svg viewBox="0 0 36 48" className="h-11 w-9 -scale-x-100 text-[#c4a777]" fill="currentColor" aria-hidden="true">
        <path d="M27 42c-9-4-16-12-18-22 2 2 4 5 5 8-3-4-5-9-5-14 2 2 4 5 5 8-1-5-1-10 1-14 2 3 3 6 3 9 2-3 4-5 7-7-2 4-3 8-2 12 2-2 5-3 7-4-3 3-4 7-4 11 2-1 5-2 7-2-3 3-5 6-5 10 2 0 4 0 6 1-4 1-7 3-7 6z" />
      </svg>
    </div>
  );
}

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME_ROUTE[user.role]} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    const result = await dispatch(loginThunk(values));
    if (loginThunk.fulfilled.match(result)) {
      const target = ROLE_HOME_ROUTE[result.payload.user.role];
      dispatch(
        addToast({
          variant: 'success',
          message: `Welcome back, ${result.payload.user.name}`,
        })
      );
      navigate(target, { replace: true });
    } else {
      dispatch(
        addToast({
          variant: 'error',
          title: 'Sign in failed',
          message: result.payload || 'Invalid email or password',
        })
      );
    }
  };

  return (
    <AuthLayout>
      <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <LoginHeroPanel />
        </div>

        <div className="flex justify-center lg:col-span-5 lg:justify-end">
          <div className="w-full max-w-[430px] rounded-[24px] border border-[#ebe2d2] bg-[#fcfaf5]/96 px-7 py-8 shadow-[0_26px_60px_-16px_rgba(48,32,16,0.28),inset_0_1px_0_#ffffff] sm:px-9 sm:py-9">
            <div className="mb-6 text-center">
              <LaurelBookCrest />
              <h2 className="mt-3 font-heading text-2xl font-bold text-[#2b1e13] sm:text-[26px]">
                Login to Your Account
              </h2>
              <p className="mt-1 text-xs text-[#6d6052] sm:text-[13px]">
                Access your dashboard to manage school activities
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <div
                  className={classNames(
                    'flex h-12 items-center gap-3 rounded-xl border bg-[#f8f4ec]/75 px-3.5 transition-all focus-within:bg-white focus-within:ring-2',
                    errors.email
                      ? 'border-[#a6402f] focus-within:border-[#a6402f] focus-within:ring-[#a6402f]/15'
                      : 'border-[#e3d9c8] focus-within:border-[#6a482d] focus-within:ring-[#6a482d]/15'
                  )}
                >
                  <FiUser className="h-4 w-4 shrink-0 text-[#6d6052]" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Email or Username"
                    aria-label="Email or Username"
                    className="h-full w-full bg-transparent text-sm text-[#2b1e13] placeholder:text-[#8a7d6d] focus:outline-none"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-[#a6402f]">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div
                  className={classNames(
                    'flex h-12 items-center gap-3 rounded-xl border bg-[#f8f4ec]/75 px-3.5 transition-all focus-within:bg-white focus-within:ring-2',
                    errors.password
                      ? 'border-[#a6402f] focus-within:border-[#a6402f] focus-within:ring-[#a6402f]/15'
                      : 'border-[#e3d9c8] focus-within:border-[#6a482d] focus-within:ring-[#6a482d]/15'
                  )}
                >
                  <FiLock className="h-4 w-4 shrink-0 text-[#6d6052]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Password"
                    aria-label="Password"
                    className="h-full w-full bg-transparent text-sm text-[#2b1e13] placeholder:text-[#8a7d6d] focus:outline-none"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="rounded p-1 text-[#6d6052] hover:text-[#2b1e13] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <FiEyeOff className="h-4 w-4" />
                    ) : (
                      <FiEye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-[#a6402f]">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-0.5 text-xs sm:text-[13px]">
                <label className="inline-flex items-center gap-2 text-[#4a3d2f] cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-[#cfc2ad] accent-[#563821] cursor-pointer"
                    {...register('rememberMe')}
                  />
                  <span>Remember Me</span>
                </label>

                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-medium text-[#4a3d2f] hover:text-[#2b1e13] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || isSubmitting}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#6d492e] via-[#563821] to-[#3f2715] text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_22px_-8px_rgba(63,39,21,0.65)] transition-all hover:brightness-110 active:translate-y-[1px] disabled:opacity-60 cursor-pointer"
              >
                {loading || isSubmitting ? (
                  <Spinner size="sm" className="text-white" />
                ) : (
                  <FiLogIn className="h-4 w-4" />
                )}
                <span>Login</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Reset Assistance"
        subtitle={SCHOOL_NAME}
        size="sm"
      >
        <p className="text-sm leading-relaxed text-[var(--ink-2)]">
          For account security, password resets are managed by the School
          Administrator. Please contact the Principal or Manager office (
          <strong>info@kamlavidyamandir.local</strong>) to reset your login
          credentials.
        </p>
      </Modal>
    </AuthLayout>
  );
}
