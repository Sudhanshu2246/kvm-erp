import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiDownload, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  addTeacherAssignmentThunk,
  fetchTeacherDetailThunk,
  removeTeacherAssignmentThunk,
} from '@/connection/thunks/teacherThunks';
import { fetchClassesThunk, fetchSubjectsThunk } from '@/connection/thunks/academicThunks';
import { downloadPayslipPdfThunk } from '@/connection/thunks/salaryThunks';
import { fetchTeacherTimetableThunk } from '@/connection/thunks/timetableThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { Avatar, Badge, Button, Select, Spinner, Tabs } from '@/components/ui';
import { PageHeader } from '@/components/layout';
import { formatCurrency, formatDate, formatMonthYear } from '@/utils/formatters';
import { useAuth } from '@/hooks';
import { UserRole } from '@/types';

export function TeacherDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { hasRole } = useAuth();
  const canEdit = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);

  const { selected, detailLoading } = useAppSelector((s) => s.teacher);
  const { classes, subjects } = useAppSelector((s) => s.academic);
  const { currentView: schedule } = useAppSelector((s) => s.timetable);

  const [tab, setTab] = useState('profile');
  const [assignClassId, setAssignClassId] = useState('');
  const [assignSectionId, setAssignSectionId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');

  useEffect(() => {
    if (!id) return;
    dispatch(fetchTeacherDetailThunk(id));
    dispatch(fetchTeacherTimetableThunk(id));
    dispatch(fetchClassesThunk());
    dispatch(fetchSubjectsThunk());
  }, [id, dispatch]);

  const selectedClass = classes.find((c) => c.id === assignClassId);

  const handleAssign = async () => {
    if (!id || !assignClassId || !assignSectionId || !assignSubjectId) return;
    const res = await dispatch(
      addTeacherAssignmentThunk({
        teacherId: id,
        classId: assignClassId,
        sectionId: assignSectionId,
        subjectId: assignSubjectId,
      })
    );
    if (addTeacherAssignmentThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Class assignment added' }));
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  if (detailLoading || !selected) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" className="text-primary-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={selected.name}
        subtitle={`${selected.employeeId} • ${selected.designation}`}
        actions={
          <Button
            variant="outline"
            leftIcon={<FiArrowLeft />}
            onClick={() => navigate('/teachers')}
          >
            Back to Teachers
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border-soft bg-surface p-5">
        <Avatar src={selected.photoUrl} name={selected.name} size="xl" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-lg font-bold">{selected.name}</h2>
            <Badge variant={selected.status === 'ACTIVE' ? 'success' : 'neutral'}>
              {selected.status}
            </Badge>
          </div>
          <p className="text-sm text-text-muted">
            {selected.qualification} • Joined {formatDate(selected.joiningDate)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selected.subjects?.map((s) => (
              <Badge key={s.id} variant="primary">
                {s.subject.name}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'profile', label: 'Profile' },
          { key: 'assignments', label: 'Assignments', badge: selected.assignments?.length ?? 0 },
          { key: 'schedule', label: 'Schedule' },
          { key: 'salary', label: 'Salary' },
          { key: 'leave', label: 'Leave Balances' },
        ]}
      />

      {tab === 'profile' && (
        <div className="grid gap-4 rounded-xl border border-border-soft bg-surface p-6 sm:grid-cols-2">
          <div>
            <p className="text-xs text-text-muted">Phone</p>
            <p className="font-medium">{selected.phone}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Email</p>
            <p className="font-medium">{selected.email || selected.user?.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Bank Name</p>
            <p className="font-medium">{selected.bankName || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Account / IFSC</p>
            <p className="font-medium">
              {selected.accountNo || '—'} {selected.ifsc ? `(${selected.ifsc})` : ''}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-text-muted">Address</p>
            <p className="font-medium">{selected.address}</p>
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-4 rounded-xl border border-border-soft bg-surface p-6">
          {canEdit && (
            <div className="flex flex-wrap items-end gap-2 border-b border-border-soft pb-4">
              <div className="w-40">
                <Select
                  value={assignClassId}
                  onChange={(e) => {
                    setAssignClassId(e.target.value);
                    const c = classes.find((x) => x.id === e.target.value);
                    setAssignSectionId(c?.sections[0]?.id || '');
                  }}
                  placeholder="Class"
                  options={classes.map((c) => ({ value: c.id, label: c.name }))}
                />
              </div>
              <div className="w-32">
                <Select
                  value={assignSectionId}
                  onChange={(e) => setAssignSectionId(e.target.value)}
                  placeholder="Section"
                  options={(selectedClass?.sections || []).map((s) => ({
                    value: s.id,
                    label: s.name,
                  }))}
                />
              </div>
              <div className="w-44">
                <Select
                  value={assignSubjectId}
                  onChange={(e) => setAssignSubjectId(e.target.value)}
                  placeholder="Subject"
                  options={subjects.map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>
              <Button leftIcon={<FiPlus />} onClick={handleAssign}>
                Assign
              </Button>
            </div>
          )}

          {selected.assignments?.length ? (
            <div className="divide-y divide-border-soft">
              {selected.assignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    {a.class.name} ({a.section.name}) — <strong>{a.subject.name}</strong>
                  </span>
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        dispatch(
                          removeTeacherAssignmentThunk({
                            teacherId: selected.id,
                            assignmentId: a.id,
                          })
                        )
                      }
                    >
                      <FiTrash2 className="h-4 w-4 text-danger-600" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">No class assignments recorded.</p>
          )}
        </div>
      )}

      {tab === 'schedule' && (
        <div className="rounded-xl border border-border-soft bg-surface p-6">
          {schedule?.entries.length ? (
            <div className="divide-y divide-border-soft">
              {schedule.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <Badge variant="primary" className="mr-2">
                      {entry.dayOfWeek}
                    </Badge>
                    <span className="font-medium">
                      {entry.period?.name} ({entry.period?.startTime}–{entry.period?.endTime})
                    </span>
                  </div>
                  <span>
                    {entry.class?.name} {entry.section?.name} •{' '}
                    <strong>{entry.subject?.name}</strong>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">No scheduled periods yet.</p>
          )}
        </div>
      )}

      {tab === 'salary' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border-soft bg-surface p-5">
            <h3 className="mb-3 font-semibold">Latest Salary Structure</h3>
            {selected.salaryStructures?.[0] ? (
              <div className="grid gap-3 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-xs text-text-muted">Basic</p>
                  <p className="font-semibold">
                    {formatCurrency(selected.salaryStructures[0].basic)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Allowances</p>
                  <p className="font-semibold text-success-600">
                    {formatCurrency(selected.salaryStructures[0].allowances)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Deductions</p>
                  <p className="font-semibold text-danger-600">
                    {formatCurrency(selected.salaryStructures[0].deductions)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-text-muted">No salary structure configured.</p>
            )}
          </div>

          <div className="rounded-xl border border-border-soft bg-surface p-5">
            <h3 className="mb-3 font-semibold">Payslip History</h3>
            {selected.salaryPayments?.length ? (
              <div className="divide-y divide-border-soft">
                {selected.salaryPayments.map((sp) => (
                  <div
                    key={sp.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {formatMonthYear(sp.month, sp.year)} ({sp.payslipNo})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatCurrency(sp.net)}</span>
                      <Badge variant={sp.status === 'PAID' ? 'success' : 'warning'}>
                        {sp.status}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<FiDownload />}
                        onClick={() => dispatch(downloadPayslipPdfThunk(sp.id))}
                      >
                        Payslip
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-muted">No payslips generated.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'leave' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {selected.leaveBalances?.length ? (
            selected.leaveBalances.map((lb) => (
              <div
                key={lb.id}
                className="rounded-xl border border-border-soft bg-surface p-4"
              >
                <p className="text-xs text-text-muted">{lb.leaveType.name}</p>
                <p className="mt-1 text-xl font-bold text-primary-900">
                  {lb.used} used
                </p>
                <p className="text-xs text-text-muted">
                  Quota: {lb.leaveType.isUnlimited ? 'Unlimited' : lb.leaveType.yearlyQuota}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-text-muted">No leave used this year.</p>
          )}
        </div>
      )}
    </div>
  );
}
