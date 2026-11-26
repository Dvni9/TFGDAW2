const request = require('supertest');
const openf1 = require('../src/services/openf1Service');
const { USER_EMAIL, buildApp, loginAs, bearer, stubClient } = require('./helpers');

describe('CRUD, validaciones Zod, exportacion CSV/PDF, seguridad leaderboard y docs', () => {
  let app;

  beforeEach(async () => {
    app = await buildApp();
  });

  it('expone /api/health y la especificacion OpenAPI en /api/docs.json sin exponer emails en leaderboard', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.dbEngine).toBe('sqlite');

    const docs = await request(app).get('/api/docs.json');
    expect(docs.status).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
    expect(Object.keys(docs.body.paths).length).toBeGreaterThanOrEqual(25);

    const lb = await request(app).get('/api/predictions/leaderboard');
    expect(lb.status).toBe(200);
    expect(lb.body.leaderboard.length).toBeGreaterThan(0);
    for (const row of lb.body.leaderboard) {
      expect(row.email).toBeUndefined();
      expect(row).toHaveProperty('accuracyPct');
    }
  });

  it('gestiona favoritos de pilotos y escuderias con reordenacion validada', async () => {
    const token = await loginAs(app, USER_EMAIL);

    const initial = await request(app).get('/api/paddock/favorites').set(bearer(token));
    expect(initial.status).toBe(200);
    const ids = initial.body.drivers.map((d) => d.driverId);
    expect(ids).toEqual(['sainz', 'leclerc', 'norris']);

    const reversed = [...ids].reverse();
    const reordered = await request(app)
      .put('/api/paddock/favorites/drivers/reorder')
      .set(bearer(token))
      .send({ driverIds: reversed });
    expect(reordered.status).toBe(200);
    expect(reordered.body.drivers.map((d) => d.driverId)).toEqual(reversed);

    const mismatch = await request(app)
      .put('/api/paddock/favorites/drivers/reorder')
      .set(bearer(token))
      .send({ driverIds: ['alonso'] });
    expect(mismatch.status).toBe(400);

    const toggleTeam = await request(app)
      .post('/api/paddock/favorites/constructor')
      .set(bearer(token))
      .send({ constructorId: 'mclaren' });
    expect(toggleTeam.status).toBe(200);
    expect(toggleTeam.body.action).toBe('added');
    expect(toggleTeam.body.constructors).toContain('mclaren');
  });

  it('ejecuta el CRUD completo de comparativas guardadas y valida esquemas Zod', async () => {
    const token = await loginAs(app, USER_EMAIL);

    const invalid = await request(app)
      .post('/api/comparisons')
      .set(bearer(token))
      .send({ titulo: '', temporada: 2025, gpRound: 1, sessionKey: 9693, driver1Id: '14', driver2Id: '14' });
    expect(invalid.status).toBe(400);
    expect(Array.isArray(invalid.body.details)).toBe(true);

    const created = await request(app)
      .post('/api/comparisons')
      .set(bearer(token))
      .send({
        titulo: 'Alonso vs Sainz Melbourne',
        temporada: 2025,
        gpRound: 1,
        sessionKey: 9693,
        driver1Id: '14',
        driver2Id: '55',
        notasAnalisis: 'Nota inicial'
      });
    expect(created.status).toBe(201);
    const compId = created.body.comparison.id;

    const patched = await request(app)
      .patch(`/api/comparisons/${compId}`)
      .set(bearer(token))
      .send({ notasAnalisis: 'Nota revisada tras stint 2' });
    expect(patched.status).toBe(200);
    expect(patched.body.comparison.notasAnalisis).toBe('Nota revisada tras stint 2');

    const deleted = await request(app).delete(`/api/comparisons/${compId}`).set(bearer(token));
    expect(deleted.status).toBe(200);

    const missing = await request(app).delete(`/api/comparisons/${compId}`).set(bearer(token));
    expect(missing.status).toBe(404);
  });

  it('calcula telemetria H2H real y exporta CSV UTF-8 y PDF valido', async () => {
    stubClient(openf1._client, async (cfg) => {
      const url = cfg.url;
      const params = cfg.params || {};
      if (url === '/sessions') {
        return [{
          session_key: 9693, meeting_key: 1254, session_name: 'Race', session_type: 'Race',
          country_name: 'Australia', country_code: 'AUS', circuit_short_name: 'Melbourne',
          location: 'Melbourne', date_start: '2025-03-16T04:00:00+00:00', date_end: '2025-03-16T06:00:00+00:00',
          year: 2025, is_cancelled: false
        }];
      }
      if (url === '/drivers') {
        return [
          { driver_number: 14, broadcast_name: 'F ALONSO', full_name: 'Fernando Alonso', name_acronym: 'ALO', team_name: 'Aston Martin', team_colour: '229971' },
          { driver_number: 55, broadcast_name: 'C SAINZ', full_name: 'Carlos Sainz', name_acronym: 'SAI', team_name: 'Williams', team_colour: '64C4FF' }
        ];
      }
      if (url === '/laps') {
        const offset = params.driver_number === 14 ? 0 : 0.25;
        return [1, 2, 3, 4, 5, 6].map((lap) => ({
          lap_number: lap,
          lap_duration: 82.1 + offset + lap * 0.05,
          duration_sector_1: 27.1 + offset,
          duration_sector_2: 24.5,
          duration_sector_3: 30.5 + lap * 0.05,
          st_speed: params.driver_number === 14 ? 318 : 315,
          is_pit_out_lap: false
        }));
      }
      if (url === '/stints') {
        return [
          { driver_number: 14, stint_number: 1, lap_start: 1, lap_end: 6, compound: 'MEDIUM', tyre_age_at_start: 0 },
          { driver_number: 55, stint_number: 1, lap_start: 1, lap_end: 6, compound: 'MEDIUM', tyre_age_at_start: 0 }
        ];
      }
      if (url === '/pit') {
        return [{ driver_number: 55, lap_number: 4, pit_duration: 21.4, stop_duration: 2.5 }];
      }
      if (url === '/weather') {
        return [{ date: '2025-03-16T04:10:00Z', track_temperature: 28.4, air_temperature: 19.2, humidity: 65, wind_speed: 3.1, rainfall: 0 }];
      }
      if (url === '/race_control') {
        return [];
      }
      return [];
    });

    const h2h = await request(app).get('/api/telemetry/sessions/9693/h2h?driver1=14&driver2=55');
    expect(h2h.status).toBe(200);
    expect(h2h.body.sectors).toHaveLength(3);
    expect(h2h.body.speedTrap.d1).toBe(318);
    expect(h2h.body.driver1.stints[0].degradationSecPerLap).toBeCloseTo(0.05, 2);

    const csvRes = await request(app).get('/api/telemetry/sessions/9693/h2h/export?driver1=14&driver2=55&format=csv');
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('PitWall');
    expect(csvRes.text).toContain('ALO #14');

    const pdfRes = await request(app)
      .get('/api/telemetry/sessions/9693/h2h/export?driver1=14&driver2=55&format=pdf')
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });
});
