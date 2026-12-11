from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.catalogos import geo
from apps.catalogos.models import ConfiguracionServicio
from apps.usuarios.serializers import UsuarioPublicoSerializer

from .models import HistorialEstado, LugarGuardado, Pago, Pedido, PosicionRepartidor, PuntoRecorrido


class PagoSerializer(serializers.ModelSerializer):
    folio = serializers.CharField(source="pedido.folio", read_only=True)
    repartidor = serializers.CharField(source="pedido.repartidor.nombre_completo", default=None)

    class Meta:
        model = Pago
        fields = ["id", "folio", "monto", "metodo", "estado", "confirmado_en", "repartidor"]


class PagoResumenSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pago
        fields = ["monto", "estado", "confirmado_en"]


class HistorialEstadoSerializer(serializers.ModelSerializer):
    usuario = serializers.CharField(source="usuario.nombre_completo", default=None)

    class Meta:
        model = HistorialEstado
        fields = ["estado_anterior", "estado_nuevo", "usuario", "nota", "creado_en"]


class PuntoSerializer(serializers.Serializer):
    lat = serializers.FloatField()
    lng = serializers.FloatField()


class PuntoAproximadoSerializer(PuntoSerializer):
    radio_m = serializers.IntegerField()


class PedidoSerializer(serializers.ModelSerializer):
    """Detalle completo para el cliente dueño, el repartidor asignado o el administrador."""

    folio = serializers.CharField(read_only=True)
    estado_display = serializers.CharField(source="get_estado_display", read_only=True)
    origen = serializers.SerializerMethodField()
    destino = serializers.SerializerMethodField()
    cliente = UsuarioPublicoSerializer(read_only=True)
    repartidor = UsuarioPublicoSerializer(read_only=True)
    pago = serializers.SerializerMethodField()

    class Meta:
        model = Pedido
        fields = [
            "id",
            "folio",
            "tipo",
            "estado",
            "estado_display",
            "origen",
            "direccion_origen",
            "zona_origen",
            "referencias_origen",
            "destino",
            "direccion_destino",
            "zona_destino",
            "referencias_destino",
            "descripcion_paquete",
            "costo",
            "cliente",
            "repartidor",
            "pago",
            "creado_en",
            "aceptado_en",
            "entregado_en",
            "cancelado_en",
            "motivo_cancelacion",
        ]

    @extend_schema_field(PuntoSerializer)
    def get_origen(self, obj):
        return {"lat": float(obj.origen_lat), "lng": float(obj.origen_lng)}

    @extend_schema_field(PuntoSerializer)
    def get_destino(self, obj):
        return {"lat": float(obj.destino_lat), "lng": float(obj.destino_lng)}

    @extend_schema_field(PagoResumenSerializer(allow_null=True))
    def get_pago(self, obj):
        pago = getattr(obj, "pago", None)
        return PagoResumenSerializer(pago).data if pago else None


class PedidoDisponibleSerializer(serializers.ModelSerializer):
    """Lo que ve un repartidor antes de aceptar (RF-05).

    Sin datos del cliente ni dirección exacta (RNF-02): solo la zona aproximada.
    """

    folio = serializers.CharField(read_only=True)
    origen = serializers.SerializerMethodField()
    destino = serializers.SerializerMethodField()

    class Meta:
        model = Pedido
        fields = [
            "id",
            "folio",
            "tipo",
            "origen",
            "zona_origen",
            "destino",
            "zona_destino",
            "descripcion_paquete",
            "costo",
            "creado_en",
        ]

    @extend_schema_field(PuntoAproximadoSerializer)
    def get_origen(self, obj):
        return geo.aproximar(obj.origen_lat, obj.origen_lng)

    @extend_schema_field(PuntoAproximadoSerializer)
    def get_destino(self, obj):
        return geo.aproximar(obj.destino_lat, obj.destino_lng)


