-- PitWall: datos iniciales.
-- Clave de todos los usuarios de prueba: PitWall2026!
-- Los identificadores de piloto siguen el formato de Jolpica-F1 (max_verstappen, sainz...).
-- Los dorsales de comparativas_guardadas corresponden a OpenF1 en la sesion indicada.

INSERT INTO usuarios (id, nombre, email, password_hash, rol, activo, avatar_color, created_at, updated_at, ultimo_acceso) VALUES
(1, 'Daniel San Miguel López', 'danielsanmiguel@educa.jcyl.es', '$2a$10$wR7vVl4iBLcxMnpRvFD4.e74rV6dq28QO39mW13Soze1I9NQgswbG', 'ADMIN', TRUE, '#E10600', '2024-02-20 09:00:00', '2024-02-20 09:00:00', '2025-03-16 18:42:00'),
(2, 'Carlos Morales Gómez', 'carlos.morales@pitwall.es', '$2a$10$wR7vVl4iBLcxMnpRvFD4.e74rV6dq28QO39mW13Soze1I9NQgswbG', 'USER', TRUE, '#E80020', '2024-02-24 13:30:00', '2024-02-24 13:30:00', '2025-03-16 17:10:00'),
(3, 'Elena Vega Romero', 'elena.vega@pitwall.es', '$2a$10$wR7vVl4iBLcxMnpRvFD4.e74rV6dq28QO39mW13Soze1I9NQgswbG', 'USER', TRUE, '#229971', '2024-03-01 17:20:00', '2024-03-01 17:20:00', '2025-03-09 20:05:00'),
(4, 'Marcos Rivas Quintana', 'marcos.rivas@pitwall.es', '$2a$10$wR7vVl4iBLcxMnpRvFD4.e74rV6dq28QO39mW13Soze1I9NQgswbG', 'USER', TRUE, '#FF8000', '2024-03-04 10:15:00', '2024-03-04 10:15:00', '2025-06-08 11:30:00'),
(5, 'Lucía Serrano Benítez', 'lucia.serrano@pitwall.es', '$2a$10$wR7vVl4iBLcxMnpRvFD4.e74rV6dq28QO39mW13Soze1I9NQgswbG', 'USER', FALSE, '#64C4FF', '2024-03-10 08:45:00', '2025-01-15 12:00:00', '2024-11-02 19:20:00');

INSERT INTO pilotos_favoritos (usuario_id, driver_id, orden_prioridad, created_at) VALUES
(1, 'alonso', 1, '2024-02-20 09:05:00'),
(1, 'sainz', 2, '2024-02-20 09:05:10'),
(1, 'norris', 3, '2024-02-20 09:05:20'),
(1, 'max_verstappen', 4, '2024-02-20 09:05:30'),
(2, 'sainz', 1, '2024-02-24 13:35:00'),
(2, 'leclerc', 2, '2024-02-24 13:35:10'),
(2, 'norris', 3, '2024-02-24 13:35:20'),
(3, 'alonso', 1, '2024-03-01 17:25:00'),
(3, 'hamilton', 2, '2024-03-01 17:25:10'),
(4, 'norris', 1, '2024-03-04 10:20:00'),
(4, 'piastri', 2, '2024-03-04 10:20:10');

INSERT INTO escuderias_favoritas (usuario_id, constructor_id, created_at) VALUES
(1, 'aston_martin', '2024-02-20 09:06:00'),
(1, 'ferrari', '2024-02-20 09:06:10'),
(1, 'mclaren', '2024-02-20 09:06:20'),
(2, 'ferrari', '2024-02-24 13:36:00'),
(3, 'aston_martin', '2024-03-01 17:26:00'),
(3, 'mercedes', '2024-03-01 17:26:10'),
(4, 'mclaren', '2024-03-04 10:21:00');

