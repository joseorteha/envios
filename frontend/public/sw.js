// Service worker de Toma y Va.
// Guarda los archivos estáticos para abrir rápido la app instalada y muestra una
// página sin conexión si no hay red. Nunca guarda respuestas de /api (datos en vivo).
const VERSION = "tyv-v3";
const SIN_CONEXION = "/sin-conexion";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll([SIN_CONEXION, "/marca/favicon.svg", "/marca/icono-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Páginas: primero la red; sin red, la página de "sin conexión".
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(SIN_CONEXION)));
    return;
  }

  // Archivos con huella (_next/static) y de la marca: primero la caché.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/marca/")) {
    event.respondWith(
      caches.match(request).then(
        (guardada) =>
          guardada ||
          fetch(request).then((respuesta) => {
            const copia = respuesta.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copia));
            return respuesta;
          }),
      ),
    );
  }
});
