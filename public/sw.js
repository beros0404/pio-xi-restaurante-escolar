const CACHE = "pio-v1";
self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate") {
    if (url.pathname !== "/ingreso/registrar") return;
    e.respondWith(
      fetch(request).then(async (res) => {
        if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(url.pathname, res.clone());
        return res;
      }).catch(async () => (await caches.match(url.pathname)) ?? Response.error()),
    );
  } else if (/^\/(_next\/(static|image)|escudo|icon)/.test(url.pathname)) {
    e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then(async (res) => {
      if (res.ok) await (await caches.open(CACHE)).put(request, res.clone());
      return res;
    })));
  }
});
