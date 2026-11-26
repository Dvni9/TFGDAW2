const axios = require('axios');
const config = require('../config/env');
const cache = require('./cacheService');

const HOUR = 3600;
const DAY = 24 * HOUR;

const client = axios.create({
  baseURL: config.jolpicaBaseUrl,
  timeout: 10000,
  headers: { 'User-Agent': config.userAgent, Accept: 'application/json' }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, params = {}) {
  try {
    const res = await client.get(path, { params });
    return res.data;
  } catch (err) {
    // Jolpica limita las rafagas: un unico reintento tras una pausa corta.
    if (err.response && err.response.status === 429) {
      await sleep(700);
      const res = await client.get(path, { params });
      return res.data;
    }
    throw err;
  }
}

function isClosedSeason(season) {
  return Number(season) < new Date().getFullYear();
}

function seasonTtl(season) {
  return isClosedSeason(season) ? 7 * DAY : 2 * HOUR;
}

function toUtcIso(date, time) {
  if (!date) return null;
  return `${date}T${time || '00:00:00Z'}`;
}

function formatRace(race) {
  const qualifying = race.Qualifying || null;
  const sprintQualifying = race.SprintQualifying || race.SprintShootout || null;
  const sprint = race.Sprint || null;
  const startUtc = toUtcIso(race.date, race.time);
  const firstQualifyingStart = [qualifying, sprintQualifying]
    .filter(Boolean)
    .map((s) => toUtcIso(s.date, s.time))
    .sort()[0] || null;

  return {
    round: parseInt(race.round, 10),
    raceName: race.raceName,
    circuitId: race.Circuit.circuitId,
    circuitName: race.Circuit.circuitName,
    locality: race.Circuit.Location.locality,
    country: race.Circuit.Location.country,
    date: race.date,
    time: race.time || null,
    startUtc,
    qualifyingStartUtc: qualifying ? toUtcIso(qualifying.date, qualifying.time) : null,
    sprintStartUtc: sprint ? toUtcIso(sprint.date, sprint.time) : null,
    // La porra se cierra con la primera sesion de clasificacion del fin de semana.
    lockAtUtc: firstQualifyingStart,
    hasSprint: Boolean(sprint)
  };
}

async function getDriverStandings(season) {
  return cache.getOrFetch(`jolpica:driverStandings:${season}`, seasonTtl(season), async () => {
    const body = await request(`/${season}/driverStandings.json`, { limit: 100 });
    const list = body?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings || [];
    return list.map((item) => {
      const teams = item.Constructors || [];
      const team = teams[teams.length - 1];
      return {
        position: parseInt(item.position, 10),
        points: parseFloat(item.points),
        wins: parseInt(item.wins, 10),
        driverId: item.Driver.driverId,
        code: item.Driver.code || item.Driver.familyName.slice(0, 3).toUpperCase(),
        permanentNumber: item.Driver.permanentNumber || null,
        fullName: `${item.Driver.givenName} ${item.Driver.familyName}`,
        nationality: item.Driver.nationality,
        constructorId: team ? team.constructorId : null,
        constructorName: team ? team.name : null
      };
    });
  });
}

async function getConstructorStandings(season) {
  return cache.getOrFetch(`jolpica:constructorStandings:${season}`, seasonTtl(season), async () => {
    const body = await request(`/${season}/constructorStandings.json`, { limit: 100 });
    const list = body?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings || [];
    return list.map((item) => ({
      position: parseInt(item.position, 10),
      points: parseFloat(item.points),
      wins: parseInt(item.wins, 10),
      constructorId: item.Constructor.constructorId,
      name: item.Constructor.name,
      nationality: item.Constructor.nationality
    }));
  });
}

async function getSeasonRaces(season) {
  return cache.getOrFetch(`jolpica:races:${season}`, seasonTtl(season), async () => {
    const body = await request(`/${season}.json`, { limit: 100 });
    return (body?.MRData?.RaceTable?.Races || []).map(formatRace);
  });
}

function formatResults(race) {
  const results = (race.Results || []).map((r) => ({
    position: parseInt(r.position, 10),
    points: parseFloat(r.points),
    driverId: r.Driver.driverId,
    code: r.Driver.code || null,
    fullName: `${r.Driver.givenName} ${r.Driver.familyName}`,
    constructorId: r.Constructor.constructorId,
    constructorName: r.Constructor.name,
    grid: parseInt(r.grid, 10),
    laps: parseInt(r.laps, 10),
    status: r.status,
    time: r.Time?.time || r.status,
    fastestLap: r.FastestLap
      ? { rank: parseInt(r.FastestLap.rank, 10), lap: parseInt(r.FastestLap.lap, 10), time: r.FastestLap.Time?.time || null }
      : null
  }));
  const fastest = results.find((r) => r.fastestLap && r.fastestLap.rank === 1);
  return {
    season: parseInt(race.season, 10),
    round: parseInt(race.round, 10),
    raceName: race.raceName,
    date: race.date,
    circuitName: race.Circuit?.circuitName || null,
    fastestLapDriverId: fastest ? fastest.driverId : null,
    results
  };
}

async function getRaceResults(season, round) {
  const ttl = isClosedSeason(season) && round !== 'last' ? 7 * DAY : 30 * 60;
  return cache.getOrFetch(`jolpica:results:${season}:${round}`, ttl, async () => {
    const body = await request(`/${season}/${round}/results.json`, { limit: 100 });
    const race = body?.MRData?.RaceTable?.Races?.[0];
    return race ? formatResults(race) : null;
  });
}

async function getQualifyingResults(season, round) {
  const ttl = isClosedSeason(season) ? 7 * DAY : 30 * 60;
  return cache.getOrFetch(`jolpica:qualifying:${season}:${round}`, ttl, async () => {
    const body = await request(`/${season}/${round}/qualifying.json`, { limit: 100 });
    const race = body?.MRData?.RaceTable?.Races?.[0];
    if (!race) return null;
    return {
      season: parseInt(race.season, 10),
      round: parseInt(race.round, 10),
      raceName: race.raceName,
      date: race.date,
      results: (race.QualifyingResults || []).map((r) => ({
        position: parseInt(r.position, 10),
        driverId: r.Driver.driverId,
        code: r.Driver.code || null,
        fullName: `${r.Driver.givenName} ${r.Driver.familyName}`,
        constructorId: r.Constructor.constructorId,
        constructorName: r.Constructor.name,
        q1: r.Q1 || null,
        q2: r.Q2 || null,
        q3: r.Q3 || null
      }))
    };
  });
}

// Recorre todas las paginas de un listado (la API pagina por filas de resultado, no por carrera)
// y agrupa las filas por ronda.
async function fetchAllRaces(season, resource, rowsKey) {
  const limit = 100;
  const byRound = new Map();
  let offset = 0;
  let total = Infinity;
  while (offset < total) {
    const body = await request(`/${season}/${resource}.json`, { limit, offset });
    total = parseInt(body?.MRData?.total || '0', 10);
    for (const race of body?.MRData?.RaceTable?.Races || []) {
      const round = parseInt(race.round, 10);
      if (!byRound.has(round)) byRound.set(round, { round, raceName: race.raceName, rows: [] });
      byRound.get(round).rows.push(...(race[rowsKey] || []));
    }
    offset += limit;
  }
  return byRound;
}

// Los puntos del campeonato suman carrera y sprint; Jolpica los publica en recursos distintos.
async function getChampionshipProgression(season) {
  return cache.getOrFetch(`jolpica:progression:${season}`, seasonTtl(season), async () => {
    const races = await fetchAllRaces(season, 'results', 'Results');
    const sprints = await fetchAllRaces(season, 'sprint', 'SprintResults');

    const rounds = [...races.keys()].sort((a, b) => a - b);
    const drivers = new Map();
    const constructors = new Map();

    const ensureDriver = (row) => {
      if (!drivers.has(row.Driver.driverId)) {
        drivers.set(row.Driver.driverId, {
          driverId: row.Driver.driverId,
          code: row.Driver.code || row.Driver.familyName.slice(0, 3).toUpperCase(),
          fullName: `${row.Driver.givenName} ${row.Driver.familyName}`,
          constructorId: row.Constructor.constructorId,
          perRound: new Map()
        });
      }
      const entry = drivers.get(row.Driver.driverId);
      entry.constructorId = row.Constructor.constructorId;
      return entry;
    };
    const ensureConstructor = (row) => {
      if (!constructors.has(row.Constructor.constructorId)) {
        constructors.set(row.Constructor.constructorId, {
          constructorId: row.Constructor.constructorId,
          name: row.Constructor.name,
          perRound: new Map()
        });
      }
      return constructors.get(row.Constructor.constructorId);
    };
    const add = (map, round, points) => map.set(round, (map.get(round) || 0) + points);

    for (const source of [races, sprints]) {
      for (const [round, race] of source) {
        for (const row of race.rows) {
          const points = parseFloat(row.points);
          add(ensureDriver(row).perRound, round, points);
          add(ensureConstructor(row).perRound, round, points);
        }
      }
    }

    const cumulative = (perRound) => {
      let acc = 0;
      return rounds.map((round) => {
        acc += perRound.get(round) || 0;
        return acc;
      });
    };

    return {
      season: Number(season),
      rounds: rounds.map((round) => ({ round, raceName: races.get(round).raceName })),
      drivers: [...drivers.values()]
        .map((d) => ({ driverId: d.driverId, code: d.code, fullName: d.fullName, constructorId: d.constructorId, points: cumulative(d.perRound) }))
        .sort((a, b) => b.points[b.points.length - 1] - a.points[a.points.length - 1]),
      constructors: [...constructors.values()]
        .map((c) => ({ constructorId: c.constructorId, name: c.name, points: cumulative(c.perRound) }))
        .sort((a, b) => b.points[b.points.length - 1] - a.points[a.points.length - 1])
    };
  });
}

async function ping() {
  const start = Date.now();
  await request('/current.json', { limit: 1 });
  return { latencyMs: Date.now() - start };
}

module.exports = {
  getDriverStandings,
  getConstructorStandings,
  getSeasonRaces,
  getRaceResults,
  getQualifyingResults,
  getChampionshipProgression,
  ping,
  // Expuesto para las pruebas: permite sustituir el adaptador HTTP.
  _client: client
};
