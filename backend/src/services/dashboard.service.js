import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { toPaise } from '../utils/money.js';
import { syncOverdueInvoices } from './fee.service.js';
import { getLeaveBalances } from './leave.service.js';
import { resolveTeacherForUser } from './teacherProfile.helper.js';

function getTodayDayEnum() {
  const map = {
    1: 'MONDAY',
    2: 'TUESDAY',
    3: 'WEDNESDAY',
    4: 'THURSDAY',
    5: 'FRIDAY',
    6: 'SATURDAY',
  };
  return map[dayjs().day()] || 'MONDAY';
}

/**
 * Dashboard stats for Super Admin and Manager.
 * @returns {Promise<object>}
 */
export async function getAdminDashboard() {
  await syncOverdueInvoices();
  const now = dayjs();
  const todayStart = now.startOf('day').toDate();
  const todayEnd = now.endOf('day').toDate();
  const monthStart = now.startOf('month').toDate();
  const yearStart = now.startOf('year').toDate();

  const [
    totalStudents,
    totalTeachers,
    teachersOnLeaveToday,
    paymentsThisYear,
    pendingInvoices,
    salaryPaidThisMonth,
    classes,
    upcomingEvents,
    pendingLeaveRequests,
  ] = await Promise.all([
    prisma.student.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
    prisma.teacher.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
    prisma.leaveRequest.count({
      where: {
        status: 'APPROVED',
        fromDate: { lte: todayEnd },
        toDate: { gte: todayStart },
      },
    }),
    prisma.feePayment.findMany({
      where: { isCancelled: false, paidOn: { gte: yearStart } },
      select: { amount: true, paidOn: true },
    }),
    prisma.feeInvoice.findMany({
      where: { deletedAt: null, status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
      select: { totalAmount: true, discount: true, fine: true, paidAmount: true },
    }),
    prisma.salaryPayment.findMany({
      where: { status: 'PAID', month: now.month() + 1, year: now.year() },
      select: { net: true },
    }),
    prisma.class.findMany({
      where: { deletedAt: null },
      orderBy: { displayOrder: 'asc' },
      select: {
        id: true,
        name: true,
        _count: {
          select: { students: { where: { deletedAt: null, status: 'ACTIVE' } } },
        },
      },
    }),
    prisma.event.findMany({
      where: { deletedAt: null, date: { gte: todayStart } },
      orderBy: { date: 'asc' },
      take: 5,
    }),
    prisma.leaveRequest.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: 5,
      include: {
        teacher: { select: { id: true, name: true, employeeId: true } },
        leaveType: { select: { id: true, name: true } },
      },
    }),
  ]);

  let feesTodayPaise = 0;
  let feesMonthPaise = 0;
  let feesYearPaise = 0;
  const monthlyCollection = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: dayjs().month(idx).format('MMM'),
    amount: 0,
  }));

  for (const p of paymentsThisYear) {
    const amt = toPaise(p.amount);
    feesYearPaise += amt;
    if (p.paidOn >= monthStart) feesMonthPaise += amt;
    if (p.paidOn >= todayStart) feesTodayPaise += amt;
    monthlyCollection[dayjs(p.paidOn).month()].amount += amt;
  }

  let pendingDuesPaise = 0;
  for (const inv of pendingInvoices) {
    const net = Math.max(
      0,
      toPaise(inv.totalAmount) - toPaise(inv.discount) + toPaise(inv.fine)
    );
    pendingDuesPaise += Math.max(0, net - toPaise(inv.paidAmount));
  }

  const salaryMonthPaise = salaryPaidThisMonth.reduce(
    (sum, sp) => sum + toPaise(sp.net),
    0
  );

  return {
    stats: {
      totalStudents,
      totalTeachers,
      teachersOnLeaveToday,
      feesToday: feesTodayPaise / 100,
      feesThisMonth: feesMonthPaise / 100,
      feesThisYear: feesYearPaise / 100,
      pendingDues: pendingDuesPaise / 100,
      salaryPaidThisMonth: salaryMonthPaise / 100,
    },
    monthlyCollection: monthlyCollection.map((m) => ({
      ...m,
      amount: m.amount / 100,
    })),
    classWiseStudents: classes.map((c) => ({
      classId: c.id,
      name: c.name,
      students: c._count.students,
    })),
    upcomingEvents,
    pendingLeaveRequests,
  };
}

/**
 * Dashboard stats for Accountant.
 * @returns {Promise<object>}
 */
