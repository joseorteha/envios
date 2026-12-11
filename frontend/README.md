# Frontend — Toma y Va

Aplicación web en **Next.js 16** (App Router, React 19, TypeScript) con **Tailwind CSS 4**,
mapas de **OpenStreetMap** con Leaflet y animaciones con Motion. Se instala como app (PWA).

Para levantar todo con Docker, ver el [README de la raíz](../README.md).

## Desarrollo

```powershell
docker compose up -d db backend   # desde la raíz del repositorio
cd frontend
npm install
npm run dev                       # http://localhost:3000
```

El frontend reenvía `/api/*` al backend (`BACKEND_URL`, por defecto `http://localhost:8000`).

Variables opcionales (en Vercel, *Settings → Environment Variables*):

| Variable | Para qué |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | Monitoreo de errores con Sentry. Vacía = apagado (no se descarga nada de Sentry). |
| `NEXT_PUBLIC_SENTRY_ENTORNO` | Nombre del entorno en Sentry (`produccion` por defecto). |

Las rutas, la distancia por calles y el tiempo de llegada salen de OSRM (Open Source Routing
Machine), un motor de rutas gratuito que calcula caminos por las calles reales de OpenStreetMap
(`src/lib/ruta.ts`). La app le hace a lo más dos peticiones a la vez y, si no responde, usa la
línea recta.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción (salida `standalone`) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Revisión de tipos |

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/app/` | Pantallas por rol: `cliente/`, `repartidor/`, `admin/`, más acceso, pedido y perfil |
| `src/componentes/` | Componentes de interfaz, mapas y seguimiento |
| `src/lib/` | Cliente de la API, sesión, tipos, formatos y rutas por calle |
| `public/marca/` | Logotipos e íconos de la identidad Toma y Va |
