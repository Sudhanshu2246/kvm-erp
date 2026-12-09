import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { generateReceiptNo } from '../utils/numberGenerator.js';
import { generateFeeReceiptPdf } from '../utils/pdfHelper.js';
import { paiseToDecimalString, toPaise, toRupeesNumber } from '../utils/money.js';
import { recordAudit } from './audit.service.js';
import { getSettingsMap } from './setting.service.js';
import { getCurrentAcademicYear } from './class.service.js';

/**
 * Mark past-due unpaid/partial invoices as OVERDUE.
 * @returns {Promise<number>}
 */
export async function syncOverdueInvoices() {
  const todayStart = dayjs().startOf('day').toDate();
  const res = await prisma.feeInvoice.updateMany({
    where: {
      deletedAt: null,
      status: { in: ['PENDING', 'PARTIAL'] },
      dueDate: { lt: todayStart },
    },
    data: { status: 'OVERDUE' },
  });
  return res.count;
}

function computeInvoiceStatus(netPaise, paidPaise, dueDate) {
  if (paidPaise >= netPaise && netPaise > 0) return 'PAID';
  if (paidPaise > 0) return 'PARTIAL';
  if (dayjs(dueDate).isBefore(dayjs().startOf('day'))) return 'OVERDUE';
  return 'PENDING';
}

function calculateSuggestedFinePaise(invoice, settings) {
  if (settings.lateFineEnabled !== 'true') return 0;
  const due = dayjs(invoice.dueDate).startOf('day');
  const today = dayjs().startOf('day');
  if (!today.isAfter(due)) return 0;
  const existingFine = toPaise(invoice.fine);
  if (existingFine > 0) return existingFine;

  const baseFine = toPaise(settings.lateFineAmount || 0);
  if (settings.lateFineType === 'FLAT') return baseFine;
  const daysLate = today.diff(due, 'day');
  return daysLate * baseFine;
}

/**
 * List all active fee heads.
 * @returns {Promise<Array<object>>}
 */
export async function listFeeHeads() {
  return prisma.feeHead.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });
}

/**
 * Create a fee head.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function createFeeHead(data) {
  return prisma.feeHead.create({
    data: { name: data.name.trim(), description: data.description || null },
  });
}

/**
 * Update a fee head.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateFeeHead(id, data) {
  const existing = await prisma.feeHead.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Fee head not found');
  return prisma.feeHead.update({ where: { id }, data });
}

/**
 * Delete a fee head if not referenced by fee structures or invoice items.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteFeeHead(id) {
  const existing = await prisma.feeHead.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Fee head not found');

  const [structures, items] = await Promise.all([
    prisma.feeStructure.count({ where: { feeHeadId: id } }),
    prisma.feeInvoiceItem.count({ where: { feeHeadId: id } }),
  ]);

  if (structures + items > 0) {
    throw new ApiError(
      400,
      `Cannot delete fee head "${existing.name}" because it is currently in use`
    );
  }

  await prisma.feeHead.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

/**
 * List fee structures filtered by academicYearId or classId.
 * @param {object} query
 * @returns {Promise<Array<object>>}
 */
export async function listFeeStructures(query = {}) {
  const where = {};
  if (query.academicYearId) where.academicYearId = query.academicYearId;
  if (query.classId) where.classId = query.classId;

  return prisma.feeStructure.findMany({
    where,
    orderBy: [{ class: { displayOrder: 'asc' } }, { feeHead: { name: 'asc' } }],
    include: {
      academicYear: { select: { id: true, name: true } },
      class: { select: { id: true, name: true, displayOrder: true } },
      feeHead: { select: { id: true, name: true } },
    },
  });
}

