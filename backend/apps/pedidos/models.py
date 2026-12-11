from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


def _lat(nombre):
    return models.DecimalField(
        nombre, max_digits=9, decimal_places=6,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )


def _lng(nombre):
    return models.DecimalField(
        nombre, max_digits=9, decimal_places=6,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )


class EstadoPedido(models.TextChoices):
    """Estados de un pedido (RF-06)."""

    PENDIENTE = "pendiente", "Pendiente"
    ACEPTADO = "aceptado", "Aceptado"
    EN_RECOLECCION = "en_recoleccion", "En proceso de recolección"
    EN_CAMINO = "en_camino", "En camino"
    ENTREGADO = "entregado", "Entregado"
    CANCELADO = "cancelado", "Cancelado"


ESTADOS_FINALES = {EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO}


class Pedido(models.Model):
    """Solicitud de envío o recolección de un paquete (RF-04, RF-05)."""

    class Tipo(models.TextChoices):
        ENVIO = "envio", "Envío"
        RECOLECCION = "recoleccion", "Recolección"

    cliente = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="pedidos_solicitados"
    )
    repartidor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="pedidos_asignados",
    )
    tipo = models.CharField(max_length=20, choices=Tipo.choices, default=Tipo.ENVIO)

    # Punto marcado en el mapa + datos para encontrarlo (RF-04).
    origen_lat = _lat("latitud de recolección")
    origen_lng = _lng("longitud de recolección")
    direccion_origen = models.CharField("dirección de recolección", max_length=255)
    zona_origen = models.CharField("colonia o barrio de recolección", max_length=120, blank=True)
    referencias_origen = models.CharField(max_length=255, blank=True)

    destino_lat = _lat("latitud de entrega")
    destino_lng = _lng("longitud de entrega")
    direccion_destino = models.CharField("dirección de destino", max_length=255)
    zona_destino = models.CharField("colonia o barrio de destino", max_length=120, blank=True)
    referencias_destino = models.CharField(max_length=255, blank=True)

    descripcion_paquete = models.TextField("descripción del paquete")

    estado = models.CharField(
        max_length=20, choices=EstadoPedido.choices, default=EstadoPedido.PENDIENTE, db_index=True
    )
    costo = models.DecimalField("costo del servicio (MXN)", max_digits=8, decimal_places=2)

    creado_en = models.DateTimeField(auto_now_add=True)
    aceptado_en = models.DateTimeField(null=True, blank=True)
    entregado_en = models.DateTimeField(null=True, blank=True)

    cancelado_en = models.DateTimeField(null=True, blank=True)
    cancelado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    motivo_cancelacion = models.TextField(blank=True)

    class Meta:
        verbose_name = "pedido"
        verbose_name_plural = "pedidos"
        ordering = ["-creado_en"]

    def __str__(self):
        return f"{self.folio} · {self.get_estado_display()}"

    @property
    def folio(self):
        """Identificador único legible del pedido (RF-04)."""
        if not self.pk:
            return "ZON-NUEVO"
        return f"ZON-{self.creado_en:%y}{self.pk:05d}"


class HistorialEstado(models.Model):
    """Registro de cada cambio de estado con fecha y hora (RF-06)."""

    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="historial")
    estado_anterior = models.CharField(max_length=20, choices=EstadoPedido.choices, blank=True)
    estado_nuevo = models.CharField(max_length=20, choices=EstadoPedido.choices)
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    nota = models.CharField(max_length=255, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "cambio de estado"
        verbose_name_plural = "historial de estados"
        ordering = ["creado_en", "id"]

    def __str__(self):
        return f"{self.pedido.folio}: {self.estado_anterior or '—'} → {self.estado_nuevo}"


class Pago(models.Model):
    """Pago en efectivo al repartidor (RF-07). No se procesan pagos electrónicos."""

    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        REALIZADO = "realizado", "Realizado"

    pedido = models.OneToOneField(Pedido, on_delete=models.CASCADE, related_name="pago")
    monto = models.DecimalField(max_digits=8, decimal_places=2)
    metodo = models.CharField(max_length=20, default="efectivo", editable=False)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.PENDIENTE)
    confirmado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    confirmado_en = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "pago"
        verbose_name_plural = "pagos"

    def __str__(self):
        return f"{self.pedido.folio} · ${self.monto} · {self.get_estado_display()}"


class PedidoOculto(models.Model):
    """Regla 3: 'rechazar' una solicitud = ocultarla de la lista de ese repartidor."""

    repartidor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="pedidos_ocultos"
    )
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="ocultado_por")
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["repartidor", "pedido"], name="oculto_unico")
        ]


class PosicionRepartidor(models.Model):
    """Última ubicación que compartió el repartidor de un pedido en curso.

    Se sobrescribe en cada envío y se borra cuando el pedido se entrega, se cancela
    o el repartidor lo suelta. El camino completo queda en PuntoRecorrido.
    """

    pedido = models.OneToOneField(Pedido, on_delete=models.CASCADE, related_name="posicion")
    lat = _lat("latitud")
    lng = _lng("longitud")
    precision_m = models.FloatField("precisión (metros)", null=True, blank=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "posición del repartidor"
        verbose_name_plural = "posiciones de repartidores"

    def __str__(self):
        return f"{self.pedido.folio} · {self.lat}, {self.lng}"


class PuntoRecorrido(models.Model):
    """Un punto del camino real del repartidor mientras va por el paquete o lo lleva.

    Se conserva después de la entrega como respaldo del servicio: muestra por dónde
    pasó el paquete. Solo lo ven el cliente del pedido, su repartidor y el administrador.
    """

    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="recorrido")
    estado = models.CharField(max_length=20, choices=EstadoPedido.choices)
    lat = _lat("latitud")
    lng = _lng("longitud")
    precision_m = models.FloatField("precisión (metros)", null=True, blank=True)
    registrado_en = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = "punto del recorrido"
        verbose_name_plural = "puntos del recorrido"
        ordering = ["registrado_en", "id"]
        indexes = [models.Index(fields=["pedido", "registrado_en"])]

    def __str__(self):
        return f"{self.pedido.folio} · {self.registrado_en:%H:%M:%S} · {self.lat}, {self.lng}"


class LugarGuardado(models.Model):
    """Lugar frecuente del cliente (casa, trabajo…) para no marcarlo en el mapa cada vez."""

    MAXIMO_POR_CLIENTE = 10

    cliente = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="lugares")
    nombre = models.CharField(max_length=40)
    lat = _lat("latitud")
    lng = _lng("longitud")
    direccion = models.CharField("calle y número", max_length=255)
    zona = models.CharField("colonia o barrio", max_length=120, blank=True)
    referencias = models.CharField(max_length=255, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "lugar guardado"
        verbose_name_plural = "lugares guardados"
        ordering = ["creado_en", "id"]

    def __str__(self):
        return f"{self.nombre} · {self.direccion}"
