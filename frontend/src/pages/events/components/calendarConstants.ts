import type { SchoolEvent } from '@/types';

export const EVENT_COLOR_VAR: Record<SchoolEvent['type'], string> = {
  HOLIDAY: 'var(--red)',
  EXAM: 'var(--navy)',
  CULTURAL: 'var(--plum)',
  SPORTS: 'var(--green)',
  MEETING: 'var(--amber)',
  OTHER: 'var(--slate)',
};

export const EVENT_LEGEND: Array<{ type: SchoolEvent['type']; label: string }> = [
  { type: 'HOLIDAY', label: 'Holiday' },
  { type: 'EXAM', label: 'Exam' },
  { type: 'CULTURAL', label: 'Cultural' },
  { type: 'SPORTS', label: 'Sports' },
  { type: 'MEETING', label: 'Meeting' },
];