/**
 * Upsert a fee structure entry.
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function upsertFeeStructure(data) {
  const amountStr = paiseToDecimalString(toPaise(data.amount));
  return prisma.feeStructure.upsert({
    where: {
      academicYearId_classId_feeHeadId: {
        academicYearId: data.academicYearId,
        classId: data.classId,
        feeHeadId: data.feeHeadId,
      },
    },
    update: {
      amount: amountStr,
      frequency: data.frequency || 'MONTHLY',
      dueDay: data.dueDay ?? 10,
    },
    create: {
      academicYearId: data.academicYearId,
      classId: data.classId,
      feeHeadId: data.feeHeadId,
      amount: amountStr,
      frequency: data.frequency || 'MONTHLY',
      dueDay: data.dueDay ?? 10,
    },
    include: {
      academicYear: { select: { id: true, name: true } },
      class: { select: { id: true, name: true } },
      feeHead: { select: { id: true, name: true } },
    },
  });
}

/**
 * Delete a fee structure row.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteFeeStructure(id) {
  await prisma.feeStructure.delete({ where: { id } });
}

/**
 * Generate fee invoices for a single student or an entire class.
 * @param {object} payload
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<{ createdCount: number, skippedCount: number }>}
 */
export async function generateInvoices(payload, actor, ip) {
  if (!payload.classId && !payload.studentId) {
    throw new ApiError(400, 'Either classId or studentId is required');
  }

  const studentWhere = { deletedAt: null, status: 'ACTIVE' };
  if (payload.studentId) studentWhere.id = payload.studentId;
  else if (payload.classId) studentWhere.classId = payload.classId;

  const students = await prisma.student.findMany({
    where: studentWhere,
    select: { id: true, classId: true, name: true },
  });
  if (students.length === 0) {
    throw new ApiError(404, 'No active students found for invoice generation');
  }

  const classIds = [...new Set(students.map((s) => s.classId))];
  const structures = await prisma.feeStructure.findMany({
    where: {
      academicYearId: payload.academicYearId,
      classId: { in: classIds },
      ...(payload.feeHeadIds?.length ? { feeHeadId: { in: payload.feeHeadIds } } : {}),
    },
  });

  const structuresByClass = new Map();
  for (const st of structures) {
    const arr = structuresByClass.get(st.classId) || [];
    arr.push(st);
    structuresByClass.set(st.classId, arr);
  }

  let createdCount = 0;
  let skippedCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const student of students) {
      const classStructures = structuresByClass.get(student.classId) || [];
      if (classStructures.length === 0) {
        skippedCount++;
        continue;
      }

      const existing = await tx.feeInvoice.findFirst({
        where: {
          studentId: student.id,
          academicYearId: payload.academicYearId,
          periodLabel: payload.periodLabel,
          deletedAt: null,
        },
      });
      if (existing) {
        skippedCount++;
        continue;
      }

      const totalPaise = classStructures.reduce(
        (acc, item) => acc + toPaise(item.amount),
        0
      );
      const dueDay = classStructures[0]?.dueDay || 10;
      const dueDate =
        payload.dueDate ||
        dayjs()
          .year(payload.year)
          .month(payload.month - 1)
          .date(dueDay)
          .endOf('day')
          .toDate();

      const status = dayjs(dueDate).isBefore(dayjs().startOf('day'))
        ? 'OVERDUE'
        : 'PENDING';

      await tx.feeInvoice.create({
        data: {
          studentId: student.id,
          academicYearId: payload.academicYearId,
          periodLabel: payload.periodLabel,
          month: payload.month,
          year: payload.year,
          totalAmount: paiseToDecimalString(totalPaise),
          dueDate,
          status,
          items: {
            create: classStructures.map((s) => ({
              feeHeadId: s.feeHeadId,
              amount: s.amount,
            })),
          },
        },
      });
      createdCount++;
    }

    await recordAudit(tx, {
      userId: actor.id,
      action: 'GENERATE_INVOICES',
      entity: 'FeeInvoice',
      entityId: payload.periodLabel,
      after: { createdCount, skippedCount, periodLabel: payload.periodLabel },
      ip,
    });
  });

  return { createdCount, skippedCount };
}

