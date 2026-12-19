import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error('[error]', err);
  res.status(statusCode).json({
    error: statusCode >= 500 && env.nodeEnv === 'production' ? 'Something went wrong' : err.message,
    details: err.details,
  });
}
