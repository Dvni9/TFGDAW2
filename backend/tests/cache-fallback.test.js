const request = require('supertest');
const db = require('../src/db');
const cache = require('../src/services/cacheService');
const { ADMIN_EMAIL, buildApp, loginAs, bearer, failingStatus } = require('./helpers');

describe('Servicio Cache-Aside y fallback ante caidas externas', () => {
  let app;

  beforeEach(async () => {
    app = await buildApp();
  });

  it('sirve desde L1, recupera desde L2 tras limpiar memoria y devuelve stale si falla el origen', async () => {
    let calls = 0;
    const first = await cache.getOrFetch('test:standings:2026', 60, async () => {
      calls += 1;
      return [{ position: 1, driverId: 'norris' }];
    });
    expect(first.meta.cached).toBe(false);
    expect(first.meta.stale).toBe(false);
    expect(calls).toBe(1);

    const fromL1 = await cache.getOrFetch('test:standings:2026', 60, async () => {
      calls += 1;
      return [];
    });
    expect(fromL1.meta.cached).toBe(true);
    expect(fromL1.meta.stale).toBe(false);
    expect(calls).toBe(1);

    cache.clearMemory();

    const fromL2 = await cache.getOrFetch('test:standings:2026', 60, async () => {
      calls += 1;
      return [];
    });
    expect(fromL2.meta.cached).toBe(true);
    expect(fromL2.meta.stale).toBe(false);
    expect(fromL2.data[0].driverId).toBe('norris');
    expect(calls).toBe(1);

    await db.query("UPDATE api_cache SET expires_at = '2000-01-01T00:00:00Z' WHERE cache_key = 'test:standings:2026'");
    cache.clearMemory();

    const staleFallback = await cache.getOrFetch('test:standings:2026', 60, async () => {
      throw failingStatus(429);
    });
    expect(staleFallback.meta.cached).toBe(true);
    expect(staleFallback.meta.stale).toBe(true);
    expect(staleFallback.data[0].driverId).toBe('norris');

    await expect(
      cache.getOrFetch('test:inexistente', 60, async () => {
        throw failingStatus(503);
      })
    ).rejects.toThrow(cache.UpstreamError);
  });

  it('permite purgar cache por prefijo o completa desde el panel admin', async () => {
    await cache.getOrFetch('openf1:sessions:2026', 300, async () => [{ sessionKey: 11234 }]);
    await cache.getOrFetch('jolpica:races:2026', 300, async () => [{ round: 1 }]);

    const adminToken = await loginAs(app, ADMIN_EMAIL);

    const purgePrefix = await request(app)
      .delete('/api/admin/cache?prefix=openf1:')
      .set(bearer(adminToken));
    expect(purgePrefix.status).toBe(200);
    expect(purgePrefix.body.removedPersisted).toBe(1);

    const statsAfterPrefix = await cache.getStats();
    expect(statsAfterPrefix.persistedEntries).toBe(1);

    const purgeAll = await request(app)
      .delete('/api/admin/cache')
      .set(bearer(adminToken));
    expect(purgeAll.status).toBe(200);
    expect(purgeAll.body.removedPersisted).toBe(1);
  });
});
