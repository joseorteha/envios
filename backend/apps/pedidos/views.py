from django.db.models import Count, Q, Sum
from django.utils.dateparse import parse_date
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.usuarios.models import Usuario
from apps.usuarios.permisos import CuentaActiva, EsAdministrador, EsCliente, EsRepartidor
from apps.usuarios.serializers import MotivoSerializer

from . import servicios
from .models import ESTADOS_FINALES, EstadoPedido, Pago, Pedido, PosicionRepartidor
from .serializers import (
    EntregaSerializer,
    HistorialEstadoSerializer,
    NotaSerializer,
    PagoSerializer,
    PedidoCrearSerializer,
    PedidoDisponibleSerializer,
    PedidoSerializer,
    PosicionSerializer,
    RecorridoSerializer,
)


class SeguimientoSerializer(serializers.Serializer):
    seguimiento = serializers.BooleanField(help_text="¿El pedido está en recolección o en camino?")
    posicion = PosicionSerializer(allow_null=True)


def _conflicto(exc):
    return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)


class PedidoViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    """Pedidos según el rol:

    - cliente: sus propias solicitudes (RF-02),
    - repartidor: los pedidos que tiene asignados (RF-03),
    - administrador: todos (RF-11).

    Filtros: `?estado=`, `?activos=true`, `?finalizados=true` (historial, RF-09).
    """

    permission_classes = [CuentaActiva]
    filterset_fields = ["estado", "tipo"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Pedido.objects.none()
        u = self.request.user
        qs = Pedido.objects.select_related(
            "cliente", "repartidor", "pago"
        )
        if u.es_cliente:
            qs = qs.filter(cliente=u)
        elif u.es_repartidor:
            qs = qs.filter(repartidor=u)
        elif not u.es_administrador:
            return qs.none()

        p = self.request.query_params
        if p.get("activos") == "true":
            qs = qs.exclude(estado__in=ESTADOS_FINALES)
        if p.get("finalizados") == "true":
            qs = qs.filter(estado__in=ESTADOS_FINALES)
        return qs

    def get_serializer_class(self):
        if self.action == "create":
            return PedidoCrearSerializer
        if self.action == "disponibles":
            return PedidoDisponibleSerializer
        return PedidoSerializer

    def get_permissions(self):
        por_accion = {
            "create": [EsCliente],
            "disponibles": [EsRepartidor],
            "aceptar": [EsRepartidor],
            "ocultar": [EsRepartidor],
            "avanzar": [EsRepartidor],
            "entregar": [EsRepartidor],
            "confirmar_pago": [EsRepartidor],
            "soltar": [EsRepartidor],
        }
        if self.action == "ubicacion" and self.request.method == "POST":
            return [EsRepartidor()]
        return [p() for p in por_accion.get(self.action, self.permission_classes)]

    @extend_schema(request=PedidoCrearSerializer, responses={201: PedidoSerializer})
    def create(self, request, *args, **kwargs):
        s = PedidoCrearSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            pedido = servicios.crear_pedido(request.user, **s.validated_data)
        except servicios.ReglaNegocioError as e:
            return _conflicto(e)
        return Response(PedidoSerializer(pedido).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def disponibles(self, request):
        """RF-05: solicitudes pendientes, sin las que este repartidor ocultó o soltó."""
        qs = (
            Pedido.objects.filter(estado=EstadoPedido.PENDIENTE)
            .exclude(ocultado_por__repartidor=request.user)
            .order_by("creado_en")
        )
        page = self.paginate_queryset(qs)
        return self.get_paginated_response(PedidoDisponibleSerializer(page, many=True).data)

    def _ejecutar(self, funcion, *args, **kwargs):
        try:
            pedido = funcion(*args, **kwargs)
        except servicios.ReglaNegocioError as e:
            return _conflicto(e)
        if isinstance(pedido, Pago):
            pedido = pedido.pedido
        pedido = self.get_queryset().model.objects.select_related(
            "cliente", "repartidor", "pago"
        ).get(pk=pedido.pk)
        return Response(PedidoSerializer(pedido).data)

    @extend_schema(request=None, responses=PedidoSerializer)
    @action(detail=True, methods=["post"])
    def aceptar(self, request, pk=None):
        return self._ejecutar(servicios.aceptar_pedido, pk, request.user)

    @extend_schema(request=None, responses={204: None})
    @action(detail=True, methods=["post"])
    def ocultar(self, request, pk=None):
        try:
            servicios.ocultar_pedido(pk, request.user)
        except servicios.ReglaNegocioError as e:
            return _conflicto(e)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(request=NotaSerializer, responses=PedidoSerializer)
    @action(detail=True, methods=["post"])
    def avanzar(self, request, pk=None):
        s = NotaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._ejecutar(servicios.avanzar_estado, pk, request.user, s.validated_data["nota"])

    @extend_schema(request=EntregaSerializer, responses=PedidoSerializer)
    @action(detail=True, methods=["post"])
    def entregar(self, request, pk=None):
        s = EntregaSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._ejecutar(
            servicios.entregar_pedido, pk, request.user, s.validated_data["pago_recibido"]
        )

    @extend_schema(request=None, responses=PedidoSerializer)
    @action(detail=True, methods=["post"], url_path="confirmar-pago")
    def confirmar_pago(self, request, pk=None):
        return self._ejecutar(servicios.confirmar_pago, pk, request.user)

    @extend_schema(request=MotivoSerializer, responses=PedidoSerializer)
    @action(detail=True, methods=["post"])
    def soltar(self, request, pk=None):
        s = MotivoSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._ejecutar(servicios.soltar_pedido, pk, request.user, s.validated_data["motivo"])

    @extend_schema(request=MotivoSerializer, responses=PedidoSerializer)
    @action(detail=True, methods=["post"])
    def cancelar(self, request, pk=None):
        """RF-08: el cliente (antes de la recolección) o el administrador."""
        if not (request.user.es_cliente or request.user.es_administrador):
            raise PermissionDenied("Solo el cliente o el administrador pueden cancelar.")
        self.get_object()  # el cliente solo puede tocar sus pedidos
        s = MotivoSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._ejecutar(servicios.cancelar_pedido, pk, request.user, s.validated_data["motivo"])

    @extend_schema(responses=HistorialEstadoSerializer(many=True))
    @action(detail=True, methods=["get"])
    def historial(self, request, pk=None):
        """RF-06: todos los cambios de estado con fecha y hora."""
        pedido = self.get_object()
        return Response(HistorialEstadoSerializer(pedido.historial.select_related("usuario"), many=True).data)


    @extend_schema(
        methods=["GET"],
        responses=SeguimientoSerializer,
        description="Última ubicación del repartidor (cliente del pedido, repartidor asignado o administrador).",
    )
    @extend_schema(
        methods=["POST"],
        request=PosicionSerializer,
        responses=PosicionSerializer,
        description="El repartidor asignado comparte su ubicación mientras el pedido está en recolección o en camino.",
    )
    @action(detail=True, methods=["get", "post"])
    def ubicacion(self, request, pk=None):
        if request.method == "POST":
            s = PosicionSerializer(data=request.data)
            s.is_valid(raise_exception=True)
            try:
                posicion = servicios.registrar_posicion(pk, request.user, **s.validated_data)
            except servicios.ReglaNegocioError as e:
                return _conflicto(e)
            return Response(PosicionSerializer(posicion).data)

        pedido = self.get_object()
        activo = pedido.estado in servicios.ESTADOS_CON_SEGUIMIENTO
        posicion = PosicionRepartidor.objects.filter(pedido=pedido).first() if activo else None
        return Response(
            {
                "seguimiento": activo,
                "posicion": PosicionSerializer(posicion).data if posicion else None,
            }
        )

    @extend_schema(
        responses=RecorridoSerializer,
        description=(
            "Camino real que siguió el repartidor (cliente del pedido, repartidor asignado o "
            "administrador). Se conserva después de la entrega como respaldo."
        ),
    )
    @action(detail=True, methods=["get"])
    def recorrido(self, request, pk=None):
        pedido = self.get_object()
        return Response(RecorridoSerializer(servicios.resumen_recorrido(pedido)).data)


class PagoViewSet(viewsets.ReadOnlyModelViewSet):
    """RF-07/RF-12: el administrador consulta los registros de pagos en efectivo."""

    serializer_class = PagoSerializer
    permission_classes = [EsAdministrador]
    filterset_fields = ["estado"]
    queryset = Pago.objects.select_related("pedido", "pedido__repartidor").order_by("-pedido__creado_en")


class ResumenView(APIView):
    """RF-12: reportes y consultas administrativas, opcionalmente por periodo."""

    permission_classes = [EsAdministrador]

    @extend_schema(
        parameters=[
            OpenApiParameter("desde", str, description="Fecha inicial AAAA-MM-DD"),
            OpenApiParameter("hasta", str, description="Fecha final AAAA-MM-DD (incluida)"),
        ],
        responses={200: None},
    )
    def get(self, request):
        pedidos = Pedido.objects.all()
        desde = parse_date(request.query_params.get("desde", "") or "")
        hasta = parse_date(request.query_params.get("hasta", "") or "")
        if desde:
            pedidos = pedidos.filter(creado_en__date__gte=desde)
        if hasta:
            pedidos = pedidos.filter(creado_en__date__lte=hasta)

        por_estado = {e.value: 0 for e in EstadoPedido}
        for fila in pedidos.values("estado").annotate(total=Count("id")):
            por_estado[fila["estado"]] = fila["total"]

        por_repartidor = (
            pedidos.exclude(repartidor=None)
            .values("repartidor__id", "repartidor__nombre_completo")
            .annotate(
                asignados=Count("id"),
                entregados=Count("id", filter=Q(estado=EstadoPedido.ENTREGADO)),
            )
            .order_by("-entregados")
        )

        pagos = Pago.objects.filter(pedido__in=pedidos).exclude(pedido__estado=EstadoPedido.CANCELADO)
        realizados = pagos.filter(estado=Pago.Estado.REALIZADO)
        pendientes = pagos.filter(estado=Pago.Estado.PENDIENTE)

        return Response(
            {
                "periodo": {"desde": desde, "hasta": hasta},
                "total_solicitudes": pedidos.count(),
                "por_estado": por_estado,
                "pendientes_de_entrega": pedidos.exclude(estado__in=ESTADOS_FINALES).count(),
                "por_repartidor": [
                    {
                        "id": r["repartidor__id"],
                        "nombre": r["repartidor__nombre_completo"],
                        "asignados": r["asignados"],
                        "entregados": r["entregados"],
                    }
                    for r in por_repartidor
                ],
                "pagos": {
                    "realizados": realizados.count(),
                    "monto_realizado": realizados.aggregate(t=Sum("monto"))["t"] or 0,
                    "pendientes": pendientes.count(),
                    "monto_pendiente": pendientes.aggregate(t=Sum("monto"))["t"] or 0,
                },
                "usuarios": {
                    "clientes": Usuario.objects.filter(rol=Usuario.Rol.CLIENTE).count(),
                    "repartidores_activos": Usuario.objects.filter(
                        rol=Usuario.Rol.REPARTIDOR, estado_cuenta=Usuario.EstadoCuenta.ACTIVA
                    ).count(),
                    "repartidores_pendientes": Usuario.objects.filter(
                        rol=Usuario.Rol.REPARTIDOR, estado_cuenta=Usuario.EstadoCuenta.PENDIENTE
                    ).count(),
                },
            }
        )
