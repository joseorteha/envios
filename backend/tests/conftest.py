from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.catalogos.models import ConfiguracionServicio
from apps.usuarios.models import Usuario

PASSWORD = "Prueba-Segura-2026"


def crear_usuario(email, rol, estado=Usuario.EstadoCuenta.ACTIVA, **extra):
    return Usuario.objects.create_user(
        email=email,
        password=PASSWORD,
        nombre_completo=extra.pop("nombre", email.split("@")[0].title()),
        telefono=extra.pop("telefono", "2780000000"),
        rol=rol,
        estado_cuenta=estado,
        **extra,
    )


@pytest.fixture(autouse=True)
def limpiar_limites():
    """El límite de intentos usa la caché; se limpia para que cada prueba empiece de cero."""
    from django.core.cache import cache

    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api():
    return APIClient()


def cliente_api(usuario):
    c = APIClient()
    c.force_authenticate(usuario)
    return c


@pytest.fixture
def tarifa():
    config = ConfiguracionServicio.obtener()
    config.tarifa_servicio = Decimal("35.00")
    config.save()
    return config


# Zona de prueba fija para que las pruebas no dependan de los valores del .env.
CENTRO = (18.666723, -96.998210)
RADIO_M = 2000
DENTRO_A = (18.667500, -96.999000)  # ~120 m del centro
DENTRO_B = (18.664500, -96.995500)  # ~380 m del centro
FUERA = (18.700000, -96.950000)  # ~6.4 km del centro


@pytest.fixture(autouse=True)
def zona_de_prueba(db):
    config = ConfiguracionServicio.obtener()
    config.zona_centro_lat, config.zona_centro_lng = CENTRO
    config.zona_radio_m = RADIO_M
    config.tarifa_servicio = Decimal("0.00")
    config.save()
    return config


@pytest.fixture
def cliente():
    return crear_usuario("cliente@prueba.mx", Usuario.Rol.CLIENTE, nombre="Cliente Uno")


@pytest.fixture
def otro_cliente():
    return crear_usuario("cliente2@prueba.mx", Usuario.Rol.CLIENTE, nombre="Cliente Dos")


@pytest.fixture
def repartidor():
    return crear_usuario("repa1@prueba.mx", Usuario.Rol.REPARTIDOR, nombre="Repartidor Uno")


@pytest.fixture
def repartidor2():
    return crear_usuario("repa2@prueba.mx", Usuario.Rol.REPARTIDOR, nombre="Repartidor Dos")


@pytest.fixture
def admin():
    return crear_usuario("admin@prueba.mx", Usuario.Rol.ADMINISTRADOR, nombre="Admin")


@pytest.fixture
def datos_pedido():
    return {
        "tipo": "envio",
        "origen_lat": DENTRO_A[0],
        "origen_lng": DENTRO_A[1],
        "direccion_origen": "Calle Uno 10",
        "zona_origen": "Barrio de prueba 1",
        "referencias_origen": "Portón verde",
        "destino_lat": DENTRO_B[0],
        "destino_lng": DENTRO_B[1],
        "direccion_destino": "Calle Dos 20",
        "zona_destino": "Barrio de prueba 2",
        "referencias_destino": "Frente a la tienda",
        "descripcion_paquete": "Sobre con documentos",
    }


@pytest.fixture
def pedido(cliente, datos_pedido, tarifa):
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 201, r.data
    return r.data
