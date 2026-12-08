# Despliegue

| Parte | Dónde | Cómo se actualiza |
|---|---|---|
| Frontend (Next.js) | Vercel | Vercel publica cada push a `main` (y crea vistas previas de cada PR) |
| Backend (Django) + PostgreSQL | VPS con Docker | GitHub Actions ([`deploy.yml`](../.github/workflows/deploy.yml)) cuando el CI pasa en `main` |

```text
push a main ──► CI (pytest, lint, build) ──► Despliegue:
                                              1. construye la imagen del backend
                                              2. la publica en ghcr.io/joseorteha/envios-backend:<commit>
                                              3. por SSH: respaldo de la base → docker compose pull → up -d
```

## Archivos

| Archivo | Para qué |
|---|---|
| `docker-compose.prod.yml` | PostgreSQL (sin puertos abiertos), backend y Caddy |
| `Caddyfile` | HTTPS automático con Let's Encrypt para `DOMINIO_API` |
| `desplegar.sh` | Respaldo, descarga de la imagen, reinicio y espera a que el backend responda |
| `.env.example` | Variables de producción; el `.env` real vive solo en `/opt/envios/.env` |

## Vercel

- Root Directory: `frontend`
- Variable de entorno: `BACKEND_URL=https://<DOMINIO_API>`

## Operación en el VPS

```bash
cd /opt/envios
docker compose -f docker-compose.prod.yml ps            # estado
docker compose -f docker-compose.prod.yml logs -f backend
cat version-actual                                      # commit desplegado
sh desplegar.sh <sha-de-un-commit-anterior>             # regresar a una versión anterior
ls respaldos/                                           # respaldos de la base (últimos 10)
```

Restaurar un respaldo:

```bash
gunzip -c respaldos/<archivo>.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -U envios envios
```

También se puede lanzar un despliegue a mano desde **Actions → Despliegue → Run workflow**.
