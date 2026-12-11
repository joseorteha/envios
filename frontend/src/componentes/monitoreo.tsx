"use client";

import { useEffect } from "react";

// Se fija al compilar en Vercel. Vacío = sin monitoreo (no se descarga nada de Sentry).
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

/**
 * Monitoreo de errores con Sentry: los errores que vea alguien en su teléfono o navegador llegan
 * al tablero de Sentry. No manda datos personales; las direcciones de la API van sin parámetros.
 */
export function Monitoreo() {
  useEffect(() => {
    if (!DSN) return;
    import("@sentry/browser")
      .then((Sentry) =>
        Sentry.init({
          dsn: DSN,
          environment: process.env.NEXT_PUBLIC_SENTRY_ENTORNO || "produccion",
          // Sin datos personales: ni usuario, ni cookies, ni encabezados, ni cuerpos de las peticiones.
          dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: false,
            httpBodies: [],
            urlQueryParams: false,
          },
          tracesSampleRate: 0,
          // Los avisos de extensiones del navegador y los cortes de red no son errores de la app.
          ignoreErrors: ["ResizeObserver loop", "Failed to fetch", "Load failed", "NetworkError"],
          beforeSend(evento) {
            if (evento.request?.url) evento.request.url = evento.request.url.split("?")[0];
            return evento;
          },
        }),
      )
      .catch(() => undefined);
  }, []);
  return null;
}
