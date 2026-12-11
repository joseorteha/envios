"""Reglas de negocio de los pedidos.

Toda modificación de un pedido pasa por estas funciones para que las reglas
se apliquen igual desde la API, el panel de administración o las pruebas.
Las operaciones que compiten entre usuarios bloquean la fila del pedido
(SELECT ... FOR UPDATE) dentro de una transacción (RF-05, RNF-11).
"""

import math

from django.db import transaction
from django.utils import timezone

from apps.catalogos.models import ConfiguracionServicio
from apps.notificaciones.models import Notificacion, notificar, notificar_varios, retirar_solicitud
from apps.usuarios.models import Bitacora, Usuario

from .models import (
    ESTADOS_FINALES,
    EstadoPedido,
    HistorialEstado,
    Pago,
    Pedido,
    PedidoOculto,
    PosicionRepartidor,
    PuntoRecorrido,
)

E = EstadoPedido
T = Notificacion.Tipo

# Avance normal que hace el repartidor (la entrega tiene su propia función).
SIGUIENTE_ESTADO = {
    E.ACEPTADO: E.EN_RECOLECCION,
    E.EN_RECOLECCION: E.EN_CAMINO,
}

# Regla 4: el cliente solo cancela antes de la recolección.
ESTADOS_CANCELABLES_CLIENTE = {E.PENDIENTE, E.ACEPTADO}

# El repartidor comparte su ubicación solo mientras va por el paquete o lo lleva.
ESTADOS_CON_SEGUIMIENTO = {E.EN_RECOLECCION, E.EN_CAMINO}

# Recorrido: no se guardan lecturas de GPS muy imprecisas ni movimientos menores
# a unos pasos (con el teléfono quieto el GPS "tiembla" unos metros).
RECORRIDO_PRECISION_MAX_M = 50
RECORRIDO_MOVIMIENTO_MIN_M = 10


class ReglaNegocioError(Exception):
    """La operación no está permitida por las reglas del servicio."""


def _registrar(pedido, anterior, usuario, nota=""):
    HistorialEstado.objects.create(
        pedido=pedido,
        estado_anterior=anterior or "",
        estado_nuevo=pedido.estado,
        usuario=usuario,
        nota=nota[:255],
    )


def _bloquear(pedido_id):
    try:
        return Pedido.objects.select_for_update().get(pk=pedido_id)
    except Pedido.DoesNotExist as exc:
        raise ReglaNegocioError("El pedido no existe.") from exc


def _repartidores_activos():
    """Repartidores que reciben solicitudes nuevas: cuenta activa y en línea."""
    return Usuario.objects.filter(
        rol=Usuario.Rol.REPARTIDOR,
        estado_cuenta=Usuario.EstadoCuenta.ACTIVA,
        is_active=True,
        en_linea=True,
    )


def _ruta(pedido):
    if pedido.zona_origen and pedido.zona_destino:
        return f"{pedido.zona_origen} → {pedido.zona_destino}"
    return pedido.folio


def _apagar_seguimiento(pedido):
    PosicionRepartidor.objects.filter(pedido=pedido).delete()


def _exigir_asignado(pedido, repartidor):
    if pedido.repartidor_id != repartidor.pk:
        raise ReglaNegocioError("Este pedido no está asignado a ti.")


@transaction.atomic
def crear_pedido(cliente, **datos):
    """RF-04: registra la solicitud con estado inicial, costo y pago pendiente."""
    tarifa = ConfiguracionServicio.obtener().tarifa_servicio
    if tarifa <= 0:
        raise ReglaNegocioError(
            "El administrador aún no ha definido la tarifa del servicio."
        )
    pedido = Pedido.objects.create(cliente=cliente, costo=tarifa, **datos)
    Pago.objects.create(pedido=pedido, monto=tarifa)
    _registrar(pedido, "", cliente, "Solicitud registrada")
    notificar_varios(
        _repartidores_activos(),
        f"Nueva solicitud disponible: {_ruta(pedido)}.",
        pedido,
        T.NUEVA_SOLICITUD,
    )
    return pedido


@transaction.atomic
def aceptar_pedido(pedido_id, repartidor):
    """RF-05 / regla 3: el primer repartidor que acepta se queda con el pedido."""
    if not repartidor.en_linea:
        raise ReglaNegocioError("Estás fuera de línea. Conéctate para aceptar solicitudes.")
    pedido = _bloquear(pedido_id)
    if pedido.estado != E.PENDIENTE:
        raise ReglaNegocioError("Este pedido ya no está disponible.")
    anterior = pedido.estado
    pedido.repartidor = repartidor
    pedido.estado = E.ACEPTADO
    pedido.aceptado_en = timezone.now()
    pedido.save(update_fields=["repartidor", "estado", "aceptado_en"])
    _registrar(pedido, anterior, repartidor, "Aceptado por el repartidor")
    retirar_solicitud(pedido)
    notificar(
        pedido.cliente,
        f"Tu pedido {pedido.folio} fue aceptado por {repartidor.nombre_completo}.",
        pedido,
        T.ACEPTADO,
    )
    return pedido


