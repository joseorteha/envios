"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";

export function FormularioRestablecer() {
  const params = useSearchParams();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (!uid || !token) {
    return (
      <Aviso tipo="error">
        El enlace está incompleto. Pide uno nuevo en{" "}
        <Link href="/recuperar" className="underline">
          Recuperar contraseña
        </Link>
        .
      </Aviso>
    );
  }

  if (listo) {
    return (
      <>
        <Aviso tipo="exito">Listo. Ya puedes entrar con tu contraseña nueva.</Aviso>
        <Link href="/entrar" className="btn btn-primario btn-grande">
          Iniciar sesión
        </Link>
      </>
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await api("auth/password/restablecer/", { metodo: "POST", datos: { uid, token, password }, publica: true });
      setListo(true);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
      <div className="grupo">
        <Campo
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error?.campo("password")}
          ayuda="Al menos 8 caracteres."
        />
      </div>
      {error && !error.campo("password") && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" tamano="grande" cargando={enviando}>
        Guardar contraseña
      </Boton>
    </form>
  );
}
