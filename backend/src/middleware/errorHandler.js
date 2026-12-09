import multer from 'multer';
import { Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Central Express error handler returning standardized { success, data, message, meta }.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the allowed size limit';
    } else {
      message = err.message;
    }
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      const fields = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : 'field';
      message = `A record with this ${fields} already exists`;
    } else if (err.code === 'P2003') {
      statusCode = 400;
      message = 'Referenced record does not exist or is in use';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Requested record was not found';
    }
  } else if (!(err instanceof ApiError)) {
    if (!env.isTest) {
      console.error('[Error]', err);
    }
    if (env.isProd) {
      message = 'Internal server error';
    }
  }

  return res.status(statusCode).json({
    success: false,
    data: null,
    message,
    meta: errors ? { errors } : null,
  });
}

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    data: null,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    meta: null,
  });
}
