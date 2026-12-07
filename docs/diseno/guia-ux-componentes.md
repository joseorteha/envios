# Guía de UX y componentes — plataforma de envíos de Zongolica

Base: la propuesta de identidad de `docs/propuesta FRONT` (nombre de trabajo **Toma y Va**), revisada contra las reglas de negocio del backend y contra la investigación de repos y skills de diseño (revisión del 4 de diciembre de 2026). Esta guía manda sobre la propuesta cuando las dos no coinciden.

Objetivo: que la interfaz no se vea genérica (no "plantilla de SaaS con tarjetas blancas y degradado morado"), sin sacrificar claridad para gente que no es técnica y usa el celular en la calle.

---

## 1. Qué se queda de la propuesta

| Elemento | Por qué funciona | Nota |
|---|---|---|
| **El pedido como recibo** (folio arriba, ruta origen → destino al centro, regla perforada, tarifa y acciones abajo) | Es el objeto real del negocio: un comprobante. Ninguna plantilla genérica lo tiene. | Es el componente firma. Se usa en "Disponibles", "Mis pedidos" y en el detalle. |
| **La cinta diagonal** (isotipo, sello, acento coral) | Sale del paquete mismo; se reconoce a 16 px. | Coral solo como acento o fondo con texto tinta, nunca como texto (ver § 2). |
| **Papel crudo + tinta + iris** (`#FBF3E5`, `#211735`, `#36278B`) | Cálido, local, se aleja del blanco/gris de cualquier dashboard. | Verifiqué los 30 pares de contraste de `contrastes.csv`: todos coinciden con el cálculo WCAG. |
| **Estados con texto + ícono + par de color** | El estado nunca depende solo del color. | Mapeo exacto al backend en § 5.2. |
| **Bricolage Grotesque** autoalojada | Voz propia; licencia OFL incluida. | Cargarla con `next/font/local` (sin pedirla a Google en cada visita). |
| **Botones de 56 px para el repartidor** | Se usan con una mano, caminando, a veces con el paquete en la otra. | 48 px para el resto. |
| **Tono de los textos** ("Quiero enviar", "Recibí el pago en efectivo") | Primera persona, acción concreta. | Se amplía en § 6. |

## 2. Qué se corrige (con evidencia)

| # | Hallazgo | Evidencia | Corrección |
|---|---|---|---|
| 1 | **El boceto deja cancelar en cualquier estado no final.** Regla 4: el cliente solo cancela en *pendiente* o *aceptado*. | `bocetos.js:130`: `open = state !== "delivered" && state !== "canceled"` y el boceto de detalle muestra "Cancelar pedido" con el pedido *En camino*. El backend responde 409. | Mostrar el botón solo en `pendiente`/`aceptado`. En los demás estados, una línea: "Ya no se puede cancelar: el repartidor ya recogió tu paquete." |
| 2 | **Coral como texto no se lee.** | Coral `#FF795D` sobre papel: **2.34 : 1**; blanco sobre coral: **2.58 : 1** (mínimo 4.5). | Coral solo de fondo con texto tinta (6.58 : 1) o como forma decorativa. Para texto de acento usar `tape-deep #9F2D1D` (6.65 : 1 sobre papel). |
| 3 | **Desbordes a 430 px.** | En las capturas de "Disponibles" y "Nueva solicitud" a 430 px el precio, la etiqueta de estado y los botones se cortan por la derecha. | Probar cada pantalla a 320 px y con zoom de 200 %. La fila de ruta pasa a vertical (origen arriba, flecha ↓, destino) por debajo de 360 px. |
| 4 | **Folio distinto al del sistema.** | Bocetos: `TV-204`. Backend: `ZON-` + año + 5 dígitos (`ZON-2600001`). | Usar el folio que da la API. Si se adopta la marca, cambiar el prefijo en un solo lugar (`Pedido.folio`). |
| 5 | **Colonias inventadas** ("Barrio Norte", "Colonia del Parque"). | Datos de muestra de los bocetos. | Nunca pasar a producción. El selector se llena con `GET /api/colonias/`; la lista real la da Jose. |
| 6 | **Fotos generadas con IA que "recrean" Zongolica.** | `justificacion-proyecto.md` lo dice. | Etiquetarlas como ilustrativas en la entrega escolar o sustituirlas por fotos propias. No presentarlas como fotos reales del lugar. |
| 7 | **Rótulos tipo "eyebrow" y meta con punto medio** ("Envíos locales · Zongolica"). | Portada de `index.html`. | Quitar: son de los vicios más reconocibles de las páginas generadas (Hallmark, regla 9 y 10). Un título y una frase bastan. |
| 8 | **"Efectivo confirmado hoy $630.00" en el admin.** | Boceto de resumen. | Es dato de muestra. En la app sale de `GET /api/admin/reportes/resumen/`; nunca cifras inventadas en la portada pública. |