/**
 * List fee invoices with automatic overdue sync and filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listInvoices(query) {
  await syncOverdueInvoices();
  const settings = await getSettingsMap();
  const { page, limit, skip } = parsePagination(query);

  const where = { deletedAt: null };
  if (query.studentId) where.studentId = query.studentId;
  if (query.academicYearId) where.academicYearId = query.academicYearId;
  if (query.status) where.status = query.status;
  if (query.periodLabel) where.periodLabel = query.periodLabel;
  if (query.classId) {
    where.student = { classId: query.classId };
  }
  if (query.search) {
    const s = String(query.search).trim();
    where.student = {
      ...(where.student || {}),
      OR: [
        { name: { contains: s, mode: 'insensitive' } },
        { admissionNo: { contains: s, mode: 'insensitive' } },
      ],
    };
  }

  const [total, rawItems] = await Promise.all([
    prisma.feeInvoice.count({ where }),
    prisma.feeInvoice.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
      include: {
        student: {
          select: {
            id: true,
            admissionNo: true,
            name: true,
            guardianPhone: true,
            class: { select: { id: true, name: true } },
            section: { select: { id: true, name: true } },
          },
        },
        academicYear: { select: { id: true, name: true } },
        items: { include: { feeHead: { select: { id: true, name: true } } } },
      },
    }),
  ]);

  const items = rawItems.map((inv) => {
    const suggestedFinePaise =
      inv.status === 'PAID' ? toPaise(inv.fine) : calculateSuggestedFinePaise(inv, settings);
    return {
      ...inv,
      suggestedFine: toRupeesNumber(suggestedFinePaise / 100),
    };
  });

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Collect a fee payment inside a DB transaction.
 * Supports partial payments, discounts, late fines, and advance/ad-hoc payments.
 * @param {object} payload
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function collectPayment(payload, actor, ip) {
  const settings = await getSettingsMap();
  const receiptPrefix = settings.receiptPrefix || 'KVM-R';

  return prisma.$transaction(async (tx) => {
    const student = await tx.student.findFirst({
      where: { id: payload.studentId, deletedAt: null },
    });
    if (!student) throw new ApiError(404, 'Student not found');

    let invoice;
    if (payload.invoiceId) {
      invoice = await tx.feeInvoice.findFirst({
        where: { id: payload.invoiceId, studentId: student.id, deletedAt: null },
      });
      if (!invoice) throw new ApiError(404, 'Invoice not found for this student');
    } else {
      const currentYear = await getCurrentAcademicYear();
      const items =
        payload.items && payload.items.length > 0
          ? payload.items
          : [];
      const itemsTotalPaise =
        items.length > 0
          ? items.reduce((sum, i) => sum + toPaise(i.amount), 0)
          : toPaise(payload.amount);

      const periodLabel =
        payload.periodLabel || `Advance ${dayjs().format('MMM YYYY')}`;

      invoice = await tx.feeInvoice.create({
        data: {
          studentId: student.id,
          academicYearId: currentYear.id,
          periodLabel,
          month: dayjs().month() + 1,
          year: dayjs().year(),
          totalAmount: paiseToDecimalString(itemsTotalPaise),
          discount: paiseToDecimalString(toPaise(payload.discount || 0)),
          fine: paiseToDecimalString(toPaise(payload.fine || 0)),
          dueDate: new Date(),
          status: 'PENDING',
          items:
            items.length > 0
              ? {
                  create: items.map((i) => ({
                    feeHeadId: i.feeHeadId,
                    amount: paiseToDecimalString(toPaise(i.amount)),
                  })),
                }
              : undefined,
        },
      });
    }

    const totalPaise = toPaise(invoice.totalAmount);
    const discountPaise =
      payload.discount !== undefined ? toPaise(payload.discount) : toPaise(invoice.discount);
    const finePaise =
      payload.fine !== undefined ? toPaise(payload.fine) : toPaise(invoice.fine);
    const netPaise = Math.max(0, totalPaise - discountPaise + finePaise);
    const prevPaidPaise = toPaise(invoice.paidAmount);
    const payPaise = toPaise(payload.amount);

    const remainingPaise = Math.max(0, netPaise - prevPaidPaise);
    if (payload.invoiceId && remainingPaise === 0) {
      throw new ApiError(400, 'This invoice is already fully paid');
    }
    if (payload.invoiceId && payPaise > remainingPaise) {
      throw new ApiError(
        400,
        `Payment exceeds balance due (${paiseToDecimalString(remainingPaise)})`
      );
    }

    const newPaidPaise = prevPaidPaise + payPaise;
    const newStatus = computeInvoiceStatus(netPaise, newPaidPaise, invoice.dueDate);

    const updatedInvoice = await tx.feeInvoice.update({
      where: { id: invoice.id },
      data: {
        discount: paiseToDecimalString(discountPaise),
        fine: paiseToDecimalString(finePaise),
        paidAmount: paiseToDecimalString(newPaidPaise),
        status: newStatus,
      },
    });

    const receiptNo = await generateReceiptNo(tx, receiptPrefix);
    const payment = await tx.feePayment.create({
      data: {
        receiptNo,
        invoiceId: invoice.id,
        studentId: student.id,
        amount: paiseToDecimalString(payPaise),
        mode: payload.mode,
        reference: payload.reference || null,
        paidOn: payload.paidOn || new Date(),
        collectedById: actor.id,
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            admissionNo: true,
            fatherName: true,
            class: { select: { name: true } },
            section: { select: { name: true } },
          },
        },
        invoice: { select: { id: true, periodLabel: true, status: true } },
        collectedBy: { select: { id: true, name: true } },
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'COLLECT_FEE',
      entity: 'FeePayment',
      entityId: payment.id,
      after: {
        receiptNo,
        studentId: student.id,
        amount: paiseToDecimalString(payPaise),
        mode: payload.mode,
        invoiceStatus: updatedInvoice.status,
      },
      ip,
    });

    return payment;
  });
}

/**
 * Cancel a fee payment receipt with reason, preserving the cancelled receipt record.
 * @param {string} paymentId
 * @param {string} cancelReason
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function cancelPayment(paymentId, cancelReason, actor, ip) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.feePayment.findUnique({
      where: { id: paymentId },
      include: { invoice: true },
    });
    if (!payment) throw new ApiError(404, 'Payment receipt not found');
    if (payment.isCancelled) {
      throw new ApiError(400, 'This receipt is already cancelled');
    }

    const updatedPayment = await tx.feePayment.update({
      where: { id: paymentId },
      data: {
        isCancelled: true,
        cancelReason,
        cancelledById: actor.id,
        cancelledAt: new Date(),
      },
    });

    const inv = payment.invoice;
    const newPaidPaise = Math.max(0, toPaise(inv.paidAmount) - toPaise(payment.amount));
    const netPaise = Math.max(
      0,
      toPaise(inv.totalAmount) - toPaise(inv.discount) + toPaise(inv.fine)
    );
    const newStatus = computeInvoiceStatus(netPaise, newPaidPaise, inv.dueDate);

    await tx.feeInvoice.update({
      where: { id: inv.id },
      data: {
        paidAmount: paiseToDecimalString(newPaidPaise),
        status: newStatus,
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'CANCEL_RECEIPT',
      entity: 'FeePayment',
      entityId: payment.id,
      before: { isCancelled: false, amount: payment.amount },
      after: { isCancelled: true, cancelReason },
      ip,
    });

    return updatedPayment;
  });
}

/**
 * List fee payments with pagination and filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listPayments(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.studentId) where.studentId = query.studentId;
  if (query.mode) where.mode = query.mode;
  if (query.isCancelled !== undefined && query.isCancelled !== '') {
    where.isCancelled = query.isCancelled === 'true' || query.isCancelled === true;
  }
  if (query.fromDate || query.toDate) {
    where.paidOn = {};
    if (query.fromDate) where.paidOn.gte = dayjs(query.fromDate).startOf('day').toDate();
    if (query.toDate) where.paidOn.lte = dayjs(query.toDate).endOf('day').toDate();
  }
  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { receiptNo: { contains: s, mode: 'insensitive' } },
      { student: { name: { contains: s, mode: 'insensitive' } } },
      { student: { admissionNo: { contains: s, mode: 'insensitive' } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.feePayment.count({ where }),
    prisma.feePayment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { paidOn: 'desc' },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            admissionNo: true,
            class: { select: { name: true } },
            section: { select: { name: true } },
          },
        },
        invoice: { select: { id: true, periodLabel: true } },
        collectedBy: { select: { id: true, name: true } },
        cancelledBy: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Generate PDF buffer for a fee receipt.
 * @param {string} paymentId
 * @returns {Promise<{ buffer: Buffer, receiptNo: string }>}
 */
