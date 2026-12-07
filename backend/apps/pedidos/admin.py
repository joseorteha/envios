from django.contrib import admin

from .models import HistorialEstado, Pago, Pedido


class HistorialInline(admin.TabularInline):
    model = HistorialEstado
    extra = 0
    readonly_fields = ["estado_anterior", "estado_nuevo", "usuario", "nota", "creado_en"]
    can_delete = False


class PagoInline(admin.StackedInline):
    model = Pago
    extra = 0
    readonly_fields = ["monto", "metodo", "estado", "confirmado_por", "confirmado_en"]
    can_delete = False


@admin.register(Pedido)
class PedidoAdmin(admin.ModelAdmin):
    """Solo lectura: los cambios de estado se hacen por la API para que se apliquen las reglas."""

    list_display = ["folio", "estado", "cliente", "repartidor", "zona_origen", "zona_destino", "costo", "creado_en"]
    list_filter = ["estado", "tipo", "creado_en"]
    search_fields = ["cliente__email", "repartidor__email", "direccion_origen", "direccion_destino"]
    inlines = [PagoInline, HistorialInline]

    def has_change_permission(self, request, obj=None):
        return False

    def has_add_permission(self, request):
        return False


@admin.register(Pago)
class PagoAdmin(admin.ModelAdmin):
    list_display = ["pedido", "monto", "estado", "confirmado_en"]
    list_filter = ["estado"]

    def has_change_permission(self, request, obj=None):
        return False
