# Terra Insights — Inventory Ledger API

> A production-grade REST API for tracking weekly warehouse stock entries, built with **Node.js**, **Express.js**, and **SQLite** (`better-sqlite3`). Architected with a clean **MVC pattern**, global error handling, and environment-driven configuration.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running the Server](#running-the-server)
- [API Reference](#api-reference)
  - [Base URL](#base-url)
  - [Endpoints](#endpoints)
  - [Request & Response Examples](#request--response-examples)
  - [Error Responses](#error-responses)
- [Validation Rules](#validation-rules)
- [Running Tests](#running-tests)
- [Scripts](#scripts)
- [Tech Stack](#tech-stack)
- [Folder Cleanup](#folder-cleanup)

---

## Overview

The **Inventory Ledger API** allows warehouse operators to:

- **Record** weekly stock entries per warehouse, category, and item
- **Query** entries with filters (warehouse, category, week, minimum quantity)
- **Summarise** total stock grouped by category and week
- **Delete** individual entries

Each entry is uniquely constrained by `(warehouse_id, category, item_name, week_number)`, preventing duplicate records for the same item in the same week.

---

## Architecture

The project follows a layered **MVC (Model-View-Controller)** architecture where each concern lives in its own dedicated layer:

```
Request
  │
  ▼
[Routes]          — maps HTTP verbs + paths to controller handlers
  │
  ▼
[Controllers]     — validates input, builds filters, calls models, sends response
  │
  ▼
[Models]          — executes raw SQL; returns plain JS objects
  │
  ▼
[Database]        — better-sqlite3 connection + schema initialisation
```

**Supporting layers:**

| Layer | Purpose |
|---|---|
| `config/env.js` | Loads `.env` via dotenv; exports a typed `config` object |
| `config/database.js` | Opens the SQLite connection and runs `CREATE TABLE IF NOT EXISTS` |
| `validators/` | Pure validation functions — return `{ valid, errors[] }` |
| `utils/AppError.js` | Custom error class; distinguishes operational vs programmer errors |
| `utils/helpers.js` | Shared pure functions (`parseIntegerQuery`, `formatEntry`) |
| `middlewares/errorHandler.js` | Single global 4-arg Express error handler |
| `middlewares/notFound.js` | Catch-all 404 for unmatched routes |

---

## Project Structure

```
Terra_Insights_Backend/
│
├── src/
│   ├── config/
│   │   ├── database.js          # SQLite init + schema migration
│   │   └── env.js               # dotenv loader + typed config export
│   │
│   ├── controllers/
│   │   ├── entries.controller.js  # POST, GET, DELETE /entries
│   │   └── summary.controller.js  # GET /summary
│   │
│   ├── middlewares/
│   │   ├── errorHandler.js      # Global error handler (mounted last)
│   │   └── notFound.js          # 404 catch-all (mounted before error handler)
│   │
│   ├── models/
│   │   └── entry.model.js       # All SQL queries (createEntry, findEntries, …)
│   │
│   ├── routes/
│   │   ├── index.js             # Aggregates all sub-routers
│   │   ├── entries.routes.js    # Route → controller wiring for /entries
│   │   └── summary.routes.js    # Route → controller wiring for /summary
│   │
│   ├── utils/
│   │   ├── AppError.js          # Custom operational error class
│   │   └── helpers.js           # parseIntegerQuery, formatEntry
│   │
│   ├── validators/
│   │   └── entry.validator.js   # Input validation for stock entries
│   │
│   └── app.js                   # Express app factory (no listen() call)
│
├── tests/
│   └── api.test.js              # Jest + Supertest integration tests (T1–T12)
│
├── data/                        # Auto-created at runtime; gitignored
│   └── terra_insights.db        # SQLite database file
│
├── server.js                    # Entry point — starts server + signal handlers
├── .env                         # Local environment variables (gitignored)
├── .env.example                 # Committed template for .env
├── .gitignore
├── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | >= 18.x |
| npm | >= 9.x |

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd Terra_Insights_Backend

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env if needed (defaults work out of the box)
```

### Environment Variables

All configuration is driven by environment variables. Copy `.env.example` to `.env` before running.

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | Runtime environment: `development`, `test`, or `production` |
| `PORT` | `3000` | Port the HTTP server listens on |
| `DB_PATH` | `./data/terra_insights.db` | Path to the SQLite database file. Use `:memory:` for ephemeral storage |

> **Note:** The `data/` directory and `.db` file are created automatically on first run. Never commit them — they are in `.gitignore`.

### Running the Server

```bash
# Production
npm start

# Development (auto-restarts on file changes via nodemon)
npm run dev
```

Server output on startup:

```
🚀 Terra Insights API | env: development | port: 3000
```

---

## API Reference

### Base URL

```
http://localhost:3000/api/v1
```

### Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/entries` | Create a new stock entry |
| `GET` | `/entries` | List all stock entries (filterable) |
| `DELETE` | `/entries/:id` | Delete a stock entry by ID |
| `GET` | `/summary` | Aggregated totals by category and week |

---

### Request & Response Examples

#### `POST /api/v1/entries` — Create Entry

**Request Body**

```json
{
  "warehouse_id": "WH-NORTH",
  "category": "Electronics",
  "item_name": "Display Panels",
  "week_number": 4,
  "quantity": 100,
  "unit": "units",
  "recorded_by": "Alice"
}
```

**Response `201 Created`**

```json
{
  "id": 1,
  "warehouse_id": "WH-NORTH",
  "category": "Electronics",
  "item_name": "Display Panels",
  "week_number": 4,
  "quantity": 100,
  "unit": "units",
  "recorded_by": "Alice",
  "created_at": "2026-05-27T08:30:00.000Z"
}
```

---

#### `GET /api/v1/entries` — List Entries

Supports the following optional query parameters:

| Parameter | Type | Description |
|---|---|---|
| `warehouse_id` | `string` | Filter by warehouse ID |
| `category` | `string` | Filter by category |
| `week_number` | `integer` | Filter by week number |
| `min_quantity` | `integer` | Return only entries with `quantity >= min_quantity` |

**Response `200 OK`**

```json
{
  "count": 2,
  "entries": [
    { "id": 1, "warehouse_id": "WH-NORTH", "category": "Electronics", ... },
    { "id": 2, "warehouse_id": "WH-SOUTH", "category": "Textiles", ... }
  ]
}
```

---

#### `DELETE /api/v1/entries/:id` — Delete Entry

**Response `200 OK`**

```json
{
  "deleted": true,
  "id": 1
}
```

---

#### `GET /api/v1/summary` — Aggregated Summary

Supports optional `warehouse_id` and `week_number` query parameters.

**Response `200 OK`**

```json
{
  "summary": [
    {
      "category": "Electronics",
      "week_number": 1,
      "total_quantity": 500,
      "entry_count": 2
    },
    {
      "category": "Textiles",
      "week_number": 2,
      "total_quantity": 100,
      "entry_count": 1
    }
  ]
}
```

---

### Error Responses

All errors follow a consistent JSON shape:

```json
{
  "error": "error_code",
  "message": "Human-readable description."
}
```

Validation errors include an additional `detail` array:

```json
{
  "error": "validation_error",
  "detail": [
    { "field": "week_number", "message": "week_number must be between 1 and 52." },
    { "field": "category",    "message": "category is required." }
  ]
}
```

#### HTTP Status Codes

| Status | Error Code | Cause |
|---|---|---|
| `201` | — | Entry created successfully |
| `200` | — | Request successful |
| `404` | `not_found` | Entry ID does not exist |
| `404` | `route_not_found` | No route matches the request path |
| `409` | `duplicate_entry` | Entry for this item + week already exists |
| `422` | `validation_error` | One or more fields failed validation |
| `500` | `internal_server_error` | Unexpected server error |

---

## Validation Rules

The `POST /api/v1/entries` endpoint enforces the following rules:

| Field | Type | Rules |
|---|---|---|
| `warehouse_id` | `string` | Required. 2–20 chars. Pattern: `[A-Z0-9-]` |
| `category` | `string` | Required. One of: `Electronics`, `Textiles`, `Chemicals`, `Furniture`, `Pharma` |
| `item_name` | `string` | Required. 1–100 characters |
| `week_number` | `integer` | Required. Between `1` and `52` (inclusive) |
| `quantity` | `integer` | Required. `>= 0` |
| `unit` | `string` | Required. One of: `units`, `kg`, `litres` |
| `recorded_by` | `string` | Required. 1–80 characters |

---

## Running Tests

Tests use **Jest** and **Supertest** with an in-memory SQLite database so no file system state is touched.

```bash
npm test
```

The suite covers 12 integration tests (T1–T12):

| Test | Scenario |
|---|---|
| T1 | POST valid payload → `201` with all 9 fields |
| T2 | POST missing `category` → `422` |
| T3 | POST invalid category value → `422` |
| T4a | POST `week_number: 0` → `422` |
| T4b | POST `week_number: 53` → `422` |
| T5 | POST `quantity: -1` → `422` |
| T6 | POST duplicate entry → `409` |
| T7 | GET all entries → correct count |
| T8 | GET with `category` filter → filtered results |
| T9 | GET with `min_quantity` filter → filtered results |
| T10 | GET summary → correct aggregation |
| T11 | DELETE existing entry → `200`, entry removed |
| T12 | DELETE non-existent ID → `404` |

---

## Scripts

| Command | Description |
|---|---|
| `npm start` | Start the server in production mode |
| `npm run dev` | Start the server with `nodemon` (auto-restart on changes) |
| `npm test` | Run the full Jest test suite |

---

## Tech Stack

| Package | Role |
|---|---|
| [Express.js](https://expressjs.com/) | HTTP framework |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | Synchronous SQLite driver |
| [dotenv](https://github.com/motdotla/dotenv) | Environment variable loading |
| [Jest](https://jestjs.io/) | Test runner |
| [Supertest](https://github.com/ladjs/supertest) | HTTP assertion library |
| [nodemon](https://nodemon.io/) | Dev auto-restart (devDependency) |

---

## Folder Cleanup

After the MVC refactor, the original `app/` directory (`app/index.js`, `app/server.js`, `app/validators.js`, `app/routes/`) is **no longer used** and can be safely deleted:

```bash
# Windows (PowerShell)
Remove-Item -Recurse -Force app/

# macOS / Linux
rm -rf app/
```

The new entry point is `server.js` at the project root, and all source code lives under `src/`.

---

<p align="center">Built with  for the Terra Insights platform</p>
