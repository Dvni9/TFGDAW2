const db = require('../db');
const { HttpError, asyncHandler, clientIp } = require('../utils/http');
const { logAudit } = require('../services/auditService');

const COLUMNS = 'id, titulo, temporada, gp_round, session_key, driver_1_id, driver_2_id, notas_analisis, created_at, updated_at';

function toComparison(row) {
  return {
    id: row.id,
    titulo: row.titulo,
    temporada: row.temporada,
    gpRound: row.gp_round,
    sessionKey: row.session_key,
    driver1Id: row.driver_1_id,
    driver2Id: row.driver_2_id,
    notasAnalisis: row.notas_analisis,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

const list = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM comparativas_guardadas WHERE usuario_id = $1 ORDER BY created_at DESC, id DESC`,
    [req.user.id]
  );
  res.json({ count: rows.length, comparisons: rows.map(toComparison) });
});

const create = asyncHandler(async (req, res) => {
  const { titulo, temporada, gpRound, sessionKey, driver1Id, driver2Id, notasAnalisis } = req.body;
  const { rows } = await db.query(
    `INSERT INTO comparativas_guardadas
       (usuario_id, titulo, temporada, gp_round, session_key, driver_1_id, driver_2_id, notas_analisis)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${COLUMNS}`,
    [req.user.id, titulo, temporada, gpRound, sessionKey, driver1Id, driver2Id, notasAnalisis]
  );
  await logAudit({ userId: req.user.id, action: 'COMPARISON_CREATE', entity: 'comparativas_guardadas', detail: `Comparativa ${rows[0].id}: ${titulo}`, ip: clientIp(req) });
  res.status(201).json({ comparison: toComparison(rows[0]) });
});

const update = asyncHandler(async (req, res) => {
  const { titulo, notasAnalisis } = req.body;
  const { rows } = await db.query(
    `UPDATE comparativas_guardadas
     SET titulo = COALESCE($1, titulo), notas_analisis = COALESCE($2, notas_analisis), updated_at = CURRENT_TIMESTAMP
     WHERE id = $3 AND usuario_id = $4
     RETURNING ${COLUMNS}`,
    [titulo ?? null, notasAnalisis ?? null, req.params.id, req.user.id]
  );
  if (rows.length === 0) throw new HttpError(404, 'Comparativa no encontrada');
  res.json({ comparison: toComparison(rows[0]) });
});

const remove = asyncHandler(async (req, res) => {
  const result = await db.query('DELETE FROM comparativas_guardadas WHERE id = $1 AND usuario_id = $2', [req.params.id, req.user.id]);
  if (result.rowCount === 0) throw new HttpError(404, 'Comparativa no encontrada');
  await logAudit({ userId: req.user.id, action: 'COMPARISON_DELETE', entity: 'comparativas_guardadas', detail: `Comparativa ${req.params.id} eliminada`, ip: clientIp(req) });
  res.json({ message: 'Comparativa eliminada' });
});

module.exports = { list, create, update, remove };
