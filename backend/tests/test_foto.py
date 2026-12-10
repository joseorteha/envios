"""Foto de perfil: la de Google al entrar con Google, subir una propia, quitarla y servirla."""

from unittest import mock

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.usuarios.google import IdentidadGoogle, foto_grande
from apps.usuarios.models import FotoPerfil

from .conftest import cliente_api, crear_usuario

pytestmark = pytest.mark.django_db

URL = "/api/auth/yo/foto/"
JPG = b"\xff\xd8\xff\xe0" + b"\x00" * 64
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
FOTO_GOOGLE = "https://lh3.googleusercontent.com/a/abc=s256-c"


def subir(api, datos, nombre="foto.jpg"):
    return api.post(URL, {"foto": SimpleUploadedFile(nombre, datos)}, format="multipart")


def test_foto_grande_de_google():
    assert foto_grande("https://lh3.googleusercontent.com/a/abc=s96-c") == FOTO_GOOGLE
    assert foto_grande("https://lh3.googleusercontent.com/a/sin-sufijo") == "https://lh3.googleusercontent.com/a/sin-sufijo"
    assert foto_grande("http://inseguro.mx/foto.jpg") == ""


def test_entrar_con_google_guarda_su_foto(api, settings):
    settings.GOOGLE_CLIENT_ID = "cliente-de-prueba.apps.googleusercontent.com"
    crear_usuario("ana@gmail.com", "cliente")
    ana = IdentidadGoogle(email="ana@gmail.com", nombre="Ana", foto=FOTO_GOOGLE)
    with mock.patch("apps.usuarios.views.verificar_credencial_google", return_value=ana):
        r = api.post("/api/auth/google/", {"credencial": "x"}, format="json")
    assert r.status_code == 200
    assert r.data["usuario"]["foto_url"] == FOTO_GOOGLE
    assert r.data["usuario"]["foto_propia"] is False


def test_subir_cambiar_y_quitar_la_foto_propia(cliente):
    api = cliente_api(cliente)
    r = subir(api, JPG)
    assert r.status_code == 200
    primera = r.data["foto_url"]
    assert primera.startswith("/api/fotos/") and r.data["foto_propia"] is True

    # Se sirve sin sesión (la clave es aleatoria), con su tipo real y caché larga.
    foto = api.get(primera)
    assert foto.status_code == 200
    assert foto["Content-Type"] == "image/jpeg"
    assert b"".join(foto.streaming_content if foto.streaming else [foto.content]) == JPG
    assert "immutable" in foto["Cache-Control"]
    assert foto["X-Content-Type-Options"] == "nosniff"

    # Una foto nueva cambia la dirección (la vieja deja de existir).
    r = subir(api, PNG, "foto.png")
    assert r.data["foto_url"] != primera
    assert api.get(primera).status_code == 404
    assert FotoPerfil.objects.filter(usuario=cliente).count() == 1

    r = api.delete(URL)
    assert r.status_code == 200
    assert r.data["foto_url"] == "" and r.data["foto_propia"] is False
    assert not FotoPerfil.objects.exists()


def test_al_quitar_la_propia_vuelve_la_de_google(cliente):
    cliente.foto_google = FOTO_GOOGLE
    cliente.save()
    api = cliente_api(cliente)
    subir(api, JPG)
    r = api.delete(URL)
    assert r.data["foto_url"] == FOTO_GOOGLE


def test_rechaza_lo_que_no_es_foto(cliente):
    r = subir(cliente_api(cliente), b"<svg onload=alert(1)>", "foto.jpg")
    assert r.status_code == 400
    assert "foto" in r.data


def test_rechaza_fotos_pesadas(cliente):
    r = subir(cliente_api(cliente), JPG + b"\x00" * (2 * 1024 * 1024))
    assert r.status_code == 400


def test_sin_sesion_no_se_puede_subir(api):
    assert subir(api, JPG).status_code == 401


def test_la_contraparte_del_pedido_ve_la_foto(cliente, pedido, repartidor):
    cliente.foto_google = FOTO_GOOGLE
    cliente.save()
    api = cliente_api(repartidor)
    assert api.post(f"/api/pedidos/{pedido['id']}/aceptar/").status_code == 200
    r = api.get(f"/api/pedidos/{pedido['id']}/")
    assert r.status_code == 200
    assert r.data["cliente"]["foto_url"] == FOTO_GOOGLE
