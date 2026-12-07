"""Permisos por rol, validados en el servidor (RF-01, RNF-01)."""

from rest_framework.permissions import BasePermission


class CuentaActiva(BasePermission):
    message = "Tu cuenta no está activa. Si eres repartidor, espera la aprobación del administrador."

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.cuenta_activa)


class EsCliente(CuentaActiva):
    message = "Esta acción es solo para clientes."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.es_cliente


class EsRepartidor(CuentaActiva):
    message = "Esta acción es solo para repartidores aprobados."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.es_repartidor


class EsAdministrador(CuentaActiva):
    message = "Esta acción es solo para el administrador."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.es_administrador
