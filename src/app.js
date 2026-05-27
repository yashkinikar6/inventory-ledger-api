'use strict';

const express = require('express');
const { getDb } = require('./config/database');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFound');

const app = express();

// ── Body Parsing ────────────────────────────────────────────────────────────
app.use(express.json());

// ── Database Initialisation (lazy singleton) ────────────────────────────────
// The DB is initialised on the first request so that test suites can inject
// an in-memory database before any route is called.
function ensureDb() {
  if (!app.locals.db) {
    app.locals.db = getDb();
  }
}

app.use((req, _res, next) => {
  ensureDb();
  next();
});

// ── API Routes ──────────────────────────────────────────────────────────────
app.use('/api/v1', routes);

// ── 404 Handler ─────────────────────────────────────────────────────────────
// Must come AFTER all valid routes
app.use(notFoundHandler);

// ── Global Error Handler ────────────────────────────────────────────────────
// Must be the LAST middleware registered (4-argument signature)
app.use(errorHandler);

module.exports = app;
