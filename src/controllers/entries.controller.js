'use strict';

const { validateEntry } = require('../validators/entry.validator');
const { parseIntegerQuery } = require('../utils/helpers');
const { createEntry, findEntries, findEntryById, deleteEntry } = require('../models/entry.model');
const AppError = require('../utils/AppError');

/**
 * POST /api/v1/entries
 * Creates a new stock entry.
 */
async function createEntryHandler(req, res, next) {
  try {
    const validation = validateEntry(req.body);
    if (!validation.valid) {
      return res.status(422).json({
        error: 'validation_error',
        detail: validation.errors,
      });
    }

    const db = req.app.locals.db;
    const record = createEntry(db, req.body);
    return res.status(201).json(record);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return next(
        new AppError(
          `An entry for this item in week ${req.body.week_number} already exists.`,
          409,
          'duplicate_entry',
        ),
      );
    }
    return next(err);
  }
}

/**
 * GET /api/v1/entries
 * Lists stock entries with optional filters: warehouse_id, category, week_number, min_quantity.
 */
async function getEntriesHandler(req, res, next) {
  try {
    const { warehouse_id, category } = req.query;
    const weekNumber = parseIntegerQuery(req.query.week_number);
    const minQuantity = parseIntegerQuery(req.query.min_quantity);

    const errors = [];
    if (req.query.week_number !== undefined && weekNumber === null) {
      errors.push({ field: 'week_number', message: 'week_number must be an integer.' });
    }
    if (req.query.min_quantity !== undefined && minQuantity === null) {
      errors.push({ field: 'min_quantity', message: 'min_quantity must be an integer.' });
    }
    if (errors.length > 0) {
      return res.status(422).json({ error: 'validation_error', detail: errors });
    }

    const filters = {};
    if (warehouse_id !== undefined) filters.warehouse_id = warehouse_id;
    if (category !== undefined) filters.category = category;
    if (weekNumber !== undefined) filters.week_number = weekNumber;
    if (minQuantity !== undefined) filters.min_quantity = minQuantity;

    const db = req.app.locals.db;
    const entries = findEntries(db, filters);
    return res.status(200).json({ count: entries.length, entries });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/v1/entries/:id
 * Deletes a stock entry by its numeric ID.
 */
async function deleteEntryHandler(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return next(
        new AppError(`Entry with id ${req.params.id} does not exist.`, 404, 'not_found'),
      );
    }

    const db = req.app.locals.db;
    const existing = findEntryById(db, id);
    if (!existing) {
      return next(new AppError(`Entry with id ${id} does not exist.`, 404, 'not_found'));
    }

    deleteEntry(db, id);
    return res.status(200).json({ deleted: true, id });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createEntryHandler, getEntriesHandler, deleteEntryHandler };
