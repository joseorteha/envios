from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class ConfiguracionServicio(models.Model):
    """Configuración única de la plataforma.

    Regla 1: tarifa fija por servicio.
    Zona de servicio: un círculo (centro y radio) dentro del cual deben quedar los
    puntos de recolección y de entrega. Sustituye a la lista de colonias.
    """

    tarifa_servicio = models.DecimalField(
        "tarifa por servicio (MXN)",
        max_digits=8,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    zona_centro_lat = models.DecimalField(
        "latitud del centro de la zona",
        max_digits=9,
        decimal_places=6,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )
    zona_centro_lng = models.DecimalField(
        "longitud del centro de la zona",
        max_digits=9,
        decimal_places=6,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )
    zona_radio_m = models.PositiveIntegerField(
        "radio de la zona (metros)",
        validators=[MinValueValidator(200), MaxValueValidator(30000)],
    )
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "configuración del servicio"
        verbose_name_plural = "configuración del servicio"

    def __str__(self):
        return f"Tarifa ${self.tarifa_servicio} · zona de {self.zona_radio_m} m"

    def save(self, *args, **kwargs):
        self.pk = 1  # solo existe un registro
        super().save(*args, **kwargs)

    @classmethod
    def obtener(cls):
        """La configuración se crea sola con los valores iniciales de settings (.env)."""
        config, _ = cls.objects.get_or_create(
            pk=1,
            defaults={
                "tarifa_servicio": settings.TARIFA_INICIAL,
                "zona_centro_lat": settings.ZONA_CENTRO_LAT,
                "zona_centro_lng": settings.ZONA_CENTRO_LNG,
                "zona_radio_m": settings.ZONA_RADIO_M,
            },
        )
        return config
