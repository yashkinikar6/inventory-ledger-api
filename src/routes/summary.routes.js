'use strict';

const express = require('express');
const { getSummaryHandler } = require('../controllers/summary.controller');

const router = express.Router();

/**
 * @route  GET  /api/v1/summary
 * @desc   Aggregated quantity summary grouped by category and week
 */
router.get('/', getSummaryHandler);

module.exports = router;
