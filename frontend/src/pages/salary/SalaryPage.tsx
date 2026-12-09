import { useEffect, useState } from 'react';
import { FiCheck, FiDownload, FiPlus } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchTeachersThunk } from '@/connection/thunks/teacherThunks';
import {
  createSalaryStructureThunk,
  downloadPayslipPdfThunk,
  fetchSalaryPaymentsThunk,
  fetchSalaryStructuresThunk,
  generatePayrollThunk,
  markSalaryPaidThunk,
} from '@/connection/thunks/salaryThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { usePagination } from '@/hooks';
import type { SalaryPayment } from '@/types';
import { MONTH_OPTIONS, PAYMENT_MODE_OPTIONS } from '@/utils/constants';
import { formatCurrency, formatMonthYear } from '@/utils/formatters';
import { Badge, Button, Input, Modal, Select, Tabs } from '@/components/ui';
import { FormField } from '@/components/form';
import { DataTable, type ColumnDef } from '@/components/table';
import { PageHeader } from '@/components/layout';

export function SalaryPage() {
  const dispatch = useAppDispatch();
  const { structures, payments, meta, loading } = useAppSelector((s) => s.salary);
  const { items: teachers } = useAppSelector((s) => s.teacher);

  const [tab, setTab] = useState('payroll');
  const { page, setPage } = usePagination();
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [statusFilter, setStatusFilter] = useState('');

  const [payTarget, setPayTarget] = useState<SalaryPayment | null>(null);
  const [payMode, setPayMode] = useState('BANK');
  const [payRef, setPayRef] = useState('');

  const [structModal, setStructModal] = useState(false);
  const [teacherId, setTeacherId] = useState('');
  const [basic, setBasic] = useState('');
  const [allowances, setAllowances] = useState('0');
  const [deductions, setDeductions] = useState('0');

  const reloadPayments = () => {
    dispatch(
      fetchSalaryPaymentsThunk({
        page,
        month: month ? Number(month) : undefined,
        year: year ? Number(year) : undefined,
        status: statusFilter || undefined,
      })
    );
  };

  useEffect(() => {
    dispatch(fetchTeachersThunk({ limit: 100, status: 'ACTIVE' }));
    dispatch(fetchSalaryStructuresThunk());
  }, [dispatch]);

  useEffect(() => {
    reloadPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, month, year, statusFilter]);

  const handleGenerate = async () => {
    const res = await dispatch(
      generatePayrollThunk({
        month: Number(month),
        year: Number(year),
        deductUnpaidLeave: true,
      })
    );
    if (generatePayrollThunk.fulfilled.match(res)) {
      dispatch(
        addToast({
          variant: 'success',
          message: `Generated ${res.payload.createdCount} payslip(s), skipped ${res.payload.skippedCount}`,
        })
      );
      reloadPayments();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleMarkPaid = async () => {
    if (!payTarget) return;
    const res = await dispatch(
      markSalaryPaidThunk({
        id: payTarget.id,
        mode: payMode,
        reference: payRef || undefined,
      })
    );
    if (markSalaryPaidThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Salary marked as PAID' }));
      setPayTarget(null);
      setPayRef('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleSaveStructure = async () => {
    if (!teacherId || !basic) return;
    const res = await dispatch(
      createSalaryStructureThunk({
        teacherId,
        basic: Number(basic),
        allowances: Number(allowances || 0),
        deductions: Number(deductions || 0),
      })
    );
    if (createSalaryStructureThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Salary structure saved' }));
      setStructModal(false);
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const columns: ColumnDef<SalaryPayment>[] = [
    {
      key: 'payslipNo',
      header: 'Payslip No',
      render: (r) => <span className="font-medium">{r.payslipNo}</span>,
    },
    {
      key: 'teacher',
      header: 'Teacher',
      render: (r) => (
        <div>
          <p className="font-medium">{r.teacher?.name}</p>
          <p className="text-xs text-text-muted">{r.teacher?.employeeId}</p>
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Month',
      render: (r) => formatMonthYear(r.month, r.year),
    },
    {
      key: 'gross',
      header: 'Gross',
      render: (r) => formatCurrency(r.gross),
    },
    {
      key: 'deductions',
      header: 'Deductions',
      render: (r) =>
        formatCurrency(Number(r.deductions) + Number(r.leaveDeduction)),
    },
    {
      key: 'net',
      header: 'Net Pay',
      render: (r) => (
        <span className="font-semibold text-primary-900">
          {formatCurrency(r.net)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'PAID' ? 'success' : 'warning'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1">
          {r.status === 'PENDING' && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<FiCheck />}
              onClick={() => setPayTarget(r)}
            >
              Pay
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => dispatch(downloadPayslipPdfThunk(r.id))}
            aria-label="Download payslip"
          >
            <FiDownload className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salary & Payroll"
        subtitle="Manage staff salary structures, monthly payroll generation, and PDF payslips"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              leftIcon={<FiPlus />}
              onClick={() => setStructModal(true)}
            >
              Set Structure
            </Button>
            <Button onClick={handleGenerate}>Generate Monthly Payroll</Button>
          </div>
        }
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'payroll', label: 'Payroll & Payments' },
          { key: 'structures', label: 'Salary Structures', badge: structures.length },
        ]}
      />

      {tab === 'payroll' && (
        <DataTable
          columns={columns}
          data={payments}
          keyExtractor={(r) => r.id}
          loading={loading}
          meta={meta}
          onPageChange={setPage}
          filters={
            <>
              <div className="w-36">
                <Select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  options={MONTH_OPTIONS}
                />
              </div>
              <div className="w-28">
                <Input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>
              <div className="w-36">
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  placeholder="All Statuses"
                  options={[
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'PAID', label: 'Paid' },
                  ]}
                />
              </div>
            </>
          }
        />
      )}

      {tab === 'structures' && (
        <div className="rounded-xl border border-border-soft bg-surface divide-y divide-border-soft">
          {structures.map((st) => (
            <div
              key={st.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
            >
              <div>
                <p className="font-semibold text-text-main">{st.teacher?.name}</p>
                <p className="text-xs text-text-muted">
                  {st.teacher?.employeeId} • {st.teacher?.designation}
                </p>
              </div>
              <div className="flex gap-6">
                <span>Basic: {formatCurrency(st.basic)}</span>
                <span className="text-success-600">
                  Allowances: {formatCurrency(st.allowances)}
                </span>
                <span className="text-danger-600">
                  Deductions: {formatCurrency(st.deductions)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Pay Salary — ${payTarget?.teacher?.name}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleMarkPaid}>Confirm Payment</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-text-muted">
            Net Payable: <strong>{formatCurrency(payTarget?.net)}</strong>
          </p>
          <FormField label="Payment Mode">
            <Select
              value={payMode}
              onChange={(e) => setPayMode(e.target.value)}
              options={PAYMENT_MODE_OPTIONS}
            />
          </FormField>
          <FormField label="Transaction Reference">
            <Input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="Optional NEFT/UPI ref"
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        isOpen={structModal}
        onClose={() => setStructModal(false)}
        title="Set Teacher Salary Structure"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setStructModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveStructure}>Save Structure</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Teacher" required>
            <Select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              placeholder="Select Teacher"
              options={teachers.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.employeeId})`,
              }))}
            />
          </FormField>
          <FormField label="Basic Salary (₹)" required>
            <Input
              type="number"
              value={basic}
              onChange={(e) => setBasic(e.target.value)}
            />
          </FormField>
          <FormField label="Allowances (₹)">
            <Input
              type="number"
              value={allowances}
              onChange={(e) => setAllowances(e.target.value)}
            />
          </FormField>
          <FormField label="Standard Deductions (₹)">
            <Input
              type="number"
              value={deductions}
              onChange={(e) => setDeductions(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