export async function getReceiptPdf(paymentId) {
  const payment = await prisma.feePayment.findUnique({
    where: { id: paymentId },
    include: {
      student: {
        include: {
          class: { select: { name: true } },
          section: { select: { name: true } },
        },
      },
      invoice: {
        include: {
          academicYear: { select: { name: true } },
          items: { include: { feeHead: { select: { name: true } } } },
        },
      },
      collectedBy: { select: { name: true } },
      cancelledBy: { select: { name: true } },
    },
  });
  if (!payment) throw new ApiError(404, 'Receipt not found');

  const schoolInfo = await getSettingsMap();
  const buffer = await generateFeeReceiptPdf({
    payment,
    invoice: payment.invoice,
    student: payment.student,
    schoolInfo,
  });
  return { buffer, receiptNo: payment.receiptNo };
}

/**
 * Get student fee ledger with month-wise and year-wise views.
 * @param {string} studentId
 * @returns {Promise<object>}
 */
export async function getStudentLedger(studentId) {
  await syncOverdueInvoices();
  const student = await prisma.student.findFirst({
    where: { id: studentId, deletedAt: null },
    include: {
      class: { select: { id: true, name: true } },
      section: { select: { id: true, name: true } },
    },
  });
  if (!student) throw new ApiError(404, 'Student not found');

  const invoices = await prisma.feeInvoice.findMany({
    where: { studentId, deletedAt: null },
    orderBy: [{ year: 'desc' }, { month: 'desc' }, { dueDate: 'desc' }],
    include: {
      academicYear: { select: { id: true, name: true } },
      items: { include: { feeHead: { select: { id: true, name: true } } } },
      payments: { orderBy: { paidOn: 'desc' } },
    },
  });

  const yearSummaryMap = new Map();
  let totalBilledPaise = 0;
  let totalPaidPaise = 0;

  for (const inv of invoices) {
    const net = Math.max(
      0,
      toPaise(inv.totalAmount) - toPaise(inv.discount) + toPaise(inv.fine)
    );
    const paid = toPaise(inv.paidAmount);
    totalBilledPaise += net;
    totalPaidPaise += paid;

    const yrName = inv.academicYear?.name || 'Other';
    const current = yearSummaryMap.get(yrName) || {
      academicYear: yrName,
      billed: 0,
      paid: 0,
      due: 0,
      invoiceCount: 0,
    };
    current.billed += net;
    current.paid += paid;
    current.due += Math.max(0, net - paid);
    current.invoiceCount += 1;
    yearSummaryMap.set(yrName, current);
  }

  return {
    student,
    invoices,
    yearlyBreakdown: [...yearSummaryMap.values()].map((y) => ({
      academicYear: y.academicYear,
      billed: y.billed / 100,
      paid: y.paid / 100,
      due: y.due / 100,
      invoiceCount: y.invoiceCount,
    })),
    totals: {
      billed: totalBilledPaise / 100,
      paid: totalPaidPaise / 100,
      due: Math.max(0, totalBilledPaise - totalPaidPaise) / 100,
    },
  };
}

