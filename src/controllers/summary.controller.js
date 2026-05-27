'use strict';

const { parseIntegerQuery } = require('../utils/helpers');
const { getSummary } = require('../models/entry.model');

/**
 * GET /api/v1/summary
 * Returns aggregated totals grouped by category and week number.
 * Supports optional filters: warehouse_id, week_number.
 */
async function getSummaryHandler(req, res, next) {
  try {
    const warehouseId = req.query.warehouse_id;
    const weekNumber = parseIntegerQuery(req.query.week_number);

    const errors = [];
    if (req.query.week_number !== undefined && weekNumber === null) {
      errors.push({ field: 'week_number', message: 'week_number must be an integer.' });
    }
    if (errors.length > 0) {
      return res.status(422).json({ error: 'validation_error', detail: errors });
    }

    const filters = {};
    if (warehouseId !== undefined) filters.warehouse_id = warehouseId;
    if (weekNumber !== undefined) filters.week_number = weekNumber;

    const db = req.app.locals.db;
    const summary = getSummary(db, filters);
    return res.status(200).json({ summary });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getSummaryHandler };
