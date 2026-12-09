import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { paiseToDecimalString, toPaise } from '../utils/money.js';

/**
 * List expenses with pagination and filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listExpenses(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = { deletedAt: null };

  if (query.category) where.category = query.category;
  if (query.paidMode) where.paidMode = query.paidMode;
  if (query.fromDate || query.toDate) {
    where.date = {};
    if (query.fromDate) where.date.gte = dayjs(query.fromDate).startOf('day').toDate();
    if (query.toDate) where.date.lte = dayjs(query.toDate).endOf('day').toDate();
  }
  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { category: { contains: s, mode: 'insensitive' } },
      { description: { contains: s, mode: 'insensitive' } },
      { reference: { contains: s, mode: 'insensitive' } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.expense.count({ where }),
    prisma.expense.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Create an expense entry.
 * @param {object} data
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function createExpense(data, actor) {
  return prisma.expense.create({
    data: {
      category: data.category,
      amount: paiseToDecimalString(toPaise(data.amount)),
      date: data.date,
      description: data.description || null,
      paidMode: data.paidMode || 'CASH',
      reference: data.reference || null,
      createdById: actor.id,
    },
    include: { createdBy: { select: { id: true, name: true } } },
  });
}

/**
 * Update an expense entry.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateExpense(id, data) {
  const existing = await prisma.expense.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Expense not found');

  return prisma.expense.update({
    where: { id },
    data: {
      ...data,
      ...(data.amount !== undefined
        ? { amount: paiseToDecimalString(toPaise(data.amount)) }
        : {}),
    },
  });
}

/**
 * Soft-delete an expense entry.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteExpense(id) {
  const existing = await prisma.expense.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Expense not found');
  await prisma.expense.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

/**
 * Income vs Expense summary and daily cash book.
 * @param {object} query
 * @returns {Promise<object>}
 */
export async function getAccountsSummary(query = {}) {
  const year = Number.parseInt(query.year, 10) || dayjs().year();
  const yearStart = dayjs().year(year).startOf('year').toDate();
  const yearEnd = dayjs().year(year).endOf('year').toDate();

  const [feePayments, salaryPayments, expenses] = await Promise.all([
    prisma.feePayment.findMany({
      where: { isCancelled: false, paidOn: { gte: yearStart, lte: yearEnd } },
      include: { student: { select: { name: true, admissionNo: true } } },
      orderBy: { paidOn: 'desc' },
    }),
    prisma.salaryPayment.findMany({
      where: { status: 'PAID', paidOn: { gte: yearStart, lte: yearEnd } },
      include: { teacher: { select: { name: true, employeeId: true } } },
      orderBy: { paidOn: 'desc' },
    }),
    prisma.expense.findMany({
      where: { deletedAt: null, date: { gte: yearStart, lte: yearEnd } },
      orderBy: { date: 'desc' },
    }),
  ]);

  const monthly = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: dayjs().month(idx).format('MMM'),
    income: 0,
    expense: 0,
  }));

  let totalIncomePaise = 0;
  let totalExpensePaise = 0;
  const cashBook = [];

  for (const fp of feePayments) {
    const amt = toPaise(fp.amount);
    totalIncomePaise += amt;
    monthly[dayjs(fp.paidOn).month()].income += amt;
    cashBook.push({
      id: fp.id,
      date: fp.paidOn,
      type: 'INCOME',
      category: 'Fee Collection',
      description: `${fp.receiptNo} - ${fp.student?.name || ''}`,
      mode: fp.mode,
      amount: amt / 100,
    });
  }

  for (const sp of salaryPayments) {
    if (!sp.paidOn) continue;
    const amt = toPaise(sp.net);
    totalExpensePaise += amt;
    monthly[dayjs(sp.paidOn).month()].expense += amt;
    cashBook.push({
      id: sp.id,
      date: sp.paidOn,
      type: 'EXPENSE',
      category: 'Staff Salary',
      description: `${sp.payslipNo} - ${sp.teacher?.name || ''}`,
      mode: sp.mode || 'BANK',
      amount: amt / 100,
    });
  }

  for (const ex of expenses) {
    const amt = toPaise(ex.amount);
    totalExpensePaise += amt;
    monthly[dayjs(ex.date).month()].expense += amt;
    cashBook.push({
      id: ex.id,
      date: ex.date,
      type: 'EXPENSE',
      category: ex.category,
      description: ex.description || ex.category,
      mode: ex.paidMode,
      amount: amt / 100,
    });
  }

  cashBook.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    year,
    totalIncome: totalIncomePaise / 100,
    totalExpense: totalExpensePaise / 100,
    netBalance: (totalIncomePaise - totalExpensePaise) / 100,
    monthly: monthly.map((m) => ({
      ...m,
      income: m.income / 100,
      expense: m.expense / 100,
    })),
    cashBook: cashBook.slice(0, 100),
  };
}
