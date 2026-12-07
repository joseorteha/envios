import re

import pytest
from django.core import mail

from apps.usuarios.models import Bitacora, Usuario

from .conftest import PASSWORD, cliente_api

pytestmark = pytest.mark.django_db


def registrar(api, email, rol):
    return api.post(
        "/api/auth/registro/",
        {"email": email, "nombre_completo": "Persona Prueba", "telefono": "2781234567", "password": PASSWORD, "rol": rol},
        format="json",
    )


def test_registro_cliente_queda_activo_y_puede_iniciar_sesion(api):
    r = registrar(api, "Nuevo@Prueba.mx", "cliente")
    assert r.status_code == 201
    assert r.data["estado_cuenta"] == "activa"
    assert "password" not in r.data

    r = api.post("/api/auth/login/", {"email": "nuevo@prueba.mx", "password": PASSWORD}, format="json")
    assert r.status_code == 200
    assert r.data["usuario"]["rol"] == "cliente"
    assert "access" in r.data and "refresh" in r.data


def test_contrasena_se_guarda_cifrada(api):
    registrar(api, "cifrado@prueba.mx", "cliente")
    u = Usuario.objects.get(email="cifrado@prueba.mx")
    assert u.password != PASSWORD and u.password.startswith("pbkdf2_")


def test_no_se_puede_registrar_como_administrador(api):
    r = registrar(api, "colado@prueba.mx", "administrador")
    assert r.status_code == 400


def test_correo_duplicado_rechazado(api, cliente):
    r = registrar(api, "cliente@prueba.mx", "cliente")
    assert r.status_code == 400


def test_repartidor_queda_pendiente_hasta_que_el_admin_lo_aprueba(api, admin):
    r = registrar(api, "nuevo.repa@prueba.mx", "repartidor")
    assert r.data["estado_cuenta"] == "pendiente"
    repa = Usuario.objects.get(email="nuevo.repa@prueba.mx")

    assert cliente_api(repa).get("/api/pedidos/disponibles/").status_code == 403

    r = cliente_api(admin).post(f"/api/admin/usuarios/{repa.pk}/aprobar/")
    assert r.status_code == 200 and r.data["estado_cuenta"] == "activa"
    repa.refresh_from_db()
    assert cliente_api(repa).get("/api/pedidos/disponibles/").status_code == 200
    assert Bitacora.objects.filter(accion="aprobar_repartidor").exists()


def test_cuenta_desactivada_no_puede_iniciar_sesion(api, admin, cliente):
    r = cliente_api(admin).post(f"/api/admin/usuarios/{cliente.pk}/desactivar/", {"motivo": "Uso indebido"}, format="json")
    assert r.status_code == 200
    r = api.post("/api/auth/login/", {"email": cliente.email, "password": PASSWORD}, format="json")
    assert r.status_code == 400


def test_solo_el_admin_gestiona_usuarios(cliente, repartidor):
    assert cliente_api(cliente).get("/api/admin/usuarios/").status_code == 403
    assert cliente_api(repartidor).get("/api/admin/usuarios/").status_code == 403


def test_sin_sesion_no_hay_acceso(api):
    assert api.get("/api/pedidos/").status_code == 401


def test_actualizar_perfil_no_cambia_el_rol(cliente):
    c = cliente_api(cliente)
    r = c.patch("/api/auth/yo/", {"telefono": "2789999999", "rol": "administrador"}, format="json")
    assert r.status_code == 200
    cliente.refresh_from_db()
    assert cliente.telefono == "2789999999" and cliente.rol == "cliente"


def test_recuperar_y_restablecer_contrasena(api, cliente):
    r = api.post("/api/auth/password/recuperar/", {"email": cliente.email}, format="json")
    assert r.status_code == 200
    assert len(mail.outbox) == 1
    uid, token = re.search(r"uid=([^&\s]+)&token=(\S+)", mail.outbox[0].body).groups()

    r = api.post("/api/auth/password/restablecer/", {"uid": uid, "token": token, "password": "Otra-Clave-2026"}, format="json")
    assert r.status_code == 204
    r = api.post("/api/auth/login/", {"email": cliente.email, "password": "Otra-Clave-2026"}, format="json")
    assert r.status_code == 200
    # El enlace ya no sirve una segunda vez.
    r = api.post("/api/auth/password/restablecer/", {"uid": uid, "token": token, "password": "Tercera-Clave-2026"}, format="json")
    assert r.status_code == 400


def test_recuperar_no_revela_si_el_correo_existe(api):
    r = api.post("/api/auth/password/recuperar/", {"email": "noexiste@prueba.mx"}, format="json")
    assert r.status_code == 200
    assert len(mail.outbox) == 0


def test_aprobar_y_desactivar_notifican_al_repartidor(admin):
    from apps.notificaciones.models import Notificacion

    repa = Usuario.objects.create_user(
        email="espera@prueba.mx", password=PASSWORD, nombre_completo="Repa Espera",
        telefono="2780000001", rol="repartidor", estado_cuenta="pendiente",
    )
    a = cliente_api(admin)
    a.post(f"/api/admin/usuarios/{repa.pk}/aprobar/")
    a.post(f"/api/admin/usuarios/{repa.pk}/desactivar/", {"motivo": "Documentos falsos"}, format="json")
    mensajes = list(Notificacion.objects.filter(usuario=repa).order_by("creada_en").values_list("mensaje", flat=True))
    assert "aprobada" in mensajes[0]
    assert "Documentos falsos" in mensajes[1]


def test_cerrar_sesion_invalida_el_token_de_refresco(api, cliente):
    r = api.post("/api/auth/login/", {"email": cliente.email, "password": PASSWORD}, format="json")
    refresh = r.data["refresh"]
    assert api.post("/api/auth/logout/", {"refresh": refresh}, format="json").status_code == 200
    r = api.post("/api/auth/token/refrescar/", {"refresh": refresh}, format="json")
    assert r.status_code == 401


def test_limite_de_intentos_de_inicio_de_sesion(api, cliente):
    codigos = [
        api.post("/api/auth/login/", {"email": cliente.email, "password": "incorrecta"}, format="json").status_code
        for _ in range(11)
    ]
    assert codigos[:10] == [401] * 10
    assert codigos[10] == 429