/**
 * List students with pending or overdue fee dues.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listDefaulters(query) {
  await syncOverdueInvoices();
  const { page, limit, skip } = parsePagination(query);

  const invoiceWhere = {
    deletedAt: null,
    status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
    ...(query.classId ? { student: { classId: query.classId } } : {}),
  };

  const invoices = await prisma.feeInvoice.findMany({
    where: invoiceWhere,
    include: {
      student: {
        select: {
          id: true,
          admissionNo: true,
          name: true,
          guardianPhone: true,
          class: { select: { id: true, name: true, displayOrder: true } },
          section: { select: { id: true, name: true } },
        },
      },
    },
  });

  const byStudent = new Map();
  for (const inv of invoices) {
    if (!inv.student) continue;
    const net = Math.max(
      0,
      toPaise(inv.totalAmount) - toPaise(inv.discount) + toPaise(inv.fine)
    );
    const due = Math.max(0, net - toPaise(inv.paidAmount));
    if (due === 0) continue;

    const existing = byStudent.get(inv.studentId) || {
      student: inv.student,
      duePaise: 0,
      overdueCount: 0,
      pendingInvoices: 0,
      oldestDueDate: inv.dueDate,
    };
    existing.duePaise += due;
    existing.pendingInvoices += 1;
    if (inv.status === 'OVERDUE') existing.overdueCount += 1;
    if (inv.dueDate < existing.oldestDueDate) existing.oldestDueDate = inv.dueDate;
    byStudent.set(inv.studentId, existing);
  }

  let list = [...byStudent.values()].map((item) => ({
    student: item.student,
    pendingDue: item.duePaise / 100,
    overdueCount: item.overdueCount,
    pendingInvoices: item.pendingInvoices,
    oldestDueDate: item.oldestDueDate,
  }));

  if (query.search) {
    const s = String(query.search).toLowerCase();
    list = list.filter(
      (i) =>
        i.student.name.toLowerCase().includes(s) ||
        i.student.admissionNo.toLowerCase().includes(s)
    );
  }

  list.sort((a, b) => b.pendingDue - a.pendingDue);
  const total = list.length;
  const paged = list.slice(skip, skip + limit);

  return { items: paged, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Fee collection reports (daily, monthly, yearly, class-wise, mode-wise).
 * @param {object} query
 * @returns {Promise<object>}
 */
