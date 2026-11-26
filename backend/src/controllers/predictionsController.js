const db = require('../db');
const jolpica = require('../services/jolpicaService');
const scoring = require('../services/porraScoringService');
const { HttpError, asyncHandler, clientIp } = require('../utils/http');
const { logAudit } = require('../services/auditService');

const COLUMNS = `id, temporada, gp_round, p1_driver_id, p2_driver_id, p3_driver_id, vuelta_rapida_driver_id,
  puntos_obtenidos, aciertos_exactos, estado, created_at, updated_at`;

function toPrediction(row) {
  return {
    id: row.id,
    temporada: row.temporada,
    gpRound: row.gp_round,
    p1DriverId: row.p1_driver_id,
    p2DriverId: row.p2_driver_id,
    p3DriverId: row.p3_driver_id,
    fastestLapDriverId: row.vuelta_rapida_driver_id,
    points: row.puntos_obtenidos,
    exactHits: row.aciertos_exactos,
    status: row.estado,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

const getForRound = asyncHandler(async (req, res) => {
  const { temporada, round } = req.params;
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM predicciones_podio WHERE usuario_id = $1 AND temporada = $2 AND gp_round = $3`,
    [req.user.id, temporada, round]
  );
  res.json({ prediction: rows[0] ? toPrediction(rows[0]) : null });
});

const save = asyncHandler(async (req, res) => {
  const { temporada, gpRound, p1DriverId, p2DriverId, p3DriverId, vueltaRapidaDriverId } = req.body;
  const userId = req.user.id;

  const calendar = await jolpica.getSeasonRaces(temporada);
  const race = calendar.data.find((r) => r.round === gpRound);
  if (!race) throw new HttpError(404, 'El Gran Premio indicado no existe en el calendario');
  if (scoring.isPredictionLocked(race)) {
    throw new HttpError(403, 'El plazo de predicción de este Gran Premio está cerrado');
  }

  // La validacion contra la parrilla es best-effort: si Jolpica no responde y no hay copia previa, no se bloquea el guardado.
  try {
    const grid = (await jolpica.getDriverStandings(temporada)).data.map((d) => d.driverId);
    const selected = [p1DriverId, p2DriverId, p3DriverId, vueltaRapidaDriverId].filter(Boolean);
    if (grid.length > 0 && selected.some((id) => !grid.includes(id))) {
      throw new HttpError(400, 'Alguno de los pilotos seleccionados no pertenece a la parrilla de la temporada');
    }
  } catch (err) {
    if (err instanceof HttpError) throw err;
  }

  const existing = await db.query(
    'SELECT id, estado FROM predicciones_podio WHERE usuario_id = $1 AND temporada = $2 AND gp_round = $3',
    [userId, temporada, gpRound]
  );

  let saved;
  let created = false;
  if (existing.rows.length > 0) {
    if (existing.rows[0].estado === 'EVALUADA') {
      throw new HttpError(409, 'La predicción ya fue evaluada y no admite cambios');
    }
    const updated = await db.query(
      `UPDATE predicciones_podio
       SET p1_driver_id = $1, p2_driver_id = $2, p3_driver_id = $3, vuelta_rapida_driver_id = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING ${COLUMNS}`,
      [p1DriverId, p2DriverId, p3DriverId, vueltaRapidaDriverId ?? null, existing.rows[0].id]
    );
    saved = updated.rows[0];
  } else {
    const inserted = await db.query(
      `INSERT INTO predicciones_podio
         (usuario_id, temporada, gp_round, p1_driver_id, p2_driver_id, p3_driver_id, vuelta_rapida_driver_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${COLUMNS}`,
      [userId, temporada, gpRound, p1DriverId, p2DriverId, p3DriverId, vueltaRapidaDriverId ?? null]
    );
    saved = inserted.rows[0];
    created = true;
  }

  await logAudit({
    userId,
    action: created ? 'PORRA_CREATE' : 'PORRA_UPDATE',
    entity: 'predicciones_podio',
    detail: `${temporada} ronda ${gpRound}: ${p1DriverId}, ${p2DriverId}, ${p3DriverId}`,
    ip: clientIp(req)
  });
  res.status(created ? 201 : 200).json({
    message: created ? 'Predicción registrada' : 'Predicción actualizada',
    prediction: toPrediction(saved)
  });
});

const history = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM predicciones_podio WHERE usuario_id = $1 ORDER BY temporada DESC, gp_round DESC`,
    [req.user.id]
  );
  const predictions = rows.map(toPrediction);

  const names = new Map();
  for (const season of new Set(predictions.map((p) => p.temporada))) {
    try {
      const calendar = await jolpica.getSeasonRaces(season);
      calendar.data.forEach((r) => names.set(`${season}:${r.round}`, r.raceName));
    } catch {
      // Sin calendario disponible el historial se muestra igualmente, sin nombre de Gran Premio.
    }
  }
  res.json({
    predictions: predictions.map((p) => ({ ...p, raceName: names.get(`${p.temporada}:${p.gpRound}`) || null }))
  });
});

const leaderboard = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.nombre, u.avatar_color,
            COUNT(p.id) AS total_predicciones,
            COALESCE(SUM(CASE WHEN p.estado = 'EVALUADA' THEN 1 ELSE 0 END), 0) AS evaluadas,
            COALESCE(SUM(p.puntos_obtenidos), 0) AS puntos,
            COALESCE(SUM(p.aciertos_exactos), 0) AS aciertos
     FROM usuarios u
     LEFT JOIN predicciones_podio p ON p.usuario_id = u.id
     WHERE u.activo = TRUE
     GROUP BY u.id, u.nombre, u.avatar_color
     ORDER BY puntos DESC, evaluadas DESC, u.nombre ASC`
  );

  res.json({
    rules: scoring.POINTS,
    leaderboard: rows.map((row, index) => {
      const evaluated = Number(row.evaluadas);
      const exact = Number(row.aciertos);
      return {
        rank: index + 1,
        userId: row.id,
        nombre: row.nombre,
        avatarColor: row.avatar_color,
        predictions: Number(row.total_predicciones),
        evaluated,
        totalPoints: Number(row.puntos),
        exactPodiumHits: exact,
        accuracyPct: evaluated === 0 ? 0 : Math.round((exact / (evaluated * 3)) * 1000) / 10
      };
    })
  });
});

module.exports = { getForRound, save, history, leaderboard };
