from django.conf import settings
from django.db import models

from . import push


class Notificacion(models.Model):
    """Notificación dentro de la plataforma (RF-10, regla 7: sin SMS ni WhatsApp)."""

    class Tipo(models.TextChoices):
        # El tipo decide el ícono, el color y el título con que se muestra en la app.
        GENERAL = "general", "General"
        NUEVA_SOLICITUD = "nueva_solicitud", "Nueva solicitud"
        ACEPTADO = "aceptado", "Pedido aceptado"
        RECOLECCION = "recoleccion", "Va por tu paquete"
        EN_CAMINO = "en_camino", "En camino"
        ENTREGADO = "entregado", "Entregado"
        CANCELADO = "cancelado", "Cancelado"
        SOLTADO = "soltado", "Soltado por el repartidor"
        CUENTA = "cuenta", "Tu cuenta"
        NUEVO_REPARTIDOR = "nuevo_repartidor", "Repartidor por aprobar"
        CONSULTA = "consulta", "Consulta de un usuario"

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notificaciones"
    )
    pedido = models.ForeignKey(
        "pedidos.Pedido", on_delete=models.CASCADE, null=True, blank=True, related_name="+"
    )
    tipo = models.CharField(max_length=20, choices=Tipo.choices, default=Tipo.GENERAL)
    mensaje = models.CharField(max_length=255)
    leida = models.BooleanField(default=False)
    creada_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "notificación"
        verbose_name_plural = "notificaciones"
        ordering = ["-creada_en"]

    def __str__(self):
        return f"→ {self.usuario.email}: {self.mensaje}"


class Dispositivo(models.Model):
    """Teléfono con la app de Android que recibe avisos push (token de Firebase Cloud Messaging)."""

    MAXIMO_POR_USUARIO = 5

    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="dispositivos")
    token = models.CharField(max_length=500, unique=True)
    plataforma = models.CharField(max_length=10, default="android")
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "dispositivo"
        verbose_name_plural = "dispositivos"
        ordering = ["-actualizado_en"]

    def __str__(self):
        return f"{self.usuario.email} · {self.plataforma}"


def notificar(usuario, mensaje, pedido=None, tipo=Notificacion.Tipo.GENERAL):
    n = Notificacion.objects.create(usuario=usuario, mensaje=mensaje, pedido=pedido, tipo=tipo)
    push.avisar([usuario.pk], tipo, mensaje, pedido)
    return n


def notificar_varios(usuarios, mensaje, pedido=None, tipo=Notificacion.Tipo.GENERAL):
    usuarios = list(usuarios)
    Notificacion.objects.bulk_create(
        [Notificacion(usuario=u, mensaje=mensaje, pedido=pedido, tipo=tipo) for u in usuarios]
    )
    push.avisar([u.pk for u in usuarios], tipo, mensaje, pedido)


def retirar_solicitud(pedido):
    """La solicitud ya no está disponible (la tomaron o se canceló): se quitan sus avisos a los
    repartidores, para que nadie abra un pedido que ya no puede aceptar."""
    Notificacion.objects.filter(pedido=pedido, tipo=Notificacion.Tipo.NUEVA_SOLICITUD).delete()


def avisar_repartidor_nuevo(repartidor):
    """Regla 5: los administradores se enteran de que hay un repartidor esperando aprobación."""
    from django.contrib.auth import get_user_model

    Usuario = get_user_model()
    administradores = Usuario.objects.filter(rol=Usuario.Rol.ADMINISTRADOR, is_active=True)
    notificar_varios(
        administradores,
        f"{repartidor.nombre_completo} se registró como repartidor y espera tu aprobación.",
        tipo=Notificacion.Tipo.NUEVO_REPARTIDOR,
    )
