'use strict';

const express = require('express');
const entriesRouter = require('./entries.routes');
const summaryRouter = require('./summary.routes');

const router = express.Router();

router.use('/entries', entriesRouter);
router.use('/summary', summaryRouter);

module.exports = router;
