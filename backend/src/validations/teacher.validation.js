import { z } from 'zod';

export const createTeacherSchema = z.object({
  employeeId: z.string().trim().max(40).optional(),
  userId: z.string().uuid().optional().nullable(),
  createLogin: z.coerce.boolean().optional(),
  loginPassword: z.string().min(8).max(100).optional(),
  name: z.string().trim().min(2, 'Teacher name is required').max(120),
  phone: z.string().trim().min(8, 'Valid phone is required').max(20),
  email: z.string().trim().email('Valid email is required').optional().nullable(),
  address: z.string().trim().min(3, 'Address is required').max(400),
  qualification: z.string().trim().min(2, 'Qualification is required').max(120),
  designation: z.string().trim().min(2, 'Designation is required').max(100),
  joiningDate: z.coerce.date(),
  bankName: z.string().trim().max(120).optional().nullable(),
  accountNo: z.string().trim().max(40).optional().nullable(),
  ifsc: z.string().trim().max(20).optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'RESIGNED']).optional(),
  subjectIds: z.array(z.string().uuid()).optional(),
});

export const updateTeacherSchema = createTeacherSchema.partial();

export const assignSubjectsSchema = z.object({
  subjectIds: z.array(z.string().uuid()),
});

export const assignClassSchema = z.object({
  classId: z.string().uuid(),
  sectionId: z.string().uuid(),
  subjectId: z.string().uuid(),
  academicYearId: z.string().uuid().optional(),
});
