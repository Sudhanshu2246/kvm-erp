import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiAlertCircle,
  FiArrowRight,
  FiCreditCard,
  FiDollarSign,
  FiPlus,
  FiTrendingDown,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchAccountantDashboardThunk } from '@/connection/thunks/dashboardThunks';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge, Button, Spinner, StickyNote } from '@/components/ui';
import { ErrorState } from '@/components/feedback';
import { AnalogGaugeCard, BarChartCard, StatCard } from '@/components/charts';
import { PageHeader } from '@/components/layout';

export function AccountantDashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { accountant, loading, error } = useAppSelector((s) => s.dashboard);

  useEffect(() => {
    dispatch(fetchAccountantDashboardThunk());
  }, [dispatch]);

  if (loading && !accountant) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" className="text-[var(--accent)]" />
      </div>
    );
  }

  if (error && !accountant) {
    return (
      <ErrorState
        message={error}
        onRetry={() => dispatch(fetchAccountantDashboardThunk())}
      />
    );
  }

  const stats = accountant?.stats;
  const totalFeePool = (stats?.feesThisMonth ?? 0) + (stats?.pendingDues ?? 0);
  const recoveryPct =
    totalFeePool > 0
      ? Math.round(((stats?.feesThisMonth ?? 0) / totalFeePool) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts Overview"
        subtitle={`${formatCurrency(stats?.feesThisMonth ?? 0)} collected this month · ${formatCurrency(stats?.pendingDues ?? 0)} dues outstanding`}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => navigate('/accounts')}
            >
              Record Expense
            </Button>
            <Button leftIcon={<FiPlus />} onClick={() => navigate('/fees')}>
              Collect Fee
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Collected Today"
          value={formatCurrency(stats?.feesToday ?? 0)}
          subtitle={`This month: ${formatCurrency(stats?.feesThisMonth ?? 0)}`}
          icon={<FiCreditCard className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          title="Pending Fee Dues"
          value={formatCurrency(stats?.pendingDues ?? 0)}
          progress={recoveryPct}
          subtitle={`${recoveryPct}% recovered this month`}
          icon={<FiAlertCircle className="h-4 w-4" />}
          tone="danger"
        />
        <StatCard
          title="Expenses (Month)"
          value={formatCurrency(stats?.expensesThisMonth ?? 0)}
          subtitle="Operational & utility vouchers"
          icon={<FiTrendingDown className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          title="Salary Payable"
          value={formatCurrency(stats?.salaryPayable ?? 0)}
          subtitle="Pending monthly payroll"
          icon={<FiDollarSign className="h-4 w-4" />}
          tone="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnalogGaugeCard
            title="Fee Recovery Dial"
            subtitle="Monthly fee collection vs pending dues"
            percentage={recoveryPct}
            centerLabel={`${formatCurrency(stats?.feesThisMonth ?? 0)} collected this month`}
            odometerLabel="YEAR-TO-DATE FEE RECEIPTS"
            odometerValue={formatCurrency(stats?.feesThisYear ?? 0)}
            badge={<Badge variant="success">Accounts</Badge>}
            stats={[
              { label: 'Today Cash/UPI', value: formatCurrency(stats?.feesToday ?? 0) },
              { label: 'Salary Payable', value: formatCurrency(stats?.salaryPayable ?? 0) },
            ]}
          />
        </div>

        <div className="lg:col-span-7 sk-card tk-screwed flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <p className="label-cap">Accountant&apos;s Desk</p>
              <h3 className="font-heading text-lg font-semibold text-[var(--ink)]">
                Voucher &amp; Dues Reminders
              </h3>
            </div>
            <Badge variant="accent">Cash Book</Badge>
          </div>

          <div className="grid gap-5 sm:grid-cols-3 pt-1">
            <StickyNote
              tone="pink"
              tiltDeg={-1.6}
              label="DEFAULTERS"
              title={formatCurrency(stats?.pendingDues ?? 0)}
              body="Send fee reminders or collect overdue tuition balances."
              footer={
                <span className="inline-flex items-center gap-1 text-[#8f2d21]">
                  Fees &amp; dues <FiArrowRight className="h-3 w-3" />
                </span>
              }
              onClick={() => navigate('/fees')}
            />
            <StickyNote
              tone="blue"
              tiltDeg={1.5}
              label="PAYROLL"
              title={formatCurrency(stats?.salaryPayable ?? 0)}
              body="Review pending faculty salary disbursements & payslips."
              footer={
                <span className="inline-flex items-center gap-1 text-[#244473]">
                  Open payroll <FiArrowRight className="h-3 w-3" />
                </span>
              }
              onClick={() => navigate('/salary')}
            />
            <StickyNote
              tone="yellow"
              tiltDeg={-1.1}
              label="MY LEDGER"
              title="Tasks & Reconcile"
              body="Track bank reconciliation & daily accounts checklist."
              footer={
                <span className="inline-flex items-center gap-1">
                  My tasks <FiArrowRight className="h-3 w-3" />
                </span>
              }
              onClick={() => navigate('/tasks')}
            />
          </div>
        </div>
      </div>

      <BarChartCard
        title="Monthly Collection vs Expenses"
        subtitle="Kamla Vidya Mandir income and expense ledger across months"
        data={accountant?.monthlyChart || []}
        xKey="label"
        series={[
          { dataKey: 'collection', name: 'Fee Collection (₹)', color: '#2f6b4f' },
          { dataKey: 'expense', name: 'Expenses (₹)', color: '#a6402f' },
        ]}
      />

      <div className="sk-card tk-screwed">
        <div className="mb-4 flex items-center justify-between px-1">
          <div>
            <p className="label-cap">Recent Cash Book Entries</p>
            <h3 className="font-heading text-lg font-semibold text-[var(--ink)]">
              Recent Fee Receipts
            </h3>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/fees')}>
            View All Receipts
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="ledger">
            <thead>
              <tr>
                <th>Receipt No</th>
                <th>Student</th>
                <th>Period</th>
                <th>Date</th>
                <th>Mode</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {!accountant?.recentPayments.length ? (
                <tr>
                  <td colSpan={6} className="text-center text-xs text-[var(--muted)] py-6">
                    No fee receipts recorded yet.
                  </td>
                </tr>
              ) : (
                accountant.recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs font-semibold text-[var(--ink)]">
                      {p.receiptNo}
                    </td>
                    <td className="font-medium text-[var(--ink)]">
                      {p.student?.name}
                    </td>
                    <td className="text-xs text-[var(--muted)]">
                      {p.invoice?.periodLabel || '—'}
                    </td>
                    <td className="text-xs text-[var(--muted)]">
                      {formatDate(p.paidOn)}
                    </td>
                    <td>
                      <Badge variant="primary">{p.mode}</Badge>
                    </td>
                    <td className="text-right font-semibold text-[var(--green)] tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
