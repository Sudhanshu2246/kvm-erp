import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { DAYS_OF_WEEK, ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { generateTimetablePdf } from '../utils/pdfHelper.js';
import { getCurrentAcademicYear } from './class.service.js';
import { getSettingsMap } from './setting.service.js';

/**
 * List all configured school periods sorted by order.
 * @returns {Promise<Array<object>>}
 */
export async function listPeriods() {
  return prisma.period.findMany({ orderBy: { order: 'asc' } });
}

/**
 * Create a school period.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createPeriod(data) {
  return prisma.period.create({ data });
}

/**
 * Update a school period.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updatePeriod(id, data) {
  const existing = await prisma.period.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Period not found');
  return prisma.period.update({ where: { id }, data });
}

/**
 * Delete a period if no timetable entries use it.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deletePeriod(id) {
  const count = await prisma.timetableEntry.count({ where: { periodId: id } });
  if (count > 0) {
    throw new ApiError(400, 'Cannot delete period that has timetable entries');
  }
  await prisma.period.delete({ where: { id } });
}

async function resolveAcademicYearId(academicYearId) {
  if (academicYearId) return academicYearId;
  const current = await getCurrentAcademicYear();
  return current.id;
}

/**
 * Validate and create a timetable entry, rejecting class or teacher double-bookings.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createTimetableEntry(data) {
  const academicYearId = await resolveAcademicYearId(data.academicYearId);
  const period = await prisma.period.findUnique({ where: { id: data.periodId } });
  if (!period) throw new ApiError(404, 'Period not found');
  if (period.isBreak) {
    throw new ApiError(400, `Cannot schedule a class during break (${period.name})`);
  }

  const [classConflict, teacherConflict] = await Promise.all([
    prisma.timetableEntry.findFirst({
      where: {
        academicYearId,
        dayOfWeek: data.dayOfWeek,
        periodId: data.periodId,
        classId: data.classId,
        sectionId: data.sectionId,
      },
      include: { subject: true, teacher: true, class: true, section: true },
    }),
    prisma.timetableEntry.findFirst({
      where: {
        academicYearId,
        dayOfWeek: data.dayOfWeek,
        periodId: data.periodId,
        teacherId: data.teacherId,
      },
      include: { subject: true, teacher: true, class: true, section: true },
    }),
  ]);

  if (classConflict) {
    throw new ApiError(
      409,
      `Class conflict: ${classConflict.class.name} ${classConflict.section.name} already has ${classConflict.subject.name} (${classConflict.teacher.name}) on ${data.dayOfWeek} during ${period.name}`
    );
  }

  if (teacherConflict) {
    throw new ApiError(
      409,
      `Teacher conflict: ${teacherConflict.teacher.name} is already assigned to ${teacherConflict.class.name} ${teacherConflict.section.name} (${teacherConflict.subject.name}) on ${data.dayOfWeek} during ${period.name}`
    );
  }

  return prisma.timetableEntry.create({
    data: {
      academicYearId,
      classId: data.classId,
      sectionId: data.sectionId,
      dayOfWeek: data.dayOfWeek,
      periodId: data.periodId,
      subjectId: data.subjectId,
      teacherId: data.teacherId,
      room: data.room || null,
    },
    include: {
      class: true,
      section: true,
      period: true,
      subject: true,
      teacher: { select: { id: true, name: true, employeeId: true } },
    },
  });
}

/**
 * Update an existing timetable entry with conflict detection.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateTimetableEntry(id, data) {
  const existing = await prisma.timetableEntry.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Timetable entry not found');

  const merged = {
    academicYearId: data.academicYearId ?? existing.academicYearId,
    classId: data.classId ?? existing.classId,
    sectionId: data.sectionId ?? existing.sectionId,
    dayOfWeek: data.dayOfWeek ?? existing.dayOfWeek,
    periodId: data.periodId ?? existing.periodId,
    subjectId: data.subjectId ?? existing.subjectId,
    teacherId: data.teacherId ?? existing.teacherId,
    room: data.room !== undefined ? data.room : existing.room,
  };

  const period = await prisma.period.findUnique({ where: { id: merged.periodId } });
  if (!period) throw new ApiError(404, 'Period not found');
  if (period.isBreak) {
    throw new ApiError(400, `Cannot schedule a class during break (${period.name})`);
  }

  const [classConflict, teacherConflict] = await Promise.all([
    prisma.timetableEntry.findFirst({
      where: {
        id: { not: id },
        academicYearId: merged.academicYearId,
        dayOfWeek: merged.dayOfWeek,
        periodId: merged.periodId,
        classId: merged.classId,
        sectionId: merged.sectionId,
      },
      include: { subject: true, teacher: true, class: true, section: true },
    }),
    prisma.timetableEntry.findFirst({
      where: {
        id: { not: id },
        academicYearId: merged.academicYearId,
        dayOfWeek: merged.dayOfWeek,
        periodId: merged.periodId,
        teacherId: merged.teacherId,
      },
      include: { subject: true, teacher: true, class: true, section: true },
    }),
  ]);

  if (classConflict) {
    throw new ApiError(
      409,
      `Class conflict: ${classConflict.class.name} ${classConflict.section.name} already has ${classConflict.subject.name} on ${merged.dayOfWeek} during ${period.name}`
    );
  }
  if (teacherConflict) {
    throw new ApiError(
      409,
      `Teacher conflict: ${teacherConflict.teacher.name} is already teaching ${teacherConflict.class.name} ${teacherConflict.section.name} on ${merged.dayOfWeek} during ${period.name}`
    );
  }

  return prisma.timetableEntry.update({
    where: { id },
    data: merged,
    include: {
      class: true,
      section: true,
      period: true,
      subject: true,
      teacher: { select: { id: true, name: true, employeeId: true } },
    },
  });
}

/**
 * Delete a timetable entry.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteTimetableEntry(id) {
  const existing = await prisma.timetableEntry.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Timetable entry not found');
  await prisma.timetableEntry.delete({ where: { id } });
}

/**
 * Get class-section weekly timetable grid.
 * @param {string} classId
 * @param {string} sectionId
 * @param {object} query
 * @returns {Promise<object>}
 */
export async function getClassTimetable(classId, sectionId, query = {}) {
  const academicYearId = await resolveAcademicYearId(query.academicYearId);
  const [periods, entries, cls, sec, substitutes] = await Promise.all([
    listPeriods(),
    prisma.timetableEntry.findMany({
      where: { academicYearId, classId, sectionId },
      include: {
        subject: true,
        teacher: { select: { id: true, name: true, employeeId: true } },
        period: true,
        class: true,
        section: true,
      },
    }),
    prisma.class.findUnique({ where: { id: classId }, select: { id: true, name: true } }),
    prisma.section.findUnique({ where: { id: sectionId }, select: { id: true, name: true } }),
    prisma.timetableSubstitute.findMany({
      where: {
        timetableEntry: { academicYearId, classId, sectionId },
        date: { gte: dayjs().startOf('day').toDate() },
      },
      include: {
        substituteTeacher: { select: { id: true, name: true, employeeId: true } },
      },
      orderBy: { date: 'asc' },
    }),
  ]);

  return {
    academicYearId,
    class: cls,
    section: sec,
    days: DAYS_OF_WEEK,
    periods,
    entries,
    substitutes,
  };
}

/**
 * Get teacher weekly timetable grid. Teachers can only view their own schedule.
 * @param {string} teacherId
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function getTeacherTimetable(teacherId, query = {}, actor) {
  if (actor.role === ROLES.TEACHER && actor.teacher?.id !== teacherId) {
    throw new ApiError(403, 'Teachers can only view their own schedule');
  }

  const academicYearId = await resolveAcademicYearId(query.academicYearId);
  const [periods, entries, teacher, substitutions] = await Promise.all([
    listPeriods(),
    prisma.timetableEntry.findMany({
      where: { academicYearId, teacherId },
      include: {
        class: true,
        section: true,
        subject: true,
        period: true,
      },
    }),
    prisma.teacher.findUnique({
      where: { id: teacherId },
      select: { id: true, name: true, employeeId: true, designation: true },
    }),
    prisma.timetableSubstitute.findMany({
      where: {
        substituteTeacherId: teacherId,
        date: { gte: dayjs().startOf('day').toDate() },
      },
      include: {
        timetableEntry: {
          include: { class: true, section: true, subject: true, period: true },
        },
      },
      orderBy: { date: 'asc' },
    }),
  ]);

  if (!teacher) throw new ApiError(404, 'Teacher not found');

  return {
    academicYearId,
    teacher,
    days: DAYS_OF_WEEK,
    periods,
    entries,
    substitutions,
  };
}

/**
 * Assign a substitute teacher for a specific date and timetable slot.
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function assignSubstitute(payload) {
  const entry = await prisma.timetableEntry.findUnique({
    where: { id: payload.timetableEntryId },
    include: { period: true, class: true, section: true },
  });
  if (!entry) throw new ApiError(404, 'Timetable entry not found');

  const subTeacher = await prisma.teacher.findFirst({
    where: { id: payload.substituteTeacherId, deletedAt: null, status: 'ACTIVE' },
  });
  if (!subTeacher) throw new ApiError(404, 'Substitute teacher not found or inactive');
  if (subTeacher.id === entry.teacherId) {
    throw new ApiError(400, 'Substitute teacher cannot be the same as regular teacher');
  }

  const targetDate = dayjs(payload.date).startOf('day').toDate();
  const dateEnd = dayjs(payload.date).endOf('day').toDate();

  const [regularBusy, alreadySubstituting] = await Promise.all([
    prisma.timetableEntry.findFirst({
      where: {
        academicYearId: entry.academicYearId,
        dayOfWeek: entry.dayOfWeek,
        periodId: entry.periodId,
        teacherId: subTeacher.id,
      },
      include: { class: true, section: true },
    }),
    prisma.timetableSubstitute.findFirst({
      where: {
        substituteTeacherId: subTeacher.id,
        date: { gte: targetDate, lte: dateEnd },
        timetableEntry: { periodId: entry.periodId },
      },
    }),
  ]);

  if (regularBusy) {
    throw new ApiError(
      409,
      `${subTeacher.name} is already teaching ${regularBusy.class.name} ${regularBusy.section.name} in ${entry.period.name} on ${entry.dayOfWeek}`
    );
  }
  if (alreadySubstituting) {
    throw new ApiError(
      409,
      `${subTeacher.name} is already assigned another substitution in ${entry.period.name} on this date`
    );
  }

  return prisma.timetableSubstitute.upsert({
    where: {
      timetableEntryId_date: {
        timetableEntryId: entry.id,
        date: targetDate,
      },
    },
    update: {
      substituteTeacherId: subTeacher.id,
      reason: payload.reason || null,
    },
    create: {
      timetableEntryId: entry.id,
      date: targetDate,
      substituteTeacherId: subTeacher.id,
      reason: payload.reason || null,
    },
    include: {
      substituteTeacher: { select: { id: true, name: true, employeeId: true } },
    },
  });
}

/**
 * Export class-wise or teacher-wise timetable PDF.
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export async function exportTimetablePdf(query, actor) {
  const schoolInfo = await getSettingsMap();
  if (query.teacherId) {
    const data = await getTeacherTimetable(query.teacherId, query, actor);
    const buffer = await generateTimetablePdf({
      title: `Teacher Timetable: ${data.teacher.name} (${data.teacher.employeeId})`,
      subtitle: data.teacher.designation,
      periods: data.periods,
      entries: data.entries,
      days: data.days,
      schoolInfo,
    });
    return { buffer, filename: `timetable-${data.teacher.employeeId}.pdf` };
  }

  if (!query.classId || !query.sectionId) {
    throw new ApiError(400, 'Provide either classId & sectionId or teacherId');
  }
  const data = await getClassTimetable(query.classId, query.sectionId, query);
  const label = `${data.class?.name || 'Class'} ${data.section?.name || ''}`.trim();
  const buffer = await generateTimetablePdf({
    title: `Class Timetable: ${label}`,
    subtitle: 'Kamla Vidya Mandir Weekly Schedule',
    periods: data.periods,
    entries: data.entries,
    days: data.days,
    schoolInfo,
  });
  return { buffer, filename: `timetable-${label.replace(/\s+/g, '-')}.pdf` };
}
