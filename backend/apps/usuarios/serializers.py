from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.notificaciones.models import avisar_repartidor_nuevo

from .models import Bitacora, Usuario


class UsuarioSerializer(serializers.ModelSerializer):
    """Datos del propio usuario (consulta y actualización de perfil)."""

    class Meta:
        model = Usuario
        fields = [
            "id",
            "email",
            "nombre_completo",
            "telefono",
            "rol",
            "estado_cuenta",
            "date_joined",
            "foto_url",
            "foto_propia",
            "en_linea",
        ]
        read_only_fields = ["id", "email", "rol", "estado_cuenta", "date_joined"]

    foto_url = serializers.CharField(read_only=True)
    foto_propia = serializers.SerializerMethodField(help_text="Si la foto la subió el usuario (se puede quitar).")

    def get_foto_propia(self, obj) -> bool:
        return bool(obj.foto_clave)

    def validate_en_linea(self, value):
        if self.instance is not None and not self.instance.es_repartidor:
            raise serializers.ValidationError("Solo los repartidores se conectan para recibir solicitudes.")
        return value


class UsuarioPublicoSerializer(serializers.ModelSerializer):
    """Lo que otro participante del pedido puede ver (RNF-02: datos mínimos)."""

    class Meta:
        model = Usuario
        fields = ["id", "nombre_completo", "telefono", "foto_url"]

    foto_url = serializers.CharField(read_only=True)


class FotoSerializer(serializers.Serializer):
    foto = serializers.FileField()


ROLES_REGISTRO = [
    (Usuario.Rol.CLIENTE.value, Usuario.Rol.CLIENTE.label),
    (Usuario.Rol.REPARTIDOR.value, Usuario.Rol.REPARTIDOR.label),
]


class RegistroSerializer(serializers.ModelSerializer):
    """Registro público. Solo se puede elegir cliente o repartidor."""

    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    rol = serializers.ChoiceField(choices=ROLES_REGISTRO, default=Usuario.Rol.CLIENTE)

    class Meta:
        model = Usuario
        fields = ["id", "email", "nombre_completo", "telefono", "password", "rol", "estado_cuenta"]
        read_only_fields = ["id", "estado_cuenta"]

    def validate_email(self, value):
        value = value.lower()
        if Usuario.objects.filter(email=value).exists():
            raise serializers.ValidationError("Ya existe una cuenta con este correo.")
        return value

    def validate(self, attrs):
        candidato = Usuario(
            email=attrs["email"],
            nombre_completo=attrs["nombre_completo"],
            telefono=attrs["telefono"],
        )
        validate_password(attrs["password"], user=candidato)
        return attrs

    def create(self, validated_data):
        rol = validated_data["rol"]
        # Regla 5: el repartidor espera la aprobación del administrador.
        validated_data["estado_cuenta"] = (
            Usuario.EstadoCuenta.PENDIENTE
            if rol == Usuario.Rol.REPARTIDOR
            else Usuario.EstadoCuenta.ACTIVA
        )
        password = validated_data.pop("password")
        usuario = Usuario.objects.create_user(password=password, **validated_data)
        if usuario.es_repartidor:
            avisar_repartidor_nuevo(usuario)
        return usuario


class TokenConRolSerializer(TokenObtainPairSerializer):
    """El inicio de sesión devuelve también el usuario para que el frontend sepa su rol."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["rol"] = user.rol
        token["nombre"] = user.nombre_completo
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        if self.user.estado_cuenta == Usuario.EstadoCuenta.DESACTIVADA:
            raise serializers.ValidationError(
                {"detail": "Tu cuenta fue desactivada. Comunícate con el administrador."}
            )
        data["usuario"] = UsuarioSerializer(self.user).data
        return data


class GoogleSerializer(serializers.Serializer):
    """Entrar con Google. La primera vez se completan teléfono y rol (Google no da el teléfono)."""

    credencial = serializers.CharField()
    nombre_completo = serializers.CharField(max_length=150, required=False, allow_blank=True)
    telefono = serializers.CharField(max_length=20, required=False, allow_blank=True)
    rol = serializers.ChoiceField(choices=ROLES_REGISTRO, required=False)


class RecuperarPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class RestablecerPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True)


class CambiarPasswordSerializer(serializers.Serializer):
    password_actual = serializers.CharField(write_only=True)
    password_nueva = serializers.CharField(write_only=True)


class UsuarioAdminSerializer(serializers.ModelSerializer):
    """Vista del administrador sobre las cuentas (RF-11)."""

    class Meta:
        model = Usuario
        fields = [
            "id",
            "email",
            "nombre_completo",
            "telefono",
            "rol",
            "estado_cuenta",
            "is_active",
            "date_joined",
            "last_login",
            "foto_url",
        ]
        read_only_fields = fields

    foto_url = serializers.CharField(read_only=True)


class MotivoSerializer(serializers.Serializer):
    motivo = serializers.CharField(max_length=500)


class BitacoraSerializer(serializers.ModelSerializer):
    usuario = serializers.StringRelatedField()

    class Meta:
        model = Bitacora
        fields = ["id", "usuario", "accion", "descripcion", "creado_en"]
