/* rtm.onl offline worker. The page itself always comes from the network first, so a new release shows up on the next visit;
   the saved copy is used only when the network is gone or too slow. The list of people is never stored here:
   it lives in the browser's own storage and in the account. */
var VERSION = '202612150802';
var CACHE = 'rtm-' + VERSION;
var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
var CORE = ['./', 'cloud.js?v=' + VERSION, 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'fonts/fixel-var.woff2'];
var LIBS = ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js', 'firebase-app-check-compat.js'].map(function (f) { return SDK + f; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE).then(function () {
      return Promise.all(LIBS.map(function (u) {
        return fetch(u, { mode: 'no-cors' }).then(function (r) { return c.put(u, r); }).catch(function () {});
      }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('rtm-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromNetworkFirst(req, key) {
  return caches.open(CACHE).then(function (c) {
    var net = fetch(req).then(function (r) { if (r && r.ok) c.put(key, r.clone()); return r; });
    var slow = new Promise(function (ok) { setTimeout(ok, 4000); }).then(function () { return c.match(key); });
    return Promise.race([net.catch(function () { return c.match(key); }), slow.then(function (hit) { return hit || net; })])
      .then(function (r) { return r || net; });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === location.origin && (url.pathname === '/' || url.pathname === '/index.html')) {
    e.respondWith(fromNetworkFirst(req, './'));
    return;
  }
  if (url.origin === location.origin || req.url.indexOf(SDK) === 0) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; });
        return hit || net;
      });
    }));
  }
});