## 3. Investigación de repos de animación y gráficos

Datos tomados de GitHub el 4 de diciembre de 2026 (estrellas, licencia, último push).

| Repo | ★ | Licencia | Último push | Decisión para este proyecto |
|---|---|---|---|---|
| motiondivision/motion | 36 087 | MIT | 2026-12-04 | **Usar.** Es la única librería de animación del frontend: presión de botones, `AnimatePresence`, `layoutId` para el recibo que se convierte en detalle, `useReducedMotion`. |
| airbnb/lottie-web | 32 792 | MIT | 2025-09-01 | **No en la v1.** Los tres momentos animados (§ 4) salen con SVG + Motion. Lottie pesa más y obliga a mantener un archivo de After Effects. Reconsiderar solo si un diseñador entrega la animación del sello en Lottie. |
| juliangarnier/anime | 75 503 | MIT | 2026-12-01 | Solo para prototipar la animación de la firma fuera de la app. No meter dos motores de animación en el mismo bundle. |
| remotion-dev/remotion | 77 636 | licencia propia | 2026-12-04 | **Útil fuera de la app:** video corto de demostración para la exposición del proyecto (React → MP4). Revisar su licencia: gratis para individuos y equipos pequeños. |
| motion-canvas/motion-canvas | 20 743 | MIT | 2026-07-02 | Alternativa a Remotion para explicar el flujo del pedido en video. Elegir uno de los dos. |
| ManimCommunity/manim | 43 447 | MIT | 2026-12-03 | Descartado: es para animaciones matemáticas. |
| konvajs/konva | 15 095 | MIT | 2026-12-04 | Descartado en la app: no hay lienzo editable. El sello y el isotipo son SVG. |
| jonobr1/two.js | 8 841 | MIT | 2026-12-02 | Descartado: SVG a mano cubre el dibujo 2D que se necesita. |
| franciscop/ola | 1 955 | MIT | 2026-10-24 | Descartado: interpola números continuos; los estados del pedido son discretos. |
| jeremyckahn/shifty | 1 669 | MIT | 2026-12-01 | Descartado: Motion ya cubre tweens. |
| CreateJS/TweenJS | 3 633 | MIT | 2023-12-18 | Descartado: sin mantenimiento reciente. |
| mattdesl/gifenc | 434 | MIT | 2024-09-19 | Opcional: exportar la firma animada a GIF para la presentación. |
| lume/lume, mrdoob/three.js, BabylonJS/Babylon.js | 1 634 / 120 288 / 26 592 | MIT / MIT / Apache-2.0 | 2026-12 | Descartados en la app: 3D no ayuda a pedir un envío y castiga celulares de gama baja con datos móviles. |
| blender/blender | 23 041 | GPL-3.0 o posterior | 2026-12-04 | Solo si se hace un render del empaque para la presentación. |
| godotengine/godot | 121 484 | MIT | 2026-12-03 | Descartado: motor de videojuegos. |

