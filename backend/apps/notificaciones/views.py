from django.contrib.auth import get_user_model
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import push
from .models import Dispositivo, Notificacion, notificar_varios


class NotificacionSerializer(serializers.ModelSerializer):
    pedido_id = serializers.IntegerField(source="pedido.id", default=None, read_only=True)

    class Meta:
        model = Notificacion
        fields = ["id", "tipo", "mensaje", "pedido_id", "leida", "creada_en"]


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


class DispositivoSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=500)
    plataforma = serializers.ChoiceField(choices=["android", "ios"], default="android")


class DispositivoActivoSerializer(serializers.Serializer):
    activo = serializers.BooleanField(help_text="Si el servidor manda avisos push (hay credenciales de Firebase).")


class DispositivoView(APIView):
    """Registra (POST) o quita (DELETE) el teléfono que recibe los avisos push de esta cuenta.

    El mismo token pasa a la cuenta que lo registró al último (el teléfono cambió de sesión).
    La respuesta dice si el servidor manda push: si no, la app sigue con sus avisos de siempre.
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(request=DispositivoSerializer, responses=DispositivoActivoSerializer)
    def post(self, request):
        s = DispositivoSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        Dispositivo.objects.update_or_create(
            token=s.validated_data["token"],
            defaults={"usuario": request.user, "plataforma": s.validated_data["plataforma"]},
        )
        # Solo los teléfonos más recientes de la cuenta.
        viejos = Dispositivo.objects.filter(usuario=request.user).values_list("pk", flat=True)[
            Dispositivo.MAXIMO_POR_USUARIO :
        ]
        Dispositivo.objects.filter(pk__in=list(viejos)).delete()
        return Response({"activo": push.activo()})

    @extend_schema(request=DispositivoSerializer, responses={204: None})
    def delete(self, request):
        token = str(request.data.get("token", ""))
        Dispositivo.objects.filter(usuario=request.user, token=token).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ConsultaSerializer(serializers.Serializer):
    mensaje = serializers.CharField(max_length=160, trim_whitespace=True)


class AyudaView(APIView):
    """Un cliente o repartidor escribe al administrador desde la app (le llega a la campana)."""

    permission_classes = [IsAuthenticated]
    throttle_scope = "ayuda"

    @extend_schema(request=ConsultaSerializer, responses={204: None})
    def post(self, request):
        u = request.user
        if u.es_administrador:
            raise PermissionDenied("Las consultas son para que clientes y repartidores escriban al administrador.")
        s = ConsultaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        Usuario = get_user_model()
        administradores = Usuario.objects.filter(rol=Usuario.Rol.ADMINISTRADOR, is_active=True)
        quien = f"{u.nombre_completo} ({u.get_rol_display().lower()}, tel. {u.telefono})"
        notificar_varios(
            administradores,
            f"{quien}: {s.validated_data['mensaje']}"[:255],
            tipo=Notificacion.Tipo.CONSULTA,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
