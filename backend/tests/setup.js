process.env.NODE_ENV = 'test';
process.env.DB_ENGINE = 'sqlite';
process.env.SQLITE_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-de-pruebas-solo-para-vitest-0123456789abcdef';
process.env.OPENF1_MIN_GAP_MS = '0';
process.env.ALLOWED_ORIGINS = 'http://localhost:5173';
