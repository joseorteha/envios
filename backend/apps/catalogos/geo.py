"""Cálculos geográficos simples (sin PostGIS): distancia, zona de servicio y ubicación aproximada."""

import math
from decimal import Decimal

RADIO_TIERRA_M = 6_371_000

# Antes de aceptar un pedido el repartidor ve el punto redondeado a una cuadrícula
# de 0.002° (unos 220 m), para no exponer la casa del cliente (RNF-02).
PASO_APROXIMADO = 0.002
RADIO_APROXIMADO_M = 250


def distancia_m(lat1, lng1, lat2, lng2):
    """Distancia en metros entre dos puntos (fórmula del haversine)."""
    p1, p2 = math.radians(float(lat1)), math.radians(float(lat2))
    dp = p2 - p1
    dl = math.radians(float(lng2) - float(lng1))
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * RADIO_TIERRA_M * math.asin(math.sqrt(a))


def dentro_de_zona(config, lat, lng):
    return distancia_m(config.zona_centro_lat, config.zona_centro_lng, lat, lng) <= config.zona_radio_m


def aproximar(lat, lng):
    """Punto redondeado a la cuadrícula aproximada."""

    def r(x):
        return round(round(float(x) / PASO_APROXIMADO) * PASO_APROXIMADO, 6)

    return {"lat": r(lat), "lng": r(lng), "radio_m": RADIO_APROXIMADO_M}


def coordenada(valor):
    return Decimal(str(round(float(valor), 6)))
