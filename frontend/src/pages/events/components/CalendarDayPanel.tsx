import dayjs from 'dayjs';
import { FiClock, FiPlus, FiTrash2 } from 'react-icons/fi';
import type { SchoolEvent } from '@/types';
import { classNames } from '@/utils/helpers';
import { Badge, Button } from '@/components/ui';
import { EVENT_COLOR_VAR } from './calendarConstants';

interface Props {
  selectedDate: string;
  eventsByDate: Record<string, SchoolEvent[]>;
  noticeCount: number;
  canManage: boolean;
  onAddEvent: (date: string) => void;
  onDeleteEvent: (id: string) => void;
  onSelectDate: (date: string) => void;
}

const WEEK_DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarDayPanel({
  selectedDate,
  eventsByDate,
  noticeCount,
  canManage,
  onAddEvent,
  onDeleteEvent,
  onSelectDate,
}: Props) {
  const sel = dayjs(selectedDate);
  const todayStr = dayjs().format('YYYY-MM-DD');
  const dayEvents = eventsByDate[selectedDate] || [];

  const relLabel =
    selectedDate === todayStr
      ? 'TODAY'
      : selectedDate === dayjs().add(1, 'day').format('YYYY-MM-DD')
        ? 'TOMORROW'
        : sel.format('MMM D, YYYY').toUpperCase();

  // Current week breakdown (Mon..Sun)
  const mon = sel.subtract((sel.day() + 6) % 7, 'day');
  const weekDays = Array.from({ length: 7 }, (_, i) => mon.add(i, 'day'));
  const weekEvents = weekDays.flatMap(
    (d) => eventsByDate[d.format('YYYY-MM-DD')] || []
  );
  const holidayExamCount = weekEvents.filter(
    (e) => e.type === 'HOLIDAY' || e.type === 'EXAM'
  ).length;
  const maxDayEvents = Math.max(
    1,
    ...weekDays.map((d) => (eventsByDate[d.format('YYYY-MM-DD')] || []).length)
  );

  return (
    <aside className="flex flex-col gap-5 min-w-0">
      {/* Tear-Off Day Card */}
      <section className="sk-card !p-5">
        <div className="flex items-stretch gap-4 mb-4">
          <div key={selectedDate} className="cal-tearoff">
            <div className="cal-rings" aria-hidden="true">
              <i />
              <i />
            </div>
            <div className="cal-tear-month">{sel.format('MMM')}</div>
            <b>{sel.date()}</b>
            <span className="cal-tear-dow">{sel.format('dddd')}</span>
          </div>

          <div className="flex flex-col justify-center gap-0.5 min-w-0">
            <span className="label-cap">{relLabel}</span>
            <strong className="font-heading text-lg font-semibold text-[var(--ink)] [text-shadow:0_1px_0_#fff]">
              {dayEvents.length
                ? `${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}`
                : 'Nothing booked'}
            </strong>
            <small className="text-xs text-[var(--muted)]">
              Kamla Vidya Mandir
            </small>
            {canManage && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2 self-start"
                leftIcon={<FiPlus className="h-3.5 w-3.5" />}
                onClick={() => onAddEvent(selectedDate)}
              >
                Add event
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {dayEvents.length === 0 ? (
            <p className="px-1 py-1 font-['Caveat',cursive] text-xl text-[var(--muted)]">
              An open school day — no events scheduled.
            </p>
          ) : (
            dayEvents.map((ev, idx) => (
              <article
                key={ev.id}
                className="cal-ev"
                style={
                  {
                    '--t': EVENT_COLOR_VAR[ev.type],
                    animationDelay: `${idx * 55}ms`,
                  } as React.CSSProperties
                }
              >
                <div className="min-w-[54px] text-xs tabular-nums">
                  <b className="block font-bold text-[var(--ink)]">
                    {ev.startTime || 'All day'}
                  </b>
                  {ev.endTime && (
                    <small className="text-[var(--muted)]">{ev.endTime}</small>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <b className="text-[13.5px] font-semibold text-[var(--ink)]">
                      {ev.title}
                    </b>
                    <Badge
                      variant={
                        ev.type === 'HOLIDAY'
                          ? 'danger'
                          : ev.type === 'SPORTS'
                            ? 'success'
                            : ev.type === 'MEETING'
                              ? 'warning'
                              : 'primary'
                      }
                    >
                      {ev.type}
                    </Badge>
                  </div>
                  {ev.description && (
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {ev.description}
                    </p>
                  )}
                  {canManage && (
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        className="sk-key flex h-7 w-7 items-center justify-center rounded-full text-[var(--red)] cursor-pointer"
                        aria-label="Delete event"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* This Week at a Glance */}
      <section className="sk-card !p-5">
        <div className="flex items-center gap-2.5">
          <div className="sk-card-ic">
            <FiClock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-heading text-base font-semibold text-[var(--ink)] [text-shadow:0_1px_0_#fff]">
              This week
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Events scheduled, Monday to Sunday
            </p>
          </div>
        </div>

        <div className="cal-glance-nums">
          <div>
            <b>{weekEvents.length}</b>
            <small>events</small>
          </div>
          <div>
            <b>{holidayExamCount}</b>
            <small>exams/hols</small>
          </div>
          <div>
            <b>{noticeCount}</b>
            <small>notices</small>
          </div>
        </div>

        <ul className="space-y-2">
          {weekDays.map((d, idx) => {
            const key = d.format('YYYY-MM-DD');
            const count = (eventsByDate[key] || []).length;
            const pct = Math.round((count / maxDayEvents) * 100);
            const isToday = key === todayStr;

            return (
              <li
                key={key}
                className="grid grid-cols-[36px_minmax(0,1fr)_28px] items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectDate(key)}
                  className={classNames(
                    'text-left text-[10.5px] font-bold uppercase tracking-wider cursor-pointer',
                    isToday
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  )}
                >
                  {WEEK_DAY_SHORT[idx]}
                </button>
                <div
                  className="meter h-2"
                  style={
                    {
                      '--t': isToday ? 'var(--accent)' : 'var(--navy)',
                    } as React.CSSProperties
                  }
                >
                  <i style={{ width: `${count > 0 ? Math.max(18, pct) : 0}%` }} />
                </div>
                <small className="text-right text-[11.5px] text-[var(--muted)] tabular-nums">
                  {count > 0 ? count : '—'}
                </small>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
