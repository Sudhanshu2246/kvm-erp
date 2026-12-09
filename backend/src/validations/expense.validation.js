import { z } from 'zod';
import { PAYMENT_MODES } from '../config/constants.js';

export const createExpenseSchema = z.object({
  category: z.string().trim().min(2, 'Category is required').max(80),
  amount: z.coerce.number().positive('Amount must be positive'),
  date: z.coerce.date(),
  description: z.string().trim().max(300).optional().nullable(),
  paidMode: z.enum(Object.values(PAYMENT_MODES)).optional(),
  reference: z.string().trim().max(120).optional().nullable(),
});

export const updateExpenseSchema = createExpenseSchema.partial();
