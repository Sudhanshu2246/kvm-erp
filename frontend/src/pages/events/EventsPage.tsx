import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiColumns,
  FiFileText,
  FiGrid,
  FiList,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  createEventThunk,
  createNoticeThunk,
  deleteEventThunk,
  deleteNoticeThunk,
  fetchEventsThunk,
  fetchNoticesThunk,
} from '@/connection/thunks/eventThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth } from '@/hooks';
import { UserRole, type SchoolEvent } from '@/types';
import { formatDate } from '@/utils/formatters';
import { Button, Input, Modal, Select, Tabs } from '@/components/ui';
import { DatePicker, FormField } from '@/components/form';
import { PageHeader } from '@/components/layout';
import { CalendarBlotter } from './components/CalendarBlotter';
import { CalendarDayPanel } from './components/CalendarDayPanel';

export function EventsPage() {
  const dispatch = useAppDispatch();
  const { hasRole } = useAuth();
  const canManage = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);

  const { events, notices } = useAppSelector((s) => s.event);
  const [sectionTab, setSectionTab] = useState<'calendar' | 'notices'>('calendar');
  const [calView, setCalView] = useState<'month' | 'week' | 'agenda'>('month');
  const [cursorDate, setCursorDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [selectedDate, setSelectedDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [navDir, setNavDir] = useState<'next' | 'prev' | null>(null);

  const [eventModal, setEventModal] = useState(false);
  const [eTitle, setETitle] = useState('');
  const [eDate, setEDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [eStart, setEStart] = useState('09:00');
  const [eEnd, setEEnd] = useState('10:00');
  const [eType, setEType] = useState<SchoolEvent['type']>('CULTURAL');
  const [eDesc, setEDesc] = useState('');

  const [noticeModal, setNoticeModal] = useState(false);
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');

  useEffect(() => {
    dispatch(fetchEventsThunk());
    dispatch(fetchNoticesThunk());
  }, [dispatch]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, SchoolEvent[]> = {};
    for (const ev of events) {
      const key = dayjs(ev.date).format('YYYY-MM-DD');
      if (!map[key]) map[key] = [];
      map[key].push(ev);
    }
    return map;
  }, [events]);

  const nextUpcoming = useMemo(() => {
    const today = dayjs().startOf('day');
    return events
      .filter((e) => !dayjs(e.date).isBefore(today))
      .sort((a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf())[0];
  }, [events]);

  const stepNav = (dir: -1 | 1) => {
    setNavDir(dir > 0 ? 'next' : 'prev');
    if (calView === 'month') {
      setCursorDate((prev) =>
        dayjs(prev).add(dir, 'month').startOf('month').format('YYYY-MM-DD')
      );
    } else {
      setCursorDate((prev) =>
        dayjs(prev).add(dir * 7, 'day').format('YYYY-MM-DD')
      );
    }
  };

  const jumpToday = () => {
    const t = dayjs().format('YYYY-MM-DD');
    setNavDir(t > cursorDate ? 'next' : t < cursorDate ? 'prev' : null);
    setCursorDate(t);
    setSelectedDate(t);
  };

  const openNewEventFor = (dateStr: string) => {
    setEDate(dateStr);
    setEventModal(true);
  };

  const handleCreateEvent = async () => {
    if (!eTitle.trim()) return;
    const res = await dispatch(
      createEventThunk({
        title: eTitle.trim(),
        date: eDate,
        startTime: eStart || undefined,
        endTime: eEnd || undefined,
        type: eType,
        description: eDesc || undefined,
      })
    );
    if (createEventThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Event added to calendar' }));
      setEventModal(false);
      setETitle('');
      setEDesc('');
      setSelectedDate(eDate);
    }
  };

  const handleCreateNotice = async () => {
    if (!nTitle.trim() || !nBody.trim()) return;
    const res = await dispatch(
      createNoticeThunk({ title: nTitle.trim(), body: nBody.trim() })
    );
    if (createNoticeThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Notice posted' }));
      setNoticeModal(false);
      setNTitle('');
      setNBody('');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="School Calendar"
        subtitle={
          nextUpcoming
            ? `${events.length} scheduled events · next up ${nextUpcoming.title} on ${formatDate(nextUpcoming.date)}`
            : `${events.length} scheduled school events & ${notices.length} notices`
        }
        actions={
          sectionTab === 'calendar' ? (
            <>
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  className="!w-[38px] !px-0"
                  onClick={() => stepNav(-1)}
                  aria-label="Previous"
                >
                  <FiChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={jumpToday}>
                  Today
                </Button>
                <Button
                  variant="outline"
                  className="!w-[38px] !px-0"
                  onClick={() => stepNav(1)}
                  aria-label="Next"
                >
                  <FiChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="sk-well inline-flex rounded-[11px] p-1">
                {(
                  [
                    { key: 'month', label: 'Month', icon: FiGrid },
                    { key: 'week', label: 'Week', icon: FiColumns },
                    { key: 'agenda', label: 'Agenda', icon: FiList },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = calView === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setNavDir(null);
                        setCalView(item.key);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        active ? 'sk-key text-[var(--ink)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {canManage && (
                <Button
                  leftIcon={<FiPlus />}
                  onClick={() => openNewEventFor(selectedDate)}
                >
                  New event
                </Button>
              )}
            </>
          ) : (
            canManage && (
              <Button leftIcon={<FiPlus />} onClick={() => setNoticeModal(true)}>
                Post Notice
              </Button>
            )
          )
        }
      />

      <Tabs
        activeKey={sectionTab}
        onChange={(k) => setSectionTab(k as 'calendar' | 'notices')}
        items={[
          {
            key: 'calendar',
            label: 'Desk Calendar',
            icon: <FiCalendar className="h-3.5 w-3.5" />,
            badge: events.length,
          },
          {
            key: 'notices',
            label: 'Notice Board',
            icon: <FiFileText className="h-3.5 w-3.5" />,
            badge: notices.length,
          },
        ]}
      />

      {sectionTab === 'calendar' && (
        <div className="cal-layout">
          <CalendarBlotter
            view={calView}
            cursorDate={cursorDate}
            selectedDate={selectedDate}
            navDir={navDir}
            eventsByDate={eventsByDate}
            canManage={canManage}
            onSelectDate={(d) => {
              setSelectedDate(d);
              if (
                calView === 'month' &&
                dayjs(d).month() !== dayjs(cursorDate).month()
              ) {
                setNavDir(d > cursorDate ? 'next' : 'prev');
                setCursorDate(dayjs(d).startOf('month').format('YYYY-MM-DD'));
              }
            }}
            onQuickAdd={openNewEventFor}
          />

          <CalendarDayPanel
            selectedDate={selectedDate}
            eventsByDate={eventsByDate}
            noticeCount={notices.length}
            canManage={canManage}
            onAddEvent={openNewEventFor}
            onDeleteEvent={(id) => dispatch(deleteEventThunk(id))}
            onSelectDate={(d) => setSelectedDate(d)}
          />
        </div>
      )}

      {sectionTab === 'notices' && (
        <div className="space-y-3">
          {notices.map((n) => (
            <div key={n.id} className="sk-card">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-base font-semibold text-[var(--ink)]">
                    {n.title}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Posted by {n.postedBy?.name || 'Admin'} on{' '}
                    {formatDate(n.createdAt)}
                  </p>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => dispatch(deleteNoticeThunk(n.id))}
                    className="sk-key flex h-8 w-8 items-center justify-center rounded-full text-[var(--red)] cursor-pointer"
                    aria-label="Delete notice"
                  >
                    <FiTrash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-sm text-[var(--ink-2)] whitespace-pre-line">
                {n.body}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={eventModal}
        onClose={() => setEventModal(false)}
        title="Add School Event"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setEventModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateEvent}>Save Event</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Event Title" required>
            <Input value={eTitle} onChange={(e) => setETitle(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Date" required>
              <DatePicker value={eDate} onChange={(e) => setEDate(e.target.value)} />
            </FormField>
            <FormField label="Type">
              <Select
                value={eType}
                onChange={(e) => setEType(e.target.value as SchoolEvent['type'])}
                options={[
                  { value: 'HOLIDAY', label: 'Holiday' },
                  { value: 'EXAM', label: 'Exam' },
                  { value: 'CULTURAL', label: 'Cultural' },
                  { value: 'SPORTS', label: 'Sports' },
                  { value: 'MEETING', label: 'Meeting' },
                  { value: 'OTHER', label: 'Other' },
                ]}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Start Time">
              <Input
                type="time"
                value={eStart}
                onChange={(e) => setEStart(e.target.value)}
              />
            </FormField>
            <FormField label="End Time">
              <Input
                type="time"
                value={eEnd}
                onChange={(e) => setEEnd(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Description">
            <Input value={eDesc} onChange={(e) => setEDesc(e.target.value)} />
          </FormField>
        </div>
      </Modal>

      <Modal
        isOpen={noticeModal}
        onClose={() => setNoticeModal(false)}
        title="Post Notice"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setNoticeModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateNotice}>Publish</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Notice Title" required>
            <Input value={nTitle} onChange={(e) => setNTitle(e.target.value)} />
          </FormField>
          <FormField label="Message" required>
            <textarea
              rows={4}
              value={nBody}
              onChange={(e) => setNBody(e.target.value)}
              className="sk-well w-full rounded-[11px] p-3 text-sm text-[var(--ink)]"
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
