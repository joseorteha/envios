import pytest

from apps.catalogos.models import ConfiguracionServicio
from apps.notificaciones.models import Notificacion
from apps.pedidos.models import Pago, Pedido, PosicionRepartidor, PuntoRecorrido

from .conftest import DENTRO_A, FUERA, cliente_api

pytestmark = pytest.mark.django_db


# --- Registro de solicitudes (RF-04) ---

def test_crear_pedido_con_estado_inicial_costo_y_pago_pendiente(cliente, repartidor, datos_pedido, tarifa):
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 201
    assert r.data["estado"] == "pendiente"
    assert r.data["costo"] == "35.00"
    assert r.data["folio"].startswith("ZON-")
    assert r.data["pago"]["estado"] == "pendiente"
    pedido = Pedido.objects.get(pk=r.data["id"])
    assert pedido.historial.count() == 1
    # RF-10: los repartidores activos reciben aviso de la nueva solicitud.
    assert Notificacion.objects.filter(usuario=repartidor, pedido=pedido).exists()


def test_no_se_crean_pedidos_sin_tarifa_definida(cliente, datos_pedido):
    ConfiguracionServicio.obtener()  # tarifa 0
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 409


def test_punto_fuera_de_la_zona_rechazado(cliente, datos_pedido, tarifa):
    datos_pedido["destino_lat"], datos_pedido["destino_lng"] = FUERA
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 400
    assert "destino" in r.data and "origen" not in r.data
    assert Pedido.objects.count() == 0


def test_campos_obligatorios(cliente, datos_pedido, tarifa):
    datos_pedido["descripcion_paquete"] = ""
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 400


def test_solo_clientes_crean_pedidos(repartidor, datos_pedido, tarifa):
    r = cliente_api(repartidor).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 403


# --- Privacidad (RNF-02) ---

def test_cliente_no_ve_pedidos_de_otro(otro_cliente, pedido):
    c = cliente_api(otro_cliente)
    assert c.get(f"/api/pedidos/{pedido['id']}/").status_code == 404
    assert c.get("/api/pedidos/").data["count"] == 0


def test_disponibles_no_muestran_datos_del_cliente(repartidor, pedido):
    r = cliente_api(repartidor).get("/api/pedidos/disponibles/")
    item = r.data["results"][0]
    assert "cliente" not in item and "direccion_origen" not in item
    assert "referencias_origen" not in item
    # Solo la ubicación aproximada: redondeada y con un radio de incertidumbre.
    assert item["origen"]["radio_m"] == 250
    assert (item["origen"]["lat"], item["origen"]["lng"]) != DENTRO_A


# --- Asignación (RF-05, regla 3) ---

def test_repartidor_acepta_y_el_cliente_ve_al_repartidor(cliente, repartidor, pedido):
    r = cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    assert r.status_code == 200
    assert r.data["estado"] == "aceptado" and r.data["aceptado_en"]

    r = cliente_api(cliente).get(f"/api/pedidos/{pedido['id']}/")
    assert r.data["repartidor"]["nombre_completo"] == "Repartidor Uno"
    assert Notificacion.objects.filter(usuario=cliente, mensaje__contains="aceptado").exists()


def test_un_pedido_aceptado_ya_no_se_puede_aceptar(repartidor, repartidor2, pedido):
    assert cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/").status_code == 200
    r = cliente_api(repartidor2).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    assert r.status_code == 409
    assert Pedido.objects.get(pk=pedido["id"]).repartidor.email == "repa1@prueba.mx"
    assert cliente_api(repartidor2).get("/api/pedidos/disponibles/").data["count"] == 0


def test_ocultar_quita_la_solicitud_solo_para_ese_repartidor(repartidor, repartidor2, pedido):
    assert cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/ocultar/").status_code == 204
    assert cliente_api(repartidor).get("/api/pedidos/disponibles/").data["count"] == 0
    assert cliente_api(repartidor2).get("/api/pedidos/disponibles/").data["count"] == 1


# --- Seguimiento y entrega (RF-06, RF-07, regla 6) ---

