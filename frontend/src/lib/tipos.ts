// Tipos de la API (backend/apps/*/serializers.py). Mantener en sincronía con /api/schema/.

export type Rol = "cliente" | "repartidor" | "administrador";
export type EstadoCuenta = "pendiente" | "activa" | "desactivada";
export type EstadoPedido =
  | "pendiente"
  | "aceptado"
  | "en_recoleccion"
  | "en_camino"
  | "entregado"
  | "cancelado";

export interface Usuario {
  id: number;
  email: string;
  nombre_completo: string;
  telefono: string;
  rol: Rol;
  estado_cuenta: EstadoCuenta;
  date_joined: string;
  /** Foto subida por el usuario, o la de su cuenta de Google; vacío si no tiene. */
  foto_url: string;
  /** La foto la subió el usuario (se puede quitar). Solo en los datos propios. */
  foto_propia?: boolean;
  /** Repartidor: si recibe y puede aceptar solicitudes nuevas. Solo en los datos propios. */
  en_linea?: boolean;
}

export interface UsuarioAdmin extends Usuario {
  is_active: boolean;
  last_login: string | null;
}

export interface UsuarioPublico {
  id: number;
  nombre_completo: string;
  telefono: string;
  foto_url?: string;
}

export interface Punto {
  lat: number;
  lng: number;
}

export interface PuntoAproximado extends Punto {
  radio_m: number;
}

export interface PagoResumen {
  monto: string;
  estado: "pendiente" | "realizado";
  confirmado_en: string | null;
}

export interface Pedido {
  id: number;
  folio: string;
  tipo: "envio" | "recoleccion";
  estado: EstadoPedido;
  estado_display: string;
  origen: Punto;
  direccion_origen: string;
  zona_origen: string;
  referencias_origen: string;
  destino: Punto;
  direccion_destino: string;
  zona_destino: string;
  referencias_destino: string;
  descripcion_paquete: string;
  costo: string;
  cliente: UsuarioPublico;
  repartidor: UsuarioPublico | null;
  pago: PagoResumen | null;
  creado_en: string;
  aceptado_en: string | null;
  entregado_en: string | null;
  cancelado_en: string | null;
  motivo_cancelacion: string;
}

export interface PedidoDisponible {
  id: number;
  folio: string;
  tipo: "envio" | "recoleccion";
  origen: PuntoAproximado;
  zona_origen: string;
  destino: PuntoAproximado;
  zona_destino: string;
  descripcion_paquete: string;
  costo: string;
  creado_en: string;
}

export interface CambioEstado {
  estado_anterior: EstadoPedido | "";
  estado_nuevo: EstadoPedido;
  usuario: string | null;
  nota: string;
  creado_en: string;
}

export interface Posicion {
  lat: number;
  lng: number;
  precision_m: number | null;
  actualizado_en: string;
}

export interface Seguimiento {
  seguimiento: boolean;
  posicion: Posicion | null;
}

export interface PuntoRecorrido {
  lat: number;
  lng: number;
  estado: EstadoPedido;
  registrado_en: string;
}

/** Camino real del repartidor; se conserva después de la entrega como respaldo. */
export interface Recorrido {
  puntos: PuntoRecorrido[];
  distancia_m: number;
  inicio: string | null;
  fin: string | null;
}

export interface Configuracion {
  tarifa_servicio: string;
  zona_centro_lat: string;
  zona_centro_lng: string;
  zona_radio_m: number;
  actualizado_en: string;
}

/** Decide el ícono, el color y el título del aviso (ver componentes/tipos-aviso.tsx). */
export type TipoNotificacion =
  | "general"
  | "nueva_solicitud"
  | "aceptado"
  | "recoleccion"
  | "en_camino"
  | "entregado"
  | "cancelado"
  | "soltado"
  | "cuenta"
  | "nuevo_repartidor"
  | "consulta";

/** Efectivo del repartidor día por día (GET pedidos/cobrado/?dias=7). */
export interface CobradoRepartidor {
  /** Del más antiguo a hoy, incluidos los días sin entregas. */
  dias: { fecha: string; entregas: number; cobrado: string }[];
  entregas: number;
  cobrado: string;
  /** Entregas con el pago sin confirmar, de cualquier fecha. */
  por_cobrar: string;
}

/** Lugar frecuente del cliente (GET/POST lugares/). */
export interface LugarGuardado {
  id: number;
  nombre: string;
  lat: number;
  lng: number;
  direccion: string;
  zona: string;
  referencias: string;
}

/** Lo del día del repartidor (GET pedidos/resumen/). */
export interface ResumenRepartidor {
  entregas_hoy: number;
  cobrado_hoy: string;
  entregas_total: number;
  por_confirmar: number;
}

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
  pedido_id: number | null;
  leida: boolean;
  creada_en: string;
}

export interface Pago {
  id: number;
  folio: string;
  monto: string;
  metodo: string;
  estado: "pendiente" | "realizado";
  confirmado_en: string | null;
  repartidor: string | null;
}

export interface RegistroBitacora {
  id: number;
  usuario: string;
  accion: string;
  descripcion: string;
  creado_en: string;
}

export interface Resumen {
  periodo: { desde: string | null; hasta: string | null };
  total_solicitudes: number;
  por_estado: Record<EstadoPedido, number>;
  pendientes_de_entrega: number;
  por_repartidor: { id: number; nombre: string; asignados: number; entregados: number }[];
  pagos: { realizados: number; monto_realizado: string | number; pendientes: number; monto_pendiente: string | number };
  usuarios: { clientes: number; repartidores_activos: number; repartidores_pendientes: number };
}

export interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
