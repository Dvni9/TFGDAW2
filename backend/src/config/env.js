const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function toInt(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function toBool(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'si'].includes(String(value).toLowerCase());
}

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (isProduction) {
    if (!secret || secret.length < 32) {
      throw new Error('JWT_SECRET es obligatorio en produccion y debe tener al menos 32 caracteres');
    }
    return secret;
  }
  // Fuera de produccion, sin secreto configurado, se genera uno efimero por arranque.
  return secret || crypto.randomBytes(32).toString('hex');
}

const dbEngine = (process.env.DB_ENGINE || 'auto').toLowerCase();
if (!['auto', 'postgres', 'sqlite'].includes(dbEngine)) {
  throw new Error(`DB_ENGINE no valido: ${dbEngine}. Valores admitidos: auto, postgres, sqlite`);
}

const config = {
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: toInt(process.env.PORT, 4000),
  dbEngine,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: toInt(process.env.DB_PORT, 5432),
    name: process.env.DB_NAME || 'pitwall',
    user: process.env.DB_USER || 'pitwall',
    password: process.env.DB_PASSWORD || '',
    ssl: toBool(process.env.DB_SSL, false)
  },
  sqlitePath: process.env.SQLITE_PATH || path.resolve(__dirname, '../../../database/pitwall.sqlite'),
  databaseDir: process.env.DATABASE_DIR || path.resolve(__dirname, '../../../database'),
  autoSeed: toBool(process.env.AUTO_SEED, !isProduction),
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  bcryptRounds: toInt(process.env.BCRYPT_ROUNDS, nodeEnv === 'test' ? 4 : 12),
  cookieName: 'pitwall_session',
  cookieSecure: toBool(process.env.COOKIE_SECURE, isProduction),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  openf1BaseUrl: process.env.OPENF1_BASE_URL || 'https://api.openf1.org/v1',
  jolpicaBaseUrl: process.env.JOLPICA_BASE_URL || 'https://api.jolpi.ca/ergast/f1',
  userAgent: 'PitWall/1.0 (Motorsport Telemetry Platform)',
  defaultSeason: toInt(process.env.DEFAULT_SEASON, new Date().getFullYear()),
  trustProxy: toBool(process.env.TRUST_PROXY, isProduction)
};

module.exports = config;
