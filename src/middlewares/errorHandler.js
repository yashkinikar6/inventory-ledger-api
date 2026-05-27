'use strict';

const config = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Global Express error-handling middleware (4-argument signature).
 *
 * Behaviour:
 *  - AppError (operational)  → structured JSON with the error's own statusCode
 *  - Unknown errors          → 500 with full message in dev, generic text in production
 *
 * Always mounted LAST in app.js, after all routes and other middleware.
 *
 * @type {import('express').ErrorRequestHandler}
 */
function errorHandler(err, req, res, next) {
  // If headers were already sent, delegate to Express's default handler
  if (res.headersSent) {
    return next(err);
  }

  // ── Operational errors (AppError) ──────────────────────────────────────────
  if (err instanceof AppError && err.isOperational) {
    return res.status(err.statusCode).json({
      error: err.errorCode,
      message: err.message,
    });
  }

  // ── Unknown / programmer errors ────────────────────────────────────────────
  // Log in non-test environments
  if (config.nodeEnv !== 'test') {
    console.error(`[${new Date().toISOString()}] Unhandled Error:`);
    console.error(err);
  }

  const message =
    config.nodeEnv === 'production'
      ? 'An unexpected error occurred.'
      : err.message || 'An unexpected error occurred.';

  return res.status(500).json({
    error: 'internal_server_error',
    message,
  });
}

module.exports = errorHandler;
