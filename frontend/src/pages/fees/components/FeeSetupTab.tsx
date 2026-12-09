import { useEffect, useState } from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  fetchAcademicYearsThunk,
  fetchClassesThunk,
} from '@/connection/thunks/academicThunks';
import {
  createFeeHeadThunk,
  deleteFeeHeadThunk,
  fetchFeeStructuresThunk,
  generateInvoicesThunk,
  upsertFeeStructureThunk,
} from '@/connection/thunks/feeThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { MONTH_OPTIONS } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { Button, Input, Select } from '@/components/ui';
import { FormField } from '@/components/form';

export function FeeSetupTab() {
  const dispatch = useAppDispatch();
  const { heads, structures } = useAppSelector((s) => s.fee);
  const { classes, years } = useAppSelector((s) => s.academic);

  const [headName, setHeadName] = useState('');
  const [yearId, setYearId] = useState('');
  const [classId, setClassId] = useState('');
  const [feeHeadId, setFeeHeadId] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('MONTHLY');

  const [genClassId, setGenClassId] = useState('');
  const [genMonth, setGenMonth] = useState(String(new Date().getMonth() + 1));
  const [genYear, setGenYear] = useState(String(new Date().getFullYear()));
  const [periodLabel, setPeriodLabel] = useState('Dec 2026');

  useEffect(() => {
    dispatch(fetchClassesThunk());
    dispatch(fetchAcademicYearsThunk());
    dispatch(fetchFeeStructuresThunk());
  }, [dispatch]);

  const effectiveYearId =
    yearId || years.find((y) => y.isCurrent)?.id || years[0]?.id || '';

  const handleAddHead = async () => {
    if (!headName.trim()) return;
    const res = await dispatch(createFeeHeadThunk({ name: headName.trim() }));
    if (createFeeHeadThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Fee head created' }));
      setHeadName('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleSaveStructure = async () => {
    if (!effectiveYearId || !classId || !feeHeadId || !amount) return;
    const res = await dispatch(
      upsertFeeStructureThunk({
        academicYearId: effectiveYearId,
        classId,
        feeHeadId,
        amount: Number(amount),
        frequency,
      })
    );
    if (upsertFeeStructureThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Fee structure saved' }));
      setAmount('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleGenerateInvoices = async () => {
    if (!effectiveYearId || !genClassId) {
      dispatch(addToast({ variant: 'error', message: 'Select year and class' }));
      return;
    }
    const res = await dispatch(
      generateInvoicesThunk({
        academicYearId: effectiveYearId,
        classId: genClassId,
        month: Number(genMonth),
        year: Number(genYear),
        periodLabel,
      })
    );
    if (generateInvoicesThunk.fulfilled.match(res)) {
      dispatch(
        addToast({
          variant: 'success',
          message: `Generated ${res.payload.createdCount} invoice(s), skipped ${res.payload.skippedCount}`,
        })
      );
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-soft bg-surface p-5">
        <h3 className="mb-3 font-semibold text-text-main">Generate Monthly Class Invoices</h3>
        <div className="grid gap-3 sm:grid-cols-6 items-end">
          <FormField label="Academic Year">
            <Select
              value={effectiveYearId}
              onChange={(e) => setYearId(e.target.value)}
              options={years.map((y) => ({ value: y.id, label: y.name }))}
            />
          </FormField>
          <FormField label="Class">
            <Select
              value={genClassId}
              onChange={(e) => setGenClassId(e.target.value)}
              placeholder="Select Class"
              options={classes.map((c) => ({ value: c.id, label: c.name }))}
            />
          </FormField>
          <FormField label="Month">
            <Select
              value={genMonth}
              onChange={(e) => setGenMonth(e.target.value)}
              options={MONTH_OPTIONS}
            />
          </FormField>
          <FormField label="Year">
            <Input
              type="number"
              value={genYear}
              onChange={(e) => setGenYear(e.target.value)}
            />
          </FormField>
          <FormField label="Period Label">
            <Input
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
            />
          </FormField>
          <Button onClick={handleGenerateInvoices}>Generate</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border-soft bg-surface p-5 space-y-4">
          <h3 className="font-semibold text-text-main">Fee Heads</h3>
          <div className="flex gap-2">
            <Input
              value={headName}
              onChange={(e) => setHeadName(e.target.value)}
              placeholder="e.g. Lab Fee"
            />
            <Button leftIcon={<FiPlus />} onClick={handleAddHead}>
              Add
            </Button>
          </div>
          <div className="divide-y divide-border-soft">
            {heads.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2 text-sm">
                <span>{h.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await dispatch(deleteFeeHeadThunk(h.id));
                    if (deleteFeeHeadThunk.rejected.match(res)) {
                      dispatch(addToast({ variant: 'error', message: res.payload || 'In use' }));
                    }
                  }}
                  className="text-text-muted hover:text-danger-600 cursor-pointer"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border-soft bg-surface p-5 space-y-4 lg:col-span-2">
          <h3 className="font-semibold text-text-main">Class Fee Structures</h3>
          <div className="grid gap-2.5 sm:grid-cols-5 items-end">
            <FormField label="Class">
              <Select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                placeholder="Class"
                options={classes.map((c) => ({ value: c.id, label: c.name }))}
              />
            </FormField>
            <FormField label="Fee Head">
              <Select
                value={feeHeadId}
                onChange={(e) => setFeeHeadId(e.target.value)}
                placeholder="Head"
                options={heads.map((h) => ({ value: h.id, label: h.name }))}
              />
            </FormField>
            <FormField label="Amount (₹)">
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </FormField>
            <FormField label="Frequency">
              <Select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                options={[
                  { value: 'MONTHLY', label: 'Monthly' },
                  { value: 'QUARTERLY', label: 'Quarterly' },
                  { value: 'HALF_YEARLY', label: 'Half-Yearly' },
                  { value: 'YEARLY', label: 'Yearly' },
                  { value: 'ONE_TIME', label: 'One-Time' },
                ]}
              />
            </FormField>
            <Button onClick={handleSaveStructure}>Save</Button>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-border-soft">
            {structures.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between py-2 text-sm"
              >
                <span>
                  <strong>{st.class?.name}</strong> • {st.feeHead?.name} ({st.frequency})
                </span>
                <span className="font-semibold">{formatCurrency(st.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
