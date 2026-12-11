"use client";

import { ChevronDown, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Apartado, PaginaInfo } from "@/componentes/pagina-info";
import { Aviso, Boton, Campo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { formatoDinero } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import { vibrar } from "@/lib/nativo";
import { useSesion } from "@/lib/sesion";
import type { Configuracion, Rol } from "@/lib/tipos";

interface Pregunta {
  p: string;
  r: React.ReactNode;
  /** Solo se muestra a ese tipo de cuenta (sin sesión se muestran todas). */
  para?: Rol;
}

function preguntas(config: Configuracion | undefined): Pregunta[] {
  const tarifa = config && Number(config.tarifa_servicio) > 0 ? formatoDinero(config.tarifa_servicio) : null;
  const radio = config ? (config.zona_radio_m / 1000).toLocaleString("es-MX", { maximumFractionDigits: 1 }) : null;
  return [
    {
      p: "¿Cuánto cuesta un envío?",
      r: tarifa
        ? `La tarifa es fija: ${tarifa} por servicio, sin importar la distancia dentro de la zona. La ves antes de confirmar.`
        : "La tarifa es fija por servicio y la define el administrador. La ves antes de confirmar el pedido.",
    },
    {
      p: "¿Cómo se paga?",
      r: "En efectivo, al repartidor, cuando entrega el paquete. La app no cobra en línea.",
    },
    {
      p: "¿Hasta dónde llegan?",
      r: radio
        ? `Dentro de la zona de servicio: un círculo de ${radio} km alrededor del centro de Zongolica, el que se ve punteado en el mapa. Los dos puntos del pedido deben quedar dentro.`
        : "Dentro de la zona de servicio, el círculo punteado del mapa. Los dos puntos del pedido deben quedar dentro.",
    },
    {
      p: "¿Puedo cancelar mi pedido?",
      r: "Sí, mientras esté pendiente o aceptado, antes de que el repartidor salga a recogerlo. Desde el pedido, toca «Cancelar pedido» e indica el motivo.",
      para: "cliente",
    },
    {
      p: "¿Cómo sé dónde va mi paquete?",
      r: "En la pantalla del pedido verás al repartidor en el mapa mientras va por el paquete y lo lleva, con el tiempo estimado de llegada. Cada cambio te llega como aviso en la campana.",
      para: "cliente",
    },
    {
      p: "¿Cómo se calculan la ruta y el tiempo de llegada?",
      r: "Con OSRM (Open Source Routing Machine), un motor de rutas gratuito que calcula caminos por las calles reales de OpenStreetMap. Mide lo que le falta al repartidor por calles, desde donde va hasta su siguiente parada. Es un estimado: puede cambiar por el tráfico o el estado de las calles. La tarifa no depende de la distancia.",
    },
    {
      p: "¿Cómo guardo mi casa o mi trabajo?",
      r: "Al pedir un envío, marca el punto y escribe la dirección; aparece el botón «Guardar este lugar». La próxima vez lo eliges con un toque. Puedes borrarlos desde tu perfil.",
      para: "cliente",
    },
    {
      p: "¿Cuándo puedo empezar a repartir?",
      r: "Cuando el administrador apruebe tu cuenta. Te llega un aviso en la campana y desde ese momento ves las solicitudes disponibles.",
      para: "repartidor",
    },
    {
      p: "¿Qué pasa si me desconecto?",
      r: "Fuera de línea no te llegan ni puedes aceptar solicitudes nuevas, pero sigues con las entregas que ya tenías. Te conectas otra vez desde «Disponibles».",
      para: "repartidor",
    },
    {
      p: "Acepté un pedido y no puedo hacerlo",
      r: "Puedes soltarlo antes de salir a recogerlo, indicando el motivo. Vuelve a la lista para otros repartidores y se avisa al cliente.",
      para: "repartidor",
    },
    {
      p: "No me llegan los avisos a la barra del teléfono",
      r: "Dentro de la app, toca «Activar avisos» y acepta el permiso. Si lo negaste, actívalo en los ajustes del teléfono, en Notificaciones. Los avisos siempre se guardan en la campana.",
    },
  ];
}

function Contacto() {
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!mensaje.trim()) {
      setError("Escribe tu pregunta.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await api("ayuda/", { metodo: "POST", datos: { mensaje: mensaje.trim() } });
      setMensaje("");
      setEnviado(true);
      vibrar("exito");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 429
            ? "Ya enviaste varias preguntas. Espera un rato antes de mandar otra."
            : (err.campo("mensaje") ?? err.message)
          : "No se pudo enviar. Revisa tu conexión.",
      );
      vibrar("error");
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div className="flex flex-col gap-3">
        <Aviso tipo="exito">
          Listo, el administrador recibió tu pregunta con tu nombre y tu teléfono para comunicarse contigo.
        </Aviso>
        <Boton variante="secundario" className="self-start" onClick={() => setEnviado(false)}>
          Escribir otra pregunta
        </Boton>
      </div>
    );
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-3" noValidate>
      <Campo
        etiqueta="Tu pregunta"
        multilinea
        maxLength={160}
        value={mensaje}
        onChange={(e) => setMensaje(e.target.value)}
        error={error ?? undefined}
        ayuda={`${mensaje.length}/160 · Le llega al administrador con tu nombre y tu teléfono.`}
      />
      <Boton type="submit" cargando={enviando} className="self-start">
        <Send className="size-4" aria-hidden /> Enviar
      </Boton>
    </form>
  );
}

export default function Ayuda() {
  const { usuario, cargando } = useSesion();
  const config = useConsulta<Configuracion>("configuracion/");
  const rol = usuario?.rol;
  const lista = preguntas(config.datos).filter((q) => !q.para || !rol || q.para === rol || rol === "administrador");

  return (
    <PaginaInfo titulo="Ayuda" bajada="Respuestas rápidas y una forma de escribirle al administrador.">
      <Apartado titulo="Preguntas frecuentes">
        <div className="hoja divide-y divide-borde">
          {lista.map((q) => (
            <details key={q.p} className="pregunta group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold">
                <span className="flex-1">{q.p}</span>
                <ChevronDown
                  className="size-5 shrink-0 text-gris-2 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="px-4 pb-4 text-gris">{q.r}</p>
            </details>
          ))}
        </div>
      </Apartado>

      <Apartado titulo="Escríbenos">
        {cargando ? null : !usuario ? (
          <p>
            <Link href="/entrar?siguiente=%2Fayuda" className="enlace">
              Inicia sesión
            </Link>{" "}
            para mandarle una pregunta al administrador.
          </p>
        ) : rol === "administrador" ? (
          <p>Las preguntas de clientes y repartidores te llegan a la campana.</p>
        ) : (
          <Contacto />
        )}
      </Apartado>

      <p className="text-sm text-gris">
        Más información:{" "}
        <Link href="/terminos" className="enlace">
          Términos de uso
        </Link>{" "}
        ·{" "}
        <Link href="/privacidad" className="enlace">
          Privacidad
        </Link>
      </p>
    </PaginaInfo>
  );
}