### Skills de diseño revisadas

| Repo | ★ | Qué se toma |
|---|---|---|
| Nutlope/hallmark | 66 853 | El "piso" contra páginas genéricas: todo color y fuente por token; nunca `transition: all`; `:focus-visible` en todo; sin métricas, testimonios ni logos inventados; sin rótulos en mayúsculas espaciadas ni meta con punto medio; sin degradado morado-azul ni tarjeta dentro de tarjeta; ~80 palabras por pantalla. |
| jakubkrehel/skills (better-motion, -colors, -accessibility, -typography, -ui) | 13 547 | Valores exactos de movimiento (§ 4), una sola acción rellena por vista, color con segundo indicador, inputs a 16 px en móvil, números tabulares en montos, área táctil mínima. |
| Leonxlnx/taste-skill | 125 584 | Dirección de arte con referencias e **inspección en navegador** antes de dar por terminada una pantalla. |
| nextlevelbuilder/ui-ux-pro-max-skill | 158 723 | Catálogo amplio de estilos; útil solo para consulta. No sustituye la identidad propia. |
| cathrynlavery/diagram-design | 79 140 | Diagramas editoriales en HTML/SVG; útil para la exposición, no para la app. |
| tt-a1i/archify | 103 355 | Diagramas interactivos de arquitectura; opcional para explicar el sistema en la exposición. |
| google-labs-code/stitch-skills | 16 443 | Requieren el servidor MCP de Stitch; no aplica. |
| zarazhangrui/frontend-slides | 33 770 | Diapositivas web; opcional para la exposición. |
| oso95/scroll-world | 11 543 | Descartado: landing 3D con scroll; contradice "celular de gama baja con datos". |
| JCodesMore/ai-website-cloner-template | 40 608 | **Descartado:** clonar sitios de terceros es justo lo genérico (y plantea problemas de derechos). |

Las skills se leyeron como referencia; no se instaló ninguna en el proyecto.

## 4. Movimiento

Regla general: casi nada se mueve. Lo que se ve muchas veces al día (escribir, pasar el dedo por una fila, cambiar de pestaña) cambia al instante o con ≤ 150 ms de opacidad. Todo cambio animado deja además un rastro estático (color, ícono o texto).

**Valores** (better-motion):

| Uso | Valor |
|---|---|
| Presión de botón | `scale: 0.96`, 150 ms, `ease-out`; nunca en un botón deshabilitado |
| Menús y desplegables | entra 250 ms, sale 150 ms, desde `scale 0.96`, origen en el disparador |
| Hoja inferior / modal | entra 350–450 ms desde `0.98`; resorte `{ type: "spring", duration: 0.45, bounce: 0 }` |
| Cambio de ícono (copiar → copiado) | escala 0.25 → 1, opacidad 0 → 1, desenfoque 4 px → 0; resorte 0.3 |
| Salidas | 150 ms, opacidad + `translateY(-12px)` |
| Propiedades | solo `transform`, `opacity`, `filter`, `clip-path`; nunca `transition: all` |

**Solo tres momentos expresivos en toda la app** (Hallmark: tres primitivas como máximo):

1. **El relevo — repartidor acepta un pedido.** El recibo de "Disponibles" se transforma en la tarjeta de "Mi pedido en curso" con `layoutId` compartido (resorte 0.4, sin rebote). Si la API responde 409 porque otro lo tomó antes, el recibo se va con la salida estándar y aparece el aviso del § 6.
2. **El sello — entrega confirmada.** Al marcar "Entregado" con efectivo recibido, el sello `sello-entrega.svg` entra sobre el recibo: escala 1.15 → 1 y opacidad, 300 ms `ease-out`, ligera rotación final de −4°. Es lo que el repartidor y el cliente recuerdan.
3. **La línea de tiempo avanza.** Cuando llega una notificación de cambio de estado, el nodo actual pasa al siguiente con la línea rellenándose (`scaleY` de 0 a 1, 300 ms). El texto del estado cambia sin animación.

