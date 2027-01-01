/* 普通随机数生成器 v2 */
GK.registerTool('random-gen', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tpanel">
      <div class="tpanel-h">生成参数 <small>CONFIG</small></div>
      <div class="tpanel-b">
        <div class="g2">
          <label class="f"><span>最小值</span><input type="number" id="min" value="1" step="any"></label>
          <label class="f"><span>最大值</span><input type="number" id="max" value="100" step="any"></label>
        </div>
        <div class="g2">
          <label class="f"><span>生成数量 <em>1 ~ 100000</em></span><input type="number" id="count" value="10" min="1" max="100000" step="1"></label>
          <label class="f" id="decWrap"><span>小数位数</span><input type="number" id="dec" value="2" min="0" max="8" step="1"></label>
        </div>
        <div class="f"><span>随机数类型</span>
          <div class="seg" id="typeSeg" style="flex-wrap:wrap"><button data-t="int" class="on">整数</button><button data-t="float">浮点数</button><button data-t="normal">正态分布</button><button data-t="weighted">自定义权重</button></div>
        </div>
        <div class="g2">
          <label class="f"><span>步长（如 2 = 只取偶数倍数）</span><input type="number" id="step" value="1" min="0.000001" step="any"></label>
          <label class="f"><span>排除数字 <em>如 4, 7-9</em></span><input type="text" id="exclude" class="mono" placeholder="4, 13, 40-49" spellcheck="false"></label>
        </div>
        <div class="g2" id="normalWrap" style="display:none">
          <label class="f"><span>正态均值 μ</span><input type="number" id="mean" value="50" step="any"></label>
          <label class="f"><span>正态标准差 σ</span><input type="number" id="std" value="10" min="0.0001" step="any"></label>
        </div>
        <div class="f" id="weightedWrap" style="display:none">
          <span>权重列表（每行：值,权重；或 值:权重）</span>
          <textarea id="wlist" class="code" rows="4" spellcheck="false">1, 30
2, 20
3, 10
5, 5</textarea>
        </div>
        <div class="g2">
          <label class="f"><span>随机种子 <em>留空 = 加密随机；填了可复现</em></span><input type="text" id="seed" class="mono" placeholder="例如 demo-2026" spellcheck="false"></label>
          <label class="f"><span>结果排序</span><select id="sort"><option value="none">不排序（按生成顺序）</option><option value="asc">升序（小 → 大）</option><option value="desc">降序（大 → 小）</option></select></label>
        </div>
        <div class="g2">
          <label class="f"><span>输出分隔符</span><select id="sep"><option value=", ">逗号 + 空格</option><option value=" ">空格</option><option value="\n">换行（每行一个）</option></select></label>
          <label class="f"><span>CSV 导出列</span><select id="csvMode"><option value="basic">index,value</option><option value="ext">index,value,type,batch,seed</option></select></label>
        </div>
        <label class="chk" style="margin-bottom:8px"><input type="checkbox" id="uniq"> 不重复（同一批结果中每个值最多出现一次）</label>
        <label class="chk" style="margin-bottom:12px"><input type="checkbox" id="clampRange"> 正态分布结果限制在最小 ~ 最大之间</label>
        <div class="btn-group">
          <button class="btn primary" id="gen">生成随机数</button>
          <button class="btn" id="cp">复制</button>
          <button class="btn" id="dl">导出 TXT</button>
          <button class="btn" id="csv">导出 CSV</button>
          <button class="btn ghost" id="newSeed">换一个种子</button>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">统计 <small>STATISTICS</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="sCount">0</b><span>数量</span></div>
            <div class="stat"><b id="sMin">—</b><span>最小值</span></div>
            <div class="stat"><b id="sMax">—</b><span>最大值</span></div>
            <div class="stat"><b id="sAvg">—</b><span>平均值</span></div>
            <div class="stat"><b id="sSum">—</b><span>总和</span></div>
          </div>
          <div class="hint" id="seedInfo" style="margin-top:8px"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">生成结果 <small>OUTPUT</small><span class="ph-r"><span class="pill acc" id="modePill">整数</span></span></div>
        <div class="tpanel-b">
          <div class="out" id="out" style="min-height:150px;max-height:360px">点击“生成随机数”开始 →</div>
          <div class="hint" style="margin-top:8px">随机源：未填种子时用浏览器 Web Crypto（加密级）；填了种子后使用可复现的伪随机算法（同一组参数 + 同一种子每次结果完全一致）。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">生成历史 <small>HISTORY · 最近 20 批</small><span class="ph-r"><button class="btn xs ghost" id="clearHist">清空</button></span></div>
        <div class="tpanel-b" id="histBox"><div class="hint">还没有生成记录。</div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var type = 'int', lastList = [], lastText = '', history = [], usedSeed = '';
  function nv(el, def) { var v = parseFloat(el.value); return isFinite(v) ? v : def; }
  function seedHash(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rng = null, seeded = false;
  function setupRng() {
    var s = $('#seed').value.trim();
    if (s) { rng = mulberry32(seedHash(s)()); seeded = true; usedSeed = s; }
    else { rng = null; seeded = false; usedSeed = '加密随机（不可复现）'; }
  }
  function rnd() { return seeded ? rng() : GK.rand(); }
  function randIntU(lo, hi) {
    var range = hi - lo + 1;
    if (range <= 0) return lo;
    if (seeded) return lo + Math.floor(rng() * range);
    if (range > 4294967296) return lo + Math.floor(GK.rand() * range);
    var limit = Math.floor(4294967296 / range) * range;
    var buf = new Uint32Array(1), x;
    do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
    return lo + (x % range);
  }
  function normRand() {
    var u = 0, v = 0;
    while (u === 0) u = rnd();
    while (v === 0) v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function parseExclude(str) {
    var set = {};
    String(str || '').split(/[,，\s]+/).forEach(function (p) {
      if (!p) return;
      var m = p.match(/^(-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)$/);
      if (m) { var a = parseFloat(m[1]), b = parseFloat(m[2]); if (a > b) { var t = a; a = b; b = t; } for (var i = Math.ceil(a); i <= Math.floor(b) && i - a < 100000; i++) set[i] = 1; }
      else { var v = parseFloat(p); if (isFinite(v)) set[v] = 1; }
    });
    return set;
  }
  function parseWeights(str) {
    var arr = [];
    String(str || '').split(/\n/).forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var m = ln.split(/[,，:：\t]+/);
      var v = parseFloat(m[0]), w = m.length > 1 ? parseFloat(m[1]) : 1;
      if (isFinite(v) && isFinite(w) && w > 0) arr.push({ v: v, w: w });
    });
    return arr;
  }
  function pushHistory() {
    history.unshift({ at: new Date().toTimeString().slice(0, 8), n: lastList.length, seed: usedSeed, type: type, preview: lastText.slice(0, 90), text: lastText, list: lastList.slice() });
    if (history.length > 20) history.pop();
    renderHistory();
  }
  function renderHistory() {
    var box = $('#histBox');
    if (!history.length) { box.innerHTML = '<div class="hint">还没有生成记录。</div>'; return; }
    var h = '';
    history.forEach(function (x, i) {
      h += '<div class="ops-row" style="display:flex;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><span class="mono" style="font-size:10.5px;color:var(--dim);white-space:nowrap">' + x.at + ' · ' + x.n + ' 个 · ' + x.type + '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--mono);font-size:11px">' + GK.esc(x.preview) + '</span><button class="btn xs" data-hi="' + i + '">查看</button></div>';
    });
    box.innerHTML = h;
  }
  $('#histBox').addEventListener('click', function (e) {
    var b = e.target.closest('[data-hi]'); if (!b) return;
    var x = history[+b.dataset.hi]; if (!x) return;
    lastList = x.list.slice(); lastText = x.text; usedSeed = x.seed;
    $('#out').textContent = lastText;
    $('#seedInfo').textContent = '当前显示历史批次 · 种子：' + x.seed;
    GK.toast('已载入历史结果');
  });
  $('#clearHist').onclick = function () { history = []; renderHistory(); GK.toast('历史已清空'); };

  function generate() {
    setupRng();
    var min = nv($('#min'), 0), max = nv($('#max'), 100);
    if (min > max) { var t = min; min = max; max = t; $('#min').value = min; $('#max').value = max; GK.toast('已自动交换最小值 / 最大值'); }
    var count = Math.floor(nv($('#count'), 10));
    count = GK.clamp(count, 1, 100000); $('#count').value = count;
    var unique = $('#uniq').checked, sort = $('#sort').value, sep = $('#sep').value, dec = GK.clamp(Math.floor(nv($('#dec'), 2)), 0, 8);
    var step = Math.max(1e-6, nv($('#step'), 1));
    var ex = parseExclude($('#exclude').value), clampR = $('#clampRange').checked;
    var arr = [];
    if (type === 'int' || type === 'float') {
      if (type === 'int') {
        var kmin = Math.ceil(min / step - 1e-9), kmax = Math.floor(max / step + 1e-9);
        var lo = kmin, hi = kmax;
        if (lo > hi) { GK.toast('该区间内没有符合步长的值，请调整范围或步长', 'err'); return; }
        var cap = hi - lo + 1;
        function allowed(k) { return !ex[k * step]; }
        if (unique) {
          if (step === 1 && ex && Object.keys(ex).length) {
            var vals = []; for (var kk = lo; kk <= hi && vals.length < 2000001; kk++) if (allowed(kk)) vals.push(kk);
            if (count > vals.length) { GK.toast('排除后可用值不足（仅 ' + vals.length + ' 个）', 'err'); return; }
            for (var i0 = 0; i0 < count; i0++) { var j0 = randIntU(i0, vals.length - 1); var tt = vals[i0]; vals[i0] = vals[j0]; vals[j0] = tt; arr.push(vals[i0] * step); }
          } else {
            if (count > cap) { GK.toast('不重复模式下，数量不能超过可选值个数（' + cap + '）', 'err'); return; }
            if (cap <= 2000000) {
              var pool = new Array(cap); for (var i = 0; i < cap; i++) pool[i] = lo + i;
              for (var k = 0; k < count; k++) { var j = randIntU(k, cap - 1); var tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp; arr.push(pool[k] * step); }
            } else {
              var seen = new Set(), guard = 0;
              while (arr.length < count && guard++ < count * 500) { var v = randIntU(lo, hi) * step; if (!seen.has(v) && !ex[v]) { seen.add(v); arr.push(v); } }
            }
          }
        } else {
          var tries = 0;
          while (arr.length < count && tries++ < count * 1000) { var kk2 = randIntU(lo, hi); var vv = kk2 * step; if (!ex[vv]) arr.push(vv); }
          if (arr.length < count) { GK.toast('排除后可用值不足，仅生成 ' + arr.length + ' 个', 'err'); if (!arr.length) return; }
        }
      } else {
        var p = Math.pow(10, dec);
        if (unique) {
          var capF = Math.floor((max - min) * p + 1e-9) + 1;
          if (count > capF) { GK.toast('不重复模式下，数量超过可取值个数（' + capF + '）', 'err'); return; }
          var seenF = new Set(), triesF = 0;
          while (arr.length < count && triesF < count * 200) { triesF++; var val = Math.round((min + rnd() * (max - min)) * p) / p; if (!seenF.has(val) && !ex[val]) { seenF.add(val); arr.push(val); } }
          if (arr.length < count) { GK.toast('可用不重复值不足，请减少数量或增加小数位数', 'err'); return; }
        } else {
          for (var n = 0; n < count; n++) { var val2 = Math.round((min + rnd() * (max - min)) * p) / p; if (!ex[val2]) arr.push(val2); }
        }
      }
    } else if (type === 'normal') {
      var mu = nv($('#mean'), 50), sd = Math.max(1e-6, nv($('#std'), 10));
      if (unique) { var sn = new Set(), guardN = 0; while (arr.length < count && guardN++ < count * 300) { var x = Math.round((mu + normRand() * sd) * Math.pow(10, dec)) / Math.pow(10, dec); if (clampR) x = Math.max(min, Math.min(max, x)); if (!sn.has(x) && !ex[x]) { sn.add(x); arr.push(x); } } }
      else { for (var q = 0; q < count; q++) { var x2 = Math.round((mu + normRand() * sd) * Math.pow(10, dec)) / Math.pow(10, dec); if (clampR) x2 = Math.max(min, Math.min(max, x2)); if (!ex[x2]) arr.push(x2); } }
    } else {
      var ws = parseWeights($('#wlist').value);
      if (!ws.length) { GK.toast('权重列表为空或格式不正确（每行：值,权重）', 'err'); return; }
      var totalW = ws.reduce(function (s, o) { return s + o.w; }, 0);
      function pickW() { var r = rnd() * totalW, acc = 0; for (var i = 0; i < ws.length; i++) { acc += ws[i].w; if (r < acc) return ws[i].v; } return ws[ws.length - 1].v; }
      if (unique) { var su = new Set(), gu = 0; while (arr.length < count && gu++ < count * 500) { var pv = pickW(); if (!su.has(pv) && !ex[pv]) { su.add(pv); arr.push(pv); } } }
      else { for (var z = 0; z < count; z++) { var pv2 = pickW(); if (!ex[pv2]) arr.push(pv2); } }
    }
    if (sort === 'asc') arr.sort(function (a, b) { return a - b; });
    else if (sort === 'desc') arr.sort(function (a, b) { return b - a; });
    lastList = arr;
    var strs = arr.map(function (v) { return type === 'float' || type === 'normal' ? (+v).toFixed(dec) : String(v); });
    lastText = strs.join(sep);
    var outEl = $('#out'); outEl.textContent = lastText; outEl.scrollTop = 0;
    var sum = 0, mn = Infinity, mx = -Infinity;
    arr.forEach(function (v) { sum += v; if (v < mn) mn = v; if (v > mx) mx = v; });
    var d = type === 'float' || type === 'normal' ? Math.min(dec, 4) : 2;
    $('#sCount').textContent = arr.length;
    $('#sMin').textContent = arr.length ? GK.fmt(mn, d) : '—';
    $('#sMax').textContent = arr.length ? GK.fmt(mx, d) : '—';
    $('#sAvg').textContent = arr.length ? GK.fmt(sum / arr.length, Math.max(d, 2)) : '—';
    $('#sSum').textContent = arr.length ? GK.fmt(sum, d) : '—';
    $('#seedInfo').textContent = '本批种子：' + usedSeed + (seeded ? '（同参数再次生成结果相同）' : '') + ' · 步长 ' + step;
    pushHistory();
  }

  function syncTypeUI() {
    Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x.dataset.t === type); });
    $('#decWrap').style.opacity = (type === 'int' || type === 'weighted') ? '.35' : '1';
    $('#dec').disabled = (type === 'int' || type === 'weighted');
    $('#normalWrap').style.display = type === 'normal' ? '' : 'none';
    $('#weightedWrap').style.display = type === 'weighted' ? '' : 'none';
    $('#modePill').textContent = { int: '整数', float: '浮点数', normal: '正态分布', weighted: '自定义权重' }[type];
  }
  $('#typeSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-t]'); if (!b) return;
    type = b.dataset.t; syncTypeUI();
  });
  $('#newSeed').onclick = function () { $('#seed').value = 'seed-' + Date.now().toString(36) + '-' + Math.floor(GK.rand() * 9999); generate(); };
  $('#gen').onclick = generate;
  $('#cp').onclick = function () { if (!lastText) { GK.toast('还没有可复制的结果', 'err'); return; } GK.copy(lastText); };
  $('#dl').onclick = function () { if (!lastText) { GK.toast('请先生成随机数', 'err'); return; } GK.download('random-' + lastList.length + '.txt', lastText); };
  $('#csv').onclick = function () {
    if (!lastText) { GK.toast('请先生成随机数', 'err'); return; }
    var ext = $('#csvMode').value === 'ext';
    var head = ext ? 'index,value,type,batch,seed' : 'index,value';
    var rows = lastList.map(function (v, i) { return ext ? [i + 1, v, type, history.length, '"' + String(usedSeed).replace(/"/g, '""') + '"'].join(',') : [i + 1, v].join(','); });
    GK.download('random-' + lastList.length + '.csv', '\ufeff' + head + '\n' + rows.join('\n'), 'text/csv;charset=utf-8');
  };
  // 持久化上次结果与历史
  ctx.registerState({
    get: function () { return { lastList: lastList, lastText: lastText, history: history.slice(0, 20), usedSeed: usedSeed, type: type }; },
    set: function (s) {
      if (!s) return;
      lastList = s.lastList || []; lastText = s.lastText || ''; history = s.history || []; usedSeed = s.usedSeed || ''; type = s.type || 'int';
      syncTypeUI();
      if (lastText) {
        $('#out').textContent = lastText;
        var sum = 0, mn = Infinity, mx = -Infinity;
        lastList.forEach(function (v) { sum += v; if (v < mn) mn = v; if (v > mx) mx = v; });
        $('#sCount').textContent = lastList.length;
        $('#sMin').textContent = lastList.length ? GK.fmt(mn, 2) : '—';
        $('#sMax').textContent = lastList.length ? GK.fmt(mx, 2) : '—';
        $('#sAvg').textContent = lastList.length ? GK.fmt(sum / lastList.length, 2) : '—';
        $('#sSum').textContent = lastList.length ? GK.fmt(sum, 2) : '—';
        $('#seedInfo').textContent = '已恢复上次结果 · 种子：' + usedSeed;
      }
      renderHistory();
    }
  });
  syncTypeUI();
  generate();
});