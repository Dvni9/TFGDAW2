const config = require('./config/env');
const db = require('./db');
const { createApp } = require('./app');

async function bootstrap() {
  const engine = await db.initDatabase();
  const app = createApp();

  const server = app.listen(config.port, () => {
    console.log(`[pitwall] API escuchando en el puerto ${config.port} (${config.nodeEnv}, base de datos: ${engine})`);
  });

  const shutdown = async (signal) => {
    console.log(`[pitwall] ${signal} recibido, cerrando servicios`);
    server.close(async () => {
      await db.closeDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[pitwall] error fatal durante el arranque:', err.message);
  process.exit(1);
});
