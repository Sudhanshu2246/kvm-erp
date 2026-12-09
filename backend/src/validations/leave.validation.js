import { z } from 'zod';

export const createLeaveTypeSchema = z.object({
  name: z.string().trim().min(2, 'Leave type name is required').max(60),
  yearlyQuota: z.coerce.number().int().min(0).default(0),
  isPaid: z.boolean().optional(),
  isUnlimited: z.boolean().optional(),
});

export const updateLeaveTypeSchema = createLeaveTypeSchema.partial();

export const createLeaveRequestSchema = z.object({
  teacherId: z.string().uuid().optional(),
  leaveTypeId: z.string().uuid('Leave type is required'),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  reason: z.string().trim().min(3, 'Reason is required').max(400),
});

export const reviewLeaveSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  remarks: z.string().trim().max(300).optional().nullable(),
});
