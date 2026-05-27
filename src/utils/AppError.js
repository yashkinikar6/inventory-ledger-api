'use strict';

/**
 * Custom operational error class.
 *
 * Differentiates known, expected errors (validation failures, 404s, conflicts)
 * from unexpected programmer errors so the global error handler can respond
 * appropriately without leaking stack traces to the client.
 *
 * @example
 * throw new AppError('Entry not found.', 404, 'not_found');
 */
class AppError extends Error {
  /**
   * @param {string} message   - Human-readable error message.
   * @param {number} statusCode - HTTP status code to respond with.
   * @param {string} [errorCode] - Machine-readable error code (snake_case).
   */
  constructor(message, statusCode, errorCode = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode || AppError._defaultCode(statusCode);
    this.isOperational = true;

    // Captures a clean stack trace (excludes this constructor frame)
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Maps a status code to a sensible snake_case error code.
   * @param {number} statusCode
   * @returns {string}
   */
  static _defaultCode(statusCode) {
    const codes = {
      400: 'bad_request',
      404: 'not_found',
      409: 'conflict',
      422: 'validation_error',
      500: 'internal_server_error',
    };
    return codes[statusCode] || 'error';
  }
}

module.exports = AppError;
