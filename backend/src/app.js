const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const config = require('./config/env');
const db = require('./db');
const routes = require('./routes');
const openapi = require('./docs/openapi');
const { apiLimiter } = require('./middlewares/rateLimit');
const { HttpError } = require('./utils/http');
const { UpstreamError } = require('./services/cacheService');

const startedAt = Date.now();

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  // Swagger UI necesita scripts y estilos en linea, por lo que su CSP se relaja solo en /api/docs.
  const strictHelmet = helmet();
  const docsHelmet = helmet({ contentSecurityPolicy: false });
  app.use((req, res, next) => (req.path.startsWith('/api/docs') ? docsHelmet(req, res, next) : strictHelmet(req, res, next)));

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (req, res) => {
    try {
      const database = await db.healthCheck();
      res.json({
        status: 'ok',
        service: 'PitWall API',
        version: '1.0.0',
        dbEngine: database.engine,
        dbLatencyMs: database.latencyMs,
        uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      res.status(503).json({ status: 'error', service: 'PitWall API', error: 'Base de datos no disponible' });
    }
  });

  app.get('/api/docs.json', (req, res) => res.json(openapi));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'PitWall API' }));

  app.use('/api', apiLimiter);
  app.use('/api/auth', routes.auth);
  app.use('/api/f1', routes.f1);
  app.use('/api/telemetry', routes.telemetry);
  app.use('/api/paddock', routes.paddock);
  app.use('/api/comparisons', routes.comparisons);
  app.use('/api/predictions', routes.predictions);
  app.use('/api/admin', routes.admin);

  app.use('/api', (req, res) => res.status(404).json({ error: 'Recurso no encontrado' }));

  app.use((err, req, res, next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) });
    }
    if (err instanceof UpstreamError) {
      return res.status(502).json({ error: 'El servicio externo no responde y no hay datos previos en caché' });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
    }
    console.error('[api] error no controlado:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { createApp };
