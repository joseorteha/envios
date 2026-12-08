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


def verificar_credencial_google(credencial: str) -> IdentidadGoogle:
    try:
        datos = id_token.verify_oauth2_token(credencial, _TRANSPORTE, settings.GOOGLE_CLIENT_ID)
    except ValueError as e:
        raise CredencialInvalida(str(e)) from e
    if datos.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise CredencialInvalida("Emisor desconocido.")
    if not datos.get("email") or not datos.get("email_verified"):
        raise CredencialInvalida("El correo de Google no está verificado.")
    return IdentidadGoogle(email=datos["email"].lower(), nombre=datos.get("name") or "")
