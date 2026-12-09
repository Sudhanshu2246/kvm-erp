import dayjs from 'dayjs';
import { FiPlus } from 'react-icons/fi';
import type { SchoolEvent } from '@/types';
import { classNames } from '@/utils/helpers';
import { EVENT_COLOR_VAR, EVENT_LEGEND } from './calendarConstants';

interface Props {
  view: 'month' | 'week' | 'agenda';
  cursorDate: string; // YYYY-MM-DD
  selectedDate: string; // YYYY-MM-DD
  navDir: 'next' | 'prev' | null;
  eventsByDate: Record<string, SchoolEvent[]>;
  canManage: boolean;
  onSelectDate: (date: string) => void;
  onQuickAdd: (date: string) => void;
}

const DOW_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getMondayStart(dateStr: string) {
  const d = dayjs(dateStr);
  const diff = (d.day() + 6) % 7; // Mon=0 .. Sun=6
  return d.subtract(diff, 'day');
}

export function CalendarBlotter({
  view,
  cursorDate,
  selectedDate,
  navDir,
  eventsByDate,
  canManage,
  onSelectDate,
  onQuickAdd,
}: Props) {
  const todayStr = dayjs().format('YYYY-MM-DD');
  const cursor = dayjs(cursorDate);

  // Month grid (42 days starting from Monday of week containing 1st)
  const monthStart = cursor.startOf('month');
  const gridStart = getMondayStart(monthStart.format('YYYY-MM-DD'));
  const monthDays = Array.from({ length: 42 }, (_, idx) =>
    gridStart.add(idx, 'day')
  );

  // Week range (7 days starting Monday)
  const weekStart = getMondayStart(cursorDate);
  const weekDays = Array.from({ length: 7 }, (_, idx) =>
    weekStart.add(idx, 'day')
  );

  // Agenda range (next 21 days from cursor)
  const agendaDays = Array.from({ length: 21 }, (_, idx) =>
    cursor.add(idx, 'day')
  ).filter((d) => (eventsByDate[d.format('YYYY-MM-DD')] || []).length > 0);

  const headerPrimary =
    view === 'month'
      ? cursor.format('MMMM')
      : `${weekStart.format('MMM D')} – ${weekStart.add(6, 'day').format('MMM D')}`;
  const headerYear = cursor.format('YYYY');

  return (
    <section className="cal-blotter">
      <div className="cal-sheet">
        {(['tl', 'tr', 'br', 'bl'] as const).map((corner) => (
          <span key={corner} className={`cal-corner ${corner}`} aria-hidden="true">
            <i />
          </span>
        ))}

        <div className="cal-sheet-head">
          <h2>
            {headerPrimary} <em>{headerYear}</em>
          </h2>
          <div className="hidden sm:flex flex-wrap gap-3.5 text-xs font-medium text-[var(--muted)]">
            {EVENT_LEGEND.map((item) => (
              <span key={item.type} className="inline-flex items-center gap-1.5">
                <i
                  className="cal-lamp"
                  style={{ '--t': EVENT_COLOR_VAR[item.type] } as React.CSSProperties}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        {view === 'month' && (
          <div>
            <div className="cal-dow">
              {DOW_LABELS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div
              key={`${cursorDate}-${navDir}`}
              className={classNames('cal-grid', navDir)}
            >
              {monthDays.map((d) => {
                const key = d.format('YYYY-MM-DD');
                const dayEvents = eventsByDate[key] || [];
                const isToday = key === todayStr;
                const isSel = key === selectedDate;
                const isOut = d.month() !== cursor.month();
                const isWknd = d.day() === 0 || d.day() === 6;

                return (
                  <div
                    key={key}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectDate(key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onSelectDate(key);
                    }}
                    className={classNames(
                      'cal-cell',
                      isWknd && 'wknd',
                      isOut && 'out',
                      isToday && 'today',
                      isSel && 'sel'
                    )}
                  >
                    <span className="cal-num">{d.date()}</span>

                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAdd(key);
                        }}
                        className="cal-add"
                        aria-label={`Add event on ${key}`}
                      >
                        <FiPlus className="h-3 w-3" />
                      </button>
                    )}

                    <div className="cal-chips flex flex-col gap-1 min-w-0">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className="cal-chip"
                          style={
                            { '--t': EVENT_COLOR_VAR[ev.type] } as React.CSSProperties
                          }
                          title={ev.title}
                        >
                          {ev.startTime && (
                            <em className="not-italic font-bold opacity-75 mr-1">
                              {ev.startTime}
                            </em>
                          )}
                          {ev.title}
                        </span>
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="pl-1.5 text-[11px] font-semibold text-[var(--muted)]">
                          +{dayEvents.length - 3} more
                        </span>
                      )}
                    </div>

                    {dayEvents.length > 0 && (
                      <div className="cal-dots">
                        {dayEvents.slice(0, 4).map((ev) => (
                          <i
                            key={ev.id}
                            className="cal-lamp"
                            style={
                              { '--t': EVENT_COLOR_VAR[ev.type] } as React.CSSProperties
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'week' && (
          <div className="overflow-x-auto">
            <div className="grid min-w-[600px] grid-cols-7 gap-2 border-t border-[var(--line-2)] pt-3">
              {weekDays.map((d) => {
                const key = d.format('YYYY-MM-DD');
                const dayEvents = eventsByDate[key] || [];
                const isToday = key === todayStr;
                const isSel = key === selectedDate;
                return (
                  <div
                    key={key}
                    onClick={() => onSelectDate(key)}
                    className={classNames(
                      'min-h-[260px] rounded-xl p-2 cursor-pointer transition-colors border border-[var(--line)]',
                      isSel
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40'
                        : 'bg-[#fffdf7]/60 hover:bg-white/75'
                    )}
                  >
                    <div className="mb-2 flex flex-col items-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        {d.format('ddd')}
                      </span>
                      <span
                        className={classNames(
                          'mt-1 grid h-8 w-8 place-items-center rounded-full font-heading text-base font-semibold',
                          isToday &&
                            'sk-key text-[var(--accent-deep)] ring-2 ring-[#caa75d]'
                        )}
                      >
                        {d.date()}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="cal-chip !whitespace-normal !leading-snug py-1"
                          style={
                            { '--t': EVENT_COLOR_VAR[ev.type] } as React.CSSProperties
                          }
                        >
                          <div className="font-bold">{ev.title}</div>
                          {ev.startTime && (
                            <div className="text-[10px] opacity-75">
                              {ev.startTime}
                              {ev.endTime ? `–${ev.endTime}` : ''}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'agenda' && (
          <div className="space-y-4 border-t border-[var(--line-2)] pt-4">
            {agendaDays.length === 0 ? (
              <p className="py-10 text-center font-['Caveat',cursive] text-2xl text-[var(--muted)]">
                No upcoming events scheduled in the next 3 weeks.
              </p>
            ) : (
              agendaDays.map((d) => {
                const key = d.format('YYYY-MM-DD');
                const dayEvents = eventsByDate[key] || [];
                const isToday = key === todayStr;
                return (
                  <div key={key} className="flex items-start gap-4">
                    <div
                      className={classNames('cal-ag-tile', isToday && 'today')}
                    >
                      <small>{d.format('MMM')}</small>
                      <b>{d.date()}</b>
                      <small className="text-[10px] text-[var(--muted)]">
                        {d.format('ddd')}
                      </small>
                    </div>
                    <div className="flex-1 space-y-2">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          onClick={() => onSelectDate(key)}
                          className="cal-ag-row cursor-pointer"
                          style={
                            { '--t': EVENT_COLOR_VAR[ev.type] } as React.CSSProperties
                          }
                        >
                          <div className="min-w-[66px] text-xs font-semibold tabular-nums">
                            <div>{ev.startTime || 'All day'}</div>
                            {ev.endTime && (
                              <small className="text-[var(--muted)]">
                                {ev.endTime}
                              </small>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <b className="text-sm">{ev.title}</b>
                            {ev.description && (
                              <p className="truncate text-xs text-[var(--muted)]">
                                {ev.description}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
