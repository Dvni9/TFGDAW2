const axios = require('axios');
const config = require('../config/env');
const cache = require('./cacheService');

const MINUTE = 60;
const HOUR = 3600;
const DAY = 24 * HOUR;
// OpenF1 publica 3 peticiones por segundo y 30 por minuto: se serializan con una separacion minima.
const MIN_GAP_MS = parseInt(process.env.OPENF1_MIN_GAP_MS || '350', 10);
const OUTLIER_FACTOR = 1.07;
const MIN_LAPS_FOR_DEGRADATION = 5;
const PARITY_THRESHOLD_S = 0.1;
const SESSION_NAMES = [
  'Race', 'Qualifying', 'Sprint', 'Sprint Qualifying', 'Sprint Shootout',
  'Practice 1', 'Practice 2', 'Practice 3'
];

const client = axios.create({
  baseURL: config.openf1BaseUrl,
  timeout: 15000,
  headers: { 'User-Agent': config.userAgent, Accept: 'application/json' }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let queue = Promise.resolve();
let lastStart = 0;

function schedule(task) {
  const run = queue.then(async () => {
    const wait = Math.max(0, lastStart + MIN_GAP_MS - Date.now());
    if (wait > 0) await sleep(wait);
    lastStart = Date.now();
    return task();
  });
  queue = run.catch(() => {});
  return run;
}

async function fetchRows(path, params) {
  return schedule(async () => {
    const attempt = async () => {
      try {
        const res = await client.get(path, { params });
        return Array.isArray(res.data) ? res.data : [];
      } catch (err) {
        // OpenF1 responde 404 cuando la consulta no tiene resultados.
        if (err.response && err.response.status === 404) return [];
        throw err;
      }
    };
    try {
      return await attempt();
    } catch (err) {
      if (err.response && err.response.status === 429) {
        await sleep(700);
        return attempt();
      }
      throw err;
    }
  });
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function round3(value) {
  return value === null || value === undefined ? null : Math.round(value * 1000) / 1000;
}

function linearSlope(points) {
  const n = points.length;
  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - meanX) * (p.y - meanY);
    den += (p.x - meanX) ** 2;
  }
  return den === 0 ? null : num / den;
}

function dataTtl(sessionInfo) {
  if (!sessionInfo) return 10 * MINUTE;
  const ageMs = Date.now() - new Date(sessionInfo.dateStart).getTime();
  return ageMs > 3 * DAY * 1000 ? 7 * DAY : 10 * MINUTE;
}

function mapSession(s) {
  return {
    sessionKey: s.session_key,
    meetingKey: s.meeting_key,
    sessionName: s.session_name,
    sessionType: s.session_type,
    countryName: s.country_name,
    countryCode: s.country_code,
    circuitShortName: s.circuit_short_name,
    location: s.location,
    dateStart: s.date_start,
    dateEnd: s.date_end,
    year: s.year,
    isCancelled: Boolean(s.is_cancelled)
  };
}

async function getSessionInfo(sessionKey) {
  return cache.getOrFetch(`openf1:session:${sessionKey}`, HOUR, async () => {
    const rows = await fetchRows('/sessions', { session_key: sessionKey });
    return rows.length ? mapSession(rows[0]) : null;
  });
}

async function sessionTtl(sessionKey) {
  const { data } = await getSessionInfo(sessionKey);
  return dataTtl(data);
}

async function getSessions(year, sessionName = null) {
  const ttl = Number(year) === new Date().getFullYear() ? HOUR : 7 * DAY;
  const result = await cache.getOrFetch(`openf1:sessions:${year}`, ttl, async () => {
    const rows = await fetchRows('/sessions', { year });
    return rows
      .map(mapSession)
      .filter((s) => !s.isCancelled && SESSION_NAMES.includes(s.sessionName))
      .sort((a, b) => new Date(a.dateStart) - new Date(b.dateStart));
  });
  if (!sessionName) return result;
  const wanted = sessionName.toLowerCase();
  const filtered = result.data.filter((s) =>
    wanted === 'practice' ? s.sessionName.startsWith('Practice') : s.sessionName.toLowerCase() === wanted
  );
  return { data: filtered, meta: result.meta };
}

async function getDrivers(sessionKey) {
  const ttl = await sessionTtl(sessionKey);
  return cache.getOrFetch(`openf1:drivers:${sessionKey}`, ttl, async () => {
    const rows = await fetchRows('/drivers', { session_key: sessionKey });
    return rows
      .map((d) => ({
        driverNumber: d.driver_number,
        broadcastName: d.broadcast_name,
        fullName: d.full_name,
        nameAcronym: d.name_acronym,
        teamName: d.team_name,
        teamColour: d.team_colour ? `#${d.team_colour}` : null,
        headshotUrl: d.headshot_url || null
      }))
      .sort((a, b) => a.driverNumber - b.driverNumber);
  });
}

async function getLaps(sessionKey, driverNumber) {
  const ttl = await sessionTtl(sessionKey);
  return cache.getOrFetch(`openf1:laps:${sessionKey}:${driverNumber}`, ttl, async () => {
    const rows = await fetchRows('/laps', { session_key: sessionKey, driver_number: driverNumber });
    return rows
      .map((l) => ({
        lapNumber: l.lap_number,
        lapDuration: l.lap_duration > 0 ? l.lap_duration : null,
        sector1: l.duration_sector_1 > 0 ? l.duration_sector_1 : null,
        sector2: l.duration_sector_2 > 0 ? l.duration_sector_2 : null,
        sector3: l.duration_sector_3 > 0 ? l.duration_sector_3 : null,
        i1Speed: l.i1_speed || null,
        i2Speed: l.i2_speed || null,
        stSpeed: l.st_speed || null,
        isPitOutLap: Boolean(l.is_pit_out_lap)
      }))
      .sort((a, b) => a.lapNumber - b.lapNumber);
  });
}

async function getAllStints(sessionKey) {
  const ttl = await sessionTtl(sessionKey);
  return cache.getOrFetch(`openf1:stints:${sessionKey}`, ttl, async () => {
    const rows = await fetchRows('/stints', { session_key: sessionKey });
    return rows
      .map((s) => ({
        driverNumber: s.driver_number,
        stintNumber: s.stint_number,
        lapStart: s.lap_start,
        lapEnd: s.lap_end,
        compound: (s.compound || 'UNKNOWN').toUpperCase(),
        tyreAgeAtStart: s.tyre_age_at_start || 0
      }))
      .sort((a, b) => a.driverNumber - b.driverNumber || a.stintNumber - b.stintNumber);
  });
}

async function getAllPits(sessionKey) {
  const ttl = await sessionTtl(sessionKey);
  return cache.getOrFetch(`openf1:pits:${sessionKey}`, ttl, async () => {
    const rows = await fetchRows('/pit', { session_key: sessionKey });
    return rows.map((p) => ({
      driverNumber: p.driver_number,
      lapNumber: p.lap_number,
      pitDuration: p.pit_duration || p.lane_duration || null,
      stopDuration: p.stop_duration || null
    }));
  });
}

async function getRaceControl(sessionKey) {
  const ttl = await sessionTtl(sessionKey);
  return cache.getOrFetch(`openf1:raceControl:${sessionKey}`, ttl, async () => {
    const rows = await fetchRows('/race_control', { session_key: sessionKey });
    const sorted = rows.sort((a, b) => new Date(a.date) - new Date(b.date));

    const neutralizedRanges = [];
    let open = null;
    for (const row of sorted) {
      if (row.category !== 'SafetyCar' || row.lap_number == null) continue;
      const message = String(row.message || '').toUpperCase();
      const type = message.includes('VIRTUAL') ? 'VSC' : 'SC';
      if (message.includes('DEPLOYED') && !open) {
        open = { type, startLap: row.lap_number };
      } else if (open && (message.includes('IN THIS LAP') || message.includes('ENDING') || message.includes('ENDED'))) {
        neutralizedRanges.push({ type: open.type, startLap: open.startLap, endLap: row.lap_number });
        open = null;
      }
    }
    if (open) neutralizedRanges.push({ type: open.type, startLap: open.startLap, endLap: null });

    for (const row of sorted) {
      if (row.flag === 'RED' && row.lap_number != null) {
        neutralizedRanges.push({ type: 'RED', startLap: row.lap_number, endLap: row.lap_number });
      }
    }

    const relevantFlags = ['YELLOW', 'DOUBLE YELLOW', 'RED', 'CHEQUERED'];
    const events = sorted
      .filter((r) => r.category === 'SafetyCar' || relevantFlags.includes(r.flag))
      .map((r) => ({
        date: r.date,
        lapNumber: r.lap_number,
        category: r.category,
        flag: r.flag,
        scope: r.scope,
        driverNumber: r.driver_number,
        message: r.message
      }))
      .slice(0, 120);

    return { events, neutralizedRanges };
  });
}

function isNeutralLap(ranges, lap) {
  return ranges.some((r) => lap >= r.startLap && (r.endLap === null || lap <= r.endLap));
}

async function getWeather(sessionKey) {
  const ttl = await sessionTtl(sessionKey);
  return cache.getOrFetch(`openf1:weather:${sessionKey}`, ttl, async () => {
    const rows = await fetchRows('/weather', { session_key: sessionKey });
    if (rows.length === 0) return null;

    const stat = (field) => {
      const values = rows.map((r) => r[field]).filter((v) => typeof v === 'number');
      if (values.length === 0) return null;
      const sum = values.reduce((a, b) => a + b, 0);
      return {
        min: round3(Math.min(...values)),
        avg: round3(sum / values.length),
        max: round3(Math.max(...values))
      };
    };

    const rainySamples = rows.filter((r) => r.rainfall > 0).length;
    const step = Math.max(1, Math.ceil(rows.length / 60));
    return {
      samples: rows.length,
      trackTemperature: stat('track_temperature'),
      airTemperature: stat('air_temperature'),
      humidity: stat('humidity'),
      windSpeed: stat('wind_speed'),
      rainfall: rainySamples > 0,
      rainfallPct: Math.round((rainySamples / rows.length) * 1000) / 10,
      series: rows
        .filter((_, i) => i % step === 0)
        .map((r) => ({
          date: r.date,
          trackTemperature: r.track_temperature,
          airTemperature: r.air_temperature,
          humidity: r.humidity,
          rainfall: r.rainfall
        }))
    };
  });
}

// Pendiente bruta del tiempo por vuelta dentro de cada stint (sin correccion por combustible).
function enrichStints(stints, laps, neutralRanges) {
  const lapsByNumber = new Map(laps.map((l) => [l.lapNumber, l]));
  return stints.map((stint) => {
    const end = stint.lapEnd ?? Math.max(...laps.map((l) => l.lapNumber), stint.lapStart);
    const candidates = [];
    for (let n = stint.lapStart; n <= end; n++) {
      const lap = lapsByNumber.get(n);
      if (!lap || !lap.lapDuration || lap.isPitOutLap || isNeutralLap(neutralRanges, n)) continue;
      candidates.push({ x: n, y: lap.lapDuration });
    }
    const med = median(candidates.map((c) => c.y));
    const clean = med === null ? [] : candidates.filter((c) => c.y <= med * OUTLIER_FACTOR);
    const slope = clean.length >= MIN_LAPS_FOR_DEGRADATION ? linearSlope(clean) : null;
    return {
      ...stint,
      lapEnd: stint.lapEnd ?? end,
      lapCount: end - stint.lapStart + 1,
      cleanLaps: clean.length,
      avgLapDuration: clean.length ? round3(clean.reduce((s, c) => s + c.y, 0) / clean.length) : null,
      degradationSecPerLap: slope === null ? null : round3(slope)
    };
  });
}

async function getStints(sessionKey, driverNumber = null) {
  const all = await getAllStints(sessionKey);
  if (!driverNumber) return all;
  const own = all.data.filter((s) => s.driverNumber === driverNumber);
  const [laps, control] = await Promise.all([getLaps(sessionKey, driverNumber), getRaceControl(sessionKey)]);
  return {
    data: enrichStints(own, laps.data, control.data.neutralizedRanges),
    meta: cache.mergeMeta(all.meta, laps.meta, control.meta)
  };
}

async function getPits(sessionKey, driverNumber = null) {
  const [pits, drivers] = await Promise.all([getAllPits(sessionKey), getDrivers(sessionKey)]);
  const byNumber = new Map(drivers.data.map((d) => [d.driverNumber, d]));
  const data = pits.data
    .filter((p) => p.pitDuration && (!driverNumber || p.driverNumber === driverNumber))
    .map((p) => {
      const d = byNumber.get(p.driverNumber);
      return {
        ...p,
        driverName: d ? d.fullName : null,
        nameAcronym: d ? d.nameAcronym : null,
        teamName: d ? d.teamName : null,
        teamColour: d ? d.teamColour : null
      };
    })
    .sort((a, b) => a.pitDuration - b.pitDuration);
  return { data, meta: cache.mergeMeta(pits.meta, drivers.meta) };
}

function compoundForLap(stints, lapNumber) {
  const match = stints.find((s) => lapNumber >= s.lapStart && (s.lapEnd === null || lapNumber <= s.lapEnd));
  return match ? match.compound : 'UNKNOWN';
}

function cleanLapSet(laps, pitLaps, neutralRanges) {
  const candidates = laps.filter(
    (l) => l.lapDuration && l.lapNumber > 1 && !l.isPitOutLap && !pitLaps.has(l.lapNumber) && !isNeutralLap(neutralRanges, l.lapNumber)
  );
  const med = median(candidates.map((l) => l.lapDuration));
  if (med === null) return { set: new Set(), mean: null };
  const clean = candidates.filter((l) => l.lapDuration <= med * OUTLIER_FACTOR);
  return {
    set: new Set(clean.map((l) => l.lapNumber)),
    mean: round3(clean.reduce((s, l) => s + l.lapDuration, 0) / clean.length)
  };
}

function minOf(values) {
  const valid = values.filter((v) => v !== null && v !== undefined);
  return valid.length ? Math.min(...valid) : null;
}

function maxOf(values) {
  const valid = values.filter((v) => v !== null && v !== undefined);
  return valid.length ? Math.max(...valid) : null;
}

// PURPLE: mejor valor de la pareja. GREEN: el rival queda dentro del umbral de paridad. YELLOW: resto.
function rankPair(a, b, lowerIsBetter, tolerance) {
  if (a === null || b === null) {
    return { a: a === null ? null : 'PURPLE', b: b === null ? null : 'PURPLE', delta: null };
  }
  if (a === b) return { a: 'PURPLE', b: 'PURPLE', delta: 0 };
  const aWins = lowerIsBetter ? a < b : a > b;
  const loserStatus = Math.abs(a - b) <= tolerance ? 'GREEN' : 'YELLOW';
  return {
    a: aWins ? 'PURPLE' : loserStatus,
    b: aWins ? loserStatus : 'PURPLE',
    delta: round3(a - b)
  };
}

function summarizeDriver(number, info, laps, stints, pits, clean) {
  const valid = laps.filter((l) => l.lapDuration);
  const fastest = valid.length ? valid.reduce((best, l) => (l.lapDuration < best.lapDuration ? l : best)) : null;
  return {
    number,
    info: info || null,
    fastestLap: fastest ? fastest.lapDuration : null,
    fastestLapNumber: fastest ? fastest.lapNumber : null,
    lapsCompleted: valid.length,
    cleanLaps: clean.set.size,
    avgCleanPace: clean.mean,
    bestSectors: {
      s1: minOf(laps.map((l) => l.sector1)),
      s2: minOf(laps.map((l) => l.sector2)),
      s3: minOf(laps.map((l) => l.sector3))
    },
    maxSpeed: maxOf(laps.map((l) => l.stSpeed)),
    stints,
    pits
  };
}

async function getHeadToHeadComparison(sessionKey, driver1Number, driver2Number) {
  // Las peticiones salen serializadas por schedule(); Promise.all solo ahorra esperas entre cache y red.
  const [info, drivers, laps1, laps2, allStints, allPits, weather, control] = await Promise.all([
    getSessionInfo(sessionKey),
    getDrivers(sessionKey),
    getLaps(sessionKey, driver1Number),
    getLaps(sessionKey, driver2Number),
    getAllStints(sessionKey),
    getAllPits(sessionKey),
    getWeather(sessionKey),
    getRaceControl(sessionKey)
  ]);

  const neutral = control.data.neutralizedRanges;
  const stints1 = enrichStints(allStints.data.filter((s) => s.driverNumber === driver1Number), laps1.data, neutral);
  const stints2 = enrichStints(allStints.data.filter((s) => s.driverNumber === driver2Number), laps2.data, neutral);
  const pits1 = allPits.data.filter((p) => p.driverNumber === driver1Number);
  const pits2 = allPits.data.filter((p) => p.driverNumber === driver2Number);
  const pitLaps1 = new Set(pits1.map((p) => p.lapNumber));
  const pitLaps2 = new Set(pits2.map((p) => p.lapNumber));
  const clean1 = cleanLapSet(laps1.data, pitLaps1, neutral);
  const clean2 = cleanLapSet(laps2.data, pitLaps2, neutral);

  const map1 = new Map(laps1.data.map((l) => [l.lapNumber, l]));
  const map2 = new Map(laps2.data.map((l) => [l.lapNumber, l]));
  const totalLaps = Math.max(0, ...laps1.data.map((l) => l.lapNumber), ...laps2.data.map((l) => l.lapNumber));

  const comparisonLaps = [];
  let gapRunning = 0;
  for (let lap = 1; lap <= totalLaps; lap++) {
    const l1 = map1.get(lap);
    const l2 = map2.get(lap);
    const d1Time = l1 ? l1.lapDuration : null;
    const d2Time = l2 ? l2.lapDuration : null;
    let lapDelta = null;
    if (d1Time && d2Time) {
      lapDelta = round3(d1Time - d2Time);
      gapRunning += lapDelta;
    }
    const d1Pit = pitLaps1.has(lap) || Boolean(l1 && l1.isPitOutLap);
    const d2Pit = pitLaps2.has(lap) || Boolean(l2 && l2.isPitOutLap);
    const isNeutral = isNeutralLap(neutral, lap);
    comparisonLaps.push({
      lapNumber: lap,
      d1Time,
      d2Time,
      lapDelta,
      gapRunning: round3(gapRunning),
      d1Compound: compoundForLap(stints1, lap),
      d2Compound: compoundForLap(stints2, lap),
      d1Pit,
      d2Pit,
      isNeutral,
      isCleanLap: clean1.set.has(lap) && clean2.set.has(lap),
      d1S1: l1 ? l1.sector1 : null,
      d1S2: l1 ? l1.sector2 : null,
      d1S3: l1 ? l1.sector3 : null,
      d2S1: l2 ? l2.sector1 : null,
      d2S2: l2 ? l2.sector2 : null,
      d2S3: l2 ? l2.sector3 : null,
      d1Speed: l1 ? l1.stSpeed : null,
      d2Speed: l2 ? l2.stSpeed : null
    });
  }

  const byNumber = new Map(drivers.data.map((d) => [d.driverNumber, d]));
  const driver1 = summarizeDriver(driver1Number, byNumber.get(driver1Number), laps1.data, stints1, pits1, clean1);
  const driver2 = summarizeDriver(driver2Number, byNumber.get(driver2Number), laps2.data, stints2, pits2, clean2);

  const sectors = ['s1', 's2', 's3'].map((key) => {
    const rank = rankPair(driver1.bestSectors[key], driver2.bestSectors[key], true, PARITY_THRESHOLD_S);
    return {
      sector: key.toUpperCase(),
      d1: driver1.bestSectors[key],
      d2: driver2.bestSectors[key],
      d1Status: rank.a,
      d2Status: rank.b,
      delta: rank.delta
    };
  });

  // En velocidad punta mayor es mejor; el umbral de paridad es de 1 km/h.
  const speedRank = rankPair(driver1.maxSpeed, driver2.maxSpeed, false, 1);
  const speedTrap = {
    d1: driver1.maxSpeed,
    d2: driver2.maxSpeed,
    d1Status: speedRank.a,
    d2Status: speedRank.b,
    delta: speedRank.delta
  };

  return {
    data: {
      sessionKey,
      session: info.data,
      driver1,
      driver2,
      sectors,
      speedTrap,
      weather: weather.data,
      raceControl: control.data,
      comparisonLaps
    },
    meta: cache.mergeMeta(info.meta, drivers.meta, laps1.meta, laps2.meta, allStints.meta, allPits.meta, weather.meta, control.meta)
  };
}

async function ping() {
  const start = Date.now();
  await fetchRows('/sessions', { session_key: 'latest' });
  return { latencyMs: Date.now() - start };
}

module.exports = {
  getSessionInfo,
  getSessions,
  getDrivers,
  getLaps,
  getStints,
  getPits,
  getWeather,
  getRaceControl,
  getHeadToHeadComparison,
  ping,
  // Expuesto para las pruebas: permite sustituir el adaptador HTTP y comprobar funciones puras.
  _client: client,
  _internals: { enrichStints, cleanLapSet, rankPair, isNeutralLap, linearSlope, median }
};
