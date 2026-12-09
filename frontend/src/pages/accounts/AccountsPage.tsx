import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  createExpenseThunk,
  deleteExpenseThunk,
  fetchAccountsSummaryThunk,
  fetchExpensesThunk,
} from '@/connection/thunks/accountThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { usePagination } from '@/hooks';
import { PAYMENT_MODE_OPTIONS } from '@/utils/constants';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge, Button, Input, Modal, Select, Tabs } from '@/components/ui';
import { DatePicker, FormField } from '@/components/form';
import { DataTable } from '@/components/table';
import { BarChartCard, StatCard } from '@/components/charts';
import { PageHeader } from '@/components/layout';

export function AccountsPage() {
  const dispatch = useAppDispatch();
  const { expenses, meta, summary, loading } = useAppSelector((s) => s.account);

  const [tab, setTab] = useState('overview');
  const { page, setPage } = usePagination();
  const [modalOpen, setModalOpen] = useState(false);

  const [category, setCategory] = useState('Utilities');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [description, setDescription] = useState('');
  const [paidMode, setPaidMode] = useState('CASH');

  useEffect(() => {
    dispatch(fetchAccountsSummaryThunk());
    dispatch(fetchExpensesThunk({ page }));
  }, [dispatch, page]);

  const handleAddExpense = async () => {
    if (!category || !amount) return;
    const res = await dispatch(
      createExpenseThunk({
        category,
        amount: Number(amount),
        date,
        description,
        paidMode,
      })
    );
    if (createExpenseThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Expense recorded' }));
      setModalOpen(false);
      setAmount('');
      setDescription('');
      dispatch(fetchAccountsSummaryThunk());
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts & Expenses"
        subtitle="Track school income vs expenses, daily cash book, and operational vouchers"
        actions={
          <Button leftIcon={<FiPlus />} onClick={() => setModalOpen(true)}>
            Record Expense
          </Button>
        }
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'overview', label: 'Income vs Expense & Cash Book' },
          { key: 'expenses', label: 'Expenses Log' },
        ]}
      />

      {tab === 'overview' && summary && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Income"
              value={formatCurrency(summary.totalIncome)}
              tone="success"
            />
            <StatCard
              title="Total Expenses (incl. Payroll)"
              value={formatCurrency(summary.totalExpense)}
              tone="danger"
            />
            <StatCard
              title="Net Balance"
              value={formatCurrency(summary.netBalance)}
              tone="primary"
            />
          </div>

          <BarChartCard
            title={`Income vs Expense (${summary.year})`}
            data={summary.monthly}
            xKey="label"
            series={[
              { dataKey: 'income', name: 'Income (₹)', color: '#16A34A' },
              { dataKey: 'expense', name: 'Expense (₹)', color: '#DC2626' },
            ]}
          />

          <div className="rounded-xl border border-border-soft bg-surface p-5">
            <h3 className="mb-3 font-semibold text-text-main">Daily Cash Book</h3>
            <div className="divide-y divide-border-soft max-h-96 overflow-y-auto">
              {summary.cashBook.map((row) => (
                <div
                  key={`${row.type}-${row.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium">{row.description}</p>
                    <p className="text-xs text-text-muted">
                      {formatDate(row.date)} • {row.category} • {row.mode}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={row.type === 'INCOME' ? 'success' : 'danger'}>
                      {row.type}
                    </Badge>
                    <span className="font-semibold">{formatCurrency(row.amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'expenses' && (
        <DataTable
          columns={[
            { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
            { key: 'category', header: 'Category', render: (r) => r.category },
            {
              key: 'desc',
              header: 'Description',
              render: (r) => r.description || '—',
            },
            { key: 'mode', header: 'Mode', render: (r) => <Badge>{r.paidMode}</Badge> },
            {
              key: 'amount',
              header: 'Amount',
              render: (r) => (
                <span className="font-semibold text-danger-600">
                  {formatCurrency(r.amount)}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await dispatch(deleteExpenseThunk(r.id));
                    dispatch(fetchAccountsSummaryThunk());
                  }}
                >
                  <FiTrash2 className="h-4 w-4 text-danger-600" />
                </Button>
              ),
            },
          ]}
          data={expenses}
          keyExtractor={(r) => r.id}
          loading={loading}
          meta={meta}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record School Expense"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddExpense}>Save Expense</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Category" required>
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Electricity, Stationery, Maintenance"
            />
          </FormField>
          <FormField label="Amount (₹)" required>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </FormField>
          <FormField label="Date" required>
            <DatePicker value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
          <FormField label="Payment Mode">
            <Select
              value={paidMode}
              onChange={(e) => setPaidMode(e.target.value)}
              options={PAYMENT_MODE_OPTIONS}
            />
          </FormField>
          <FormField label="Description">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
