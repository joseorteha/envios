"use client";

import type L from "leaflet";
import { Circle, Marker, useMapEvents } from "react-leaflet";

import { redondear6 } from "@/lib/geo";
import type { Punto } from "@/lib/tipos";

import { COLORES, iconoPin, Mapa } from "./base";

export interface MapaZonaProps {
  centro: Punto;
  radio: number;
  onCentro: (p: Punto) => void;
}

function Clic({ onCentro }: { onCentro: (p: Punto) => void }) {
  useMapEvents({
    click(e) {
      onCentro({ lat: redondear6(e.latlng.lat), lng: redondear6(e.latlng.lng) });
    },
  });
  return null;
}

export default function MapaZona({ centro, radio, onCentro }: MapaZonaProps) {
  return (
    <Mapa centro={centro} zoom={14} alto="min(60vh, 460px)" etiqueta="Mapa de la zona de servicio">
      <Circle
        center={[centro.lat, centro.lng]}
        radius={radio}
        pathOptions={{ color: COLORES.iris, weight: 2, dashArray: "4 8", fillColor: COLORES.iris, fillOpacity: 0.08 }}
        interactive={false}
      />
      <Marker
        position={[centro.lat, centro.lng]}
        icon={iconoPin("•")}
        draggable
        eventHandlers={{
          dragend(e) {
            const ll = (e.target as L.Marker).getLatLng();
            onCentro({ lat: redondear6(ll.lat), lng: redondear6(ll.lng) });
          },
        }}
        title="Centro de la zona (arrástralo)"
      />
      <Clic onCentro={onCentro} />
    </Mapa>
  );
}
