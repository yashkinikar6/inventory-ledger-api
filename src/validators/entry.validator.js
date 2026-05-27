'use strict';

const VALID_CATEGORIES = ['Electronics', 'Textiles', 'Chemicals', 'Furniture', 'Pharma'];
const VALID_UNITS = ['units', 'kg', 'litres'];

/**
 * Validates the request body for creating a stock entry.
 *
 * @param {object} body - Raw request body.
 * @returns {{ valid: boolean, errors?: Array<{field: string, message: string}> }}
 */
function validateEntry(body) {
  const errors = [];

  // warehouse_id
  if (
    body.warehouse_id === undefined ||
    body.warehouse_id === null ||
    typeof body.warehouse_id !== 'string' ||
    body.warehouse_id.trim() === ''
  ) {
    errors.push({ field: 'warehouse_id', message: 'warehouse_id is required and must be a string.' });
  } else if (!/^[A-Z0-9-]{2,20}$/.test(body.warehouse_id)) {
    errors.push({
      field: 'warehouse_id',
      message: 'warehouse_id must be 2–20 characters and contain only A–Z, 0–9, and hyphens.',
    });
  }

  // category
  if (
    body.category === undefined ||
    body.category === null ||
    typeof body.category !== 'string' ||
    body.category.trim() === ''
  ) {
    errors.push({ field: 'category', message: 'category is required.' });
  } else if (!VALID_CATEGORIES.includes(body.category)) {
    errors.push({
      field: 'category',
      message: `category must be one of: ${VALID_CATEGORIES.join(', ')}.`,
    });
  }

  // item_name
  if (
    body.item_name === undefined ||
    body.item_name === null ||
    typeof body.item_name !== 'string' ||
    body.item_name.trim() === ''
  ) {
    errors.push({ field: 'item_name', message: 'item_name is required and must be a string.' });
  } else if (body.item_name.length < 1 || body.item_name.length > 100) {
    errors.push({ field: 'item_name', message: 'item_name must be between 1 and 100 characters.' });
  }

  // week_number
  if (body.week_number === undefined || body.week_number === null) {
    errors.push({ field: 'week_number', message: 'week_number is required.' });
  } else if (typeof body.week_number !== 'number' || !Number.isInteger(body.week_number)) {
    errors.push({ field: 'week_number', message: 'week_number must be an integer.' });
  } else if (body.week_number < 1 || body.week_number > 52) {
    errors.push({ field: 'week_number', message: 'week_number must be between 1 and 52.' });
  }

  // quantity
  if (body.quantity === undefined || body.quantity === null) {
    errors.push({ field: 'quantity', message: 'quantity is required.' });
  } else if (typeof body.quantity !== 'number' || !Number.isInteger(body.quantity)) {
    errors.push({ field: 'quantity', message: 'quantity must be an integer.' });
  } else if (body.quantity < 0) {
    errors.push({ field: 'quantity', message: 'quantity must be greater than or equal to 0.' });
  }

  // unit
  if (
    body.unit === undefined ||
    body.unit === null ||
    typeof body.unit !== 'string' ||
    body.unit.trim() === ''
  ) {
    errors.push({ field: 'unit', message: 'unit is required.' });
  } else if (!VALID_UNITS.includes(body.unit)) {
    errors.push({
      field: 'unit',
      message: `unit must be one of: ${VALID_UNITS.join(', ')}.`,
    });
  }

  // recorded_by
  if (
    body.recorded_by === undefined ||
    body.recorded_by === null ||
    typeof body.recorded_by !== 'string' ||
    body.recorded_by.trim() === ''
  ) {
    errors.push({ field: 'recorded_by', message: 'recorded_by is required and must be a string.' });
  } else if (body.recorded_by.length < 1 || body.recorded_by.length > 80) {
    errors.push({ field: 'recorded_by', message: 'recorded_by must be between 1 and 80 characters.' });
  }

  return errors.length > 0 ? { valid: false, errors } : { valid: true };
}

module.exports = { validateEntry };
