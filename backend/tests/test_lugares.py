"""Lugares guardados del cliente (casa, trabajo…)."""

from apps.pedidos.models import LugarGuardado

from .conftest import DENTRO_A, DENTRO_B, FUERA, cliente_api


def _lugar(nombre="Casa", punto=DENTRO_A, **extra):
    return {
        "nombre": nombre,
        "lat": punto[0],
        "lng": punto[1],
        "direccion": "Calle Uno 10",
        "zona": "Centro",
        "referencias": "Portón verde",
        **extra,
    }


def test_guardar_y_listar_lugares(cliente):
    api = cliente_api(cliente)
    r = api.post("/api/lugares/", _lugar(), format="json")
    assert r.status_code == 201, r.data
    api.post("/api/lugares/", _lugar("Trabajo", DENTRO_B), format="json")
    r = api.get("/api/lugares/")
    assert r.status_code == 200
    assert [l["nombre"] for l in r.data] == ["Casa", "Trabajo"]
    assert r.data[0]["lat"] == DENTRO_A[0]


def test_no_se_guarda_fuera_de_la_zona(cliente):
    r = cliente_api(cliente).post("/api/lugares/", _lugar(punto=FUERA), format="json")
    assert r.status_code == 400
    assert "punto" in r.data


def test_nombre_repetido(cliente):
    api = cliente_api(cliente)
    api.post("/api/lugares/", _lugar("Casa"), format="json")
    r = api.post("/api/lugares/", _lugar("casa "), format="json")
    assert r.status_code == 400
    assert "nombre" in r.data


def test_cada_cliente_ve_solo_los_suyos(cliente, otro_cliente):
    lid = cliente_api(cliente).post("/api/lugares/", _lugar(), format="json").data["id"]
    otro = cliente_api(otro_cliente)
    assert otro.get("/api/lugares/").data == []
    assert otro.delete(f"/api/lugares/{lid}/").status_code == 404
    # El mismo nombre sí puede usarlo otro cliente.
    assert otro.post("/api/lugares/", _lugar(), format="json").status_code == 201


def test_cambiar_y_borrar(cliente):
    api = cliente_api(cliente)
    lid = api.post("/api/lugares/", _lugar(), format="json").data["id"]
    r = api.patch(f"/api/lugares/{lid}/", {"nombre": "Mi casa"}, format="json")
    assert r.status_code == 200
    assert r.data["nombre"] == "Mi casa"
    assert api.patch(f"/api/lugares/{lid}/", {"lat": FUERA[0], "lng": FUERA[1]}, format="json").status_code == 400
    assert api.delete(f"/api/lugares/{lid}/").status_code == 204
    assert not LugarGuardado.objects.exists()


def test_maximo_de_lugares(cliente):
    api = cliente_api(cliente)
    for i in range(LugarGuardado.MAXIMO_POR_CLIENTE):
        assert api.post("/api/lugares/", _lugar(f"Lugar {i}"), format="json").status_code == 201
    r = api.post("/api/lugares/", _lugar("Uno más"), format="json")
    assert r.status_code == 400
    assert "hasta" in r.data["detail"]


def test_solo_clientes(repartidor, admin):
    assert cliente_api(repartidor).get("/api/lugares/").status_code == 403
    assert cliente_api(admin).post("/api/lugares/", _lugar(), format="json").status_code == 403