@transaction.atomic
def ocultar_pedido(pedido_id, repartidor):
    """Regla 3: 'rechazar' = dejar de ver la solicitud en la lista de disponibles."""
    pedido = _bloquear(pedido_id)
    if pedido.estado != E.PENDIENTE:
        raise ReglaNegocioError("Solo se pueden ocultar solicitudes disponibles.")
    PedidoOculto.objects.get_or_create(repartidor=repartidor, pedido=pedido)
    return pedido


@transaction.atomic
def avanzar_estado(pedido_id, repartidor, nota=""):
    """RF-06: aceptado → en recolección → en camino."""
    pedido = _bloquear(pedido_id)
    _exigir_asignado(pedido, repartidor)
    siguiente = SIGUIENTE_ESTADO.get(pedido.estado)
    if siguiente is None:
        raise ReglaNegocioError(
            f"No se puede avanzar un pedido en estado '{pedido.get_estado_display()}'."
        )
    anterior = pedido.estado
    pedido.estado = siguiente
    pedido.save(update_fields=["estado"])
    _registrar(pedido, anterior, repartidor, nota)
    if siguiente == E.EN_RECOLECCION:
        mensaje = f"{repartidor.nombre_completo} va por tu paquete ({pedido.folio})."
        tipo = T.RECOLECCION
    else:
        mensaje = f"Tu paquete ya va en camino a la entrega ({pedido.folio})."
        tipo = T.EN_CAMINO
    notificar(pedido.cliente, mensaje, pedido, tipo)
    return pedido


@transaction.atomic
def entregar_pedido(pedido_id, repartidor, pago_recibido):
    """Regla 6: el repartidor marca entregado y confirma si recibió el efectivo."""
    pedido = _bloquear(pedido_id)
    _exigir_asignado(pedido, repartidor)
    if pedido.estado != E.EN_CAMINO:
        raise ReglaNegocioError("Solo se puede entregar un pedido que va en camino.")
    anterior = pedido.estado
    pedido.estado = E.ENTREGADO
    pedido.entregado_en = timezone.now()
    pedido.save(update_fields=["estado", "entregado_en"])
    _registrar(pedido, anterior, repartidor, "Entregado")
    _apagar_seguimiento(pedido)
    if pago_recibido:
        _marcar_pagado(pedido, repartidor)
    notificar(pedido.cliente, f"Tu pedido {pedido.folio} fue entregado.", pedido, T.ENTREGADO)
    return pedido


def _marcar_pagado(pedido, usuario):
    pago = Pago.objects.select_for_update().get(pedido=pedido)
    if pago.estado == Pago.Estado.REALIZADO:
        raise ReglaNegocioError("El pago de este pedido ya estaba confirmado.")
    pago.estado = Pago.Estado.REALIZADO
    pago.confirmado_por = usuario
    pago.confirmado_en = timezone.now()
    pago.save(update_fields=["estado", "confirmado_por", "confirmado_en"])
    return pago


@transaction.atomic
def confirmar_pago(pedido_id, repartidor):
    """RF-07: el repartidor confirma la recepción del pago en efectivo."""
    pedido = _bloquear(pedido_id)
    _exigir_asignado(pedido, repartidor)
    if pedido.estado == E.CANCELADO:
        raise ReglaNegocioError("El pedido está cancelado.")
    return _marcar_pagado(pedido, repartidor)


@transaction.atomic
def soltar_pedido(pedido_id, repartidor, motivo):
    """Regla 4: el repartidor puede soltar un pedido aceptado, indicando el motivo.

    El pedido vuelve a la bolsa de disponibles y deja de mostrarse a ese repartidor.
    """
    if not motivo.strip():
        raise ReglaNegocioError("Indica el motivo por el que sueltas el pedido.")
    pedido = _bloquear(pedido_id)
    _exigir_asignado(pedido, repartidor)
    if pedido.estado != E.ACEPTADO:
        raise ReglaNegocioError("Solo puedes soltar un pedido antes de ir a recolectarlo.")
    anterior = pedido.estado
    pedido.estado = E.PENDIENTE
    pedido.repartidor = None
    pedido.aceptado_en = None
    pedido.save(update_fields=["estado", "repartidor", "aceptado_en"])
    _registrar(pedido, anterior, repartidor, f"Soltado por el repartidor: {motivo}")
    _apagar_seguimiento(pedido)
    PedidoOculto.objects.get_or_create(repartidor=repartidor, pedido=pedido)
    notificar(
        pedido.cliente,
        f"El repartidor soltó tu pedido {pedido.folio}; ya lo puede tomar otro repartidor.",
        pedido,
        T.SOLTADO,
    )
    notificar_varios(
        _repartidores_activos().exclude(pk=repartidor.pk),
        f"Solicitud disponible de nuevo: {_ruta(pedido)}.",
        pedido,
        T.NUEVA_SOLICITUD,
    )
    return pedido


