import { z } from 'zod';
import { PAYMENT_MODES } from '../config/constants.js';

export const createFeeHeadSchema = z.object({
  name: z.string().trim().min(2, 'Fee head name is required').max(80),
  description: z.string().trim().max(250).optional().nullable(),
});

export const updateFeeHeadSchema = createFeeHeadSchema.partial();

export const upsertFeeStructureSchema = z.object({
  academicYearId: z.string().uuid('Valid academic year is required'),
  classId: z.string().uuid('Valid class is required'),
  feeHeadId: z.string().uuid('Valid fee head is required'),
  amount: z.coerce.number().positive('Amount must be positive'),
  frequency: z
    .enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'ONE_TIME'])
    .optional(),
  dueDay: z.coerce.number().int().min(1).max(28).optional(),
});

export const generateInvoicesSchema = z.object({
  academicYearId: z.string().uuid(),
  classId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
  periodLabel: z.string().trim().min(2).max(40),
  dueDate: z.coerce.date().optional(),
  feeHeadIds: z.array(z.string().uuid()).optional(),
});

export const collectPaymentSchema = z.object({
  invoiceId: z.string().uuid().optional(),
  studentId: z.string().uuid('Valid student is required'),
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  discount: z.coerce.number().min(0).optional(),
  fine: z.coerce.number().min(0).optional(),
  mode: z.enum(Object.values(PAYMENT_MODES)),
  reference: z.string().trim().max(120).optional().nullable(),
  paidOn: z.coerce.date().optional(),
  periodLabel: z.string().trim().max(40).optional(),
  items: z
    .array(
      z.object({
        feeHeadId: z.string().uuid(),
        amount: z.coerce.number().positive(),
      })
    )
    .optional(),
});

export const cancelPaymentSchema = z.object({
  cancelReason: z
    .string()
    .trim()
    .min(3, 'Cancellation reason is required')
    .max(300),
});
