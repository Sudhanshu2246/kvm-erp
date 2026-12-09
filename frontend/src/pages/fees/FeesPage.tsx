import { useEffect, useState } from 'react';
import { FiDownload, FiXCircle } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  cancelPaymentThunk,
  downloadReceiptPdfThunk,
  fetchDefaultersThunk,
  fetchFeeHeadsThunk,
  fetchFeeReportsThunk,
  fetchPaymentsThunk,
  fetchStudentLedgerThunk,
} from '@/connection/thunks/feeThunks';
import { fetchStudentsThunk } from '@/connection/thunks/studentThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useDebounce, usePagination } from '@/hooks';
import type { FeePayment } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge, Button, Input, Modal, Tabs } from '@/components/ui';
import { SearchSelect } from '@/components/form';
import { DataTable, type ColumnDef } from '@/components/table';
import { BarChartCard, StatCard } from '@/components/charts';
import { PageHeader } from '@/components/layout';
import { CollectFeeForm } from './components/CollectFeeForm';
import { FeeSetupTab } from './components/FeeSetupTab';

export function FeesPage() {
  const dispatch = useAppDispatch();
  const {
    heads,
    payments,
    paymentsMeta,
    defaulters,
    defaultersMeta,
    ledger,
    reports,
    loading,
  } = useAppSelector((s) => s.fee);
  const { items: students } = useAppSelector((s) => s.student);

  const [tab, setTab] = useState('collect');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const { page, setPage, resetPage } = usePagination();

  const [cancelTarget, setCancelTarget] = useState<FeePayment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [ledgerStudentId, setLedgerStudentId] = useState('');
  const [ledgerView, setLedgerView] = useState<'monthly' | 'yearly'>('monthly');

  useEffect(() => {
    dispatch(fetchFeeHeadsThunk());
    dispatch(fetchStudentsThunk({ limit: 100, status: 'ACTIVE' }));
  }, [dispatch]);

  useEffect(() => {
    if (tab === 'payments') {
      dispatch(fetchPaymentsThunk({ page, search: debouncedSearch || undefined }));
    } else if (tab === 'defaulters') {
      dispatch(fetchDefaultersThunk({ page, search: debouncedSearch || undefined }));
    } else if (tab === 'reports') {
      dispatch(fetchFeeReportsThunk());
    }
  }, [tab, page, debouncedSearch, dispatch]);

  useEffect(() => {
    if (tab === 'ledger' && ledgerStudentId) {
      dispatch(fetchStudentLedgerThunk(ledgerStudentId));
    }
  }, [tab, ledgerStudentId, dispatch]);

  const handleCancelReceipt = async () => {
    if (!cancelTarget || cancelReason.trim().length < 3) return;
    const res = await dispatch(
      cancelPaymentThunk({ id: cancelTarget.id, cancelReason: cancelReason.trim() })
    );
    if (cancelPaymentThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Receipt cancelled' }));
      setCancelTarget(null);
      setCancelReason('');
      dispatch(fetchPaymentsThunk({ page }));
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const paymentColumns: ColumnDef<FeePayment>[] = [
    {
      key: 'receiptNo',
      header: 'Receipt No',
      render: (r) => <span className="font-medium">{r.receiptNo}</span>,
    },
    {
      key: 'student',
      header: 'Student',
      render: (r) => (
        <div>
          <p className="font-medium">{r.student?.name}</p>
          <p className="text-xs text-text-muted">{r.student?.admissionNo}</p>
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Period',
      render: (r) => r.invoice?.periodLabel || '—',
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (r) => (
        <span className="font-semibold">{formatCurrency(r.amount)}</span>
      ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (r) => <Badge variant="primary">{r.mode}</Badge>,
    },
    {
      key: 'paidOn',
      header: 'Date',
      render: (r) => formatDate(r.paidOn),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) =>
        r.isCancelled ? (
          <Badge variant="danger">Cancelled</Badge>
        ) : (
          <Badge variant="success">Valid</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              dispatch(downloadReceiptPdfThunk({ id: r.id, receiptNo: r.receiptNo }))
            }
            aria-label="Download receipt"
          >
            <FiDownload className="h-4 w-4" />
          </Button>
          {!r.isCancelled && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCancelTarget(r)}
              aria-label="Cancel receipt"
            >
              <FiXCircle className="h-4 w-4 text-danger-600" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees & Receipts"
        subtitle="Collect fees, print PDF receipts, track student ledgers, and manage dues"
      />

      <Tabs
        activeKey={tab}
        onChange={(next) => {
          setTab(next);
          resetPage();
        }}
        items={[
          { key: 'collect', label: 'Collect Fee' },
          { key: 'payments', label: 'Payments & Receipts' },
          { key: 'defaulters', label: 'Dues / Defaulters' },
          { key: 'ledger', label: 'Student Ledger' },
          { key: 'setup', label: 'Heads, Structures & Invoices' },
          { key: 'reports', label: 'Collection Reports' },
        ]}
      />

      {tab === 'collect' && (
        <CollectFeeForm
          feeHeads={heads}
          onCollected={() => dispatch(fetchPaymentsThunk({ page: 1 }))}
        />
      )}

      {tab === 'payments' && (
        <DataTable
          columns={paymentColumns}
          data={payments}
          keyExtractor={(r) => r.id}
          loading={loading}
          meta={paymentsMeta}
          onPageChange={setPage}
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            resetPage();
          }}
          searchPlaceholder="Search receipt no or student..."
        />
      )}

      {tab === 'defaulters' && (
        <DataTable
          columns={[
            {
              key: 'student',
              header: 'Student',
              render: (r) => (
                <div>
                  <p className="font-medium">{r.student.name}</p>
                  <p className="text-xs text-text-muted">{r.student.admissionNo}</p>
                </div>
              ),
            },
            {
              key: 'class',
              header: 'Class',
              render: (r) => `${r.student.class?.name || ''} ${r.student.section?.name || ''}`,
            },
            {
              key: 'phone',
              header: 'Guardian Phone',
              render: (r) => r.student.guardianPhone,
            },
            {
              key: 'invoices',
              header: 'Pending Invoices',
              render: (r) => `${r.pendingInvoices} (${r.overdueCount} overdue)`,
            },
            {
              key: 'due',
              header: 'Pending Due',
              render: (r) => (
                <span className="font-semibold text-danger-600">
                  {formatCurrency(r.pendingDue)}
                </span>
              ),
            },
          ]}
          data={defaulters}
          keyExtractor={(r) => r.student.id}
          meta={defaultersMeta}
          onPageChange={setPage}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            resetPage();
          }}
          searchPlaceholder="Search student name or admission no..."
        />
      )}

      {tab === 'ledger' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-soft bg-surface p-4">
            <div className="w-full sm:w-80">
              <SearchSelect
                value={ledgerStudentId}
                onChange={setLedgerStudentId}
                placeholder="Select student for ledger..."
                options={students.map((s) => ({
                  value: s.id,
                  label: `${s.name} (${s.admissionNo})`,
                }))}
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={ledgerView === 'monthly' ? 'primary' : 'outline'}
                onClick={() => setLedgerView('monthly')}
              >
                Month-wise
              </Button>
              <Button
                size="sm"
                variant={ledgerView === 'yearly' ? 'primary' : 'outline'}
                onClick={() => setLedgerView('yearly')}
              >
                Year-wise
              </Button>
            </div>
          </div>

          {ledger && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard title="Total Billed" value={formatCurrency(ledger.totals.billed)} />
                <StatCard
                  title="Total Paid"
                  value={formatCurrency(ledger.totals.paid)}
                  tone="success"
                />
                <StatCard
                  title="Net Due"
                  value={formatCurrency(ledger.totals.due)}
                  tone="danger"
                />
              </div>

              {ledgerView === 'monthly' ? (
                <div className="rounded-xl border border-border-soft bg-surface p-5 divide-y divide-border-soft">
                  {ledger.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium">{inv.periodLabel}</p>
                        <p className="text-xs text-text-muted">Due {formatDate(inv.dueDate)}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span>Total: {formatCurrency(inv.totalAmount)}</span>
                        <span className="text-success-600">
                          Paid: {formatCurrency(inv.paidAmount)}
                        </span>
                        <Badge
                          variant={
                            inv.status === 'PAID'
                              ? 'success'
                              : inv.status === 'OVERDUE'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {inv.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-border-soft bg-surface p-5 divide-y divide-border-soft">
                  {ledger.yearlyBreakdown.map((yr) => (
                    <div
                      key={yr.academicYear}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <span className="font-semibold">
                        {yr.academicYear} ({yr.invoiceCount} invoices)
                      </span>
                      <div className="flex gap-4">
                        <span>Billed: {formatCurrency(yr.billed)}</span>
                        <span className="text-success-600">Paid: {formatCurrency(yr.paid)}</span>
                        <span className="text-danger-600">Due: {formatCurrency(yr.due)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'setup' && <FeeSetupTab />}

      {tab === 'reports' && reports && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Collected Today"
              value={formatCurrency(reports.totals.today)}
              tone="primary"
            />
            <StatCard
              title="Collected This Month"
              value={formatCurrency(reports.totals.thisMonth)}
              tone="success"
            />
            <StatCard
              title="Collected This Year"
              value={formatCurrency(reports.totals.thisYear)}
              tone="accent"
            />
          </div>
          <BarChartCard
            title={`Monthly Fee Collection (${reports.year})`}
            data={reports.byMonth}
            xKey="label"
            series={[{ dataKey: 'amount', name: 'Collection (₹)' }]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border-soft bg-surface p-5">
              <h4 className="mb-3 font-semibold">By Payment Mode</h4>
              <div className="space-y-2 text-sm">
                {reports.byMode.map((m) => (
                  <div key={m.mode} className="flex justify-between">
                    <span>{m.mode}</span>
                    <span className="font-semibold">{formatCurrency(m.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-border-soft bg-surface p-5">
              <h4 className="mb-3 font-semibold">By Class</h4>
              <div className="space-y-2 text-sm max-h-56 overflow-y-auto">
                {reports.byClass.map((c) => (
                  <div key={c.classId} className="flex justify-between">
                    <span>{c.className}</span>
                    <span className="font-semibold">{formatCurrency(c.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Receipt ${cancelTarget?.receiptNo}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Close
            </Button>
            <Button
              variant="danger"
              disabled={cancelReason.trim().length < 3}
              onClick={handleCancelReceipt}
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <Input
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Reason for cancellation (required)"
        />
      </Modal>
    </div>
  );
}
