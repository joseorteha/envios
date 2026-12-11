"""Pone el tipo a los avisos que ya existían antes de 0004 (ahí todos quedaron como "general").

El tipo se saca del texto, que siempre salió de las mismas plantillas (pedidos/servicios.py y
usuarios/views.py): así los avisos de antes también se ven en la app con su ícono y su título.
"""

import re

from django.db import migrations

# Plantillas de los mensajes de antes. Gana la primera que coincide con el inicio del mensaje.
REGLAS = [
    (re.compile(r"(Nueva solicitud disponible|Solicitud disponible de nuevo): "), "nueva_solicitud"),
    (re.compile(r"Tu pedido \S+ fue aceptado por "), "aceptado"),
    (re.compile(r"Tu pedido \S+ cambió a: .*recolección"), "recoleccion"),
    (re.compile(r"Tu pedido \S+ cambió a: En camino"), "en_camino"),
    (re.compile(r"Tu pedido \S+ fue entregado"), "entregado"),
    (re.compile(r"El repartidor soltó tu pedido "), "soltado"),
    (re.compile(r"El pedido \S+ fue cancelado"), "cancelado"),
    (re.compile(r"Tu cuenta "), "cuenta"),
]


def tipo_por_mensaje(mensaje):
    for patron, tipo in REGLAS:
        if patron.match(mensaje):
            return tipo
    return "general"


def poner_tipos(apps, schema_editor):
    Notificacion = apps.get_model("notificaciones", "Notificacion")
    por_tipo = {}
    for pk, mensaje in Notificacion.objects.filter(tipo="general").values_list("pk", "mensaje"):
        tipo = tipo_por_mensaje(mensaje)
        if tipo != "general":
            por_tipo.setdefault(tipo, []).append(pk)
    for tipo, ids in por_tipo.items():
        for i in range(0, len(ids), 500):
            Notificacion.objects.filter(pk__in=ids[i : i + 500]).update(tipo=tipo)


class Migration(migrations.Migration):
    dependencies = [("notificaciones", "0004_tipo")]

    operations = [migrations.RunPython(poner_tipos, migrations.RunPython.noop)]
