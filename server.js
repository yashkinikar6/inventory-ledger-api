'use strict';

require('dotenv').config();

const app = require('./src/app');
const config = require('./src/config/env');

// ── Start HTTP Server ───────────────────────────────────────────────────────
const server = app.listen(config.port, () => {
  console.log(
    `🚀 Terra Insights API | env: ${config.nodeEnv} | port: ${config.port}`,
  );
});

// ── Graceful Shutdown: Unhandled Promise Rejections ─────────────────────────
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION — shutting down gracefully…');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

// ── Graceful Shutdown: Uncaught Exceptions ──────────────────────────────────
// Note: After an uncaught exception the process is in an undefined state,
// so we exit immediately rather than waiting for connections to drain.
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION — shutting down immediately…');
  console.error(err.name, err.message);
  process.exit(1);
});
