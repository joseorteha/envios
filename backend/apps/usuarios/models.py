from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UsuarioManager(BaseUserManager):
    """Los usuarios inician sesión con su correo electrónico."""

    use_in_migrations = True

    def _crear(self, email, password, **extra):
        if not email:
            raise ValueError("El correo electrónico es obligatorio.")
        email = self.normalize_email(email).lower()
        usuario = self.model(email=email, **extra)
        usuario.set_password(password)
        usuario.save(using=self._db)
        return usuario

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._crear(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("rol", Usuario.Rol.ADMINISTRADOR)
        extra.setdefault("estado_cuenta", Usuario.EstadoCuenta.ACTIVA)
        return self._crear(email, password, **extra)


class Usuario(AbstractUser):
    """Usuario de la plataforma: cliente, repartidor o administrador (RF-01)."""

    class Rol(models.TextChoices):
        CLIENTE = "cliente", "Cliente"
        REPARTIDOR = "repartidor", "Repartidor"
        ADMINISTRADOR = "administrador", "Administrador"

    class EstadoCuenta(models.TextChoices):
        # Regla 5: los repartidores se registran pendientes y el administrador los aprueba.
        PENDIENTE = "pendiente", "Pendiente de aprobación"
        ACTIVA = "activa", "Activa"
        DESACTIVADA = "desactivada", "Desactivada"

    username = None
    email = models.EmailField("correo electrónico", unique=True)
    nombre_completo = models.CharField("nombre completo", max_length=150)
    telefono = models.CharField("teléfono", max_length=20)
    rol = models.CharField(max_length=20, choices=Rol.choices, default=Rol.CLIENTE)
    estado_cuenta = models.CharField(
        "estado de la cuenta",
        max_length=20,
        choices=EstadoCuenta.choices,
        default=EstadoCuenta.ACTIVA,
    )
    actualizado_en = models.DateTimeField(auto_now=True)
    # Foto de perfil. La subida por el usuario vive en FotoPerfil (bytes aparte para no cargarlos
    # en cada consulta); aquí solo queda su clave pública. La de Google es la URL que da Google.
    foto_clave = models.CharField(max_length=32, blank=True, editable=False)
    foto_google = models.URLField("foto de Google", max_length=500, blank=True)
    # Solo cuenta para repartidores: fuera de línea no recibe ni puede aceptar solicitudes
    # nuevas, pero sigue con las entregas que ya tenía.
    en_linea = models.BooleanField("en línea", default=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["nombre_completo", "telefono"]

    objects = UsuarioManager()

    class Meta:
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"
        ordering = ["-date_joined"]

    def __str__(self):
        return f"{self.nombre_completo} <{self.email}> ({self.get_rol_display()})"

    @property
    def es_cliente(self):
        return self.rol == self.Rol.CLIENTE

    @property
    def es_repartidor(self):
        return self.rol == self.Rol.REPARTIDOR

    @property
    def es_administrador(self):
        return self.rol == self.Rol.ADMINISTRADOR

    @property
    def cuenta_activa(self):
        return self.is_active and self.estado_cuenta == self.EstadoCuenta.ACTIVA

    @property
    def foto_url(self):
        """La foto que subió el usuario; si no hay, la de su cuenta de Google; si tampoco, vacío."""
        if self.foto_clave:
            return f"/api/fotos/{self.foto_clave}/"
        return self.foto_google


class FotoPerfil(models.Model):
    """Foto de perfil subida por el usuario. Se sirve en /api/fotos/<clave>/ (clave aleatoria
    que cambia con cada foto nueva, así el navegador la puede guardar en caché para siempre)."""

    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE, related_name="foto")
    clave = models.CharField(max_length=32, unique=True)
    tipo = models.CharField(max_length=20)
    datos = models.BinaryField()
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "foto de perfil"
        verbose_name_plural = "fotos de perfil"

    def __str__(self):
        return f"Foto de {self.usuario}"


class Bitacora(models.Model):
    """Registro de operaciones administrativas importantes (RF-11)."""

    usuario = models.ForeignKey(
        Usuario, on_delete=models.SET_NULL, null=True, related_name="acciones_bitacora"
    )
    accion = models.CharField(max_length=60)
    descripcion = models.TextField()
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "registro de bitácora"
        verbose_name_plural = "bitácora"
        ordering = ["-creado_en"]

    def __str__(self):
        return f"{self.creado_en:%Y-%m-%d %H:%M} · {self.accion}"
