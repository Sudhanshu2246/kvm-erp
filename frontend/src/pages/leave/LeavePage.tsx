import { useEffect, useState } from 'react';
import { FiCheck, FiX } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  fetchLeaveCalendarThunk,
  fetchLeaveRequestsThunk,
  fetchLeaveTypesThunk,
  reviewLeaveRequestThunk,
} from '@/connection/thunks/leaveThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth, usePagination } from '@/hooks';
import { UserRole, type LeaveRequest } from '@/types';
import { formatDate } from '@/utils/formatters';
import { Badge, Button, Input, Modal, Select, Tabs } from '@/components/ui';
import { DataTable } from '@/components/table';
import { PageHeader } from '@/components/layout';

export function LeavePage() {
  const dispatch = useAppDispatch();
  const { hasRole } = useAuth();
  const canApprove = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);

  const { requests, meta, types, calendar, loading } = useAppSelector((s) => s.leave);
  const [tab, setTab] = useState('requests');
  const [statusFilter, setStatusFilter] = useState('');
  const { page, setPage } = usePagination();

  const [reviewTarget, setReviewTarget] = useState<{
    req: LeaveRequest;
    decision: 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [remarks, setRemarks] = useState('');
  const [substitutes, setSubstitutes] = useState<
    Array<{
      dayOfWeek: string;
      period: { name: string };
      class: { name: string };
      section: { name: string };
      freeTeachers: Array<{ id: string; name: string }>;
    }>
  >([]);

  useEffect(() => {
    dispatch(fetchLeaveTypesThunk());
    dispatch(
      fetchLeaveCalendarThunk({
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
      })
    );
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchLeaveRequestsThunk({ page, status: statusFilter || undefined }));
  }, [page, statusFilter, dispatch]);

  const handleReview = async () => {
    if (!reviewTarget) return;
    const res = await dispatch(
      reviewLeaveRequestThunk({
        id: reviewTarget.req.id,
        status: reviewTarget.decision,
        remarks,
      })
    );
    if (reviewLeaveRequestThunk.fulfilled.match(res)) {
      dispatch(
        addToast({
          variant: 'success',
          message: `Leave request ${reviewTarget.decision.toLowerCase()}`,
        })
      );
      setSubstitutes(res.payload.substituteSuggestions || []);
      setReviewTarget(null);
      setRemarks('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Management"
        subtitle="Review teacher leave requests, view leave calendar, and configure quotas"
      />

      {substitutes.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-accent-100/60 p-4 text-sm">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-primary-900">
              Suggested Free Substitute Teachers
            </h4>
            <button
              type="button"
              onClick={() => setSubstitutes([])}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {substitutes.map((s, idx) => (
              <li key={idx}>
                <strong>
                  {s.dayOfWeek} {s.period.name} ({s.class.name} {s.section.name}):
                </strong>{' '}
                {s.freeTeachers.length > 0
                  ? s.freeTeachers.map((t) => t.name).join(', ')
                  : 'No free teachers available'}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'requests', label: 'Approval Queue' },
          { key: 'calendar', label: 'Leave Calendar' },
          { key: 'types', label: 'Leave Quotas', badge: types.length },
        ]}
      />

      {tab === 'requests' && (
        <DataTable
          columns={[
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
              key: 'type',
              header: 'Leave Type',
              render: (r) => r.leaveType?.name,
            },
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
                canApprove && r.status === 'PENDING' ? (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<FiCheck />}
                      onClick={() => setReviewTarget({ req: r, decision: 'APPROVED' })}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<FiX />}
                      onClick={() => setReviewTarget({ req: r, decision: 'REJECTED' })}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-text-muted">{r.remarks || '—'}</span>
                ),
            },
          ]}
          data={requests}
          keyExtractor={(r) => r.id}
          loading={loading}
          meta={meta}
          onPageChange={setPage}
          filters={
            <div className="w-40">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="All Statuses"
                options={[
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'REJECTED', label: 'Rejected' },
                ]}
              />
            </div>
          }
        />
      )}

      {tab === 'calendar' && (
        <div className="rounded-xl border border-border-soft bg-surface p-5 space-y-3">
          <h3 className="font-semibold text-text-main">Approved Leaves This Month</h3>
          {calendar.length === 0 ? (
            <p className="text-sm text-text-muted">No approved leaves this month.</p>
          ) : (
            <div className="divide-y divide-border-soft">
              {calendar.map((c) => (
                <div key={c.id} className="flex justify-between py-2.5 text-sm">
                  <span>
                    <strong>{c.teacher?.name}</strong> — {c.leaveType?.name}
                  </span>
                  <span className="text-text-muted">
                    {formatDate(c.fromDate)} to {formatDate(c.toDate)} ({c.days}d)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'types' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {types.map((t) => (
            <div key={t.id} className="rounded-xl border border-border-soft bg-surface p-4">
              <p className="font-semibold text-text-main">{t.name}</p>
              <p className="mt-1 text-sm text-text-muted">
                Quota: {t.isUnlimited ? 'Unlimited' : `${t.yearlyQuota} days/year`}
              </p>
              <Badge variant={t.isPaid ? 'success' : 'neutral'} className="mt-2">
                {t.isPaid ? 'Paid Leave' : 'Unpaid'}
              </Badge>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`${reviewTarget?.decision === 'APPROVED' ? 'Approve' : 'Reject'} Leave Request`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={reviewTarget?.decision === 'APPROVED' ? 'primary' : 'danger'}
              onClick={handleReview}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-text-muted">
            Teacher: <strong>{reviewTarget?.req.teacher?.name}</strong> ({reviewTarget?.req.days} day(s))
          </p>
          <Input
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Optional remarks"
          />
        </div>
      </Modal>
    </div>
  );
}