export async function getCollectionReports(query = {}) {
  const year = Number.parseInt(query.year, 10) || dayjs().year();
  const todayStart = dayjs().startOf('day').toDate();
  const monthStart = dayjs().startOf('month').toDate();
  const yearStart = dayjs().year(year).startOf('year').toDate();
  const yearEnd = dayjs().year(year).endOf('year').toDate();

  const payments = await prisma.feePayment.findMany({
    where: {
      isCancelled: false,
      paidOn: { gte: yearStart, lte: yearEnd },
    },
    include: {
      student: {
        select: { class: { select: { id: true, name: true, displayOrder: true } } },
      },
    },
  });

  let todayPaise = 0;
  let thisMonthPaise = 0;
  let yearTotalPaise = 0;
  const byMode = new Map();
  const byMonth = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: dayjs().month(idx).format('MMM'),
    amount: 0,
  }));
  const byClass = new Map();

  for (const p of payments) {
    const amt = toPaise(p.amount);
    yearTotalPaise += amt;
    if (p.paidOn >= todayStart) todayPaise += amt;
    if (p.paidOn >= monthStart) thisMonthPaise += amt;

    const mIdx = dayjs(p.paidOn).month();
    byMonth[mIdx].amount += amt;

    byMode.set(p.mode, (byMode.get(p.mode) || 0) + amt);

    const cls = p.student?.class;
    if (cls) {
      const prev = byClass.get(cls.id) || {
        classId: cls.id,
        className: cls.name,
        displayOrder: cls.displayOrder,
        amount: 0,
      };
      prev.amount += amt;
      byClass.set(cls.id, prev);
    }
  }

  return {
    year,
    totals: {
      today: todayPaise / 100,
      thisMonth: thisMonthPaise / 100,
      thisYear: yearTotalPaise / 100,
    },
    byMonth: byMonth.map((m) => ({ ...m, amount: m.amount / 100 })),
    byMode: [...byMode.entries()].map(([mode, amt]) => ({
      mode,
      amount: amt / 100,
    })),
    byClass: [...byClass.values()]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((c) => ({ ...c, amount: c.amount / 100 })),
  };
}
