import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordAudit } from './audit.service.js';

function computeSummary(allTasks) {
  const todayStart = dayjs().startOf('day');
  const todayEnd = dayjs().endOf('day');
  const weekEnd = dayjs().add(7, 'day').endOf('day');

  let open = 0;
  let completed = 0;
  let overdue = 0;
  let thisWeek = 0;
  let todayTotal = 0;
  let todayCompleted = 0;

  const byCategoryMap = {
    GENERAL: { open: 0, done: 0 },
    CALL: { open: 0, done: 0 },
    EMAIL: { open: 0, done: 0 },
    MEETING: { open: 0, done: 0 },
    FOLLOW_UP: { open: 0, done: 0 },
    ADMIN: { open: 0, done: 0 },
  };

  for (const t of allTasks) {
    const due = dayjs(t.dueDate);
    const cat = byCategoryMap[t.category] || byCategoryMap.GENERAL;

    if (t.isCompleted) {
      completed++;
      cat.done++;
    } else {
      open++;
      cat.open++;
      if (due.isBefore(todayStart)) overdue++;
      if (!due.isAfter(weekEnd)) thisWeek++;
    }

    if (!due.isBefore(todayStart) && !due.isAfter(todayEnd)) {
      todayTotal++;
      if (t.isCompleted) todayCompleted++;
    }
  }

  return {
    open,
    completed,
    overdue,
    thisWeek,
    todayTotal,
    todayCompleted,
    byCategory: Object.entries(byCategoryMap).map(([category, counts]) => ({
      category,
      open: counts.open,
      done: counts.done,
    })),
  };
}

/**
 * List tasks belonging to the signed-in non-Super-Admin user, retaining completed/old history.
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<{ items: Array<object>, summary: object }>}
 */
export async function listMyTasks(query, actor) {
  const allUserTasks = await prisma.task.findMany({
    where: { userId: actor.id, deletedAt: null },
    orderBy: [{ isCompleted: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
  });

  const summary = computeSummary(allUserTasks);
  const todayStart = dayjs().startOf('day');
  const todayEnd = dayjs().endOf('day');

  let items = allUserTasks;
  if (query.status === 'pending' || query.status === 'open') {
    items = items.filter((t) => !t.isCompleted);
  } else if (query.status === 'completed' || query.status === 'done') {
    items = items.filter((t) => t.isCompleted);
  } else if (query.status === 'overdue') {
    items = items.filter(
      (t) => !t.isCompleted && dayjs(t.dueDate).isBefore(todayStart)
    );
  } else if (query.status === 'today') {
    items = items.filter(
      (t) =>
        !dayjs(t.dueDate).isBefore(todayStart) &&
        !dayjs(t.dueDate).isAfter(todayEnd)
    );
  }

  if (query.category) {
    items = items.filter((t) => t.category === query.category);
  }
  if (query.search) {
    const s = String(query.search).trim().toLowerCase();
    items = items.filter(
      (t) =>
        t.title.toLowerCase().includes(s) ||
        (t.description && t.description.toLowerCase().includes(s))
    );
  }

  return { items, summary };
}

/**
 * Create a personal task for Manager, Accountant, or Teacher.
 * @param {object} data
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function createTask(data, actor, ip) {
  if (actor.role === ROLES.SUPER_ADMIN) {
    throw new ApiError(
      403,
      'Super Admin monitors staff tasks rather than creating personal tasks'
    );
  }

  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        userId: actor.id,
        title: data.title,
        description: data.description || null,
        category: data.category || 'GENERAL',
        priority: data.priority || 'MEDIUM',
        dueDate: data.dueDate || dayjs().endOf('day').toDate(),
        dueTime: data.dueTime || null,
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: 'CREATE',
      entity: 'Task',
      entityId: task.id,
      after: { title: task.title, category: task.category },
      ip,
    });

    return task;
  });
}

/**
 * Update a task owned by the current user.
 * @param {string} id
 * @param {object} data
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function updateTask(id, data, actor) {
  const existing = await prisma.task.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Task not found');
  if (existing.userId !== actor.id) {
    throw new ApiError(403, 'You can only modify your own tasks');
  }

  return prisma.task.update({
    where: { id },
    data,
  });
}

/**
 * Toggle task completion status, preserving old completed tasks in DB with completedAt timestamp.
 * @param {string} id
 * @param {boolean} isCompleted
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function toggleTask(id, isCompleted, actor, ip) {
  const existing = await prisma.task.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Task not found');
  if (existing.userId !== actor.id) {
    throw new ApiError(403, 'You can only update your own tasks');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({
      where: { id },
      data: {
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    await recordAudit(tx, {
      userId: actor.id,
      action: isCompleted ? 'COMPLETE_TASK' : 'REOPEN_TASK',
      entity: 'Task',
      entityId: id,
      before: { isCompleted: existing.isCompleted },
      after: { isCompleted },
      ip,
    });

    return updated;
  });
}

/**
 * Soft-delete a task owned by the current user.
 * @param {string} id
 * @param {object} actor
 * @returns {Promise<void>}
 */
export async function deleteTask(id, actor) {
  const existing = await prisma.task.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'Task not found');
  if (existing.userId !== actor.id) {
    throw new ApiError(403, 'You can only delete your own tasks');
  }

  await prisma.task.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

/**
 * Super Admin overview of all staff users' completed, pending, and historical tasks.
 * @param {object} query
 * @returns {Promise<{ userSummaries: Array<object>, tasks: Array<object>, meta: object, totals: object }>}
 */
export async function getStaffTasksOverview(query) {
  const { page, limit, skip } = parsePagination(query);
  const todayStart = dayjs().startOf('day').toDate();

  const staffUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      role: { in: [ROLES.MANAGER, ROLES.ACCOUNTANT, ROLES.TEACHER] },
    },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tasks: {
        where: { deletedAt: null },
        select: { id: true, isCompleted: true, dueDate: true },
      },
    },
  });

  let totalPending = 0;
  let totalCompleted = 0;
  let totalOverdue = 0;

  const userSummaries = staffUsers.map((u) => {
    let pendingCount = 0;
    let completedCount = 0;
    let overdueCount = 0;
    for (const t of u.tasks) {
      if (t.isCompleted) {
        completedCount++;
      } else {
        pendingCount++;
        if (t.dueDate < todayStart) overdueCount++;
      }
    }
    totalPending += pendingCount;
    totalCompleted += completedCount;
    totalOverdue += overdueCount;

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      pendingCount,
      completedCount,
      overdueCount,
      totalCount: u.tasks.length,
    };
  });

  const where = {
    deletedAt: null,
    user: {
      deletedAt: null,
      role: { in: [ROLES.MANAGER, ROLES.ACCOUNTANT, ROLES.TEACHER] },
      ...(query.role ? { role: query.role } : {}),
    },
  };

  if (query.userId) where.userId = query.userId;
  if (query.status === 'pending') where.isCompleted = false;
  else if (query.status === 'completed') where.isCompleted = true;
  else if (query.status === 'overdue') {
    where.isCompleted = false;
    where.dueDate = { lt: todayStart };
  }
  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { title: { contains: s, mode: 'insensitive' } },
      { user: { name: { contains: s, mode: 'insensitive' } } },
    ];
  }

  const [total, tasks] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isCompleted: 'asc' }, { dueDate: 'desc' }, { createdAt: 'desc' }],
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
  ]);

  return {
    userSummaries,
    tasks,
    meta: buildPaginationMeta(total, page, limit),
    totals: {
      pending: totalPending,
      completed: totalCompleted,
      overdue: totalOverdue,
      total: totalPending + totalCompleted,
    },
  };
}
