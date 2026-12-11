"""Configuración de Django para la plataforma de envíos de Zongolica."""

from datetime import timedelta
from decimal import Decimal
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DEBUG=(bool, False),
    ALLOWED_HOSTS=(list, ["localhost", "127.0.0.1"]),
    CORS_ALLOWED_ORIGINS=(list, ["http://localhost:3000"]),
    FRONTEND_URL=(str, "http://localhost:3000"),
)
environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("SECRET_KEY")
DEBUG = env("DEBUG")
ALLOWED_HOSTS = env("ALLOWED_HOSTS")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Terceros
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "django_filters",
    "drf_spectacular",
    # Proyecto
    "apps.usuarios",
    "apps.catalogos",
    "apps.pedidos",
    "apps.notificaciones",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {"default": env.db("DATABASE_URL")}

AUTH_USER_MODEL = "usuarios.Usuario"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "es-mx"
TIME_ZONE = "America/Mexico_City"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# --- API ---
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_FILTER_BACKENDS": ["django_filters.rest_framework.DjangoFilterBackend"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    # Límite de intentos en registro, inicio de sesión y recuperación (RNF-01).
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        "acceso": env("LIMITE_ACCESO", default="10/min"),
        # Consultas al administrador desde la pantalla de ayuda.
        "ayuda": env("LIMITE_AYUDA", default="5/hour"),
    },
    # Proxies de confianza que reescriben X-Forwarded-For (p. ej. un nginx en producción).
    # Sin definir, el límite se cuenta por la IP que llega a Django: así nadie puede
    # saltárselo inventando ese encabezado (el proxy /api de Next.js lo deja pasar tal cual).
    "NUM_PROXIES": env.int("NUM_PROXIES", default=None),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=1),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}

SPECTACULAR_SETTINGS = {
    "TITLE": "API — Envíos y recolección de paquetes (Zongolica)",
    "DESCRIPTION": "API REST de la plataforma de envíos de la cabecera municipal de Zongolica, Veracruz.",
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {
        "EstadoPedidoEnum": "apps.pedidos.models.EstadoPedido",
        "EstadoPagoEnum": "apps.pedidos.models.Pago.Estado",
        "RolEnum": "apps.usuarios.models.Usuario.Rol",
        "RolRegistroEnum": "apps.usuarios.serializers.ROLES_REGISTRO",
        "EstadoCuentaEnum": "apps.usuarios.models.Usuario.EstadoCuenta",
    },
}

CORS_ALLOWED_ORIGINS = env("CORS_ALLOWED_ORIGINS")
CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=["http://localhost:8000"])
FRONTEND_URL = env("FRONTEND_URL")
# Entrar con Google: ID de cliente OAuth (Google Cloud → Google Auth Platform → Clientes).
# Vacío = la opción no aparece en la página.
GOOGLE_CLIENT_ID = env("GOOGLE_CLIENT_ID", default="")
# Entrar con Google desde las apps. iOS: el token puede llegar a nombre de este cliente.
# Android: el token llega a nombre del cliente web; su ID solo indica que ya está dado de alta
# (con el paquete y la huella SHA-1 de la llave de firma) y que la app puede mostrar el botón.
GOOGLE_IOS_CLIENT_ID = env("GOOGLE_IOS_CLIENT_ID", default="")
GOOGLE_ANDROID_CLIENT_ID = env("GOOGLE_ANDROID_CLIENT_ID", default="")

# En desarrollo los correos (recuperación de contraseña) se imprimen en la consola.
EMAIL_BACKEND = env(
    "EMAIL_BACKEND", default="django.core.mail.backends.console.EmailBackend"
)
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default="no-responder@envios.local")
# En producción, con EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend.
EMAIL_HOST = env("EMAIL_HOST", default="localhost")
EMAIL_PORT = env.int("EMAIL_PORT", default=25)
EMAIL_HOST_USER = env("EMAIL_HOST_USER", default="")
EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD", default="")
EMAIL_USE_TLS = env.bool("EMAIL_USE_TLS", default=False)

# --- Valores iniciales del servicio ---
# Se usan solo la primera vez que se crea la configuración; después el administrador
# los cambia desde la plataforma. TARIFA_INICIAL=0 bloquea los pedidos hasta definirla.
TARIFA_INICIAL = Decimal(env("TARIFA_INICIAL", default="0"))
# Centro de la zona de servicio: punto del pueblo de Zongolica en OpenStreetMap
# (nodo 472258219). El radio se ajusta desde el panel del administrador.
ZONA_CENTRO_LAT = Decimal(env("ZONA_CENTRO_LAT", default="18.666723"))
ZONA_CENTRO_LNG = Decimal(env("ZONA_CENTRO_LNG", default="-96.998210"))
ZONA_RADIO_M = env.int("ZONA_RADIO_M", default=2000)

# --- Avisos push a la app de Android (Firebase Cloud Messaging) ---
# Llave JSON de una cuenta de servicio del proyecto de Firebase, en base64 (base64 -w0 llave.json).
# Vacío = sin push: los avisos siguen llegando a la campana como siempre.
FCM_CREDENCIALES = env("FCM_CREDENCIALES", default="")

# --- Monitoreo de errores (Sentry) ---
# Vacío = apagado. Con la DSN del proyecto de Sentry, los errores del servidor se reportan solos.
# No se envían datos personales ni el cuerpo de las peticiones (contraseñas, direcciones).
SENTRY_DSN = env("SENTRY_DSN", default="")
if SENTRY_DSN:
    import sentry_sdk

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        environment=env("SENTRY_ENTORNO", default="produccion"),
        # Sin datos del usuario, sin cuerpos de peticiones y sin variables de la pila.
        data_collection={"user_info": False, "http_bodies": [], "stack_frame_variables": False},
        traces_sample_rate=0,
    )
