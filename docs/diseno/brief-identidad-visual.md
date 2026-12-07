# Brief de identidad visual y diseño — Plataforma de envíos locales en Zongolica

Documento de contexto para un agente de diseño. Explica qué se está construyendo, para quién y qué se necesita del lado visual. Lo que aquí aparece como **decidido** no se cambia; lo que aparece como **abierto** es lo que el agente debe proponer.

---

## 1. Qué es el proyecto

Una **página web** que conecta a personas que necesitan **enviar o recoger paquetes** con **repartidores locales**, solo dentro de la **cabecera municipal de Zongolica, Veracruz (México)**.

- El **cliente** registra una solicitud (dónde se recoge, a dónde se lleva, qué es el paquete) y sigue su estado.
- El **repartidor** ve las solicitudes disponibles, acepta la que quiere y va actualizando el estado hasta entregarla.
- El **administrador** aprueba repartidores, supervisa pedidos y pagos, y consulta reportes.
- **El pago es en efectivo, directo al repartidor.** No hay tarjetas ni pagos en línea.

Es un proyecto escolar real (materia Gestión de Proyectos de Software, Instituto Tecnológico Superior de Zongolica, 9.º semestre de Ingeniería en Sistemas Computacionales), con un prototipo funcional. Autor: Jose Bernardino Tlehuactle Ortega.

## 2. Decisiones ya tomadas (no cambiar)

| Tema | Decisión |
|---|---|
| Plataforma | Web responsiva (celular, tableta y computadora). **No** hay app móvil nativa en esta versión. |
| Frontend | Next.js (React) + TypeScript + **Tailwind CSS**. |
| Cobertura | Solo la cabecera municipal de Zongolica. El cliente elige su **colonia o barrio de una lista**; no hay mapas ni GPS. |
| Precio | Tarifa fija por servicio, configurable por el administrador. |
| Asignación | Los pedidos quedan en una bolsa; el **primer repartidor que acepta** se lo queda. Un repartidor puede ocultar pedidos que no le interesan. |
| Pago | Efectivo al repartidor; el repartidor confirma que lo recibió al entregar. |
| Notificaciones | Solo dentro de la plataforma (icono de campana). Nada de SMS ni WhatsApp. |
| Repartidores | Se registran en estado *pendiente* y el administrador los aprueba. |

## 3. Usuarios y contexto de uso

| Rol | Quién es | Dónde y cómo lo usa |
|---|---|---|
| Cliente | Cualquier habitante o comercio de la cabecera que necesita mover documentos, compras o productos pequeños. Distintos niveles de experiencia con la tecnología. | Sobre todo desde el **celular**. Quiere pedir rápido y saber "¿ya lo recogieron?, ¿ya va en camino?". |
| Repartidor | Persona local que ofrece el servicio. | **Siempre desde el celular**, en la calle, con prisa, a veces con sol directo y con una mano. Necesita botones grandes y estados muy claros. |
| Administrador | Quien opera la plataforma. | Desde **computadora**. Tablas, filtros, reportes. |

Condiciones a considerar en el diseño:
- Celulares Android de gama media o baja, pantallas pequeñas y conexión móvil que puede ser lenta → interfaz ligera, pocas imágenes pesadas, logo en **SVG**.
- Uso en exteriores → **alto contraste**.
- Público general → lenguaje sencillo, en español, sin tecnicismos.
- Requisitos del proyecto: textos legibles, contrastes adecuados, botones identificables (objetivo **WCAG 2.1 AA**), diseño responsivo.

## 4. Lo que se necesita del agente de diseño

### 4.1 Nombre de la marca (abierto)
Hoy el proyecto se llama provisionalmente **"envios"** (nombre del repositorio). Proponer **5 opciones de nombre** con una línea de justificación cada una. Criterios:
- Corto, fácil de decir y escribir en español, que funcione como dominio web.
- Que se entienda "entrega / envío / mandado local".
- Puede tomar inspiración del lugar (Zongolica, la sierra, la región nahua) **siempre que sea respetuoso y no use símbolos sagrados o culturales de forma decorativa**. Si se usa una palabra en náhuatl, indicar su significado y que debe verificarse con hablantes de la región antes de adoptarla.
- Que no se parezca a marcas existentes de entregas (DiDi Food, Rappi, Uber Eats, Mercado Libre, Estafeta, DHL, etc.).

