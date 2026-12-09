import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiAlertCircle,
  FiBarChart2,
  FiColumns,
  FiCreditCard,
  FiPlus,
  FiSearch,
  FiUserCheck,
  FiUsers,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchAdminDashboardThunk } from '@/connection/thunks/dashboardThunks';
import { formatCurrency } from '@/utils/formatters';
import { Button, Input, Spinner } from '@/components/ui';
import { ErrorState } from '@/components/feedback';
import { BarChartCard, LineChartCard, StatCard } from '@/components/charts';
import { PageHeader } from '@/components/layout';
import { AdminCorkboard } from './components/AdminCorkboard';
import { AdminDeskRow } from './components/AdminDeskRow';

export function AdminDashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { admin, loading, error } = useAppSelector((s) => s.dashboard);

  const [viewMode, setViewMode] = useState<'board' | 'charts'>('board');
  const [filterText, setFilterText] = useState('');
  const [showChartsUnderBoard, setShowChartsUnderBoard] = useState(true);

  useEffect(() => {
    dispatch(fetchAdminDashboardThunk());
  }, [dispatch]);

  if (loading && !admin) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" className="text-[var(--accent)]" />
      </div>
    );
  }

  if (error && !admin) {
    return (
      <ErrorState
        message={error}
        onRetry={() => dispatch(fetchAdminDashboardThunk())}
      />
    );
  }

  const stats = admin?.stats;
  const totalFeePool = (stats?.feesThisMonth ?? 0) + (stats?.pendingDues ?? 0);
  const collectionPct =
    totalFeePool > 0
      ? Math.round(((stats?.feesThisMonth ?? 0) / totalFeePool) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Overview"
        subtitle={`${stats?.totalStudents ?? 0} active students · ${stats?.totalTeachers ?? 0} teachers · ${formatCurrency(stats?.feesThisMonth ?? 0)} collected this month`}
        actions={
          <>
            <div className="sk-well inline-flex rounded-[11px] p-1">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === 'board'
                    ? 'sk-key text-[var(--ink)]'
                    : 'text-[var(--muted)]'
                }`}
              >
                <FiColumns className="h-3.5 w-3.5" />
                Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('charts')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === 'charts'
                    ? 'sk-key text-[var(--ink)]'
                    : 'text-[var(--muted)]'
                }`}
              >
                <FiBarChart2 className="h-3.5 w-3.5" />
                Analytics
              </button>
            </div>
            <Button leftIcon={<FiPlus />} onClick={() => navigate('/fees')}>
              Collect Fee
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Students"
          value={stats?.totalStudents ?? 0}
          subtitle="Enrolled Nursery – Class 10"
          icon={<FiUsers className="h-4 w-4" />}
          tone="primary"
        />
        <StatCard
          title="Fees This Month"
          value={formatCurrency(stats?.feesThisMonth ?? 0)}
          progress={collectionPct}
          subtitle={`${collectionPct}% of monthly billed pool`}
          icon={<FiCreditCard className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          title="Pending Fee Dues"
          value={formatCurrency(stats?.pendingDues ?? 0)}
          subtitle={`Today collected: ${formatCurrency(stats?.feesToday ?? 0)}`}
          icon={<FiAlertCircle className="h-4 w-4" />}
          tone="danger"
        />
        <StatCard
          title="Active Teachers"
          value={stats?.totalTeachers ?? 0}
          subtitle={`${stats?.teachersOnLeaveToday ?? 0} on leave today`}
          icon={<FiUserCheck className="h-4 w-4" />}
          tone="accent"
        />
      </div>

      <AdminDeskRow admin={admin} collectionPct={collectionPct} />

      {viewMode === 'board' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-72">
              <Input
                leftIcon={<FiSearch className="h-4 w-4" />}
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter classes, leave, events..."
              />
            </div>

            <button
              type="button"
              onClick={() => setShowChartsUnderBoard((p) => !p)}
              className="inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--desk-ink)] [text-shadow:var(--desk-emboss)] cursor-pointer"
            >
              <span
                className="sk-toggle"
                data-on={showChartsUnderBoard ? 'true' : 'false'}
              />
              <span>Show analytics below</span>
            </button>

            <span className="ml-auto hidden md:inline text-xs text-[var(--desk-muted)] [text-shadow:var(--desk-emboss)]">
              Click any pinned card to open module
            </span>
          </div>

          <AdminCorkboard
            admin={admin}
            filterText={filterText}
            collectionPct={collectionPct}
          />
        </>
      )}

      {(viewMode === 'charts' || showChartsUnderBoard) && (
        <div className="grid gap-6 lg:grid-cols-2">
          <LineChartCard
            title="Monthly Fee Collection"
            subtitle="Year-to-date collection trend"
            data={admin?.monthlyCollection || []}
            xKey="label"
            series={[{ dataKey: 'amount', name: 'Collection (₹)' }]}
          />
          <BarChartCard
            title="Students by Class"
            subtitle="Active enrollment across Nursery to Class 10"
            data={admin?.classWiseStudents || []}
            xKey="name"
            series={[{ dataKey: 'students', name: 'Students' }]}
          />
        </div>
      )}
    </div>
  );
}
