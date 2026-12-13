/* 极简离线壳：缓存应用骨架，导航走 network-first（保证 ?host= 等动态参数不串），
   静态资源走 cache-first。不支持 Service Worker 的环境直接忽略本文件。 */
const CACHE = 'timer-hub-v2';
/* 拆分后 index.html 只引用这两个文件；必须一起预缓存，否则离线回退到新 HTML 时
   CSS/JS 走 cache-first 未命中 → 裸奔。新增静态资源时记得同步这里并 bump CACHE。 */
const SHELL = ['./', 'index.html', 'styles.css', 'app.js',
               'assets/favicon.svg', 'manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, cp); }).catch(function () {});
        return res;
      }).catch(function () { return caches.match('index.html'); })
    );
  } else {
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); }).catch(function () {});
          return res;
        }).catch(function () { return hit; });
      })
    );
  }
});
