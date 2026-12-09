import { prisma } from '../config/database.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

/**
 * Record an audit log entry. Accepts Prisma client or transaction client.
 * @param {import('@prisma/client').PrismaClient|import('@prisma/client').Prisma.TransactionClient} db
 * @param {{ userId?: string|null, action: string, entity: string, entityId: string, before?: any, after?: any, ip?: string|null }} entry
 * @returns {Promise<object>}
 */
export async function recordAudit(db, entry) {
  const client = db || prisma;
  return client.auditLog.create({
    data: {
      userId: entry.userId || null,
      action: entry.action,
      entity: entry.entity,
      entityId: String(entry.entityId),
      before: entry.before ?? undefined,
      after: entry.after ?? undefined,
      ip: entry.ip || null,
    },
  });
}

/**
 * Query paginated audit logs with filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listAuditLogs(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = {};

  if (query.entity) where.entity = query.entity;
  if (query.action) where.action = query.action;
  if (query.userId) where.userId = query.userId;
  if (query.fromDate || query.toDate) {
    where.createdAt = {};
    if (query.fromDate) where.createdAt.gte = new Date(query.fromDate);
    if (query.toDate) where.createdAt.lte = new Date(query.toDate);
  }

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(total, page, limit),
  };
}
