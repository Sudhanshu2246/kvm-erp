import { ROLES } from '../config/constants.js';
import { generateEmployeeId } from '../utils/numberGenerator.js';

/**
 * Resolve or provision a Teacher profile for a TEACHER-role user so teacher
 * portal routes never fail due to a missing Teacher link.
 * @param {object} db - Prisma client or transaction client
 * @param {object} user
 * @param {{ autoCreate?: boolean }} [options]
 * @returns {Promise<{ id: string, employeeId: string } | null>}
 */
export async function resolveTeacherForUser(db, user, { autoCreate = false } = {}) {
  if (!user || user.role !== ROLES.TEACHER) {
    return user?.teacher || null;
  }
  if (user.teacher?.id) {
    return user.teacher;
  }
  if (typeof db?.teacher?.findFirst !== 'function') {
    return null;
  }

  const linked = await db.teacher.findFirst({
    where: { userId: user.id, deletedAt: null },
    select: { id: true, employeeId: true },
  });
  if (linked) return linked;

  if (user.email) {
    const byEmail = await db.teacher.findFirst({
      where: {
        email: { equals: user.email, mode: 'insensitive' },
        userId: null,
        deletedAt: null,
      },
      select: { id: true, employeeId: true },
    });
    if (byEmail && typeof db.teacher.update === 'function') {
      return db.teacher.update({
        where: { id: byEmail.id },
        data: { userId: user.id },
        select: { id: true, employeeId: true },
      });
    }
  }

  if (!autoCreate || typeof db.teacher.create !== 'function') {
    return null;
  }

  const employeeId = await generateEmployeeId(db);
  return db.teacher.create({
    data: {
      employeeId,
      userId: user.id,
      name: user.name || 'Faculty Member',
      phone: '0000000000',
      email: user.email || null,
      address: 'Kamla Vidya Mandir Campus',
      qualification: 'B.Ed.',
      designation: 'Teacher',
      joiningDate: new Date(),
      status: 'ACTIVE',
    },
    select: { id: true, employeeId: true },
  });
}
