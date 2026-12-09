import bcrypt from 'bcrypt';
import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { BCRYPT_ROUNDS, ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { generateEmployeeId } from '../utils/numberGenerator.js';
import { recordAudit } from './audit.service.js';

/**
 * List teachers with pagination, search, and filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listTeachers(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = { deletedAt: null };

  if (query.status) where.status = query.status;
  if (query.subjectId) {
    where.subjects = { some: { subjectId: query.subjectId } };
  }
  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { name: { contains: s, mode: 'insensitive' } },
      { employeeId: { contains: s, mode: 'insensitive' } },
      { phone: { contains: s, mode: 'insensitive' } },
      { designation: { contains: s, mode: 'insensitive' } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.teacher.count({ where }),
    prisma.teacher.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: 'asc' },
      include: {
        user: { select: { id: true, email: true, isActive: true } },
        subjects: { include: { subject: true } },
        salaryStructures: { orderBy: { effectiveFrom: 'desc' }, take: 1 },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Get teacher counts summary.
 * @returns {Promise<object>}
 */
export async function getTeacherSummary() {
  const todayStart = dayjs().startOf('day').toDate();
  const todayEnd = dayjs().endOf('day').toDate();

  const [totalActive, inactive, resigned, onLeaveToday] = await Promise.all([
    prisma.teacher.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
    prisma.teacher.count({ where: { deletedAt: null, status: 'INACTIVE' } }),
    prisma.teacher.count({ where: { deletedAt: null, status: 'RESIGNED' } }),
    prisma.leaveRequest.count({
      where: {
        status: 'APPROVED',
        fromDate: { lte: todayEnd },
        toDate: { gte: todayStart },
      },
    }),
  ]);

  return {
    totalActive,
    inactive,
    resigned,
    onLeaveToday,
  };
}

/**
 * Get teacher profile by id. Teachers can only access their own record.
 * @param {string} id
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function getTeacherById(id, actor) {
  if (actor.role === ROLES.TEACHER && actor.teacher?.id !== id) {
    throw new ApiError(403, 'Teachers can only view their own profile');
  }

  const teacher = await prisma.teacher.findFirst({
    where: { id, deletedAt: null },
    include: {
      user: { select: { id: true, email: true, isActive: true, lastLoginAt: true } },
      subjects: { include: { subject: true } },
      assignments: {
        include: { class: true, section: true, subject: true },
      },
      salaryStructures: { orderBy: { effectiveFrom: 'desc' } },
      salaryPayments: { orderBy: [{ year: 'desc' }, { month: 'desc' }], take: 12 },
      leaveBalances: { include: { leaveType: true } },
    },
  });

  if (!teacher) throw new ApiError(404, 'Teacher not found');
  return teacher;
}

/**
 * Create a new teacher and optionally provision a linked TEACHER user login.
 * @param {object} data
 * @param {string|null} photoUrl
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function createTeacher(data, photoUrl, actor, ip) {
  const { subjectIds, createLogin, loginPassword, ...fields } = data;

  return prisma.$transaction(async (tx) => {
    let userId = fields.userId || null;

    if (createLogin && fields.email && !userId) {
      const email = fields.email.toLowerCase().trim();
      const existingUser = await tx.user.findUnique({ where: { email } });
      if (existingUser && !existingUser.deletedAt) {
        throw new ApiError(409, 'A user login with this email already exists');
      }
      const passwordHash = await bcrypt.hash(
        loginPassword || 'Teacher@12345',
        BCRYPT_ROUNDS
      );
      const user = await tx.user.create({
        data: {
          name: fields.name,
          email,
          passwordHash,
          role: ROLES.TEACHER,
          mustChangePassword: !loginPassword,
        },
      });
      userId = user.id;
    }

    const employeeId = fields.employeeId?.trim() || (await generateEmployeeId(tx));
    const teacher = await tx.teacher.create({
      data: {
        ...fields,
        employeeId,
        userId,
        photoUrl: photoUrl || undefined,
        subjects:
          Array.isArray(subjectIds) && subjectIds.length > 0
            ? { create: subjectIds.map((subjectId) => ({ subjectId })) }
            : undefined,
      },
      include: {
        subjects: { include: { subject: true } },
        user: { select: { id: true, email: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'CREATE',
      entity: 'Teacher',
      entityId: teacher.id,
      after: { employeeId: teacher.employeeId, name: teacher.name },
      ip,
    });

    return teacher;
  });
}

/**
 * Update a teacher profile.
 * @param {string} id
 * @param {object} data
 * @param {string|null} photoUrl
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function updateTeacher(id, data, photoUrl, actor, ip) {
  const existing = await prisma.teacher.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Teacher not found');

  const { subjectIds, ...rawFields } = data;
  const fields = { ...rawFields };
  delete fields.createLogin;
  delete fields.loginPassword;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.teacher.update({
      where: { id },
      data: {
        ...fields,
        ...(photoUrl ? { photoUrl } : {}),
      },
      include: {
        subjects: { include: { subject: true } },
      },
    });

    if (Array.isArray(subjectIds)) {
      await tx.teacherSubject.deleteMany({ where: { teacherId: id } });
      if (subjectIds.length > 0) {
        await tx.teacherSubject.createMany({
          data: subjectIds.map((subjectId) => ({ teacherId: id, subjectId })),
        });
      }
    }

    await recordAudit(tx, {
      userId: actor.id,
      action: 'UPDATE',
      entity: 'Teacher',
      entityId: id,
      before: { name: existing.name, designation: existing.designation, status: existing.status },
      after: { name: updated.name, designation: updated.designation, status: updated.status },
      ip,
    });

    return tx.teacher.findUnique({
      where: { id },
      include: { subjects: { include: { subject: true } } },
    });
  });
}

/**
 * Replace subjects taught by a teacher.
 * @param {string} teacherId
 * @param {Array<string>} subjectIds
 * @returns {Promise<object>}
 */
export async function setTeacherSubjects(teacherId, subjectIds) {
  const teacher = await prisma.teacher.findFirst({
    where: { id: teacherId, deletedAt: null },
  });
  if (!teacher) throw new ApiError(404, 'Teacher not found');

  await prisma.$transaction(async (tx) => {
    await tx.teacherSubject.deleteMany({ where: { teacherId } });
    if (subjectIds.length > 0) {
      await tx.teacherSubject.createMany({
        data: subjectIds.map((subjectId) => ({ teacherId, subjectId })),
      });
    }
  });

  return prisma.teacher.findUnique({
    where: { id: teacherId },
    include: { subjects: { include: { subject: true } } },
  });
}

/**
 * Assign a teacher to a class, section, and subject.
 * @param {string} teacherId
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function addClassAssignment(teacherId, data) {
  const teacher = await prisma.teacher.findFirst({
    where: { id: teacherId, deletedAt: null },
  });
  if (!teacher) throw new ApiError(404, 'Teacher not found');

  return prisma.teacherClassAssignment.create({
    data: {
      teacherId,
      classId: data.classId,
      sectionId: data.sectionId,
      subjectId: data.subjectId,
      academicYearId: data.academicYearId || null,
    },
    include: { class: true, section: true, subject: true },
  });
}

/**
 * Remove a teacher class assignment.
 * @param {string} teacherId
 * @param {string} assignmentId
 * @returns {Promise<void>}
 */
export async function removeClassAssignment(teacherId, assignmentId) {
  const existing = await prisma.teacherClassAssignment.findFirst({
    where: { id: assignmentId, teacherId },
  });
  if (!existing) throw new ApiError(404, 'Assignment not found');
  await prisma.teacherClassAssignment.delete({ where: { id: assignmentId } });
}

/**
 * Soft-delete a teacher.
 * @param {string} id
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<void>}
 */
export async function deleteTeacher(id, actor, ip) {
  const existing = await prisma.teacher.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Teacher not found');

  await prisma.$transaction(async (tx) => {
    await tx.teacher.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'INACTIVE' },
    });
    await recordAudit(tx, {
      userId: actor.id,
      action: 'DELETE',
      entity: 'Teacher',
      entityId: id,
      before: { employeeId: existing.employeeId, name: existing.name },
      ip,
    });
  });
}
