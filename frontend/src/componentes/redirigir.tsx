"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { INICIO_POR_ROL, useSesion } from "@/lib/sesion";

/** En páginas públicas: si ya hay sesión, lleva al inicio del rol. */
export function RedirigirConSesion() {
  const { usuario } = useSesion();
  const router = useRouter();
  useEffect(() => {
    if (usuario) router.replace(INICIO_POR_ROL[usuario.rol]);
  }, [usuario, router]);
  return null;
}
