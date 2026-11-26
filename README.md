# PitWall

Plataforma web de análisis estadístico, comparativa de telemetría avanzada, estrategia de neumáticos, seguimiento personalizado y porra de podios para Fórmula 1.

> **Trabajo de Fin de Grado (TFG) — 2.º Curso de Desarrollo de Aplicaciones Web (DAW)**  
> **Centro:** I.E.S. Julián Marías (Valladolid)  
> **Autor:** Daniel San Miguel López  
> **Curso académico:** 2026/2027

---

## 1. Módulos y funcionalidades

1. **Mi Paddock y Centro de Temporada:**
   - Cuenta atrás hacia el próximo Gran Premio y conversión de horarios a `Europe/Madrid`.
   - Seguimiento personalizado de pilotos (con reordenación de prioridad y comparativa frente al compañero de equipo) y escuderías favoritas.
   - Clasificaciones WDC/WCC con proporción de puntos respecto al líder, gráfica de evolución ronda a ronda y calendario oficial.
2. **Telemetría Head-to-Head:**
   - Consumo de sesiones de OpenF1 (Carrera, Clasificación, Sprint y Libres).
   - Gráfica de ritmo por vuelta con filtro de vueltas limpias (exclusión de boxes, SC/VSC y anomalías).
   - Comparativa de mejores sectores S1/S2/S3 (código FIA morado/verde/amarillo) y velocidad punta (`st_speed`).
   - Barras proporcionales de stints con compuesto Pirelli (`[S]`, `[M]`, `[H]`, `[I]`, `[W]`) y estimación de degradación por regresión lineal.
   - Condiciones de pista, eventos de dirección de carrera, guardado de análisis con notas y exportación en **CSV** y **PDF**.
3. **Pit-Stop Analytics y Porra del GP:**
   - Ranking de paradas en boxes ordenado por duración.
   - Pronóstico de podio (P1, P2, P3) más vuelta rápida con bloqueo horario al inicio de la clasificación, cálculo automático de puntos y ranking global.
4. **Cuenta y Gestión de Análisis:**
   - Registro e inicio de sesión (`bcryptjs` + JWT en cookie `HttpOnly` / cabecera Bearer), edición de perfil, cambio de contraseña, gestión CRUD de comparativas guardadas e historial de porras.
5. **Panel de Administración (RBAC rol `ADMIN`):**
   - Gestión de cuentas (rol y activación/desactivación), consola de evaluación de la porra frente a Jolpica-F1, monitor en vivo de servicios/caché (`api_cache`) con purga manual y visor paginado de `audit_logs`.

---

## 2. Arquitectura del repositorio

```text
tfgDAW/
├── .env.example                 # Plantilla de variables para Docker en produccion
├── DEPLOY.md                    # Guia de despliegue en VPS (HTTPS) y Cloud
├── docker-compose.yml           # Entorno de desarrollo con hot-reload
├── docker-compose.prod.yml      # Entorno de produccion (PostgreSQL + Backend + Nginx)
├── database/
│   ├── schema.sql               # Esquema PostgreSQL 16 (7 tablas, 3FN, indices)
│   └── seed.sql                 # Datos iniciales de desarrollo
├── nginx/
│   ├── nginx.prod.conf          # Proxy inverso Nginx con cabeceras de seguridad
│   └── nginx.ssl.conf.template  # Plantilla TLS 1.2/1.3 para Certbot / Let's Encrypt
├── backend/
│   ├── Dockerfile               # Build multi-stage non-root con healthcheck
│   ├── .env.example
│   ├── src/
│   │   ├── app.js               # Configuracion Express, Helmet, CORS, Rate Limit, Swagger
│   │   ├── index.js             # Arranque y apagado controlado
│   │   ├── config/env.js        # Validacion de variables de entorno
│   │   ├── db/index.js          # Conector dual PostgreSQL / SQLite con transacciones
│   │   ├── middlewares/         # auth, rateLimit, validate (Zod)
│   │   ├── schemas/             # Esquemas Zod
│   │   ├── services/            # cacheService, jolpicaService, openf1Service, exportService, porraScoringService, auditService
│   │   ├── controllers/         # Controladores REST
│   │   ├── routes/              # Enrutador central /api
│   │   └── docs/openapi.js      # Especificacion OpenAPI 3.0 (/api/docs)
│   └── tests/                   # Suite Vitest + Supertest
└── frontend/
    ├── Dockerfile               # Build Vite + Nginx unprivileged non-root
    ├── nginx.conf
    ├── .env.example
    └── src/
        ├── App.jsx
        ├── context/AuthContext.jsx
        ├── services/api.js
        ├── utils/               # f1Colors.js, dateUtils.js
        └── components/          # Layout, MiPaddock, Telemetry, Porra, Auth, Admin
```

---

## 3. Puesta en marcha en desarrollo

### Opción A: Ejecución local directa con Node.js 20+

Si no hay una instancia de PostgreSQL escuchando en local, en entorno de desarrollo el backend inicializa automáticamente `database/pitwall.sqlite` aplicando `schema.sql` y `seed.sql`.

```bash
# Terminal 1: Backend API + Swagger (/api/docs)
cd backend
cp .env.example .env
npm install
npm run dev

# Terminal 2: Frontend Vite
cd frontend
npm install
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **API Health:** `http://localhost:4000/api/health`
- **Documentación OpenAPI:** `http://localhost:4000/api/docs`

### Opción B: Contenedores Docker de desarrollo

```bash
docker compose up -d --build
```

### Tests automatizados y build de producción

```bash
cd backend && npm test
cd ../frontend && npm run build
```

---

## 4. Despliegue en producción

Consulta [DEPLOY.md](DEPLOY.md) para desplegar en internet mediante `docker-compose.prod.yml`, Nginx con TLS/Certbot o servicios cloud gestionados.

---

## 5. Cuentas de prueba (solo entorno de desarrollo / seed)

Contraseña unificada para los usuarios sembrados por `database/seed.sql`: `PitWall2026!`

| Nombre | Correo electrónico | Rol |
|---|---|---|
| Daniel San Miguel López | `danielsanmiguel@educa.jcyl.es` | `ADMIN` |
| Carlos Morales Gómez | `carlos.morales@pitwall.es` | `USER` |
| Elena Vega Romero | `elena.vega@pitwall.es` | `USER` |
| Marcos Rivas Quintana | `marcos.rivas@pitwall.es` | `USER` |
| Lucía Serrano Benítez | `lucia.serrano@pitwall.es` | `USER` (desactivada) |
