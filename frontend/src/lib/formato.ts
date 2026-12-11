const dinero = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const hora = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" });
const fechaCorta = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" });
const fechaLarga = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" });

export function formatoDinero(valor: string | number): string {
  return dinero.format(Number(valor));
}

/** "10:42" si es hoy; "3 dic, 10:42" si no. */
/** Distancia para leer: "350 m" o "1.2 km" (redondeada a 10 m). */
export function formatoDistancia(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export function formatoFechaHora(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const hoy = new Date();
  if (d.toDateString() === hoy.toDateString()) return hora.format(d);
  const dia = d.getFullYear() === hoy.getFullYear() ? fechaCorta.format(d) : fechaLarga.format(d);
  return `${dia}, ${hora.format(d)}`;
}

export function formatoFecha(iso: string | null | undefined): string {
  return iso ? fechaLarga.format(new Date(iso)) : "";
}

/** Segundos transcurridos desde una fecha ISO. */
export function segundosDesde(iso: string, ahora = Date.now()): number {
  return Math.max(0, Math.round((ahora - new Date(iso).getTime()) / 1000));
}

const diaSemana = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" });

function mismoDia(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

/** Encabezado de un grupo de avisos: "Hoy", "Ayer" o "lunes 7 de diciembre". */
export function grupoDia(iso: string, ahora = new Date()): string {
  const d = new Date(iso);
  if (mismoDia(d, ahora)) return "Hoy";
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  if (mismoDia(d, ayer)) return "Ayer";
  const texto = diaSemana.format(d);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Hora de un aviso dentro de su grupo: "ahora", "hace 5 min", "hace 2 h" (hoy) o "10:42 a. m.". */
export function horaAviso(iso: string, ahora = Date.now()): string {
  const s = segundosDesde(iso, ahora);
  if (!mismoDia(new Date(iso), new Date(ahora))) return hora.format(new Date(iso));
  if (s < 60) return "ahora";
  const m = Math.floor(s / 60);
  if (m < 60) return `hace ${m} min`;
  return `hace ${Math.floor(m / 60)} h`;
}

export function haceCuanto(iso: string, ahora = Date.now()): string {
  const s = segundosDesde(iso, ahora);
  if (s < 10) return "hace un momento";
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  return formatoFechaHora(iso);
}
