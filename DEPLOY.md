# Guía de Despliegue en Producción — PitWall

Esta guía recoge el procedimiento completo para publicar **PitWall** en internet tanto en un servidor privado virtual (VPS) con Docker Compose y HTTPS como en una arquitectura cloud gestionada.

---

## 1. Requisitos previos y generación de secretos

Antes de desplegar en un entorno público:

1. No utilices las cuentas ni contraseñas del seeder de desarrollo. En producción `AUTO_SEED` debe permanecer en `false`.
2. Genera una contraseña robusta para PostgreSQL y un secreto JWT aleatorio de al menos 48 bytes:

```bash
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log('POSTGRES_PASSWORD=' + require('crypto').randomBytes(24).toString('base64url'))"
```

---

## 2. Opción A — VPS con Docker Compose, Dominio Propio y HTTPS

### 2.1. Preparación del servidor (Ubuntu / Debian)

```bash
sudo apt update && sudo apt install -y ca-certificates curl git ufw gettext-base
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER

# Cortafuegos: permitir únicamente SSH, HTTP y HTTPS
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
```

Vuelve a iniciar sesión SSH para aplicar el grupo `docker`.

### 2.2. Clonado y configuración de `.env`

```bash
git clone <URL_DEL_REPOSITORIO> pitwall
cd pitwall
cp .env.example .env
mkdir -p certbot/www nginx/ssl
```

Edita `.env` con tus valores reales:

```env
DOMAIN=pitwall.tudominio.com
HTTP_PORT=80
HTTPS_PORT=443

POSTGRES_DB=pitwall
POSTGRES_USER=pitwall
POSTGRES_PASSWORD=<CONTRASENA_SEGURA_GENERADA>
DB_HOST=postgres
DB_PORT=5432
DB_SSL=false

NODE_ENV=production
PORT=4000
DB_ENGINE=postgres
AUTO_SEED=false
TRUST_PROXY=true

JWT_SECRET=<SECRETO_HEX_GENERADO>
JWT_EXPIRES_IN=12h
COOKIE_SECURE=true

ALLOWED_ORIGINS=https://pitwall.tudominio.com
VITE_API_BASE=/api

OPENF1_BASE_URL=https://api.openf1.org/v1
JOLPICA_BASE_URL=https://api.jolpi.ca/ergast/f1
DEFAULT_SEASON=2026
```

### 2.3. Primer arranque (HTTP para verificación ACME)

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
```

Comprueba que `pitwall-db`, `pitwall-backend` y `pitwall-proxy` aparecen como `healthy` y que el puerto `5432` no está publicado al exterior.

### 2.4. Emisión de certificado TLS con Let's Encrypt (Certbot)

Con el registro DNS `A` del dominio apuntando a la IP del VPS:

```bash
sudo apt install -y certbot

# 1. Emitir certificado usando el webroot servido por Nginx en /.well-known/acme-challenge/
sudo certbot certonly --webroot \
  -w $(pwd)/certbot/www \
  -d pitwall.tudominio.com \
  --email tu-correo@tudominio.com \
  --agree-tos --no-eff-email

# 2. Copiar certificados con permisos de lectura para el contenedor Nginx unprivileged (UID 101)
sudo cp /etc/letsencrypt/live/pitwall.tudominio.com/fullchain.pem nginx/ssl/fullchain.pem
sudo cp /etc/letsencrypt/live/pitwall.tudominio.com/privkey.pem nginx/ssl/privkey.pem
sudo chown 101:101 nginx/ssl/fullchain.pem nginx/ssl/privkey.pem
sudo chmod 640 nginx/ssl/fullchain.pem nginx/ssl/privkey.pem

# 3. Generar configuracion Nginx HTTPS a partir de la plantilla
DOMAIN=pitwall.tudominio.com envsubst '${DOMAIN}' < nginx/nginx.ssl.conf.template > nginx/nginx.ssl.conf
```

A continuación, actualiza el bloque `volumes` de `frontend` en `docker-compose.prod.yml` para montar la configuración TLS:

```yaml
    volumes:
      - ./nginx/nginx.ssl.conf:/etc/nginx/conf.d/default.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
      - ./certbot/www:/var/www/certbot:ro
