const screenGroups = [
  {group: "Público y acceso", screens: [
    ["inicio", "Inicio", "Explicar la cobertura, el servicio, las dos acciones y los tres pasos de un envío."],
    ["registro", "Registro", "Elegir cliente o repartidor antes de ingresar datos de la cuenta."],
    ["entrar", "Inicio de sesión", "Identificar la cuenta y dirigir a cada persona a su flujo."]
  ]},
  {group: "Cliente", screens: [
    ["solicitud", "Nueva solicitud", "Elegir colonias de una lista, capturar referencias y leer la tarifa antes de confirmar."],
    ["pedidos", "Mis pedidos", "Consultar el estado de cada pedido y abrir su detalle."],
    ["detalle", "Detalle del pedido", "Mostrar el último cambio, el historial y los datos del repartidor."]
  ]},
  {group: "Repartidor", screens: [
    ["disponibles", "Solicitudes disponibles", "Leer origen, destino y tarifa. Aceptar u ocultar la tarjeta."],
    ["reparto", "Mis pedidos de reparto", "Avanzar un pedido con una acción grande. Confirmar el efectivo al entregar."],
    ["aprobacion", "Cuenta pendiente", "Explicar que la cuenta de reparto está en revisión y dónde llega el aviso."]
  ]},
  {group: "Común y administración", screens: [
    ["notificaciones", "Notificaciones", "Distinguir avisos nuevos y abrir el pedido relacionado."],
    ["admin", "Panel de administración", "Revisar resumen, usuarios, pedidos, pagos, colonias, tarifa y reportes por periodo."]
  ]}
];
