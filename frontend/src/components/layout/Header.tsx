import { useEffect, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import {
  FiArrowUpRight,
  FiBell,
  FiChevronDown,
  FiLogOut,
  FiMenu,
  FiPlus,
  FiSearch,
  FiSettings,
  FiUser,
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { logoutThunk } from '@/connection/thunks/authThunks';
import { useAuth } from '@/hooks';
import { UserRole } from '@/types';
import { ROLE_LABELS, SCHOOL_NAME } from '@/utils/constants';
import { classNames, getInitials } from '@/utils/helpers';
import { Badge, Input, Modal } from '@/components/ui';

export interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { user, hasRole } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const adminDash = useAppSelector((s) => s.dashboard.admin);
  const pendingLeaves = adminDash?.pendingLeaveRequests?.length || 0;

  const toolbarRef = useRef<HTMLElement>(null);
  const [now, setNow] = useState(() => dayjs());
  const [searchOpen, setSearchOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [plusOpen, setPlusOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        setPlusOpen(false);
        setUserMenuOpen(false);
      } else if (e.key === 'Escape') {
        setPlusOpen(false);
        setUserMenuOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setPlusOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const quickLinks = useMemo(() => {
    if (user?.role === UserRole.TEACHER) {
      return [
        { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
        { label: 'My Tasks Ledger', to: '/teacher/tasks' },
        { label: 'My Weekly Schedule', to: '/teacher/schedule' },
        { label: 'Apply for Leave', to: '/teacher/leave' },
        { label: 'My Payslips', to: '/teacher/payslips' },
        { label: 'Events & Notices', to: '/teacher/events' },
        { label: 'My Profile & Password', to: '/teacher/profile' },
      ];
    }
    const base = [
      { label: 'Collect Fee & Receipt', to: '/fees' },
      { label: 'Students Directory', to: '/students' },
      { label: 'Teachers & Staff', to: '/teachers' },
      { label: 'Salary & Payroll', to: '/salary' },
      { label: 'Timetable Grid', to: '/timetable' },
      { label: 'Leave Management', to: '/leave' },
      { label: 'Events & Notices', to: '/events' },
      { label: 'Accounts & Expenses', to: '/accounts' },
    ];
    if (user?.role === UserRole.SUPER_ADMIN) {
      base.unshift({ label: 'Staff Tasks Monitor', to: '/staff-tasks' });
    } else {
      base.unshift({ label: 'My Tasks Ledger', to: '/tasks' });
    }
    if (hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER)) {
      base.unshift(
        { label: 'School Overview Dashboard', to: '/dashboard' },
        { label: 'Academics & Classes', to: '/academics' }
      );
      base.push(
        { label: 'Users & Roles', to: '/users' },
        { label: 'Settings & Audit Logs', to: '/settings' }
      );
    } else {
      base.unshift({ label: 'Accounts Dashboard', to: '/accounts/dashboard' });
    }
    return base;
  }, [user?.role, hasRole]);

  const filteredLinks = quickLinks.filter((l) =>
    l.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await dispatch(logoutThunk());
    navigate('/login', { replace: true });
  };

  return (
    <>
      <header ref={toolbarRef} className="toolbar">
        <button
          type="button"
          onClick={onMenuClick}
          className="tool tb-menu-btn lg:hidden"
          aria-label="Open navigation menu"
        >
          <FiMenu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="tb-search"
        >
          <FiSearch className="h-4 w-4 shrink-0" />
          <span className="flex-1 truncate text-sm text-[#5d574f]">
            Jump to students, fees, timetable, payroll...
          </span>
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-black/15 bg-gradient-to-b from-[#fbfaf8] to-[#e8e6e2] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#5d574f] shadow-xs">
            ⌘K
          </kbd>
        </button>

        <div className="flex-1 hidden md:block" />

        <div className="tb-date hidden md:flex">
          <strong>{now.format('dddd')}</strong>
          <small>{now.format('MMM D · h:mm A')}</small>
        </div>

        <span className="tb-groove hidden md:block" />

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setPlusOpen((p) => !p);
              setUserMenuOpen(false);
            }}
            className="tool brass cursor-pointer"
            aria-label="Quick actions"
            aria-expanded={plusOpen}
            title="Quick Actions"
          >
            <FiPlus
              className={classNames(
                'h-4 w-4 transition-transform duration-200',
                plusOpen && 'rotate-45'
              )}
            />
          </button>

          {plusOpen && (
            <div className="tb-popover w-60">
              <div className="mb-1 flex items-center justify-between border-b border-[var(--line)] px-2.5 py-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Quick Actions
                </span>
                <span className="font-mono text-[10px] text-[var(--muted)]">
                  {ROLE_LABELS[user?.role || UserRole.TEACHER]}
                </span>
              </div>
              <div className="space-y-0.5">
                {quickLinks.slice(0, 6).map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setPlusOpen(false);
                      navigate(item.to);
                    }}
                    className="tb-pop-item justify-between"
                  >
                    <span className="truncate">{item.label}</span>
                    <FiArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setPlusOpen(false);
            setUserMenuOpen(false);
            navigate(user?.role === UserRole.TEACHER ? '/teacher/events' : '/leave');
          }}
          className="tool shrink-0 cursor-pointer"
          aria-label="Notifications"
          title="Pending approvals & notices"
        >
          <FiBell className="h-4 w-4" />
          {pendingLeaves > 0 && <span className="bell-dot">{pendingLeaves}</span>}
        </button>

        {user && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen((p) => !p);
                setPlusOpen(false);
              }}
              className="user-chip cursor-pointer"
              aria-expanded={userMenuOpen}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#c7a45c] bg-gradient-to-b from-[#4b8b6b] to-[#1f4c37] text-xs font-bold text-[#fbf8f2] shadow-sm">
                {getInitials(user.name)}
              </span>
              <span className="hidden sm:flex flex-col items-start text-left leading-tight">
                <strong className="text-[13px] font-semibold text-[#2f2b26] max-w-[130px] truncate">
                  {user.name}
                </strong>
                <small className="text-[11px] text-[#77716a]">
                  {ROLE_LABELS[user.role]}
                </small>
              </span>
              <FiChevronDown
                className={classNames(
                  'hidden sm:block h-3.5 w-3.5 text-[#77716a] transition-transform duration-200',
                  userMenuOpen && 'rotate-180'
                )}
              />
            </button>

            {userMenuOpen && (
              <div className="tb-popover w-64">
                <div className="mb-1.5 flex items-center gap-2.5 border-b border-[var(--line)] px-2.5 pb-2.5 pt-1">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c7a45c] bg-gradient-to-b from-[#4b8b6b] to-[#1f4c37] text-xs font-bold text-[#fbf8f2]">
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--ink)] truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[var(--muted)] truncate">
                      {user.email}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Badge variant="primary">{ROLE_LABELS[user.role]}</Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-0.5">
                  {user.role === UserRole.TEACHER && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate('/teacher/profile');
                      }}
                      className="tb-pop-item"
                    >
                      <FiUser className="h-4 w-4 shrink-0" />
                      <span>My Profile</span>
                    </button>
                  )}

                  {hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER) && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate('/settings');
                      }}
                      className="tb-pop-item"
                    >
                      <FiSettings className="h-4 w-4 shrink-0" />
                      <span>School Settings</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="tb-pop-item danger"
                  >
                    <FiLogOut className="h-4 w-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <Modal
        isOpen={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setCmdQuery('');
        }}
        title="Quick Navigation"
        subtitle={`Jump directly to any ${SCHOOL_NAME} ERP module`}
        size="sm"
      >
        <div className="space-y-3">
          <Input
            autoFocus
            leftIcon={<FiSearch className="h-4 w-4" />}
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            placeholder="Type a module name..."
          />
          <div className="max-h-64 overflow-y-auto divide-y divide-[var(--line)]">
            {filteredLinks.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setCmdQuery('');
                  navigate(item.to);
                }}
                className="flex w-full items-center justify-between px-2 py-2.5 text-left text-sm font-medium text-[var(--ink)] hover:bg-[var(--accent-soft)] rounded-lg cursor-pointer"
              >
                <span>{item.label}</span>
                <span className="text-xs text-[var(--muted)]">{item.to}</span>
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
