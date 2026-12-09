import { useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiLayers,
  FiUser,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchStaffTasksOverviewThunk } from '@/connection/thunks/taskThunks';
import { useDebounce, usePagination } from '@/hooks';
import type { TaskItem } from '@/types';
import { ROLE_LABELS } from '@/utils/constants';
import { formatDate, formatDateTime } from '@/utils/formatters';
import { classNames } from '@/utils/helpers';
import { Avatar, Badge, Select } from '@/components/ui';
import { DataTable, type ColumnDef } from '@/components/table';
import { StatCard } from '@/components/charts';
import { PageHeader } from '@/components/layout';

export function StaffTasksPage() {
  const dispatch = useAppDispatch();
  const { staffOverview, loading, error } = useAppSelector((s) => s.task);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const { page, setPage, resetPage } = usePagination();

  useEffect(() => {
    dispatch(
      fetchStaffTasksOverviewThunk({
        page,
        userId: selectedUserId || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
      })
    );
  }, [page, selectedUserId, roleFilter, statusFilter, debouncedSearch, dispatch]);

  const totals = staffOverview?.totals;
  const userSummaries = staffOverview?.userSummaries || [];

  const columns: ColumnDef<TaskItem>[] = [
    {
      key: 'user',
      header: 'Staff Member',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={r.user?.name || 'User'} size="sm" />
          <div>
            <p className="font-medium text-[var(--ink)]">{r.user?.name}</p>
            <p className="text-xs text-[var(--muted)]">
              {r.user ? ROLE_LABELS[r.user.role] : ''}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'task',
      header: 'Task',
      render: (r) => (
        <div>
          <p
            className={classNames(
              'font-medium',
              r.isCompleted && 'line-through text-[var(--muted)]'
            )}
          >
            {r.title}
          </p>
          {r.description && (
            <p className="text-xs text-[var(--muted)] max-w-xs truncate">
              {r.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (r) => <Badge variant="neutral">{r.category}</Badge>,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (r) => (
        <Badge
          variant={
            r.priority === 'HIGH'
              ? 'danger'
              : r.priority === 'MEDIUM'
                ? 'warning'
                : 'neutral'
          }
        >
          {r.priority}
        </Badge>
      ),
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (r) => formatDate(r.dueDate),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) =>
        r.isCompleted ? (
          <div>
            <Badge variant="success">Completed</Badge>
            {r.completedAt && (
              <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                {formatDateTime(r.completedAt)}
              </p>
            )}
          </div>
        ) : (
          <Badge variant="warning">Pending</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Tasks"
        subtitle="Monitor completed, pending, overdue, and historical tasks across all Managers, Accountants, and Teachers"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Logged Tasks"
          value={totals?.total ?? 0}
          icon={<FiLayers className="h-4 w-4" />}
          tone="primary"
        />
        <StatCard
          title="Pending Tasks"
          value={totals?.pending ?? 0}
          icon={<FiClock className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          title="Completed Tasks"
          value={totals?.completed ?? 0}
          icon={<FiCheckCircle className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          title="Overdue Tasks"
          value={totals?.overdue ?? 0}
          icon={<FiAlertCircle className="h-4 w-4" />}
          tone="danger"
        />
      </div>

      {/* Per-User Completion Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {userSummaries.map((u) => {
          const pct =
            u.totalCount > 0
              ? Math.round((u.completedCount / u.totalCount) * 100)
              : 0;
          const active = selectedUserId === u.id;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                setSelectedUserId(active ? '' : u.id);
                resetPage();
              }}
              className={classNames(
                'sk-card !p-4 text-left transition-all cursor-pointer',
                active && 'ring-2 ring-[var(--accent)]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--ink)]">
                      {u.name}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {ROLE_LABELS[u.role]}
                    </p>
                  </div>
                </div>
                <Badge variant={u.overdueCount > 0 ? 'danger' : 'primary'}>
                  {pct}% done
                </Badge>
              </div>
              <div className="meter mt-3 h-2">
                <i style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2.5 flex justify-between text-xs text-[var(--muted)]">
                <span>
                  <strong className="text-[var(--green)]">{u.completedCount}</strong>{' '}
                  completed
                </span>
                <span>
                  <strong className="text-[var(--amber)]">{u.pendingCount}</strong>{' '}
                  pending
                </span>
                <span>
                  <strong className="text-[var(--red)]">{u.overdueCount}</strong>{' '}
                  overdue
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <DataTable
        columns={columns}
        data={staffOverview?.tasks || []}
        keyExtractor={(r) => r.id}
        loading={loading}
        error={error}
        meta={staffOverview?.meta}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search task title or staff name..."
        emptyTitle="No staff tasks found"
        emptyDescription="Tasks defined by Managers, Accountants, and Teachers will appear here."
        filters={
          <>
            <div className="w-40">
              <Select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  resetPage();
                }}
                placeholder="All Roles"
                options={[
                  { value: 'MANAGER', label: 'Manager' },
                  { value: 'ACCOUNTANT', label: 'Accountant' },
                  { value: 'TEACHER', label: 'Teacher' },
                ]}
              />
            </div>
            <div className="w-36">
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  resetPage();
                }}
                placeholder="All Statuses"
                options={[
                  { value: 'pending', label: 'Pending' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'overdue', label: 'Overdue' },
                ]}
              />
            </div>
            {selectedUserId && (
              <button
                type="button"
                onClick={() => setSelectedUserId('')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                <FiUser className="h-3.5 w-3.5" /> Clear user filter
              </button>
            )}
          </>
        }
      />
    </div>
  );
}
