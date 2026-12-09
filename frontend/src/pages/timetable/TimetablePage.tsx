import { useEffect, useMemo, useState } from 'react';
import { FiDownload, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchClassesThunk, fetchSubjectsThunk } from '@/connection/thunks/academicThunks';
import { fetchTeachersThunk } from '@/connection/thunks/teacherThunks';
import {
  createPeriodThunk,
  createTimetableEntryThunk,
  deletePeriodThunk,
  deleteTimetableEntryThunk,
  exportTimetablePdfThunk,
  fetchClassTimetableThunk,
  fetchPeriodsThunk,
  fetchTeacherTimetableThunk,
} from '@/connection/thunks/timetableThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth } from '@/hooks';
import { DayOfWeek, UserRole, type TimetableEntry } from '@/types';
import { DAYS_LIST } from '@/utils/constants';
import { Badge, Button, Input, Modal, Select, Tabs } from '@/components/ui';
import { FormField } from '@/components/form';
import { PageHeader } from '@/components/layout';

export function TimetablePage() {
  const dispatch = useAppDispatch();
  const { hasRole } = useAuth();
  const canEdit = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);

  const { classes, subjects } = useAppSelector((s) => s.academic);
  const { items: teachers } = useAppSelector((s) => s.teacher);
  const { periods, currentView } = useAppSelector((s) => s.timetable);

  const [tab, setTab] = useState('class');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [teacherId, setTeacherId] = useState('');

  const [slotModal, setSlotModal] = useState<{
    day: DayOfWeek;
    periodId: string;
  } | null>(null);
  const [slotSubjectId, setSlotSubjectId] = useState('');
  const [slotTeacherId, setSlotTeacherId] = useState('');
  const [slotRoom, setSlotRoom] = useState('');

  const [periodModal, setPeriodModal] = useState(false);
  const [pName, setPName] = useState('');
  const [pOrder, setPOrder] = useState('1');
  const [pStart, setPStart] = useState('08:00');
  const [pEnd, setPEnd] = useState('08:40');
  const [pBreak, setPBreak] = useState(false);

  useEffect(() => {
    dispatch(fetchClassesThunk());
    dispatch(fetchSubjectsThunk());
    dispatch(fetchTeachersThunk({ limit: 100, status: 'ACTIVE' }));
    dispatch(fetchPeriodsThunk());
  }, [dispatch]);

  const effectiveClassId = classId || classes[0]?.id || '';
  const selectedClass = classes.find((c) => c.id === effectiveClassId);
  const effectiveSectionId =
    sectionId || selectedClass?.sections[0]?.id || '';
  const effectiveTeacherId = teacherId || teachers[0]?.id || '';

  useEffect(() => {
    if (tab === 'class' && effectiveClassId && effectiveSectionId) {
      dispatch(
        fetchClassTimetableThunk({
          classId: effectiveClassId,
          sectionId: effectiveSectionId,
        })
      );
    } else if (tab === 'teacher' && effectiveTeacherId) {
      dispatch(fetchTeacherTimetableThunk(effectiveTeacherId));
    }
  }, [tab, effectiveClassId, effectiveSectionId, effectiveTeacherId, dispatch]);

  const entryMap = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const e of currentView?.entries || []) {
      map.set(`${e.dayOfWeek}:${e.periodId}`, e);
    }
    return map;
  }, [currentView]);

  const handleSaveSlot = async () => {
    if (
      !slotModal ||
      !effectiveClassId ||
      !effectiveSectionId ||
      !slotSubjectId ||
      !slotTeacherId
    )
      return;
    const res = await dispatch(
      createTimetableEntryThunk({
        classId: effectiveClassId,
        sectionId: effectiveSectionId,
        dayOfWeek: slotModal.day,
        periodId: slotModal.periodId,
        subjectId: slotSubjectId,
        teacherId: slotTeacherId,
        room: slotRoom || undefined,
      })
    );
    if (createTimetableEntryThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Timetable slot assigned' }));
      setSlotModal(null);
      dispatch(
        fetchClassTimetableThunk({
          classId: effectiveClassId,
          sectionId: effectiveSectionId,
        })
      );
    } else {
      dispatch(
        addToast({
          variant: 'error',
          title: 'Schedule Conflict',
          message: res.payload || 'Cannot assign slot',
        })
      );
    }
  };

  const handleCreatePeriod = async () => {
    const res = await dispatch(
      createPeriodThunk({
        name: pName,
        order: Number(pOrder),
        startTime: pStart,
        endTime: pEnd,
        isBreak: pBreak,
      })
    );
    if (createPeriodThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Period created' }));
      setPeriodModal(false);
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable"
        subtitle="Manage school periods, class-wise grids with conflict detection, and PDF export"
        actions={
          <Button
            variant="outline"
            leftIcon={<FiDownload />}
            onClick={() =>
              dispatch(
                exportTimetablePdfThunk(
                  tab === 'teacher'
                    ? { teacherId: effectiveTeacherId }
                    : { classId: effectiveClassId, sectionId: effectiveSectionId }
                )
              )
            }
          >
            Export PDF
          </Button>
        }
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'class', label: 'Class-wise Grid' },
          { key: 'teacher', label: 'Teacher-wise View' },
          ...(canEdit ? [{ key: 'periods', label: 'Periods Setup' }] : []),
        ]}
      />

      {tab === 'class' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-xl border border-border-soft bg-surface p-4">
            <div className="w-44">
              <Select
                value={effectiveClassId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setClassId(nextId);
                  const cls = classes.find((c) => c.id === nextId);
                  setSectionId(cls?.sections[0]?.id || '');
                }}
                options={classes.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
            <div className="w-36">
              <Select
                value={effectiveSectionId}
                onChange={(e) => setSectionId(e.target.value)}
                options={(selectedClass?.sections || []).map((s) => ({
                  value: s.id,
                  label: `Section ${s.name}`,
                }))}
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border-soft bg-surface">
            <table className="min-w-full divide-y divide-border-soft text-xs">
              <thead className="bg-primary-900 text-white">
                <tr>
                  <th className="px-3 py-3 text-left font-semibold">Day</th>
                  {periods.map((p) => (
                    <th key={p.id} className="px-3 py-3 text-center font-semibold">
                      <div>{p.name}</div>
                      <div className="text-[10px] text-primary-100/80">
                        {p.startTime}–{p.endTime}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {DAYS_LIST.map((day) => (
                  <tr key={day}>
                    <td className="px-3 py-3 font-semibold text-primary-900">{day}</td>
                    {periods.map((p) => {
                      if (p.isBreak) {
                        return (
                          <td
                            key={p.id}
                            className="bg-accent-100/50 px-2 py-3 text-center font-medium text-amber-800"
                          >
                            BREAK
                          </td>
                        );
                      }
                      const entry = entryMap.get(`${day}:${p.id}`);
                      return (
                        <td key={p.id} className="px-2 py-2 text-center align-top">
                          {entry ? (
                            <div className="rounded-lg border border-primary-100 bg-primary-100/40 p-2">
                              <p className="font-semibold text-primary-900">
                                {entry.subject?.name}
                              </p>
                              <p className="text-[11px] text-text-muted">
                                {entry.teacher?.name}
                              </p>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => dispatch(deleteTimetableEntryThunk(entry.id))}
                                  className="mt-1 text-[10px] text-danger-600 hover:underline cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ) : canEdit ? (
                            <button
                              type="button"
                              onClick={() => setSlotModal({ day, periodId: p.id })}
                              className="w-full rounded-lg border border-dashed border-border-soft py-3 text-text-muted hover:border-primary-500 hover:text-primary-700 cursor-pointer"
                            >
                              + Assign
                            </button>
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'teacher' && (
        <div className="space-y-4">
          <div className="w-72 rounded-xl border border-border-soft bg-surface p-4">
            <Select
              value={effectiveTeacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              options={teachers.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.employeeId})`,
              }))}
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-border-soft bg-surface">
            <table className="min-w-full divide-y divide-border-soft text-xs">
              <thead className="bg-primary-900 text-white">
                <tr>
                  <th className="px-3 py-3 text-left">Day</th>
                  {periods.map((p) => (
                    <th key={p.id} className="px-3 py-3 text-center">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft">
                {DAYS_LIST.map((day) => (
                  <tr key={day}>
                    <td className="px-3 py-3 font-semibold">{day}</td>
                    {periods.map((p) => {
                      const entry = entryMap.get(`${day}:${p.id}`);
                      return (
                        <td key={p.id} className="px-2 py-2 text-center">
                          {p.isBreak ? (
                            <Badge variant="accent">Break</Badge>
                          ) : entry ? (
                            <div className="rounded-lg bg-primary-100/50 p-2">
                              <p className="font-semibold">{entry.subject?.name}</p>
                              <p className="text-[11px] text-text-muted">
                                {entry.class?.name} {entry.section?.name}
                              </p>
                            </div>
                          ) : (
                            <span className="text-text-muted">Free</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'periods' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button leftIcon={<FiPlus />} onClick={() => setPeriodModal(true)}>
              Add Period
            </Button>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface divide-y divide-border-soft">
            {periods.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <span className="font-semibold">{p.name}</span>
                  <span className="ml-2 text-xs text-text-muted">
                    ({p.startTime} – {p.endTime})
                  </span>
                  {p.isBreak && (
                    <Badge variant="accent" className="ml-2">
                      Break
                    </Badge>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => dispatch(deletePeriodThunk(p.id))}
                >
                  <FiTrash2 className="h-4 w-4 text-danger-600" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(slotModal)}
        onClose={() => setSlotModal(null)}
        title={`Assign Slot — ${slotModal?.day}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSlotModal(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSlot}>Assign</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Subject" required>
            <Select
              value={slotSubjectId}
              onChange={(e) => setSlotSubjectId(e.target.value)}
              placeholder="Select Subject"
              options={subjects.map((s) => ({ value: s.id, label: s.name }))}
            />
          </FormField>
          <FormField label="Teacher" required>
            <Select
              value={slotTeacherId}
              onChange={(e) => setSlotTeacherId(e.target.value)}
              placeholder="Select Teacher"
              options={teachers.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.employeeId})`,
              }))}
            />
          </FormField>
          <FormField label="Room">
            <Input
              value={slotRoom}
              onChange={(e) => setSlotRoom(e.target.value)}
              placeholder="e.g. Room 204"
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        isOpen={periodModal}
        onClose={() => setPeriodModal(false)}
        title="Add Period"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPeriodModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePeriod}>Save Period</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Name" required>
            <Input value={pName} onChange={(e) => setPName(e.target.value)} />
          </FormField>
          <FormField label="Order" required>
            <Input type="number" value={pOrder} onChange={(e) => setPOrder(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="Start Time" required>
              <Input value={pStart} onChange={(e) => setPStart(e.target.value)} />
            </FormField>
            <FormField label="End Time" required>
              <Input value={pEnd} onChange={(e) => setPEnd(e.target.value)} />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={pBreak}
              onChange={(e) => setPBreak(e.target.checked)}
            />
            <span>Mark as Break / Lunch</span>
          </label>
        </div>
      </Modal>
    </div>
  );
}
