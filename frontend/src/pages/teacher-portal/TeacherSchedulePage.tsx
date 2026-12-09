import { useEffect, useMemo } from 'react';
import { FiDownload } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  exportTimetablePdfThunk,
  fetchMyScheduleThunk,
} from '@/connection/thunks/timetableThunks';
import { useAuth } from '@/hooks';
import { DAYS_LIST } from '@/utils/constants';
import type { TimetableEntry } from '@/types';
import { Badge, Button, Spinner } from '@/components/ui';
import { PageHeader } from '@/components/layout';

export function TeacherSchedulePage() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { currentView, loading } = useAppSelector((s) => s.timetable);

  useEffect(() => {
    dispatch(fetchMyScheduleThunk());
  }, [dispatch]);

  const entryMap = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const e of currentView?.entries || []) {
      map.set(`${e.dayOfWeek}:${e.periodId}`, e);
    }
    return map;
  }, [currentView]);

  if (loading && !currentView) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" className="text-primary-700" />
      </div>
    );
  }

  const periods = currentView?.periods || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Weekly Schedule"
        subtitle="Your assigned teaching periods across Monday to Saturday"
        actions={
          user?.teacherId && (
            <Button
              variant="outline"
              leftIcon={<FiDownload />}
              onClick={() =>
                dispatch(exportTimetablePdfThunk({ teacherId: user.teacherId! }))
              }
            >
              Download PDF
            </Button>
          )
        }
      />

      <div className="overflow-x-auto rounded-xl border border-border-soft bg-surface">
        <table className="min-w-full divide-y divide-border-soft text-xs">
          <thead className="bg-primary-900 text-white">
            <tr>
              <th className="px-3 py-3 text-left">Day</th>
              {periods.map((p) => (
                <th key={p.id} className="px-3 py-3 text-center">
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
                      <td key={p.id} className="bg-accent-100/50 px-2 py-3 text-center">
                        <Badge variant="accent">Break</Badge>
                      </td>
                    );
                  }
                  const entry = entryMap.get(`${day}:${p.id}`);
                  return (
                    <td key={p.id} className="px-2 py-2.5 text-center">
                      {entry ? (
                        <div className="rounded-lg bg-primary-100/50 p-2">
                          <p className="font-semibold text-primary-900">
                            {entry.subject?.name}
                          </p>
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
  );
}
