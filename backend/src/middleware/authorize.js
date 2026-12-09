import { ApiError } from '../utils/ApiError.js';

/**
 * Role-based access control middleware.
 * Accepts variadic role strings or nested arrays of roles.
 * @param {...(string|string[])} allowedRoles
 * @returns {import('express').RequestHandler}
 */
export const authorize = (...allowedRoles) => {
  const normalizedAllowed = new Set(
    allowedRoles
      .flat()
      .filter(Boolean)
      .map((role) => String(role).trim().toUpperCase())
  );

  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (req.user.isActive === false) {
      return next(new ApiError(403, 'Account is deactivated. Contact administrator'));
    }
    const userRole = String(req.user.role || '').trim().toUpperCase();
    if (!normalizedAllowed.has(userRole)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action')
      );
    }
    return next();
  };
};
