import uuid

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.http import Http404, HttpResponse
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.views.decorators.http import require_GET
from drf_spectacular.utils import extend_schema
from rest_framework import generics, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.notificaciones.models import Notificacion, avisar_repartidor_nuevo, notificar

from .google import CredencialInvalida, verificar_credencial_google
from .models import Bitacora, FotoPerfil, Usuario
from .permisos import EsAdministrador
from .serializers import (
    BitacoraSerializer,
    CambiarPasswordSerializer,
    FotoSerializer,
    GoogleSerializer,
    MotivoSerializer,
    RecuperarPasswordSerializer,
    RegistroSerializer,
    RestablecerPasswordSerializer,
    TokenConRolSerializer,
    UsuarioAdminSerializer,
    UsuarioSerializer,
)


class RegistroView(generics.CreateAPIView):
    """RF-01: registro de clientes y repartidores."""

    serializer_class = RegistroSerializer
    permission_classes = [AllowAny]
    throttle_scope = "acceso"
    authentication_classes = []


class IniciarSesionView(TokenObtainPairView):
    """RF-01: inicio de sesión con correo y contraseña; devuelve tokens JWT y el rol."""

    serializer_class = TokenConRolSerializer
    throttle_scope = "acceso"


def sesion_para(usuario):
    """Misma respuesta que el inicio de sesión con contraseña: tokens y datos del usuario."""
    refresh = TokenConRolSerializer.get_token(usuario)
    return {"access": str(refresh.access_token), "refresh": str(refresh), "usuario": UsuarioSerializer(usuario).data}