def test_flujo_completo_hasta_entregado_con_pago(cliente, repartidor, pedido):
    r_api = cliente_api(repartidor)
    pid = pedido["id"]
    assert r_api.post(f"/api/pedidos/{pid}/aceptar/").data["estado"] == "aceptado"
    assert r_api.post(f"/api/pedidos/{pid}/avanzar/").data["estado"] == "en_recoleccion"
    assert r_api.post(f"/api/pedidos/{pid}/avanzar/").data["estado"] == "en_camino"
    # No se puede "avanzar" a entregado sin confirmar la entrega.
    assert r_api.post(f"/api/pedidos/{pid}/avanzar/").status_code == 409
    r = r_api.post(f"/api/pedidos/{pid}/entregar/", {"pago_recibido": True}, format="json")
    assert r.data["estado"] == "entregado" and r.data["pago"]["estado"] == "realizado"

    historial = cliente_api(cliente).get(f"/api/pedidos/{pid}/historial/").data
    assert [h["estado_nuevo"] for h in historial] == [
        "pendiente", "aceptado", "en_recoleccion", "en_camino", "entregado"
    ]
    assert all(h["creado_en"] for h in historial)
    # RF-09: aparece en el historial de ambos.
    assert cliente_api(cliente).get("/api/pedidos/?finalizados=true").data["count"] == 1
    assert cliente_api(repartidor).get("/api/pedidos/?finalizados=true").data["count"] == 1


def test_entrega_sin_pago_y_confirmacion_posterior(repartidor, pedido):
    r_api = cliente_api(repartidor)
    pid = pedido["id"]
    for paso in ("aceptar", "avanzar", "avanzar"):
        r_api.post(f"/api/pedidos/{pid}/{paso}/")
    r = r_api.post(f"/api/pedidos/{pid}/entregar/", {"pago_recibido": False}, format="json")
    assert r.data["pago"]["estado"] == "pendiente"
    r = r_api.post(f"/api/pedidos/{pid}/confirmar-pago/")
    assert r.data["pago"]["estado"] == "realizado"
    assert r_api.post(f"/api/pedidos/{pid}/confirmar-pago/").status_code == 409


def test_otro_repartidor_no_puede_actualizar_el_pedido(repartidor, repartidor2, pedido):
    cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    r = cliente_api(repartidor2).post(f"/api/pedidos/{pedido['id']}/avanzar/")
    assert r.status_code == 409
    assert Pedido.objects.get(pk=pedido["id"]).estado == "aceptado"


def test_soltar_devuelve_el_pedido_a_la_bolsa(repartidor, repartidor2, pedido):
    cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    r = cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/soltar/", {"motivo": "Se me ponchó la llanta"}, format="json")
    assert r.data["estado"] == "pendiente" and r.data["repartidor"] is None
    assert cliente_api(repartidor).get("/api/pedidos/disponibles/").data["count"] == 0
    assert cliente_api(repartidor2).get("/api/pedidos/disponibles/").data["count"] == 1


# --- Cancelaciones (RF-08, regla 4) ---

def test_cliente_cancela_antes_de_la_recoleccion(cliente, repartidor, pedido):
    cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    r = cliente_api(cliente).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": "Ya no lo necesito"}, format="json")
    assert r.status_code == 200 and r.data["estado"] == "cancelado"
    p = Pedido.objects.get(pk=pedido["id"])
    assert p.cancelado_por == cliente and p.motivo_cancelacion == "Ya no lo necesito"
    assert Notificacion.objects.filter(usuario=repartidor, mensaje__contains="cancelado").exists()


def test_cliente_no_cancela_despues_de_la_recoleccion(cliente, repartidor, pedido):
    for paso in ("aceptar", "avanzar"):
        cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/{paso}/")
    r = cliente_api(cliente).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": "x"}, format="json")
    assert r.status_code == 409


def test_admin_cancela_en_cualquier_estado_no_final(admin, repartidor, pedido):
    for paso in ("aceptar", "avanzar", "avanzar"):
        cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/{paso}/")
    r = cliente_api(admin).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": "Paquete no permitido"}, format="json")
    assert r.data["estado"] == "cancelado"


def test_cancelar_exige_motivo(cliente, pedido):
    r = cliente_api(cliente).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": ""}, format="json")
    assert r.status_code == 400


def test_repartidor_no_cancela(repartidor, pedido):
    cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    r = cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": "x"}, format="json")
    assert r.status_code == 403


# --- Administración y reportes (RF-11, RF-12) ---

def test_tarifa_solo_la_cambia_el_admin(admin, cliente, api):
    assert api.get("/api/configuracion/").status_code == 200
    assert cliente_api(cliente).patch("/api/configuracion/", {"tarifa_servicio": "1.00"}, format="json").status_code == 403
    r = cliente_api(admin).patch("/api/configuracion/", {"tarifa_servicio": "40.00"}, format="json")
    assert r.status_code == 200 and r.data["tarifa_servicio"] == "40.00"


def test_admin_ajusta_la_zona_y_queda_en_bitacora(admin, cliente, datos_pedido, tarifa):
    from apps.usuarios.models import Bitacora

    r = cliente_api(admin).patch("/api/configuracion/", {"zona_radio_m": 200}, format="json")
    assert r.status_code == 200 and r.data["zona_radio_m"] == 200
    assert "zona_radio_m" in Bitacora.objects.get(accion="cambiar_configuracion").descripcion
    # Con el radio reducido, el destino (~380 m del centro) queda fuera.
    r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    assert r.status_code == 400 and "destino" in r.data


