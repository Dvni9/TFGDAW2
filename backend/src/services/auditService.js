const db = require('../db');

async function logAudit({ userId = null, action, entity, detail = null, ip = null }) {
  try {
    await db.query(
      'INSERT INTO audit_logs (usuario_id, accion, entidad, detalle, ip_origen) VALUES ($1, $2, $3, $4, $5)',
      [userId, action, entity, detail, ip]
    );
  } catch (err) {
    console.error('[audit] no se pudo registrar el evento:', err.message);
  }
}

async function getAuditLogs({ page = 1, limit = 25, action = null, userId = null }) {
  const filters = [];
  const params = [];
  if (action) {
    params.push(action);
    filters.push(`a.accion = $${params.length}`);
  }
  if (userId) {
    params.push(userId);
    filters.push(`a.usuario_id = $${params.length}`);
  }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const totalRes = await db.query(`SELECT COUNT(*) AS total FROM audit_logs a ${where}`, params);
  const total = Number(totalRes.rows[0].total);

  const pageParams = [...params, limit, (page - 1) * limit];
  const { rows } = await db.query(
    `SELECT a.id, a.usuario_id, u.nombre AS usuario_nombre, a.accion, a.entidad, a.detalle, a.ip_origen, a.created_at
     FROM audit_logs a
     LEFT JOIN usuarios u ON u.id = a.usuario_id
     ${where}
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    pageParams
  );

  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    logs: rows
  };
}

async function getDistinctActions() {
  const { rows } = await db.query('SELECT DISTINCT accion FROM audit_logs ORDER BY accion ASC');
  return rows.map((r) => r.accion);
}

module.exports = { logAudit, getAuditLogs, getDistinctActions };
