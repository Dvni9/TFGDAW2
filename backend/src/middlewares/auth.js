const jwt = require('jsonwebtoken');
const config = require('../config/env');
const db = require('../db');
const { HttpError, asyncHandler } = require('../utils/http');

function extractToken(req) {
  const cookieToken = req.cookies && req.cookies[config.cookieName];
  if (cookieToken) return cookieToken;
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

// El rol y el estado se leen de la base de datos en cada peticion: desactivar una cuenta
// o cambiar su rol surte efecto de inmediato, sin esperar a que caduque el token.
async function resolveUser(req) {
  const token = extractToken(req);
  if (!token) return { user: null, reason: 'missing' };

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return { user: null, reason: 'invalid' };
  }

  const { rows } = await db.query(
    'SELECT id, nombre, email, rol, activo, avatar_color FROM usuarios WHERE id = $1',
    [payload.id]
  );
  if (rows.length === 0) return { user: null, reason: 'invalid' };
  if (!rows[0].activo) return { user: null, reason: 'inactive' };
  return { user: rows[0] };
}

const authenticateToken = asyncHandler(async (req, res, next) => {
  const { user, reason } = await resolveUser(req);
  if (!user) {
    if (reason === 'inactive') throw new HttpError(403, 'La cuenta esta desactivada');
    if (reason === 'invalid') throw new HttpError(401, 'Sesion no valida o caducada');
    throw new HttpError(401, 'Autenticacion requerida');
  }
  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  const { user } = await resolveUser(req);
  req.user = user;
  next();
});

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.rol)) {
    return next(new HttpError(403, 'No tienes permisos para esta operacion'));
  }
  return next();
};

module.exports = { authenticateToken, optionalAuth, requireRole };
