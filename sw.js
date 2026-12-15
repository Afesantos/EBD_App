const CACHE_NAME = "ebd-pibji-2027-v1";
const ASSETS = ["./", "./index.html", "./styles.css", "./data.js", "./app.js", "./manifest.json", "./icon-ebd.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