**Movimiento reducido:** `<MotionConfig reducedMotion="user">` en la raíz y `useReducedMotion()` donde se anime `filter`. Con la preferencia activa, el relevo y el sello se vuelven un fundido de opacidad de 150 ms; la presión de 0.96 se queda.

## 5. Componentes

### 5.1 Recibo de pedido (componente firma)

```
┌──────────────────────────────────────┐
│ ZON-2600012                Pendiente │  ← folio (tabular) + etiqueta de estado
│                                       │
│ Recoge en          →    Entrega en    │  ← ruta: colonia en peso 650
│ <colonia origen>        <colonia dst> │     (vertical por debajo de 360 px)
│ Sobre con documentos                  │  ← descripción, 1 línea con salto
├ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┤  ← regla perforada (muescas laterales)
│ Efectivo al entregar          $35.00 │  ← monto en números tabulares
│ [   Aceptar   ]  [ Ocultar ]          │  ← 56 px; una sola acción rellena
└──────────────────────────────────────┘
```

- Variantes: `disponible` (repartidor: sin datos personales del cliente, como ya filtra la API), `en-curso`, `historial` (compacto, sin acciones).
- La regla perforada se dibuja con `mask` o dos `radial-gradient` laterales; no con imagen.
- Radio 4 px (recibo), borde `neutral-300`, sin sombra; la elevación solo en hojas y menús.
- Sin tarjeta dentro de tarjeta: el bloque de tarifa es una franja del mismo recibo.

### 5.2 Etiqueta de estado

| Estado en la API (`EstadoPedidoEnum`) | Texto | Ícono (Lucide) | Tinta / fondo | Contraste |
|---|---|---|---|---|
| `pendiente` | Pendiente | `Clock` | `#34434B` / `#EEF1F3` | 9.03 |
| `aceptado` | Aceptado | `Handshake` | `#164D82` / `#E8F3FF` | 7.73 |
| `en_recoleccion` | En recolección | `PackageSearch` | `#744600` / `#FFF0C4` | 7.07 |
| `en_camino` | En camino | `ArrowRight` | `#5A3A78` / `#F4ECFF` | 7.91 |
| `entregado` | Entregado | `CircleCheck` | `#21603D` / `#E4F5EB` | 6.62 |
| `cancelado` | Cancelado | `CircleX` | `#9B283B` / `#FDECEF` | 6.67 |

Texto en minúsculas normales, ícono de 16 px, `white-space: nowrap`. Nunca un punto de color solo.

### 5.3 Línea de tiempo del pedido

- Datos: `GET /api/pedidos/{id}/historial/` (estado, hora, nota).
- Línea vertical de 2 px; el nodo actual en iris con anillo coral; los futuros en `neutral-300` con el texto "Por ocurrir".
- Hora real en formato corto ("10:42", y la fecha solo si cambia de día); motivo de cancelación visible si existe.
- Es una lista ordenada (`<ol>`), no un adorno: el lector de pantalla la lee en orden.

### 5.4 Selector de colonia

- `<select>` nativo en móvil (abre el selector del sistema, accesible y rápido); en escritorio, combo con búsqueda si la lista pasa de 15 colonias.
- Opciones solo de `GET /api/colonias/` (activas). Etiqueta visible arriba ("Colonia o barrio de recolección"); el *placeholder* nunca es la etiqueta.
- Error en una frase con salida: "Elige la colonia donde se recoge el paquete."

### 5.5 Botón

Primario iris relleno (una sola acción rellena por vista), secundario de contorno, peligro en `danger-500` solo para cancelar o desactivar. Ocho estados: reposo, hover (solo con puntero que lo permita), foco visible inmediato, presionado (0.96), deshabilitado (dice por qué cerca del botón), cargando (spinner dentro del botón, reemplaza el texto), éxito, error.

