import { ApiError } from '../utils/ApiError.js';

/**
 * Validate request body, query, and/or params with Zod schemas.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 * @returns {import('express').RequestHandler}
 */
export const validate = (schemas) => (req, _res, next) => {
  const details = [];

  if (schemas.params) {
    const parsed = schemas.params.safeParse(req.params);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        details.push({
          location: 'params',
          path: issue.path.join('.'),
          message: issue.message,
        });
      }
    } else {
      req.params = parsed.data;
    }
  }

  if (schemas.query) {
    const parsed = schemas.query.safeParse(req.query);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        details.push({
          location: 'query',
          path: issue.path.join('.'),
          message: issue.message,
        });
      }
    } else {
      req.validatedQuery = parsed.data;
    }
  }

  if (schemas.body) {
    const parsed = schemas.body.safeParse(req.body);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        details.push({
          location: 'body',
          path: issue.path.join('.'),
          message: issue.message,
        });
      }
    } else {
      req.body = parsed.data;
    }
  }

  if (details.length > 0) {
    return next(new ApiError(400, 'Validation failed', details));
  }
  return next();
};
