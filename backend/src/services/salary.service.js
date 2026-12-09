import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { generatePayslipNo } from '../utils/numberGenerator.js';
import { generatePayslipPdf } from '../utils/pdfHelper.js';
import { paiseToDecimalString, toPaise } from '../utils/money.js';
import { recordAudit } from './audit.service.js';
import { getSettingsMap } from './setting.service.js';

/**
 * List salary structures (latest or all per teacher).
 * @param {object} query
 * @returns {Promise<Array<object>>}
 */
export async function listSalaryStructures(query = {}) {
  const where = {};
  if (query.teacherId) where.teacherId = query.teacherId;

  return prisma.salaryStructure.findMany({
    where,
    orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
    include: {
      teacher: {
        select: { id: true, employeeId: true, name: true, designation: true, status: true },
      },
    },
  });
}

/**
 * Set a new salary structure entry for a teacher.
 * @param {object} data
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function createSalaryStructure(data, actor, ip) {
  const teacher = await prisma.teacher.findFirst({
    where: { id: data.teacherId, deletedAt: null },
  });
  if (!teacher) throw new ApiError(404, 'Teacher not found');

  return prisma.$transaction(async (tx) => {
    const structure = await tx.salaryStructure.create({
      data: {
        teacherId: data.teacherId,
        basic: paiseToDecimalString(toPaise(data.basic)),
        allowances: paiseToDecimalString(toPaise(data.allowances || 0)),
        deductions: paiseToDecimalString(toPaise(data.deductions || 0)),
        effectiveFrom: data.effectiveFrom || new Date(),
      },
      include: {
        teacher: { select: { id: true, employeeId: true, name: true, designation: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'SET_SALARY_STRUCTURE',
      entity: 'SalaryStructure',
      entityId: structure.id,
      after: {
        teacherId: data.teacherId,
        basic: structure.basic,
        allowances: structure.allowances,
        deductions: structure.deductions,
      },
      ip,
    });

    return structure;
  });
}

/**
 * Generate monthly payroll for active teachers with optional unpaid-leave deduction.
 * @param {object} payload
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<{ createdCount: number, skippedCount: number }>}
 */
export async function generatePayroll(payload, actor, ip) {
  const { month, year, teacherIds, deductUnpaidLeave = true } = payload;
  const settings = await getSettingsMap();
  const prefix = settings.payslipPrefix || 'KVM-P';

  const monthStart = dayjs().year(year).month(month - 1).startOf('month').toDate();
  const monthEnd = dayjs().year(year).month(month - 1).endOf('month').toDate();

  const teachers = await prisma.teacher.findMany({
    where: {
      deletedAt: null,
      status: 'ACTIVE',
      ...(teacherIds?.length ? { id: { in: teacherIds } } : {}),
    },
    include: {
      salaryStructures: {
        where: { effectiveFrom: { lte: monthEnd } },
        orderBy: { effectiveFrom: 'desc' },
        take: 1,
      },
    },
  });

  if (teachers.length === 0) {
    throw new ApiError(404, 'No active teachers found for payroll');
  }

  let createdCount = 0;
  let skippedCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const teacher of teachers) {
      const structure = teacher.salaryStructures[0];
      if (!structure) {
        skippedCount++;
        continue;
      }

      const existing = await tx.salaryPayment.findUnique({
        where: { teacherId_month_year: { teacherId: teacher.id, month, year } },
      });
      if (existing) {
        skippedCount++;
        continue;
      }

      const grossPaise = toPaise(structure.basic) + toPaise(structure.allowances);
      const stdDedPaise = toPaise(structure.deductions);

      let leaveDedPaise = 0;
      if (deductUnpaidLeave) {
        const unpaidLeaves = await tx.leaveRequest.findMany({
          where: {
            teacherId: teacher.id,
            status: 'APPROVED',
            leaveType: { isPaid: false },
            fromDate: { lte: monthEnd },
            toDate: { gte: monthStart },
          },
        });
        let unpaidDays = 0;
        for (const lr of unpaidLeaves) {
          const start = dayjs(lr.fromDate).isBefore(monthStart)
            ? dayjs(monthStart)
            : dayjs(lr.fromDate).startOf('day');
          const end = dayjs(lr.toDate).isAfter(monthEnd)
            ? dayjs(monthEnd)
            : dayjs(lr.toDate).startOf('day');
          unpaidDays += Math.max(0, end.diff(start, 'day') + 1);
        }
        if (unpaidDays > 0) {
          leaveDedPaise = Math.round((grossPaise / 30) * unpaidDays);
        }
      }

      const netPaise = Math.max(0, grossPaise - stdDedPaise - leaveDedPaise);
      const payslipNo = await generatePayslipNo(tx, month, year, prefix);

      await tx.salaryPayment.create({
        data: {
          teacherId: teacher.id,
          month,
          year,
          gross: paiseToDecimalString(grossPaise),
          deductions: paiseToDecimalString(stdDedPaise),
          leaveDeduction: paiseToDecimalString(leaveDedPaise),
          net: paiseToDecimalString(netPaise),
          status: 'PENDING',
          payslipNo,
        },
      });
      createdCount++;
    }

    await recordAudit(tx, {
      userId: actor.id,
      action: 'GENERATE_PAYROLL',
      entity: 'SalaryPayment',
      entityId: `${year}-${String(month).padStart(2, '0')}`,
      after: { month, year, createdCount, skippedCount },
      ip,
    });
  });

  return { createdCount, skippedCount };
}

