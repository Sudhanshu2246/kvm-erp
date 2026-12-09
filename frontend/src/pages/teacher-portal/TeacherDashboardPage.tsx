import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  FiArrowRight,
  FiCalendar,
  FiCheckSquare,
  FiClock,
  FiFileText,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchTeacherDashboardThunk } from '@/connection/thunks/dashboardThunks';
import { useAuth } from '@/hooks';
import { formatDate } from '@/utils/formatters';
import { Badge, Button, Spinner, StickyNote } from '@/components/ui';
import { ErrorState } from '@/components/feedback';
import { AnalogGaugeCard, StatCard } from '@/components/charts';
import { PageHeader } from '@/components/layout';
import { TeacherTasksWidget } from './components/TeacherTasksWidget';

export function TeacherDashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { teacher: data, loading, error } = useAppSelector((s) => s.dashboard);
  const taskSummary = useAppSelector((s) => s.task.summary);

  useEffect(() => {
    dispatch(fetchTeacherDashboardThunk());
  }, [dispatch]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" className="text-[var(--accent)]" />
      </div>
    );
  }

  const totalTasks = (taskSummary?.open ?? 0) + (taskSummary?.completed ?? 0);
  const taskPct =
    totalTasks > 0 ? Math.round(((taskSummary?.completed ?? 0) / totalTasks) * 100) : 0;
  const totalPaidLeaveLeft = (data?.leaveBalances || []).reduce(
    (sum, lb) => sum + (lb.isUnlimited ? 0 : lb.remaining ?? 0),
    0
  );
  const latestNotice = data?.recentNotices?.[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${data?.teacher?.name || user?.name || 'Teacher'}`}
        subtitle={`${data?.teacher?.designation || 'Faculty'} · ${data?.teacher?.employeeId || user?.employeeId || 'Kamla Vidya Mandir'}`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/teacher/schedule')}>
              Weekly Schedule
            </Button>
            <Button onClick={() => navigate('/teacher/leave')}>Apply Leave</Button>
          </>
        }
      />

      {error && !data && (
        <ErrorState
          title="Could not load teacher schedule & summary"
          message={error}
          onRetry={() => dispatch(fetchTeacherDashboardThunk())}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Classes Today"
          value={data?.todaySchedule.length ?? 0}
          subtitle={data?.todayDay || 'Monday – Saturday'}
          icon={<FiClock className="h-4 w-4" />}
          tone="primary"
        />
        <StatCard
          title="Pending Tasks"
          value={taskSummary?.open ?? 0}
          progress={taskPct}
          subtitle={`${taskSummary?.completed ?? 0} completed (${taskPct}%)`}
          icon={<FiCheckSquare className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          title="Leave Remaining"
          value={totalPaidLeaveLeft}
          subtitle="Paid leave days available"
          icon={<FiFileText className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          title="Upcoming Events"
          value={data?.upcomingEvents.length ?? 0}
          subtitle={`${data?.recentNotices.length ?? 0} active notice(s)`}
          icon={<FiCalendar className="h-4 w-4" />}
          tone="primary"
        />
      </div>

      {/* Folio Legal Pad + Analog Task Gauge & Sticky Notice */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <TeacherTasksWidget />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <AnalogGaugeCard
            title="Task Completion Meter"
            subtitle="Daily faculty productivity & follow-up pad"
            percentage={taskPct}
            centerLabel={`${taskSummary?.completed ?? 0} of ${totalTasks} tasks completed`}
            odometerLabel="TASKS DONE"
            odometerValue={String(taskSummary?.completed ?? 0).padStart(3, '0')}
            badge={
              <Badge variant={(taskSummary?.overdue ?? 0) > 0 ? 'danger' : 'success'}>
                {(taskSummary?.overdue ?? 0) > 0
                  ? `${taskSummary?.overdue} Overdue`
                  : 'On Track'}
              </Badge>
            }
            stats={[
              { label: 'Due Today', value: taskSummary?.todayTotal ?? 0 },
              { label: 'This Week', value: taskSummary?.thisWeek ?? 0 },
            ]}
          />

          <StickyNote
            tone="blue"
            tiltDeg={-1.3}
            label="SCHOOL NOTICEBOARD"
            title={latestNotice?.title || 'No New Notices'}
            body={
              latestNotice?.body ||
              'All teaching circulars and announcements will appear pinned here.'
            }
            footer={
              <span className="inline-flex items-center gap-1 text-[#244473]">
                View events &amp; notices <FiArrowRight className="h-3 w-3" />
              </span>
            }
            onClick={() => navigate('/teacher/events')}
          />
        </div>
      </div>

      {/* Screwed Paper Ledger Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="sk-card tk-screwed">
          <div className="mb-3 flex items-center justify-between px-1">
            <div>
              <p className="label-cap">Timetable Desk Card</p>
              <h3 className="font-heading text-lg font-semibold text-[var(--ink)]">
                Today&apos;s Teaching Schedule ({data?.todayDay || 'Today'})
              </h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/teacher/schedule')}
            >
              Full Grid
            </Button>
          </div>

          {data?.todaySchedule.length ? (
            <table className="ledger">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Timing</th>
                  <th>Class</th>
                  <th className="text-right">Subject</th>
                </tr>
              </thead>
              <tbody>
                {data.todaySchedule.map((entry) => (
                  <tr key={entry.id}>
                    <td className="font-semibold text-[var(--ink)]">
                      {entry.period?.name}
                    </td>
                    <td className="font-mono text-xs text-[var(--muted)]">
                      {entry.period?.startTime}–{entry.period?.endTime}
                    </td>
                    <td className="text-sm">
                      {entry.class?.name} {entry.section?.name}
                    </td>
                    <td className="text-right">
                      <Badge variant="primary">{entry.subject?.name}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-4 text-sm text-[var(--muted)]">
              No classes scheduled for today.
            </p>
          )}
        </div>

        <div className="sk-card tk-screwed space-y-5">
          <div>
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="label-cap">Faculty Leave Quotas</p>
                <h3 className="font-heading text-lg font-semibold text-[var(--ink)]">
                  Leave Balances
                </h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/teacher/leave')}
              >
                Manage Leave
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {data?.leaveBalances.map((lb) => {
                const pct = lb.isUnlimited
                  ? 100
                  : lb.yearlyQuota > 0
                    ? Math.round(((lb.remaining ?? 0) / lb.yearlyQuota) * 100)
                    : 0;
                return (
                  <div key={lb.leaveTypeId} className="sk-well rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <p className="label-cap">{lb.leaveTypeName}</p>
                      <span className="text-[11px] font-semibold text-[var(--muted)]">
                        Used {lb.used}
                      </span>
                    </div>
                    <p className="mt-1 font-heading text-lg font-bold text-[var(--ink)]">
                      {lb.isUnlimited ? 'Unlimited' : `${lb.remaining} left`}
                    </p>
                    <div className="meter mt-2 h-1.5">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <p className="label-cap mb-2 px-1">Upcoming School Events</p>
            {data?.upcomingEvents.length ? (
              <div className="space-y-2.5">
                {data.upcomingEvents.slice(0, 3).map((ev) => (
                  <div key={ev.id} className="cal-ag-row">
                    <div className="cal-ag-tile">
                      <small>{dayjs(ev.date).format('MMM')}</small>
                      <b>{dayjs(ev.date).format('D')}</b>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm text-[var(--ink)] truncate">
                        {ev.title}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {formatDate(ev.date)} · {ev.type}
                      </p>
                    </div>
                    <Badge variant="accent">{ev.type}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">No upcoming events.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
