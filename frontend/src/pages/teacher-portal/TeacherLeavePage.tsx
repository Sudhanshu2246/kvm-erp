import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { FiPlus } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  cancelLeaveRequestThunk,
  createLeaveRequestThunk,
  fetchLeaveBalancesThunk,
  fetchLeaveRequestsThunk,
  fetchLeaveTypesThunk,
} from '@/connection/thunks/leaveThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { formatDate } from '@/utils/formatters';
import { Badge, Button, Input, Modal, Select } from '@/components/ui';
import { DatePicker, FileUpload, FormField } from '@/components/form';
import { DataTable } from '@/components/table';
import { PageHeader } from '@/components/layout';

export function TeacherLeavePage() {
  const dispatch = useAppDispatch();
  const { types, balances, requests, meta, loading } = useAppSelector(
    (s) => s.leave
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [fromDate, setFromDate] = useState(dayjs().add(1, 'day').format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(dayjs().add(1, 'day').format('YYYY-MM-DD'));
  const [reason, setReason] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);

  const reload = () => {
    dispatch(fetchLeaveTypesThunk());
    dispatch(fetchLeaveBalancesThunk());
    dispatch(fetchLeaveRequestsThunk());
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectiveLeaveTypeId = leaveTypeId || types[0]?.id || '';

  const handleSubmit = async () => {
    const fd = new FormData();
    fd.append('leaveTypeId', effectiveLeaveTypeId);
    fd.append('fromDate', fromDate);
    fd.append('toDate', toDate);
    fd.append('reason', reason);
    if (attachment) fd.append('attachment', attachment);

    const res = await dispatch(createLeaveRequestThunk(fd));
    if (createLeaveRequestThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Leave request submitted' }));
      setModalOpen(false);
      setReason('');
      setAttachment(null);
      reload();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Leave"
        subtitle="Check your leave balances and submit or track leave applications"
        actions={
          <Button leftIcon={<FiPlus />} onClick={() => setModalOpen(true)}>
            Apply for Leave
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {balances.map((lb) => (
          <div
            key={lb.leaveTypeId}
            className="rounded-xl border border-border-soft bg-surface p-4"
          >
            <p className="text-xs font-medium text-text-muted">
              {lb.leaveTypeName}
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-primary-900">
              {lb.isUnlimited ? 'Unlimited' : `${lb.remaining} left`}
            </p>
            <p className="text-xs text-text-muted">
              Used: {lb.used} / {lb.isUnlimited ? '∞' : lb.yearlyQuota}
            </p>
          </div>
        ))}
      </div>

      <DataTable
        columns={[
          { key: 'type', header: 'Type', render: (r) => r.leaveType?.name },
          {
            key: 'dates',
            header: 'Dates',
            render: (r) =>
              `${formatDate(r.fromDate)} – ${formatDate(r.toDate)} (${r.days}d)`,
          },
          { key: 'reason', header: 'Reason', render: (r) => r.reason },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <Badge
                variant={
                  r.status === 'APPROVED'
                    ? 'success'
                    : r.status === 'REJECTED'
                      ? 'danger'
                      : r.status === 'PENDING'
                        ? 'warning'
                        : 'neutral'
                }
              >
                {r.status}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) =>
              r.status === 'PENDING' ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => dispatch(cancelLeaveRequestThunk(r.id))}
                >
                  Cancel
                </Button>
              ) : (
                <span className="text-xs text-text-muted">{r.remarks || '—'}</span>
              ),
          },
        ]}
        data={requests}
        keyExtractor={(r) => r.id}
        loading={loading}
        meta={meta}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Apply for Leave"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>Submit Request</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Leave Type" required>
            <Select
              value={effectiveLeaveTypeId}
              onChange={(e) => setLeaveTypeId(e.target.value)}
              options={types.map((t) => ({ value: t.id, label: t.name }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="From Date" required>
              <DatePicker
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </FormField>
            <FormField label="To Date" required>
              <DatePicker
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Reason" required>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for leave"
            />
          </FormField>
          <FormField label="Supporting Document (Optional)">
            <FileUpload
              accept=".pdf,image/jpeg,image/png"
              maxSizeMB={5}
              label="Attach File"
              onFileSelect={setAttachment}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
