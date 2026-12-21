/* 台股看盤小幫手 Service Worker
   頁面／圖示：網路優先，離線才用快取（避免看到舊畫面）。
   data.json / quotes.json：一律走網路，抓不到才退回快取（避免舊報價蓋新報價）。 */
const CACHE = "stock-helper-shell-v1";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // 證交所等外部資料直接走網路
  const isManifest = /manifest\.json$/.test(url.pathname);
  const isData = /\.json$/.test(url.pathname) && !isManifest;

  if (isData) {
    // 報價檔：網路優先，成功就存一份當離線備援（用不含 ?v= 的固定 key，避免快取無限長大）
    event.respondWith((async () => {
      const key = new Request(url.origin + url.pathname);
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
        }
        return res;
      } catch (e) {
        const c = await caches.open(CACHE);
        return (await c.match(key)) || Response.error();
      }
    })());
    return;
  }

  // 殼層（頁面、圖示、manifest）：網路優先，順手更新快取
  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (e) {
      const c = await caches.open(CACHE);
      return (await c.match(req, { ignoreSearch: true })) || (await c.match("./index.html")) || Response.error();
    }
  })());
});
