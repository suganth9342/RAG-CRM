const logger = require('../lib/logger');

const DB_UNAVAILABLE_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1003', 'P1008', 'P1010', 'P1017', 'P2024']);

function isDatabaseUnavailable(err) {
  if (err?.name === 'PrismaClientInitializationError') return true;
  if (DB_UNAVAILABLE_CODES.has(err?.code)) return true;
  const message = String(err?.message || '');
  return /Can't reach database server|Authentication failed against database server|Timed out fetching a new connection|Too many connections/i.test(message);
}

function errorHandler(err, req, res, next) {
  let status = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // Friendly Prisma errors
  if (err.code === 'P2002') {
    status = 409;
    message = `A record with this ${(err.meta?.target || ['value']).join(', ')} already exists`;
  } else if (err.code === 'P2025') {
    status = 404;
    message = 'Record not found';
  } else if (err.code === 'P2003') {
    status = 400;
    message = 'Related record does not exist';
  } else if (isDatabaseUnavailable(err)) {
    status = 503;
    message = 'Database is unreachable. Check the Supabase connection strings in backend/.env, then restart the backend.';
  }

  logger.error(message, { stack: err.stack, path: req.path, code: err.code });

  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && err.code && { code: err.code }),
  });
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = { errorHandler, asyncHandler, AppError };
