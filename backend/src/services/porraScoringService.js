const POINTS = Object.freeze({
  EXACT_P1: 25,
  EXACT_P2: 18,
  EXACT_P3: 15,
  PODIUM_OTHER_POS: 8,
  FASTEST_LAP_BONUS: 5
});

const DAY_MS = 24 * 3600 * 1000;

function scorePosition(predicted, position, podium) {
  const exact = [POINTS.EXACT_P1, POINTS.EXACT_P2, POINTS.EXACT_P3][position];
  if (podium[position] === predicted) return exact;
  return podium.includes(predicted) ? POINTS.PODIUM_OTHER_POS : 0;
}

// prediction: { p1DriverId, p2DriverId, p3DriverId, fastestLapDriverId }
// official:   { podium: [p1, p2, p3], fastestLapDriverId }
function calculatePredictionScore(prediction, official) {
  const breakdown = {
    p1: scorePosition(prediction.p1DriverId, 0, official.podium),
    p2: scorePosition(prediction.p2DriverId, 1, official.podium),
    p3: scorePosition(prediction.p3DriverId, 2, official.podium),
    fastestLap:
      prediction.fastestLapDriverId && prediction.fastestLapDriverId === official.fastestLapDriverId
        ? POINTS.FASTEST_LAP_BONUS
        : 0
  };
  const exactHits = ['p1', 'p2', 'p3'].filter((key, i) => breakdown[key] === [POINTS.EXACT_P1, POINTS.EXACT_P2, POINTS.EXACT_P3][i]).length;
  return {
    totalPoints: breakdown.p1 + breakdown.p2 + breakdown.p3 + breakdown.fastestLap,
    exactHits,
    breakdown
  };
}

// La porra se cierra al arrancar la primera sesion de clasificacion; si el calendario no la
// publica, 24 horas antes de la salida de la carrera.
function getLockInstant(race) {
  if (race.lockAtUtc) return new Date(race.lockAtUtc);
  return new Date(new Date(race.startUtc).getTime() - DAY_MS);
}

function isPredictionLocked(race, now = new Date()) {
  return now.getTime() >= getLockInstant(race).getTime();
}

module.exports = { POINTS, calculatePredictionScore, getLockInstant, isPredictionLocked };
