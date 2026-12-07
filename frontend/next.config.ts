import type { NextConfig } from "next";

// Raíz del proyecto = esta carpeta (hay otro package-lock.json más arriba en el disco).
const raiz = process.cwd();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Imagen de Docker mínima (node .next/standalone/server.js).
  output: "standalone",
  outputFileTracingRoot: raiz,
  // Django usa barra final en todas sus rutas (/api/pedidos/). El proxy de /api
  // las reenvía tal cual, así que Next no debe quitarlas con una redirección.
  skipTrailingSlashRedirect: true,
  turbopack: {
    root: raiz,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
