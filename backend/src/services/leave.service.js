import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { DAYS_OF_WEEK, ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordAudit } from './audit.service.js';

/**
 * List leave types.
 * @returns {Promise<Array<object>>}
 */
export async function listLeaveTypes() {
  return prisma.leaveType.findMany({ orderBy: { name: 'asc' } });
}

/**
 * Create a leave type.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createLeaveType(data) {
  return prisma.leaveType.create({ data });
}

/**
 * Update a leave type.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateLeaveType(id, data) {
  const existing = await prisma.leaveType.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Leave type not found');
  return prisma.leaveType.update({ where: { id }, data });
}

/**
 * Get leave balances for a teacher in a given year.
 * @param {string} teacherId
 * @param {number} [year]
 * @returns {Promise<Array<object>>}
 */
export async function getLeaveBalances(teacherId, year = dayjs().year()) {
  const [types, balances] = await Promise.all([
    prisma.leaveType.findMany({ orderBy: { name: 'asc' } }),
    prisma.leaveBalance.findMany({ where: { teacherId, year } }),
  ]);

  const balMap = new Map(balances.map((b) => [b.leaveTypeId, b]));
  return types.map((t) => {
    const used = balMap.get(t.id)?.used || 0;
    return {
      leaveTypeId: t.id,
      leaveTypeName: t.name,
      isPaid: t.isPaid,
      isUnlimited: t.isUnlimited,
      year,
      yearlyQuota: t.yearlyQuota,
      used,
      remaining: t.isUnlimited ? null : Math.max(0, t.yearlyQuota - used),
    };
  });
}

/**
 * List leave requests. Teachers see only their own requests.
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listLeaveRequests(query, actor) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (actor.role === ROLES.TEACHER) {
    if (!actor.teacher?.id) {
      throw new ApiError(404, 'No teacher profile linked to your account');
    }
    where.teacherId = actor.teacher.id;
  } else if (query.teacherId) {
    where.teacherId = query.teacherId;
  }

  if (query.status) where.status = query.status;
  if (query.leaveTypeId) where.leaveTypeId = query.leaveTypeId;

  const [total, items] = await Promise.all([
    prisma.leaveRequest.count({ where }),
    prisma.leaveRequest.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        teacher: {
          select: { id: true, name: true, employeeId: true, designation: true },
        },
        leaveType: true,
        reviewedBy: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Submit a leave request with overlap and balance checks.
 * @param {object} payload
 * @param {string|null} attachmentUrl
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function createLeaveRequest(payload, attachmentUrl, actor, ip) {
  let teacherId = payload.teacherId;
  if (actor.role === ROLES.TEACHER) {
    if (!actor.teacher?.id) {
      throw new ApiError(404, 'No teacher profile linked to your account');
    }
    teacherId = actor.teacher.id;
  }
  if (!teacherId) {
    throw new ApiError(400, 'Teacher ID is required');
  }

  const from = dayjs(payload.fromDate).startOf('day');
  const to = dayjs(payload.toDate).startOf('day');
  if (to.isBefore(from)) {
    throw new ApiError(400, 'To date cannot be before From date');
  }
  const days = to.diff(from, 'day') + 1;

  const [teacher, leaveType, overlapping] = await Promise.all([
    prisma.teacher.findFirst({ where: { id: teacherId, deletedAt: null } }),
    prisma.leaveType.findUnique({ where: { id: payload.leaveTypeId } }),
    prisma.leaveRequest.findFirst({
      where: {
        teacherId,
        status: { in: ['PENDING', 'APPROVED'] },
        fromDate: { lte: to.endOf('day').toDate() },
        toDate: { gte: from.toDate() },
      },
    }),
  ]);

  if (!teacher) throw new ApiError(404, 'Teacher not found');
  if (!leaveType) throw new ApiError(404, 'Leave type not found');
  if (overlapping) {
    throw new ApiError(
      409,
      'Leave dates overlap with an existing pending or approved leave request'
    );
  }

  if (!leaveType.isUnlimited) {
    const year = from.year();
    const balance = await prisma.leaveBalance.findUnique({
      where: {
        teacherId_leaveTypeId_year: {
          teacherId,
          leaveTypeId: leaveType.id,
          year,
        },
      },
    });
    const used = balance?.used || 0;
    const remaining = leaveType.yearlyQuota - used;
    if (days > remaining) {
      throw new ApiError(
        400,
        `Insufficient ${leaveType.name} balance. Remaining: ${Math.max(0, remaining)} day(s), Requested: ${days} day(s)`
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const request = await tx.leaveRequest.create({
      data: {
        teacherId,
        leaveTypeId: leaveType.id,
        fromDate: from.toDate(),
        toDate: to.endOf('day').toDate(),
        days,
        reason: payload.reason,
        attachmentUrl: attachmentUrl || null,
        status: 'PENDING',
      },
      include: {
        teacher: { select: { id: true, name: true, employeeId: true } },
        leaveType: true,
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'CREATE_LEAVE_REQUEST',
      entity: 'LeaveRequest',
      entityId: request.id,
      after: { teacherId, days, fromDate: from.format('YYYY-MM-DD') },
      ip,
    });

    return request;
  });
}

function getDayOfWeekEnum(d) {
  // dayjs().day(): 0=Sun, 1=Mon .. 6=Sat
  const map = {
    1: 'MONDAY',
    2: 'TUESDAY',
    3: 'WEDNESDAY',
    4: 'THURSDAY',
    5: 'FRIDAY',
    6: 'SATURDAY',
  };
  return map[d.day()] || null;
}

/**
 * Approve or reject a pending leave request. On approval, updates balance and suggests free substitute teachers.
 * @param {string} id
 * @param {{ status: 'APPROVED'|'REJECTED', remarks?: string }} payload
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<{ request: object, substituteSuggestions: Array<object> }>}
 */
