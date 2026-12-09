import { z } from 'zod';

export const createStudentSchema = z.object({
  admissionNo: z.string().trim().max(40).optional(),
  name: z.string().trim().min(2, 'Student name is required').max(120),
  dob: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  classId: z.string().uuid('Valid class is required'),
  sectionId: z.string().uuid('Valid section is required'),
  rollNumber: z.string().trim().max(20).optional().nullable(),
  admissionDate: z.coerce.date().optional(),
  fatherName: z.string().trim().min(2, "Father's name is required").max(120),
  motherName: z.string().trim().min(2, "Mother's name is required").max(120),
  guardianPhone: z.string().trim().min(8, 'Valid phone is required').max(20),
  altPhone: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().min(3, 'Address is required').max(400),
  previousSchool: z.string().trim().max(200).optional().nullable(),
  medicalNotes: z.string().trim().max(400).optional().nullable(),
  status: z.enum(['ACTIVE', 'WITHDRAWN', 'PASSED_OUT']).optional(),
});

export const updateStudentSchema = createStudentSchema.partial();

export const promoteStudentsSchema = z.object({
  studentIds: z.array(z.string().uuid()).min(1, 'Select at least one student'),
  targetClassId: z.string().uuid().optional(),
  targetSectionId: z.string().uuid().optional(),
  markPassedOut: z.boolean().optional(),
});
