# BolsaTrabajo — KODENT (KodexEntwickler)

Bolsa de trabajo: los empleadores publican vacantes; los candidatos arman su CV y se postulan.
El sistema es solo intermediario: no cobra, no envía correos ni SMS. El empleador contacta al candidato con el teléfono y correo que se guardan.

## Estructura
- `backend/` Java 21 + Spring Boot 3.3 (JDBC, JWT en cookie httpOnly, OpenPDF)
- `frontend/` React + TypeScript + Vite + Tailwind (servido por Nginx)
- `database/bolsa_trabajo_creacion_bd.sql` esquema SQL Server (v1.3: incluye `usuario.debe_cambiar_contrasena`)
- `docker/db/` imagen de SQL Server 2019 con Full-Text; crea la base al primer arranque
- `docker-compose.yml` desarrollo local · `render.yaml` despliegue en Render
- `e2e/` pruebas Playwright · `backend/src/test` pruebas JUnit

## Ejecutar en local
```bash
cp .env.example .env        # ajusta valores
docker compose up --build
```
- Web: http://localhost:8080 · API: http://localhost:8081/actuator/health
- Administrador inicial: `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` (se obliga a cambiar la contraseña al entrar).
- La primera vez SQL Server tarda ~1 min en crear la base; la API reintenta sola.
- Con `VERIFICATION_MODE=AUTO` las cuentas de empleado nacen verificadas (solo desarrollo). En producción usa `ADMIN`: el administrador las verifica en el panel.

## Pruebas
```bash
cd backend && mvn verify                       # JUnit
cd e2e && npm install && npx playwright install chromium && npm test   # con la app arriba
```

## Despliegue en Render
1. Sube el repositorio a GitHub. 2. En Render: *New > Blueprint* y elige el repo (`render.yaml`).
3. Captura `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD` y `CLOUDINARY_URL` cuando lo pida.
4. `bolsa-db` necesita plan con ≥ 2 GB de RAM y disco persistente de 10 GB (límite de SQL Server Express).

## Pendientes conocidos
- Método definitivo de verificación de cuentas de empleado (hoy: manual por administrador).
- Revisión legal del aviso de privacidad y de la conservación indefinida de datos.
- Migraciones con Flyway para cambios futuros del esquema.
