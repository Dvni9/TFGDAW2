const db = require('../db');
const { HttpError, asyncHandler } = require('../utils/http');

async function readFavorites(userId) {
  const [drivers, constructors] = await Promise.all([
    db.query(
      'SELECT driver_id, orden_prioridad FROM pilotos_favoritos WHERE usuario_id = $1 ORDER BY orden_prioridad ASC, id ASC',
      [userId]
    ),
    db.query('SELECT constructor_id FROM escuderias_favoritas WHERE usuario_id = $1 ORDER BY id ASC', [userId])
  ]);
  return {
    drivers: drivers.rows.map((r) => ({ driverId: r.driver_id, priority: r.orden_prioridad })),
    constructors: constructors.rows.map((r) => r.constructor_id)
  };
}

const getFavorites = asyncHandler(async (req, res) => {
  res.json(await readFavorites(req.user.id));
});

const toggleDriver = asyncHandler(async (req, res) => {
  const { driverId } = req.body;
  const userId = req.user.id;

  const existing = await db.query(
    'SELECT id FROM pilotos_favoritos WHERE usuario_id = $1 AND driver_id = $2',
    [userId, driverId]
  );
  let action;
  if (existing.rows.length > 0) {
    await db.query('DELETE FROM pilotos_favoritos WHERE usuario_id = $1 AND driver_id = $2', [userId, driverId]);
    action = 'removed';
  } else {
    const next = await db.query(
      'SELECT COALESCE(MAX(orden_prioridad), 0) + 1 AS next FROM pilotos_favoritos WHERE usuario_id = $1',
      [userId]
    );
    await db.query(
      'INSERT INTO pilotos_favoritos (usuario_id, driver_id, orden_prioridad) VALUES ($1, $2, $3)',
      [userId, driverId, Number(next.rows[0].next)]
    );
    action = 'added';
  }
  res.json({ action, driverId, ...(await readFavorites(userId)) });
});

const reorderDrivers = asyncHandler(async (req, res) => {
  const { driverIds } = req.body;
  const userId = req.user.id;

  const current = await readFavorites(userId);
  const currentIds = current.drivers.map((d) => d.driverId);
  const sameSet = currentIds.length === driverIds.length && currentIds.every((id) => driverIds.includes(id));
  if (!sameSet) throw new HttpError(400, 'La lista no coincide con tus pilotos favoritos actuales');

  await db.withTransaction(async (tx) => {
    for (let i = 0; i < driverIds.length; i++) {
      await tx.query(
        'UPDATE pilotos_favoritos SET orden_prioridad = $1 WHERE usuario_id = $2 AND driver_id = $3',
        [i + 1, userId, driverIds[i]]
      );
    }
  });
  res.json(await readFavorites(userId));
});

const toggleConstructor = asyncHandler(async (req, res) => {
  const { constructorId } = req.body;
  const userId = req.user.id;

  const existing = await db.query(
    'SELECT id FROM escuderias_favoritas WHERE usuario_id = $1 AND constructor_id = $2',
    [userId, constructorId]
  );
  let action;
  if (existing.rows.length > 0) {
    await db.query('DELETE FROM escuderias_favoritas WHERE usuario_id = $1 AND constructor_id = $2', [userId, constructorId]);
    action = 'removed';
  } else {
    await db.query('INSERT INTO escuderias_favoritas (usuario_id, constructor_id) VALUES ($1, $2)', [userId, constructorId]);
    action = 'added';
  }
  res.json({ action, constructorId, ...(await readFavorites(userId)) });
});

module.exports = { getFavorites, toggleDriver, reorderDrivers, toggleConstructor };
