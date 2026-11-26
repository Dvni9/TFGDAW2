const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const body = (schema, required = true) => ({ required, content: json(schema) });
const response = (description, schema) => (schema ? { description, content: json(schema) } : { description });
const errors = {
  400: response('Datos no válidos', ref('Error')),
  401: response('Autenticación requerida', ref('Error')),
  403: response('Permisos insuficientes', ref('Error')),
  404: response('Recurso no encontrado', ref('Error')),
  502: response('Origen externo no disponible y sin copia en caché', ref('Error'))
};
const pick = (...codes) => Object.fromEntries(codes.map((c) => [c, errors[c]]));

const secured = [{ bearerAuth: [] }, { cookieAuth: [] }];
const query = (name, schema, description, required = false) => ({ name, in: 'query', required, schema, description });
const path = (name, schema = { type: 'integer' }) => ({ name, in: 'path', required: true, schema });
const season = query('season', { type: 'integer', example: 2025 }, 'Temporada. Por defecto, la configurada en el servidor.');
const sessionKey = path('sessionKey');
const driverNumberParam = (name) => query(name, { type: 'integer', minimum: 1, maximum: 99 }, 'Dorsal OpenF1', true);

const op = (tag, summary, extra = {}) => ({ tags: [tag], summary, ...extra });

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'PitWall API',
    version: '1.0.0',
    description:
      'API REST de PitWall. Combina OpenF1 (telemetría) y Jolpica-F1 (clasificaciones, calendario y resultados) ' +
      'con una base de datos propia para usuarios, favoritos, comparativas y porra. ' +
      'Las respuestas basadas en servicios externos incluyen el objeto `meta` ({ cached, stale, updatedAt }); ' +
      '`stale: true` indica que el origen falló y se sirve la última copia válida.'
  },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Sistema' }, { name: 'Autenticación' }, { name: 'Fórmula 1' }, { name: 'Telemetría' },
    { name: 'Mi Paddock' }, { name: 'Comparativas' }, { name: 'Porra' }, { name: 'Administración' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'pitwall_session' }
    },
    schemas: {
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string' },
          details: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } }
        }
      },
      Meta: {
        type: 'object',
        properties: {
          cached: { type: 'boolean' },
          stale: { type: 'boolean', description: 'Copia caducada servida por fallo del origen' },
          updatedAt: { type: 'string', format: 'date-time', nullable: true }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, nombre: { type: 'string' }, email: { type: 'string', format: 'email' },
          rol: { type: 'string', enum: ['USER', 'ADMIN'] }, activo: { type: 'boolean' },
          avatarColor: { type: 'string', example: '#E10600' },
          createdAt: { type: 'string', format: 'date-time' }, ultimoAcceso: { type: 'string', format: 'date-time', nullable: true }
        }
      },
      Session: {
        type: 'object',
        properties: {
          user: ref('User'),
          token: { type: 'string', description: 'JWT. También se emite en la cookie HttpOnly pitwall_session.' }
        }
      },
      Credentials: {
        type: 'object', required: ['email', 'password'],
        properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } }
      },
      Registration: {
        type: 'object', required: ['nombre', 'email', 'password'],
        properties: {
          nombre: { type: 'string', minLength: 2, maxLength: 100 },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8, description: 'Mínimo 8 caracteres con letra y número' }
        }
      },
      Comparison: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, titulo: { type: 'string' }, temporada: { type: 'integer' }, gpRound: { type: 'integer' },
          sessionKey: { type: 'integer' }, driver1Id: { type: 'string' }, driver2Id: { type: 'string' },
          notasAnalisis: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      ComparisonInput: {
        type: 'object', required: ['titulo', 'temporada', 'gpRound', 'sessionKey', 'driver1Id', 'driver2Id'],
        properties: {
          titulo: { type: 'string', maxLength: 150 }, temporada: { type: 'integer' }, gpRound: { type: 'integer' },
          sessionKey: { type: 'integer' }, driver1Id: { type: 'string', example: '14', description: 'Dorsal OpenF1' },
          driver2Id: { type: 'string', example: '55' }, notasAnalisis: { type: 'string', maxLength: 2000 }
        }
      },
      Prediction: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, temporada: { type: 'integer' }, gpRound: { type: 'integer' },
          p1DriverId: { type: 'string' }, p2DriverId: { type: 'string' }, p3DriverId: { type: 'string' },
          fastestLapDriverId: { type: 'string', nullable: true }, points: { type: 'integer', nullable: true },
          exactHits: { type: 'integer' }, status: { type: 'string', enum: ['PENDIENTE', 'EVALUADA'] }
        }
      },
      PredictionInput: {
        type: 'object', required: ['temporada', 'gpRound', 'p1DriverId', 'p2DriverId', 'p3DriverId'],
        properties: {
          temporada: { type: 'integer' }, gpRound: { type: 'integer' },
          p1DriverId: { type: 'string', example: 'norris' }, p2DriverId: { type: 'string', example: 'max_verstappen' },
          p3DriverId: { type: 'string', example: 'russell' }, vueltaRapidaDriverId: { type: 'string', nullable: true }
        }
      },
      LeaderboardEntry: {
        type: 'object',
        properties: {
          rank: { type: 'integer' }, userId: { type: 'integer' }, nombre: { type: 'string' }, avatarColor: { type: 'string' },
          predictions: { type: 'integer' }, evaluated: { type: 'integer' }, totalPoints: { type: 'integer' },
          exactPodiumHits: { type: 'integer' }, accuracyPct: { type: 'number' }
        }
      }
    }
  },
  paths: {
    '/health': {
      get: op('Sistema', 'Estado del servicio y de la base de datos', {
        responses: { 200: response('Servicio operativo'), 503: response('Base de datos no disponible') }
      })
    },
    '/auth/register': {
      post: op('Autenticación', 'Alta de usuario', {
        requestBody: body(ref('Registration')),
        responses: { 201: response('Cuenta creada', ref('Session')), 409: response('Correo ya registrado', ref('Error')), ...pick(400) }
      })
    },
    '/auth/login': {
      post: op('Autenticación', 'Inicio de sesión', {
        requestBody: body(ref('Credentials')),
        responses: { 200: response('Sesión iniciada', ref('Session')), ...pick(400, 401, 403) }
      })
    },
    '/auth/logout': { post: op('Autenticación', 'Cierre de sesión', { responses: { 200: response('Sesión cerrada') } }) },
    '/auth/profile': {
      get: op('Autenticación', 'Perfil y estadísticas del usuario', { security: secured, responses: { 200: response('Perfil'), ...pick(401) } }),
      patch: op('Autenticación', 'Editar nombre y color de avatar', {
        security: secured,
        requestBody: body({ type: 'object', properties: { nombre: { type: 'string' }, avatarColor: { type: 'string', example: '#FF8000' } } }),
        responses: { 200: response('Perfil actualizado'), ...pick(400, 401) }
      })
    },
    '/auth/password': {
      put: op('Autenticación', 'Cambiar contraseña', {
        security: secured,
        requestBody: body({ type: 'object', required: ['currentPassword', 'newPassword'], properties: { currentPassword: { type: 'string' }, newPassword: { type: 'string' } } }),
        responses: { 200: response('Contraseña actualizada'), ...pick(400, 401) }
      })
    },
    '/f1/standings/drivers': { get: op('Fórmula 1', 'Clasificación del mundial de pilotos', { parameters: [season], responses: { 200: response('Clasificación con meta de caché'), ...pick(502) } }) },
    '/f1/standings/constructors': { get: op('Fórmula 1', 'Clasificación del mundial de constructores', { parameters: [season], responses: { 200: response('Clasificación con meta de caché'), ...pick(502) } }) },
    '/f1/calendar': { get: op('Fórmula 1', 'Calendario con horarios UTC de carrera, clasificación y sprint', { parameters: [season], responses: { 200: response('Calendario'), ...pick(502) } }) },
    '/f1/progression': { get: op('Fórmula 1', 'Evolución de puntos ronda a ronda (carrera y sprint)', { parameters: [season], responses: { 200: response('Puntos acumulados por ronda'), ...pick(502) } }) },
    '/f1/results/{season}/{round}': {
      get: op('Fórmula 1', 'Resultado de carrera (round numérico o last)', {
        parameters: [path('season'), path('round', { type: 'string', example: 'last' })],
        responses: { 200: response('Resultado'), ...pick(404, 502) }
      })
    },
    '/f1/qualifying/{season}/{round}': {
      get: op('Fórmula 1', 'Resultado de clasificación', {
        parameters: [path('season'), path('round')],
        responses: { 200: response('Clasificación'), ...pick(404, 502) }
      })
    },
    '/telemetry/sessions': {
      get: op('Telemetría', 'Sesiones OpenF1 de una temporada', {
        parameters: [
          query('year', { type: 'integer' }, 'Temporada'),
          query('sessionName', { type: 'string', example: 'Race' }, 'Race, Qualifying, Sprint o Practice')
        ],
        responses: { 200: response('Sesiones ordenadas cronológicamente'), ...pick(502) }
      })
    },
    '/telemetry/sessions/{sessionKey}/drivers': { get: op('Telemetría', 'Pilotos de una sesión', { parameters: [sessionKey], responses: { 200: response('Pilotos'), ...pick(502) } }) },
    '/telemetry/sessions/{sessionKey}/h2h': {
      get: op('Telemetría', 'Comparativa head-to-head: vueltas, sectores, velocidad punta, stints, clima y race control', {
        parameters: [sessionKey, driverNumberParam('driver1'), driverNumberParam('driver2')],
        responses: { 200: response('Comparativa'), ...pick(400, 502) }
      })
    },
    '/telemetry/sessions/{sessionKey}/h2h/export': {
      get: op('Telemetría', 'Exportación de la comparativa en CSV o PDF', {
        parameters: [
          sessionKey, driverNumberParam('driver1'), driverNumberParam('driver2'),
          query('format', { type: 'string', enum: ['csv', 'pdf'] }, 'Formato de salida', true)
        ],
        responses: {
          200: { description: 'Fichero descargable', content: { 'text/csv': { schema: { type: 'string' } }, 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
          ...pick(400, 404, 502)
        }
      })
    },
    '/telemetry/sessions/{sessionKey}/stints': {
      get: op('Telemetría', 'Stints de neumáticos; con driver incluye degradación estimada', {
        parameters: [sessionKey, query('driver', { type: 'integer' }, 'Dorsal OpenF1')],
        responses: { 200: response('Stints'), ...pick(502) }
      })
    },
    '/telemetry/sessions/{sessionKey}/pits': {
      get: op('Telemetría', 'Paradas en boxes ordenadas de menor a mayor duración', {
        parameters: [sessionKey, query('driver', { type: 'integer' }, 'Dorsal OpenF1')],
        responses: { 200: response('Paradas'), ...pick(502) }
      })
    },
    '/telemetry/sessions/{sessionKey}/weather': { get: op('Telemetría', 'Resumen meteorológico de la sesión', { parameters: [sessionKey], responses: { 200: response('Clima'), ...pick(502) } }) },
    '/telemetry/sessions/{sessionKey}/race-control': { get: op('Telemetría', 'Banderas, Safety Car y VSC', { parameters: [sessionKey], responses: { 200: response('Eventos y vueltas neutralizadas'), ...pick(502) } }) },
    '/paddock/favorites': { get: op('Mi Paddock', 'Pilotos y escuderías favoritos', { security: secured, responses: { 200: response('Favoritos'), ...pick(401) } }) },
    '/paddock/favorites/driver': {
      post: op('Mi Paddock', 'Añadir o quitar un piloto favorito', {
        security: secured,
        requestBody: body({ type: 'object', required: ['driverId'], properties: { driverId: { type: 'string', example: 'alonso' } } }),
        responses: { 200: response('Favoritos actualizados'), ...pick(400, 401) }
      })
    },
    '/paddock/favorites/drivers/reorder': {
      put: op('Mi Paddock', 'Reordenar la prioridad de los pilotos favoritos', {
        security: secured,
        requestBody: body({ type: 'object', required: ['driverIds'], properties: { driverIds: { type: 'array', items: { type: 'string' } } } }),
        responses: { 200: response('Orden actualizado'), ...pick(400, 401) }
      })
    },
    '/paddock/favorites/constructor': {
      post: op('Mi Paddock', 'Añadir o quitar una escudería favorita', {
        security: secured,
        requestBody: body({ type: 'object', required: ['constructorId'], properties: { constructorId: { type: 'string', example: 'ferrari' } } }),
        responses: { 200: response('Favoritos actualizados'), ...pick(400, 401) }
      })
    },
    '/comparisons': {
      get: op('Comparativas', 'Comparativas guardadas del usuario', { security: secured, responses: { 200: response('Listado'), ...pick(401) } }),
      post: op('Comparativas', 'Guardar una comparativa', {
        security: secured, requestBody: body(ref('ComparisonInput')),
        responses: { 201: response('Comparativa creada', ref('Comparison')), ...pick(400, 401) }
      })
    },
    '/comparisons/{id}': {
      patch: op('Comparativas', 'Editar título y notas de análisis', {
        security: secured, parameters: [path('id')],
        requestBody: body({ type: 'object', properties: { titulo: { type: 'string' }, notasAnalisis: { type: 'string' } } }),
        responses: { 200: response('Comparativa actualizada'), ...pick(400, 401, 404) }
      }),
      delete: op('Comparativas', 'Eliminar una comparativa', { security: secured, parameters: [path('id')], responses: { 200: response('Eliminada'), ...pick(401, 404) } })
    },
    '/predictions/leaderboard': {
      get: op('Porra', 'Ranking global (sin datos de contacto) y reglas de puntuación', {
        responses: { 200: response('Ranking', { type: 'object', properties: { rules: { type: 'object' }, leaderboard: { type: 'array', items: ref('LeaderboardEntry') } } }) }
      })
    },
    '/predictions/my-history': { get: op('Porra', 'Historial de predicciones del usuario', { security: secured, responses: { 200: response('Historial'), ...pick(401) } }) },
    '/predictions/user/{temporada}/{round}': {
      get: op('Porra', 'Predicción del usuario para un Gran Premio', {
        security: secured, parameters: [path('temporada'), path('round')],
        responses: { 200: response('Predicción o null'), ...pick(401) }
      })
    },
    '/predictions': {
      post: op('Porra', 'Crear o actualizar la predicción de un Gran Premio', {
        security: secured, requestBody: body(ref('PredictionInput')),
        responses: {
          200: response('Predicción actualizada'), 201: response('Predicción creada'),
          409: response('Predicción ya evaluada', ref('Error')), ...pick(400, 401, 403, 404)
        }
      })
    },
    '/admin/users': { get: op('Administración', 'Listado de usuarios', { security: secured, responses: { 200: response('Usuarios'), ...pick(401, 403) } }) },
    '/admin/users/{id}/role': {
      patch: op('Administración', 'Cambiar el rol de un usuario', {
        security: secured, parameters: [path('id')],
        requestBody: body({ type: 'object', required: ['rol'], properties: { rol: { type: 'string', enum: ['USER', 'ADMIN'] } } }),
        responses: { 200: response('Usuario actualizado'), ...pick(400, 401, 403, 404) }
      })
    },
    '/admin/users/{id}/status': {
      patch: op('Administración', 'Activar o desactivar una cuenta', {
        security: secured, parameters: [path('id')],
        requestBody: body({ type: 'object', required: ['activo'], properties: { activo: { type: 'boolean' } } }),
        responses: { 200: response('Usuario actualizado'), ...pick(400, 401, 403, 404) }
      })
    },
    '/admin/porra/evaluate': {
      post: op('Administración', 'Sincronizar el resultado oficial y puntuar las predicciones pendientes', {
        security: secured,
        requestBody: body({ type: 'object', required: ['temporada', 'gpRound'], properties: { temporada: { type: 'integer' }, gpRound: { type: 'integer' } } }),
        responses: { 200: response('Resumen de la evaluación'), ...pick(400, 401, 403, 404, 502) }
      })
    },
    '/admin/system/status': { get: op('Administración', 'Conectividad, latencias y métricas de caché', { security: secured, responses: { 200: response('Estado'), ...pick(401, 403) } }) },
    '/admin/cache': {
      delete: op('Administración', 'Purgar la caché (total o por prefijo)', {
        security: secured, parameters: [query('prefix', { type: 'string', example: 'openf1:' }, 'Prefijo de clave')],
        responses: { 200: response('Entradas eliminadas'), ...pick(401, 403) }
      })
    },
    '/admin/audit-logs': {
      get: op('Administración', 'Registro de auditoría paginado', {
        security: secured,
        parameters: [
          query('page', { type: 'integer', default: 1 }), query('limit', { type: 'integer', default: 25, maximum: 100 }),
          query('action', { type: 'string' }, 'Filtrar por acción'), query('userId', { type: 'integer' })
        ],
        responses: { 200: response('Página de registros'), ...pick(401, 403) }
      })
    }
  }
};

module.exports = spec;
