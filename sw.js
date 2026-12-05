/* 童樂港灣 PWA Service Worker (GitHub Pages + iOS Safari Standalone 優化版)
 * 策略：
 * 1. 所有路徑使用相對路徑 './'，完美兼容 https://<user>.github.io/<repo>/ 子路徑。
 * 2. HTML 導航採用 Network-First（連線時優先取最新版本，離線才讀快取），
 *    徹底解決 iOS 主畫面 App 沒有重新整理掣而「卡死舊版」的痛點。
 * 3. 靜態資源採用 Stale-While-Revalidate，地鐵無訊號時依然秒開。
 */
const CACHE_NAME = "hk-kids-play-v5.0.0";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./data.js",
  "./extras.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/favicon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // HTML 頁面：Network-First（避免 iOS 主畫面 App 卡在舊版）
  if (req.mode === "navigate" || req.destination === "document") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          }
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  // CSS / JS / Icons：Stale-While-Revalidate（秒開 + 背景更新）
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
