"use client";

import { useEffect, useRef, useState } from "react";

import { RedirigirConSesion } from "@/componentes/redirigir";
import { type RolRegistro, SelectorRol } from "@/componentes/selector-rol";
import { Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { cargarGoogle } from "@/lib/google";
import { entrarConGoogleNativo, googleNativoDisponible, useEsApp } from "@/lib/nativo";
import { type FaltaRegistro, useSesion } from "@/lib/sesion";

interface Pendiente extends FaltaRegistro {
  credencial: string;
}

/**
 * Botón "Continuar con Google" arriba del formulario de correo (children).
 * Si la cuenta de Google es nueva, cambia a un paso corto para pedir teléfono y rol,
 * porque Google no entrega el teléfono y en la plataforma es obligatorio.
 */
export function AccesoGoogle({ children }: { children: React.ReactNode }) {
  const { entrarConGoogle } = useSesion();
  const [clientId, setClientId] = useState<string | null>(null);
  const [iosClientId, setIosClientId] = useState("");
  const [androidListo, setAndroidListo] = useState(false);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const enApp = useEsApp();

  // El ID de cliente lo da el servidor: así solo se configura en un lugar.
  useEffect(() => {
    api<{ client_id: string; ios_client_id?: string; android_listo?: boolean }>("auth/google/", { publica: true })
      .then((d) => {
        setClientId(d.client_id);
        setIosClientId(d.ios_client_id ?? "");
        setAndroidListo(!!d.android_listo);
      })
      .catch(() => setClientId(""));
  }, []);

  // La respuesta de Google llega a una función registrada una sola vez; esta referencia
  // apunta siempre a la versión actual.
  const alRecibir = useRef<(credencial: string) => void>(() => undefined);
  useEffect(() => {
    alRecibir.current = async (credencial: string) => {
      setError(null);
      setEntrando(true);
      try {
        const r = await entrarConGoogle(credencial);
        if ("registro_requerido" in r) setPendiente({ ...r, credencial });
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "No se pudo entrar con Google. Intenta de nuevo.");
      } finally {
        setEntrando(false);
      }
    };
  }, [entrarConGoogle]);

  useEffect(() => {
    if (!clientId || pendiente || enApp) return;
    let vigente = true;
    cargarGoogle()
      .then((google) => {
        const contenedor = caja.current;
        if (!vigente || !contenedor) return;
        google.initialize({
          client_id: clientId,
          callback: (r) => alRecibir.current(r.credential),
          ux_mode: "popup",
          context: "signin",
        });
        google.renderButton(contenedor, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          logo_alignment: "center",
          locale: "es-419",
          width: Math.min(400, Math.max(200, contenedor.clientWidth)),
        });
      })
      .catch(() => vigente && setError("No se pudo cargar el botón de Google. Revisa tu conexión."));
    return () => {
      vigente = false;
    };
  }, [clientId, pendiente, enApp]);

  if (pendiente) {
    return <CompletarRegistro pendiente={pendiente} onCancelar={() => setPendiente(null)} />;
  }

  // Dentro de la app el botón web de Google no funciona (Google bloquea su inicio de sesión en
  // vistas web incrustadas): se usa la ventana de cuentas nativa del sistema.
  const nativo = enApp && !!clientId && googleNativoDisponible(iosClientId, androidListo);
  if (enApp && !nativo) return <>{children}</>;

  async function entrarNativo() {
    setError(null);
    let credencial: string;
    try {
      credencial = await entrarConGoogleNativo(clientId!, iosClientId);
    } catch (e) {
      // Cerrar la ventana de cuentas no es un error.
      if (!/cancel/i.test(String((e as Error)?.message ?? e))) {
        setError("No se pudo entrar con Google. Intenta de nuevo o entra con tu correo.");
      }
      return;
    }
    alRecibir.current(credencial);
  }

  return (
    <div className="flex flex-col gap-5">
      {clientId && (
        <>
          <div className="flex flex-col gap-2">
            {nativo ? (
              <Boton variante="secundario" tamano="grande" cargando={entrando} onClick={entrarNativo}>
                <LogoGoogle />
                Continuar con Google
              </Boton>
            ) : (
              <div ref={caja} className="flex min-h-11 justify-center" aria-busy={entrando} />
            )}
            {entrando && <p className="text-center text-sm text-gris">Entrando con Google…</p>}
            {error && <Aviso tipo="error">{error}</Aviso>}
          </div>
          <div className="flex items-center gap-3 text-sm text-gris" role="separator">
            <span className="h-px flex-1 bg-borde" />o con tu correo
            <span className="h-px flex-1 bg-borde" />
          </div>
        </>
      )}
      {children}
    </div>
  );
}

function CompletarRegistro({ pendiente, onCancelar }: { pendiente: Pendiente; onCancelar: () => void }) {
  const { entrarConGoogle } = useSesion();
  const [nombre, setNombre] = useState(pendiente.nombre_completo);
  const [telefono, setTelefono] = useState("");
  const [rol, setRol] = useState<RolRegistro>("cliente");
  const [error, setError] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await entrarConGoogle(pendiente.credencial, { nombre_completo: nombre.trim(), telefono: telefono.trim(), rol });
      // RedirigirConSesion lo lleva a su inicio (o a "cuenta en revisión" si es repartidor).
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal. Intenta de nuevo."));
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
      <RedirigirConSesion />
      <Aviso tipo="info">
        Vas a crear tu cuenta con <strong className="font-bold">{pendiente.email}</strong>. Solo falta tu teléfono
        para que el repartidor o el cliente puedan comunicarse contigo.
      </Aviso>
      <SelectorRol valor={rol} onCambio={setRol} />
      <Campo
        etiqueta="Nombre completo"
        autoComplete="name"
        required
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={error?.campo("nombre_completo")}
      />
      <Campo
        etiqueta="Teléfono"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        required
        value={telefono}
        onChange={(e) => setTelefono(e.target.value)}
        error={error?.campo("telefono")}
        ayuda="Lo ve el repartidor o el cliente del pedido para coordinarse."
      />
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" tamano="grande" cargando={enviando} disabled={!telefono.trim()}>
        Crear mi cuenta
      </Boton>
      <button type="button" onClick={onCancelar} className="enlace self-center text-gris">
        Usar otra forma de entrar
      </button>
    </form>
  );
}

/** La "G" de Google en sus colores, como en el botón oficial. */
function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
