const dinero = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const hora = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" });
const fechaCorta = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" });
const fechaLarga = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" });

export function formatoDinero(valor: string | number): string {
  return dinero.format(Number(valor));
}

/** "10:42" si es hoy; "3 dic, 10:42" si no. */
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

export function haceCuanto(iso: string, ahora = Date.now()): string {
  const s = segundosDesde(iso, ahora);
  if (s < 10) return "hace un momento";
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  return formatoFechaHora(iso);
}
