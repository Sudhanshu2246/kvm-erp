import { z } from 'zod';
import { ALL_ROLES } from '../config/constants.js';

export const createEventSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(150),
  description: z.string().trim().max(500).optional().nullable(),
  date: z.coerce.date(),
  startTime: z.string().trim().max(20).optional().nullable(),
  endTime: z.string().trim().max(20).optional().nullable(),
  type: z.enum(['HOLIDAY', 'EXAM', 'CULTURAL', 'SPORTS', 'MEETING', 'OTHER']).optional(),
  audience: z.array(z.enum(ALL_ROLES)).optional(),
});

export const updateEventSchema = createEventSchema.partial();

export const createNoticeSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(150),
  body: z.string().trim().min(3, 'Notice body is required').max(2000),
  audienceRoles: z.array(z.enum(ALL_ROLES)).optional(),
});

export const updateNoticeSchema = createNoticeSchema.partial();
