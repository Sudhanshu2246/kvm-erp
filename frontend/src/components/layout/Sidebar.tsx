import { NavLink } from 'react-router-dom';
import type { IconType } from 'react-icons';
import {
  FiAward,
  FiBookOpen,
  FiCalendar,
  FiCheckSquare,
  FiChevronsLeft,
  FiChevronsRight,
  FiClock,
  FiCreditCard,
  FiDollarSign,
  FiFileText,
  FiGrid,
  FiLayers,
  FiPieChart,
  FiSettings,
  FiShield,
  FiUser,
  FiUserCheck,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { useAppSelector } from '@/connection/store';
import { UserRole } from '@/types';
import { SCHOOL_NAME } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { classNames } from '@/utils/helpers';
import { SchoolLogo } from '@/components/ui';
import { useAuth } from '@/hooks';

interface NavItem {
  label: string;
  to: string;
  icon: IconType;
  roles: UserRole[];
  group: string;
  disabled?: boolean;
  badge?: string | number;
}

const NAV_ITEMS: NavItem[] = [
  {
    group: 'WORKSPACE',
    label: 'Dashboard',
    to: '/dashboard',
    icon: FiGrid,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER],
  },
  {
    group: 'WORKSPACE',
    label: 'Dashboard',
    to: '/accounts/dashboard',
    icon: FiGrid,
    roles: [UserRole.ACCOUNTANT],
  },
  {
    group: 'WORKSPACE',
    label: 'Dashboard',
    to: '/teacher/dashboard',
    icon: FiGrid,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'WORKSPACE',
    label: 'Events & Notices',
    to: '/events',
    icon: FiCalendar,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'WORKSPACE',
    label: 'Tasks',
    to: '/tasks',
    icon: FiCheckSquare,
    roles: [UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'WORKSPACE',
    label: 'Staff Tasks',
    to: '/staff-tasks',
    icon: FiCheckSquare,
    roles: [UserRole.SUPER_ADMIN],
  },
  {
    group: 'ACADEMICS & PEOPLE',
    label: 'Students',
    to: '/students',
    icon: FiUsers,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'ACADEMICS & PEOPLE',
    label: 'Academics',
    to: '/academics',
    icon: FiBookOpen,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER],
  },
  {
    group: 'ACADEMICS & PEOPLE',
    label: 'Teachers',
    to: '/teachers',
    icon: FiUserCheck,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'ACADEMICS & PEOPLE',
    label: 'Timetable',
    to: '/timetable',
    icon: FiClock,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'ACADEMICS & PEOPLE',
    label: 'Leave Queue',
    to: '/leave',
    icon: FiFileText,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'FINANCE & OPS',
    label: 'Fees & Receipts',
    to: '/fees',
    icon: FiCreditCard,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'FINANCE & OPS',
    label: 'Salary & Payroll',
    to: '/salary',
    icon: FiDollarSign,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'FINANCE & OPS',
    label: 'Accounts',
    to: '/accounts',
    icon: FiPieChart,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ACCOUNTANT],
  },
  {
    group: 'ADMINISTRATION',
    label: 'Users & Roles',
    to: '/users',
    icon: FiShield,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER],
  },
  {
    group: 'ADMINISTRATION',
    label: 'Settings & Audit',
    to: '/settings',
    icon: FiSettings,
    roles: [UserRole.SUPER_ADMIN, UserRole.MANAGER],
  },
  // Teacher Portal
  {
    group: 'MY PORTAL',
    label: 'My Tasks',
    to: '/teacher/tasks',
    icon: FiCheckSquare,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'MY PORTAL',
    label: 'My Schedule',
    to: '/teacher/schedule',
    icon: FiClock,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'MY PORTAL',
    label: 'My Leave',
    to: '/teacher/leave',
    icon: FiFileText,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'MY PORTAL',
    label: 'Events & Notices',
    to: '/teacher/events',
    icon: FiCalendar,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'MY PORTAL',
    label: 'My Payslips',
    to: '/teacher/payslips',
    icon: FiDollarSign,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'MY PORTAL',
    label: 'My Profile',
    to: '/teacher/profile',
    icon: FiUser,
    roles: [UserRole.TEACHER],
  },
  {
    group: 'MY PORTAL',
    label: 'Attendance',
    to: '#attendance',
    icon: FiLayers,
    roles: [UserRole.TEACHER],
    disabled: true,
    badge: 'Soon',
  },
];

