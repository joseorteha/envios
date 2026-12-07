"""RNF-11: dos repartidores aceptan el mismo pedido al mismo tiempo; solo uno debe quedárselo."""

import threading

import pytest
from django.db import connection

from apps.pedidos import servicios
from apps.pedidos.models import HistorialEstado, Pedido

pytestmark = pytest.mark.django_db(transaction=True)


def test_aceptacion_simultanea_asigna_a_un_solo_repartidor(pedido, repartidor, repartidor2):
    barrera = threading.Barrier(2)
    resultados = {}

    def intentar(repa):
        barrera.wait()
        try:
            servicios.aceptar_pedido(pedido["id"], repa)
            resultados[repa.email] = "aceptado"
        except servicios.ReglaNegocioError:
            resultados[repa.email] = "rechazado"
        finally:
            connection.close()

    hilos = [threading.Thread(target=intentar, args=(r,)) for r in (repartidor, repartidor2)]
    for h in hilos:
        h.start()
    for h in hilos:
        h.join()

    assert sorted(resultados.values()) == ["aceptado", "rechazado"]
    p = Pedido.objects.get(pk=pedido["id"])
    ganador = next(e for e, v in resultados.items() if v == "aceptado")
    assert p.repartidor.email == ganador
    assert HistorialEstado.objects.filter(pedido=p, estado_nuevo="aceptado").count() == 1
