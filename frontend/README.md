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
