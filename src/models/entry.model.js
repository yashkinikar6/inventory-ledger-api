'use strict';

const { formatEntry } = require('../utils/helpers');

/**
 * Inserts a new stock entry and returns the created record.
 * @param {import('better-sqlite3').Database} db
 * @param {object} data - Validated entry payload.
 * @returns {object} The newly created entry.
 */
function createEntry(db, data) {
  const stmt = db.prepare(`
    INSERT INTO stock_entries
      (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    data.warehouse_id,
    data.category,
    data.item_name,
    data.week_number,
    data.quantity,
    data.unit,
    data.recorded_by,
  );

  const record = db
    .prepare('SELECT * FROM stock_entries WHERE id = ?')
    .get(result.lastInsertRowid);

  return formatEntry(record);
}

/**
 * Retrieves stock entries, optionally filtered.
 * @param {import('better-sqlite3').Database} db
 * @param {{ warehouse_id?: string, category?: string, week_number?: number, min_quantity?: number }} filters
 * @returns {object[]}
 */
function findEntries(db, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.warehouse_id !== undefined) {
    conditions.push('warehouse_id = ?');
    params.push(filters.warehouse_id);
  }
  if (filters.category !== undefined) {
    conditions.push('category = ?');
    params.push(filters.category);
  }
  if (filters.week_number !== undefined) {
    conditions.push('week_number = ?');
    params.push(filters.week_number);
  }
  if (filters.min_quantity !== undefined) {
    conditions.push('quantity >= ?');
    params.push(filters.min_quantity);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const stmt = db.prepare(
    `SELECT * FROM stock_entries ${whereClause} ORDER BY id ASC`,
  );

  return stmt.all(...params).map(formatEntry);
}

/**
 * Finds a single entry by its primary key.
 * @param {import('better-sqlite3').Database} db
 * @param {number} id
 * @returns {object|undefined}
 */
function findEntryById(db, id) {
  return db.prepare('SELECT id FROM stock_entries WHERE id = ?').get(id);
}

/**
 * Deletes an entry by its primary key.
 * @param {import('better-sqlite3').Database} db
 * @param {number} id
 */
function deleteEntry(db, id) {
  db.prepare('DELETE FROM stock_entries WHERE id = ?').run(id);
}

/**
 * Returns aggregated quantity summary grouped by category and week.
 * @param {import('better-sqlite3').Database} db
 * @param {{ warehouse_id?: string, week_number?: number }} filters
 * @returns {object[]}
 */
function getSummary(db, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.warehouse_id !== undefined) {
    conditions.push('warehouse_id = ?');
    params.push(filters.warehouse_id);
  }
  if (filters.week_number !== undefined) {
    conditions.push('week_number = ?');
    params.push(filters.week_number);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const stmt = db.prepare(`
    SELECT
      category,
      week_number,
      SUM(quantity)  AS total_quantity,
      COUNT(*)       AS entry_count
    FROM stock_entries
    ${whereClause}
    GROUP BY category, week_number
    ORDER BY week_number ASC, category ASC
  `);

  return stmt.all(...params).map((row) => ({
    category: row.category,
    week_number: row.week_number,
    total_quantity: row.total_quantity,
    entry_count: row.entry_count,
  }));
}

module.exports = { createEntry, findEntries, findEntryById, deleteEntry, getSummary };
