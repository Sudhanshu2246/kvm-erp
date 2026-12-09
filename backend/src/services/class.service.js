import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * List all academic years sorted newest first.
 * @returns {Promise<Array<object>>}
 */
export async function listAcademicYears() {
  return prisma.academicYear.findMany({
    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
  });
}

/**
 * Get the current active academic year or throw if none configured.
 * @returns {Promise<object>}
 */
export async function getCurrentAcademicYear() {
  const year = await prisma.academicYear.findFirst({
    where: { isCurrent: true },
  });
  if (!year) {
    const fallback = await prisma.academicYear.findFirst({
      orderBy: { startDate: 'desc' },
    });
    if (!fallback) throw new ApiError(404, 'No academic year configured');
    return fallback;
  }
  return year;
}

/**
 * Create an academic year; if marked current, unset other years.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createAcademicYear(data) {
  if (data.endDate <= data.startDate) {
    throw new ApiError(400, 'End date must be after start date');
  }
  return prisma.$transaction(async (tx) => {
    if (data.isCurrent) {
      await tx.academicYear.updateMany({ data: { isCurrent: false } });
    }
    return tx.academicYear.create({ data });
  });
}

/**
 * Update an academic year.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateAcademicYear(id, data) {
  const existing = await prisma.academicYear.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Academic year not found');

  return prisma.$transaction(async (tx) => {
    if (data.isCurrent) {
      await tx.academicYear.updateMany({
        where: { id: { not: id } },
        data: { isCurrent: false },
      });
    }
    return tx.academicYear.update({ where: { id }, data });
  });
}

/**
 * Delete an academic year if unused.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteAcademicYear(id) {
  const [structures, invoices, timetable] = await Promise.all([
    prisma.feeStructure.count({ where: { academicYearId: id } }),
    prisma.feeInvoice.count({ where: { academicYearId: id } }),
    prisma.timetableEntry.count({ where: { academicYearId: id } }),
  ]);
  if (structures + invoices + timetable > 0) {
    throw new ApiError(
      400,
      'Cannot delete academic year because fee structures, invoices, or timetable entries exist'
    );
  }
  await prisma.academicYear.delete({ where: { id } });
}

/**
 * List classes with sections and active student counts.
 * @returns {Promise<Array<object>>}
 */
export async function listClasses() {
  return prisma.class.findMany({
    where: { deletedAt: null },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    include: {
      sections: {
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              students: { where: { deletedAt: null, status: 'ACTIVE' } },
            },
          },
        },
      },
      _count: {
        select: {
          students: { where: { deletedAt: null, status: 'ACTIVE' } },
        },
      },
    },
  });
}

/**
 * Create a class with optional initial sections.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createClass(data) {
  const sectionNames =
    Array.isArray(data.sections) && data.sections.length > 0
      ? [...new Set(data.sections.map((s) => s.trim()))]
      : ['A'];

  return prisma.class.create({
    data: {
      name: data.name,
      displayOrder: data.displayOrder ?? 0,
      sections: {
        create: sectionNames.map((name) => ({ name })),
      },
    },
    include: {
      sections: { where: { deletedAt: null }, orderBy: { name: 'asc' } },
    },
  });
}

/**
 * Update a class.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateClass(id, data) {
  const existing = await prisma.class.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Class not found');
  return prisma.class.update({
    where: { id },
    data,
    include: { sections: { where: { deletedAt: null }, orderBy: { name: 'asc' } } },
  });
}

/**
 * Delete a class only if no students, fee structures, assignments, or timetable entries reference it.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteClass(id) {
  const existing = await prisma.class.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Class not found');

  const [students, feeStructures, timetable, assignments] = await Promise.all([
    prisma.student.count({ where: { classId: id, deletedAt: null } }),
    prisma.feeStructure.count({ where: { classId: id } }),
    prisma.timetableEntry.count({ where: { classId: id } }),
    prisma.teacherClassAssignment.count({ where: { classId: id } }),
  ]);

  if (students + feeStructures + timetable + assignments > 0) {
    throw new ApiError(
      400,
      `Cannot delete class "${existing.name}" because it is currently in use`
    );
  }

  await prisma.$transaction([
    prisma.section.updateMany({
      where: { classId: id, deletedAt: null },
      data: { deletedAt: new Date() },
    }),
    prisma.class.update({
      where: { id },
      data: { deletedAt: new Date() },
    }),
  ]);
}

/**
 * Add a section to an existing class.
 * @param {string} classId
 * @param {{ name: string }} data
 * @returns {Promise<object>}
 */
export async function createSection(classId, data) {
  const cls = await prisma.class.findFirst({
    where: { id: classId, deletedAt: null },
  });
  if (!cls) throw new ApiError(404, 'Class not found');

  return prisma.section.create({
    data: { classId, name: data.name.trim() },
  });
}

/**
 * Update a section name.
 * @param {string} sectionId
 * @param {{ name: string }} data
 * @returns {Promise<object>}
 */
export async function updateSection(sectionId, data) {
  const sec = await prisma.section.findFirst({
    where: { id: sectionId, deletedAt: null },
  });
  if (!sec) throw new ApiError(404, 'Section not found');
  return prisma.section.update({
    where: { id: sectionId },
    data: { name: data.name.trim() },
  });
}

/**
 * Delete a section if not in use.
 * @param {string} sectionId
 * @returns {Promise<void>}
 */
export async function deleteSection(sectionId) {
  const sec = await prisma.section.findFirst({
    where: { id: sectionId, deletedAt: null },
  });
  if (!sec) throw new ApiError(404, 'Section not found');

  const [students, timetable, assignments] = await Promise.all([
    prisma.student.count({ where: { sectionId, deletedAt: null } }),
    prisma.timetableEntry.count({ where: { sectionId } }),
    prisma.teacherClassAssignment.count({ where: { sectionId } }),
  ]);

  if (students + timetable + assignments > 0) {
    throw new ApiError(
      400,
      `Cannot delete section "${sec.name}" because it is currently in use`
    );
  }

  await prisma.section.update({
    where: { id: sectionId },
    data: { deletedAt: new Date() },
  });
}

/**
 * List all active subjects.
 * @returns {Promise<Array<object>>}
 */
export async function listSubjects() {
  return prisma.subject.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });
}

/**
 * Create a new subject.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createSubject(data) {
  return prisma.subject.create({
    data: {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
    },
  });
}

/**
 * Update a subject.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateSubject(id, data) {
  const existing = await prisma.subject.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Subject not found');

  return prisma.subject.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name.trim() } : {}),
      ...(data.code ? { code: data.code.trim().toUpperCase() } : {}),
    },
  });
}

/**
 * Delete a subject only if unused.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteSubject(id) {
  const existing = await prisma.subject.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Subject not found');

  const [teacherSubjects, assignments, timetable] = await Promise.all([
    prisma.teacherSubject.count({ where: { subjectId: id } }),
    prisma.teacherClassAssignment.count({ where: { subjectId: id } }),
    prisma.timetableEntry.count({ where: { subjectId: id } }),
  ]);

  if (teacherSubjects + assignments + timetable > 0) {
    throw new ApiError(
      400,
      `Cannot delete subject "${existing.name}" because it is currently in use`
    );
  }

  await prisma.subject.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