class GoogleView(APIView):
    """Entrar o registrarse con Google.

    GET devuelve el ID de cliente para dibujar el botón (vacío si no está configurado).
    POST recibe la credencial de Google:
      - si la cuenta existe, inicia sesión;
      - si no existe y faltan teléfono y rol, responde ``registro_requerido`` con el nombre y correo;
      - si no existe y vienen teléfono y rol, crea la cuenta (el repartidor queda pendiente).
    """

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "acceso"

    def get_throttles(self):
        # Consultar el ID de cliente no cuenta como intento de acceso.
        return [] if self.request.method == "GET" else super().get_throttles()

    @extend_schema(responses={200: None})
    def get(self, request):
        return Response(
            {
                "client_id": settings.GOOGLE_CLIENT_ID,
                "ios_client_id": settings.GOOGLE_IOS_CLIENT_ID,
                "android_listo": bool(settings.GOOGLE_ANDROID_CLIENT_ID),
            }
        )

    @extend_schema(request=GoogleSerializer, responses={200: None, 201: None})
    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {"detail": "Entrar con Google no está disponible."}, status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        s = GoogleSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            identidad = verificar_credencial_google(s.validated_data["credencial"])
        except CredencialInvalida:
            return Response(
                {"detail": "No se pudo verificar tu cuenta de Google. Intenta de nuevo."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        usuario = Usuario.objects.filter(email=identidad.email).first()
        if usuario:
            if not usuario.is_active or usuario.estado_cuenta == Usuario.EstadoCuenta.DESACTIVADA:
                return Response(
                    {"detail": "Tu cuenta fue desactivada. Comunícate con el administrador."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            # La foto de Google se actualiza en cada entrada (se usa si no subió una propia).
            if identidad.foto and usuario.foto_google != identidad.foto:
                usuario.foto_google = identidad.foto
                usuario.save(update_fields=["foto_google", "actualizado_en"])
            return Response(sesion_para(usuario))

        telefono = s.validated_data.get("telefono", "").strip()
        rol = s.validated_data.get("rol")
        if not telefono or not rol:
            return Response(
                {"registro_requerido": True, "email": identidad.email, "nombre_completo": identidad.nombre}
            )
        nombre = s.validated_data.get("nombre_completo", "").strip() or identidad.nombre or identidad.email
        usuario = Usuario.objects.create_user(
            email=identidad.email,
            password=None,  # Sin contraseña: entra con Google o la crea con "Olvidé mi contraseña".
            nombre_completo=nombre,
            telefono=telefono,
            rol=rol,
            foto_google=identidad.foto,
            # Regla 5: el repartidor espera la aprobación del administrador.
            estado_cuenta=Usuario.EstadoCuenta.PENDIENTE
            if rol == Usuario.Rol.REPARTIDOR
            else Usuario.EstadoCuenta.ACTIVA,
        )
        if usuario.es_repartidor:
            avisar_repartidor_nuevo(usuario)
        return Response(sesion_para(usuario), status=status.HTTP_201_CREATED)


class PerfilView(generics.RetrieveUpdateAPIView):
    """RF-01/02/03: consultar y actualizar los datos propios."""

    serializer_class = UsuarioSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch"]

    def get_object(self):
        return self.request.user


FOTO_MAX_BYTES = 2 * 1024 * 1024


def tipo_de_imagen(datos: bytes) -> str | None:
    """Tipo real del archivo según sus primeros bytes (no se confía en el nombre ni en el navegador)."""
    if datos.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if datos.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return "image/webp"
    return None


class FotoView(APIView):
    """Foto de perfil propia: POST la sube (campo ``foto``, JPG, PNG o WebP de hasta 2 MB), DELETE la quita."""

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    @extend_schema(request={"multipart/form-data": FotoSerializer}, responses={200: UsuarioSerializer})
    def post(self, request):
        s = FotoSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        archivo = s.validated_data["foto"]
        if archivo.size > FOTO_MAX_BYTES:
            return Response({"foto": ["La foto pesa más de 2 MB."]}, status=status.HTTP_400_BAD_REQUEST)
        datos = archivo.read()
        tipo = tipo_de_imagen(datos)
        if not tipo:
            return Response({"foto": ["Sube una foto en JPG, PNG o WebP."]}, status=status.HTTP_400_BAD_REQUEST)
        usuario = request.user
        clave = uuid.uuid4().hex
        with transaction.atomic():
            FotoPerfil.objects.update_or_create(usuario=usuario, defaults={"clave": clave, "tipo": tipo, "datos": datos})
            usuario.foto_clave = clave
            usuario.save(update_fields=["foto_clave", "actualizado_en"])
        return Response(UsuarioSerializer(usuario).data)

    @extend_schema(responses={200: UsuarioSerializer})
    def delete(self, request):
        usuario = request.user
        with transaction.atomic():
            FotoPerfil.objects.filter(usuario=usuario).delete()
            usuario.foto_clave = ""
            usuario.save(update_fields=["foto_clave", "actualizado_en"])
        return Response(UsuarioSerializer(usuario).data)


@require_GET
def foto_publica(request, clave):
    """Sirve una foto de perfil. La clave es aleatoria y solo la reciben usuarios con sesión
    (en sus datos o en los de su pedido), así una etiqueta <img> la puede pedir sin token."""
    foto = FotoPerfil.objects.filter(clave=clave).only("tipo", "datos").first()
    if foto is None:
        raise Http404
    respuesta = HttpResponse(bytes(foto.datos), content_type=foto.tipo)
    respuesta["Cache-Control"] = "public, max-age=31536000, immutable"
    respuesta["X-Content-Type-Options"] = "nosniff"
    respuesta["Content-Security-Policy"] = "default-src 'none'; sandbox"
    return respuesta


class CambiarPasswordView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=CambiarPasswordSerializer, responses={204: None})
    def post(self, request):
        s = CambiarPasswordSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(s.validated_data["password_actual"]):
            return Response(
                {"password_actual": ["La contraseña actual no es correcta."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            validate_password(s.validated_data["password_nueva"], user=user)
        except DjangoValidationError as e:
            return Response({"password_nueva": e.messages}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(s.validated_data["password_nueva"])
        user.save(update_fields=["password"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class RecuperarPasswordView(APIView):
    """RF-01 / regla 8: envía por correo un enlace para restablecer la contraseña.

    Siempre responde igual, exista o no la cuenta, para no revelar qué correos están registrados.
    """

    permission_classes = [AllowAny]
    throttle_scope = "acceso"
    authentication_classes = []

    @extend_schema(request=RecuperarPasswordSerializer, responses={200: None})
    def post(self, request):
        s = RecuperarPasswordSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = Usuario.objects.filter(email=s.validated_data["email"].lower(), is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            enlace = f"{settings.FRONTEND_URL}/restablecer?uid={uid}&token={token}"
            send_mail(
                "Restablece tu contraseña",
                f"Hola {user.nombre_completo}:\n\nPara crear una nueva contraseña entra a:\n{enlace}\n\n"
                "Si no lo solicitaste, ignora este mensaje.",
                None,
                [user.email],
            )
        return Response(
            {"detail": "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña."}
        )


class RestablecerPasswordView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(request=RestablecerPasswordSerializer, responses={204: None})
    def post(self, request):
        s = RestablecerPasswordSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            pk = force_str(urlsafe_base64_decode(s.validated_data["uid"]))
            user = Usuario.objects.get(pk=pk)
        except (ValueError, TypeError, OverflowError, Usuario.DoesNotExist):
            user = None
        if user is None or not default_token_generator.check_token(user, s.validated_data["token"]):
            return Response(
                {"detail": "El enlace no es válido o ya expiró."}, status=status.HTTP_400_BAD_REQUEST
            )
        try:
            validate_password(s.validated_data["password"], user=user)
        except DjangoValidationError as e:
            return Response({"password": e.messages}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(s.validated_data["password"])
        user.save(update_fields=["password"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class UsuarioAdminViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """RF-03/RF-11: el administrador consulta cuentas, aprueba repartidores y desactiva cuentas."""

    serializer_class = UsuarioAdminSerializer
    permission_classes = [EsAdministrador]
    queryset = Usuario.objects.all()
    filterset_fields = ["rol", "estado_cuenta"]

    def _cambiar_estado(self, request, nuevo, accion, motivo=""):
        usuario = self.get_object()
        if usuario.pk == request.user.pk:
            return Response(
                {"detail": "No puedes cambiar el estado de tu propia cuenta."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        usuario.estado_cuenta = nuevo
        usuario.save(update_fields=["estado_cuenta", "actualizado_en"])
        Bitacora.objects.create(
            usuario=request.user,
            accion=accion,
            descripcion=f"{usuario.email}: {accion}" + (f". Motivo: {motivo}" if motivo else ""),
        )
        avisos = {
            "aprobar_repartidor": "Tu cuenta de repartidor fue aprobada. Ya puedes aceptar solicitudes.",
            "desactivar_cuenta": f"Tu cuenta fue desactivada. Motivo: {motivo}",
            "reactivar_cuenta": "Tu cuenta fue reactivada.",
        }
        notificar(usuario, avisos[accion], tipo=Notificacion.Tipo.CUENTA)
        return Response(self.get_serializer(usuario).data)

    @extend_schema(request=None)
    @action(detail=True, methods=["post"])
    def aprobar(self, request, pk=None):
        usuario = self.get_object()
        if not usuario.es_repartidor or usuario.estado_cuenta != Usuario.EstadoCuenta.PENDIENTE:
            return Response(
                {"detail": "Solo se aprueban repartidores pendientes."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return self._cambiar_estado(request, Usuario.EstadoCuenta.ACTIVA, "aprobar_repartidor")

    @extend_schema(request=MotivoSerializer)
    @action(detail=True, methods=["post"])
    def desactivar(self, request, pk=None):
        s = MotivoSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._cambiar_estado(
            request, Usuario.EstadoCuenta.DESACTIVADA, "desactivar_cuenta", s.validated_data["motivo"]
        )

    @extend_schema(request=None)
    @action(detail=True, methods=["post"])
    def reactivar(self, request, pk=None):
        return self._cambiar_estado(request, Usuario.EstadoCuenta.ACTIVA, "reactivar_cuenta")


class BitacoraViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = BitacoraSerializer
    permission_classes = [EsAdministrador]
    queryset = Bitacora.objects.select_related("usuario")
