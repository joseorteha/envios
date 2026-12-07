"use client";

import { useState } from "react";

import { Aparecer, Avatar, Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import type { Usuario } from "@/lib/tipos";

const ROLES = { cliente: "Cliente", repartidor: "Repartidor", administrador: "Administrador" };

function DatosPersonales({ usuario }: { usuario: Usuario }) {
  const { recargar } = useSesion();
  const [nombre, setNombre] = useState(usuario.nombre_completo);
  const [telefono, setTelefono] = useState(usuario.telefono);
  const [error, setError] = useState<ApiError | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setListo(false);
    try {
      await api("auth/yo/", { metodo: "PATCH", datos: { nombre_completo: nombre, telefono } });
      await recargar();
      setListo(true);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="hoja flex flex-col gap-4 p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">Mis datos</h2>
      <Campo
        etiqueta="Nombre completo"
        autoComplete="name"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={error?.campo("nombre_completo")}
      />
      <Campo
        etiqueta="Teléfono"
        type="tel"
        autoComplete="tel"
        value={telefono}
        onChange={(e) => setTelefono(e.target.value)}
        error={error?.campo("telefono")}
      />
      {listo && <Aviso tipo="exito">Datos guardados.</Aviso>}
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" className="self-start" cargando={enviando}>
        Guardar
      </Boton>
    </form>
  );
}

function CambiarPassword() {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setListo(false);
    try {
      await api("auth/password/cambiar/", {
        metodo: "POST",
        datos: { password_actual: actual, password_nueva: nueva },
      });
      setActual("");
      setNueva("");
      setListo(true);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="hoja flex flex-col gap-4 p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">Cambiar contraseña</h2>
      <Campo
        etiqueta="Contraseña actual"
        type="password"
        autoComplete="current-password"
        value={actual}
        onChange={(e) => setActual(e.target.value)}
        error={error?.campo("password_actual")}
      />
      <Campo
        etiqueta="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        value={nueva}
        onChange={(e) => setNueva(e.target.value)}
        error={error?.campo("password_nueva")}
      />
      {listo && <Aviso tipo="exito">Contraseña actualizada.</Aviso>}
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" variante="secundario" className="self-start" cargando={enviando}>
        Cambiar contraseña
      </Boton>
    </form>
  );
}

export default function Perfil() {
  const { usuario } = useSesion();
  if (!usuario) return null;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Aparecer className="mb-2 flex items-center gap-4">
        <Avatar nombre={usuario.nombre_completo} className="size-16 text-3xl" />
        <div className="min-w-0">
          <h1 className="rotulo truncate text-4xl">{usuario.nombre_completo}</h1>
          <p className="truncate text-gris">
            {ROLES[usuario.rol]} · {usuario.email}
          </p>
        </div>
      </Aparecer>
      <DatosPersonales usuario={usuario} />
      <CambiarPassword />
    </div>
  );
}
