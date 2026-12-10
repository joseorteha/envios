"use client";

import Link from "next/link";
import { useState } from "react";

import { TarjetaAcceso } from "@/componentes/tarjeta-acceso";
import { Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";

export default function Recuperar() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const r = await api<{ detail: string }>("auth/password/recuperar/", {
        metodo: "POST",
        datos: { email: email.trim() },
        publica: true,
      });
      setEnviado(r.detail);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <TarjetaAcceso titulo="Recuperar contraseña" atras="/entrar">
      {enviado ? (
        <Aviso tipo="exito">{enviado}</Aviso>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
          <p className="text-gris">Te enviaremos un enlace a tu correo para crear una contraseña nueva.</p>
          <div className="grupo">
            <Campo
              etiqueta="Correo electrónico"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={error?.campo("email")}
            />
          </div>
          {error && !error.campo("email") && <Aviso tipo="error">{error.message}</Aviso>}
          <Boton type="submit" tamano="grande" cargando={enviando}>
            Enviar enlace
          </Boton>
        </form>
      )}
      <Link href="/entrar" className="enlace self-center">
        Volver a iniciar sesión
      </Link>
    </TarjetaAcceso>
  );
}
