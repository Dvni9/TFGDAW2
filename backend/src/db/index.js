const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const config = require('../config/env');

let pgPool = null;
let sqliteDb = null;
let activeEngine = null;
let sqliteTxQueue = Promise.resolve();

const BOOLEAN_COLUMNS = new Set(['activo']);
const TIMESTAMP_COLUMN = /(_at|ultimo_acceso)$/;

function readSqlFile(name) {
  return fs.readFileSync(path.join(config.databaseDir, name), 'utf8');
}

// El esquema esta escrito para PostgreSQL; SQLite solo necesita estas tres traducciones.
function schemaForSqlite(sql) {
  return sql
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ/g, 'TEXT')
    .replace(/\bINT\b/g, 'INTEGER');
}

function seedForSqlite(sql) {
  return sql.replace(/SELECT setval\([^;]*\);/g, '');
}

function normalizeRow(row) {
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      out[key] = value.toISOString();
    } else if (BOOLEAN_COLUMNS.has(key) && typeof value === 'number') {
      out[key] = value === 1;
    } else if (
      activeEngine === 'sqlite' &&
      TIMESTAMP_COLUMN.test(key) &&
      typeof value === 'string' &&
      !value.includes('T')
    ) {
      out[key] = `${value.replace(' ', 'T')}Z`;
    } else if (typeof value === 'bigint') {
      out[key] = Number(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

function translateForSqlite(text, params) {
  const bound = [];
  const sql = text
    .replace(/\$(\d+)/g, (_, index) => {
      const value = params[Number(index) - 1];
      if (value === undefined) bound.push(null);
      else if (typeof value === 'boolean') bound.push(value ? 1 : 0);
      else bound.push(value);
      return '?';
    })
    .replace(/\bNOW\(\)/gi, 'CURRENT_TIMESTAMP')
    .replace(/\bILIKE\b/gi, 'LIKE');
  return { sql, bound };
}

function runSqlite(text, params = []) {
  const { sql, bound } = translateForSqlite(text, params);
  const statement = sqliteDb.prepare(sql);
  const returnsRows = /^\s*(SELECT|WITH|PRAGMA)/i.test(sql) || /\bRETURNING\b/i.test(sql);
  if (returnsRows) {
    const rows = statement.all(...bound).map(normalizeRow);
    return { rows, rowCount: rows.length };
  }
  const info = statement.run(...bound);
  return { rows: [], rowCount: Number(info.changes) };
}

async function runPostgres(executor, text, params = []) {
  const res = await executor.query(text, params);
  const rows = (res.rows || []).map(normalizeRow);
  return { rows, rowCount: res.rowCount ?? rows.length };
}

function initSqlite({ seed }) {
  const { DatabaseSync } = require('node:sqlite');
  if (config.sqlitePath !== ':memory:') {
    fs.mkdirSync(path.dirname(config.sqlitePath), { recursive: true });
  }
  sqliteDb = new DatabaseSync(config.sqlitePath);
  activeEngine = 'sqlite';
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec(schemaForSqlite(readSqlFile('schema.sql')));

  const { rows } = runSqlite('SELECT COUNT(*) AS total FROM usuarios');
  if (seed && Number(rows[0].total) === 0) {
    sqliteDb.exec(seedForSqlite(readSqlFile('seed.sql')));
  }
}

async function initPostgres({ seed }) {
  pgPool = new Pool({
    host: config.db.host,
    port: config.db.port,
    database: config.db.name,
    user: config.db.user,
    password: config.db.password,
    ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: 3000,
    max: 10
  });
  const client = await pgPool.connect();
  try {
    await client.query(readSqlFile('schema.sql'));
    const total = await client.query('SELECT COUNT(*)::int AS total FROM usuarios');
    if (seed && total.rows[0].total === 0) {
      await client.query(readSqlFile('seed.sql'));
    }
  } finally {
    client.release();
  }
  activeEngine = 'postgres';
}

async function initDatabase(options = {}) {
  const seed = options.seed !== undefined ? options.seed : config.autoSeed;

  if (config.dbEngine === 'sqlite') {
    initSqlite({ seed });
    return activeEngine;
  }

  try {
    await initPostgres({ seed });
  } catch (err) {
    if (pgPool) {
      await pgPool.end().catch(() => {});
      pgPool = null;
    }
    // En produccion un fallo de PostgreSQL debe detener el arranque, nunca degradar a SQLite.
    if (config.dbEngine === 'postgres' || config.isProduction) {
      throw new Error(`No se pudo conectar con PostgreSQL: ${err.message}`);
    }
    console.warn(`[db] PostgreSQL no disponible (${err.message}). Se usa SQLite local.`);
    initSqlite({ seed });
  }
  return activeEngine;
}

async function query(text, params = []) {
  if (activeEngine === 'postgres') return runPostgres(pgPool, text, params);
  if (activeEngine === 'sqlite') return runSqlite(text, params);
  throw new Error('La base de datos no esta inicializada');
}

// Ejecuta fn con un contexto transaccional; revierte si fn lanza una excepcion.
async function withTransaction(fn) {
  if (activeEngine === 'postgres') {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn({ query: (text, params) => runPostgres(client, text, params) });
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  const run = sqliteTxQueue.then(async () => {
    sqliteDb.exec('BEGIN');
    try {
      const result = await fn({ query: async (text, params) => runSqlite(text, params) });
      sqliteDb.exec('COMMIT');
      return result;
    } catch (err) {
      sqliteDb.exec('ROLLBACK');
      throw err;
    }
  });
  sqliteTxQueue = run.catch(() => {});
  return run;
}

async function healthCheck() {
  const start = process.hrtime.bigint();
  await query('SELECT 1 AS ok');
  const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
  return { engine: activeEngine, latencyMs: Math.round(latencyMs * 100) / 100 };
}

async function closeDatabase() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  activeEngine = null;
}

async function resetForTests() {
  await closeDatabase();
  return initDatabase({ seed: true });
}

module.exports = {
  initDatabase,
  query,
  withTransaction,
  healthCheck,
  closeDatabase,
  resetForTests,
  getActiveEngine: () => activeEngine
};
