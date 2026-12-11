"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { api, ApiError, guardarTokens, leerTokens } from "./api";
import { borrarCache } from "./cache";
import { quitarPush } from "./nativo";
import type { Rol, Usuario } from "./tipos";

/** Datos extra para crear la cuenta la primera vez que alguien entra con Google. */
export interface RegistroGoogle {
  nombre_completo: string;
  telefono: string;
  rol: "cliente" | "repartidor";
}

/** Respuesta cuando la cuenta de Google todavía no existe en la plataforma. */
export interface FaltaRegistro {
  registro_requerido: true;
  email: string;
  nombre_completo: string;
}

interface Sesion {
  usuario: Usuario | null;
  /** true mientras se revisa si hay una sesión guardada. */
  cargando: boolean;
  /** true si el usuario cerró sesión (no hay que pedirle volver a la página donde estaba). */
  cerrada: boolean;
  entrar: (email: string, password: string) => Promise<Usuario>;
  /** Entra con la credencial de Google; si la cuenta no existe devuelve FaltaRegistro. */
  entrarConGoogle: (credencial: string, registro?: RegistroGoogle) => Promise<Usuario | FaltaRegistro>;
  salir: () => Promise<void>;
  recargar: () => Promise<void>;
}

const Contexto = createContext<Sesion | null>(null);

export const INICIO_POR_ROL: Record<Rol, string> = {
  cliente: "/cliente",
  repartidor: "/repartidor",
  administrador: "/admin",
};

const SIN_CAMBIO = Symbol("sin-cambio");

/** Usuario de la sesión guardada; null si no hay sesión válida; SIN_CAMBIO si no hay conexión. */
async function obtenerUsuario(): Promise<Usuario | null | typeof SIN_CAMBIO> {
  if (!leerTokens()) return null;
  try {
    return await api<Usuario>("auth/yo/");
  } catch (e) {
    // Sin conexión no se cierra la sesión; con 401 (token inválido) sí.
    if (e instanceof ApiError && e.status === 401) {
      guardarTokens(null);
      return null;
    }
    return SIN_CAMBIO;
  }
}

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [cerrada, setCerrada] = useState(false);

  const recargar = useCallback(async () => {
    const u = await obtenerUsuario();
    if (u !== SIN_CAMBIO) setUsuario(u);
  }, []);

  useEffect(() => {
    obtenerUsuario()
      .then((u) => setUsuario(u === SIN_CAMBIO ? null : u))
      .finally(() => setCargando(false));
  }, []);

  const entrar = useCallback(async (email: string, password: string) => {
    const datos = await api<{ access: string; refresh: string; usuario: Usuario }>("auth/login/", {
      metodo: "POST",
      datos: { email, password },
      publica: true,
    });
    borrarCache();
    guardarTokens({ access: datos.access, refresh: datos.refresh });
    setCerrada(false);
    setUsuario(datos.usuario);
    return datos.usuario;
  }, []);

  const entrarConGoogle = useCallback(async (credencial: string, registro?: RegistroGoogle) => {
    const datos = await api<{ access: string; refresh: string; usuario: Usuario } | FaltaRegistro>("auth/google/", {
      metodo: "POST",
      datos: { credencial, ...registro },
      publica: true,
    });
    if ("registro_requerido" in datos) return datos;
    borrarCache();
    guardarTokens({ access: datos.access, refresh: datos.refresh });
    setCerrada(false);
    setUsuario(datos.usuario);
    return datos.usuario;
  }, []);

  const salir = useCallback(async () => {
    // Antes de borrar la sesión: el teléfono deja de recibir los avisos push de esta cuenta.
    await quitarPush();
    const tokens = leerTokens();
    if (tokens?.refresh) {
      // Invalida el token de refresco en el servidor; si falla, igual se borra aquí.
      await api("auth/logout/", { metodo: "POST", datos: { refresh: tokens.refresh }, publica: true }).catch(
        () => undefined,
      );
    }
    guardarTokens(null);
    setCerrada(true);
    setUsuario(null);
  }, []);

  return (
    <Contexto.Provider value={{ usuario, cargando, cerrada, entrar, entrarConGoogle, salir, recargar }}>{children}</Contexto.Provider>
  );
}

export function useSesion(): Sesion {
  const s = useContext(Contexto);
  if (!s) throw new Error("useSesion debe usarse dentro de <SesionProvider>");
  return s;
}
