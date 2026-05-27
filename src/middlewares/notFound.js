'use strict';

const AppError = require('../utils/AppError');

/**
 * Catch-all 404 middleware.
 * Must be mounted AFTER all valid routes but BEFORE the global error handler.
 *
 * @type {import('express').RequestHandler}
 */
function notFoundHandler(req, res, next) {
  next(
    new AppError(
      `Route ${req.method} ${req.originalUrl} not found.`,
      404,
      'route_not_found',
    ),
  );
}

module.exports = notFoundHandler;