def test_radio_de_zona_fuera_de_rango_rechazado(admin):
    r = cliente_api(admin).patch("/api/configuracion/", {"zona_radio_m": 50}, format="json")
    assert r.status_code == 400


def test_resumen_de_reportes(admin, repartidor, cliente, datos_pedido, tarifa):
    c = cliente_api(cliente)
    ids = [c.post("/api/pedidos/", datos_pedido, format="json").data["id"] for _ in range(3)]
    r_api = cliente_api(repartidor)
    for paso in ("aceptar", "avanzar", "avanzar"):
        r_api.post(f"/api/pedidos/{ids[0]}/{paso}/")
    r_api.post(f"/api/pedidos/{ids[0]}/entregar/", {"pago_recibido": True}, format="json")
    c.post(f"/api/pedidos/{ids[1]}/cancelar/", {"motivo": "x"}, format="json")

    r = cliente_api(admin).get("/api/admin/reportes/resumen/")
    assert r.status_code == 200
    assert r.data["total_solicitudes"] == 3
    assert r.data["por_estado"]["entregado"] == 1
    assert r.data["por_estado"]["cancelado"] == 1
    assert r.data["por_estado"]["pendiente"] == 1
    assert r.data["por_repartidor"][0]["entregados"] == 1
    assert r.data["pagos"]["realizados"] == 1 and r.data["pagos"]["pendientes"] == 1
    assert cliente_api(cliente).get("/api/admin/reportes/resumen/").status_code == 403


def test_notificaciones_propias(cliente, repartidor, pedido):
    cliente_api(repartidor).post(f"/api/pedidos/{pedido['id']}/aceptar/")
    c = cliente_api(cliente)
    assert c.get("/api/notificaciones/sin-leer/").data["total"] == 1
    assert c.post("/api/notificaciones/leer-todas/").status_code == 204
    assert c.get("/api/notificaciones/sin-leer/").data["total"] == 0


def test_cancelacion_del_admin_queda_en_bitacora(admin, pedido):
    from apps.usuarios.models import Bitacora

    cliente_api(admin).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": "Solicitud duplicada"}, format="json")
    registro = Bitacora.objects.get(accion="cancelar_pedido")
    assert registro.usuario == admin and "Solicitud duplicada" in registro.descripcion


# --- Seguimiento en el mapa ---

def _en_recoleccion(repartidor, pedido):
    r_api = cliente_api(repartidor)
    r_api.post(f"/api/pedidos/{pedido['id']}/aceptar/")
    r_api.post(f"/api/pedidos/{pedido['id']}/avanzar/")
    return r_api


POSICION = {"lat": 18.6672, "lng": -96.9978, "precision_m": 12}