/**
 * List salary payments with filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listSalaryPayments(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.teacherId) where.teacherId = query.teacherId;
  if (query.month) where.month = Number.parseInt(query.month, 10);
  if (query.year) where.year = Number.parseInt(query.year, 10);
  if (query.status) where.status = query.status;

  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { payslipNo: { contains: s, mode: 'insensitive' } },
      { teacher: { name: { contains: s, mode: 'insensitive' } } },
      { teacher: { employeeId: { contains: s, mode: 'insensitive' } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.salaryPayment.count({ where }),
    prisma.salaryPayment.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
      include: {
        teacher: {
          select: {
            id: true,
            employeeId: true,
            name: true,
            designation: true,
            bankName: true,
            accountNo: true,
          },
        },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Mark a salary payment as PAID.
 * @param {string} id
 * @param {object} payload
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function markSalaryPaid(id, payload, actor, ip) {
  const existing = await prisma.salaryPayment.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Salary payment record not found');
  if (existing.status === 'PAID') {
    throw new ApiError(400, 'Salary payment is already marked as PAID');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.salaryPayment.update({
      where: { id },
      data: {
        status: 'PAID',
        mode: payload.mode,
        reference: payload.reference || null,
        paidOn: payload.paidOn || new Date(),
      },
      include: {
        teacher: { select: { id: true, employeeId: true, name: true, designation: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'PAY_SALARY',
      entity: 'SalaryPayment',
      entityId: id,
      before: { status: 'PENDING' },
      after: {
        status: 'PAID',
        payslipNo: updated.payslipNo,
        net: updated.net,
        mode: updated.mode,
      },
      ip,
    });

    return updated;
  });
}

/**
 * Generate PDF payslip for a salary payment. Teachers can only download their own payslip.
 * @param {string} paymentId
 * @param {object} actor
 * @returns {Promise<{ buffer: Buffer, payslipNo: string }>}
 */
export async function getPayslipPdf(paymentId, actor) {
  const payment = await prisma.salaryPayment.findUnique({
    where: { id: paymentId },
    include: { teacher: true },
  });
  if (!payment) throw new ApiError(404, 'Payslip not found');

  if (actor.role === ROLES.TEACHER && actor.teacher?.id !== payment.teacherId) {
    throw new ApiError(403, 'Teachers can only access their own payslips');
  }

  const schoolInfo = await getSettingsMap();
  const buffer = await generatePayslipPdf({
    salaryPayment: payment,
    teacher: payment.teacher,
    schoolInfo,
  });
  return { buffer, payslipNo: payment.payslipNo };
}

/**
 * Monthly and yearly salary payout summary.
 * @param {object} query
 * @returns {Promise<object>}
 */
export async function getSalarySummary(query = {}) {
  const year = Number.parseInt(query.year, 10) || dayjs().year();
  const payments = await prisma.salaryPayment.findMany({
    where: { year },
  });

  const byMonth = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: dayjs().month(idx).format('MMM'),
    paid: 0,
    pending: 0,
  }));

  let totalPaidPaise = 0;
  let totalPendingPaise = 0;

  for (const p of payments) {
    const net = toPaise(p.net);
    const mIdx = Math.max(0, Math.min(11, p.month - 1));
    if (p.status === 'PAID') {
      totalPaidPaise += net;
      byMonth[mIdx].paid += net;
    } else {
      totalPendingPaise += net;
      byMonth[mIdx].pending += net;
    }
  }

  return {
    year,
    totalPaid: totalPaidPaise / 100,
    totalPending: totalPendingPaise / 100,
    byMonth: byMonth.map((m) => ({
      ...m,
      paid: m.paid / 100,
      pending: m.pending / 100,
    })),
  };
}
