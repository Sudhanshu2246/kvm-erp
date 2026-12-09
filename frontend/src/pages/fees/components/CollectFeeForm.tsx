import { useEffect, useMemo, useState } from 'react';
import { FiCheckCircle, FiPrinter } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchStudentsThunk } from '@/connection/thunks/studentThunks';
import {
  collectPaymentThunk,
  downloadReceiptPdfThunk,
  fetchInvoicesThunk,
} from '@/connection/thunks/feeThunks';
import { addToast } from '@/connection/slices/toastSlice';
import type { FeeHead, FeeInvoice, FeePayment } from '@/types';
import { PAYMENT_MODE_OPTIONS } from '@/utils/constants';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge, Button, Input, Select } from '@/components/ui';
import { FormField, SearchSelect } from '@/components/form';

interface Props {
  feeHeads: FeeHead[];
  onCollected: () => void;
}

export function CollectFeeForm({ feeHeads, onCollected }: Props) {
  const dispatch = useAppDispatch();
  const { items: students } = useAppSelector((s) => s.student);
  const { invoices } = useAppSelector((s) => s.fee);

  const [studentId, setStudentId] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [discount, setDiscount] = useState('0');
  const [fine, setFine] = useState('0');
  const [mode, setMode] = useState('UPI');
  const [reference, setReference] = useState('');
  const [periodLabel, setPeriodLabel] = useState('Advance Fee');
  const [adHocHeadId, setAdHocHeadId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastPayment, setLastPayment] = useState<FeePayment | null>(null);

  useEffect(() => {
    dispatch(fetchStudentsThunk({ limit: 100, status: 'ACTIVE' }));
  }, [dispatch]);

  useEffect(() => {
    if (studentId) {
      dispatch(fetchInvoicesThunk({ studentId, limit: 50 }));
    }
  }, [studentId, dispatch]);

  const studentInvoices = useMemo(
    () =>
      invoices.filter(
        (inv) => inv.studentId === studentId && inv.status !== 'PAID'
      ),
    [invoices, studentId]
  );

  const selectedInvoice: FeeInvoice | undefined = useMemo(
    () => studentInvoices.find((i) => i.id === selectedInvoiceId),
    [studentInvoices, selectedInvoiceId]
  );

  const handleSelectInvoice = (inv: FeeInvoice) => {
    if (inv.id === selectedInvoiceId) {
      setSelectedInvoiceId('');
      return;
    }
    setSelectedInvoiceId(inv.id);
    const invFine = Number(inv.suggestedFine ?? inv.fine ?? 0);
    const invDiscount = Number(inv.discount || 0);
    const due = Math.max(
      0,
      Number(inv.totalAmount) - invDiscount + invFine - Number(inv.paidAmount)
    );
    setDiscount(String(invDiscount));
    setFine(String(invFine));
    setAmount(due.toFixed(2));
  };

  const livePayable = useMemo(() => {
    if (selectedInvoice) {
      const due = Math.max(
        0,
        Number(selectedInvoice.totalAmount) -
          Number(discount || 0) +
          Number(fine || 0) -
          Number(selectedInvoice.paidAmount)
      );
      return due;
    }
    return Math.max(0, Number(amount || 0) - Number(discount || 0) + Number(fine || 0));
  }, [selectedInvoice, amount, discount, fine]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) {
      dispatch(addToast({ variant: 'error', message: 'Please select a student' }));
      return;
    }
    const payAmt = Number(amount);
    if (!payAmt || payAmt <= 0) {
      dispatch(addToast({ variant: 'error', message: 'Enter valid payment amount' }));
      return;
    }

    setSubmitting(true);
    const res = await dispatch(
      collectPaymentThunk({
        studentId,
        invoiceId: selectedInvoiceId || undefined,
        amount: payAmt,
        discount: Number(discount || 0),
        fine: Number(fine || 0),
        mode,
        reference: reference || undefined,
        ...(!selectedInvoiceId
          ? {
              periodLabel,
              items: adHocHeadId ? [{ feeHeadId: adHocHeadId, amount: payAmt }] : undefined,
            }
          : {}),
      })
    );
    setSubmitting(false);

    if (collectPaymentThunk.fulfilled.match(res)) {
      setLastPayment(res.payload);
      dispatch(
        addToast({
          variant: 'success',
          message: `Receipt ${res.payload.receiptNo} generated`,
        })
      );
      dispatch(fetchInvoicesThunk({ studentId, limit: 50 }));
      setAmount('');
      setReference('');
      onCollected();
    } else {
      dispatch(
        addToast({
          variant: 'error',
          message: res.payload || 'Failed to record fee payment',
        })
      );
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border-soft bg-surface p-6 lg:col-span-2"
      >
        <h3 className="font-heading text-base font-semibold text-text-main">
          Collect Fee Payment
        </h3>

        <FormField label="Search Student" required>
          <SearchSelect
            value={studentId}
            onChange={(id) => {
              setStudentId(id);
              setSelectedInvoiceId('');
            }}
            placeholder="Type student name or admission no..."
            options={students.map((s) => ({
              value: s.id,
              label: `${s.name} (${s.admissionNo})`,
              sublabel: `${s.class?.name || ''} ${s.section?.name || ''} • Ph: ${s.guardianPhone}`,
            }))}
          />
        </FormField>

        {studentId && (
          <div className="rounded-lg border border-border-soft bg-bg-app/60 p-3">
            <p className="mb-2 text-xs font-semibold uppercase text-text-muted">
              Pending Invoices ({studentInvoices.length})
            </p>
            {studentInvoices.length === 0 ? (
              <p className="text-xs text-text-muted">
                No pending invoices. You can still collect an advance/ad-hoc payment below.
              </p>
            ) : (
              <div className="space-y-1.5">
                {studentInvoices.map((inv) => {
                  const balance = Math.max(
                    0,
                    Number(inv.totalAmount) -
                      Number(inv.discount) +
                      Number(inv.suggestedFine ?? inv.fine) -
                      Number(inv.paidAmount)
                  );
                  const active = inv.id === selectedInvoiceId;
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => handleSelectInvoice(inv)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm cursor-pointer ${
                        active
                          ? 'border-primary-700 bg-primary-100/60'
                          : 'border-border-soft bg-surface hover:bg-bg-app'
                      }`}
                    >
                      <div>
                        <span className="font-medium">{inv.periodLabel}</span>
                        <span className="ml-2 text-xs text-text-muted">
                          Due {formatDate(inv.dueDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={inv.status === 'OVERDUE' ? 'danger' : 'warning'}>
                          {inv.status}
                        </Badge>
                        <span className="font-semibold">{formatCurrency(balance)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!selectedInvoiceId && (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Fee Head (Ad-hoc / Advance)">
              <Select
                value={adHocHeadId}
                onChange={(e) => setAdHocHeadId(e.target.value)}
                placeholder="Select Fee Head"
                options={feeHeads.map((h) => ({ value: h.id, label: h.name }))}
              />
            </FormField>
            <FormField label="Period Label">
              <Input
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
              />
            </FormField>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Discount (₹)">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </FormField>
          <FormField label="Late Fine (₹)">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={fine}
              onChange={(e) => setFine(e.target.value)}
            />
          </FormField>
          <FormField label="Amount Paying Now (₹)" required>
            <Input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Payment Mode" required>
            <Select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              options={PAYMENT_MODE_OPTIONS}
            />
          </FormField>
          <FormField label="Transaction / Cheque Ref">
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Optional reference number"
            />
          </FormField>
        </div>

        <div className="flex items-center justify-between border-t border-border-soft pt-4">
          <div>
            <p className="text-xs text-text-muted">Live Payable / Collecting</p>
            <p className="font-heading text-xl font-bold text-primary-900">
              {formatCurrency(amount || livePayable)}
            </p>
          </div>
          <Button type="submit" loading={submitting} size="lg">
            Collect & Generate Receipt
          </Button>
        </div>
      </form>

      <div className="rounded-xl border border-border-soft bg-surface p-6 space-y-4">
        <h3 className="font-heading text-base font-semibold text-text-main">
          Receipt Preview
        </h3>
        {lastPayment ? (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 text-success-600 font-semibold">
              <FiCheckCircle className="h-5 w-5" />
              <span>Payment Recorded</span>
            </div>
            <div className="rounded-lg bg-bg-app p-3 space-y-1">
              <p>
                <strong>Receipt No:</strong> {lastPayment.receiptNo}
              </p>
              <p>
                <strong>Student:</strong> {lastPayment.student?.name}
              </p>
              <p>
                <strong>Amount:</strong> {formatCurrency(lastPayment.amount)}
              </p>
              <p>
                <strong>Mode:</strong> {lastPayment.mode}
              </p>
            </div>
            <Button
              variant="secondary"
              className="w-full"
              leftIcon={<FiPrinter />}
              onClick={() =>
                dispatch(
                  downloadReceiptPdfThunk({
                    id: lastPayment.id,
                    receiptNo: lastPayment.receiptNo,
                  })
                )
              }
            >
              Print / Download PDF Receipt
            </Button>
          </div>
        ) : (
          <p className="text-sm text-text-muted">
            Select a student, review dues or enter fee details, and submit to
            generate an official Kamla Vidya Mandir PDF receipt.
          </p>
        )}
      </div>
    </div>
  );
}
