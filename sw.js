/* Lets the page start with no Wi-Fi. Always tries the network first, so updates still show up. */
var CACHE = 'dad-v1';
var FILES = ['./', 'css/style.css', 'icons/icon-180.png', 'photos/s2k-hd.jpg', 'photos/fl5-hd.jpg', 'photos/Nsx-hd.jpg',
  'js/config.js', 'js/core.js', 'js/weather.js', 'js/garage.js',
  'js/nowplaying.js', 'js/lightpaint.js', 'js/intro.js', 'js/settings.js', 'js/main.js'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf(self.registration.scope) !== 0) { return; }
  var network = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
    if (res.ok) {
      var copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req.url, copy); }));
    }
    return res;
  });
  var slow = new Promise(function (resolve) { setTimeout(resolve, 5000); });
  function cached() { return caches.match(req.url, { ignoreSearch: true }); }
  /* Wi-Fi that is connected but dead can hang for a minute, so fall back after 5 seconds. */
  e.respondWith(Promise.race([network, slow]).then(function (res) {
    return res || cached().then(function (hit) { return hit || network; });
  }, function () {
    return cached().then(function (hit) { return hit || Response.error(); });
  }));
});
