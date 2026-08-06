"use strict";

var CACHE_VERSION = "biblioteca-unitropico-v18-fluid-layout";
var STATIC_CACHE = CACHE_VERSION + "-static";
var PAGES_CACHE = CACHE_VERSION + "-paginas";

var STATIC_ASSETS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/library-storage.js",
  "./js/digital-books.js",
  "./js/books.js",
  "./js/library-circulation.js",
  "./js/script.js",
  "./js/tutorias.js",
  "./js/pdf-libros-precargados.js",
  "./js/pdf-book-viewer.js",
  "./js/vendor/page-flip/page-flip.browser.js",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(function (cache) {
      return cache.addAll(STATIC_ASSETS).catch(function () {
        /* si algún asset falla (p.ej. ruta distinta), no se rompe la instalación */
      });
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key.indexOf(CACHE_VERSION) !== 0;
          })
          .map(function (key) {
            return caches.delete(key);
          }),
      );
    }),
  );
  self.clients.claim();
});

function esImagenDePagina(url) {
  return /-paginas\/[^/]+\.(webp|jpg|jpeg|png)$/i.test(url);
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = req.url;

  if (esImagenDePagina(url)) {
    event.respondWith(
      caches.open(PAGES_CACHE).then(function (cache) {
        return cache.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req)
            .then(function (res) {
              if (res && res.status === 200) cache.put(req, res.clone());
              return res;
            })
            .catch(function () {
              return cached;
            });
        });
      }),
    );
    return;
  }

  if (url.indexOf(self.location.origin) === 0) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var fetchPromise = fetch(req)
            .then(function (res) {
              if (res && res.status === 200) cache.put(req, res.clone());
              return res;
            })
            .catch(function () {
              return cached;
            });
          return cached || fetchPromise;
        });
      }),
    );
  }
});