export async function reviewLeaveRequest(id, payload, actor, ip) {
  const existing = await prisma.leaveRequest.findUnique({
    where: { id },
    include: { leaveType: true, teacher: true },
  });
  if (!existing) throw new ApiError(404, 'Leave request not found');
  if (existing.status !== 'PENDING') {
    throw new ApiError(400, `Leave request is already ${existing.status}`);
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (payload.status === 'APPROVED' && !existing.leaveType.isUnlimited) {
      const year = dayjs(existing.fromDate).year();
      const bal = await tx.leaveBalance.findUnique({
        where: {
          teacherId_leaveTypeId_year: {
            teacherId: existing.teacherId,
            leaveTypeId: existing.leaveTypeId,
            year,
          },
        },
      });
      const used = bal?.used || 0;
      if (used + existing.days > existing.leaveType.yearlyQuota) {
        throw new ApiError(
          400,
          'Insufficient leave balance remaining to approve this request'
        );
      }
      await tx.leaveBalance.upsert({
        where: {
          teacherId_leaveTypeId_year: {
            teacherId: existing.teacherId,
            leaveTypeId: existing.leaveTypeId,
            year,
          },
        },
        update: { used: { increment: existing.days } },
        create: {
          teacherId: existing.teacherId,
          leaveTypeId: existing.leaveTypeId,
          year,
          used: existing.days,
        },
      });
    }

    const reqUpdated = await tx.leaveRequest.update({
      where: { id },
      data: {
        status: payload.status,
        reviewedById: actor.id,
        remarks: payload.remarks || null,
      },
      include: {
        teacher: { select: { id: true, name: true, employeeId: true } },
        leaveType: true,
        reviewedBy: { select: { id: true, name: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: `${payload.status}_LEAVE`,
      entity: 'LeaveRequest',
      entityId: id,
      before: { status: 'PENDING' },
      after: { status: payload.status, remarks: payload.remarks || null },
      ip,
    });

    return reqUpdated;
  });

  let substituteSuggestions = [];
  if (payload.status === 'APPROVED') {
    // Collect school days covered by the leave
    const coveredDays = new Set();
    let cursor = dayjs(existing.fromDate).startOf('day');
    const end = dayjs(existing.toDate).startOf('day');
    while (!cursor.isAfter(end)) {
      const dayEnum = getDayOfWeekEnum(cursor);
      if (dayEnum && DAYS_OF_WEEK.includes(dayEnum)) {
        coveredDays.add(dayEnum);
      }
      cursor = cursor.add(1, 'day');
    }

    if (coveredDays.size > 0) {
      const [affectedEntries, activeTeachers, allDayEntries] = await Promise.all([
        prisma.timetableEntry.findMany({
          where: {
            teacherId: existing.teacherId,
            dayOfWeek: { in: [...coveredDays] },
          },
          include: { class: true, section: true, subject: true, period: true },
        }),
        prisma.teacher.findMany({
          where: {
            deletedAt: null,
            status: 'ACTIVE',
            id: { not: existing.teacherId },
          },
          select: { id: true, name: true, employeeId: true, designation: true },
        }),
        prisma.timetableEntry.findMany({
          where: { dayOfWeek: { in: [...coveredDays] } },
          select: { dayOfWeek: true, periodId: true, teacherId: true },
        }),
      ]);

      const busyMap = new Set(
        allDayEntries.map((e) => `${e.dayOfWeek}:${e.periodId}:${e.teacherId}`)
      );

      substituteSuggestions = affectedEntries.map((entry) => ({
        timetableEntryId: entry.id,
        dayOfWeek: entry.dayOfWeek,
        period: entry.period,
        class: entry.class,
        section: entry.section,
        subject: entry.subject,
        freeTeachers: activeTeachers.filter(
          (t) => !busyMap.has(`${entry.dayOfWeek}:${entry.periodId}:${t.id}`)
        ),
      }));
    }
  }

  return { request: updated, substituteSuggestions };
}

/**
 * Cancel a pending leave request (teacher can cancel own; admin/manager can cancel any pending).
 * @param {string} id
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function cancelLeaveRequest(id, actor) {
  const existing = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Leave request not found');
  if (actor.role === ROLES.TEACHER && existing.teacherId !== actor.teacher?.id) {
    throw new ApiError(403, 'You can only cancel your own leave requests');
  }
  if (existing.status !== 'PENDING') {
    throw new ApiError(400, 'Only pending leave requests can be cancelled');
  }

  return prisma.leaveRequest.update({
    where: { id },
    data: { status: 'CANCELLED' },
  });
}

/**
 * Get approved leaves calendar for a given month and year.
 * @param {object} query
 * @returns {Promise<Array<object>>}
 */
export async function getLeaveCalendar(query = {}) {
  const month = Number.parseInt(query.month, 10) || dayjs().month() + 1;
  const year = Number.parseInt(query.year, 10) || dayjs().year();
  const start = dayjs().year(year).month(month - 1).startOf('month').toDate();
  const end = dayjs().year(year).month(month - 1).endOf('month').toDate();

  return prisma.leaveRequest.findMany({
    where: {
      status: 'APPROVED',
      fromDate: { lte: end },
      toDate: { gte: start },
    },
    orderBy: { fromDate: 'asc' },
    include: {
      teacher: { select: { id: true, name: true, employeeId: true } },
      leaveType: { select: { id: true, name: true } },
    },
  });
}
