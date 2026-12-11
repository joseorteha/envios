"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { RedirigirConSesion } from "@/componentes/redirigir";
import { type RolRegistro, SelectorRol } from "@/componentes/selector-rol";
import { Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { useSesion } from "@/lib/sesion";

export function FormularioRegistro() {
  const { entrar } = useSesion();
  const inicial: RolRegistro = useSearchParams().get("rol") === "repartidor" ? "repartidor" : "cliente";
  const [rol, setRol] = useState<RolRegistro>(inicial);
  const [datos, setDatos] = useState({ nombre_completo: "", telefono: "", email: "", password: "" });
  const [error, setError] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos({ ...datos, [campo]: e.target.value });

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await api("auth/registro/", {
        metodo: "POST",
        datos: { ...datos, email: datos.email.trim(), rol },
        publica: true,
      });
      // Entra de una vez; RedirigirConSesion lo lleva a su inicio (o a "cuenta en revisión").
      await entrar(datos.email.trim(), datos.password);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal. Intenta de nuevo."));
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
      <RedirigirConSesion />
      <SelectorRol valor={rol} onCambio={setRol} />
      <div className="grupo">
        <Campo
          etiqueta="Nombre completo"
          autoComplete="name"
          required
          value={datos.nombre_completo}
          onChange={cambiar("nombre_completo")}
          error={error?.campo("nombre_completo")}
        />
        <Campo
          etiqueta="Teléfono"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          value={datos.telefono}
          onChange={cambiar("telefono")}
          error={error?.campo("telefono")}
          ayuda="Lo ve el repartidor o el cliente del pedido para coordinarse."
        />
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={datos.email}
          onChange={cambiar("email")}
          error={error?.campo("email")}
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          required
          value={datos.password}
          onChange={cambiar("password")}
          error={error?.campo("password")}
          ayuda="Al menos 8 caracteres; que no sea solo números ni se parezca a tu nombre."
        />
      </div>
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" tamano="grande" cargando={enviando}>
        Crear cuenta
      </Boton>
      <p className="text-center text-sm text-gris">
        Al crear tu cuenta aceptas los{" "}
        <Link href="/terminos" className="enlace">
          Términos de uso
        </Link>{" "}
        y el{" "}
        <Link href="/privacidad" className="enlace">
          uso de tus datos
        </Link>
        .
      </p>
      <p className="pt-2 text-center text-gris">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="enlace">
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
