import bcrypt from 'bcrypt';
import { prisma } from '../config/database.js';
import { BCRYPT_ROUNDS, ROLES } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordAudit } from './audit.service.js';
import { resolveTeacherForUser } from './teacherProfile.helper.js';

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  teacher: {
    select: { id: true, employeeId: true, designation: true },
  },
};

function assertManagerCanManageRole(actorRole, targetRole) {
  if (actorRole === ROLES.MANAGER) {
    if (targetRole === ROLES.SUPER_ADMIN || targetRole === ROLES.MANAGER) {
      throw new ApiError(
        403,
        'Managers cannot create, modify, or delete Super Admin or Manager accounts'
      );
    }
  }
}

function assertUserMutationAllowed(existing, actor, updateData = {}) {
  if (existing.role === ROLES.SUPER_ADMIN && existing.id !== actor.id) {
    throw new ApiError(
      403,
      'Other users cannot perform any action on a Super Admin account'
    );
  }

  if (existing.id === actor.id) {
    if (updateData.isActive === false) {
      throw new ApiError(403, 'You cannot deactivate your own account');
    }
    if (
      existing.role === ROLES.SUPER_ADMIN &&
      updateData.role &&
      updateData.role !== ROLES.SUPER_ADMIN
    ) {
      throw new ApiError(403, 'Super Admin cannot change their own role');
    }
  }
}

/**
 * List users with pagination and filters.
 * @param {object} query
 * @returns {Promise<{ items: Array<object>, meta: object }>}
 */
export async function listUsers(query) {
  const { page, limit, skip } = parsePagination(query);
  const where = { deletedAt: null };

  if (query.role) where.role = query.role;
  if (query.isActive !== undefined && query.isActive !== '') {
    where.isActive = query.isActive === 'true' || query.isActive === true;
  }
  if (query.search) {
    const s = String(query.search).trim();
    where.OR = [
      { name: { contains: s, mode: 'insensitive' } },
      { email: { contains: s, mode: 'insensitive' } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: USER_PUBLIC_SELECT,
    }),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

/**
 * Get single user by id.
 * @param {string} id
 * @returns {Promise<object>}
 */
export async function getUserById(id) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: USER_PUBLIC_SELECT,
  });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
}

/**
 * Create a new user enforcing Manager role restrictions.
 * @param {object} data
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function createUser(data, actor, ip) {
  assertManagerCanManageRole(actor.role, data.role);

  const email = data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && !existing.deletedAt) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: data.name,
        email,
        passwordHash,
        role: data.role,
        isActive: data.isActive ?? true,
        mustChangePassword: data.mustChangePassword ?? false,
      },
      select: USER_PUBLIC_SELECT,
    });

    if (user.role === ROLES.TEACHER && !user.teacher?.id) {
      const linked = await resolveTeacherForUser(tx, user, { autoCreate: true });
      if (linked) {
        user.teacher = { ...linked, designation: 'Teacher' };
      }
    }

    await recordAudit(tx, {
      userId: actor.id,
      action: 'CREATE',
      entity: 'User',
      entityId: user.id,
      after: { name: user.name, email: user.email, role: user.role },
      ip,
    });

    return user;
  });

  return created;
}

/**
 * Update an existing user enforcing Manager role restrictions.
 * @param {string} id
 * @param {object} data
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function updateUser(id, data, actor, ip) {
  const existing = await prisma.user.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'User not found');

  assertUserMutationAllowed(existing, actor, data);
  assertManagerCanManageRole(actor.role, existing.role);
  if (data.role) {
    assertManagerCanManageRole(actor.role, data.role);
  }

  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email.toLowerCase().trim();
  if (data.role !== undefined) updateData.role = data.role;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.mustChangePassword !== undefined) {
    updateData.mustChangePassword = data.mustChangePassword;
  }
  if (data.password) {
    updateData.passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id },
      data: updateData,
      select: USER_PUBLIC_SELECT,
    });

    if (updated.role === ROLES.TEACHER && !updated.teacher?.id) {
      const linked = await resolveTeacherForUser(tx, updated, { autoCreate: true });
      if (linked) {
        updated.teacher = { ...linked, designation: 'Teacher' };
      }
    }

    await recordAudit(tx, {
      userId: actor.id,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      before: {
        name: existing.name,
        email: existing.email,
        role: existing.role,
        isActive: existing.isActive,
      },
      after: {
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive,
      },
      ip,
    });

    return updated;
  });
}

/**
 * Activate or deactivate a user.
 * @param {string} id
 * @param {boolean} isActive
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<object>}
 */
export async function setUserStatus(id, isActive, actor, ip) {
  if (id === actor.id && !isActive) {
    throw new ApiError(403, 'You cannot deactivate your own account');
  }
  return updateUser(id, { isActive }, actor, ip);
}

/**
 * Soft-delete a user enforcing Super Admin and Manager restrictions.
 * @param {string} id
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<void>}
 */
export async function deleteUser(id, actor, ip) {
  if (id === actor.id) {
    throw new ApiError(403, 'You cannot delete your own account');
  }
  const existing = await prisma.user.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ApiError(404, 'User not found');

  assertUserMutationAllowed(existing, actor);
  assertManagerCanManageRole(actor.role, existing.role);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    await recordAudit(tx, {
      userId: actor.id,
      action: 'DELETE',
      entity: 'User',
      entityId: id,
      before: { name: existing.name, email: existing.email, role: existing.role },
      ip,
    });
  });
}
