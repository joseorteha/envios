const design = {
  "nombres": [
    {
      "nombre": "Toma y Va",
      "dominio_ejemplo": "tomayva.mx",
      "motivo": "Suena a algo que dices al entregar un paquete. Tres golpes cortos que cuentan la acción."
    },
    {
      "nombre": "Pásame Eso",
      "dominio_ejemplo": "pasameeso.mx",
      "motivo": "Una frase de confianza entre dos personas. Da pie a una voz con humor y carácter."
    },
    {
      "nombre": "Tocapuerta",
      "dominio_ejemplo": "tocapuerta.mx",
      "motivo": "Nombra el gesto final del reparto y se pronuncia como se escribe."
    },
    {
      "nombre": "A la Vuelta",
      "dominio_ejemplo": "alavuelta.mx",
      "motivo": "Expresa cercanía con una frase cotidiana y funciona junto a «envíos locales»."
    },
    {
      "nombre": "En Cortito",
      "dominio_ejemplo": "encortito.mx",
      "motivo": "Un nombre cálido que suena a un trayecto de pocas cuadras."
    }
  ],
  "nombre_de_trabajo": "Toma y Va",
  "concepto": "El paquete pasa de mano en mano",
  "descriptor": "Envíos locales en Zongolica",
  "marca": {
    "idea": "Convertir la cinta diagonal que sella el paquete en un signo propio. Dos cortes opuestos y una diagonal central sugieren el relevo.",
    "zona_de_proteccion": "Dejar al menos un cuarto del ancho de la cuadrícula del símbolo alrededor de la firma.",
    "anchos_minimos_px": {
      "isotipo": 16,
      "logotipo": 84,
      "imagotipo_horizontal": 128,
      "imagotipo_vertical": 104
    },
    "variantes": [
      "color",
      "una-tinta",
      "negativo",
      "monocromo"
    ],
    "iconos_px": [
      16,
      32,
      180,
      512
    ],
    "usos_incorrectos": [
      "Estirar o inclinar la firma completa",
      "Añadir sombras al símbolo",
      "Separar los cortes del signo",
      "Colocar la firma sobre textura de bajo contraste",
      "Cambiar el ángulo de la cinta"
    ]
  },
  "tipografia": {
    "familia": "Bricolage Grotesque",
    "fuente": "https://fonts.google.com/specimen/Bricolage+Grotesque",
    "pesos": {
      "texto": 450,
      "controles": 650,
      "titulos": 780
    },
    "escalas": [
      {
        "uso": "Título principal",
        "movil": [
          32,
          36
        ],
        "escritorio": [
          44,
          48
        ],
        "peso": 780
      },
      {
        "uso": "Título de pantalla",
        "movil": [
          24,
          28
        ],
        "escritorio": [
          32,
          36
        ],
        "peso": 760
      },
      {
        "uso": "Subtítulo",
        "movil": [
          20,
          24
        ],
        "escritorio": [
          24,
          30
        ],
        "peso": 720
      },
      {
        "uso": "Cuerpo",
        "movil": [
          16,
          24
        ],
        "escritorio": [
          16,
          24
        ],
        "peso": 450
      },
      {
        "uso": "Control",
        "movil": [
          16,
          24
        ],
        "escritorio": [
          16,
          24
        ],
        "peso": 650
      },
      {
        "uso": "Etiqueta y datos secundarios",
        "movil": [
          14,
          20
        ],
        "escritorio": [
          14,
          20
        ],
        "peso": 640
      }
    ]
  },
  "paleta": {
    "primary": {
      "50": "#EFEDFF",
      "100": "#E1DBFF",
      "300": "#BFB6FF",
      "500": "#36278B",
      "600": "#2C2077",
      "700": "#251A64",
      "950": "#211735"
    },
    "secondary": {
      "50": "#FFF3E8",
      "100": "#FFE7D7",
      "300": "#FF795D",
      "500": "#972E1E",
      "700": "#752313"
    },
    "neutral": {
      "50": "#FBF3E5",
      "100": "#F0E6D9",
      "200": "#E0D7CF",
      "300": "#CBC1BA",
      "400": "#B5A9AB",
      "500": "#746978",
      "600": "#605565",
      "700": "#4D4253",
      "800": "#382F40",
      "900": "#2C2336",
      "950": "#211735"
    },
    "success": {
      "50": "#E4F5EB",
      "300": "#A1E7B6",
      "500": "#21603D"
    },
    "warning": {
      "50": "#FFF0C4",
      "300": "#F5D77A",
      "500": "#744600"
    },
    "danger": {
      "50": "#FDECEF",
      "300": "#FFB4BF",
      "500": "#9B283B"
    },
    "info": {
      "50": "#E8F3FF",
      "300": "#ADD7FF",
      "500": "#164D82"
    },
    "pending": {
      "50": "#EEF1F3",
      "500": "#34434B"
    },
    "transit": {
      "50": "#F4ECFF",
      "500": "#5A3A78"
    },
    "brand": {
      "paper": "#FBF3E5",
      "ink": "#211735",
      "iris": "#36278B",
      "tape": "#FF795D",
      "tape-deep": "#9F2D1D",
      "canvas": "#EEE1D0"
    }
  },
  "estados": [
    {
      "id": "pending",
      "texto": "Pendiente",
      "icono": "Clock",
      "tinta": "#34434B",
      "fondo": "#EEF1F3",
      "sentido": "El pedido espera a un repartidor.",
      "contraste": 9.03
    },
    {
      "id": "accepted",
      "texto": "Aceptado",
      "icono": "Handshake",
      "tinta": "#164D82",
      "fondo": "#E8F3FF",
      "sentido": "Un repartidor tomó el pedido.",
      "contraste": 7.73
    },
    {
      "id": "pickup",
      "texto": "En recolección",
      "icono": "PackageSearch",
      "tinta": "#744600",
      "fondo": "#FFF0C4",
      "sentido": "El repartidor va por el paquete.",
      "contraste": 7.07
    },
    {
      "id": "transit",
      "texto": "En camino",
      "icono": "ArrowRight",
      "tinta": "#5A3A78",
      "fondo": "#F4ECFF",
      "sentido": "El paquete va al destino.",
      "contraste": 7.91
    },
    {
      "id": "delivered",
      "texto": "Entregado",
      "icono": "CircleCheck",
      "tinta": "#21603D",
      "fondo": "#E4F5EB",
      "sentido": "El paquete se entregó y se confirmó el efectivo.",
      "contraste": 6.62
    },
    {
      "id": "canceled",
      "texto": "Cancelado",
      "icono": "CircleX",
      "tinta": "#9B283B",
      "fondo": "#FDECEF",
      "sentido": "El cliente o el administrador canceló el pedido.",
      "contraste": 6.67
    }
  ],
  "iconografia": {
    "paquete": "Package",
    "recoleccion": "PackageSearch",
    "en_camino": "ArrowRight",
    "entregado": "CircleCheck",
    "cancelado": "CircleX",
    "efectivo": "Banknote",
    "notificaciones": "Bell",
    "colonia": "House",
    "usuario": "UserRound",
    "repartidor": "IdCard"
  },
  "geometria": {
    "espaciado_px": [
      4,
      8,
      12,
      16,
      24,
      32,
      48
    ],
    "radios_px": {
      "campo_y_boton": 6,
      "tarjeta": 4,
      "panel": 8,
      "etiqueta": 4
    },
    "alturas_boton_px": {
      "compacto_escritorio": 40,
      "normal": 48,
      "accion_repartidor": 56
    },
    "superficies": "Tarjeta tipo recibo con regla perforada y campos con borde perceptible. Cota visual por color de papel."
  },
  "tono": [
    {
      "uso": "Inicio",
      "texto": "Quiero enviar"
    },
    {
      "uso": "Éxito al registrar",
      "texto": "Registramos tu pedido. Te avisaremos aquí cuando un repartidor lo acepte."
    },
    {
      "uso": "Error de campo",
      "texto": "Elige la colonia o el barrio donde se recoge el paquete."
    },
    {
      "uso": "Confirmación de efectivo",
      "texto": "Recibí el pago en efectivo"
    },
    {
      "uso": "Lista vacía",
      "texto": "Aún no tienes pedidos. Registra un envío para empezar."
    }
  ],
  "movimiento": {
    "pulsacion_ms": 150,
    "escala_pulsacion": 0.96,
    "relevo_ms": 320,
    "cinta_ms": 740,
    "reducido_ms": 0
  },
  "contrastes": [
    {
      "uso": "Primario · blanco",
      "tinta": "#36278B",
      "fondo": "#FFFFFF",
      "contraste": 11.54,
      "minimo": 4.5
    },
    {
      "uso": "Primario · tinta",
      "tinta": "#BFB6FF",
      "fondo": "#211735",
      "contraste": 9.16,
      "minimo": 4.5
    },
    {
      "uso": "Secundario · blanco",
      "tinta": "#972E1E",
      "fondo": "#FFFFFF",
      "contraste": 7.71,
      "minimo": 4.5
    },
    {
      "uso": "Secundario · tinta",
      "tinta": "#FF795D",
      "fondo": "#211735",
      "contraste": 6.58,
      "minimo": 4.5
    },
    {
      "uso": "Éxito · blanco",
      "tinta": "#21603D",
      "fondo": "#FFFFFF",
      "contraste": 7.49,
      "minimo": 4.5
    },
    {
      "uso": "Éxito · tinta",
      "tinta": "#A1E7B6",
      "fondo": "#211735",
      "contraste": 11.8,
      "minimo": 4.5
    },
    {
      "uso": "Advertencia · blanco",
      "tinta": "#744600",
      "fondo": "#FFFFFF",
      "contraste": 8.02,
      "minimo": 4.5
    },
    {
      "uso": "Advertencia · tinta",
      "tinta": "#F5D77A",
      "fondo": "#211735",
      "contraste": 12.02,
      "minimo": 4.5
    },
    {
      "uso": "Error · blanco",
      "tinta": "#9B283B",
      "fondo": "#FFFFFF",
      "contraste": 7.61,
      "minimo": 4.5
    },
    {
      "uso": "Error · tinta",
      "tinta": "#FFB4BF",
      "fondo": "#211735",
      "contraste": 10.12,
      "minimo": 4.5
    },
    {
      "uso": "Información · blanco",
      "tinta": "#164D82",
      "fondo": "#FFFFFF",
      "contraste": 8.68,
      "minimo": 4.5
    },
    {
      "uso": "Información · tinta",
      "tinta": "#ADD7FF",
      "fondo": "#211735",
      "contraste": 11.26,
      "minimo": 4.5
    },
    {
      "uso": "Texto principal · papel",
      "tinta": "#211735",
      "fondo": "#FBF3E5",
      "contraste": 15.38,
      "minimo": 4.5
    },
    {
      "uso": "Texto principal · tinta",
      "tinta": "#FBF3E5",
      "fondo": "#211735",
      "contraste": 15.38,
      "minimo": 4.5
    },
    {
      "uso": "Texto secundario · papel",
      "tinta": "#605565",
      "fondo": "#FBF3E5",
      "contraste": 6.38,
      "minimo": 4.5
    },
    {
      "uso": "Texto secundario · tinta",
      "tinta": "#B5A9AB",
      "fondo": "#211735",
      "contraste": 7.45,
      "minimo": 4.5
    },
    {
      "uso": "Titular · coral sobre tinta",
      "tinta": "#FF795D",
      "fondo": "#211735",
      "contraste": 6.58,
      "minimo": 4.5
    },
    {
      "uso": "Texto en cinta coral",
      "tinta": "#211735",
      "fondo": "#FF795D",
      "contraste": 6.58,
      "minimo": 4.5
    },
    {
      "uso": "Botón primario",
      "tinta": "#FFFFFF",
      "fondo": "#36278B",
      "contraste": 11.54,
      "minimo": 4.5
    },
    {
      "uso": "Botón primario al pasar el puntero",
      "tinta": "#FFFFFF",
      "fondo": "#2C2077",
      "contraste": 13.29,
      "minimo": 4.5
    },
    {
      "uso": "Botón peligro",
      "tinta": "#FFFFFF",
      "fondo": "#9B283B",
      "contraste": 7.61,
      "minimo": 4.5
    },
    {
      "uso": "Borde de campo · blanco",
      "tinta": "#746978",
      "fondo": "#FFFFFF",
      "contraste": 5.21,
      "minimo": 3
    },
    {
      "uso": "Foco · papel",
      "tinta": "#36278B",
      "fondo": "#FBF3E5",
      "contraste": 10.47,
      "minimo": 3
    },
    {
      "uso": "Foco · tinta",
      "tinta": "#FF795D",
      "fondo": "#211735",
      "contraste": 6.58,
      "minimo": 3
    },
    {
      "uso": "Pendiente",
      "tinta": "#34434B",
      "fondo": "#EEF1F3",
      "contraste": 9.03,
      "minimo": 4.5
    },
    {
      "uso": "Aceptado",
      "tinta": "#164D82",
      "fondo": "#E8F3FF",
      "contraste": 7.73,
      "minimo": 4.5
    },
    {
      "uso": "En recolección",
      "tinta": "#744600",
      "fondo": "#FFF0C4",
      "contraste": 7.07,
      "minimo": 4.5
    },
    {
      "uso": "En camino",
      "tinta": "#5A3A78",
      "fondo": "#F4ECFF",
      "contraste": 7.91,
      "minimo": 4.5
    },
    {
      "uso": "Entregado",
      "tinta": "#21603D",
      "fondo": "#E4F5EB",
      "contraste": 6.62,
      "minimo": 4.5
    },
    {
      "uso": "Cancelado",
      "tinta": "#9B283B",
      "fondo": "#FDECEF",
      "contraste": 6.67,
      "minimo": 4.5
    }
  ],
  "fuentes": {
    "contraste_texto": "https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html",
    "contraste_controles": "https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html",
    "iconos": "https://lucide.dev/guide/packages/lucide-react",
    "direccion_visual": "https://github.com/Nutlope/hallmark/blob/main/skills/hallmark/references/direction.md",
    "sistema_de_color": "https://github.com/jakubkrehel/skills/blob/main/skills/better-colors/SKILL.md",
    "movimiento": "https://motion.dev/docs/react-accessibility"
  },
  "alcance_operativo": {
    "cobertura": "Cabecera municipal de Zongolica. Selección de barrio o colonia de una lista.",
    "asignacion": "La primera aceptación asigna el pedido al repartidor. Ocultar una solicitud la retira solo de su lista.",
    "pago": "Tarifa fija configurable. Efectivo directo al repartidor y confirmación del cobro al entregar.",
    "cuentas": "Los repartidores permanecen pendientes hasta recibir aprobación.",
    "notificaciones": "Avisos internos mediante campana y contador.",
    "plataforma": "Web responsiva en Next.js, TypeScript y Tailwind CSS."
  },
  "componentes": {
    "boton": "Primario iris, secundario de contorno y peligro de color funcional. Pulsación a 0.96 en 150 ms. 48 px estándar y 56 px para avanzar un pedido.",
    "campo": "Etiqueta visible, borde definido, foco con anillo y error asociado al control.",
    "selector_colonia": "Selección de la lista de colonias habilitadas. Etiqueta y validación contextual.",
    "tarjeta_pedido": "Recibo con folio, dos columnas de origen y destino y línea perforada antes de tarifa y acciones. La cinta coral identifica el área de acción.",
    "etiqueta_estado": "Etiqueta redondeada de 14 px con icono de 16 px, texto visible y fondo semántico.",
    "historial": "Lista de hitos en vertical, con hora real y etiqueta legible. Un nodo destacado marca el hito actual.",
    "campana": "Icono de 22 px en superficie táctil de 48 px, con contador y nombre accesible.",
    "tabla_admin": "Encabezados de fila y columna, filtros claros, acciones por registro y desplazamiento horizontal dentro de su región.",
    "mensajes": "Confirmación con el resultado de la acción y error con siguiente paso.",
    "estado_vacio": "Ilustración original de caja cerrada, título explícito y acción para registrar un nuevo envío."
  },
  "bocetos": [
    {
      "pantalla": "Inicio",
      "objetivo": "Explicar el servicio, sus tres pasos y las dos acciones principales.",
      "ruta": "bocetos.html?pantalla=inicio"
    },
    {
      "pantalla": "Registro",
      "objetivo": "Elegir cliente o repartidor y capturar los datos.",
      "ruta": "bocetos.html?pantalla=registro"
    },
    {
      "pantalla": "Inicio de sesión",
      "objetivo": "Entrar con la cuenta del rol elegido.",
      "ruta": "bocetos.html?pantalla=entrar"
    },
    {
      "pantalla": "Nueva solicitud",
      "objetivo": "Capturar origen, destino, referencias y descripción. Mostrar tarifa antes de confirmar.",
      "ruta": "bocetos.html?pantalla=solicitud"
    },
    {
      "pantalla": "Mis pedidos",
      "objetivo": "Consultar pedidos, estados y registros finalizados.",
      "ruta": "bocetos.html?pantalla=pedidos"
    },
    {
      "pantalla": "Detalle del pedido",
      "objetivo": "Consultar la línea de tiempo y la información del repartidor.",
      "ruta": "bocetos.html?pantalla=detalle"
    },
    {
      "pantalla": "Solicitudes disponibles",
      "objetivo": "Leer origen, destino y tarifa. Aceptar u ocultar la solicitud.",
      "ruta": "bocetos.html?pantalla=disponibles"
    },
    {
      "pantalla": "Mis pedidos de reparto",
      "objetivo": "Avanzar por los estados y confirmar efectivo al entregar.",
      "ruta": "bocetos.html?pantalla=reparto"
    },
    {
      "pantalla": "Cuenta pendiente",
      "objetivo": "Comunicar la revisión de la cuenta y dónde se avisará al repartidor.",
      "ruta": "bocetos.html?pantalla=aprobacion"
    },
    {
      "pantalla": "Notificaciones",
      "objetivo": "Distinguir avisos nuevos y abrir el pedido relacionado.",
      "ruta": "bocetos.html?pantalla=notificaciones"
    },
    {
      "pantalla": "Administración",
      "objetivo": "Mostrar resumen, usuarios, pedidos, pagos, colonias, tarifa y reportes por periodo.",
      "ruta": "bocetos.html?pantalla=admin"
    }
  ],
  "archivos_tailwind": {
    "variables_css": "tokens.css",
    "tailwind_3": "tailwind.config.cjs",
    "tailwind_4": "tailwind-v4.css"
  },
  "assets_originales": [
    {
      "archivo": "fotos/pasa-de-manos.webp",
      "uso": "Portada y campaña",
      "descripcion": "Escena generada del instante en que dos personas se pasan el paquete. El gesto, la cinta y la tienda aterrizan el concepto visual."
    },
    {
      "archivo": "fotos/por-la-calle.webp",
      "uso": "Formato vertical y campaña",
      "descripcion": "Escena generada de un traslado a pie. La cinta coral enlaza esta imagen con la portada."
    },
    {
      "archivo": "fotos/la-cinta.webp",
      "uso": "Empaque y material escolar",
      "descripcion": "Escena generada del detalle de empaque, cinta y sello."
    },
    {
      "archivo": "marca/isotipo-color.svg",
      "uso": "Marca, icono y señal",
      "descripcion": "Dibujo vectorial original de un tramo de cinta que cambia de mano."
    },
    {
      "archivo": "marca/sello-entrega.svg",
      "uso": "Confirmación y etiqueta impresa",
      "descripcion": "Sello vectorial original con la cinta y anotación de efectivo."
    },
    {
      "archivo": "marca/paquete-vacio.svg",
      "uso": "Estado vacío",
      "descripcion": "Paquete vectorial en vista oblicua con cinta coral."
    }
  ],
  "naming_estado": "Nombres de trabajo. Marca y dominio pendientes de verificación.",
  "referencias": [
    {
      "nombre": "Hallmark",
      "repositorio": "Nutlope/hallmark",
      "referencia": "Bandas planas y separación mediante filetes de 1 px en Hedgerow.",
      "adaptacion": "Aplicados al recibo del pedido. Dos superficies de papel, perforación antes del efectivo y divisiones visibles entre datos.",
      "donde": "Recibo",
      "fuente": "https://github.com/Nutlope/hallmark/blob/main/skills/hallmark/references/themes/hedgerow.md#surfaces",
      "estado": "aplicada"
    },
    {
      "nombre": "Frontend Slides",
      "repositorio": "zarazhangrui/frontend-slides",
      "referencia": "Panel dividido y franja de acento en Electric Studio.",
      "adaptacion": "Portada con bloque de texto en papel, foto a sangre y cinta coral recortada sobre el borde.",
      "donde": "Portada",
      "fuente": "https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md#2-electric-studio",
      "estado": "aplicada"
    },
    {
      "nombre": "Taste Skill",
      "repositorio": "Leonxlnx/taste-skill",
      "referencia": "Composición photo/place y ajuste con títulos largos.",
      "adaptacion": "La escena de Zongolica ocupa un plano propio. El titular conserva tres niveles de lectura incluso en pantalla angosta.",
      "donde": "Portada",
      "fuente": "https://github.com/Leonxlnx/taste-skill/blob/main/README.md#L136-L155",
      "estado": "aplicada"
    },
    {
      "nombre": "Jakub / Better Motion",
      "repositorio": "jakubkrehel/skills",
      "referencia": "Pulsación a escala 0.96 con transición interrumpible de 150 ms.",
      "adaptacion": "Componente de botón del recibo y controles del laboratorio. La preferencia de movimiento reducido elimina la escala.",
      "donde": "Pulsación",
      "fuente": "https://github.com/jakubkrehel/skills/blob/main/skills/better-motion/transitions.md#scale-on-press",
      "estado": "aplicada"
    },
    {
      "nombre": "Diagram Design",
      "repositorio": "cathrynlavery/diagram-design",
      "referencia": "Línea fina y nodo destacado para el hito principal, con etiqueta cercana.",
      "adaptacion": "Seguimiento por pasos verticales. El marcador iris señala el estado actual, y la hora aparece junto al cambio registrado.",
      "donde": "Seguimiento",
      "fuente": "https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-timeline.md",
      "estado": "aplicada"
    },
    {
      "nombre": "Motion",
      "repositorio": "motiondivision/motion",
      "referencia": "Transición de posición y preferencia de movimiento reducido.",
      "adaptacion": "El marcador se desplaza entre hitos al pulsar «Avanzar». Se implementa en CSS con el mismo resultado visual en modo estático.",
      "donde": "Seguimiento",
      "fuente": "https://motion.dev/docs/react-accessibility",
      "estado": "aplicada"
    },
    {
      "nombre": "UI UX Pro Max",
      "repositorio": "nextlevelbuilder/ui-ux-pro-max-skill",
      "referencia": "Comprobar foco, contraste y reflujo de chips y etiquetas.",
      "adaptacion": "Las seis fichas incluyen ícono y texto. El importe queda separado de la etiqueta y los nombres de colonia pueden envolver.",
      "donde": "Recibo y estados",
      "fuente": "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/README.md#L124-L134",
      "estado": "aplicada"
    },
    {
      "nombre": "Google Stitch",
      "repositorio": "google-labs-code/stitch-skills",
      "referencia": "Relacionar roles, geometría y color con valores exactos de CSS/Tailwind.",
      "adaptacion": "El kit define papel, tinta y cinta, y entrega tokens y reglas de cada componente.",
      "donde": "Tokens",
      "fuente": "https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/design-md/SKILL.md#3-map-the-color-palette-tailwind-configjson",
      "estado": "aplicada"
    },
    {
      "nombre": "Scroll World",
      "repositorio": "oso95/scroll-world",
      "referencia": "Composición móvil con encuadre vertical propio.",
      "adaptacion": "Una foto vertical propia para la campaña breve y una foto horizontal para la portada.",
      "donde": "Assets",
      "fuente": "https://github.com/oso95/scroll-world",
      "estado": "aplicada"
    },
    {
      "nombre": "Remotion",
      "repositorio": "remotion-dev/skills",
      "referencia": "Separar composición, animación y tiempos de la pieza.",
      "adaptacion": "Firma animada de 740 ms. Entra un tramo, cruza la cinta y se cierra el signo. La demo se activa al pulsar.",
      "donde": "Firma animada",
      "fuente": "https://github.com/remotion-dev/skills",
      "estado": "aplicada"
    },
    {
      "nombre": "Archify",
      "repositorio": "tt-a1i/archify",
      "referencia": "Explicar un flujo con pasos junto al panel interactivo.",
      "adaptacion": "Una explicación corta al lado de cada boceto y un selector de pantallas por rol.",
      "donde": "Bocetos",
      "fuente": "https://github.com/tt-a1i/archify",
      "estado": "aplicada"
    },
    {
      "nombre": "Website Cloner Template",
      "repositorio": "JCodesMore/ai-website-cloner-template",
      "referencia": "Comparar vistas y estados en tamaños equivalentes.",
      "adaptacion": "Revisar las pantallas del proyecto a 360 px y en escritorio con el mismo contenido de prueba.",
      "donde": "Verificación",
      "fuente": "https://github.com/JCodesMore/ai-website-cloner-template",
      "estado": "aplicada"
    },
    {
      "nombre": "Motion Canvas",
      "repositorio": "motion-canvas/motion-canvas",
      "referencia": "Escenas vectoriales por secuencias.",
      "adaptacion": "Usar en una presentación si hace falta narrar la recolección y la entrega.",
      "fuente": "https://github.com/motion-canvas/motion-canvas",
      "estado": "evaluada"
    },
    {
      "nombre": "Ola",
      "repositorio": "franciscop/ola",
      "referencia": "Interpolación de valores en tiempo real.",
      "adaptacion": "Referencia para cambios dinámicos continuos. El pedido se expresa con estados discretos.",
      "fuente": "https://github.com/franciscop/ola",
      "estado": "evaluada"
    },
    {
      "nombre": "Anime.js",
      "repositorio": "juliangarnier/anime",
      "referencia": "Línea de tiempo de propiedades HTML y SVG.",
      "adaptacion": "Alternativa para prototipar el sello y la entrada de la cinta.",
      "fuente": "https://github.com/juliangarnier/anime",
      "estado": "evaluada"
    },
    {
      "nombre": "Manim",
      "repositorio": "ManimCommunity/manim",
      "referencia": "Escenas con objetos y transformaciones programables.",
      "adaptacion": "Reservar para explicar el flujo en una pieza escolar.",
      "fuente": "https://github.com/ManimCommunity/manim",
      "estado": "evaluada"
    },
    {
      "nombre": "Shifty",
      "repositorio": "jeremyckahn/shifty",
      "referencia": "Interpolación con curvas de aceleración.",
      "adaptacion": "Guía para separar duración y curva de entrada de un elemento.",
      "fuente": "https://github.com/jeremyckahn/shifty",
      "estado": "evaluada"
    },
    {
      "nombre": "Two.js",
      "repositorio": "jonobr1/two.js",
      "referencia": "Una escena en dos dimensiones puede renderizar en SVG o canvas.",
      "adaptacion": "El signo, el paquete y el sello se exportan en SVG estático para ampliar e imprimir.",
      "fuente": "https://github.com/jonobr1/two.js",
      "estado": "evaluada"
    },
    {
      "nombre": "Lottie",
      "repositorio": "airbnb/lottie-web",
      "referencia": "Separar el archivo de animación del reproductor.",
      "adaptacion": "La firma mantiene una versión estática y una animada. Lottie es una opción de producción posterior.",
      "fuente": "https://github.com/airbnb/lottie-web",
      "estado": "evaluada"
    },
    {
      "nombre": "TweenJS",
      "repositorio": "CreateJS/TweenJS",
      "referencia": "Acciones y tramos de una animación.",
      "adaptacion": "Descomponer la firma en tres tramos cortos con un final estático.",
      "fuente": "https://github.com/CreateJS/TweenJS",
      "estado": "evaluada"
    },
    {
      "nombre": "Lume",
      "repositorio": "lume/lume",
      "referencia": "Capas interactivas en 2D y 3D.",
      "adaptacion": "Explorar un mockup de empaque en una pieza externa.",
      "fuente": "https://github.com/lume/lume",
      "estado": "evaluada"
    },
    {
      "nombre": "gifenc",
      "repositorio": "mattdesl/gifenc",
      "referencia": "Paleta reducida y control por fotograma al exportar GIF.",
      "adaptacion": "La firma de tintas planas podría exportarse a GIF con una paleta corta para presentaciones.",
      "fuente": "https://github.com/mattdesl/gifenc",
      "estado": "evaluada"
    },
    {
      "nombre": "Konva",
      "repositorio": "konvajs/konva",
      "referencia": "Escena editable con formas, transformaciones y exportación.",
      "adaptacion": "El sello se entrega como vector escalable para documentos o impresión.",
      "fuente": "https://github.com/konvajs/konva",
      "estado": "evaluada"
    },
    {
      "nombre": "Blender",
      "repositorio": "blender/blender",
      "referencia": "Render de superficies, materiales e iluminación.",
      "adaptacion": "La campaña aplica un encuadre de producto con sombra de taller en la foto del empaque.",
      "fuente": "https://github.com/blender/blender",
      "estado": "evaluada"
    },
    {
      "nombre": "Three.js",
      "repositorio": "mrdoob/three.js",
      "referencia": "Composición de cámara y escena renderizada en web.",
      "adaptacion": "Referencia para un visor opcional de material impreso.",
      "fuente": "https://github.com/mrdoob/three.js",
      "estado": "evaluada"
    },
    {
      "nombre": "Godot",
      "repositorio": "godotengine/godot",
      "referencia": "Animación y escena interactivas para prototipos con estados.",
      "adaptacion": "Los estados operativos se mantienen discretos y probables con botones del boceto web.",
      "fuente": "https://github.com/godotengine/godot",
      "estado": "evaluada"
    },
    {
      "nombre": "Babylon.js",
      "repositorio": "BabylonJS/Babylon.js",
      "referencia": "Visualización de escenas y materiales en 3D.",
      "adaptacion": "Reservar para una demostración de empaque si el proyecto llega a implementarla.",
      "fuente": "https://github.com/BabylonJS/Babylon.js",
      "estado": "evaluada"
    }
  ]
};
const stateIcons = {pending:"clock", accepted:"handshake", pickup:"package-search", transit:"arrow-right", delivered:"circle-check", canceled:"circle-x"};
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, letter => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[letter]));
const badge = (key) => {
  const state = design.estados.find((item) => item.id === key) ?? design.estados[0];
  return `<span class="badge" data-state="${state.id}">${icon(stateIcons[state.id], 16)}${state.texto}</span>`;
};
