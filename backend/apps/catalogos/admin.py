from django.contrib import admin

from .models import ConfiguracionServicio


@admin.register(ConfiguracionServicio)
class ConfiguracionAdmin(admin.ModelAdmin):
    list_display = ["tarifa_servicio", "zona_radio_m", "actualizado_en"]
