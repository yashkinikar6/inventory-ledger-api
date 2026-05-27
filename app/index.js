const express = require('express');
const { getDb } = require('./database');
const entriesRouter = require('./routes/entries');
const summaryRouter = require('./routes/summary');

const app = express();
app.use(express.json());

function ensureDb() {
  if (!app.locals.db) {
    app.locals.db = getDb();
  }
}

app.use((req, res, next) => {
  ensureDb();
  next();
});

app.use('/entries', entriesRouter);
app.use('/summary', summaryRouter);

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({ error: 'internal_server_error', message: 'An unexpected error occurred.' });
});

module.exports = app;
