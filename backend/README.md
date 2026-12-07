# Backend — API de envíos y recolección (Zongolica)

Django 5.2 + Django REST Framework + PostgreSQL 17. Autenticación con JWT.

Para levantar todo (base, backend y frontend) con Docker, ver el [README de la raíz](../README.md).

## Arranque en desarrollo sin Docker (Windows / PowerShell)

```powershell
# 1. Base de datos (desde la raíz del repo)
docker compose up -d db

# 2. Entorno de Python (desde backend/)
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env   # y pon una SECRET_KEY propia

# 3. Tablas y administrador
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py createsuperuser

# 4. Servidor
.\.venv\Scripts\python manage.py runserver
```

- Documentación interactiva de la API: http://localhost:8000/api/docs/
- Panel de Django: http://localhost:8000/django-admin/
- Pruebas: `.\.venv\Scripts\python -m pytest`
- Respaldo de la base (RNF-12): `.\scripts\respaldo.ps1` → `respaldos/envios_AAAAMMDD_HHMMSS.sql.gz`.
  Restaurar: `.\scripts\respaldo.ps1 -Restaurar .\respaldos\<archivo>.sql.gz`

## Seguridad (RNF-01)

- Contraseñas cifradas con PBKDF2 (Django) y validadas con las reglas de Django.
- Permisos por rol validados en el servidor en cada petición; una cuenta pendiente o desactivada no puede operar aunque tenga un token vigente.
- Tokens JWT: acceso de 1 hora, refresco de 7 días con rotación; al cerrar sesión el token de refresco se invalida (lista negra).
- Límite de 10 intentos por minuto en registro, inicio de sesión y recuperación de contraseña (`LIMITE_ACCESO` en `.env`).

## Reglas de negocio implementadas

| # | Regla | Dónde |
|---|---|---|
| 1 | Tarifa fija por servicio, la cambia el administrador | `catalogos.ConfiguracionServicio`, `PATCH /api/configuracion/` |
| 2 | Zona de cobertura: círculo (centro + radio) que el administrador ajusta en el mapa; los puntos de recolección y entrega deben quedar dentro | `catalogos.ConfiguracionServicio`, `catalogos/geo.py` |
| 3 | Bolsa de pedidos: el primero que acepta se lo queda (bloqueo `SELECT … FOR UPDATE`); "rechazar" = ocultar | `pedidos/servicios.py` |
| 4 | Cliente cancela solo en *pendiente* o *aceptado*; repartidor puede soltar un pedido *aceptado* con motivo; admin cancela en cualquier estado no final | `pedidos/servicios.py` |
| 5 | Repartidores se registran *pendientes* y el admin los aprueba | `usuarios`, `POST /api/admin/usuarios/{id}/aprobar/` |
| 6 | Al entregar, el repartidor confirma si recibió el efectivo | `POST /api/pedidos/{id}/entregar/` |
| 7 | Notificaciones solo dentro de la plataforma | `notificaciones` |
| 8 | Recuperar contraseña por correo (en desarrollo se imprime en consola) | `/api/auth/password/recuperar/` |

## Endpoints principales

| Método | Ruta | Quién |
|---|---|---|
| POST | `/api/auth/registro/` | público (cliente o repartidor) |
| POST | `/api/auth/login/` · `/api/auth/token/refrescar/` · `/api/auth/logout/` | público (logout recibe el token de refresco) |
| GET/PATCH | `/api/auth/yo/` | cualquier usuario |
| GET/PATCH | `/api/configuracion/` (tarifa y zona) | GET público · PATCH admin |
| GET/POST | `/api/pedidos/` (`?activos=true`, `?finalizados=true`, `?estado=`) | cliente: los suyos · repartidor: asignados · admin: todos |
| GET | `/api/pedidos/disponibles/` | repartidor aprobado |
| POST | `/api/pedidos/{id}/aceptar/` · `ocultar/` · `avanzar/` · `entregar/` · `confirmar-pago/` · `soltar/` | repartidor |
| POST | `/api/pedidos/{id}/cancelar/` | cliente o admin |
| GET | `/api/pedidos/{id}/historial/` | participantes y admin |
| GET/POST | `/api/pedidos/{id}/ubicacion/` | GET: cliente, repartidor asignado y admin · POST: repartidor asignado (solo *en recolección* o *en camino*) |
| GET/POST | `/api/notificaciones/` · `sin-leer/` · `{id}/leer/` · `leer-todas/` | cualquier usuario |
| GET/POST | `/api/admin/usuarios/` · `{id}/aprobar/` · `desactivar/` · `reactivar/` | admin |
| GET | `/api/admin/pagos/` · `/api/admin/bitacora/` · `/api/admin/reportes/resumen/?desde=&hasta=` | admin |

## Mapa y seguimiento

- Los pedidos guardan coordenadas de recolección y entrega (más calle, colonia o barrio y referencias como texto libre). No hay catálogo de colonias.
- La bolsa de disponibles muestra solo una ubicación aproximada (cuadrícula de ~250 m); la dirección exacta se ve al aceptar.
- El repartidor comparte su ubicación mientras tiene la app abierta y el pedido va *en recolección* o *en camino*; se guarda solo la última posición y se borra al entregar, soltar o cancelar.