class PedidoCrearSerializer(serializers.ModelSerializer):
    """RF-04: datos que captura el cliente. Los dos puntos deben quedar dentro de la zona."""

    origen_lat = serializers.FloatField(min_value=-90, max_value=90)
    origen_lng = serializers.FloatField(min_value=-180, max_value=180)
    destino_lat = serializers.FloatField(min_value=-90, max_value=90)
    destino_lng = serializers.FloatField(min_value=-180, max_value=180)

    class Meta:
        model = Pedido
        fields = [
            "tipo",
            "origen_lat",
            "origen_lng",
            "direccion_origen",
            "zona_origen",
            "referencias_origen",
            "destino_lat",
            "destino_lng",
            "direccion_destino",
            "zona_destino",
            "referencias_destino",
            "descripcion_paquete",
        ]
        extra_kwargs = {
            "direccion_origen": {"allow_blank": False},
            "direccion_destino": {"allow_blank": False},
            "descripcion_paquete": {"allow_blank": False},
        }

    def validate(self, datos):
        config = ConfiguracionServicio.obtener()
        errores = {}
        for punto, texto in (("origen", "recolección"), ("destino", "entrega")):
            if not geo.dentro_de_zona(config, datos[f"{punto}_lat"], datos[f"{punto}_lng"]):
                errores[punto] = [f"El punto de {texto} está fuera de la zona de servicio."]
        if errores:
            raise serializers.ValidationError(errores)
        for campo in ("origen_lat", "origen_lng", "destino_lat", "destino_lng"):
            datos[campo] = geo.coordenada(datos[campo])
        return datos


class PosicionSerializer(serializers.ModelSerializer):
    lat = serializers.FloatField(min_value=-90, max_value=90)
    lng = serializers.FloatField(min_value=-180, max_value=180)
    precision_m = serializers.FloatField(min_value=0, required=False, allow_null=True)

    class Meta:
        model = PosicionRepartidor
        fields = ["lat", "lng", "precision_m", "actualizado_en"]
        read_only_fields = ["actualizado_en"]


class PuntoRecorridoSerializer(serializers.ModelSerializer):
    lat = serializers.FloatField()
    lng = serializers.FloatField()

    class Meta:
        model = PuntoRecorrido
        fields = ["lat", "lng", "estado", "registrado_en"]


class RecorridoSerializer(serializers.Serializer):
    puntos = PuntoRecorridoSerializer(many=True)
    distancia_m = serializers.IntegerField(help_text="Distancia recorrida en metros.")
    inicio = serializers.DateTimeField(allow_null=True)
    fin = serializers.DateTimeField(allow_null=True)


class NotaSerializer(serializers.Serializer):
    nota = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class EntregaSerializer(serializers.Serializer):
    pago_recibido = serializers.BooleanField(
        help_text="¿El repartidor recibió el pago en efectivo al entregar?"
    )


class LugarGuardadoSerializer(serializers.ModelSerializer):
    """Lugar frecuente del cliente. Debe quedar dentro de la zona de servicio."""

    lat = serializers.FloatField(min_value=-90, max_value=90)
    lng = serializers.FloatField(min_value=-180, max_value=180)

    class Meta:
        model = LugarGuardado
        fields = ["id", "nombre", "lat", "lng", "direccion", "zona", "referencias"]
        extra_kwargs = {"nombre": {"allow_blank": False}, "direccion": {"allow_blank": False}}

    def validate_nombre(self, value):
        value = value.strip()
        cliente = self.context["request"].user
        repetido = LugarGuardado.objects.filter(cliente=cliente, nombre__iexact=value)
        if self.instance is not None:
            repetido = repetido.exclude(pk=self.instance.pk)
        if repetido.exists():
            raise serializers.ValidationError("Ya tienes un lugar con ese nombre.")
        return value

    def validate(self, datos):
        if "lat" in datos or "lng" in datos:
            lat = datos.get("lat", self.instance.lat if self.instance else None)
            lng = datos.get("lng", self.instance.lng if self.instance else None)
            if lat is None or lng is None:
                raise serializers.ValidationError({"punto": ["Marca el punto en el mapa."]})
            if not geo.dentro_de_zona(ConfiguracionServicio.obtener(), lat, lng):
                raise serializers.ValidationError({"punto": ["Ese punto está fuera de la zona de servicio."]})
            for campo in ("lat", "lng"):
                if campo in datos:
                    datos[campo] = geo.coordenada(datos[campo])
        return datos
