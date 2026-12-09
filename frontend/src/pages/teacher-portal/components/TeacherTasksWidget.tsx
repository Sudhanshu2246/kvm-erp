import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { FiArrowRight, FiCheck, FiPlus } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  createTaskThunk,
  fetchMyTasksThunk,
  toggleTaskThunk,
} from '@/connection/thunks/taskThunks';
import { addToast } from '@/connection/slices/toastSlice';
import type { TaskCategory, TaskItem, TaskPriority } from '@/types';
import { formatDate } from '@/utils/formatters';
import { classNames } from '@/utils/helpers';
import { Badge, Button, Input, Modal, Select } from '@/components/ui';
import { DatePicker, FormField } from '@/components/form';

export function TeacherTasksWidget() {
  const dispatch = useAppDispatch();
  const { items, summary } = useAppSelector((s) => s.task);

  const [quickTitle, setQuickTitle] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('ADMIN');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [dueDate, setDueDate] = useState(() => dayjs().format('YYYY-MM-DD'));

  const reload = () => {
    dispatch(fetchMyTasksThunk({ status: 'all' }));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const res = await dispatch(
      createTaskThunk({
        title: quickTitle.trim(),
        category: 'ADMIN',
        priority: 'MEDIUM',
        dueDate: dayjs().endOf('day').toISOString(),
      })
    );
    if (createTaskThunk.fulfilled.match(res)) {
      setQuickTitle('');
      dispatch(addToast({ variant: 'success', message: 'Task added' }));
      reload();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleDetailedAdd = async () => {
    if (!title.trim()) return;
    const res = await dispatch(
      createTaskThunk({
        title: title.trim(),
        category,
        priority,
        dueDate: dayjs(dueDate).endOf('day').toISOString(),
      })
    );
    if (createTaskThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Task saved' }));
      setModalOpen(false);
      setTitle('');
      reload();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleToggle = async (t: TaskItem) => {
    await dispatch(toggleTaskThunk({ id: t.id, isCompleted: !t.isCompleted }));
    reload();
  };

  const visibleTasks = items.slice(0, 6);

  return (
    <section className="tk-pad">
      <div className="tk-binding">
        <span className="tk-rivet" aria-hidden="true" />
        <span className="tk-brand">
          MY TASKS · {summary?.open ?? 0} PENDING · {summary?.completed ?? 0} DONE
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-lg bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-[#efe0c6] hover:bg-black/40 cursor-pointer"
          >
            + Detailed Task
          </button>
          <Link
            to="/teacher/tasks"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#f3e2b4] hover:underline"
          >
            Full pad <FiArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="tk-sheet">
        <form onSubmit={handleQuickAdd} className="tk-add">
          <span className="tk-margin">
            <FiPlus className="h-4 w-4" />
          </span>
          <input
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Add a teaching task and press Enter…"
            aria-label="Quick add teacher task"
          />
          {quickTitle.trim() && (
            <Button type="submit" size="sm" className="shrink-0">
              Add
            </Button>
          )}
        </form>

        {visibleTasks.length === 0 ? (
          <div className="tk-empty">
            <span className="tk-margin" />
            <p className="ml-3.5 font-['Caveat',cursive] text-[22px] text-[#6f6a5a]">
              No tasks added yet — jot one above!
            </p>
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {visibleTasks.map((t) => {
              const isOverdue =
                !t.isCompleted &&
                dayjs(t.dueDate).isBefore(dayjs().startOf('day'));
              return (
                <li
                  key={t.id}
                  className={classNames('tk-line', t.isCompleted && 'tk-done')}
                >
                  <span className="tk-margin">
                    <button
                      type="button"
                      onClick={() => handleToggle(t)}
                      className="tk-check"
                      aria-label={
                        t.isCompleted
                          ? `Reopen ${t.title}`
                          : `Complete ${t.title}`
                      }
                    >
                      {t.isCompleted && (
                        <FiCheck className="h-3.5 w-3.5 stroke-[3] text-[#b0372a]" />
                      )}
                    </button>
                  </span>
                  <div className="ml-3.5 flex min-w-0 flex-1 items-baseline justify-between gap-2">
                    <span className="tk-title truncate">{t.title}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={classNames(
                          'text-[11px] font-medium',
                          isOverdue ? 'text-[#a53a2c] font-bold' : 'text-[#6e653f]'
                        )}
                      >
                        {formatDate(t.dueDate, 'DD MMM')}
                      </span>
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
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="h-10" aria-hidden="true" />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Teacher Task"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleDetailedAdd}>Save Task</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Task Title" required>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Grade Class 5 math quiz"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Category">
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                options={[
                  { value: 'ADMIN', label: 'Admin / Grading' },
                  { value: 'CALL', label: 'Parent Call' },
                  { value: 'EMAIL', label: 'Email' },
                  { value: 'MEETING', label: 'Meeting' },
                  { value: 'FOLLOW_UP', label: 'Follow-up' },
                  { value: 'GENERAL', label: 'General' },
                ]}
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
          <FormField label="Due Date" required>
            <DatePicker
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>
    </section>
  );
}
