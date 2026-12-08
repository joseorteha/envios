/**
 * Carga del botón oficial "Continuar con Google" (Google Identity Services).
 * El script se pide una sola vez y solo en las páginas que lo usan.
 */

const SCRIPT = "https://accounts.google.com/gsi/client";

interface RespuestaCredencial {
  credential: string;
}

interface GoogleId {
  initialize(opciones: {
    client_id: string;
    callback: (respuesta: RespuestaCredencial) => void;
    ux_mode?: "popup" | "redirect";
    context?: "signin" | "signup" | "use";
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(contenedor: HTMLElement, opciones: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let carga: Promise<GoogleId> | null = null;

export function cargarGoogle(): Promise<GoogleId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  carga ??= new Promise<GoogleId>((resolver, rechazar) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.google?.accounts?.id ? resolver(window.google.accounts.id) : rechazar(new Error("Google no respondió"));
    script.onerror = () => {
      carga = null; // permite reintentar
      rechazar(new Error("No se pudo cargar Google"));
    };
    document.head.appendChild(script);
  });
  return carga;
}