export async function getAccountantDashboard() {
  await syncOverdueInvoices();
  const now = dayjs();
  const todayStart = now.startOf('day').toDate();
  const monthStart = now.startOf('month').toDate();
  const yearStart = now.startOf('year').toDate();

  const [
    payments,
    pendingInvoices,
    expensesThisYear,
    pendingSalaries,
    recentPayments,
  ] = await Promise.all([
    prisma.feePayment.findMany({
      where: { isCancelled: false, paidOn: { gte: yearStart } },
      select: { amount: true, paidOn: true },
    }),
    prisma.feeInvoice.findMany({
      where: { deletedAt: null, status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
      select: { totalAmount: true, discount: true, fine: true, paidAmount: true },
    }),
    prisma.expense.findMany({
      where: { deletedAt: null, date: { gte: yearStart } },
      select: { amount: true, date: true },
    }),
    prisma.salaryPayment.findMany({
      where: { status: 'PENDING' },
      select: { net: true },
    }),
    prisma.feePayment.findMany({
      where: { isCancelled: false },
      orderBy: { paidOn: 'desc' },
      take: 8,
      include: {
        student: { select: { name: true, admissionNo: true } },
        invoice: { select: { periodLabel: true } },
      },
    }),
  ]);

  let feesToday = 0;
  let feesMonth = 0;
  let feesYear = 0;
  const monthlyChart = Array.from({ length: 12 }, (_, idx) => ({
    label: dayjs().month(idx).format('MMM'),
    collection: 0,
    expense: 0,
  }));

  for (const p of payments) {
    const amt = toPaise(p.amount);
    feesYear += amt;
    if (p.paidOn >= monthStart) feesMonth += amt;
    if (p.paidOn >= todayStart) feesToday += amt;
    monthlyChart[dayjs(p.paidOn).month()].collection += amt;
  }

  let expensesThisMonth = 0;
  for (const ex of expensesThisYear) {
    const amt = toPaise(ex.amount);
    if (ex.date >= monthStart) expensesThisMonth += amt;
    monthlyChart[dayjs(ex.date).month()].expense += amt;
  }

  const pendingDues = pendingInvoices.reduce((sum, inv) => {
    const net = Math.max(
      0,
      toPaise(inv.totalAmount) - toPaise(inv.discount) + toPaise(inv.fine)
    );
    return sum + Math.max(0, net - toPaise(inv.paidAmount));
  }, 0);

  const salaryPayable = pendingSalaries.reduce((sum, s) => sum + toPaise(s.net), 0);

  return {
    stats: {
      feesToday: feesToday / 100,
      feesThisMonth: feesMonth / 100,
      feesThisYear: feesYear / 100,
      pendingDues: pendingDues / 100,
      expensesThisMonth: expensesThisMonth / 100,
      salaryPayable: salaryPayable / 100,
    },
    monthlyChart: monthlyChart.map((m) => ({
      ...m,
      collection: m.collection / 100,
      expense: m.expense / 100,
    })),
    recentPayments,
  };
}

/**
 * Dashboard stats for Teacher portal.
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function getTeacherDashboard(actor) {
  let teacherId = actor.teacher?.id;
  if (!teacherId) {
    const resolved = await resolveTeacherForUser(prisma, actor, { autoCreate: true });
    teacherId = resolved?.id;
  }

  const todayDay = getTodayDayEnum();
  const todayStart = dayjs().startOf('day').toDate();

  const [events, notices] = await Promise.all([
    prisma.event.findMany({
      where: {
        deletedAt: null,
        date: { gte: todayStart },
        audience: { has: 'TEACHER' },
      },
      orderBy: { date: 'asc' },
      take: 5,
    }),
    prisma.notice.findMany({
      where: { deletedAt: null, audienceRoles: { has: 'TEACHER' } },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { postedBy: { select: { name: true } } },
    }),
  ]);

  if (!teacherId) {
    return {
      teacher: {
        id: null,
        name: actor.name || 'Teacher',
        employeeId: 'Pending Setup',
        designation: 'Faculty',
        email: actor.email,
        subjects: [],
      },
      todayDay,
      todaySchedule: [],
      leaveBalances: [],
      upcomingEvents: events,
      recentNotices: notices,
      recentPayslips: [],
    };
  }

  const [teacher, todayEntries, leaveBalances, recentPayslips] =
    await Promise.all([
      prisma.teacher.findUnique({
        where: { id: teacherId },
        include: { subjects: { include: { subject: true } } },
      }),
      prisma.timetableEntry.findMany({
        where: { teacherId, dayOfWeek: todayDay },
        orderBy: { period: { order: 'asc' } },
        include: {
          period: true,
          class: { select: { id: true, name: true } },
          section: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true, code: true } },
        },
      }),
      getLeaveBalances(teacherId),
      prisma.salaryPayment.findMany({
        where: { teacherId },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        take: 3,
      }),
    ]);

  return {
    teacher: teacher || {
      id: teacherId,
      name: actor.name || 'Teacher',
      employeeId: actor.teacher?.employeeId || 'Pending Setup',
      designation: 'Faculty',
      email: actor.email,
      subjects: [],
    },
    todayDay,
    todaySchedule: todayEntries,
    leaveBalances,
    upcomingEvents: events,
    recentNotices: notices,
    recentPayslips,
  };
}
