<<<<<<< HEAD
const CACHE_NAME = "ebd-pibji-2027-v1";
const ASSETS = ["./", "./index.html", "./styles.css", "./data.js", "./app.js", "./manifest.json", "./icon-ebd.svg"];

self.addEventListener("install", (event) => {
=======
const CACHE_NAME = "ebd-pibji-2027-v2";
const ASSETS = ["./", "./index.html", "./styles.css", "./data.js", "./app.js", "./manifest.json", "./icon-ebd.svg"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
>>>>>>> aa5ec04 (Melhorias de segurança, performance e cache do Service Worker)
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
});

<<<<<<< HEAD
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
=======
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
>>>>>>> aa5ec04 (Melhorias de segurança, performance e cache do Service Worker)
  );
});
