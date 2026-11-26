const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const config = require('../config/env');
const { HttpError, asyncHandler, clientIp } = require('../utils/http');
const { logAudit } = require('../services/auditService');

function expiresInMs(value) {
  const match = /^(\d+)\s*([smhd])$/.exec(String(value));
  if (!match) return 12 * 3600 * 1000;
  const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2]];
  return Number(match[1]) * unit;
}

function toPublicUser(row) {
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

function issueSession(res, user) {
  const token = jwt.sign({ id: user.id, rol: user.rol }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    maxAge: expiresInMs(config.jwtExpiresIn),
    path: '/'
  });
  return token;
}

const register = asyncHandler(async (req, res) => {
  const { nombre, email, password } = req.body;

  const existing = await db.query('SELECT id FROM usuarios WHERE email = $1', [email]);
  if (existing.rows.length > 0) throw new HttpError(409, 'Ya existe una cuenta con este correo electrónico');

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const inserted = await db.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol, ultimo_acceso)
     VALUES ($1, $2, $3, 'USER', CURRENT_TIMESTAMP)
     RETURNING id, nombre, email, rol, activo, avatar_color, created_at, ultimo_acceso`,
    [nombre, email, passwordHash]
  );
  const user = inserted.rows[0];
  const token = issueSession(res, user);
  await logAudit({ userId: user.id, action: 'USER_REGISTER', entity: 'usuarios', detail: `Alta de la cuenta ${user.id}`, ip: clientIp(req) });

  res.status(201).json({ token, user: toPublicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await db.query('SELECT * FROM usuarios WHERE email = $1', [email]);
  const user = rows[0];

  const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!valid) {
    await logAudit({ userId: user ? user.id : null, action: 'LOGIN_FAILED', entity: 'usuarios', detail: `Intento fallido para ${email}`, ip: clientIp(req) });
    throw new HttpError(401, 'Credenciales incorrectas');
  }
  if (!user.activo) throw new HttpError(403, 'La cuenta está desactivada');

  await db.query('UPDATE usuarios SET ultimo_acceso = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);
  const token = issueSession(res, user);
  await logAudit({ userId: user.id, action: 'USER_LOGIN', entity: 'usuarios', detail: 'Inicio de sesión correcto', ip: clientIp(req) });

  res.json({ token, user: toPublicUser({ ...user, ultimo_acceso: new Date().toISOString() }) });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie(config.cookieName, { httpOnly: true, secure: config.cookieSecure, sameSite: 'lax', path: '/' });
  res.json({ message: 'Sesión cerrada' });
});

const getProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { rows } = await db.query(
    'SELECT id, nombre, email, rol, activo, avatar_color, created_at, ultimo_acceso FROM usuarios WHERE id = $1',
    [userId]
  );

  const [drivers, constructors, comparisons, porra] = await Promise.all([
    db.query('SELECT COUNT(*) AS total FROM pilotos_favoritos WHERE usuario_id = $1', [userId]),
    db.query('SELECT COUNT(*) AS total FROM escuderias_favoritas WHERE usuario_id = $1', [userId]),
    db.query('SELECT COUNT(*) AS total FROM comparativas_guardadas WHERE usuario_id = $1', [userId]),
    db.query('SELECT COALESCE(SUM(puntos_obtenidos), 0) AS total, COUNT(*) AS jugadas FROM predicciones_podio WHERE usuario_id = $1', [userId])
  ]);

  res.json({
    user: toPublicUser(rows[0]),
    stats: {
      favoriteDrivers: Number(drivers.rows[0].total),
      favoriteConstructors: Number(constructors.rows[0].total),
      savedComparisons: Number(comparisons.rows[0].total),
      porraPoints: Number(porra.rows[0].total),
      porraPlayed: Number(porra.rows[0].jugadas)
    }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { nombre, avatarColor } = req.body;
  const { rows } = await db.query(
    `UPDATE usuarios
     SET nombre = COALESCE($1, nombre), avatar_color = COALESCE($2, avatar_color), updated_at = CURRENT_TIMESTAMP
     WHERE id = $3
     RETURNING id, nombre, email, rol, activo, avatar_color, created_at, ultimo_acceso`,
    [nombre ?? null, avatarColor ?? null, req.user.id]
  );
  await logAudit({ userId: req.user.id, action: 'PROFILE_UPDATE', entity: 'usuarios', detail: 'Datos de perfil actualizados', ip: clientIp(req) });
  res.json({ user: toPublicUser(rows[0]) });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const { rows } = await db.query('SELECT password_hash FROM usuarios WHERE id = $1', [req.user.id]);

  const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!matches) throw new HttpError(400, 'La contraseña actual no es correcta');

  const passwordHash = await bcrypt.hash(newPassword, config.bcryptRounds);
  await db.query('UPDATE usuarios SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [passwordHash, req.user.id]);
  await logAudit({ userId: req.user.id, action: 'PASSWORD_CHANGE', entity: 'usuarios', detail: 'Contraseña modificada', ip: clientIp(req) });
  res.json({ message: 'Contraseña actualizada' });
});

module.exports = { register, login, logout, getProfile, updateProfile, changePassword };
