"""Entrar con Google: inicio de sesión, registro en dos pasos y casos de error.

La verificación real de Google se sustituye por una simulación: aquí se prueba qué hace
la plataforma con la identidad ya verificada.
"""

from unittest import mock

import pytest

from apps.usuarios.google import CredencialInvalida, IdentidadGoogle
from apps.usuarios.models import Usuario

from .conftest import crear_usuario

URL = "/api/auth/google/"
VERIFICAR = "apps.usuarios.views.verificar_credencial_google"
ANA = IdentidadGoogle(email="ana@gmail.com", nombre="Ana López")

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def con_google(settings):
    settings.GOOGLE_CLIENT_ID = "cliente-de-prueba.apps.googleusercontent.com"


def test_devuelve_el_id_de_cliente(api):
    r = api.get(URL)
    assert r.status_code == 200
    assert r.data["client_id"] == "cliente-de-prueba.apps.googleusercontent.com"


def test_sin_configurar_no_esta_disponible(api, settings):
    settings.GOOGLE_CLIENT_ID = ""
    assert api.get(URL).data["client_id"] == ""
    assert api.post(URL, {"credencial": "x"}).status_code == 503


def test_cuenta_existente_inicia_sesion(api):
    crear_usuario("ana@gmail.com", Usuario.Rol.CLIENTE)
    with mock.patch(VERIFICAR, return_value=ANA):
        r = api.post(URL, {"credencial": "token"})
    assert r.status_code == 200
    assert r.data["usuario"]["email"] == "ana@gmail.com"
    assert r.data["access"] and r.data["refresh"]


def test_cuenta_nueva_pide_telefono_y_rol(api):
    with mock.patch(VERIFICAR, return_value=ANA):
        r = api.post(URL, {"credencial": "token"})
    assert r.status_code == 200
    assert r.data == {"registro_requerido": True, "email": "ana@gmail.com", "nombre_completo": "Ana López"}
    assert not Usuario.objects.filter(email="ana@gmail.com").exists()


def test_registro_de_cliente_queda_activo_y_sin_contrasena(api):
    with mock.patch(VERIFICAR, return_value=ANA):
        r = api.post(URL, {"credencial": "token", "telefono": "2781234567", "rol": "cliente"})
    assert r.status_code == 201
    assert r.data["usuario"]["estado_cuenta"] == Usuario.EstadoCuenta.ACTIVA
    u = Usuario.objects.get(email="ana@gmail.com")
    assert u.nombre_completo == "Ana López"
    assert u.telefono == "2781234567"
    assert not u.has_usable_password()


def test_registro_de_repartidor_queda_pendiente(api):
    with mock.patch(VERIFICAR, return_value=ANA):
        r = api.post(
            URL,
            {"credencial": "token", "telefono": "2781234567", "rol": "repartidor", "nombre_completo": "Ana L."},
        )
    assert r.status_code == 201
    u = Usuario.objects.get(email="ana@gmail.com")
    assert u.estado_cuenta == Usuario.EstadoCuenta.PENDIENTE
    assert u.nombre_completo == "Ana L."


def test_no_se_puede_registrar_como_administrador(api):
    with mock.patch(VERIFICAR, return_value=ANA):
        r = api.post(URL, {"credencial": "token", "telefono": "2781234567", "rol": "administrador"})
    assert r.status_code == 400
    assert not Usuario.objects.filter(email="ana@gmail.com").exists()


def test_credencial_invalida(api):
    with mock.patch(VERIFICAR, side_effect=CredencialInvalida("vencida")):
        r = api.post(URL, {"credencial": "token"})
    assert r.status_code == 400


def test_cuenta_desactivada_no_entra(api):
    crear_usuario("ana@gmail.com", Usuario.Rol.CLIENTE, estado=Usuario.EstadoCuenta.DESACTIVADA)
    with mock.patch(VERIFICAR, return_value=ANA):
        r = api.post(URL, {"credencial": "token"})
    assert r.status_code == 400
    assert "access" not in r.data