export interface SidebarProps {
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({
  open,
  onClose,
  collapsed,
  onToggleCollapse,
}: SidebarProps) {
  const { user } = useAuth();
  const role = user?.role;
  const adminDash = useAppSelector((s) => s.dashboard.admin);
  const accDash = useAppSelector((s) => s.dashboard.accountant);

  const pendingLeavesCount = adminDash?.pendingLeaveRequests?.length || 0;
  const monthFee =
    adminDash?.stats.feesThisMonth ?? accDash?.stats.feesThisMonth ?? 0;
  const pendingDues =
    adminDash?.stats.pendingDues ?? accDash?.stats.pendingDues ?? 0;
  const totalPool = monthFee + pendingDues;
  const collectionPct =
    totalPool > 0 ? Math.min(100, Math.round((monthFee / totalPool) * 100)) : 76;

  const visibleItems = NAV_ITEMS.filter((item) => role && item.roles.includes(role));
  const groups = Array.from(new Set(visibleItems.map((i) => i.group)));

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={classNames(
          'folio fixed inset-y-3 left-3 w-[256px] transition-transform duration-200 lg:sticky lg:top-[18px] lg:translate-x-0 lg:w-auto',
          open ? 'translate-x-0' : '-translate-x-[115%]'
        )}
      >
        <div
          className={classNames(
            'flex items-center gap-2.5 pb-4 px-1.5',
            collapsed && 'lg:justify-center lg:px-0'
          )}
        >
          <SchoolLogo size="sm" />
          {!collapsed && (
            <div className="brand-txt min-w-0 flex-1">
              <strong className="block truncate">{SCHOOL_NAME}</strong>
              <small className="block truncate">School ERP</small>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#efe0c6]/70 hover:bg-black/20 lg:hidden"
            aria-label="Close sidebar"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <nav className="folio-scroll space-y-0.5">
          {groups.map((groupName) => {
            const items = visibleItems.filter((i) => i.group === groupName);
            return (
              <div key={groupName}>
                {!collapsed && <div className="nav-group">{groupName}</div>}
                {items.map((item) => {
                  const Icon = item.icon;
                  const dynamicBadge =
                    item.to === '/leave' && pendingLeavesCount > 0
                      ? pendingLeavesCount
                      : item.badge;

                  if (item.disabled) {
                    return (
                      <div
                        key={item.label}
                        aria-disabled="true"
                        title={collapsed ? `${item.label} (Coming soon)` : undefined}
                        className="nav-item disabled opacity-45 cursor-not-allowed"
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && (
                          <>
                            <span className="flex-1 truncate">{item.label}</span>
                            {dynamicBadge !== undefined && (
                              <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px]">
                                {dynamicBadge}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    );
                  }

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        classNames(
                          'nav-item',
                          isActive && 'on',
                          collapsed && 'lg:justify-center lg:px-0'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {dynamicBadge !== undefined && (
                            <span className="nav-badge">{dynamicBadge}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {!collapsed && role !== UserRole.TEACHER && (
          <div className="rail-quota hidden lg:block">
            <div className="flex items-center gap-2.5">
              <div className="sk-card-ic !h-7 !w-7 !rounded-lg text-[var(--amber)]">
                <FiAward className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  FEE RECOVERY · {collectionPct}%
                </p>
                <p className="truncate font-heading text-sm font-bold text-[var(--ink)]">
                  {monthFee > 0 ? formatCurrency(monthFee) : 'Session 2026-27'}
                </p>
              </div>
            </div>
            <div className="meter mt-2.5 h-2">
              <i style={{ width: `${collectionPct}%` }} />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className={classNames(
            'mt-3 hidden lg:flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#e9d8bc]/80 hover:bg-black/20 hover:text-white transition-colors',
            collapsed && 'justify-center px-0'
          )}
        >
          {collapsed ? (
            <FiChevronsRight className="h-4 w-4" />
          ) : (
            <>
              <FiChevronsLeft className="h-4 w-4" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </aside>
    </>
  );
}
