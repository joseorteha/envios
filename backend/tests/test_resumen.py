"""Resumen del día del repartidor: entregas, efectivo cobrado y cobros por confirmar."""

from .conftest import cliente_api


def _entregar(cliente, repartidor, datos_pedido, pago_recibido):
    pid = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json").data["id"]
    api = cliente_api(repartidor)
    api.post(f"/api/pedidos/{pid}/aceptar/")
    api.post(f"/api/pedidos/{pid}/avanzar/", {}, format="json")
    api.post(f"/api/pedidos/{pid}/avanzar/", {}, format="json")
    r = api.post(f"/api/pedidos/{pid}/entregar/", {"pago_recibido": pago_recibido}, format="json")
    assert r.status_code == 200
    return pid


def test_resumen_cuenta_entregas_y_efectivo_del_dia(cliente, repartidor, datos_pedido, tarifa):
    _entregar(cliente, repartidor, datos_pedido, pago_recibido=True)
    _entregar(cliente, repartidor, datos_pedido, pago_recibido=False)
    r = cliente_api(repartidor).get("/api/pedidos/resumen/")
    assert r.status_code == 200
    assert r.data["entregas_hoy"] == 2
    assert r.data["entregas_total"] == 2
    # Solo cuenta el efectivo ya confirmado; el otro queda por confirmar.
    assert r.data["cobrado_hoy"] == "35.00"
    assert r.data["por_confirmar"] == 1


def test_resumen_es_de_cada_repartidor(cliente, repartidor, repartidor2, datos_pedido, tarifa):
    _entregar(cliente, repartidor, datos_pedido, pago_recibido=True)
    r = cliente_api(repartidor2).get("/api/pedidos/resumen/")
    assert r.data == {"entregas_hoy": 0, "cobrado_hoy": "0.00", "entregas_total": 0, "por_confirmar": 0}


def test_el_cliente_no_ve_resumen_de_repartidor(cliente):
    assert cliente_api(cliente).get("/api/pedidos/resumen/").status_code == 403
