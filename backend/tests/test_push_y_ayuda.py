"""Avisos push (Firebase) y consultas al administrador desde la pantalla de ayuda."""

from unittest import mock

from apps.notificaciones import push
from apps.notificaciones.models import Dispositivo, Notificacion

from .conftest import cliente_api


class Respuesta:
    def __init__(self, status_code, cuerpo=None):
        self.status_code = status_code
        self._cuerpo = cuerpo or {}

    def json(self):
        return self._cuerpo


# ---------- Registro del teléfono ----------


def test_registrar_y_quitar_el_telefono(cliente, settings):
    settings.FCM_CREDENCIALES = ""
    api = cliente_api(cliente)
    r = api.post("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    # Sin credenciales de Firebase el servidor avisa que no manda push.
    assert r.status_code == 200
    assert r.data == {"activo": False}
    # Registrar dos veces el mismo token no lo duplica.
    api.post("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    assert Dispositivo.objects.filter(usuario=cliente).count() == 1
    assert api.delete("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json").status_code == 204
    assert not Dispositivo.objects.exists()


def test_con_credenciales_el_servidor_dice_que_manda_push(cliente, settings):
    settings.FCM_CREDENCIALES = "x"
    r = cliente_api(cliente).post("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    assert r.data == {"activo": True}


def test_el_token_pasa_a_la_cuenta_que_entro_al_ultimo(cliente, repartidor):
    cliente_api(cliente).post("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    cliente_api(repartidor).post("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    assert Dispositivo.objects.get(token="tok-1").usuario == repartidor


def test_no_se_quita_el_telefono_de_otra_cuenta(cliente, repartidor):
    cliente_api(cliente).post("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    cliente_api(repartidor).delete("/api/auth/yo/dispositivos/", {"token": "tok-1"}, format="json")
    assert Dispositivo.objects.filter(token="tok-1").exists()


def test_solo_los_telefonos_mas_recientes(cliente):
    api = cliente_api(cliente)
    for i in range(Dispositivo.MAXIMO_POR_USUARIO + 2):
        api.post("/api/auth/yo/dispositivos/", {"token": f"tok-{i}"}, format="json")
    assert Dispositivo.objects.filter(usuario=cliente).count() == Dispositivo.MAXIMO_POR_USUARIO


# ---------- Envío ----------


def test_sin_credenciales_no_se_manda_nada(
    cliente, repartidor, datos_pedido, tarifa, settings, django_capture_on_commit_callbacks
):
    settings.FCM_CREDENCIALES = ""
    Dispositivo.objects.create(usuario=repartidor, token="tok-r")
    with mock.patch.object(push, "_en_hilo") as en_hilo, django_capture_on_commit_callbacks(execute=True):
        cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    en_hilo.assert_not_called()


def test_con_credenciales_cada_aviso_sale_como_push(
    cliente, repartidor, datos_pedido, tarifa, settings, django_capture_on_commit_callbacks
):
    settings.FCM_CREDENCIALES = "x"
    with mock.patch.object(push, "_en_hilo") as en_hilo, django_capture_on_commit_callbacks(execute=True):
        r = cliente_api(cliente).post("/api/pedidos/", datos_pedido, format="json")
    # Se programa al confirmar la transacción, con el título del tipo y el pedido.
    en_hilo.assert_called_once()
    ids, titulo, mensaje, datos = en_hilo.call_args.args
    assert ids == [repartidor.pk]
    assert titulo == "Nueva solicitud"
    assert mensaje.startswith("Nueva solicitud disponible")
    assert datos == {"tipo": "nueva_solicitud", "pedido_id": str(r.data["id"])}


def test_enviar_borra_los_tokens_que_ya_no_sirven(repartidor):
    Dispositivo.objects.create(usuario=repartidor, token="vivo")
    Dispositivo.objects.create(usuario=repartidor, token="muerto")
    enviados = []

    def post(url, json, timeout):
        enviados.append(json["message"])
        if json["message"]["token"] == "muerto":
            return Respuesta(404, {"error": {"status": "NOT_FOUND", "details": [{"errorCode": "UNREGISTERED"}]}})
        return Respuesta(200)

    with mock.patch.object(push, "_acceso", return_value=("acceso", "proyecto")), mock.patch(
        "requests.Session.post", side_effect=post
    ):
        push.enviar([repartidor.pk], "En camino", "Tu pedido va en camino.", {"tipo": "en_camino", "pedido_id": "7"})

    assert {m["token"] for m in enviados} == {"vivo", "muerto"}
    mensaje = next(m for m in enviados if m["token"] == "vivo")
    assert mensaje["notification"] == {"title": "En camino", "body": "Tu pedido va en camino."}
    assert mensaje["android"]["notification"] == {"channel_id": "pedidos", "tag": "pedido-7"}
    assert list(Dispositivo.objects.values_list("token", flat=True)) == ["vivo"]


def test_si_firebase_falla_no_truena(repartidor):
    Dispositivo.objects.create(usuario=repartidor, token="vivo")
    with mock.patch.object(push, "_acceso", side_effect=RuntimeError("sin red")):
        push.enviar([repartidor.pk], "Aviso", "Hola", {"tipo": "general", "pedido_id": ""})
    assert Dispositivo.objects.exists()


# ---------- Ayuda ----------


def test_la_consulta_llega_a_los_administradores(cliente, admin):
    r = cliente_api(cliente).post("/api/ayuda/", {"mensaje": "¿Hasta qué hora hay servicio?"}, format="json")
    assert r.status_code == 204
    n = Notificacion.objects.get(usuario=admin)
    assert n.tipo == Notificacion.Tipo.CONSULTA
    assert "Cliente Uno" in n.mensaje
    assert "¿Hasta qué hora hay servicio?" in n.mensaje
    assert len(n.mensaje) <= 255


def test_un_repartidor_pendiente_tambien_puede_preguntar(admin):
    from apps.usuarios.models import Usuario

    from .conftest import crear_usuario

    nuevo = crear_usuario("nuevo@prueba.mx", Usuario.Rol.REPARTIDOR, estado=Usuario.EstadoCuenta.PENDIENTE)
    r = cliente_api(nuevo).post("/api/ayuda/", {"mensaje": "¿Cuándo aprueban mi cuenta?"}, format="json")
    assert r.status_code == 204


def test_la_consulta_no_puede_ir_vacia_ni_ser_muy_larga(cliente):
    api = cliente_api(cliente)
    assert api.post("/api/ayuda/", {"mensaje": "   "}, format="json").status_code == 400
    assert api.post("/api/ayuda/", {"mensaje": "x" * 161}, format="json").status_code == 400


def test_el_administrador_no_se_escribe_a_si_mismo(admin):
    assert cliente_api(admin).post("/api/ayuda/", {"mensaje": "Hola"}, format="json").status_code == 403


def test_limite_de_consultas(cliente, admin):
    api = cliente_api(cliente)
    codigos = [api.post("/api/ayuda/", {"mensaje": f"Pregunta {i}"}, format="json").status_code for i in range(6)]
    assert codigos == [204] * 5 + [429]
