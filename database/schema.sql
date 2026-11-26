-- PitWall: esquema relacional para PostgreSQL 16.
-- El mismo fichero lo interpreta el motor SQLite de desarrollo y pruebas
-- (db/index.js traduce SERIAL y TIMESTAMPTZ), por lo que solo se emplea SQL estandar.

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'USER' CHECK (rol IN ('USER', 'ADMIN')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    avatar_color VARCHAR(16) NOT NULL DEFAULT '#E10600',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS pilotos_favoritos (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    driver_id VARCHAR(50) NOT NULL,
    orden_prioridad INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuario_piloto UNIQUE (usuario_id, driver_id)
);

CREATE TABLE IF NOT EXISTS escuderias_favoritas (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    constructor_id VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuario_escuderia UNIQUE (usuario_id, constructor_id)
);

CREATE TABLE IF NOT EXISTS comparativas_guardadas (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo VARCHAR(150) NOT NULL,
    temporada INT NOT NULL,
    gp_round INT NOT NULL,
    session_key INT NOT NULL,
    driver_1_id VARCHAR(50) NOT NULL,
    driver_2_id VARCHAR(50) NOT NULL,
    notas_analisis TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS predicciones_podio (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    temporada INT NOT NULL,
    gp_round INT NOT NULL,
    p1_driver_id VARCHAR(50) NOT NULL,
    p2_driver_id VARCHAR(50) NOT NULL,
    p3_driver_id VARCHAR(50) NOT NULL,
    vuelta_rapida_driver_id VARCHAR(50),
    puntos_obtenidos INT DEFAULT NULL,
    aciertos_exactos INT NOT NULL DEFAULT 0,
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'EVALUADA')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuario_porra_gp UNIQUE (usuario_id, temporada, gp_round)
);

CREATE TABLE IF NOT EXISTS api_cache (
    cache_key VARCHAR(255) PRIMARY KEY,
    payload_json TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    accion VARCHAR(80) NOT NULL,
    entidad VARCHAR(80) NOT NULL,
    detalle TEXT,
    ip_origen VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pilotos_fav_usuario ON pilotos_favoritos(usuario_id, orden_prioridad);
CREATE INDEX IF NOT EXISTS idx_escuderias_fav_usuario ON escuderias_favoritas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_comparativas_usuario ON comparativas_guardadas(usuario_id, temporada, gp_round);
CREATE INDEX IF NOT EXISTS idx_predicciones_temporada_gp ON predicciones_podio(temporada, gp_round);
CREATE INDEX IF NOT EXISTS idx_predicciones_usuario ON predicciones_podio(usuario_id);
CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_usuario ON audit_logs(usuario_id);
