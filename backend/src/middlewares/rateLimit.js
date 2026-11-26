const rateLimit = require('express-rate-limit');
const config = require('../config/env');

const passthrough = (req, res, next) => next();

function build(options) {
  if (config.isTest) return passthrough;
  return rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...options
  });
}

// Estricto: solo cuentan los intentos fallidos de acceso y los registros.
const authLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Demasiados intentos de acceso. Espera unos minutos antes de reintentar.' }
});

const apiLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: { error: 'Limite de peticiones alcanzado. Intentalo de nuevo en unos minutos.' }
});

module.exports = { authLimiter, apiLimiter };
