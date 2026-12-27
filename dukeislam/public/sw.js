// Always asks the network first, and falls back to the last copy when offline,
// so prayer times and menus still open in a basement with no signal.
const CACHE = "dukeislam-v2";
const PAGES = ["/", "/prayers", "/food", "/events"];

// Never on a developer's machine: saved files would outlive the code they came
// from. A worker that got in there anyway clears its files and removes itself.
const LOCAL = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

// Old builds' files would pile up otherwise. Keys come back oldest first.
async function trim(cache) {
  const assets = (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith("/_next/"));
  await Promise.all(assets.slice(0, -150).map((r) => cache.delete(r)));
}

self.addEventListener("install", (event) => {
  if (LOCAL) {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PAGES))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  if (LOCAL) {
    event.waitUntil(
      (async () => {
        for (const key of await caches.keys())
          if (key.startsWith("dukeislam-")) await caches.delete(key);
        await self.registration.unregister();
        for (const page of await self.clients.matchAll({ type: "window" }))
          page.navigate(page.url).catch(() => {});
      })(),
    );
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (LOCAL) return;
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  // Next's in-app navigations fall back to a full page load by themselves
  if (request.headers.has("rsc")) return;

  const isPage = request.mode === "navigate";
  const isAsset = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/images/");
  if (!isPage && !isAsset) return;

  // Pages are stored without their query string
  const key = isPage ? url.pathname : request;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (isAsset) {
        const hit = await cache.match(key);
        if (hit) return hit;
      }
      try {
        const res = await fetch(request);
        if (res.ok) {
          const copy = res.clone();
          event.waitUntil(cache.put(key, copy).then(() => trim(cache)));
        }
        return res;
      } catch (error) {
        const hit = (await cache.match(key)) ?? (isPage ? await cache.match("/") : undefined);
        if (hit) return hit;
        throw error;
      }
    })(),
  );
});
