import type { Metadata } from "next";
import Link from "next/link";

import { Apartado, PaginaInfo } from "@/componentes/pagina-info";

export const metadata: Metadata = { title: "Privacidad" };

export default function Privacidad() {
  return (
    <PaginaInfo
      titulo="Privacidad"
      bajada="Qué datos guarda Toma y Va, para qué los usa y quién los ve. Última actualización: diciembre de 2026."
    >
      <Apartado titulo="Qué datos guardamos">
        <ul>
          <li>
            <strong>Tu cuenta:</strong> nombre completo, correo, teléfono y tipo de cuenta (cliente o repartidor). La
            contraseña se guarda cifrada: nadie puede leerla, ni el administrador.
          </li>
          <li>
            <strong>Tu foto de perfil</strong>, si subes una. Si entras con Google, se muestra la foto de tu cuenta de
            Google mientras no subas otra.
          </li>
          <li>
            <strong>Tus pedidos:</strong> los puntos de recolección y entrega marcados en el mapa, la calle, la colonia,
            las referencias, la descripción del paquete, el costo, el estado del pago y cada cambio de estado con su
            hora.
          </li>
          <li>
            <strong>Los lugares que guardas</strong> (Casa, Trabajo…) para pedir más rápido. Los puedes borrar desde tu
            perfil.
          </li>
          <li>
            <strong>La ubicación del repartidor,</strong> solo mientras va por un paquete o lo lleva. Al terminar el
            pedido se borra su última posición; el camino que siguió se conserva como respaldo del servicio.
          </li>
          <li>
            <strong>Los avisos</strong> que te mandamos dentro de la plataforma. No enviamos SMS ni mensajes de
            WhatsApp.
          </li>
        </ul>
      </Apartado>

      <Apartado titulo="Quién ve tus datos">
        <ul>
          <li>
            <strong>Antes de aceptar un pedido,</strong> los repartidores ven la colonia, una ubicación aproximada y la
            descripción del paquete. La dirección exacta y el nombre y teléfono del cliente se ven al aceptarlo.
          </li>
          <li>
            <strong>El cliente</strong> ve el nombre, el teléfono y la foto del repartidor que tomó su pedido, y su
            ubicación mientras va por el paquete o lo lleva.
          </li>
          <li>
            <strong>El camino que siguió el repartidor</strong> lo ven el cliente de ese pedido, el repartidor y el
            administrador.
          </li>
          <li>
            <strong>El administrador</strong> ve las cuentas, los pedidos y los pagos para operar el servicio, aprobar
            repartidores y atender problemas.
          </li>
        </ul>
      </Apartado>

      <Apartado titulo="Pagos">
        <p>
          Todos los pagos son en efectivo al repartidor. La plataforma no cobra en línea ni guarda tarjetas o cuentas
          bancarias; solo registra si el pago de cada pedido ya se recibió.
        </p>
      </Apartado>

      <Apartado titulo="Servicios externos">
        <ul>
          <li>
            Los mapas vienen de OpenStreetMap. La ruta, la distancia por calles y el tiempo de llegada se calculan
            con OSRM (Open Source Routing Machine), un motor de rutas gratuito que calcula caminos por las calles
            reales de OpenStreetMap; la dirección sugerida de un punto, con Nominatim, el buscador de direcciones de
            OpenStreetMap. A estos servicios solo se envían coordenadas: las de los puntos del pedido y, durante una
            entrega, la ubicación del repartidor. Nunca tu nombre ni tus datos de contacto.
          </li>
          <li>Si entras con Google, Google nos confirma tu correo y tu nombre.</li>
          <li>
            En la app del teléfono, los avisos en la barra pueden llegar por el servicio de notificaciones del sistema;
            para eso se guarda un identificador del teléfono, que se borra al cerrar sesión.
          </li>
        </ul>
      </Apartado>

      <Apartado titulo="Tus opciones">
        <ul>
          <li>Puedes ver y corregir tu nombre, tu teléfono y tu foto en tu perfil.</li>
          <li>Puedes quitar los permisos de ubicación y de avisos desde los ajustes de tu teléfono.</li>
          <li>
            Para pedir que se desactive tu cuenta o hacer una pregunta sobre tus datos, escríbenos desde{" "}
            <Link href="/ayuda" className="enlace">
              Ayuda
            </Link>
            .
          </li>
        </ul>
      </Apartado>
    </PaginaInfo>
  );
}
