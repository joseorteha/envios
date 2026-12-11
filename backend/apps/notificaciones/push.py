"""Avisos push a la app de Android con Firebase Cloud Messaging (API HTTP v1).

Están apagados mientras no exista la variable FCM_CREDENCIALES: la llave JSON de una cuenta
de servicio del proyecto de Firebase, codificada en base64 (`base64 -w0 llave.json`).

Cada aviso de la campana sale también como push a los teléfonos del usuario. Se manda en un
hilo aparte y solo después de guardar los cambios, para no frenar la petición ni avisar de algo
que al final no se guardó. Si Firebase falla, la campana sigue funcionando igual.
"""

import base64
import json
import logging
import threading

from django.conf import settings
from django.db import connection, transaction

log = logging.getLogger(__name__)

ALCANCE = "https://www.googleapis.com/auth/firebase.messaging"
CANAL_ANDROID = "pedidos"  # El mismo canal que crea la app (lib/nativo.ts).

# Igual que en la app (componentes/tipos-aviso.tsx).
TITULOS = {
    "general": "Toma y Va",
    "nueva_solicitud": "Nueva solicitud",
    "aceptado": "Pedido aceptado",
    "recoleccion": "Va por tu paquete",
    "en_camino": "En camino",
    "entregado": "Entregado",
    "cancelado": "Pedido cancelado",
    "soltado": "Buscando otro repartidor",
    "cuenta": "Tu cuenta",
    "nuevo_repartidor": "Repartidor por aprobar",
    "consulta": "Consulta de un usuario",
}

# El token ya no sirve (desinstalaron la app o cambió): se borra.
ERRORES_TOKEN = {"UNREGISTERED", "INVALID_ARGUMENT", "NOT_FOUND"}

_credenciales = None
_candado = threading.Lock()


def activo() -> bool:
    return bool(getattr(settings, "FCM_CREDENCIALES", ""))


def avisar(usuarios_ids, tipo, mensaje, pedido=None):
    """Programa el push para cuando se confirme la transacción en curso."""
    if not activo() or not usuarios_ids:
        return
    ids = list(usuarios_ids)
    datos = {"tipo": str(tipo), "pedido_id": str(pedido.pk) if pedido else ""}
    transaction.on_commit(lambda: _en_hilo(ids, TITULOS.get(str(tipo), "Toma y Va"), mensaje, datos))


def _en_hilo(ids, titulo, mensaje, datos):
    threading.Thread(target=enviar, args=(ids, titulo, mensaje, datos), daemon=True).start()


def _acceso():
    """Token de acceso de Google para FCM (dura una hora; se renueva solo)."""
    global _credenciales
    from google.auth.transport.requests import Request
    from google.oauth2 import service_account

    with _candado:
        if _credenciales is None:
            info = json.loads(base64.b64decode(settings.FCM_CREDENCIALES))
            _credenciales = service_account.Credentials.from_service_account_info(info, scopes=[ALCANCE])
        if not _credenciales.valid:
            _credenciales.refresh(Request())
        return _credenciales.token, _credenciales.project_id


def _mensaje(token, titulo, cuerpo, datos):
    android = {"priority": "high", "notification": {"channel_id": CANAL_ANDROID}}
    if datos.get("pedido_id"):
        # Los avisos del mismo pedido se reemplazan en la barra: queda solo el más reciente.
        android["notification"]["tag"] = f"pedido-{datos['pedido_id']}"
    return {
        "message": {
            "token": token,
            "notification": {"title": titulo, "body": cuerpo},
            "data": datos,
            "android": android,
        }
    }


def _token_invalido(respuesta) -> bool:
    try:
        error = respuesta.json().get("error", {})
    except ValueError:
        return False
    codigos = {error.get("status")}
    for detalle in error.get("details", []):
        codigos.add(detalle.get("errorCode"))
    return bool(codigos & ERRORES_TOKEN)


def enviar(usuarios_ids, titulo, cuerpo, datos):
    """Manda el push a cada teléfono registrado de esos usuarios. Nunca lanza errores."""
    import requests

    from .models import Dispositivo

    try:
        tokens = list(Dispositivo.objects.filter(usuario_id__in=usuarios_ids).values_list("token", flat=True))
        if not tokens:
            return
        acceso, proyecto = _acceso()
        url = f"https://fcm.googleapis.com/v1/projects/{proyecto}/messages:send"
        invalidos = []
        with requests.Session() as sesion:
            sesion.headers["Authorization"] = f"Bearer {acceso}"
            for token in tokens:
                r = sesion.post(url, json=_mensaje(token, titulo, cuerpo, datos), timeout=10)
                if r.status_code < 300:
                    continue
                if r.status_code in (400, 404) and _token_invalido(r):
                    invalidos.append(token)
                else:
                    log.warning("FCM respondió %s al enviar un aviso", r.status_code)
        if invalidos:
            Dispositivo.objects.filter(token__in=invalidos).delete()
    except Exception:
        log.exception("No se pudo enviar el aviso push")
    finally:
        # El hilo abrió su propia conexión a la base de datos.
        if threading.current_thread() is not threading.main_thread():
            connection.close()
