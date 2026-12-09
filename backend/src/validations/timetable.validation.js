import { z } from 'zod';
import { DAYS_OF_WEEK } from '../config/constants.js';

export const createPeriodSchema = z.object({
  name: z.string().trim().min(1, 'Period name is required').max(40),
  order: z.coerce.number().int().min(1).max(20),
  startTime: z.string().trim().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  endTime: z.string().trim().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  isBreak: z.boolean().optional(),
});

export const updatePeriodSchema = createPeriodSchema.partial();

export const upsertTimetableEntrySchema = z.object({
  academicYearId: z.string().uuid().optional(),
  classId: z.string().uuid('Valid class is required'),
  sectionId: z.string().uuid('Valid section is required'),
  dayOfWeek: z.enum(DAYS_OF_WEEK),
  periodId: z.string().uuid('Valid period is required'),
  subjectId: z.string().uuid('Valid subject is required'),
  teacherId: z.string().uuid('Valid teacher is required'),
  room: z.string().trim().max(40).optional().nullable(),
});

export const updateTimetableEntrySchema = upsertTimetableEntrySchema.partial();

export const assignSubstituteSchema = z.object({
  timetableEntryId: z.string().uuid(),
  date: z.coerce.date(),
  substituteTeacherId: z.string().uuid(),
  reason: z.string().trim().max(200).optional().nullable(),
});
