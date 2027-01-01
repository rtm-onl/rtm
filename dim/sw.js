/* Empty worker for /dim/ only: it keeps the offline worker of the main page away from this folder. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
