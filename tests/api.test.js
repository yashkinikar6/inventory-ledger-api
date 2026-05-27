'use strict';

const request = require('supertest');
const app = require('../src/app');
const { getDb } = require('../src/config/database');

let db;

beforeAll(() => {
  db = getDb(':memory:');
  app.locals.db = db;
});

afterAll(() => {
  if (db) db.close();
});

beforeEach(() => {
  db.prepare('DELETE FROM stock_entries').run();
});

function formatResponseDate(dateString) {
  return new Date(dateString).toISOString();
}

const validEntry = {
  warehouse_id: 'WH-NORTH',
  category: 'Electronics',
  item_name: 'Display Panels',
  week_number: 4,
  quantity: 100,
  unit: 'units',
  recorded_by: 'Alice',
};

describe('Inventory Ledger API', () => {
  // ── POST /api/v1/entries ─────────────────────────────────────────────────

  test('T1 — POST valid payload → 201, response has all 9 fields', async () => {
    const response = await request(app).post('/api/v1/entries').send(validEntry);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('warehouse_id', validEntry.warehouse_id);
    expect(response.body).toHaveProperty('category', validEntry.category);
    expect(response.body).toHaveProperty('item_name', validEntry.item_name);
    expect(response.body).toHaveProperty('week_number', validEntry.week_number);
    expect(response.body).toHaveProperty('quantity', validEntry.quantity);
    expect(response.body).toHaveProperty('unit', validEntry.unit);
    expect(response.body).toHaveProperty('recorded_by', validEntry.recorded_by);
    expect(response.body).toHaveProperty('created_at');
    expect(typeof response.body.id).toBe('number');
    expect(typeof response.body.created_at).toBe('string');
    expect(formatResponseDate(response.body.created_at)).toBe(response.body.created_at);
  });

  test("T2 — POST missing required field (omit 'category') → 422", async () => {
    const payload = { ...validEntry };
    delete payload.category;

    const response = await request(app).post('/api/v1/entries').send(payload);

    expect(response.status).toBe(422);
    expect(response.body).toHaveProperty('error', 'validation_error');
    expect(Array.isArray(response.body.detail)).toBe(true);
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'category' })]),
    );
  });

  test('T3 — POST invalid category value → 422', async () => {
    const payload = { ...validEntry, category: 'Robots' };

    const response = await request(app).post('/api/v1/entries').send(payload);

    expect(response.status).toBe(422);
    expect(response.body.error).toBe('validation_error');
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'category' })]),
    );
  });

  test('T4a — POST with week_number: 0 → 422', async () => {
    const payload = { ...validEntry, week_number: 0 };
    const response = await request(app).post('/api/v1/entries').send(payload);

    expect(response.status).toBe(422);
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'week_number' })]),
    );
  });

  test('T4b — POST with week_number: 53 → 422', async () => {
    const payload = { ...validEntry, week_number: 53 };
    const response = await request(app).post('/api/v1/entries').send(payload);

    expect(response.status).toBe(422);
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'week_number' })]),
    );
  });

  test('T5 — POST with quantity: -1 → 422', async () => {
    const payload = { ...validEntry, quantity: -1 };
    const response = await request(app).post('/api/v1/entries').send(payload);

    expect(response.status).toBe(422);
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'quantity' })]),
    );
  });

  test('T6 — POST same entry twice → second call returns 409', async () => {
    await request(app).post('/api/v1/entries').send(validEntry);
    const response = await request(app).post('/api/v1/entries').send(validEntry);

    expect(response.status).toBe(409);
    expect(response.body).toHaveProperty('error', 'duplicate_entry');
  });

  // ── GET /api/v1/entries ──────────────────────────────────────────────────

  test('T7 — GET /entries after inserting 2 entries → 200, count equals 2', async () => {
    const insert = db.prepare(
      `INSERT INTO stock_entries (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    insert.run('WH-A', 'Electronics', 'Item A', 1, 10, 'units', 'Bob');
    insert.run('WH-B', 'Textiles', 'Item B', 2, 20, 'kg', 'Carol');

    const response = await request(app).get('/api/v1/entries');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(Array.isArray(response.body.entries)).toBe(true);
  });

  test('T8 — GET /entries?category=Electronics → returns only Electronics entries', async () => {
    const insert = db.prepare(
      `INSERT INTO stock_entries (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    insert.run('WH-A', 'Electronics', 'Item A', 1, 10, 'units', 'Bob');
    insert.run('WH-B', 'Textiles', 'Item B', 2, 20, 'kg', 'Carol');

    const response = await request(app)
      .get('/api/v1/entries')
      .query({ category: 'Electronics' });

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.entries[0].category).toBe('Electronics');
  });

  test('T9 — GET /entries?min_quantity=500 → returns only entries where quantity >= 500', async () => {
    const insert = db.prepare(
      `INSERT INTO stock_entries (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    insert.run('WH-A', 'Electronics', 'Item A', 1, 400, 'units', 'Bob');
    insert.run('WH-B', 'Textiles', 'Item B', 2, 500, 'kg', 'Carol');
    insert.run('WH-C', 'Pharma', 'Item C', 3, 600, 'litres', 'Dana');

    const response = await request(app)
      .get('/api/v1/entries')
      .query({ min_quantity: '500' });

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.entries.every((e) => e.quantity >= 500)).toBe(true);
  });

  // ── GET /api/v1/summary ──────────────────────────────────────────────────

  test('T10 — GET /summary → correct summary aggregation', async () => {
    const insert = db.prepare(
      `INSERT INTO stock_entries (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    insert.run('WH-A', 'Electronics', 'Item A', 1, 200, 'units', 'Bob');
    insert.run('WH-A', 'Electronics', 'Item B', 1, 300, 'units', 'Carol');
    insert.run('WH-A', 'Textiles', 'Item C', 2, 100, 'kg', 'Dana');

    const response = await request(app).get('/api/v1/summary');

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.summary)).toBe(true);
    expect(response.body.summary).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          category: 'Electronics',
          week_number: 1,
          total_quantity: 500,
          entry_count: 2,
        }),
        expect.objectContaining({
          category: 'Textiles',
          week_number: 2,
          total_quantity: 100,
          entry_count: 1,
        }),
      ]),
    );
  });

  // ── DELETE /api/v1/entries/:id ───────────────────────────────────────────

  test('T11 — DELETE existing entry → 200, then GET /entries confirms it is gone', async () => {
    const insert = db.prepare(
      `INSERT INTO stock_entries (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const result = insert.run('WH-A', 'Electronics', 'Item A', 1, 100, 'units', 'Bob');
    const id = result.lastInsertRowid;

    const deleteResponse = await request(app).delete(`/api/v1/entries/${id}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body).toEqual({ deleted: true, id });

    const getResponse = await request(app).get('/api/v1/entries');
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.count).toBe(0);
  });

  test('T12 — DELETE non-existent id → 404, error: not_found', async () => {
    const response = await request(app).delete('/api/v1/entries/9999');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'not_found');
  });
});
