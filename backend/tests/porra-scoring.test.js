const request = require('supertest');
const db = require('../src/db');
const jolpica = require('../src/services/jolpicaService');
const scoring = require('../src/services/porraScoringService');
const { ADMIN_EMAIL, USER_EMAIL, buildApp, loginAs, bearer, stubClient } = require('./helpers');

describe('Logica de puntuacion, bloqueo horario y evaluacion de Porra', () => {
  let app;

  beforeEach(async () => {
    app = await buildApp();
  });

  it('calcula puntuaciones exactas, pilotos fuera de posicion y bonus de vuelta rapida', () => {
    const official = {
      podium: ['norris', 'max_verstappen', 'russell'],
      fastestLapDriverId: 'norris'
    };

    const fullHit = scoring.calculatePredictionScore(
      { p1DriverId: 'norris', p2DriverId: 'max_verstappen', p3DriverId: 'russell', fastestLapDriverId: 'norris' },
      official
    );
    expect(fullHit.totalPoints).toBe(25 + 18 + 15 + 5);
    expect(fullHit.exactHits).toBe(3);

    const swapped = scoring.calculatePredictionScore(
      { p1DriverId: 'max_verstappen', p2DriverId: 'russell', p3DriverId: 'norris', fastestLapDriverId: 'leclerc' },
      official
    );
    expect(swapped.totalPoints).toBe(8 + 8 + 8);
    expect(swapped.exactHits).toBe(0);

    const partial = scoring.calculatePredictionScore(
      { p1DriverId: 'norris', p2DriverId: 'leclerc', p3DriverId: 'hamilton', fastestLapDriverId: 'norris' },
      official
    );
    expect(partial.totalPoints).toBe(25 + 5);
    expect(partial.exactHits).toBe(1);
  });

  it('evalua bloqueo horario segun la sesion de clasificacion o 24h antes de la carrera', () => {
    const futureRace = { startUtc: '2099-06-07T13:00:00Z', lockAtUtc: '2099-06-06T14:00:00Z' };
    const pastRace = { startUtc: '2024-03-02T15:00:00Z', lockAtUtc: '2024-03-01T16:00:00Z' };
    const noQualyRace = { startUtc: '2026-06-14T13:00:00Z', lockAtUtc: null };

    expect(scoring.isPredictionLocked(futureRace, new Date('2026-11-26T12:00:00Z'))).toBe(false);
    expect(scoring.isPredictionLocked(pastRace, new Date('2026-11-26T12:00:00Z'))).toBe(true);
    expect(scoring.isPredictionLocked(noQualyRace, new Date('2026-06-13T12:59:59Z'))).toBe(false);
    expect(scoring.isPredictionLocked(noQualyRace, new Date('2026-06-13T13:00:00Z'))).toBe(true);
  });

  it('valida pilotos duplicados, bloquea GPs pasados, permite GPs abiertos y evalua desde admin', async () => {
    stubClient(jolpica._client, async (cfg) => {
      if (cfg.url.includes('/2026.json')) {
        return {
          MRData: {
            RaceTable: {
              Races: [
                {
                  round: '1',
                  raceName: 'Australian Grand Prix',
                  date: '2026-03-08',
                  time: '04:00:00Z',
                  Qualifying: { date: '2026-03-07', time: '05:00:00Z' },
                  Circuit: { circuitId: 'albert_park', circuitName: 'Albert Park', Location: { locality: 'Melbourne', country: 'Australia' } }
                },
                {
                  round: '22',
                  raceName: 'Abu Dhabi Grand Prix',
                  date: '2099-12-06',
                  time: '13:00:00Z',
                  Qualifying: { date: '2099-12-05', time: '14:00:00Z' },
                  Circuit: { circuitId: 'yas_marina', circuitName: 'Yas Marina Circuit', Location: { locality: 'Abu Dhabi', country: 'UAE' } }
                }
              ]
            }
          }
        };
      }
      if (cfg.url.includes('/2026/driverStandings.json')) {
        return {
          MRData: {
            StandingsTable: {
              StandingsLists: [
                {
                  DriverStandings: [
                    { position: '1', points: '250', wins: '5', Driver: { driverId: 'norris', code: 'NOR', givenName: 'Lando', familyName: 'Norris', nationality: 'British' }, Constructors: [{ constructorId: 'mclaren', name: 'McLaren' }] },
                    { position: '2', points: '240', wins: '4', Driver: { driverId: 'leclerc', code: 'LEC', givenName: 'Charles', familyName: 'Leclerc', nationality: 'Monegasque' }, Constructors: [{ constructorId: 'ferrari', name: 'Ferrari' }] },
                    { position: '3', points: '220', wins: '3', Driver: { driverId: 'alonso', code: 'ALO', givenName: 'Fernando', familyName: 'Alonso', nationality: 'Spanish' }, Constructors: [{ constructorId: 'aston_martin', name: 'Aston Martin' }] }
                  ]
                }
              ]
            }
          }
        };
      }
      if (cfg.url.includes('/2026/22/results.json')) {
        return {
          MRData: {
            RaceTable: {
              Races: [
                {
                  season: '2026',
                  round: '22',
                  raceName: 'Abu Dhabi Grand Prix',
                  date: '2099-12-06',
                  Circuit: { circuitName: 'Yas Marina Circuit' },
                  Results: [
                    { position: '1', points: '25', grid: '1', laps: '58', status: 'Finished', Driver: { driverId: 'norris', code: 'NOR', givenName: 'Lando', familyName: 'Norris' }, Constructor: { constructorId: 'mclaren', name: 'McLaren' }, FastestLap: { rank: '1', lap: '50', Time: { time: '1:25.100' } } },
                    { position: '2', points: '18', grid: '2', laps: '58', status: 'Finished', Driver: { driverId: 'leclerc', code: 'LEC', givenName: 'Charles', familyName: 'Leclerc' }, Constructor: { constructorId: 'ferrari', name: 'Ferrari' } },
                    { position: '3', points: '15', grid: '3', laps: '58', status: 'Finished', Driver: { driverId: 'alonso', code: 'ALO', givenName: 'Fernando', familyName: 'Alonso' }, Constructor: { constructorId: 'aston_martin', name: 'Aston Martin' } }
                  ]
                }
              ]
            }
          }
        };
      }
      return {};
    });

    const userToken = await loginAs(app, USER_EMAIL);
    const adminToken = await loginAs(app, ADMIN_EMAIL);

    const dup = await request(app)
      .post('/api/predictions')
      .set(bearer(userToken))
      .send({ temporada: 2026, gpRound: 22, p1DriverId: 'norris', p2DriverId: 'norris', p3DriverId: 'alonso' });
    expect(dup.status).toBe(400);

    const locked = await request(app)
      .post('/api/predictions')
      .set(bearer(userToken))
      .send({ temporada: 2026, gpRound: 1, p1DriverId: 'norris', p2DriverId: 'leclerc', p3DriverId: 'alonso' });
    expect(locked.status).toBe(403);

    const created = await request(app)
      .post('/api/predictions')
      .set(bearer(userToken))
      .send({
        temporada: 2026,
        gpRound: 22,
        p1DriverId: 'norris',
        p2DriverId: 'leclerc',
        p3DriverId: 'alonso',
        vueltaRapidaDriverId: 'norris'
      });
    expect(created.status).toBe(201);
    expect(created.body.prediction.status).toBe('PENDIENTE');

    const evalRes = await request(app)
      .post('/api/admin/porra/evaluate')
      .set(bearer(adminToken))
      .send({ temporada: 2026, gpRound: 22 });
    expect(evalRes.status).toBe(200);
    expect(evalRes.body.evaluated).toBe(1);
    expect(evalRes.body.results[0].points).toBe(63);

    const afterEval = await request(app)
      .post('/api/predictions')
      .set(bearer(userToken))
      .send({ temporada: 2026, gpRound: 22, p1DriverId: 'alonso', p2DriverId: 'leclerc', p3DriverId: 'norris' });
    expect(afterEval.status).toBe(409);

    const checkDb = await db.query('SELECT estado, puntos_obtenidos FROM predicciones_podio WHERE temporada = 2026 AND gp_round = 22');
    expect(checkDb.rows[0].estado).toBe('EVALUADA');
    expect(checkDb.rows[0].puntos_obtenidos).toBe(63);
  });
});
