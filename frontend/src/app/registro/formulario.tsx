"use client";

import { Check, Package, Route } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { RedirigirConSesion } from "@/componentes/redirigir";
import { Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { useSesion } from "@/lib/sesion";

type RolRegistro = "cliente" | "repartidor";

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
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[0.9375rem] font-semibold">¿Cómo vas a usar el servicio?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["cliente", "Enviar o recibir", "Registro pedidos", Package],
              ["repartidor", "Repartir", "Entrego pedidos", Route],
            ] as const
          ).map(([valor, titulo, texto, Icono]) => {
            const elegido = rol === valor;
            return (
              <label
                key={valor}
                className={`relative flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 transition-[border-color,background-color,scale] duration-150 active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-iris ${
                  elegido ? "border-iris bg-crema" : "border-borde hover:border-gris-2"
                }`}
              >
                <input
                  type="radio"
                  name="rol"
                  value={valor}
                  checked={elegido}
                  onChange={() => setRol(valor)}
                  className="sr-only"
                />
                <Icono className={`size-6 ${elegido ? "text-iris" : "text-gris"}`} aria-hidden />
                <span className="font-extrabold">{titulo}</span>
                <span className="text-sm font-normal text-gris">{texto}</span>
                {elegido && (
                  <span aria-hidden className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-iris text-blanco">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </label>
            );
          })}
        </div>
        {rol === "repartidor" && (
          <Aviso tipo="espera" className="text-sm">
            Las cuentas de repartidor las aprueba el administrador antes de poder aceptar pedidos.
          </Aviso>
        )}
      </fieldset>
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
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" tamano="grande" cargando={enviando}>
        Crear cuenta
      </Boton>
      <p className="pt-2 text-center text-gris">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="enlace">
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
