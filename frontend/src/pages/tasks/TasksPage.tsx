import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  FiCalendar,
  FiCheck,
  FiEdit2,
  FiLayers,
  FiMail,
  FiPhone,
  FiPlus,
  FiTrash2,
  FiUserCheck,
  FiUsers,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  createTaskThunk,
  deleteTaskThunk,
  fetchMyTasksThunk,
  toggleTaskThunk,
  updateTaskThunk,
} from '@/connection/thunks/taskThunks';
import { addToast } from '@/connection/slices/toastSlice';
import type { TaskCategory, TaskItem, TaskPriority } from '@/types';
import { formatDate } from '@/utils/formatters';
import { classNames } from '@/utils/helpers';
import { Badge, Button, Input, Modal, Select, Spinner } from '@/components/ui';
import { DatePicker, FormField } from '@/components/form';
import { PageHeader } from '@/components/layout';

const CATEGORY_META: Record<
  TaskCategory,
  { label: string; tone: string; icon: typeof FiLayers }
> = {
  GENERAL: { label: 'General', tone: 'var(--slate)', icon: FiLayers },
  CALL: { label: 'Calls', tone: 'var(--navy)', icon: FiPhone },
  EMAIL: { label: 'Emails', tone: 'var(--accent)', icon: FiMail },
  MEETING: { label: 'Meetings', tone: 'var(--plum)', icon: FiUsers },
  FOLLOW_UP: { label: 'Follow-ups', tone: 'var(--amber)', icon: FiUserCheck },
  ADMIN: { label: 'Admin', tone: 'var(--green)', icon: FiCalendar },
};

