import { z } from 'zod';

export const createAcademicYearSchema = z.object({
  name: z.string().trim().min(4, 'Academic year name is required').max(30),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isCurrent: z.boolean().optional(),
});

export const updateAcademicYearSchema = createAcademicYearSchema.partial();

export const createClassSchema = z.object({
  name: z.string().trim().min(1, 'Class name is required').max(50),
  displayOrder: z.coerce.number().int().min(0).optional(),
  sections: z.array(z.string().trim().min(1).max(20)).optional(),
});

export const updateClassSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});

export const createSectionSchema = z.object({
  name: z.string().trim().min(1, 'Section name is required').max(20),
});

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(80),
  code: z.string().trim().min(1, 'Subject code is required').max(20),
});

export const updateSubjectSchema = createSubjectSchema.partial();