@transaction.atomic
def cancelar_pedido(pedido_id, usuario, motivo):
    """RF-08 / regla 4: cliente antes de la recolección; administrador en cualquier momento."""
    if not motivo.strip():
        raise ReglaNegocioError("Indica el motivo de la cancelación.")
    pedido = _bloquear(pedido_id)
    if pedido.estado in ESTADOS_FINALES:
        raise ReglaNegocioError("El pedido ya está finalizado.")

    if usuario.es_administrador:
        pass
    elif usuario.es_cliente and pedido.cliente_id == usuario.pk:
        if pedido.estado not in ESTADOS_CANCELABLES_CLIENTE:
            raise ReglaNegocioError(
                "Ya no puedes cancelar: el repartidor ya fue a recolectar el paquete."
            )
    else:
        raise ReglaNegocioError("No tienes permiso para cancelar este pedido.")

    anterior = pedido.estado
    pedido.estado = E.CANCELADO
    pedido.cancelado_en = timezone.now()
    pedido.cancelado_por = usuario
    pedido.motivo_cancelacion = motivo
    pedido.save(
        update_fields=["estado", "cancelado_en", "cancelado_por", "motivo_cancelacion"]
    )
    _registrar(pedido, anterior, usuario, f"Cancelado: {motivo}")
    _apagar_seguimiento(pedido)
    retirar_solicitud(pedido)
    if usuario.es_administrador:
        Bitacora.objects.create(
            usuario=usuario,
            accion="cancelar_pedido",
            descripcion=f"{pedido.folio} cancelado en estado '{anterior}'. Motivo: {motivo}",
        )

    aviso = f"El pedido {pedido.folio} fue cancelado. Motivo: {motivo}"
    if pedido.repartidor_id and pedido.repartidor_id != usuario.pk:
        notificar(pedido.repartidor, aviso, pedido, T.CANCELADO)
    if pedido.cliente_id != usuario.pk:
        notificar(pedido.cliente, aviso, pedido, T.CANCELADO)
    return pedido


def registrar_posicion(pedido_id, repartidor, lat, lng, precision_m=None):
    """El repartidor asignado comparte su ubicación mientras el pedido está en curso.

    Sin bloqueo de fila: es una escritura frecuente y solo la hace el repartidor asignado.
    """
    try:
        pedido = Pedido.objects.get(pk=pedido_id)
    except Pedido.DoesNotExist as exc:
        raise ReglaNegocioError("El pedido no existe.") from exc
    _exigir_asignado(pedido, repartidor)
    if pedido.estado not in ESTADOS_CON_SEGUIMIENTO:
        raise ReglaNegocioError(
            "La ubicación se comparte solo mientras vas por el paquete o lo llevas."
        )
    posicion, _ = PosicionRepartidor.objects.update_or_create(
        pedido=pedido,
        defaults={"lat": lat, "lng": lng, "precision_m": precision_m},
    )
    _agregar_al_recorrido(pedido, lat, lng, precision_m)
    return posicion


def distancia_m(lat1, lng1, lat2, lng2):
    """Distancia en metros entre dos coordenadas (fórmula del haversine)."""
    radio_tierra = 6_371_000
    f1, f2 = math.radians(float(lat1)), math.radians(float(lat2))
    df = f2 - f1
    dl = math.radians(float(lng2) - float(lng1))
    a = math.sin(df / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(dl / 2) ** 2
    return 2 * radio_tierra * math.asin(math.sqrt(a))


def _agregar_al_recorrido(pedido, lat, lng, precision_m):
    if precision_m is not None and precision_m > RECORRIDO_PRECISION_MAX_M:
        return
    ultimo = PuntoRecorrido.objects.filter(pedido=pedido).order_by("-registrado_en", "-id").first()
    if ultimo and ultimo.estado == pedido.estado and (
        distancia_m(ultimo.lat, ultimo.lng, lat, lng) < RECORRIDO_MOVIMIENTO_MIN_M
    ):
        return
    PuntoRecorrido.objects.create(
        pedido=pedido, estado=pedido.estado, lat=lat, lng=lng, precision_m=precision_m
    )


def resumen_recorrido(pedido):
    """Puntos del camino real, distancia total y tiempo entre el primer y el último punto."""
    puntos = list(PuntoRecorrido.objects.filter(pedido=pedido).order_by("registrado_en", "id"))
    total = sum(
        distancia_m(a.lat, a.lng, b.lat, b.lng) for a, b in zip(puntos, puntos[1:])
    )
    return {
        "puntos": puntos,
        "distancia_m": round(total),
        "inicio": puntos[0].registrado_en if puntos else None,
        "fin": puntos[-1].registrado_en if puntos else None,
    }
