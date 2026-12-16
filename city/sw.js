/**
 * 本文件设计部署在 /city/sw.js，作用域为 /city/。
 *
 * v758 缓存口径（主人令：第一次下载全部资源，以后直接秒进；
 * 更新只下变化、不重下）：
 * - 缓存名冻结为 modu-city-v662-r5，永不随版本改名——改名＝
 *   旧缓存整仓失效、全量重下。名字里的 v662 只是历史字样，
 *   不代表版本，任何版本都不许改这个字符串。
 * - activate 绝不清任何缓存（旧版会删其他 modu-city-* 缓存，
 *   版本更新即连带清仓，是「每次进游戏都要加载那么长时间」
 *   的来源之一）。
 * - 带内容哈希的静态资产（文件名 -<8 位哈希>.扩展名，构建
 *   产物与 GLB/贴图同口径）cache-first：内容变哈希必变、
 *   URL 必变，命中即零网络直接用，跨版本保留。
 * - 无哈希的同源文件 network-first：在线取新版并回写缓存，
 *   断网回落已缓存副本——更新能生效、离线也能进。
 * - 首屏 HTML（navigate）不缓存，恒取最新版入口。
 * - 跨源请求（CDN 大文件）不拦截：RM 按内容 sha256 键控的
 *   Cache Storage（city-unbound-assets-v1）是那一层的唯一
 *   口径，SW 不重复存一份占配额。
 */

const CACHE_NAME = "modu-city-v662-r5";

/* 带哈希静态资产：-<8 位以上字母数字>.<扩展名> 结尾
 * （如 main-a1b2c3d4.js、b1_123_step6-x4chbbet.glb）。 */
const HASHED_ASSET_RE = /-[a-z0-9]{8,}\.[a-z0-9]+$/i;

self.addEventListener("install", function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
  /* 只接管页面，绝不清缓存：已缓存全量跨版本保留。 */
  event.waitUntil(self.clients.claim());
});

function putInCache(cache, request, response) {
  if (response && response.status === 200) {
    return cache.put(request, response.clone()).catch(function () {
      return undefined;
    });
  }
  return Promise.resolve(undefined);
}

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

  const hashed = HASHED_ASSET_RE.test(requestUrl.pathname);

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      if (hashed) {
        /* cache-first：命中零网络；未命中下载并落缓存，
         * 以后每次直接用（更新只下哈希变了的新件）。 */
        return cache.match(request).then(function (cachedResponse) {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request).then(function (networkResponse) {
            return putInCache(cache, request, networkResponse).then(function () {
              return networkResponse;
            });
          });
        });
      }
      /* network-first：在线取最新并回写；断网/失败回落缓存，
       * 缓存也没有才把网络错误抛回页面。 */
      return fetch(request)
        .then(function (networkResponse) {
          return putInCache(cache, request, networkResponse).then(function () {
            return networkResponse;
          });
        })
        .catch(function (error) {
          return cache.match(request).then(function (cachedFallback) {
            if (cachedFallback) {
              return cachedFallback;
            }
            throw error;
          });
        });
    })
  );
});
