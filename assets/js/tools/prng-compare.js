/* 随机数对照 / 可复现：多种 PRNG 同种子对比，浮点与区间整数 */
GK.registerTool('prng-compare', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var last = null;
  var ALGS = ['mulberry32', 'xorshift32', 'LCG 1664525', 'Lua 5.4 xoshiro256**', '53 位浮点 (x>>11)', 'C# Random (.NET Framework)'];
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">对照参数 <small>PRNG COMPARISON · REPRODUCIBLE</small><span class="ph-r"><span class="pill acc" id="prPill">等待生成</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:190px;margin:0"><span>种子 <em>数字或任意字符串</em></span><input type="text" id="prSeed" class="mono" value="12345"></label>
        <label class="f" style="width:110px;margin:0"><span>生成个数 <em>1 ~ 200</em></span><input type="number" id="prCount" min="1" max="200" step="1" value="12"></label>
        <label class="f" style="width:110px;margin:0"><span>区间最小 <em>整数</em></span><input type="number" id="prMin" step="1" value="1"></label>
        <label class="f" style="width:110px;margin:0"><span>区间最大 <em>整数</em></span><input type="number" id="prMax" step="1" value="100"></label>
        <button class="btn sm primary" id="prRun">生成对照</button>
        <button class="btn sm ghost" id="prCsv">导出 CSV</button>
        <button class="btn sm primary" id="prJson">导出 JSON</button>
      </div>
      <div class="out" id="prInfo" style="margin-top:10px;font-size:12px;line-height:1.8">同一个种子下，不同随机数算法产生的序列完全不同；同一个算法 + 同样参数，每次生成的结果完全一致。用于复现抽卡 / 掉落争议、对比不同引擎随机数的分布和手感。</div>
      <div class="hint" style="margin-top:6px">种子处理：纯数字直接作为种子；其他字符串用 FNV-1a 32 位哈希作为 32 位算法种子，Lua 5.4 用 FNV-1a 64 位哈希并按官方 math.randomseed 的 xoshiro256** 初始化（state[0]=种子、state[1]=0xff、预热 16 次）。C# Random 按 .NET Framework 的 Knuth 减法算法还原，Next(min,max) = floor(Sample() × 区间长度)。</div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">浮点输出 [0, 1) <small>RAW FLOATS</small></div>
    <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0"><table class="tbl" id="prFloatTbl"><thead><tr><th>#</th>${ALGS.map(function (a) { return '<th class="num">' + GK.esc(a) + '</th>'; }).join('')}</tr></thead><tbody id="prFloatBody"><tr><td colspan="7" style="color:var(--dim)">点“生成对照”</td></tr></tbody></table></div></div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">区间整数 <small>INTEGER IN RANGE</small><span class="ph-r"><span class="pill" id="prRangePill">—</span></span></div>
      <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>#</th>${ALGS.map(function (a) { return '<th class="num">' + GK.esc(a.split(' ')[0]) + '</th>'; }).join('')}</tr></thead><tbody id="prIntBody"><tr><td colspan="7" style="color:var(--dim)">点“生成对照”</td></tr></tbody></table></div></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">统计 <small>STATS</small></div>
      <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>算法</th><th class="num">均值</th><th class="num">最小</th><th class="num">最大</th><th class="num">落入极值次数</th></tr></thead><tbody id="prStats"><tr><td colspan="5" style="color:var(--dim)">点“生成对照”</td></tr></tbody></table></div></div>
    </div>
  </div>`;

  function seed32(str) { str = String(str).trim(); if (/^\d+$/.test(str)) { var n = Number(str); if (isFinite(n)) { var u = BigInt(str) & 0xFFFFFFFFn; return Number(u) >>> 0; } } return GK.strHash(str) >>> 0; }
  function seed64(str) { str = String(str).trim(); if (/^\d+$/.test(str)) return BigInt(str) & 0xFFFFFFFFFFFFFFFFn; return GK.strHash64(str) & 0xFFFFFFFFFFFFFFFFn; }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function xorshift32(seed) { var x = seed >>> 0; if (!x) x = 0x9E3779B9; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; }; }
  function lcg32(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s; }; }
  function luaXoshiro(seed64v) {
    var M = (1n << 64n) - 1n, s0 = seed64v & M, s1 = 0xffn, s2 = 0n, s3 = 0n;
    function rotl(x, k) { return ((x << k) | (x >> (64n - k))) & M; }
    function next() { var result = (rotl((s1 * 5n) & M, 7n) * 9n) & M; var t = (s1 << 17n) & M; s2 ^= s0; s3 ^= s1; s1 ^= s2; s0 ^= s3; s2 ^= t; s3 = rotl(s3, 45n); return result; }
    for (var i = 0; i < 16; i++) next();
    return function () { return Number(next() >> 11n) / 9007199254740992; };
  }
  function float53(seed) { var xs = xorshift32(seed); return function () { var hi = xs(), lo = xs(); return ((hi >>> 5) * 67108864 + (lo >>> 6)) / 9007199254740992; }; }
  function csharpRandom(seed32v) {
    var MBIG = 2147483647, MSEED = 161803398;
    var seed = (seed32v | 0); if (seed === -2147483648) seed = 2147483647;
    var sa = new Array(56), mj = MSEED - Math.abs(seed), mk = 1;
    sa[55] = mj;
    for (var i = 1; i < 55; i++) { var ii = (21 * i) % 55; sa[ii] = mk; mk = mj - mk; if (mk < 0) mk += MBIG; mj = sa[ii]; }
    for (var k = 1; k < 5; k++) for (var j = 1; j < 56; j++) { sa[j] -= sa[1 + (j + 30) % 55]; if (sa[j] < 0) sa[j] += MBIG; }
    var inext = 0, inextp = 21;
    function nextRaw() { if (++inext >= 56) inext = 1; if (++inextp >= 56) inextp = 1; var ret = sa[inext] - sa[inextp]; if (ret === MBIG) ret--; if (ret < 0) ret += MBIG; sa[inext] = ret; return ret; }
    return function () { return nextRaw() / MBIG; };
  }
  function run() {
    var seedStr = $('#prSeed').value.trim() || '0';
    var count = Math.max(1, Math.min(200, parseInt($('#prCount').value, 10) || 12));
    var min = parseInt($('#prMin').value, 10), max = parseInt($('#prMax').value, 10);
    if (!isFinite(min) || !isFinite(max)) { GK.toast('区间上下限必须是整数', 'err'); return; }
    if (max <= min) { GK.toast('区间最大值必须大于最小值', 'err'); return; }
    var s32 = seed32(seedStr), s64 = seed64(seedStr), range = max - min + 1;
    var gens = [mulberry32(s32), (function () { var x = xorshift32(s32); return function () { return x() / 4294967296; }; })(), (function () { var l = lcg32(s32); return function () { return l() / 4294967296; }; })(), luaXoshiro(s64), float53(s32), csharpRandom(s32)];
    var floats = ALGS.map(function () { return []; }), ints = ALGS.map(function () { return []; });
    for (var i = 0; i < count; i++) for (var a = 0; a < ALGS.length; a++) {
      var f = gens[a](); if (!(f >= 0 && f < 1)) f = 0;
      floats[a].push(f); var iv = Math.floor(f * range) + min; if (iv > max) iv = max; ints[a].push(iv);
    }
    last = { seed: seedStr, s32: s32, s64: s64, count: count, min: min, max: max, floats: floats, ints: ints };
    render();
  }
  function render() {
    if (!last) return; var L = last;
    $('#prPill').textContent = L.count + ' 个值 · 种子 ' + L.seed;
    $('#prInfo').innerHTML = '种子解析：32 位算法使用 <b class="mono">0x' + L.s32.toString(16).toUpperCase().padStart(8, '0') + '</b>（' + L.s32 + '）；Lua 5.4 使用 64 位 <b class="mono">0x' + L.s64.toString(16).toUpperCase().padStart(16, '0') + '</b>。<br>同一个种子下，不同算法的序列完全不同是正常现象；复现时请保持“种子 + 生成个数 + 区间”完全一致，并记下算法名称。';
    $('#prFloatBody').innerHTML = Array.from({ length: L.count }, function (_, i) {
      return '<tr><td class="mono">' + (i + 1) + '</td>' + L.floats.map(function (arr) { return '<td class="num mono">' + arr[i].toFixed(6) + '</td>'; }).join('') + '</tr>';
    }).join('');
    $('#prRangePill').textContent = '[' + L.min + ', ' + L.max + '] · ' + L.count + ' 个';
    $('#prIntBody').innerHTML = Array.from({ length: L.count }, function (_, i) {
      return '<tr><td class="mono">' + (i + 1) + '</td>' + L.ints.map(function (arr) { return '<td class="num mono">' + arr[i] + '</td>'; }).join('') + '</tr>';
    }).join('');
    $('#prStats').innerHTML = ALGS.map(function (name, a) {
      var arr = L.floats[a], mean = arr.reduce(function (s, v) { return s + v; }, 0) / arr.length;
      var mn = Math.min.apply(null, arr), mx = Math.max.apply(null, arr), ext = arr.filter(function (v) { return v < 0.01 || v > 0.99; }).length;
      return '<tr><td>' + GK.esc(name) + '</td><td class="num mono">' + mean.toFixed(4) + '</td><td class="num mono">' + mn.toFixed(6) + '</td><td class="num mono">' + mx.toFixed(6) + '</td><td class="num">' + ext + '</td></tr>';
    }).join('');
  }
  function exportRows() { var L = last, rows = [['index'].concat(ALGS.map(function (a) { return a + ' (float)'; }), ALGS.map(function (a) { return a + ' (int)'; }))]; for (var i = 0; i < L.count; i++) rows.push([i + 1].concat(L.floats.map(function (arr) { return arr[i].toFixed(9); }), L.ints.map(function (arr) { return arr[i]; }))); return rows; }
  $('#prRun').onclick = run;
  $('#prCsv').onclick = function () { if (!last) { GK.toast('先生成对照', 'err'); return; } GK.download('prng-compare-seed' + last.s32 + '.csv', '\uFEFF' + GK.csvEncode(exportRows()), 'text/csv;charset=utf-8'); };
  $('#prJson').onclick = function () {
    if (!last) { GK.toast('先生成对照', 'err'); return; }
    var out = { seed: last.seed, seed32: last.s32, seed64: '0x' + last.s64.toString(16), count: last.count, range: [last.min, last.max], algorithms: ALGS.map(function (name, a) { return { name: name, floats: last.floats[a], integers: last.ints[a] }; }) };
    GK.download('prng-compare-seed' + last.s32 + '.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  };
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 300);
  ['#prSeed', '#prCount', '#prMin', '#prMax'].forEach(function (s) { $(s).addEventListener('input', deb); });
  run();
});