"""Repartidor en línea / fuera de línea e historial de lo cobrado."""

from datetime import timedelta

from django.utils import timezone

from apps.notificaciones.models import Notificacion
from apps.pedidos.models import Pedido

from .conftest import cliente_api
from .test_resumen import _entregar

T = Notificacion.Tipo


def _desconectar(repartidor):
    r = cliente_api(repartidor).patch("/api/auth/yo/", {"en_linea": False}, format="json")
    assert r.status_code == 200, r.data
    assert r.data["en_linea"] is False


# ---------- En línea / fuera de línea ----------


def test_el_repartidor_empieza_en_linea(repartidor):
    assert cliente_api(repartidor).get("/api/auth/yo/").data["en_linea"] is True


def test_fuera_de_linea_no_recibe_solicitudes_nuevas(cliente, repartidor, repartidor2, datos_pedido, tarifa):
    _desconectar(repartidor)
    cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    avisados = set(Notificacion.objects.filter(tipo=T.NUEVA_SOLICITUD).values_list("usuario_id", flat=True))
    assert avisados == {repartidor2.pk}


def test_fuera_de_linea_no_puede_aceptar(cliente, repartidor, pedido):
    _desconectar(repartidor)
    r = cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    assert r.status_code == 409
    assert "fuera de línea" in r.data["detail"]
    assert Pedido.objects.get(pk=pedido["id"]).estado == "pendiente"


def test_al_reconectarse_vuelve_a_aceptar(cliente, repartidor, pedido):
    _desconectar(repartidor)
    api = cliente_api(repartidor)
    api.patch("/api/auth/yo/", {"en_linea": True}, format="json")
    assert api.post(f"/api/pedidos/{pedido['id']}/aceptar/").status_code == 200


def test_fuera_de_linea_sigue_con_su_entrega(cliente, repartidor, pedido):
    api = cliente_api(repartidor)
    api.post(f"/api/pedidos/{pedido['id']}/aceptar/")
    _desconectar(repartidor)
    assert api.post(f"/api/pedidos/{pedido['id']}/avanzar/", {}, format="json").status_code == 200


def test_pedido_soltado_no_se_ofrece_a_quien_esta_fuera_de_linea(cliente, repartidor, repartidor2, pedido):
    _desconectar(repartidor2)
    api = cliente_api(repartidor)
    api.post(f"/api/pedidos/{pedido['id']}/aceptar/")
    api.post(f"/api/pedidos/{pedido['id']}/soltar/", {"motivo": "Se me ponchó la llanta"}, format="json")
    assert not Notificacion.objects.filter(usuario=repartidor2, tipo=T.NUEVA_SOLICITUD).exists()


def test_el_cliente_no_se_pone_en_linea(cliente):
    r = cliente_api(cliente).patch("/api/auth/yo/", {"en_linea": False}, format="json")
    assert r.status_code == 400
    assert "en_linea" in r.data


# ---------- Lo cobrado ----------


def test_cobrado_da_los_ultimos_7_dias_con_hoy_al_final(cliente, repartidor, datos_pedido, tarifa):
    _entregar(cliente, repartidor, datos_pedido, pago_recibido=True)
    _entregar(cliente, repartidor, datos_pedido, pago_recibido=False)
    r = cliente_api(repartidor).get("/api/pedidos/cobrado/")
    assert r.status_code == 200
    dias = r.data["dias"]
    assert len(dias) == 7
    hoy = timezone.localdate()
    assert dias[-1] == {"fecha": hoy.isoformat(), "entregas": 2, "cobrado": "35.00"}
    assert dias[0]["fecha"] == (hoy - timedelta(days=6)).isoformat()
    assert all(d["entregas"] == 0 and d["cobrado"] == "0.00" for d in dias[:-1])
    assert r.data["entregas"] == 2
    assert r.data["cobrado"] == "35.00"
    # La entrega con el pago sin confirmar queda aparte.
    assert r.data["por_cobrar"] == "35.00"


def test_cobrado_cuenta_por_fecha_de_entrega(cliente, repartidor, datos_pedido, tarifa):
    pid = _entregar(cliente, repartidor, datos_pedido, pago_recibido=True)
    Pedido.objects.filter(pk=pid).update(entregado_en=timezone.now() - timedelta(days=3))
    r = cliente_api(repartidor).get("/api/pedidos/cobrado/?dias=30")
    assert len(r.data["dias"]) == 30
    hace_3 = (timezone.localdate() - timedelta(days=3)).isoformat()
    assert [d["fecha"] for d in r.data["dias"] if d["entregas"]] == [hace_3]
    # Fuera del periodo no cuenta.
    r = cliente_api(repartidor).get("/api/pedidos/cobrado/?dias=2")
    assert r.data["entregas"] == 0


def test_cobrado_limita_los_dias(repartidor):
    api = cliente_api(repartidor)
    assert len(api.get("/api/pedidos/cobrado/?dias=500").data["dias"]) == 31
    assert len(api.get("/api/pedidos/cobrado/?dias=abc").data["dias"]) == 7


def test_cobrado_es_de_cada_repartidor(cliente, repartidor, repartidor2, datos_pedido, tarifa):
    _entregar(cliente, repartidor, datos_pedido, pago_recibido=True)
    r = cliente_api(repartidor2).get("/api/pedidos/cobrado/")
    assert r.data["entregas"] == 0
    assert r.data["cobrado"] == "0.00"


def test_el_cliente_no_ve_lo_cobrado(cliente):
    assert cliente_api(cliente).get("/api/pedidos/cobrado/").status_code == 403
