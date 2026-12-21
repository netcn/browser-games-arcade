/* ============================================================
   游戏厅 Service Worker（game/ 子站）
   —— 缓存版本与 ASSET_VER 由构建器注入（tools/build_sw.py 读
      core/sites.json version；改版本只改 sites.json，本文件不再手升）
   —— 策略：HTML 导航 network-first（离线回退缓存）；
           静态资源（JS/CSS/字体/图片）cache-first
   —— 预缓存：2D 首页 + 全部游戏页（由 games.js 推导）+ 子站 assets 核心
   版本号约定：全站所有本地 js/css/woff2 只用 ASSET_VER 一个值；
   唯一真源 = core/sites.json 的 version（normalize_pages.py 已改读它）。
   ============================================================ */
var CACHE = 'arcade-hall-20261221a2';
var ASSET_VER = '20261221a2';

/* 各游戏目录内的额外脚本（非 <id>.js / <id>-i18n.js），
   需与 index.html 中同版本号一起预缓存 */
var EXTRA_SCRIPTS = {
  nonogram: ['nonogram-core.js', 'nonogram-puzzles.js'],
  bridge: ['bridge-physics.js'],
  roperescue: ['roperescue-levels.js', 'roperescue-physics.js']
};

/* 核心资源（相对子站根） */
var CORE = [
  './',
  './index.html',
  './offline.html',
  './games.js?v=' + ASSET_VER,
  './manifest.webmanifest',
  /* 内页：2 层 bundle（6 层已合并）；首页 / 404 仍用下面三个源文件 */
  './assets/css/game-core.css?v=' + ASSET_VER,
  './assets/css/game-ui.css?v=' + ASSET_VER,
  './assets/css/menu-vignette.css?v=' + ASSET_VER,
  './assets/css/theme.css?v=' + ASSET_VER,
  './assets/js/family-bridge.js?v=' + ASSET_VER,
  './assets/fonts/fusion-pixel-site.woff2?v=' + ASSET_VER,
  './assets/fonts/press-start-2p.woff2?v=' + ASSET_VER,
  './assets/js/core/storage.js?v=' + ASSET_VER,
  './assets/js/core/input.js?v=' + ASSET_VER,
  './assets/js/core/loop.js?v=' + ASSET_VER,
  './assets/js/core/i18n.js?v=' + ASSET_VER,
  './assets/js/core/i18n-dict.js?v=' + ASSET_VER,
  './assets/js/core/i18n-extra.js?v=' + ASSET_VER,
  './assets/js/core/i18n-live.js?v=' + ASSET_VER,
  './assets/js/core/extras.js?v=' + ASSET_VER,
  './assets/js/shell.js?v=' + ASSET_VER,
  './assets/js/pwa.js?v=' + ASSET_VER,
  './assets/js/menu-vignette.js?v=' + ASSET_VER,
  /* 32 款游戏共用的画布工具库（与游戏页同版本号） */
  './games/_shared/kit.js?v=' + ASSET_VER,
  './games/_shared/pipegen.js?v=' + ASSET_VER,
  /* 2026-11-06 蘑菇品牌资产 + 家族壳层，离线也要完整 */
  './favicon.ico',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/og-share.png',
  './shell/mk-game.png',
  './shell/netcn-shell.css?v=' + ASSET_VER,
  './shell/netcn-ui.css?v=' + ASSET_VER,
  './shell/shell.js?v=' + ASSET_VER,
];

/* 44 款游戏页 + 各自三件套（注册表在 sw.js 同级：./games.js）
   Service Worker 不允许同步 XHR，改为安装期 fetch 注册表后解析。
   （旧实现用 sync XHR 会抛异常，导致游戏页从未进入预缓存。） */
function buildGamePages() {
  return fetch('./games.js?v=' + ASSET_VER, { cache: 'reload' }).then(function (res) {
    if (!res || !res.ok) return [];
    return res.text();
  }).then(function (text) {
    var list = [];
    var re = /\bid:\s*'([^']+)'/g, m;
    while ((m = re.exec(text)) !== null) {
      var id = m[1];
      list.push('./games/' + id + '/');
      /* 首页/2D 回退实际跳转的是 id/index.html，必须缓存该精确 URL */
      list.push('./games/' + id + '/index.html');
      list.push('./games/' + id + '/' + id + '.js?v=' + ASSET_VER);
      list.push('./games/' + id + '/' + id + '-i18n.js?v=' + ASSET_VER);
      var extras = EXTRA_SCRIPTS[id];
      if (extras) {
        for (var j = 0; j < extras.length; j++) {
          list.push('./games/' + id + '/' + extras[j] + '?v=' + ASSET_VER);
        }
      }
    }
    return list;
  }).catch(function () { return []; });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return Promise.allSettled(CORE.map(function (u) {
          return fetch(u, { cache: 'reload' }).then(function (res) {
            if (res && res.ok) return cache.put(u, res);
          }).catch(function () {});
        })).then(function () {
          return buildGamePages().then(function (list) {
            if (!list.length) return;
            /* 分块写入：个别资源失败不拖垮全部游戏页预缓存 */
            var chunks = [];
            for (var i = 0; i < list.length; i += 24) chunks.push(list.slice(i, i + 24));
            return chunks.reduce(function (p, chunk) {
              return p.then(function () {
                return cache.addAll(chunk).catch(function () { /* 单块失败不阻断安装 */ });
              });
            }, Promise.resolve());
          });
        });
      })
      .then(function () { if (self.skipWaiting) self.skipWaiting(); })
      .catch(function (err) { console.warn('[SW] 预缓存失败：', err); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING' && self.skipWaiting) self.skipWaiting();
});

function putInCache(request, response) {
  if (request.method !== 'GET' || !response || response.status !== 200) return;
  var copy = response.clone();
  caches.open(CACHE).then(function (c) { c.put(request, copy); }).catch(function () {});
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 导航请求：network-first，离线回退当前版本缓存 */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        putInCache(req, res);
        return res;
      }).catch(function () {
        return caches.open(CACHE).then(function (cache) {
          return cache.match(req).then(function (hit) {
            return hit || cache.match('./offline.html').then(function (off) {
              return off || cache.match('./index.html');
            });
          });
        });
      })
    );
    return;
  }

  /* 家族壳层 + 桥接资源：network-first。cache-first 会把旧 shell.js 锁死，
     导致明暗/中英按钮点了没反应；离线时才回退当前版本缓存（忽略版本号）。 */
  if (url.pathname.indexOf('/shell/') >= 0 ||
      /family-(bridge|ui)\.(css|js)$/.test(url.pathname) ||
      /netcn-ui\.css$/.test(url.pathname) ||
      /game-(core|ui)\.css$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then(function (res) { putInCache(req, res); return res; })
        .catch(function () {
          return caches.open(CACHE).then(function (cache) { return cache.match(req, { ignoreSearch: true }); });
        })
    );
    return;
  }

  /* 静态资源：当前版本缓存优先 + 后台更新 */
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { putInCache(req, res); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    })
  );
});
