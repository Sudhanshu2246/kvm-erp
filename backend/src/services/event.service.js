import { prisma } from '../config/database.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

/**
 * List events filtered by audience role for non-admin/manager roles.
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listEvents(query, actor) {
  const { page, limit, skip } = parsePagination(query);
  const where = { deletedAt: null };

  if (actor.role !== ROLES.SUPER_ADMIN && actor.role !== ROLES.MANAGER) {
    where.audience = { has: actor.role };
  }
  if (query.type) where.type = query.type;
  if (query.fromDate || query.toDate) {
    where.date = {};
    if (query.fromDate) where.date.gte = new Date(query.fromDate);
    if (query.toDate) where.date.lte = new Date(query.toDate);
  }

  const [total, items] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: 'asc' },
      include: { createdBy: { select: { id: true, name: true } } },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Create an event.
 * @param {object} data
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function createEvent(data, actor) {
  return prisma.event.create({
    data: {
      ...data,
      audience: data.audience?.length ? data.audience : ALL_ROLES,
      createdById: actor.id,
    },
  });
}

/**
 * Update an event.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateEvent(id, data) {
  const existing = await prisma.event.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new ApiError(404, 'Event not found');
  return prisma.event.update({ where: { id }, data });
}

/**
 * Soft-delete an event.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteEvent(id) {
  const existing = await prisma.event.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new ApiError(404, 'Event not found');
  await prisma.event.update({ where: { id }, data: { deletedAt: new Date() } });
}

/**
 * List notices filtered by audience role.
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listNotices(query, actor) {
  const { page, limit, skip } = parsePagination(query);
  const where = { deletedAt: null };

  if (actor.role !== ROLES.SUPER_ADMIN && actor.role !== ROLES.MANAGER) {
    where.audienceRoles = { has: actor.role };
  }

  const [total, items] = await Promise.all([
    prisma.notice.count({ where }),
    prisma.notice.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { postedBy: { select: { id: true, name: true, role: true } } },
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Create a notice.
 * @param {object} data
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function createNotice(data, actor) {
  return prisma.notice.create({
    data: {
      title: data.title,
      body: data.body,
      audienceRoles: data.audienceRoles?.length ? data.audienceRoles : ALL_ROLES,
      postedById: actor.id,
    },
    include: { postedBy: { select: { id: true, name: true, role: true } } },
  });
}

/**
 * Update a notice.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 */
export async function updateNotice(id, data) {
  const existing = await prisma.notice.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new ApiError(404, 'Notice not found');
  return prisma.notice.update({ where: { id }, data });
}

/**
 * Soft-delete a notice.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteNotice(id) {
  const existing = await prisma.notice.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new ApiError(404, 'Notice not found');
  await prisma.notice.update({ where: { id }, data: { deletedAt: new Date() } });
}
