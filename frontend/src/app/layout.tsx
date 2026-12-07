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
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={bricolage.variable}>
      <body className="font-sans">
        <Proveedores>{children}</Proveedores>
      </body>
    </html>
  );
}