INSERT INTO comparativas_guardadas (usuario_id, titulo, temporada, gp_round, session_key, driver_1_id, driver_2_id, notas_analisis, created_at, updated_at) VALUES
(1, 'Alonso contra Sainz en Bahrein 2024', 2024, 1, 9472, '14', '55', 'Alonso mantiene mejor ritmo en el segundo stint con neumático duro. Sainz pierde tiempo en el sector 3.', '2024-03-02 20:15:00', '2024-03-02 20:15:00'),
(1, 'Norris contra Piastri en Australia 2025', 2025, 1, 9693, '4', '81', 'Diferencia de ritmo en vueltas limpias inferior a dos décimas. La parada de Piastri llega tres vueltas antes.', '2025-03-16 19:00:00', '2025-03-16 19:30:00'),
(2, 'Leclerc contra Sainz en Bahrein 2024', 2024, 1, 9472, '16', '55', 'Leclerc gana ventaja en el sector 1 durante todo el primer stint.', '2024-03-03 09:40:00', '2024-03-03 09:40:00'),
(3, 'Alonso contra Hamilton en Australia 2026', 2026, 1, 11234, '14', '44', 'Comparativa de ritmo de carrera en la apertura de temporada.', '2026-03-08 18:10:00', '2026-03-08 18:10:00');

INSERT INTO predicciones_podio (usuario_id, temporada, gp_round, p1_driver_id, p2_driver_id, p3_driver_id, vuelta_rapida_driver_id, puntos_obtenidos, aciertos_exactos, estado, created_at, updated_at) VALUES
(1, 2024, 1, 'max_verstappen', 'perez', 'sainz', 'max_verstappen', 63, 3, 'EVALUADA', '2024-03-01 12:00:00', '2024-03-02 21:00:00'),
(2, 2024, 1, 'max_verstappen', 'leclerc', 'sainz', 'max_verstappen', 45, 2, 'EVALUADA', '2024-03-01 14:00:00', '2024-03-02 21:00:00'),
(3, 2024, 1, 'alonso', 'max_verstappen', 'perez', 'alonso', 16, 0, 'EVALUADA', '2024-03-01 16:00:00', '2024-03-02 21:00:00'),
(1, 2024, 3, 'sainz', 'leclerc', 'norris', 'leclerc', 63, 3, 'EVALUADA', '2024-03-23 22:00:00', '2024-03-24 15:00:00'),
(2, 2024, 3, 'leclerc', 'sainz', 'max_verstappen', 'leclerc', 21, 0, 'EVALUADA', '2024-03-23 23:15:00', '2024-03-24 15:00:00'),
(4, 2024, 3, 'norris', 'leclerc', 'sainz', 'norris', 34, 1, 'EVALUADA', '2024-03-23 21:30:00', '2024-03-24 15:00:00'),
(1, 2025, 1, 'max_verstappen', 'norris', 'russell', 'max_verstappen', 31, 1, 'EVALUADA', '2025-03-15 10:00:00', '2025-03-16 08:00:00'),
(2, 2025, 1, 'norris', 'piastri', 'max_verstappen', 'piastri', 33, 1, 'EVALUADA', '2025-03-15 11:20:00', '2025-03-16 08:00:00'),
(4, 2025, 1, 'norris', 'max_verstappen', 'russell', 'max_verstappen', 58, 3, 'EVALUADA', '2025-03-15 12:45:00', '2025-03-16 08:00:00'),
(1, 2025, 8, 'norris', 'leclerc', 'piastri', 'norris', 63, 3, 'EVALUADA', '2025-05-24 09:00:00', '2025-05-26 08:00:00'),
(3, 2025, 8, 'leclerc', 'norris', 'hamilton', 'leclerc', 16, 0, 'EVALUADA', '2025-05-24 10:30:00', '2025-05-26 08:00:00'),
(4, 2025, 8, 'norris', 'piastri', 'leclerc', 'norris', 46, 1, 'EVALUADA', '2025-05-24 13:10:00', '2025-05-26 08:00:00');

INSERT INTO audit_logs (usuario_id, accion, entidad, detalle, ip_origen, created_at) VALUES
(1, 'USER_LOGIN', 'usuarios', 'Inicio de sesion correcto', '83.45.12.7', '2025-03-16 18:42:00'),
(1, 'PORRA_EVALUATE', 'predicciones_podio', 'Evaluacion de la ronda 1 de 2025: 3 predicciones puntuadas', '83.45.12.7', '2025-03-16 18:50:00'),
(2, 'USER_LOGIN', 'usuarios', 'Inicio de sesion correcto', '88.12.201.34', '2025-03-16 17:10:00'),
(1, 'USER_STATUS', 'usuarios', 'Cuenta 5 desactivada', '83.45.12.7', '2025-01-15 12:00:00');

-- Solo PostgreSQL: alinea las secuencias tras insertar identificadores explicitos.
SELECT setval('usuarios_id_seq', (SELECT MAX(id) FROM usuarios));
