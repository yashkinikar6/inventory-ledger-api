'use strict';

/**
 * Parses a query-string value as an integer.
 *
 * Returns:
 *   - `undefined`  — if the value was not present in the query string
 *   - `null`       — if the value was present but not a valid integer
 *   - `number`     — the parsed integer
 *
 * @param {string|undefined} value
 * @returns {number|null|undefined}
 */
function parseIntegerQuery(value) {
  if (value === undefined) return undefined;
  if (typeof value === 'string' && value.trim() === '') return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return null;
  return parsed;
}

/**
 * Formats a raw DB row for API output.
 * Ensures `created_at` is a proper ISO-8601 string.
 *
 * @param {object|null} row
 * @returns {object|null}
 */
function formatEntry(row) {
  if (!row) return null;
  const formatted = { ...row };
  if (typeof formatted.created_at === 'string') {
    formatted.created_at = new Date(`${formatted.created_at}Z`).toISOString();
  }
  return formatted;
}

module.exports = { parseIntegerQuery, formatEntry };
