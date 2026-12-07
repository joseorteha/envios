from drf_spectacular.utils import extend_schema
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Notificacion


class NotificacionSerializer(serializers.ModelSerializer):
    pedido_id = serializers.IntegerField(source="pedido.id", default=None, read_only=True)

    class Meta:
        model = Notificacion
        fields = ["id", "mensaje", "pedido_id", "leida", "creada_en"]


class NotificacionViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """RF-10: notificaciones del usuario (campana). `?leida=false` para las no leídas."""

    serializer_class = NotificacionSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["leida"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Notificacion.objects.none()
        return Notificacion.objects.filter(usuario=self.request.user)

    @action(detail=False, methods=["get"], url_path="sin-leer")
    def sin_leer(self, request):
        return Response({"total": self.get_queryset().filter(leida=False).count()})

    @extend_schema(request=None, responses={204: None})
    @action(detail=True, methods=["post"])
    def leer(self, request, pk=None):
        actualizadas = self.get_queryset().filter(pk=pk).update(leida=True)
        if not actualizadas:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(request=None, responses={204: None})
    @action(detail=False, methods=["post"], url_path="leer-todas")
    def leer_todas(self, request):
        self.get_queryset().filter(leida=False).update(leida=True)
        return Response(status=status.HTTP_204_NO_CONTENT)