### 5.6 Campana de notificaciones

Ícono de 22 px en área de 48 px; contador desde `GET /api/notificaciones/sin-leer/` (consultar al enfocar la pestaña y cada 30 s mientras está visible). El contador tiene nombre accesible: "3 notificaciones sin leer". Abrir la lista no anima (se usa muchas veces); "Marcar todas como leídas" llama a `leer-todas/`.

### 5.7 Estado vacío

Ilustración `paquete-vacio.svg`, una línea que dice qué falta, una que dice por qué importa, una acción. Ejemplo: "Aún no tienes pedidos. Registra tu primer envío y te avisamos cuando un repartidor lo acepte. [Quiero enviar]".

### 5.8 Tabla de administración

Encabezados reales (`<th scope>`), filtros arriba, acciones por fila al final, desplazamiento horizontal dentro de su propia región. Aprobar repartidor y desactivar cuenta piden motivo (la API lo exige para desactivar) y quedan en la bitácora; la tabla lo dice debajo de la acción.

## 6. Mensajes ligados a respuestas reales de la API

| Situación | Respuesta | Mensaje |
|---|---|---|
| Otro repartidor aceptó primero | 409 | "Otro repartidor tomó este pedido primero. Hay más solicitudes abajo." |
| Tarifa no definida | 409 al crear | "Todavía no se pueden registrar envíos: falta definir la tarifa. Intenta más tarde." |
| Colonia fuera de cobertura | 400 (error en `colonia_origen` o `colonia_destino`) | Debajo del selector: "Esa colonia está fuera de la zona de servicio." |
| Demasiados intentos de inicio de sesión | 429 | "Demasiados intentos. Espera un minuto y vuelve a intentarlo." |
| Repartidor pendiente de aprobación | 403 en disponibles | "Tu cuenta está en revisión. Te avisaremos aquí cuando el administrador la apruebe." |
| Sesión vencida | 401 | Renovar con el token de refresco sin interrumpir; si falla, volver a iniciar sesión conservando lo capturado. |
| Pedido registrado | 201 | Sin *toast*: la pantalla ya muestra el recibo nuevo con "Pendiente" (éxito silencioso). |

## 7. Lista de verificación por pantalla

- [ ] Todos los colores y fuentes salen de tokens (`tokens.css` / `@theme`).
- [ ] Sin `transition: all`; solo `transform`/`opacity`.
- [ ] `:focus-visible` en cada control; se puede completar la tarea solo con teclado.
- [ ] Nada se corta a 320 px ni con zoom de 200 %.
- [ ] Inputs de 16 px en móvil (evita el zoom automático de iOS).
- [ ] Ningún par de texto por debajo de 4.5 : 1; bordes de campo ≥ 3 : 1.
- [ ] El estado nunca depende solo del color.
- [ ] Una sola acción rellena por vista.
- [ ] Ningún dato inventado (colonias, cifras, testimonios).
- [ ] Movimiento reducido probado.
- [ ] Captura revisada en navegador antes de darla por terminada.

## 8. Pila del frontend propuesta

Next.js (App Router) + TypeScript + Tailwind CSS 4 (con `recursos/tailwind-v4.css` de la propuesta) + `motion` + `lucide-react` + Bricolage Grotesque local. Cliente de la API generado desde `GET /api/schema/` (OpenAPI) para que los tipos de estados y errores coincidan con el backend.

## 9. Pendiente de decidir (Jose)

- Nombre final (Toma y Va u otro de los cinco) y, con él, el prefijo del folio.
- Lista real de colonias y valor de la tarifa.
- Fotos: propias o ilustrativas etiquetadas.
- La tabla de tecnologías del documento dice "Figma" para diseño de interfaces; si los bocetos finales se hicieron con otra herramienta, actualizar esa fila.
