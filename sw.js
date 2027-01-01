/* Dev Toolbox v4.1 Service Worker：预缓存核心文件、全部工具脚本与 74 个静态入口页，断网也能直接打开工具页 */
const VERSION = 'dev-toolbox-v4.1-8';
const PAGES_CACHE = 'dev-toolbox-pages-v4.1-8';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/css/app.css',
  './assets/js/core.js',
  './assets/js/registry.js',
  './assets/js/ui.js',
  './assets/js/tools/tile-unit.js',
  './assets/js/tools/fps-time.js',
  './assets/js/tools/aspect-scale.js',
  './assets/js/tools/random-gen.js',
  './assets/js/tools/loot-sim.js',
  './assets/js/tools/growth-curve.js',
  './assets/js/tools/battle-sim.js',
  './assets/js/tools/distribution-view.js',
  './assets/js/tools/tilemap-grid.js',
  './assets/js/tools/grid-range.js',
  './assets/js/tools/json-tool.js',
  './assets/js/tools/base64.js',
  './assets/js/tools/timestamp.js',
  './assets/js/tools/text-clean.js',
  './assets/js/tools/csv-json.js',
  './assets/js/tools/prefix-suffix.js',
  './assets/js/tools/lua-fmt.js',
  './assets/js/tools/regex-tester.js',
  './assets/js/tools/hash-gen.js',
  './assets/js/tools/color-convert.js',
  './assets/js/tools/palette-gen.js',
  './assets/js/tools/sprite-frame.js',
  './assets/js/tools/anim-duration.js',
  './assets/js/tools/contrast-check.js',
  './assets/js/tools/gradient-gen.js',
  './assets/js/tools/char-count.js',
  './assets/js/tools/random-draw.js',
  './assets/js/tools/batch-id.js',
  './assets/js/tools/dialog-wrap.js',
  './assets/js/tools/timeline-debug.js',
  './assets/js/tools/config-validate.js',
  './assets/js/tools/noise-terrain.js',
  './assets/js/tools/audio-toolbox.js',
  './assets/js/tools/atlas-pack.js',
  './assets/js/tools/level-editor.js',
  './assets/js/tools/dialogue-editor.js',
  './assets/js/tools/localization.js',
  './assets/js/tools/save-tool.js',
  './assets/js/tools/chat-filter.js',
  './assets/js/tools/enhance-sim.js',
  './assets/js/tools/economy-sim.js',
  './assets/js/tools/stat-table.js',
  './assets/js/tools/jump-physics.js',
  './assets/js/tools/mobile-layout.js',
  './assets/js/tools/nine-slice.js',
  './assets/js/tools/dungeon-gen.js',
  './assets/js/tools/pathfind-view.js',
  './assets/js/tools/font-tool.js',
  './assets/js/tools/prng-compare.js',
  './assets/js/tools/packet-parser.js',
  './assets/js/tools/build-size.js',
  './assets/js/tools/dps-sim.js',
  './assets/js/tools/keymap.js',
  './assets/js/tools/frame-budget.js',
  './assets/js/tools/name-gen.js',
  './assets/js/tools/project-workspace.js',
  './assets/js/tools/ai-state.js',
  './assets/js/tools/recipe-tree.js',
  './assets/js/tools/quest-table.js',
  './assets/js/tools/net-estimate.js',
  './assets/js/tools/log-analyzer.js',
  './assets/js/tools/image-batch.js',
  './assets/js/tools/spawn-sim.js',
  './assets/js/tools/stamina-calc.js',
  './assets/js/tools/test-cases.js',
  './assets/js/tools/item-table.js',
  './assets/js/tools/release-check.js',
  './fav/',
  './cat/calc/',
  './cat/text/',
  './cat/art/',
  './cat/map/',
  './cat/dev/',
  './cat/proj/',
  './tool/tile-unit/',
  './tool/fps-time/',
  './tool/aspect-scale/',
  './tool/random-gen/',
  './tool/loot-sim/',
  './tool/growth-curve/',
  './tool/battle-sim/',
  './tool/distribution-view/',
  './tool/tilemap-grid/',
  './tool/grid-range/',
  './tool/json-tool/',
  './tool/base64/',
  './tool/timestamp/',
  './tool/text-clean/',
  './tool/csv-json/',
  './tool/prefix-suffix/',
  './tool/lua-fmt/',
  './tool/regex-tester/',
  './tool/hash-gen/',
  './tool/color-convert/',
  './tool/palette-gen/',
  './tool/sprite-frame/',
  './tool/anim-duration/',
  './tool/contrast-check/',
  './tool/gradient-gen/',
  './tool/char-count/',
  './tool/random-draw/',
  './tool/batch-id/',
  './tool/dialog-wrap/',
  './tool/timeline-debug/',
  './tool/config-validate/',
  './tool/noise-terrain/',
  './tool/audio-toolbox/',
  './tool/atlas-pack/',
  './tool/level-editor/',
  './tool/dialogue-editor/',
  './tool/localization/',
  './tool/save-tool/',
  './tool/chat-filter/',
  './tool/enhance-sim/',
  './tool/economy-sim/',
  './tool/stat-table/',
  './tool/jump-physics/',
  './tool/mobile-layout/',
  './tool/nine-slice/',
  './tool/dungeon-gen/',
  './tool/pathfind-view/',
  './tool/font-tool/',
  './tool/prng-compare/',
  './tool/packet-parser/',
  './tool/build-size/',
  './tool/dps-sim/',
  './tool/keymap/',
  './tool/frame-budget/',
  './tool/name-gen/',
  './tool/project-workspace/',
  './tool/ai-state/',
  './tool/recipe-tree/',
  './tool/quest-table/',
  './tool/net-estimate/',
  './tool/log-analyzer/',
  './tool/image-batch/',
  './tool/spawn-sim/',
  './tool/stamina-calc/',
  './tool/test-cases/',
  './tool/item-table/',
  './tool/release-check/'
];

