'use strict';

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('./env');

/**
 * Initialises a better-sqlite3 database connection.
 * Creates the required schema if it does not already exist.
 *
 * @param {string} [dbPath] - Override the DB path (useful in tests for :memory:).
 * @returns {import('better-sqlite3').Database}
 */
function getDb(dbPath) {
  const resolvedPath = dbPath || config.dbPath;

  // Ensure the data directory exists when using a file-based DB
  if (resolvedPath !== ':memory:') {
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(resolvedPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS stock_entries (
      id            INTEGER  PRIMARY KEY AUTOINCREMENT,
      warehouse_id  TEXT     NOT NULL,
      category      TEXT     NOT NULL,
      item_name     TEXT     NOT NULL,
      week_number   INTEGER  NOT NULL,
      quantity      INTEGER  NOT NULL,
      unit          TEXT     NOT NULL,
      recorded_by   TEXT     NOT NULL,
      created_at    DATETIME NOT NULL DEFAULT (datetime('now')),
      UNIQUE(warehouse_id, category, item_name, week_number)
    );
  `);

  return db;
}

module.exports = { getDb };
