const db = require('../db');
const cache = require('../services/cacheService');
const jolpica = require('../services/jolpicaService');
const openf1 = require('../services/openf1Service');
const scoring = require('../services/porraScoringService');
const { getAuditLogs, getDistinctActions, logAudit } = require('../services/auditService');
const { HttpError, asyncHandler, clientIp } = require('../utils/http');

const USER_COLUMNS = 'id, nombre, email, rol, activo, avatar_color, created_at, ultimo_acceso';

function toAdminUser(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    rol: row.rol,
    activo: row.activo,
    avatarColor: row.avatar_color,
    createdAt: row.created_at,
    ultimoAcceso: row.ultimo_acceso || null
  };
}

const listUsers = asyncHandler(async (req, res) => {
  const { rows } = await db.query(`SELECT ${USER_COLUMNS} FROM usuarios ORDER BY id ASC`);
  res.json({ count: rows.length, users: rows.map(toAdminUser) });
});

const changeRole = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, 'No puedes modificar tu propio rol');
  const { rows } = await db.query(
    `UPDATE usuarios SET rol = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [req.body.rol, req.params.id]
  );
  if (rows.length === 0) throw new HttpError(404, 'Usuario no encontrado');
  await logAudit({ userId: req.user.id, action: 'USER_ROLE', entity: 'usuarios', detail: `Cuenta ${req.params.id} pasa a ${req.body.rol}`, ip: clientIp(req) });
  res.json({ user: toAdminUser(rows[0]) });
});

const changeStatus = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, 'No puedes desactivar tu propia cuenta');
  const { rows } = await db.query(
    `UPDATE usuarios SET activo = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [req.body.activo, req.params.id]
  );
  if (rows.length === 0) throw new HttpError(404, 'Usuario no encontrado');
  await logAudit({
    userId: req.user.id,
    action: 'USER_STATUS',
    entity: 'usuarios',
    detail: `Cuenta ${req.params.id} ${req.body.activo ? 'activada' : 'desactivada'}`,
    ip: clientIp(req)
  });
  res.json({ user: toAdminUser(rows[0]) });
});

// Sincroniza el resultado oficial con Jolpica (se descarta la copia en cache) y puntua
// todas las predicciones pendientes del Gran Premio dentro de una unica transaccion.
const evaluatePorra = asyncHandler(async (req, res) => {
  const { temporada, gpRound } = req.body;

  await cache.purgeCache(`jolpica:results:${temporada}:${gpRound}`);
  const { data: race } = await jolpica.getRaceResults(temporada, gpRound);
  if (!race || race.results.length < 3) {
    throw new HttpError(404, 'La carrera todavía no tiene resultados oficiales');
  }

  const podium = [1, 2, 3].map((position) => race.results.find((r) => r.position === position)?.driverId);
  if (podium.some((id) => !id)) throw new HttpError(404, 'No se pudo determinar el podio oficial de la carrera');
  const official = { podium, fastestLapDriverId: race.fastestLapDriverId };

  const pending = await db.query(
    `SELECT id, p1_driver_id, p2_driver_id, p3_driver_id, vuelta_rapida_driver_id
     FROM predicciones_podio WHERE temporada = $1 AND gp_round = $2 AND estado = 'PENDIENTE'`,
    [temporada, gpRound]
  );

  const scored = await db.withTransaction(async (tx) => {
    const output = [];
    for (const row of pending.rows) {
      const result = scoring.calculatePredictionScore(
        {
          p1DriverId: row.p1_driver_id,
          p2DriverId: row.p2_driver_id,
          p3DriverId: row.p3_driver_id,
          fastestLapDriverId: row.vuelta_rapida_driver_id
        },
        official
      );
      await tx.query(
        `UPDATE predicciones_podio
         SET puntos_obtenidos = $1, aciertos_exactos = $2, estado = 'EVALUADA', updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [result.totalPoints, result.exactHits, row.id]
      );
      output.push({ predictionId: row.id, points: result.totalPoints, exactHits: result.exactHits });
    }
    return output;
  });

  await logAudit({
    userId: req.user.id,
    action: 'PORRA_EVALUATE',
    entity: 'predicciones_podio',
    detail: `Ronda ${gpRound} de ${temporada}: ${scored.length} predicciones puntuadas`,
    ip: clientIp(req)
  });

  res.json({
    temporada,
    gpRound,
    raceName: race.raceName,
    official,
    evaluated: scored.length,
    results: scored
  });
});

async function probe(name, fn) {
  try {
    const result = await fn();
    return { name, ok: true, latencyMs: result.latencyMs };
  } catch (err) {
    return { name, ok: false, latencyMs: null, error: err.message };
  }
}

const systemStatus = asyncHandler(async (req, res) => {
  const [database, openF1, jolpicaCheck] = await Promise.all([
    probe('Base de datos', () => db.healthCheck()),
    probe('OpenF1', () => openf1.ping()),
    probe('Jolpica-F1', () => jolpica.ping())
  ]);
  res.json({
    engine: db.getActiveEngine(),
    uptimeSeconds: Math.round(process.uptime()),
    services: [database, openF1, jolpicaCheck],
    cache: await cache.getStats()
  });
});

const purgeCache = asyncHandler(async (req, res) => {
  const result = await cache.purgeCache(req.query.prefix);
  await logAudit({
    userId: req.user.id,
    action: 'CACHE_PURGE',
    entity: 'api_cache',
    detail: req.query.prefix ? `Prefijo ${req.query.prefix}` : 'Purga completa',
    ip: clientIp(req)
  });
  res.json(result);
});

const auditLogs = asyncHandler(async (req, res) => {
  const { page, limit, action, userId } = req.query;
  const [result, actions] = await Promise.all([
    getAuditLogs({ page, limit, action: action || null, userId: userId || null }),
    getDistinctActions()
  ]);
  res.json({ ...result, actions });
});

module.exports = { listUsers, changeRole, changeStatus, evaluatePorra, systemStatus, purgeCache, auditLogs };
