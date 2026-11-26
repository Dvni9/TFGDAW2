const db = require('../db');

const L1_MAX_ENTRIES = 500;
const l1 = new Map();
const inflight = new Map();
const metrics = { hits: 0, misses: 0, staleServed: 0 };

class UpstreamError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'UpstreamError';
    this.status = 502;
    this.cause = cause;
  }
}

function storeL1(key, entry) {
  if (l1.has(key)) l1.delete(key);
  l1.set(key, entry);
  if (l1.size > L1_MAX_ENTRIES) {
    l1.delete(l1.keys().next().value);
  }
}

async function readL2(key) {
  const { rows } = await db.query(
    'SELECT payload_json, expires_at, updated_at FROM api_cache WHERE cache_key = $1',
    [key]
  );
  if (rows.length === 0) return null;
  return {
    data: JSON.parse(rows[0].payload_json),
    expiresAt: new Date(rows[0].expires_at).getTime(),
    updatedAt: rows[0].updated_at
  };
}

async function writeL2(key, data, expiresAtIso) {
  await db.query(
    `INSERT INTO api_cache (cache_key, payload_json, expires_at, updated_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT (cache_key) DO UPDATE
     SET payload_json = $2, expires_at = $3, updated_at = CURRENT_TIMESTAMP`,
    [key, JSON.stringify(data), expiresAtIso]
  );
}

function buildResult(entry, stale) {
  return {
    data: entry.data,
    meta: { cached: true, stale, updatedAt: entry.updatedAt }
  };
}

// Cache-Aside en dos niveles. Si el origen falla y existe cualquier copia previa, aunque haya caducado,
// se sirve marcada como stale para que la interfaz pueda avisar al usuario.
async function getOrFetch(key, ttlSeconds, fetcher) {
  const now = Date.now();

  const memory = l1.get(key);
  if (memory && memory.expiresAt > now) {
    metrics.hits += 1;
    return buildResult(memory, false);
  }

  let persisted = null;
  try {
    persisted = await readL2(key);
  } catch (err) {
    console.error('[cache] lectura en base de datos fallida:', err.message);
  }
  if (persisted && persisted.expiresAt > now) {
    storeL1(key, persisted);
    metrics.hits += 1;
    return buildResult(persisted, false);
  }

  metrics.misses += 1;

  if (inflight.has(key)) return inflight.get(key);

  const task = (async () => {
    try {
      const data = await fetcher();
      const expiresAt = Date.now() + ttlSeconds * 1000;
      const updatedAt = new Date().toISOString();
      storeL1(key, { data, expiresAt, updatedAt });
      try {
        await writeL2(key, data, new Date(expiresAt).toISOString());
      } catch (err) {
        console.error('[cache] escritura en base de datos fallida:', err.message);
      }
      return { data, meta: { cached: false, stale: false, updatedAt } };
    } catch (err) {
      const fallback = memory || persisted;
      if (fallback) {
        metrics.staleServed += 1;
        return buildResult(fallback, true);
      }
      throw err instanceof UpstreamError ? err : new UpstreamError(`Origen externo no disponible: ${err.message}`, err);
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}

async function purgeCache(prefix = '') {
  let removedMemory = 0;
  for (const key of [...l1.keys()]) {
    if (key.startsWith(prefix)) {
      l1.delete(key);
      removedMemory += 1;
    }
  }
  const { rowCount } = await db.query(
    'DELETE FROM api_cache WHERE substr(cache_key, 1, $1) = $2',
    [prefix.length, prefix]
  );
  return { removedMemory, removedPersisted: rowCount };
}

async function getStats() {
  const { rows } = await db.query('SELECT COUNT(*) AS total FROM api_cache');
  const lookups = metrics.hits + metrics.misses;
  return {
    hits: metrics.hits,
    misses: metrics.misses,
    staleServed: metrics.staleServed,
    hitRatio: lookups === 0 ? 0 : Math.round((metrics.hits / lookups) * 1000) / 1000,
    memoryEntries: l1.size,
    persistedEntries: Number(rows[0].total)
  };
}

function mergeMeta(...metas) {
  const valid = metas.filter(Boolean);
  const updated = valid.map((m) => m.updatedAt).filter(Boolean).sort();
  return {
    cached: valid.length > 0 && valid.every((m) => m.cached),
    stale: valid.some((m) => m.stale),
    updatedAt: updated[0] || null
  };
}

function clearMemory() {
  l1.clear();
  inflight.clear();
  metrics.hits = 0;
  metrics.misses = 0;
  metrics.staleServed = 0;
}

module.exports = { getOrFetch, purgeCache, getStats, mergeMeta, clearMemory, UpstreamError };
