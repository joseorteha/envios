import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";

import { Proveedores } from "@/componentes/proveedores";

import "./globals.css";

// Next descarga las fuentes al construir y las sirve desde la propia app (no hay peticiones a Google en el navegador).
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Toma y Va · Envíos en Zongolica", template: "%s · Toma y Va" },
  description: "Envíos y recolección de paquetes en la cabecera municipal de Zongolica, Veracruz.",
  applicationName: "Toma y Va",
  icons: {
    icon: "/marca/favicon.svg",
    apple: "/marca/icono-180.png",
  },
  appleWebApp: { capable: true, title: "Toma y Va", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f1",
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Marca la plataforma en <html> antes de pintar, para que cada una tome su estilo sin parpadeo:
 * "ios" (estilo Apple), "android" (Material 3) o "web". Dentro de la app la da Capacitor; en el
 * navegador del celular se deduce del sistema. `data-app` solo existe dentro de la app, y ahí la
 * portada (que es para la web) se cambia por la bienvenida antes de pintarse.
 */
const PLATAFORMA = `(function(){try{var d=document.documentElement,c=window.Capacitor,p=c&&c.getPlatform&&c.getPlatform();
if(p==="ios"||p==="android"){d.dataset.app="";d.dataset.sinEmpuje="";if(location.pathname==="/")location.replace("/bienvenida");}else{var u=navigator.userAgent;
p=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?"ios":/Android/.test(u)?"android":"web";}
d.dataset.plataforma=p;}catch(e){}})();`;

/**
 * Pone el modo oscuro antes de pintar (sin destello claro): el elegido en el perfil o, en
 * automático, el del teléfono. lib/tema.ts lo mantiene al día después.
 */
const TEMA = `(function(){try{var t=localStorage.getItem("tyv-tema");if(t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.tema="oscuro";}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el guion de abajo agrega atributos a <html> antes de hidratar.
    <html lang="es-MX" className={bricolage.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PLATAFORMA }} />
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body className="font-sans">
        <Proveedores>{children}</Proveedores>
      </body>
    </html>
  );
}
