const APP_CACHE = "kaamkibaat-shell-v1";
const PUBLIC_JOBS_CACHE = "kaamkibaat-public-jobs-v1";

const SHELL_URLS = ["/", "/index.html", "/manifest.webmanifest", "/icons/favicon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== APP_CACHE && k !== PUBLIC_JOBS_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") {
    return;
  }

  // Only cache public job discovery list when GET; never cache auth, profile, applications, or saved jobs
  if (url.pathname.startsWith("/api/")) {
    if (url.pathname === "/api/v1/jobs" && !url.searchParams.has("mine")) {
      event.respondWith(
        fetch(request)
          .then((resp) => {
            if (resp.ok) {
              const copy = resp.clone();
              caches.open(PUBLIC_JOBS_CACHE).then((c) => c.put(request, copy));
            }
            return resp;
          })
          .catch(async () => {
            const cached = await caches.match(request);
            if (cached) {
              return cached;
            }
            return new Response(JSON.stringify({ error: "offline", items: [], total: 0 }), {
              status: 503,
              headers: { "Content-Type": "application/json" },
            });
          })
      );
    }
    return;
  }

  // Navigation requests fall back to cached app shell when offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match("/index.html");
        return cached || Response.error();
      })
    );
    return;
  }

  // Static assets: cache-first with network update
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((resp) => {
          if (resp.ok && url.origin === self.location.origin) {
            const copy = resp.clone();
            caches.open(APP_CACHE).then((c) => c.put(request, copy));
          }
          return resp;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
