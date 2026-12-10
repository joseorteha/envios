"""Verificación de la credencial que entrega el botón "Continuar con Google".

El navegador recibe de Google un token de identidad (JWT firmado). Aquí se comprueba
la firma con las llaves públicas de Google, que el token sea para nuestro ID de cliente,
que no haya vencido y que el correo esté verificado.
"""

from dataclasses import dataclass

from django.conf import settings
from google.auth.transport import requests as transporte
from google.oauth2 import id_token

# Reutiliza la conexión y las llaves públicas de Google entre peticiones.
_TRANSPORTE = transporte.Request()


class CredencialInvalida(Exception):
    pass


@dataclass(frozen=True)
class IdentidadGoogle:
    email: str
    nombre: str
    foto: str = ""


def clientes_aceptados() -> set[str]:
    """ID de cliente para los que puede venir el token: la web (y la app de Android) y la app de iPhone."""
    return {c for c in (settings.GOOGLE_CLIENT_ID, settings.GOOGLE_IOS_CLIENT_ID) if c}


def verificar_credencial_google(credencial: str) -> IdentidadGoogle:
    try:
        # La audiencia se revisa abajo contra todos los clientes aceptados.
        datos = id_token.verify_oauth2_token(credencial, _TRANSPORTE, audience=None)
    except ValueError as e:
        raise CredencialInvalida(str(e)) from e
    if datos.get("aud") not in clientes_aceptados():
        raise CredencialInvalida("El token no es para esta aplicación.")
    if datos.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise CredencialInvalida("Emisor desconocido.")
    if not datos.get("email") or not datos.get("email_verified"):
        raise CredencialInvalida("El correo de Google no está verificado.")
    return IdentidadGoogle(
        email=datos["email"].lower(), nombre=datos.get("name") or "", foto=foto_grande(datos.get("picture") or "")
    )


def foto_grande(url: str) -> str:
    """Google da la foto a 96 px (sufijo ``=s96-c``); se pide a 256 px para que se vea nítida."""
    if not url.startswith("https://"):
        return ""
    base, _, sufijo = url.rpartition("=")
    return f"{base}=s256-c" if base and sufijo.startswith("s") else url