### 4.2 Identidad visual
1. **Isotipo** (símbolo solo), **logotipo** (solo texto) e **imagotipo** (símbolo + texto). Versiones horizontal y vertical.
2. Variantes: a color, una sola tinta, negativo (sobre fondo oscuro) y monocromo.
3. **Ícono de app / favicon**: debe leerse a 16×16 y 32×32 px, y versión 180×180 y 512×512.
4. Área de protección y tamaño mínimo del logo.
5. Usos incorrectos (qué no hacer).

### 4.3 Sistema de diseño
1. **Paleta**: primario, secundario, neutros (escala 50–950), y colores de estado (éxito, advertencia, error, información). Con códigos HEX y verificación de contraste AA sobre blanco y sobre fondo oscuro.
2. **Colores de los estados de un pedido** (muy importante; se muestran como etiquetas/badges en toda la app). Deben distinguirse entre sí también para personas con daltonismo (apoyarse en ícono + texto, no solo color):

   | Estado | Significado |
   |---|---|
   | Pendiente | Registrado, esperando que un repartidor lo acepte |
   | Aceptado | Un repartidor lo tomó |
   | En recolección | El repartidor va por el paquete |
   | En camino | El paquete va hacia el destino |
   | Entregado | Entregado y pago en efectivo confirmado |
   | Cancelado | Cancelado por el cliente o el administrador |

3. **Tipografía**: una familia de **Google Fonts** (gratuita, con acentos y ñ, buena lectura en pantallas pequeñas). Escala de tamaños (móvil y escritorio) y pesos.
4. **Iconografía**: estilo recomendado y librería libre compatible con React (por ejemplo Lucide). Lista de íconos clave: paquete, recolección, en camino, entregado, cancelado, efectivo, campana, ubicación/colonia, usuario, repartidor.
5. **Componentes base**: botón (primario, secundario, peligro; tamaños), campo de texto, selector de colonia, tarjeta de pedido, badge de estado, línea de tiempo de estados, campana de notificaciones con contador, tabla de administrador, mensajes de confirmación/error, estado vacío ("aún no tienes pedidos").
6. Radios de borde, sombras y espaciado (preferir la escala de Tailwind).
7. **Tono de voz**: cercano y claro. Dar 5 ejemplos de textos de la interfaz (botones, mensajes de éxito y error).

### 4.4 Pantallas a bocetar (después de la identidad)
Primero móvil, luego escritorio:
1. Inicio / landing (qué es, cómo funciona en 3 pasos, botones "Quiero enviar" y "Quiero ser repartidor").
2. Registro e inicio de sesión (elegir rol cliente o repartidor).
3. Cliente: nueva solicitud (origen, destino, colonia, referencias, descripción del paquete, tarifa visible antes de confirmar).
4. Cliente: mis pedidos y detalle con línea de tiempo de estados y datos del repartidor.
5. Repartidor: solicitudes disponibles (tarjetas con colonia de origen → colonia de destino y tarifa; botones Aceptar / Ocultar).
6. Repartidor: mis pedidos y botón grande para avanzar al siguiente estado; al entregar, confirmar "recibí el pago en efectivo".
7. Repartidor en espera de aprobación (cuenta pendiente).
8. Notificaciones.
9. Administrador: panel con resumen, usuarios (aprobar/desactivar repartidores), pedidos, pagos, colonias, tarifa y reportes por periodo.

## 5. Formato de entrega esperado

- Logo e isotipo en **SVG** (y PNG de respaldo).
- Paleta y tipografía también como **tokens listos para Tailwind**: variables CSS (`--color-primary-500: #...`) y el bloque equivalente para la configuración de Tailwind.
- Una tabla resumen de contrastes.
- Breve justificación de cada decisión (para incluirla en el documento escolar).

## 6. Qué evitar

- Copiar o parecerse a la identidad de empresas de entregas o paquetería existentes.
- Usar los logotipos o colores institucionales del TecNM, del ITSZ, de la SEP o del gobierno; esta es una marca propia del proyecto. (El documento escolar sí usa la hoja membretada institucional, en color guinda; la marca del producto debe distinguirse de ella.)
- Imágenes de mapas, GPS o rastreo en tiempo real (no están en el alcance).
- Íconos de tarjetas bancarias o pagos digitales (el pago es solo en efectivo).
- Estereotipos sobre la región o sus habitantes.

## 7. Preguntas que el agente puede hacerle a Jose antes de empezar

- ¿Qué sensación debe transmitir la marca: confianza y formalidad, o cercanía de barrio?
- ¿Hay colores o estilos que le gusten o que quiera evitar?
- ¿Cómo se mueven los repartidores (a pie, bicicleta, motocicleta)? Afecta a la ilustración e íconos.