def test_repartidor_comparte_ubicacion_y_el_cliente_la_ve(cliente, repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    r = r_api.post(f"/api/pedidos/{pedido['id']}/ubicacion/", POSICION, format="json")
    assert r.status_code == 200 and r.data["actualizado_en"]

    r = cliente_api(cliente).get(f"/api/pedidos/{pedido['id']}/ubicacion/")
    assert r.status_code == 200 and r.data["seguimiento"] is True
    assert r.data["posicion"]["lat"] == POSICION["lat"]
    # La posición en vivo es una sola (se sobrescribe); el camino va en el recorrido.
    r_api.post(f"/api/pedidos/{pedido['id']}/ubicacion/", {"lat": 18.6660, "lng": -96.9970}, format="json")
    assert PosicionRepartidor.objects.filter(pedido_id=pedido["id"]).count() == 1


def test_no_se_comparte_ubicacion_antes_de_ir_por_el_paquete(repartidor, pedido):
    r_api = cliente_api(repartidor)
    r_api.post(f"/api/pedidos/{pedido['id']}/aceptar/")
    r = r_api.post(f"/api/pedidos/{pedido['id']}/ubicacion/", POSICION, format="json")
    assert r.status_code == 409


def test_solo_el_repartidor_asignado_comparte_ubicacion(cliente, repartidor, repartidor2, pedido):
    _en_recoleccion(repartidor, pedido)
    url = f"/api/pedidos/{pedido['id']}/ubicacion/"
    assert cliente_api(repartidor2).post(url, POSICION, format="json").status_code == 409
    assert cliente_api(cliente).post(url, POSICION, format="json").status_code == 403


def test_otro_cliente_no_ve_la_ubicacion(otro_cliente, repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    r_api.post(f"/api/pedidos/{pedido['id']}/ubicacion/", POSICION, format="json")
    assert cliente_api(otro_cliente).get(f"/api/pedidos/{pedido['id']}/ubicacion/").status_code == 404


def test_el_seguimiento_se_apaga_al_entregar(cliente, repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    url = f"/api/pedidos/{pedido['id']}/ubicacion/"
    r_api.post(url, POSICION, format="json")
    r_api.post(f"/api/pedidos/{pedido['id']}/avanzar/")
    r_api.post(f"/api/pedidos/{pedido['id']}/entregar/", {"pago_recibido": True}, format="json")

    assert not PosicionRepartidor.objects.filter(pedido_id=pedido["id"]).exists()
    r = cliente_api(cliente).get(url)
    assert r.data == {"seguimiento": False, "posicion": None}
    assert r_api.post(url, POSICION, format="json").status_code == 409


def test_el_seguimiento_se_apaga_al_cancelar(admin, repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    r_api.post(f"/api/pedidos/{pedido['id']}/ubicacion/", POSICION, format="json")
    cliente_api(admin).post(f"/api/pedidos/{pedido['id']}/cancelar/", {"motivo": "Prueba"}, format="json")
    assert not PosicionRepartidor.objects.filter(pedido_id=pedido["id"]).exists()


# --- Recorrido real ---

# ~45 m al norte cada uno.
CAMINO = [
    {"lat": 18.6672, "lng": -96.9978, "precision_m": 8},
    {"lat": 18.6676, "lng": -96.9978, "precision_m": 8},
    {"lat": 18.6680, "lng": -96.9978, "precision_m": 8},
]


def test_el_recorrido_guarda_cada_punto_en_orden(cliente, repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    url = f"/api/pedidos/{pedido['id']}/ubicacion/"
    r_api.post(url, CAMINO[0], format="json")
    r_api.post(f"/api/pedidos/{pedido['id']}/avanzar/")
    for punto in CAMINO[1:]:
        r_api.post(url, punto, format="json")

    r = cliente_api(cliente).get(f"/api/pedidos/{pedido['id']}/recorrido/")
    assert r.status_code == 200
    assert [(p["lat"], p["estado"]) for p in r.data["puntos"]] == [
        (18.6672, "en_recoleccion"),
        (18.6676, "en_camino"),
        (18.668, "en_camino"),
    ]
    assert 85 <= r.data["distancia_m"] <= 95
    assert r.data["inicio"] and r.data["fin"]


def test_el_recorrido_ignora_el_temblor_del_gps_y_lecturas_imprecisas(repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    url = f"/api/pedidos/{pedido['id']}/ubicacion/"
    r_api.post(url, CAMINO[0], format="json")
    r_api.post(url, {"lat": 18.66723, "lng": -96.99782, "precision_m": 8}, format="json")  # ~4 m
    r_api.post(url, {**CAMINO[2], "precision_m": 300}, format="json")
    assert PuntoRecorrido.objects.filter(pedido_id=pedido["id"]).count() == 1
    # Aun así la posición en vivo sí se actualiza.
    assert float(PosicionRepartidor.objects.get(pedido_id=pedido["id"]).lat) == CAMINO[2]["lat"]


def test_el_recorrido_se_conserva_despues_de_entregar(cliente, repartidor, admin, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    url = f"/api/pedidos/{pedido['id']}/ubicacion/"
    r_api.post(url, CAMINO[0], format="json")
    r_api.post(f"/api/pedidos/{pedido['id']}/avanzar/")
    r_api.post(url, CAMINO[2], format="json")
    r_api.post(f"/api/pedidos/{pedido['id']}/entregar/", {"pago_recibido": True}, format="json")

    assert not PosicionRepartidor.objects.filter(pedido_id=pedido["id"]).exists()
    for quien in (cliente, repartidor, admin):
        r = cliente_api(quien).get(f"/api/pedidos/{pedido['id']}/recorrido/")
        assert r.status_code == 200 and len(r.data["puntos"]) == 2


def test_otro_cliente_no_ve_el_recorrido(otro_cliente, repartidor, pedido):
    r_api = _en_recoleccion(repartidor, pedido)
    r_api.post(f"/api/pedidos/{pedido['id']}/ubicacion/", CAMINO[0], format="json")
    assert cliente_api(otro_cliente).get(f"/api/pedidos/{pedido['id']}/recorrido/").status_code == 404


def test_pedido_sin_recorrido(cliente, pedido):
    r = cliente_api(cliente).get(f"/api/pedidos/{pedido['id']}/recorrido/")
    assert r.data == {"puntos": [], "distancia_m": 0, "inicio": None, "fin": None}
