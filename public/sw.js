/* MaxStats service worker — offline shell, caché de assets y logos */
const VERSION = "v2";
const STATIC = `ms-static-${VERSION}`;
const PAGES = `ms-pages-${VERSION}`;
const IMAGES = `ms-images-${VERSION}`;
const PRECACHE = [
  "/offline.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
];

// Dominios de imágenes permitidos para cachear (evita tracking pixels de terceros)
const IMAGE_HOSTS = new Set([
  self.location.host,
  "crests.football-data.org",
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((c) =>
        Promise.allSettled(PRECACHE.map((url) => c.add(url))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k.startsWith("ms-") && ![STATIC, PAGES, IMAGES].includes(k),
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function staleWhileRevalidate(cacheName, request) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === "opaque")) {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => cached);
  return cached || network;
}

// Navegación con timeout: si la red tarda > 3.5s, cae a caché/offline
function fetchWithTimeout(request, ms = 3500) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(request)
      .then((res) => {
        clearTimeout(t);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(t);
        reject(err);
      });
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // API: siempre red (datos en vivo)
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) {
    return;
  }

  // Navegación: red primero (con timeout), luego caché, luego offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetchWithTimeout(req)
        .then((res) => {
          const copy = res.clone();
          caches
            .open(PAGES)
            .then((c) => c.put(req, copy))
            .catch(() => {});
          return res;
        })
        .catch(
          async () =>
            (await caches.match(req)) ||
            (await caches.match("/offline.html")) ||
            Response.error(),
        ),
    );
    return;
  }

  // Imágenes (allowlist de dominios)
  if (req.destination === "image" && IMAGE_HOSTS.has(url.host)) {
    event.respondWith(staleWhileRevalidate(IMAGES, req));
    return;
  }

  // Assets estáticos de Next
  if (
    url.origin === self.location.origin &&
    url.pathname.startsWith("/_next/static/")
  ) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches
              .open(STATIC)
              .then((c) => c.put(req, copy))
              .catch(() => {});
            return res;
          }),
      ),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(STATIC, req));
  }
});

// Notificaciones push
self.addEventListener("push", (event) => {
  let data = { title: "MaxStats", body: "Tienes novedades en tus apuestas." };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (_) {}
  event.waitUntil(
    self.registration
      .showNotification(data.title, {
        body: data.body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        data: { url: data.url || "/apuestas" },
      })
      .catch(() => {}),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target =
    (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const c of list) {
          if ("focus" in c) {
            try {
              c.navigate(target);
            } catch (_) {}
            return c.focus();
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});

self.addEventListener("sync", (event) => {
  if (event.tag === "refresh-bets") {
    event.waitUntil(fetch("/api/apuestas").catch(() => undefined));
  }
});

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "refresh-bets") {
    event.waitUntil(fetch("/api/apuestas").catch(() => undefined));
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
