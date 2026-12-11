import { BriefcaseBusiness, House, Star, Store } from "lucide-react";

/** Ícono de un lugar guardado según el nombre que le puso el cliente. */
export function iconoLugar(nombre: string) {
  const n = nombre.toLocaleLowerCase("es");
  if (/casa|hogar|depa/.test(n)) return House;
  if (/trabajo|oficina|escuela/.test(n)) return BriefcaseBusiness;
  if (/tienda|negocio|local/.test(n)) return Store;
  return Star;
}
