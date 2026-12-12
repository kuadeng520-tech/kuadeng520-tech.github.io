/**
 * 本文件设计部署在 /city/sw.js，作用域为 /city/。
 * 缓存只加速二次访问的同源静态资源；首屏 HTML 不缓存，也不做不断网承诺。
 * 所谓“断网也能玩”不成立——首次访问仍需联网，离线只能命中已缓存过的资源。
 */

const CACHE_NAME = "modu-city-v662-r5";

self.addEventListener("install", function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then(function (cacheNames) {
        return Promise.all(
          cacheNames.map(function (cacheName) {
            if (cacheName.indexOf("modu-city-") === 0 && cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
            return Promise.resolve(false);
          })
        );
      })
    ])
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(request.url);

  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(request).then(function (cachedResponse) {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request)
          .then(function (networkResponse) {
            if (networkResponse && networkResponse.ok) {
              const responseClone = networkResponse.clone();

              return cache
                .put(request, responseClone)
                .then(function () {
                  return networkResponse;
                })
                .catch(function () {
                  return networkResponse;
                });
            }

            return networkResponse;
          })
          .catch(function (error) {
            return cache.match(request).then(function (cachedFallback) {
              if (cachedFallback) {
                return cachedFallback;
              }
              throw error;
            });
          });
      });
    })
  );
});
