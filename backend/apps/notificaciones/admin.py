from django.contrib import admin

from .models import Notificacion


@admin.register(Notificacion)
class NotificacionAdmin(admin.ModelAdmin):
    list_display = ["creada_en", "usuario", "mensaje", "leida"]
    list_filter = ["leida"]
