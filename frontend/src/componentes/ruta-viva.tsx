"use client";

import { useReducedMotion } from "motion/react";

/*
  Ilustración del servicio: manzanas, calles y la ruta del repartidor.
  La ruta va siempre por el centro de las calles (nunca cruza una manzana).
  Es un dibujo, no un mapa real.
*/

const CALLES_X = [30, 120, 210, 300];
const CALLES_Y = [40, 120, 200, 270];
const ANCHO = 360;
const ALTO = 300;
const MEDIA = 8; // media calle

/** De A (abajo a la izquierda) a B (arriba a la derecha), doblando solo en esquinas. */
const RUTA = "M30 270 V200 H120 V120 H210 V40 H300";

function Manzanas() {
  const bordesX = [-20, ...CALLES_X, ANCHO + 20];
  const bordesY = [-20, ...CALLES_Y, ALTO + 20];
  const piezas: React.ReactNode[] = [];
  for (let i = 0; i < bordesX.length - 1; i++) {
    for (let j = 0; j < bordesY.length - 1; j++) {
      const x = bordesX[i] + MEDIA;
      const y = bordesY[j] + MEDIA;
      const w = bordesX[i + 1] - bordesX[i] - MEDIA * 2;
      const h = bordesY[j + 1] - bordesY[j] - MEDIA * 2;
      // Una manzana es parque, para que el plano no se vea plano.
      const parque = i === 3 && j === 2;
      piezas.push(
        <rect key={`${i}-${j}`} x={x} y={y} width={w} height={h} rx="7" fill={parque ? "var(--color-parque)" : "var(--color-crema-2)"} />,
      );
    }
  }
  return <g>{piezas}</g>;
}

export function RutaViva({ className = "" }: { className?: string }) {
  const quieto = useReducedMotion();
  const repartidor = (
    <>
      <circle r="16" fill="var(--color-iris)" opacity="0.18" />
      <circle r="8" fill="var(--color-tinta)" stroke="var(--color-blanco)" strokeWidth="3" />
    </>
  );
  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className={className} aria-hidden>
      <rect width={ANCHO} height={ALTO} fill="var(--color-blanco)" />
      <Manzanas />
      {/* Ruta con borde blanco, como en el mapa real de la app */}
      <path d={RUTA} fill="none" stroke="var(--color-blanco)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path id="rv-ruta" d={RUTA} fill="none" stroke="var(--color-iris)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {/* A: cuadro tinta. B: círculo coral. */}
      <rect x="18" y="258" width="24" height="24" rx="5" fill="var(--color-tinta)" stroke="var(--color-blanco)" strokeWidth="3" />
      <circle cx="300" cy="40" r="13" fill="var(--color-coral)" stroke="var(--color-tinta)" strokeWidth="3" />
      {quieto ? (
        <g transform="translate(120 160)">{repartidor}</g>
      ) : (
        <g>
          {repartidor}
          <animateMotion dur="8s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.82;1" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1">
            <mpath href="#rv-ruta" />
          </animateMotion>
        </g>
      )}
    </svg>
  );
}
