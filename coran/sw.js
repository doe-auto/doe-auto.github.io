// Cache hors-ligne : coquille de l'app + textes des sourates + audio déjà écouté
const SHELL = "coran-shell-v22", DATA = "coran-data-v1";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-photo-180.png", "./icon-photo-192.png", "./icon-photo-512.png", "./icon-photo-maskable.png", "./mosquee.jpg", "./mosquee-s.jpg"])));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== DATA).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.headers.has("range")) return; // laisser le navigateur gérer le streaming audio
  if (url.hostname === "api.alquran.cloud" || url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com") {
    e.respondWith(caches.open(DATA).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin === location.origin) {
    // "no-cache" : toujours vérifier auprès du serveur, pour avoir la dernière version de l'app
    e.respondWith(fetch(req, { cache: "no-cache" }).then(res => {
      if (res.ok) caches.open(SHELL).then(c => c.put(req, res.clone()));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
  }
});
