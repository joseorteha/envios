"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Aviso, Boton, Campo } from "@/componentes/ui";
import { ApiError } from "@/lib/api";
import { INICIO_POR_ROL, useSesion } from "@/lib/sesion";

export function FormularioEntrar() {
  const { entrar, usuario } = useSesion();
  const router = useRouter();
  const siguiente = useSearchParams().get("siguiente");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Solo rutas internas en "siguiente" (evita redirecciones a otros sitios).
  const destino = siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : null;

  useEffect(() => {
    if (usuario) router.replace(destino ?? INICIO_POR_ROL[usuario.rol]);
  }, [usuario, destino, router]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await entrar(email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal. Intenta de nuevo."));
      setEnviando(false);
    }
  }

  const mensaje =
    error?.status === 401 ? "El correo o la contraseña no son correctos." : error?.message;

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
      <div className="grupo">
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error?.campo("email")}
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error?.campo("password")}
        />
      </div>
      {mensaje && <Aviso tipo="error">{mensaje}</Aviso>}
      <Boton type="submit" tamano="grande" cargando={enviando}>
        Entrar
      </Boton>
      <div className="flex flex-col items-center gap-3 pt-2 text-center text-gris">
        <Link href="/recuperar" className="enlace">
          Olvidé mi contraseña
        </Link>
        <p>
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="enlace">
            Crear cuenta
          </Link>
        </p>
      </div>
    </form>
  );
}
