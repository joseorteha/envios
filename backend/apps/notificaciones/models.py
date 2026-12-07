from django.conf import settings
from django.db import models


class Notificacion(models.Model):
    """Notificación dentro de la plataforma (RF-10, regla 7: sin SMS ni WhatsApp)."""

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notificaciones"
    )
    pedido = models.ForeignKey(
        "pedidos.Pedido", on_delete=models.CASCADE, null=True, blank=True, related_name="+"
    )
    mensaje = models.CharField(max_length=255)
    leida = models.BooleanField(default=False)
    creada_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "notificación"
        verbose_name_plural = "notificaciones"
        ordering = ["-creada_en"]

    def __str__(self):
        return f"→ {self.usuario.email}: {self.mensaje}"


def notificar(usuario, mensaje, pedido=None):
    return Notificacion.objects.create(usuario=usuario, mensaje=mensaje, pedido=pedido)


def notificar_varios(usuarios, mensaje, pedido=None):
    Notificacion.objects.bulk_create(
        [Notificacion(usuario=u, mensaje=mensaje, pedido=pedido) for u in usuarios]
    )
