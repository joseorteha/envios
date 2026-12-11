"""Avisos con tipo (para su ícono en la app) y sin avisos viejos de solicitudes ya tomadas."""

import importlib

import pytest
from django.apps import apps as registro

from apps.notificaciones.models import Notificacion
from apps.usuarios.models import Usuario

from .conftest import cliente_api

T = Notificacion.Tipo


def _crear(cliente, datos_pedido):
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 201
    return r.data["id"]


def test_nueva_solicitud_llega_con_su_tipo(cliente, repartidor, repartidor2, datos_pedido, tarifa):
    pid = _crear(cliente, datos_pedido)
    avisos = Notificacion.objects.filter(pedido_id=pid)
    assert avisos.count() == 2
    assert set(avisos.values_list("tipo", flat=True)) == {T.NUEVA_SOLICITUD}
    r = cliente_api(repartidor).get("/api/notificaciones/")
    assert r.data["results"][0]["tipo"] == "nueva_solicitud"


def test_al_aceptar_se_quitan_los_avisos_de_la_solicitud(cliente, repartidor, repartidor2, datos_pedido, tarifa):
    pid = _crear(cliente, datos_pedido)
    assert cliente_api(repartidor).post(f"/api/pedidos/{pid}/aceptar/").status_code == 200
    # El otro repartidor ya no tiene un aviso que lo lleve a un pedido que no puede aceptar.
    assert not Notificacion.objects.filter(pedido_id=pid, tipo=T.NUEVA_SOLICITUD).exists()
    aviso = Notificacion.objects.get(usuario=cliente, pedido_id=pid)
    assert aviso.tipo == T.ACEPTADO
    assert "Repartidor Uno" in aviso.mensaje


def test_al_cancelar_una_solicitud_se_quitan_sus_avisos(cliente, repartidor, datos_pedido, tarifa):
    pid = _crear(cliente, datos_pedido)
    r = cliente_api(cliente).post(f"/api/pedidos/{pid}/cancelar/", {"motivo": "Ya no lo necesito"}, format="json")
    assert r.status_code == 200
    assert not Notificacion.objects.filter(pedido_id=pid, usuario=repartidor).exists()


def test_cada_avance_tiene_su_tipo(cliente, repartidor, datos_pedido, tarifa):
    pid = _crear(cliente, datos_pedido)
    api = cliente_api(repartidor)
    api.post(f"/api/pedidos/{pid}/aceptar/")
    api.post(f"/api/pedidos/{pid}/avanzar/", {}, format="json")
    api.post(f"/api/pedidos/{pid}/avanzar/", {}, format="json")
    api.post(f"/api/pedidos/{pid}/entregar/", {"pago_recibido": True}, format="json")
    tipos = list(
        Notificacion.objects.filter(usuario=cliente, pedido_id=pid).order_by("creada_en", "id").values_list("tipo", flat=True)
    )
    assert tipos == [T.ACEPTADO, T.RECOLECCION, T.EN_CAMINO, T.ENTREGADO]


def test_soltar_avisa_al_cliente_y_vuelve_a_ofrecerse(cliente, repartidor, repartidor2, datos_pedido, tarifa):
    pid = _crear(cliente, datos_pedido)
    cliente_api(repartidor).post(f"/api/pedidos/{pid}/aceptar/")
    r = cliente_api(repartidor).post(f"/api/pedidos/{pid}/soltar/", {"motivo": "Se me ponchó la llanta"}, format="json")
    assert r.status_code == 200
    assert Notificacion.objects.filter(usuario=cliente, pedido_id=pid, tipo=T.SOLTADO).exists()
    assert Notificacion.objects.filter(usuario=repartidor2, pedido_id=pid, tipo=T.NUEVA_SOLICITUD).exists()
    assert not Notificacion.objects.filter(usuario=repartidor, pedido_id=pid, tipo=T.NUEVA_SOLICITUD).exists()


def test_registro_de_repartidor_avisa_a_los_administradores(api, admin):
    r = api.post(
        "/api/auth/registro/",
        {
            "email": "nuevo.repa@prueba.mx",
            "nombre_completo": "Repartidor Nuevo",
            "telefono": "2721234567",
            "password": "Clave-segura-123",
            "rol": "repartidor",
        },
        format="json",
    )
    assert r.status_code == 201
    aviso = Notificacion.objects.get(usuario=admin)
    assert aviso.tipo == T.NUEVO_REPARTIDOR
    assert "Repartidor Nuevo" in aviso.mensaje


def test_registro_de_cliente_no_avisa_a_los_administradores(api, admin):
    api.post(
        "/api/auth/registro/",
        {
            "email": "nuevo.cli@prueba.mx",
            "nombre_completo": "Cliente Nuevo",
            "telefono": "2721234567",
            "password": "Clave-segura-123",
            "rol": "cliente",
        },
        format="json",
    )
    assert not Notificacion.objects.filter(usuario=admin).exists()
    assert Usuario.objects.filter(email="nuevo.cli@prueba.mx").exists()


# Avisos que ya existían antes de que hubiera tipos (migración 0005).
viejos = importlib.import_module("apps.notificaciones.migrations.0005_tipo_de_avisos_viejos")


@pytest.mark.parametrize(
    ("mensaje", "tipo"),
    [
        ("Nueva solicitud disponible: Centro → Tepecuitlapa.", "nueva_solicitud"),
        ("Solicitud disponible de nuevo: Centro → Tepecuitlapa.", "nueva_solicitud"),
        ("Tu pedido ZON-2600001 fue aceptado por Ana López.", "aceptado"),
        ("Tu pedido ZON-2600001 cambió a: En proceso de recolección.", "recoleccion"),
        ("Tu pedido ZON-2600001 cambió a: En camino.", "en_camino"),
        ("Tu pedido ZON-2600001 fue entregado.", "entregado"),
        ("El repartidor soltó tu pedido ZON-2600001; vuelve a estar disponible.", "soltado"),
        ("El pedido ZON-2600001 fue cancelado. Motivo: ya no lo necesito", "cancelado"),
        ("Tu cuenta de repartidor fue aprobada. Ya puedes aceptar solicitudes.", "cuenta"),
        ("Tu cuenta fue desactivada. Motivo: pruebas", "cuenta"),
        ("Tu cuenta fue reactivada.", "cuenta"),
        ("Bienvenido a Toma y Va.", "general"),
    ],
)
def test_tipo_de_avisos_viejos_sale_de_su_texto(mensaje, tipo):
    assert viejos.tipo_por_mensaje(mensaje) == tipo


def test_migracion_solo_cambia_avisos_sin_tipo(cliente):
    viejo = Notificacion.objects.create(usuario=cliente, mensaje="Tu pedido ZON-1 fue entregado.")
    raro = Notificacion.objects.create(usuario=cliente, mensaje="Hola.")
    con_tipo = Notificacion.objects.create(
        usuario=cliente, mensaje="Tu pedido ZON-2 fue entregado.", tipo=T.CUENTA
    )
    viejos.poner_tipos(registro, None)
    for n in (viejo, raro, con_tipo):
        n.refresh_from_db()
    assert (viejo.tipo, raro.tipo, con_tipo.tipo) == (T.ENTREGADO, T.GENERAL, T.CUENTA)
