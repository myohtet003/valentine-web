const CACHE_NAME = "our-little-world-__BUILD_VERSION__";
const PRECACHE_URLS = __PRECACHE_MANIFEST__;
const APP_PATHS = new Set(["/", "/scrapbook", "/memory", "/birthday-memories", "/lovescore", "/audio"]);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("our-little-world-") && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
  if (event.data?.type === "CHECK_PUSH_SUPPORT") event.ports[0]?.postMessage({ push: true });
});

self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let payload;
    try { payload = event.data?.json(); } catch { payload = null; }
    let owner;
    try { owner = await (await (await caches.open("love-push-settings-v1")).match("/__push_owner"))?.json(); } catch { owner = null; }
    const valid = payload?.type === "new-note" && typeof payload.messageId === "string" && owner?.userId === payload.recipientId && owner?.coupleId === payload.coupleId;
    await self.registration.showNotification("Our Little World", {
      body: valid ? "You have a new note. Open your little world ♡" : "Open the app to check your notification settings.",
      icon: "/apple-touch-icon.png",
      tag: valid ? `note-${payload.messageId}` : "notification-settings",
      data: { url: "/?open=notes" },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL("/?open=notes", self.location.origin).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      try {
        const navigated = await client.navigate(target);
        if (navigated) { await navigated.focus(); return; }
      } catch { continue; }
    }
    await self.clients.openWindow(target);
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/backend/")) return;
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) return;

  if (request.mode === "navigate" && APP_PATHS.has(url.pathname.replace(/\/$/, "") || "/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const network = fetch(request).then(async (response) => {
        if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
          await cache.put("/index.html", response.clone()).catch(() => {});
          return response;
        }
        throw new Error("App unavailable");
      });
      event.waitUntil(network.catch(() => {}));
      let timer;
      try {
        return await Promise.race([network, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Connection is slow")), 2500); })]);
      } catch {
        return await cache.match("/index.html") ?? new Response("<!doctype html><meta name='viewport' content='width=device-width, initial-scale=1'><title>Our Little World</title><body style='background:#fff0f3;color:#80465d;font:18px system-ui;padding:32px'><h1>A little connection is needed.</h1><p>Open this website once with a working connection or VPN to save it for offline visits.</p><button onclick='location.reload()'>Try again</button></body>", { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
      } finally { clearTimeout(timer); }
    })());
    return;
  }

  if (PRECACHE_URLS.includes(url.pathname) || url.pathname.startsWith("/assets/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
      return response;
    })());
  }
});
