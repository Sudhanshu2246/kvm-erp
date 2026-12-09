import { z } from 'zod';

const CATEGORIES = ['GENERAL', 'CALL', 'EMAIL', 'MEETING', 'FOLLOW_UP', 'ADMIN'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(200),
  description: z.string().trim().max(600).optional().nullable(),
  category: z.enum(CATEGORIES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  dueDate: z.coerce.date().optional(),
  dueTime: z.string().trim().max(20).optional().nullable(),
});

export const updateTaskSchema = createTaskSchema.partial();

export const toggleTaskSchema = z.object({
  isCompleted: z.boolean(),
});
