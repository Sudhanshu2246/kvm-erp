import { useNavigate } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import type { AdminDashboardData } from '@/connection/thunks/dashboardThunks';
import { useAuth } from '@/hooks';
import { UserRole } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { AnalogGaugeCard } from '@/components/charts';
import { Badge, StickyNote } from '@/components/ui';

export interface AdminDeskRowProps {
  admin: AdminDashboardData | null;
  collectionPct: number;
}

export function AdminDeskRow({ admin, collectionPct }: AdminDeskRowProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const stats = admin?.stats;
  const nextEvent = admin?.upcomingEvents?.[0];
  const pendingLeaves = admin?.pendingLeaveRequests?.length ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <AnalogGaugeCard
          title="Monthly Fee Collection Meter"
          subtitle="Collected vs pending monthly billed pool"
          percentage={collectionPct}
          centerLabel={`${formatCurrency(stats?.feesThisMonth ?? 0)} collected this month`}
          odometerLabel="YEAR-TO-DATE COLLECTION"
          odometerValue={formatCurrency(stats?.feesThisYear ?? 0)}
          badge={<Badge variant="success">2026-27</Badge>}
          stats={[
            { label: 'Today Collected', value: formatCurrency(stats?.feesToday ?? 0) },
            { label: 'Pending Dues', value: formatCurrency(stats?.pendingDues ?? 0) },
          ]}
        />
      </div>

      <div className="lg:col-span-7 sk-card tk-screwed flex flex-col justify-between gap-5">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <p className="label-cap">Principal&apos;s Desk Notes</p>
            <h3 className="font-heading text-lg font-semibold text-[var(--ink)]">
              Priority Actions &amp; Reminders
            </h3>
          </div>
          <Badge variant="accent">Live Desk</Badge>
        </div>

        <div className="grid gap-5 sm:grid-cols-3 pt-1">
          <StickyNote
            tone="pink"
            tiltDeg={-1.8}
            label="FEE DUES"
            title={formatCurrency(stats?.pendingDues ?? 0)}
            body="Outstanding balance across pending & overdue fee invoices."
            footer={
              <span className="inline-flex items-center gap-1 text-[#8f2d21]">
                View defaulters <FiArrowRight className="h-3 w-3" />
              </span>
            }
            onClick={() => navigate('/fees')}
          />

          <StickyNote
            tone="yellow"
            tiltDeg={1.4}
            label="LEAVE QUEUE"
            title={`${pendingLeaves} Pending Request${pendingLeaves === 1 ? '' : 's'}`}
            body={
              pendingLeaves > 0
                ? `${admin?.pendingLeaveRequests[0]?.teacher?.name} awaiting approval.`
                : 'All faculty leave applications reviewed.'
            }
            footer={
              <span className="inline-flex items-center gap-1">
                Open queue <FiArrowRight className="h-3 w-3" />
              </span>
            }
            onClick={() => navigate('/leave')}
          />

          <StickyNote
            tone="blue"
            tiltDeg={-1.1}
            label={user?.role === UserRole.SUPER_ADMIN ? 'STAFF TASKS' : 'NEXT EVENT'}
            title={
              user?.role === UserRole.SUPER_ADMIN
                ? 'Monitor Staff Ledger'
                : nextEvent?.title || 'School Calendar'
            }
            body={
              user?.role === UserRole.SUPER_ADMIN
                ? 'Inspect pending, overdue & completed tasks for Manager, Accountant & Teachers.'
                : nextEvent
                  ? `${formatDate(nextEvent.date)} • ${nextEvent.type}`
                  : 'Open desk blotter calendar.'
            }
            footer={
              <span className="inline-flex items-center gap-1 text-[#244473]">
                {user?.role === UserRole.SUPER_ADMIN ? 'Staff tasks' : 'Calendar'}{' '}
                <FiArrowRight className="h-3 w-3" />
              </span>
            }
            onClick={() =>
              navigate(
                user?.role === UserRole.SUPER_ADMIN ? '/staff-tasks' : '/events'
              )
            }
          />
        </div>
      </div>
    </div>
  );
}
