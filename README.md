<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:36278B,100:FF795D&height=210&section=header&text=Toma%20y%20Va&fontSize=64&fontColor=FBF3E5&fontAlignY=36&animation=fadeIn&desc=Env%C3%ADos%20y%20recolecci%C3%B3n%20en%20Zongolica&descAlignY=58&descSize=20" alt="Toma y Va" width="100%" />

<img src="frontend/public/marca/imagotipo-horizontal-color.svg" alt="Logotipo de Toma y Va" height="56" />

<a href="#-qué-es">
  <img src="https://readme-typing-svg.demolab.com?font=Bricolage+Grotesque&weight=700&size=22&pause=1200&color=36278B&center=true&vCenter=true&width=640&lines=Env%C3%ADos+y+recolecci%C3%B3n+de+paquetes;Sigue+al+repartidor+en+el+mapa;Pago+en+efectivo+al+recibir;Cliente+%C2%B7+Repartidor+%C2%B7+Administrador" alt="Envíos y recolección de paquetes" />
</a>

[![CI](https://github.com/joseorteha/envios/actions/workflows/ci.yml/badge.svg)](https://github.com/joseorteha/envios/actions/workflows/ci.yml)
![Next.js](https://badgen.net/static/Next.js/16/211735)
![React](https://badgen.net/static/React/19/36278B)
![Django](https://badgen.net/static/Django/5.2/21603d)
![PostgreSQL](https://badgen.net/static/PostgreSQL/17/164d82)
![Docker](https://badgen.net/static/Docker/Compose/36278B?icon=docker)
![PWA](https://badgen.net/static/PWA/instalable/FF795D)

</div>

## 📦 ¿Qué es?

**Toma y Va** es una plataforma web que funciona como intermediaria entre las personas que necesitan
**enviar o recoger paquetes** y los **repartidores locales** de la cabecera municipal de Zongolica, Veracruz.

El cliente registra su pedido marcando en el mapa dónde se recoge y dónde se entrega; un repartidor
aprobado lo acepta, y el cliente sigue el recorrido en vivo hasta que el paquete llega. El servicio
se paga **en efectivo al recibir**, con una tarifa fija que define el administrador.

<div align="center">
  <img src="docs/capturas/ruta-animada.gif" alt="Ilustración animada: el repartidor avanza por las calles de A a B" width="360" />
</div>

## 🛠️ Tecnologías

<div align="center">

<a href="https://skillicons.dev">
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,py,django,postgres,docker,githubactions&perline=9" alt="Next.js, React, TypeScript, Tailwind, Python, Django, PostgreSQL, Docker y GitHub Actions" />
</a>

</div>

| Capa | Tecnología | Para qué se usa |
|---|---|---|
| **Frontend** | Next.js 16 · React 19 · TypeScript | Aplicación web por rol (App Router), instalable como PWA |
| **Estilos** | Tailwind CSS 4 · Bricolage Grotesque | Identidad visual de Toma y Va (papel, tinta, iris y coral) |
| **Mapas** | Leaflet · React Leaflet · OpenStreetMap | Selección de puntos, zona de servicio y seguimiento en vivo |
| **Rutas** | OSRM (routing.openstreetmap.de) | Motor de rutas gratuito sobre las calles reales de OpenStreetMap: trazo del recorrido, distancia por calles y tiempo estimado de llegada |
| **Animación** | Motion · anime.js | Transiciones, ilustraciones y elementos que aparecen al hacer scroll |
| **Backend** | Django 5.2 · Django REST Framework | API REST, reglas de negocio y panel de Django |
| **Autenticación** | Simple JWT | Tokens de acceso y refresco con rotación y lista negra |
| **Documentación API** | drf-spectacular | Swagger en `/api/docs/` |
| **Base de datos** | PostgreSQL 17 | Pedidos, usuarios, pagos, bitácora y notificaciones |
| **Infraestructura** | Docker Compose · GitHub Actions | Levantar todo con un comando y CI en cada PR |

## ✨ Funciones por rol

<table>
<tr>
<td width="33%" valign="top">

### 🧍 Cliente
- Registro e inicio de sesión
- Pedido de **envío** o **recolección** marcando A y B en el mapa
- Validación de que ambos puntos queden dentro de la zona
- Seguimiento en vivo del repartidor
- Cancelación mientras el repartidor no sale a recoger
- Historial de pedidos y notificaciones

</td>
<td width="33%" valign="top">

### 🛵 Repartidor
- Registro sujeto a aprobación del administrador
- Bolsa de pedidos disponibles en **lista** o **mapa**
- Ubicación aproximada hasta aceptar (privacidad del cliente)
- El primero que acepta se queda con el pedido
- Avance por estados con un control deslizable
- Confirmación del pago en efectivo al entregar

</td>
<td width="33%" valign="top">

### 🛠️ Administrador
- Resumen con cifras y pedidos por estado
- Aprobación, desactivación y reactivación de cuentas
- Consulta de todos los pedidos y pagos
- **Tarifa y zona** de servicio ajustables en el mapa
- Bitácora de acciones administrativas

</td>
</tr>
</table>

## 📱 Capturas

<div align="center">

<img src="docs/capturas/landing-escritorio.png" alt="Página de inicio en escritorio" width="860" />

<br/><br/>

<img src="docs/capturas/recorrido-movil.gif" alt="Recorrido por las pantallas en el celular" width="280" />

<br/><br/>

| Inicio del cliente | Nuevo pedido | Seguimiento | Disponibles | Ruta del repartidor |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/capturas/movil-cliente.png" width="160" alt="Inicio del cliente" /> | <img src="docs/capturas/movil-nuevo.png" width="160" alt="Nuevo pedido" /> | <img src="docs/capturas/movil-pedido.png" width="160" alt="Seguimiento del pedido" /> | <img src="docs/capturas/movil-repartidor.png" width="160" alt="Pedidos disponibles" /> | <img src="docs/capturas/movil-ruta-repartidor.png" width="160" alt="Ruta del repartidor" /> |

<br/>

| Resumen del administrador | Tarifa y zona |
|:---:|:---:|
| <img src="docs/capturas/admin-resumen.png" width="420" alt="Resumen del administrador" /> | <img src="docs/capturas/admin-configuracion.png" width="420" alt="Tarifa y zona de servicio" /> |

</div>

> Las capturas se tomaron de la aplicación corriendo en local con cuentas y pedidos de prueba.

## 🧭 Arquitectura

```mermaid
flowchart LR
    U["📱 Navegador / PWA"] -->|HTTPS| F["Next.js 16<br/>frontend :3000"]
    F -->|"/api/* (proxy)"| B["Django REST Framework<br/>backend :8000"]
    B --> D[("PostgreSQL 17")]
    U -.->|teselas| O["OpenStreetMap"]
    U -.->|rutas por calle| R["OSRM"]
```

- El navegador solo habla con `localhost:3000`; el frontend reenvía `/api/*` al backend.
- Las reglas de negocio (bolsa de pedidos, cancelaciones, zona de servicio) se validan en el servidor.
- Los pedidos pasan por los estados **pendiente → aceptado → en recolección → en camino → entregado** (o **cancelado**).

## 🚀 Levantar todo con Docker

Requisito: Docker Desktop.

```powershell
Copy-Item .env.example .env    # define ADMIN_EMAIL y ADMIN_PASSWORD
docker compose up -d --build
```

| Servicio | Dirección |
|---|---|
| Aplicación | http://localhost:3000 |
| Documentación de la API (Swagger) | http://localhost:8000/api/docs/ |
| Panel de Django | http://localhost:8000/django-admin/ |
| PostgreSQL | `localhost:5433` (usuario y base `envios`) |

Al arrancar, el backend aplica las migraciones y crea el administrador de `.env` si no existe.
La tarifa inicia en $0: entra como administrador a **Tarifa y zona** y defínela; hasta entonces no se pueden registrar envíos.

Comandos útiles:

```powershell
docker compose logs -f backend      # ver registros (los correos de recuperación salen aquí)
docker compose down                 # detener (los datos se conservan en el volumen)
```

### Ubicación en celulares

El navegador solo da la ubicación en páginas seguras: `localhost` funciona en la computadora,
pero desde un celular en la misma red (`http://192.168.x.x:3000`) el botón "Usar mi ubicación"
y el seguimiento no funcionan sin HTTPS. Para probar en el celular se necesita un túnel o certificado HTTPS.

### Desarrollo del frontend sin Docker

```powershell
docker compose up -d db backend
cd frontend
npm install
npm run dev     # http://localhost:3000, usa el backend en http://localhost:8000
```

## ☁️ Despliegue

- **Frontend:** Vercel publica cada cambio en `main` (carpeta `frontend`).
- **Backend y base de datos:** VPS con Docker y HTTPS automático (Caddy). Cuando el CI pasa en `main`, GitHub Actions construye la imagen del backend, respalda la base y actualiza el servidor.

Detalles en [`deploy/README.md`](deploy/README.md).

## 🗂️ Estructura del repositorio

```text
envios/
├── backend/              API en Django REST Framework (ver backend/README.md)
│   ├── apps/
│   │   ├── usuarios/     cuentas, roles, aprobación y JWT
│   │   ├── catalogos/    tarifa y zona de servicio
│   │   ├── pedidos/      pedidos, estados, pagos, ubicación y reportes
│   │   └── notificaciones/
│   ├── config/           ajustes y rutas de Django
│   └── tests/            pruebas con pytest
├── frontend/             aplicación en Next.js (ver frontend/README.md)
├── docs/
│   ├── diagramas/        casos de uso, actividades y clases (PlantUML)
│   ├── diseno/           brief de identidad y guía de UX
│   ├── propuesta FRONT/  propuesta visual y recursos de marca
│   ├── pruebas/          evidencia de las pruebas
│   └── capturas/         imágenes de este README
├── deploy/              producción en el VPS (Docker Compose, Caddy, script)
├── .github/              CI, despliegue y plantillas de issues y PR
└── docker-compose.yml
```

## ✅ Pruebas y calidad

| Qué | Cómo |
|---|---|
| Pruebas del backend | `python -m pytest` (usuarios, pedidos y concurrencia al aceptar) |
| Tipos del frontend | `npx tsc --noEmit` |
| Estilo del frontend | `npm run lint` |
| Integración continua | GitHub Actions corre todo lo anterior y el build en cada push y PR |

La evidencia de la última ejecución de pruebas está en [`docs/pruebas/`](docs/pruebas/).

## 📐 Diagramas

| Casos de uso | Actividades | Clases |
|---|---|---|
| [General](docs/diagramas/png/cu1_general.png) · [Usuarios](docs/diagramas/png/cu2_usuarios.png) · [Cliente](docs/diagramas/png/cu3_cliente.png) · [Repartidor](docs/diagramas/png/cu4_repartidor.png) · [Administrador](docs/diagramas/png/cu5_administrador.png) | [Registro y asignación](docs/diagramas/png/act1_registro_asignacion.png) · [Seguimiento y entrega](docs/diagramas/png/act2_seguimiento_entrega.png) · [Registro de repartidor](docs/diagramas/png/act3_registro_repartidor.png) | [Diagrama de clases](docs/diagramas/png/clases.png) |

## 🌿 Flujo de trabajo en Git

- `main`: versión estable.
- `develop`: integración; cada cambio entra aquí por pull request.
- Ramas por tema: `feat/…`, `fix/…`, `docs/…`, `test/…`, `chore/…`, `ci/…`.
- Mensajes de commit con [Conventional Commits](https://www.conventionalcommits.org/es/).

<div align="center">

Hecho para la cabecera municipal de **Zongolica, Veracruz** 🧡

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:FF795D,100:36278B&height=120&section=footer" alt="" width="100%" />

</div>
