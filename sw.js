// Guarda en caché la página y el motor (jsDelivr) para poder abrir sin conexión.
// El modelo no pasa por acá: wllama lo guarda aparte en OPFS.
const CACHE = "charla-local-v2";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./index.html"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const mio = u.origin === self.location.origin;
  const motor = u.hostname === "cdn.jsdelivr.net" && (u.pathname.includes("/@wllama/") || u.pathname.includes("/pdfjs-dist@"));
  if (!mio && !motor) return; // todo lo demás (modelos de Hugging Face) va directo a la red
  const red = () => fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return r;
  });
  // La página: red primero (así ves las actualizaciones), caché si no hay internet.
  // El motor (wasm, pesado y con versión fija): caché primero.
  e.respondWith(mio ? red().catch(() => caches.match(e.request)) : caches.match(e.request).then((hit) => hit || red()));
});
