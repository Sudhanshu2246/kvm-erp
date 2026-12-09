import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { ROLES } from '../config/constants.js';
import { resolveTeacherForUser } from '../services/teacherProfile.helper.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verify JWT access token from Authorization header and attach user context to req.user.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtAccessSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await prisma.user.findFirst({
    where: { id: payload.sub, deletedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      teacher: {
        select: { id: true, employeeId: true },
      },
    },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is inactive or no longer exists');
  }

  if (user.role === ROLES.TEACHER && !user.teacher?.id) {
    user.teacher = await resolveTeacherForUser(prisma, user, { autoCreate: true });
  }

  req.user = user;
  next();
});
