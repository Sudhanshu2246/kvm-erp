import { z } from 'zod';
import { PAYMENT_MODES } from '../config/constants.js';

export const createSalaryStructureSchema = z.object({
  teacherId: z.string().uuid('Valid teacher is required'),
  basic: z.coerce.number().positive('Basic salary must be positive'),
  allowances: z.coerce.number().min(0).optional(),
  deductions: z.coerce.number().min(0).optional(),
  effectiveFrom: z.coerce.date().optional(),
});

export const generatePayrollSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
  teacherIds: z.array(z.string().uuid()).optional(),
  deductUnpaidLeave: z.boolean().optional(),
});

export const markSalaryPaidSchema = z.object({
  mode: z.enum(Object.values(PAYMENT_MODES)),
  reference: z.string().trim().max(120).optional().nullable(),
  paidOn: z.coerce.date().optional(),
});
