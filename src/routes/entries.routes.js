'use strict';

const express = require('express');
const {
  createEntryHandler,
  getEntriesHandler,
  deleteEntryHandler,
} = require('../controllers/entries.controller');

const router = express.Router();

/**
 * @route  POST   /api/v1/entries
 * @desc   Create a new stock entry
 */
router.post('/', createEntryHandler);

/**
 * @route  GET    /api/v1/entries
 * @desc   List all stock entries (supports filtering)
 */
router.get('/', getEntriesHandler);

/**
 * @route  DELETE /api/v1/entries/:id
 * @desc   Delete a stock entry by ID
 */
router.delete('/:id', deleteEntryHandler);

module.exports = router;
