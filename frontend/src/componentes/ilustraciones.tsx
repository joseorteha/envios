"use client";

import { animate, createScope, stagger, svg } from "animejs";
import { useEffect, useRef } from "react";

/*
  Ilustraciones de Toma y Va, animadas con anime.js:
  trazos que se dibujan (svg.createDrawable), un punto que recorre la ruta
  (svg.createMotionPath) y señales que aparecen en escalón (stagger).
  Con "reducir movimiento" se quedan quietas en su estado final.
*/

export type TipoIlustracion = "vacio" | "sin-senal" | "revision" | "perdido";

const IRIS = "var(--color-iris)";
const LINEA = "var(--color-borde-2)";
const GIS = "var(--color-tinta)";
const NOCHE = "var(--color-superficie)";
const ASFALTO = "var(--color-crema-2)";

function useAnime(raiz: React.RefObject<SVGSVGElement | null>, montar: () => void) {
  useEffect(() => {
    if (!raiz.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const escena = createScope({ root: raiz.current }).add(montar);
    return () => escena.revert();
    // Se monta una sola vez por ilustración.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Ruta sin nadie: el trazo se dibuja de A a B una y otra vez; B late esperando. */
function Vacio() {
  const ref = useRef<SVGSVGElement>(null);
  useAnime(ref, () => {
    animate(svg.createDrawable(".trazo"), {
      draw: ["0 0", "0 1", "1 1"],
      duration: 2600,
      ease: "inOutQuad",
      loop: true,
      loopDelay: 400,
    });
    animate(".b", { scale: [1, 1.25, 1], duration: 1300, ease: "inOutSine", loop: true });
  });
  return (
    <svg ref={ref} viewBox="0 0 200 120" className="h-28 w-48" aria-hidden>
      <path d="M30 92 C 40 50, 160 70, 170 28" fill="none" stroke={LINEA} strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" />
      <path className="trazo" d="M30 92 C 40 50, 160 70, 170 28" fill="none" stroke={IRIS} strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="92" r="9" fill={NOCHE} stroke={IRIS} strokeWidth="3.5" />
      <circle className="b" cx="170" cy="28" r="10" fill={ASFALTO} style={{ transformOrigin: "170px 28px" }} />
    </svg>
  );
}

/** El repartidor con sus ondas de señal que se prenden y apagan en escalón. */
function SinSenal() {
  const ref = useRef<SVGSVGElement>(null);
  useAnime(ref, () => {
    animate(".onda", {
      opacity: [0.15, 1, 0.15],
      duration: 1500,
      delay: stagger(220),
      ease: "inOutSine",
      loop: true,
    });
    animate(".tache", { rotate: [-8, 8], duration: 700, ease: "inOutSine", loop: true, alternate: true });
  });
  return (
    <svg ref={ref} viewBox="0 0 200 140" className="h-32 w-48" aria-hidden>
      <g fill="none" stroke={IRIS} strokeWidth="5" strokeLinecap="round">
        <path className="onda" d="M84 74 A 20 20 0 0 1 116 74" />
        <path className="onda" d="M70 60 A 40 40 0 0 1 130 60" />
        <path className="onda" d="M56 46 A 60 60 0 0 1 144 46" />
      </g>
      <circle cx="100" cy="96" r="14" fill={GIS} stroke={NOCHE} strokeWidth="5" />
      <g className="tache" style={{ transformOrigin: "150px 104px" }}>
        <circle cx="150" cy="104" r="16" fill="var(--color-ambar)" />
        <path d="M143 97 L157 111 M157 97 L143 111" stroke={NOCHE} strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Cuenta en revisión: un reloj cuyo aro punteado gira y la manecilla avanza. */
function Revision() {
  const ref = useRef<SVGSVGElement>(null);
  useAnime(ref, () => {
    animate(".aro", { rotate: 360, duration: 12000, ease: "linear", loop: true });
    animate(".manecilla", { rotate: 360, duration: 3000, ease: "inOutQuart", loop: true });
    animate(svg.createDrawable(".palomita"), { draw: ["0 0", "0 1"], duration: 900, delay: 400, ease: "outExpo" });
  });
  return (
    <svg ref={ref} viewBox="0 0 160 140" className="h-32 w-40" aria-hidden>
      <circle className="aro" cx="70" cy="70" r="52" fill="none" stroke="var(--color-ambar)" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" style={{ transformOrigin: "70px 70px" }} />
      <circle cx="70" cy="70" r="38" fill={ASFALTO} />
      <line className="manecilla" x1="70" y1="70" x2="70" y2="44" stroke={GIS} strokeWidth="5" strokeLinecap="round" style={{ transformOrigin: "70px 70px" }} />
      <circle cx="70" cy="70" r="5" fill={GIS} />
      <circle cx="122" cy="106" r="18" fill={IRIS} />
      <path className="palomita" d="M113 106 L120 113 L132 99" fill="none" stroke={NOCHE} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 404: el repartidor sigue la ruta, que se corta antes de llegar. */
function Perdido() {
  const ref = useRef<SVGSVGElement>(null);
  useAnime(ref, () => {
    animate(svg.createDrawable(".trazo"), { draw: ["0 0", "0 1"], duration: 1800, ease: "inOutQuad" });
    animate(".repartidor", {
      ...svg.createMotionPath(".trazo"),
      duration: 1800,
      ease: "inOutQuad",
    });
    animate(".pregunta", { opacity: [0, 1], translateY: [10, 0], duration: 500, delay: 1800, ease: "outBack" });
    animate(".pregunta", { translateY: [0, -6], duration: 900, delay: 2400, ease: "inOutSine", loop: true, alternate: true });
  });
  return (
    <svg ref={ref} viewBox="0 0 280 170" className="h-44 w-72" aria-hidden>
      <g fill="none" stroke="var(--color-crema)" strokeLinecap="round">
        <path d="M-10 150 C 60 140, 100 90, 170 96" strokeWidth="18" />
        <path d="M60 -10 C 70 40, 120 60, 150 90" strokeWidth="12" />
      </g>
      <path className="trazo" d="M30 146 C 70 138, 110 92, 168 96" fill="none" stroke={IRIS} strokeWidth="4" strokeLinecap="round" />
      <circle cx="30" cy="146" r="9" fill={NOCHE} stroke={IRIS} strokeWidth="3.5" />
      <path d="M190 100 l8 -6 M202 108 l10 -2 M196 86 l6 -9" stroke={LINEA} strokeWidth="3" strokeLinecap="round" />
      <circle className="repartidor" cx="0" cy="0" r="9" fill={GIS} stroke={NOCHE} strokeWidth="3.5" transform="translate(168 96)" />
      <g className="pregunta">
        <circle cx="236" cy="54" r="26" fill={IRIS} />
        <text x="236" y="65" textAnchor="middle" fontSize="32" fontWeight="900" fill={NOCHE} fontFamily="var(--font-archivo), sans-serif">
          ?
        </text>
      </g>
    </svg>
  );
}

export function Ilustracion({ tipo }: { tipo: TipoIlustracion }) {
  if (tipo === "sin-senal") return <SinSenal />;
  if (tipo === "revision") return <Revision />;
  if (tipo === "perdido") return <Perdido />;
  return <Vacio />;
}
