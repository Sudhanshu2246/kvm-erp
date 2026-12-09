import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dayjs from 'dayjs';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { BCRYPT_ROUNDS, ROLES } from '../config/constants.js';
import { resolveTeacherForUser } from './teacherProfile.helper.js';
import { ApiError } from '../utils/ApiError.js';

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt,
    teacherId: user.teacher?.id || null,
    employeeId: user.teacher?.employeeId || null,
  };
}

function issueAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

function issueRefreshToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

/**
 * Authenticate user credentials and issue access + refresh tokens.
 * @param {{ email: string, password: string }} input
 * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
 */
export async function login({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await prisma.user.findFirst({
    where: { email: normalizedEmail, deletedAt: null },
    include: {
      teacher: { select: { id: true, employeeId: true } },
    },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact administrator');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.role === ROLES.TEACHER && !user.teacher?.id) {
    user.teacher = await resolveTeacherForUser(prisma, user, { autoCreate: true });
  }

  const accessToken = issueAccessToken(user);
  const refreshToken = issueRefreshToken(user);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: dayjs().add(7, 'day').toDate(),
      },
    }),
  ]);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

/**
 * Rotate refresh token and issue a fresh access token.
 * @param {string} rawRefreshToken
 * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
 */
export async function refreshSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let payload;
  try {
    payload = jwt.verify(rawRefreshToken, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: { teacher: { select: { id: true, employeeId: true } } },
      },
    },
  });

  if (
    !stored ||
    stored.revokedAt ||
    stored.expiresAt < new Date() ||
    stored.user.deletedAt ||
    !stored.user.isActive ||
    stored.userId !== payload.sub
  ) {
    throw new ApiError(401, 'Session expired. Please sign in again');
  }

  if (stored.user.role === ROLES.TEACHER && !stored.user.teacher?.id) {
    stored.user.teacher = await resolveTeacherForUser(prisma, stored.user, {
      autoCreate: true,
    });
  }

  const newAccessToken = issueAccessToken(stored.user);
  const newRefreshToken = issueRefreshToken(stored.user);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: stored.user.id,
        tokenHash: hashToken(newRefreshToken),
        expiresAt: dayjs().add(7, 'day').toDate(),
      },
    }),
  ]);

  return {
    user: sanitizeUser(stored.user),
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
}

/**
 * Revoke refresh token on logout.
 * @param {string|undefined} rawRefreshToken
 * @returns {Promise<void>}
 */
export async function logout(rawRefreshToken) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * Fetch current authenticated user details.
 * @param {string} userId
 * @returns {Promise<object>}
 */
export async function getCurrentUser(userId) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    include: {
      teacher: { select: { id: true, employeeId: true, designation: true } },
    },
  });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (user.role === ROLES.TEACHER && !user.teacher?.id) {
    user.teacher = await resolveTeacherForUser(prisma, user, { autoCreate: true });
  }
  return sanitizeUser(user);
}

/**
 * Change password for authenticated user.
 * @param {string} userId
 * @param {{ currentPassword: string, newPassword: string }} input
 * @returns {Promise<void>}
 */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
  });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: false },
  });
}
