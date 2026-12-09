import { useNavigate } from 'react-router-dom';
import { FiCalendar } from 'react-icons/fi';
import type { AdminDashboardData } from '@/connection/thunks/dashboardThunks';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge } from '@/components/ui';

export interface AdminCorkboardProps {
  admin: AdminDashboardData | null;
  filterText: string;
  collectionPct: number;
}

export function AdminCorkboard({
  admin,
  filterText,
  collectionPct,
}: AdminCorkboardProps) {
  const navigate = useNavigate();
  const stats = admin?.stats;
  const q = filterText.trim().toLowerCase();

  const filteredClasses = (admin?.classWiseStudents || [])
    .filter((c) => !q || c.name.toLowerCase().includes(q))
    .slice(0, 4);
  const filteredLeaves = (admin?.pendingLeaveRequests || []).filter(
    (lr) => !q || (lr.teacher?.name || '').toLowerCase().includes(q)
  );
  const filteredEvents = (admin?.upcomingEvents || []).filter(
    (ev) => !q || ev.title.toLowerCase().includes(q)
  );

  return (
    <div className="pl-frame">
      <div className="pl-board">
        {/* Column 1: Financial Pulse */}
        <div className="flex flex-col gap-4">
          <div
            className="pl-label"
            style={{ '--stage': '#2f6b4f' } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <b className="font-heading text-[15px] font-semibold">
                Finance Ledger
              </b>
              <span className="sk-well rounded-md px-2 py-0.5 text-[11px] font-bold">
                2
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Year total: <strong>{formatCurrency(stats?.feesThisYear ?? 0)}</strong>
            </p>
            <div className="meter mt-2 h-1.5">
              <i style={{ width: `${Math.max(18, collectionPct)}%` }} />
            </div>
          </div>

          <div
            onClick={() => navigate('/fees')}
            className="pl-card cursor-pointer"
          >
            <span
              className="pl-pin"
              style={{ '--pin': '#2f6b4f' } as React.CSSProperties}
            />
            <div className="pl-card-head">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                FEES COLLECTED
              </span>
            </div>
            <div className="pl-card-body">
              <h4 className="text-sm font-semibold">Today&apos;s Collection</h4>
              <div className="flex items-center justify-between pt-2">
                <b className="font-heading text-xl">
                  {formatCurrency(stats?.feesToday ?? 0)}
                </b>
                <Badge variant="success">Live</Badge>
              </div>
            </div>
          </div>

          <div
            onClick={() => navigate('/salary')}
            className="pl-card cursor-pointer"
          >
            <span
              className="pl-pin"
              style={{ '--pin': '#35598f' } as React.CSSProperties}
            />
            <div className="pl-card-head">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                PAYROLL OUTFLOW
              </span>
            </div>
            <div className="pl-card-body">
              <h4 className="text-sm font-semibold">Salary Paid (Month)</h4>
              <div className="flex items-center justify-between pt-2">
                <b className="font-heading text-xl">
                  {formatCurrency(stats?.salaryPaidThisMonth ?? 0)}
                </b>
                <Badge variant="primary">Payroll</Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Class Strength */}
        <div className="flex flex-col gap-4">
          <div
            className="pl-label"
            style={{ '--stage': '#35598f' } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <b className="font-heading text-[15px] font-semibold">
                Class Strength
              </b>
              <span className="sk-well rounded-md px-2 py-0.5 text-[11px] font-bold">
                {admin?.classWiseStudents.length ?? 0}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Total active: <strong>{stats?.totalStudents ?? 0}</strong>
            </p>
            <div
              className="meter mt-2 h-1.5"
              style={{ '--t': '#35598f' } as React.CSSProperties}
            >
              <i style={{ width: '78%' }} />
            </div>
          </div>

          {filteredClasses.map((cls, idx) => (
            <div
              key={cls.classId}
              onClick={() => navigate('/academics')}
              className="pl-card cursor-pointer"
            >
              <span
                className="pl-pin"
                style={
                  {
                    '--pin': idx % 2 === 0 ? '#35598f' : '#a8843c',
                  } as React.CSSProperties
                }
              />
              <div className="pl-card-head">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  KAMLA VIDYA MANDIR
                </span>
              </div>
              <div className="pl-card-body">
                <h4 className="text-sm font-semibold">{cls.name}</h4>
                <div className="flex items-center justify-between pt-2">
                  <b className="font-heading text-xl">{cls.students}</b>
                  <Badge variant="primary">Students</Badge>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Column 3: Leave Approvals */}
        <div className="flex flex-col gap-4">
          <div
            className="pl-label"
            style={{ '--stage': '#a5761f' } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <b className="font-heading text-[15px] font-semibold">
                Leave Queue
              </b>
              <span className="sk-well rounded-md px-2 py-0.5 text-[11px] font-bold">
                {filteredLeaves.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              On leave today: <strong>{stats?.teachersOnLeaveToday ?? 0}</strong>
            </p>
            <div
              className="meter mt-2 h-1.5"
              style={{ '--t': '#a5761f' } as React.CSSProperties}
            >
              <i style={{ width: filteredLeaves.length > 0 ? '60%' : '15%' }} />
            </div>
          </div>

          {filteredLeaves.length === 0 ? (
            <div className="pl-card">
              <span
                className="pl-pin"
                style={{ '--pin': '#3b7d4f' } as React.CSSProperties}
              />
              <div className="pl-card-head">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  ALL CLEAR
                </span>
              </div>
              <div className="pl-card-body">
                <p className="text-xs text-[var(--muted)] py-2">
                  No pending leave approvals right now.
                </p>
              </div>
            </div>
          ) : (
            filteredLeaves.map((lr) => (
              <div
                key={lr.id}
                onClick={() => navigate('/leave')}
                className="pl-card cursor-pointer"
              >
                <span
                  className="pl-pin"
                  style={{ '--pin': '#a5761f' } as React.CSSProperties}
                />
                <div className="pl-card-head">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {lr.leaveType?.name || 'LEAVE'}
                  </span>
                </div>
                <div className="pl-card-body">
                  <h4 className="text-sm font-semibold">{lr.teacher?.name}</h4>
                  <div className="flex items-center justify-between pt-2 text-xs">
                    <span className="text-[var(--muted)]">
                      {formatDate(lr.fromDate)} ({lr.days}d)
                    </span>
                    <Badge variant="warning">Pending</Badge>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Column 4: Upcoming Events */}
        <div className="flex flex-col gap-4">
          <div
            className="pl-label"
            style={{ '--stage': '#6d4a7f' } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <b className="font-heading text-[15px] font-semibold">
                Events Calendar
              </b>
              <span className="sk-well rounded-md px-2 py-0.5 text-[11px] font-bold">
                {filteredEvents.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Upcoming school schedule
            </p>
            <div
              className="meter mt-2 h-1.5"
              style={{ '--t': '#6d4a7f' } as React.CSSProperties}
            >
              <i style={{ width: '75%' }} />
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="pl-card">
              <span
                className="pl-pin"
                style={{ '--pin': '#6d4a7f' } as React.CSSProperties}
              />
              <div className="pl-card-head">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  CALENDAR
                </span>
              </div>
              <div className="pl-card-body">
                <p className="text-xs text-[var(--muted)] py-2">
                  No upcoming events scheduled.
                </p>
              </div>
            </div>
          ) : (
            filteredEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => navigate('/events')}
                className="pl-card cursor-pointer"
              >
                <span
                  className="pl-pin"
                  style={{ '--pin': '#6d4a7f' } as React.CSSProperties}
                />
                <div className="pl-card-head">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {ev.type}
                  </span>
                </div>
                <div className="pl-card-body">
                  <h4 className="text-sm font-semibold">{ev.title}</h4>
                  <div className="flex items-center justify-between pt-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                      <FiCalendar className="h-3 w-3" />
                      {formatDate(ev.date)}
                    </span>
                    <Badge variant="accent">{ev.type}</Badge>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
