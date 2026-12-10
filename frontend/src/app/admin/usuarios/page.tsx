"use client";

import { useState } from "react";

import { Dialogo } from "@/componentes/dialogo";
import { PieLista, useListaPaginada } from "@/componentes/lista";
import { Avatar, Aviso, Boton, Pestanas, Titulo, Vacio, EsqueletoFilas } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { formatoFecha } from "@/lib/formato";
import type { UsuarioAdmin } from "@/lib/tipos";

const FILTROS = {
  pendientes: "admin/usuarios/?rol=repartidor&estado_cuenta=pendiente",
  repartidores: "admin/usuarios/?rol=repartidor",
  clientes: "admin/usuarios/?rol=cliente",
  todos: "admin/usuarios/",
} as const;

const ROLES = { cliente: "Cliente", repartidor: "Repartidor", administrador: "Administrador" };
const CUENTA = {
  pendiente: "bg-ambar/15 text-ambar",
  activa: "bg-iris/15 text-iris",
  desactivada: "bg-alto/15 text-alto",
};

export default function Usuarios() {
  const [filtro, setFiltro] = useState<keyof typeof FILTROS>("pendientes");
  const lista = useListaPaginada<UsuarioAdmin>(FILTROS[filtro]);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [desactivar, setDesactivar] = useState<UsuarioAdmin | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reemplazar(u: UsuarioAdmin) {
    lista.setItems((items) =>
      filtro === "pendientes" ? items.filter((x) => x.id !== u.id) : items.map((x) => (x.id === u.id ? u : x)),
    );
  }

  async function accion(u: UsuarioAdmin, ruta: "aprobar" | "reactivar") {
    setOcupado(u.id);
    setError(null);
    try {
      reemplazar(await api<UsuarioAdmin>(`admin/usuarios/${u.id}/${ruta}/`, { metodo: "POST" }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Algo salió mal.");
    } finally {
      setOcupado(null);
    }
  }

  return (
    <>
      <Titulo>Usuarios</Titulo>
      <Pestanas
        etiqueta="Mostrar"
        valor={filtro}
        onCambio={setFiltro}
        opciones={[
          { valor: "pendientes", texto: "Por aprobar" },
          { valor: "repartidores", texto: "Repartidores" },
          { valor: "clientes", texto: "Clientes" },
          { valor: "todos", texto: "Todos" },
        ]}
      />
      {error && <Aviso tipo="error" className="mb-4">{error}</Aviso>}
      {lista.cargando ? (
        <EsqueletoFilas />
      ) : lista.items.length === 0 ? (
        <Vacio
          titulo={filtro === "pendientes" ? "No hay repartidores por aprobar" : "No hay usuarios"}
          texto={filtro === "pendientes" ? "Cuando alguien se registre como repartidor aparecerá aquí." : "Prueba con otro filtro."}
        />
      ) : (
        <div className="hoja overflow-hidden md:overflow-x-auto" role="region" aria-label="Lista de usuarios" tabIndex={0}>
          <table className="tabla md:min-w-[760px]">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Contacto</th>
                <th scope="col">Rol</th>
                <th scope="col">Cuenta</th>
                <th scope="col">Alta</th>
                <th scope="col" className="text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.items.map((u) => (
                <tr key={u.id}>
                  <td className="tabla-principal font-bold">
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar nombre={u.nombre_completo} foto={u.foto_url} className="size-9 text-base" />
                      {u.nombre_completo}
                    </span>
                  </td>
                  <td data-etiqueta="Contacto" className="text-sm md:text-left">
                    <span className="flex flex-col items-end md:items-start">
                      <span className="break-all md:break-normal">{u.email}</span>
                      <span className="num text-gris">{u.telefono}</span>
                    </span>
                  </td>
                  <td data-etiqueta="Rol">{ROLES[u.rol]}</td>
                  <td data-etiqueta="Cuenta">
                    <span className={`rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap ${CUENTA[u.estado_cuenta]}`}>
                      {u.estado_cuenta === "pendiente" ? "Por aprobar" : u.estado_cuenta === "activa" ? "Activa" : "Desactivada"}
                    </span>
                  </td>
                  <td data-etiqueta="Alta" className="text-sm">
                    {formatoFecha(u.date_joined)}
                  </td>
                  <td className="tabla-acciones">
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      {u.rol !== "administrador" && u.estado_cuenta === "pendiente" && (
                        <Boton tamano="compacto" cargando={ocupado === u.id} onClick={() => accion(u, "aprobar")}>
                          Aprobar
                        </Boton>
                      )}
                      {u.rol !== "administrador" && u.estado_cuenta === "desactivada" && (
                        <Boton
                          tamano="compacto"
                          variante="secundario"
                          cargando={ocupado === u.id}
                          onClick={() => accion(u, "reactivar")}
                        >
                          Reactivar
                        </Boton>
                      )}
                      {u.rol !== "administrador" && u.estado_cuenta !== "desactivada" && (
                        <Boton tamano="compacto" variante="secundario" className="text-alto" onClick={() => setDesactivar(u)}>
                          Desactivar
                        </Boton>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-sm text-gris">Aprobar, desactivar y reactivar quedan en la bitácora y se avisa al usuario.</p>
      <PieLista lista={lista} />
      <Dialogo
        abierto={!!desactivar}
        onCerrar={() => setDesactivar(null)}
        titulo={`¿Desactivar la cuenta de ${desactivar?.nombre_completo ?? ""}?`}
        texto="No podrá iniciar sesión hasta que la reactives. El motivo se le muestra en su aviso."
        pedirMotivo="Motivo"
        confirmar="Desactivar cuenta"
        peligro
        onConfirmar={async (motivo) => {
          if (!desactivar) return;
          const u = await api<UsuarioAdmin>(`admin/usuarios/${desactivar.id}/desactivar/`, {
            metodo: "POST",
            datos: { motivo },
          });
          if (filtro === "pendientes") lista.setItems((items) => items.filter((x) => x.id !== u.id));
          else lista.setItems((items) => items.map((x) => (x.id === u.id ? u : x)));
        }}
      />
    </>
  );
}
