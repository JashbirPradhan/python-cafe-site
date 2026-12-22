const CACHE_NAME = "python-cafe-shell-v3";
const APP_SHELL = [
    "/",
    "/index.html",
    "/menu.html",
    "/login.html",
    "/register.html",
    "/offline.html",
    "/style.css",
    "/script.js",
    "/auth.js",
    "/install.js",
    "/manifest.json",
    "/icon.svg"
];

const OPTIONAL_MEDIA = [
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600",
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600",
    "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600",
    "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600",
    "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600",
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600",
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600",
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600",
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600",
    "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600",
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600",
    "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600",
    "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1800",
    "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=700",
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=700",
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1100",
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1200",
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200"
];

self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll(APP_SHELL);
        await Promise.all(OPTIONAL_MEDIA.map(async url => {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 8000);

            try {
                const response = await fetch(url, { mode: "no-cors", signal: controller.signal });
                await cache.put(url, response);
            } catch {
                // Media is optional; the cached app shell must still install.
            } finally {
                clearTimeout(timeout);
            }
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.filter(name => name !== CACHE_NAME).map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(request.url);
    if (requestUrl.origin === self.location.origin && requestUrl.pathname.startsWith("/api/")) {
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request, { ignoreSearch: true });

        try {
            const response = await fetch(request);
            if (response.ok || response.type === "opaque") {
                await cache.put(request, response.clone());
            }
            return response;
        } catch {
            if (cached) {
                return cached;
            }

            if (request.mode === "navigate") {
                return cache.match("/offline.html");
            }

            return Response.error();
        }
    })());
});