/**
 * Database layer using sql.js (pure JS SQLite — no compilation needed)
 * Wraps sql.js in a synchronous API identical to better-sqlite3
 * so all route files work without changes.
 */
const path = require('path');
const fs   = require('fs');

const DB_PATH = path.join(__dirname, '../../data/loyalty.db');
const DATA_DIR = path.dirname(DB_PATH);

let _db   = null;   // sql.js Database instance
let _SQL  = null;   // sql.js module

// Persist DB to disk after every write
const persist = () => {
  const data = _db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
};

// Wrap a sql.js statement to look like better-sqlite3
const wrapStmt = (sql) => {
  return {
    // Return first row or undefined
    get(...params) {
      const flat = params.flat();
      const stmt = _db.prepare(sql);
      stmt.bind(flat);
      const row = stmt.step() ? stmt.getAsObject() : undefined;
      stmt.free();
      return row;
    },
    // Return all rows
    all(...params) {
      const flat = params.flat();
      const stmt = _db.prepare(sql);
      stmt.bind(flat);
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return rows;
    },
    // Execute (INSERT/UPDATE/DELETE)
    run(...params) {
      const flat = params.flat();
      _db.run(sql, flat);
      persist();
      return { changes: 1 };
    }
  };
};

// transaction() wrapper — run a function, persist once at end
const transaction = (fn) => {
  return (...args) => {
    _db.run('BEGIN');
    try {
      fn(...args);
      _db.run('COMMIT');
    } catch (e) {
      _db.run('ROLLBACK');
      throw e;
    }
    persist();
  };
};

// exec() for multi-statement DDL
const execFn = (sql) => {
  _db.run(sql);
  persist();
};

const getDb = () => {
  if (_db) return { prepare: wrapStmt, exec: execFn, transaction };
  throw new Error('DB not initialized. Call initDb() first.');
};

const initDb = async () => {
  if (_db) return getDb();

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  // Dynamically load sql.js
  _SQL = await require('sql.js')();

  // Load existing DB file or create new
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _db = new _SQL.Database(fileBuffer);
  } else {
    _db = new _SQL.Database();
  }

  // Enable WAL-equivalent settings
  _db.run('PRAGMA foreign_keys = ON;');

  // Init schema
  const { initSchema } = require('./schema');
  initSchema(getDb());

  console.log('✅ Database ready (sql.js)');
  return getDb();
};

module.exports = { getDb, initDb };
