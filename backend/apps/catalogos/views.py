from rest_framework import generics, serializers
from rest_framework.permissions import SAFE_METHODS

from apps.usuarios.models import Bitacora
from apps.usuarios.permisos import EsAdministrador

from .models import ConfiguracionServicio


class ConfiguracionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConfiguracionServicio
        fields = ["tarifa_servicio", "zona_centro_lat", "zona_centro_lng", "zona_radio_m", "actualizado_en"]
        read_only_fields = ["actualizado_en"]


class LecturaPublicaEscrituraAdmin(EsAdministrador):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return super().has_permission(request, view)


class ConfiguracionView(generics.RetrieveUpdateAPIView):
    """Regla 1 y zona de servicio. Visible para todos; solo el administrador la cambia."""

    serializer_class = ConfiguracionSerializer
    permission_classes = [LecturaPublicaEscrituraAdmin]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return ConfiguracionServicio.obtener()

    def perform_update(self, serializer):
        antes = ConfiguracionSerializer(self.get_object()).data
        config = serializer.save()
        despues = ConfiguracionSerializer(config).data
        cambios = [
            f"{campo}: {antes[campo]} → {despues[campo]}"
            for campo in ConfiguracionSerializer.Meta.fields
            if campo != "actualizado_en" and antes[campo] != despues[campo]
        ]
        if cambios:
            Bitacora.objects.create(
                usuario=self.request.user,
                accion="cambiar_configuracion",
                descripcion="; ".join(cambios),
            )
