import type { Metadata } from "next";
import Link from "next/link";

import { Apartado, PaginaInfo } from "@/componentes/pagina-info";

export const metadata: Metadata = { title: "Términos de uso" };

export default function Terminos() {
  return (
    <PaginaInfo
      titulo="Términos de uso"
      bajada="Cómo funciona el servicio de Toma y Va. Última actualización: diciembre de 2026."
    >
      <Apartado titulo="El servicio">
        <p>
          Toma y Va conecta a clientes con repartidores para mover paquetes dentro de la zona de servicio de Zongolica:
          el círculo punteado que se ve en el mapa. Hay dos tipos de servicio:
        </p>
        <ul>
          <li>
            <strong>Envío:</strong> mandas algo desde el punto A al punto B.
          </li>
          <li>
            <strong>Recolección:</strong> el repartidor recoge algo en A y te lo lleva a B.
          </li>
        </ul>
        <p>Los dos puntos deben quedar dentro de la zona; fuera de ella no se pueden registrar pedidos.</p>
      </Apartado>

      <Apartado titulo="Tarifa y pago">
        <ul>
          <li>Cada servicio tiene una tarifa fija que define el administrador. La ves antes de confirmar el pedido.</li>
          <li>Se paga en efectivo al repartidor al entregar.</li>
        </ul>
      </Apartado>

      <Apartado titulo="Cómo se asigna un pedido">
        <ul>
          <li>Al registrarlo, el pedido queda pendiente y se avisa a los repartidores en línea.</li>
          <li>El primer repartidor que lo acepta se queda con él.</li>
          <li>
            Mientras el repartidor va por el paquete y lo lleva, el cliente puede seguir su ubicación en el mapa.
          </li>
        </ul>
      </Apartado>

      <Apartado titulo="Cancelaciones">
        <ul>
          <li>
            El cliente puede cancelar su pedido mientras está pendiente o aceptado, es decir, antes de que el
            repartidor salga a recogerlo. Se pide el motivo.
          </li>
          <li>
            El repartidor puede soltar un pedido aceptado antes de salir a recogerlo, indicando el motivo. El pedido
            vuelve a estar disponible para otros repartidores.
          </li>
          <li>El administrador puede cancelar un pedido que no haya terminado; queda registrado con su motivo.</li>
        </ul>
      </Apartado>

      <Apartado titulo="Cuentas">
        <ul>
          <li>Cada persona usa su propia cuenta y es responsable de que sus datos sean correctos.</li>
          <li>Las cuentas de repartidor quedan en revisión hasta que el administrador las aprueba.</li>
          <li>El administrador puede desactivar una cuenta; se avisa a la persona dentro de la plataforma.</li>
        </ul>
      </Apartado>

      <Apartado titulo="Avisos">
        <p>
          Los avisos del servicio llegan dentro de la plataforma (la campana) y, si los activas en la app, también a la
          barra del teléfono. No se envían SMS ni mensajes de WhatsApp.
        </p>
      </Apartado>

      <Apartado titulo="Dudas">
        <p>
          Lee también el{" "}
          <Link href="/privacidad" className="enlace">
            uso de tus datos
          </Link>
          . Si tienes una pregunta, escríbenos desde{" "}
          <Link href="/ayuda" className="enlace">
            Ayuda
          </Link>
          .
        </p>
      </Apartado>
    </PaginaInfo>
  );
}
