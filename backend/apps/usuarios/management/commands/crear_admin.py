"""Crea la cuenta de administrador a partir de variables de entorno (para Docker).

Variables: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOMBRE (opcional), ADMIN_TELEFONO (opcional).
Si la cuenta ya existe no hace nada, así que se puede ejecutar en cada arranque.
"""

import os

from django.core.management.base import BaseCommand

from apps.usuarios.models import Usuario


class Command(BaseCommand):
    help = "Crea el administrador inicial desde ADMIN_EMAIL y ADMIN_PASSWORD si no existe."

    def handle(self, *args, **options):
        email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
        password = os.environ.get("ADMIN_PASSWORD", "")
        if not email or not password:
            self.stdout.write("ADMIN_EMAIL o ADMIN_PASSWORD vacíos: no se crea administrador.")
            return
        if Usuario.objects.filter(email=email).exists():
            self.stdout.write(f"El administrador {email} ya existe.")
            return
        Usuario.objects.create_superuser(
            email=email,
            password=password,
            nombre_completo=os.environ.get("ADMIN_NOMBRE", "Administrador"),
            telefono=os.environ.get("ADMIN_TELEFONO", "0000000000"),
        )
        self.stdout.write(self.style.SUCCESS(f"Administrador {email} creado."))
