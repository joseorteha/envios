/*
  Íconos propios del servicio (trazo de 2 px, esquinas redondas, como Lucide
  para que convivan). La flecha indica hacia dónde va el paquete.
*/

type Props = { className?: string };

/** Envío: el paquete sale hacia otro punto. */
export function IconoEnvio({ className = "size-6" }: Props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M3 9.5 9.5 6l6.5 3.5v7L9.5 20 3 16.5z" />
      <path d="M3 9.5 9.5 13l6.5-3.5M9.5 13v7" />
      <path d="M17 5h4.5m0 0L19 2.5M21.5 5 19 7.5" stroke="currentColor" opacity="0.65" />
    </svg>
  );
}

/** Recolección: el paquete viene hacia ti. */
export function IconoRecoleccion({ className = "size-6" }: Props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M8 9.5 14.5 6 21 9.5v7L14.5 20 8 16.5z" />
      <path d="M8 9.5l6.5 3.5L21 9.5M14.5 13v7" />
      <path d="M7.5 5H3m0 0 2.5-2.5M3 5l2.5 2.5" stroke="currentColor" opacity="0.65" />
    </svg>
  );
}

export const ICONO_TIPO = { envio: IconoEnvio, recoleccion: IconoRecoleccion } as const;
