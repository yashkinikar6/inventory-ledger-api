const express = require('express');
const { validateEntry } = require('../validators');

const router = express.Router();

function formatEntry(row) {
  if (!row) return null;
  const formatted = { ...row };
  if (typeof formatted.created_at === 'string') {
    const parsed = new Date(`${formatted.created_at}Z`);
    formatted.created_at = parsed.toISOString();
  }
  return formatted;
}

router.post('/', (req, res) => {
  try {
    const validation = validateEntry(req.body);
    if (!validation.valid) {
      return res.status(422).json({ error: 'validation_error', detail: validation.errors });
    }

    const db = req.app.locals.db;
    const stmt = db.prepare(`
      INSERT INTO stock_entries (
        warehouse_id, category, item_name, week_number, quantity, unit, recorded_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      req.body.warehouse_id,
      req.body.category,
      req.body.item_name,
      req.body.week_number,
      req.body.quantity,
      req.body.unit,
      req.body.recorded_by
    );

    const record = db.prepare('SELECT * FROM stock_entries WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(formatEntry(record));
  } catch (error) {
    if (error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'duplicate_entry',
        message: `An entry for this item in week ${req.body.week_number} already exists.`
      });
    }
    return res.status(500).json({ error: 'internal_server_error', message: 'An unexpected error occurred.' });
  }
});

function parseIntegerQuery(value) {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    return null;
  }
  return parsed;
}

router.get('/', (req, res) => {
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

    const conditions = [];
    const params = [];
    if (warehouse_id !== undefined) {
      conditions.push('warehouse_id = ?');
      params.push(warehouse_id);
    }
    if (category !== undefined) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (weekNumber !== undefined) {
      conditions.push('week_number = ?');
      params.push(weekNumber);
    }
    if (minQuantity !== undefined) {
      conditions.push('quantity >= ?');
      params.push(minQuantity);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const stmt = req.app.locals.db.prepare(`SELECT * FROM stock_entries ${whereClause} ORDER BY id ASC`);
    const entries = stmt.all(...params).map(formatEntry);

    return res.status(200).json({ count: entries.length, entries });
  } catch (error) {
    return res.status(500).json({ error: 'internal_server_error', message: 'An unexpected error occurred.' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: 'not_found', message: `Entry with id ${req.params.id} does not exist.` });
    }

    const db = req.app.locals.db;
    const existing = db.prepare('SELECT id FROM stock_entries WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'not_found', message: `Entry with id ${id} does not exist.` });
    }

    db.prepare('DELETE FROM stock_entries WHERE id = ?').run(id);
    return res.status(200).json({ deleted: true, id });
  } catch (error) {
    return res.status(500).json({ error: 'internal_server_error', message: 'An unexpected error occurred.' });
  }
});

module.exports = router;
