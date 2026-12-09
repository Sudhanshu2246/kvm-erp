import { z } from 'zod';
import { ALL_ROLES } from '../config/constants.js';

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(ALL_ROLES),
  isActive: z.boolean().optional(),
  mustChangePassword: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().optional(),
  password: z.string().min(8).max(100).optional(),
  role: z.enum(ALL_ROLES).optional(),
  isActive: z.boolean().optional(),
  mustChangePassword: z.boolean().optional(),
});

export const toggleStatusSchema = z.object({
  isActive: z.boolean(),
});
