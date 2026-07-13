import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

// 404 for unmatched routes.
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.originalUrl}` },
  });
}

// Central error handler — produces a consistent, structured error body.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Input validation failures from Zod.
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    });
  }

  // Duplicate key from MySQL (e.g. email already used, duplicate membership).
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: { code: 'CONFLICT', message: 'Resource already exists' },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Unexpected error — do not leak internals.
  console.error('[error]', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      ...(config.env === 'development' ? { debug: err.message } : {}),
    },
  });
}
