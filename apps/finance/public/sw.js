/* RRich service worker: precache the app shell; runtime-cache hashed assets
   cache-first; navigations fall back to the cached shell offline.
   Bump RRICH_VERSION in lockstep with package.json on every release. */
var RRICH_VERSION = '0.1.0';
var SHELL_CACHE = 'rrich-shell-' + RRICH_VERSION;
var ASSET_CACHE = 'rrich-assets-' + RRICH_VERSION;
var SHELL_URLS = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return cache.addAll(SHELL_URLS).catch(function () { return undefined; });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf('rrich-') === 0 && k !== SHELL_CACHE && k !== ASSET_CACHE) return caches.delete(k);
        return undefined;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(SHELL_CACHE).then(function (cache) { cache.put('./index.html', copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true });
      })
    );
    return;
  }

  if (/\.(js|css|svg|png|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(ASSET_CACHE).then(function (cache) { cache.put(req, copy); });
          return res;
        });
      })
    );
  }
});
