/* ============================================================
 * 我的课表 Service Worker
 * 策略：安装时预缓存页面与图标；请求优先走缓存（Cache First），
 *       缓存未命中时请求网络并把成功的同源 GET 响应放入缓存。
 * ============================================================ */

/* 版本号：每次发布页面内容变更后必须递增（v2/v3/…），
 * 浏览器检测到 sw.js 变化会重新安装并清掉旧缓存，用户才能拿到新版页面 */
var CACHE_NAME = 'my-timetable-v3';

/* 需要在安装阶段预缓存的静态资源 */
var ASSETS = [
  './',                    // 根路径（等同 index.html）
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

/* 安装：预缓存所有静态资源，完成后立即激活 */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* 激活：清理旧版本缓存，接管所有页面 */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) {
          return k !== CACHE_NAME;
        }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* 请求拦截：优先走缓存，未命中再请求网络 */
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;   // 命中缓存：直接返回

      /* 未命中：请求网络 */
      return fetch(event.request).then(function (response) {
        /* 只缓存同源且成功的 GET 响应 */
        if (response.ok && new URL(event.request.url).origin === self.location.origin) {
          var clone = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, clone);
          });
        }
        return response;
      }).catch(function () {
        /* 完全离线且无缓存时，回退到缓存的首页 */
        return caches.match('./index.html');
      });
    })
  );
});