const express = require('express');

const router = express.Router();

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
    const warehouseId = req.query.warehouse_id;
    const weekNumber = parseIntegerQuery(req.query.week_number);

    const errors = [];
    if (req.query.week_number !== undefined && weekNumber === null) {
      errors.push({ field: 'week_number', message: 'week_number must be an integer.' });
    }
    if (errors.length > 0) {
      return res.status(422).json({ error: 'validation_error', detail: errors });
    }

    const conditions = [];
    const params = [];

    if (warehouseId !== undefined) {
      conditions.push('warehouse_id = ?');
      params.push(warehouseId);
    }
    if (weekNumber !== undefined) {
      conditions.push('week_number = ?');
      params.push(weekNumber);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const stmt = req.app.locals.db.prepare(`
      SELECT category, week_number, SUM(quantity) AS total_quantity, COUNT(*) AS entry_count
      FROM stock_entries
      ${whereClause}
      GROUP BY category, week_number
      ORDER BY week_number ASC, category ASC
    `);

    const summary = stmt.all(...params).map((row) => ({
      category: row.category,
      week_number: row.week_number,
      total_quantity: row.total_quantity,
      entry_count: row.entry_count
    }));

    return res.status(200).json({ summary });
  } catch (error) {
    return res.status(500).json({ error: 'internal_server_error', message: 'An unexpected error occurred.' });
  }
});

module.exports = router;
