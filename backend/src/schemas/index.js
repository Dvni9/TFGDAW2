const { z } = require('zod');

const season = z.coerce.number().int().min(1950).max(2100);
const positiveInt = z.coerce.number().int().positive();
const driverSlug = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{2,50}$/, 'Identificador de piloto no válido');
const driverNumber = z.coerce.number().int().min(1).max(99);
const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color hexadecimal no válido (#RRGGBB)');

const password = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')
  .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra')
  .regex(/\d/, 'La contraseña debe incluir al menos un número');

const email = z.string().trim().toLowerCase().email('Correo electrónico no válido').max(150);

const auth = {
  register: {
    body: z.object({
      nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
      email,
      password
    })
  },
  login: {
    body: z.object({ email, password: z.string().min(1, 'La contraseña es obligatoria').max(72) })
  },
  updateProfile: {
    body: z
      .object({
        nombre: z.string().trim().min(2).max(100).optional(),
        avatarColor: hexColor.optional()
      })
      .refine((v) => v.nombre !== undefined || v.avatarColor !== undefined, 'Indica al menos un campo a modificar')
  },
  changePassword: {
    body: z.object({
      currentPassword: z.string().min(1, 'Indica la contraseña actual').max(72),
      newPassword: password
    })
  }
};

const f1 = {
  season: { query: z.object({ season: season.optional() }) },
  results: {
    params: z.object({
      season,
      round: z.union([z.literal('last'), z.coerce.number().int().min(1).max(40)])
    })
  },
  round: { params: z.object({ season, round: z.coerce.number().int().min(1).max(40) }) }
};

const telemetry = {
  sessions: {
    query: z.object({
      year: season.optional(),
      sessionName: z.string().trim().max(30).optional()
    })
  },
  session: { params: z.object({ sessionKey: positiveInt }) },
  headToHead: {
    params: z.object({ sessionKey: positiveInt }),
    query: z
      .object({ driver1: driverNumber, driver2: driverNumber })
      .refine((v) => v.driver1 !== v.driver2, 'Selecciona dos pilotos distintos')
  },
  export: {
    params: z.object({ sessionKey: positiveInt }),
    query: z
      .object({ driver1: driverNumber, driver2: driverNumber, format: z.enum(['csv', 'pdf']) })
      .refine((v) => v.driver1 !== v.driver2, 'Selecciona dos pilotos distintos')
  },
  byDriver: {
    params: z.object({ sessionKey: positiveInt }),
    query: z.object({ driver: driverNumber.optional() })
  }
};

const paddock = {
  toggleDriver: { body: z.object({ driverId: driverSlug }) },
  toggleConstructor: { body: z.object({ constructorId: driverSlug }) },
  reorder: {
    body: z.object({
      driverIds: z
        .array(driverSlug)
        .min(1)
        .max(30)
        .refine((ids) => new Set(ids).size === ids.length, 'La lista contiene pilotos repetidos')
    })
  }
};

const dorsal = z.string().trim().regex(/^\d{1,3}$/, 'Dorsal no válido');

const comparisons = {
  create: {
    body: z
      .object({
        titulo: z.string().trim().min(1, 'El título es obligatorio').max(150),
        temporada: season,
        gpRound: z.coerce.number().int().min(0).max(40),
        sessionKey: positiveInt,
        driver1Id: dorsal,
        driver2Id: dorsal,
        notasAnalisis: z.string().max(2000).default('')
      })
      .refine((v) => v.driver1Id !== v.driver2Id, 'Selecciona dos pilotos distintos')
  },
  update: {
    params: z.object({ id: positiveInt }),
    body: z
      .object({
        titulo: z.string().trim().min(1).max(150).optional(),
        notasAnalisis: z.string().max(2000).optional()
      })
      .refine((v) => v.titulo !== undefined || v.notasAnalisis !== undefined, 'Indica al menos un campo a modificar')
  },
  byId: { params: z.object({ id: positiveInt }) }
};

const predictions = {
  save: {
    body: z
      .object({
        temporada: season,
        gpRound: z.coerce.number().int().min(1).max(40),
        p1DriverId: driverSlug,
        p2DriverId: driverSlug,
        p3DriverId: driverSlug,
        vueltaRapidaDriverId: driverSlug.nullish()
      })
      .refine(
        (v) => new Set([v.p1DriverId, v.p2DriverId, v.p3DriverId]).size === 3,
        'No puedes repetir el mismo piloto en el podio'
      )
  },
  byRound: {
    params: z.object({ temporada: season, round: z.coerce.number().int().min(1).max(40) })
  }
};

const admin = {
  userId: { params: z.object({ id: positiveInt }) },
  role: {
    params: z.object({ id: positiveInt }),
    body: z.object({ rol: z.enum(['USER', 'ADMIN']) })
  },
  status: {
    params: z.object({ id: positiveInt }),
    body: z.object({ activo: z.boolean() })
  },
  evaluate: {
    body: z.object({ temporada: season, gpRound: z.coerce.number().int().min(1).max(40) })
  },
  auditLogs: {
    query: z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(25),
      action: z.string().trim().max(80).optional(),
      userId: positiveInt.optional()
    })
  },
  purgeCache: {
    query: z.object({ prefix: z.string().trim().max(100).default('') })
  }
};

module.exports = { auth, f1, telemetry, paddock, comparisons, predictions, admin };