```

Recarga el proxy:

```bash
docker compose -f docker-compose.prod.yml up -d --force-recreate frontend
```

Para automatizar la renovación cada 90 días, crea `/etc/letsencrypt/renewal-hooks/deploy/pitwall-reload.sh` (ejecutable con `chmod +x`) copiando `fullchain.pem` y `privkey.pem` a `nginx/ssl/`, ajustando `chown 101:101` y ejecutando `docker exec pitwall-proxy nginx -s reload`.

### 2.5. Alternativa sin abrir puertos: Cloudflare Tunnel

Si prefieres no exponer el puerto 80/443 directamente o publicar tras CG-NAT:

1. Mantén `nginx.prod.conf` escuchando en `HTTP_PORT=8080` vinculado a localhost (`127.0.0.1:8080:8080`).
2. Instala `cloudflared` en el VPS y apunta el túnel del dominio `https://pitwall.tudominio.com` hacia `http://127.0.0.1:8080`.
3. Mantén `COOKIE_SECURE=true`, `TRUST_PROXY=true` y `ALLOWED_ORIGINS=https://pitwall.tudominio.com`.

---

## 3. Opción B — Despliegue Cloud Gestionado (Frontend + Backend + BBDD)

### 3.1. Base de datos PostgreSQL gestionada (Neon / Render Postgres)

1. Crea una base de datos PostgreSQL 16 (`pitwall`).
2. Ejecuta el esquema inicial contra la cadena de conexión proporcionada:

```bash
psql "<DATABASE_URL>" -f database/schema.sql
```

### 3.2. Backend API (Render o Railway)

- **Directorio raíz (Root Directory):** `backend`
- **Comando de build:** `npm ci --omit=dev`
- **Comando de arranque:** `npm start`
- **Healthcheck Path:** `/api/health`
- **Variables de entorno:**
  - `NODE_ENV=production`
  - `PORT=4000`
  - `DB_ENGINE=postgres`
  - `DB_HOST`, `DB_PORT=5432`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`
  - `DATABASE_DIR=../database` (o copia `database/schema.sql` si la plataforma aisla la subcarpeta `backend`)
  - `AUTO_SEED=false`
  - `TRUST_PROXY=true`
  - `JWT_SECRET=<SECRETO_HEX_GENERADO>`
  - `JWT_EXPIRES_IN=12h`
  - `COOKIE_SECURE=true`
  - `ALLOWED_ORIGINS=https://pitwall.vercel.app` (tu dominio de frontend)

### 3.3. Frontend SPA (Vercel o Netlify)

- **Directorio raíz (Root Directory):** `frontend`
- **Comando de build:** `npm run build`
- **Directorio de salida:** `dist`
- **Variables de entorno:**
  - `VITE_API_BASE=https://api.tudominio.com/api`

---

## 4. Alta de la primera cuenta administradora y verificación

Con `AUTO_SEED=false`, la base de datos arranca limpia sin usuarios de prueba:

1. Registra tu cuenta desde la interfaz web (`Cuenta y Análisis -> Crear cuenta`).
2. Promociona esa cuenta a rol `ADMIN` directamente en PostgreSQL:

```bash
docker exec -it pitwall-db psql -U pitwall -d pitwall \
  -c "UPDATE usuarios SET rol = 'ADMIN' WHERE email = 'tu-correo@tudominio.com';"
```

3. Verifica los endpoints públicos y las cabeceras de seguridad:

```bash
curl -fsS https://pitwall.tudominio.com/api/health
curl -I https://pitwall.tudominio.com/ | grep -iE "strict-transport-security|x-frame-options|x-content-type-options|content-security-policy"
```

4. Comprueba que la documentación interactiva responde en `https://pitwall.tudominio.com/api/docs`.

---

## 5. Copias de seguridad y restauración

```bash
# Respaldo comprimido de PostgreSQL
docker exec pitwall-db pg_dump -U pitwall -Fc pitwall > backup_pitwall_$(date +%F).dump

# Restauracion en una instancia limpia
cat backup_pitwall_2026-11-26.dump | docker exec -i pitwall-db pg_restore -U pitwall -d pitwall --clean --if-exists
```
