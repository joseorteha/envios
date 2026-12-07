from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Bitacora, Usuario


@admin.register(Usuario)
class UsuarioAdmin(UserAdmin):
    ordering = ["-date_joined"]
    list_display = ["email", "nombre_completo", "telefono", "rol", "estado_cuenta", "date_joined"]
    list_filter = ["rol", "estado_cuenta", "is_staff"]
    search_fields = ["email", "nombre_completo", "telefono"]
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Datos personales", {"fields": ("nombre_completo", "telefono")}),
        ("Rol y estado", {"fields": ("rol", "estado_cuenta", "is_active", "is_staff", "is_superuser")}),
        ("Fechas", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("email", "nombre_completo", "telefono", "rol", "password1", "password2")}),
    )


@admin.register(Bitacora)
class BitacoraAdmin(admin.ModelAdmin):
    list_display = ["creado_en", "usuario", "accion", "descripcion"]
    list_filter = ["accion"]