/* 预缓存分两批、分别放在两个 Cache 里：
   1) VERSION 缓存核心文件与 67 个工具脚本（77 项），install 立即完成并激活，工具脚本命中不受静态页缓存写入影响；
   2) PAGES_CACHE 由页面空闲后的消息触发，后台补齐 74 个静态入口页（/tool/*、/cat/*、/fav/），供离线直达；
      即使还没缓存完，离线导航兜底也会把首页 <base> 改写成站点根目录，离线打开 /tool/<id>/ 一样可用。 */
var PAGE_PREFIX = /^\.\/(tool|cat|fav)\//;
var CORE_PRECACHE = PRECACHE.filter(function (u) { return !PAGE_PREFIX.test(u); });
var PAGE_PRECACHE = PRECACHE.filter(function (u) { return PAGE_PREFIX.test(u); });

function precacheLimited(cache, urls, limit, gap) {
  var i = 0;
  function next() {
    var u = urls[i++];
    if (!u) return Promise.resolve();
    return cache.add(new Request(u, { cache: 'reload' }))
      .catch(function () {})
      .then(function () { return new Promise(function (r) { setTimeout(r, gap || 0); }); })
      .then(next);
  }
  var workers = [];
  for (var k = 0; k < limit; k++) workers.push(next());
  return Promise.all(workers);
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return Promise.all(CORE_PRECACHE.map(function (u) {
        return cache.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'precache-pages') return;
  e.waitUntil(
    caches.open(PAGES_CACHE).then(function (cache) {
      return Promise.all(PAGE_PRECACHE.map(function (u) {
        return cache.match(u).then(function (hit) { return hit ? null : u; });
      })).then(function (arr) {
        var missing = arr.filter(Boolean);
        if (!missing.length) return;
        return precacheLimited(cache, missing, 2, 10);
      });
    }).catch(function () {})
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== PAGES_CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async function () {
    var cache = await caches.open(VERSION);
    var cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      var res = await fetch(req);
      // 导航页（HTML）不进核心缓存，避免与静态入口页缓存写入互相拖慢；需要时由 PAGES_CACHE / 回退提供
      if (res && res.ok && res.type === 'basic' && req.mode !== 'navigate') cache.put(req, res.clone()).catch(function () {});
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        // 离线导航：先看后台缓存好的静态入口页，再回退首页缓存
        try {
          var pageCache = await caches.open(PAGES_CACHE);
          var pageHit = await pageCache.match(req, { ignoreSearch: true });
          if (pageHit) return pageHit;
        } catch (e) {}
        var fb = await cache.match('./index.html');
        if (fb) {
          // 未缓存的深层路径（例如部署后新增的入口或分享链接）回退到首页时，把 <base href="./"> 改写成站点根目录，
          // 否则在 /tool/xxx/ 下相对 assets 会解析到 /tool/xxx/assets/ 而打不开。
          try {
            var scopePath = new URL(self.registration.scope).pathname;
            var reqPath = new URL(req.url).pathname;
            if (reqPath === scopePath || reqPath === scopePath + 'index.html') return fb;
            var html = await fb.text();
            html = html.replace(/<base href="[^"]*">/, '<base href="' + scopePath + '">');
            return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          } catch (e) { return fb; }
        }
      }
      return new Response('当前处于离线状态，且该资源尚未缓存。请联网打开一次后再试。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