export function TasksPage() {
  const dispatch = useAppDispatch();
  const { items, summary, loading } = useAppSelector((s) => s.task);

  const [filterStatus, setFilterStatus] = useState<
    'open' | 'today' | 'overdue' | 'completed' | 'all'
  >('all');
  const [quickTitle, setQuickTitle] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('GENERAL');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [dueDate, setDueDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [dueTime, setDueTime] = useState('');

  const reload = () => {
    dispatch(fetchMyTasksThunk({ status: filterStatus }));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const res = await dispatch(
      createTaskThunk({
        title: quickTitle.trim(),
        category: 'GENERAL',
        priority: 'MEDIUM',
        dueDate: dayjs().endOf('day').toISOString(),
      })
    );
    if (createTaskThunk.fulfilled.match(res)) {
      setQuickTitle('');
      reload();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const openModal = (task?: TaskItem) => {
    if (task) {
      setEditing(task);
      setTitle(task.title);
      setDescription(task.description || '');
      setCategory(task.category);
      setPriority(task.priority);
      setDueDate(dayjs(task.dueDate).format('YYYY-MM-DD'));
      setDueTime(task.dueTime || '');
    } else {
      setEditing(null);
      setTitle('');
      setDescription('');
      setCategory('GENERAL');
      setPriority('MEDIUM');
      setDueDate(dayjs().format('YYYY-MM-DD'));
      setDueTime('');
    }
    setModalOpen(true);
  };

  const handleSaveModal = async () => {
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      priority,
      dueDate: dayjs(dueDate).endOf('day').toISOString(),
      dueTime: dueTime || undefined,
    };

    const res = editing
      ? await dispatch(updateTaskThunk({ id: editing.id, ...payload }))
      : await dispatch(createTaskThunk(payload));

    if (
      createTaskThunk.fulfilled.match(res) ||
      updateTaskThunk.fulfilled.match(res)
    ) {
      dispatch(
        addToast({
          variant: 'success',
          message: editing ? 'Task updated' : 'Task added to ledger',
        })
      );
      setModalOpen(false);
      reload();
    } else {
      dispatch(
        addToast({
          variant: 'error',
          message: (res.payload as string) || 'Failed to save task',
        })
      );
    }
  };

  const handleToggle = async (t: TaskItem) => {
    await dispatch(toggleTaskThunk({ id: t.id, isCompleted: !t.isCompleted }));
    reload();
  };

  const handleDelete = async (id: string) => {
    await dispatch(deleteTaskThunk(id));
    reload();
  };

  const grouped = useMemo(() => {
    const todayStart = dayjs().startOf('day');
    const todayEnd = dayjs().endOf('day');
    const overdue: TaskItem[] = [];
    const dueToday: TaskItem[] = [];
    const upcoming: TaskItem[] = [];
    const completed: TaskItem[] = [];

    for (const t of items) {
      if (t.isCompleted) {
        completed.push(t);
      } else if (dayjs(t.dueDate).isBefore(todayStart)) {
        overdue.push(t);
      } else if (!dayjs(t.dueDate).isAfter(todayEnd)) {
        dueToday.push(t);
      } else {
        upcoming.push(t);
      }
    }

    return [
      { key: 'overdue', label: 'Overdue', pen: 'red', items: overdue },
      { key: 'today', label: 'Due Today', pen: '', items: dueToday },
      { key: 'upcoming', label: 'Upcoming', pen: '', items: upcoming },
      { key: 'completed', label: 'Completed History', pen: 'pencil', items: completed },
    ].filter((g) => g.items.length > 0);
  }, [items]);

  const todayTotal = summary?.todayTotal ?? 0;
  const todayDone = summary?.todayCompleted ?? 0;
  const progressRatio = todayTotal > 0 ? todayDone / todayTotal : 0;
  const progressPct = Math.round(progressRatio * 100);
  const ringCircumference = 2 * Math.PI * 46;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const callTasks = items.filter((t) => !t.isCompleted && t.category === 'CALL').slice(0, 3);
  const recentDone = items.filter((t) => t.isCompleted).slice(0, 3);

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Tasks"
        subtitle={`${summary?.open ?? 0} pending · ${summary?.overdue ?? 0} overdue · ${summary?.completed ?? 0} completed (all history saved)`}
        actions={
          <>
            <div className="sk-well inline-flex flex-wrap rounded-[11px] p-1">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'open', label: 'Pending' },
                  { key: 'today', label: 'Today' },
                  { key: 'overdue', label: 'Overdue' },
                  { key: 'completed', label: 'Completed' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilterStatus(f.key)}
                  className={classNames(
                    'rounded-[8px] px-3 py-1.5 text-xs font-semibold cursor-pointer',
                    filterStatus === f.key
                      ? 'sk-key text-[var(--ink)]'
                      : 'text-[var(--muted)]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Button leftIcon={<FiPlus />} onClick={() => openModal()}>
              New task
            </Button>
          </>
        }
      />

      <div className="tk-grid">
        {/* Leather-Bound Yellow Legal Pad */}
        <section className="tk-pad">
          <div className="tk-binding">
            <span className="tk-rivet" aria-hidden="true" />
            <span className="tk-brand">KAMLA VIDYA MANDIR · TASK LEDGER</span>
            <span className="tk-rivet" aria-hidden="true" />
          </div>

          <div className="tk-sheet">
            <form onSubmit={handleQuickAdd} className="tk-add">
              <span className="tk-margin">
                <FiPlus className="h-4 w-4" />
              </span>
              <input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Jot down a task and press Enter…"
                aria-label="Quick add a task"
              />
              {quickTitle.trim() && (
                <span className="text-[11px] font-semibold text-[#7a6d3e] shrink-0">
                  Press Enter · due today
                </span>
              )}
            </form>

            {loading && items.length === 0 ? (
              <div className="flex justify-center py-12">
                <Spinner size="md" className="text-[var(--accent)]" />
              </div>
            ) : grouped.length === 0 ? (
              <div className="tk-empty">
                <span className="tk-margin" />
                <p className="ml-3.5 font-['Caveat',cursive] text-[22px] text-[#6f6a5a]">
                  All clear. Nothing on the pad here.
                </p>
              </div>
            ) : (
              grouped.map((grp) => (
                <div key={grp.key}>
                  <h3 className={classNames('tk-gh', grp.pen)}>
                    <span className="tk-margin mr-3.5" />
                    {grp.label}
                    <span className="tk-count">{grp.items.length}</span>
                  </h3>
                  <ul className="m-0 list-none p-0">
                    {grp.items.map((t) => {
                      const CatIcon = CATEGORY_META[t.category]?.icon || FiLayers;
                      const isOverdue =
                        !t.isCompleted &&
                        dayjs(t.dueDate).isBefore(dayjs().startOf('day'));

                      return (
                        <li
                          key={t.id}
                          className={classNames(
                            'tk-line',
                            t.isCompleted && 'tk-done'
                          )}
                        >
                          <span className="tk-margin">
                            <button
                              type="button"
                              onClick={() => handleToggle(t)}
                              className="tk-check"
                              aria-label={
                                t.isCompleted
                                  ? `Mark ${t.title} pending`
                                  : `Complete ${t.title}`
                              }
                            >
                              {t.isCompleted && (
                                <FiCheck className="h-3.5 w-3.5 stroke-[3] text-[#b0372a]" />
                              )}
                            </button>
                          </span>

                          <span className="ml-2 mr-2.5 pb-1 text-[#22335a]/55">
                            <CatIcon className="h-3.5 w-3.5" />
                          </span>

                          <div className="flex min-w-0 flex-1 items-baseline gap-3">
                            <button
                              type="button"
                              onClick={() => openModal(t)}
                              className="tk-title truncate cursor-pointer"
                            >
                              {t.title}
                            </button>
                            <span
                              className={classNames(
                                'hidden sm:inline text-[11.5px] font-medium shrink-0',
                                isOverdue
                                  ? 'text-[#a53a2c] font-bold'
                                  : 'text-[#6e653f]'
                              )}
                            >
                              {formatDate(t.dueDate, 'DD MMM')}
                              {t.dueTime ? ` · ${t.dueTime}` : ''}
                            </span>
                          </div>

                          <div className="ml-2 flex items-center gap-2 shrink-0">
                            <Badge
                              variant={
                                t.priority === 'HIGH'
                                  ? 'danger'
                                  : t.priority === 'MEDIUM'
                                    ? 'warning'
                                    : 'neutral'
                              }
                            >
                              {t.priority}
                            </Badge>
                            <div className="tk-keys">
                              <button
                                type="button"
                                onClick={() => openModal(t)}
                                className="sk-key flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-2)]"
                                aria-label="Edit task"
                              >
                                <FiEdit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(t.id)}
                                className="sk-key flex h-7 w-7 items-center justify-center rounded-full text-[var(--red)]"
                                aria-label="Delete task"
                              >
                                <FiTrash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
            <div className="h-24" aria-hidden="true" />
          </div>
        </section>

        {/* Right Side Progress Plate, Sticky Notes & Category Breakdown */}
        <aside className="flex flex-col gap-5 min-w-0">
          <section className="sk-card tk-screwed !p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="label-cap">Today&apos;s progress</span>
              <Badge
                variant={
                  todayTotal > 0 && todayDone === todayTotal
                    ? 'success'
                    : 'warning'
                }
              >
                {todayTotal > 0 && todayDone === todayTotal
                  ? 'All done'
                  : `${Math.max(0, todayTotal - todayDone)} to go`}
              </Badge>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative flex h-[110px] w-[110px] shrink-0 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 110 110">
                  <circle
                    cx="55"
                    cy="55"
                    r="46"
                    fill="none"
                    stroke="rgba(96,74,50,0.16)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="55"
                    cy="55"
                    r="46"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <b className="font-heading text-2xl font-bold leading-none">
                    {progressPct}%
                  </b>
                  <small className="mt-1 text-[11px] text-[var(--muted)]">
                    {todayDone} of {todayTotal}
                  </small>
                </div>
              </div>

              <dl className="grid flex-1 grid-cols-2 gap-2 m-0">
                <div className="sk-well rounded-xl p-2">
                  <dt className="text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Pending
                  </dt>
                  <dd className="font-heading text-lg font-bold">
                    {summary?.open ?? 0}
                  </dd>
                </div>
                <div className="sk-well rounded-xl p-2">
                  <dt className="text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Overdue
                  </dt>
                  <dd className="font-heading text-lg font-bold text-[var(--red)]">
                    {summary?.overdue ?? 0}
                  </dd>
                </div>
                <div className="sk-well rounded-xl p-2">
                  <dt className="text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    This week
                  </dt>
                  <dd className="font-heading text-lg font-bold">
                    {summary?.thisWeek ?? 0}
                  </dd>
                </div>
                <div className="sk-well rounded-xl p-2">
                  <dt className="text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Ticked off
                  </dt>
                  <dd className="font-heading text-lg font-bold text-[var(--green)]">
                    {summary?.completed ?? 0}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <div className="space-y-6 px-1 pt-2">
            <div className="sticky blue" style={{ '--tilt': '-1.8deg' } as React.CSSProperties}>
              <strong className="block text-2xl font-bold mb-1">Next calls</strong>
              {callTasks.length === 0 ? (
                <p className="text-lg">No calls lined up.</p>
              ) : (
                <ol className="list-decimal pl-5 text-lg leading-snug space-y-1">
                  {callTasks.map((c) => (
                    <li key={c.id}>
                      {c.title}{' '}
                      <span className="text-sm opacity-65">
                        ({formatDate(c.dueDate, 'DD MMM')})
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="sticky pink" style={{ '--tilt': '1.5deg' } as React.CSSProperties}>
              <strong className="block text-2xl font-bold mb-1">Recently ticked off</strong>
              {recentDone.length === 0 ? (
                <p className="text-lg">Nothing ticked off yet.</p>
              ) : (
                <ol className="list-decimal pl-5 text-lg leading-snug space-y-1">
                  {recentDone.map((d) => (
                    <li key={d.id}>{d.title}</li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          <section className="sk-card !p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="sk-card-ic">
                <FiLayers className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-heading text-base font-semibold">
                  Open by category
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  Pending vs completed tasks
                </p>
              </div>
            </div>
            <ul className="space-y-3">
              {(summary?.byCategory || []).map((row) => {
                const meta = CATEGORY_META[row.category];
                const Icon = meta.icon;
                const total = row.open + row.done;
                const pct = total > 0 ? Math.round((row.open / total) * 100) : 0;
                return (
                  <li key={row.category} className="flex items-center gap-3">
                    <span
                      className="sk-key flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ color: meta.tone }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-xs mb-1">
                        <b className="font-semibold text-[var(--ink)]">{meta.label}</b>
                        <small className="text-[var(--muted)]">
                          {row.open} open · {row.done} done
                        </small>
                      </div>
                      <div
                        className="meter h-2"
                        style={{ '--t': meta.tone } as React.CSSProperties}
                      >
                        <i style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Task' : 'New Task'}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveModal}>
              {editing ? 'Save Changes' : 'Add Task'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Task Title" required>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call parent regarding fee receipt"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Category">
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                options={Object.entries(CATEGORY_META).map(([k, v]) => ({
                  value: k,
                  label: v.label,
                }))}
              />
            </FormField>
            <FormField label="Priority">
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                options={[
                  { value: 'HIGH', label: 'High' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'LOW', label: 'Low' },
                ]}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Due Date" required>
              <DatePicker
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </FormField>
            <FormField label="Due Time">
              <Input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Notes">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes"
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
