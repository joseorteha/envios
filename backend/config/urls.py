from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenBlacklistView, TokenRefreshView

from apps.catalogos.views import ConfiguracionView
from apps.notificaciones.views import AyudaView, DispositivoView, NotificacionViewSet
from apps.pedidos.views import LugarGuardadoViewSet, PagoViewSet, PedidoViewSet, ResumenView
from apps.usuarios import views as u

router = DefaultRouter()
router.register("pedidos", PedidoViewSet, basename="pedido")
router.register("lugares", LugarGuardadoViewSet, basename="lugar")
router.register("notificaciones", NotificacionViewSet, basename="notificacion")
router.register("admin/usuarios", u.UsuarioAdminViewSet, basename="admin-usuario")
router.register("admin/pagos", PagoViewSet, basename="admin-pago")
router.register("admin/bitacora", u.BitacoraViewSet, basename="admin-bitacora")

auth = [
    path("registro/", u.RegistroView.as_view(), name="registro"),
    path("login/", u.IniciarSesionView.as_view(), name="login"),
    path("google/", u.GoogleView.as_view(), name="google"),
    path("token/refrescar/", TokenRefreshView.as_view(), name="token-refrescar"),
    path("logout/", TokenBlacklistView.as_view(), name="logout"),
    path("yo/", u.PerfilView.as_view(), name="perfil"),
    path("yo/foto/", u.FotoView.as_view(), name="perfil-foto"),
    path("yo/dispositivos/", DispositivoView.as_view(), name="perfil-dispositivos"),
    path("password/cambiar/", u.CambiarPasswordView.as_view(), name="password-cambiar"),
    path("password/recuperar/", u.RecuperarPasswordView.as_view(), name="password-recuperar"),
    path("password/restablecer/", u.RestablecerPasswordView.as_view(), name="password-restablecer"),
]

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/auth/", include(auth)),
    path("api/fotos/<str:clave>/", u.foto_publica, name="foto"),
    path("api/configuracion/", ConfiguracionView.as_view(), name="configuracion"),
    path("api/ayuda/", AyudaView.as_view(), name="ayuda"),
    path("api/admin/reportes/resumen/", ResumenView.as_view(), name="reporte-resumen"),
    path("api/", include(router.urls)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]
