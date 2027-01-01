/* 随机名字 / 词缀生成：模板 {A}~{D} + 加权词池 + 种子可复现 + 批量导出 */
GK.registerTool('name-gen', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var last = null;
  var PRESETS = {
    '装备': {
      tpl: '{A}{B}{C}{D}',
      pools: {
        A: '普通的|40\n精良的|30\n稀有的|20\n史诗的|8\n传说的|2',
        B: '锋利的|10\n坚固的|10\n迅捷的|10\n灼热的|8\n暗影的|6\n暮铁的|5',
        C: '短剑|20\n长剑|20\n战斧|15\n法杖|15\n护甲|15\n弓|10',
        D: '（无）|30\n之刃|5\n之心|5\n·星原|3\n·暗渊|3'
      }
    },
    'NPC': {
      tpl: '{A}{B}{C}{D}',
      pools: {
        A: '老|20\n年轻的|15\n神秘的|10\n暴躁的|8\n热心的|10',
        B: '铁匠|15\n猎人|15\n商人|15\n村长|10\n旅人|10\n药师|8',
        C: '汤姆|10\n艾琳|10\n阿木|8\n小夏|8\n老陈|6\n阿岚|8',
        D: '（无）|35\n·守林人|4\n·锻造大师|4\n·旅店老板|4'
      }
    },
    '地名': {
      tpl: '{A}{B}{C}{D}',
      pools: {
        A: '北|10\n南|10\n东|10\n西|10\n暮|8\n星|8\n暗紫|4',
        B: '风|10\n铁|10\n石|10\n林|10\n沙|10\n雾|8\n星原|5',
        C: '村|20\n镇|15\n谷|12\n森林|10\n要塞|8\n港口|8',
        D: '（无）|35\n遗址|4\n营地|4\n旧港|4'
      }
    }
  };
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">模板与随机参数 <small>NAME / AFFIX GENERATOR</small><span class="ph-r"><span class="pill acc" id="ngPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:130px;margin:0"><span>预设</span><select id="ngPreset"><option value="装备">装备</option><option value="NPC">NPC</option><option value="地名">地名</option></select></label>
        <label class="f" style="flex:1;min-width:170px;margin:0"><span>名字模板 <em>可用 {A} {B} {C} {D} 四个占位符</em></span><input type="text" id="ngTpl" class="mono" value="{A}{B}{C}{D}" spellcheck="false"></label>
        <label class="f" style="width:150px;margin:0"><span>种子 <em>相同种子结果一致</em></span><input type="text" id="ngSeed" class="mono" value="20261227"></label>
        <label class="f" style="width:100px;margin:0"><span>数量 <em>1 ~ 500</em></span><input type="number" id="ngCount" min="1" max="500" step="1" value="12"></label>
        <label class="chk" style="margin-bottom:5px"><input type="checkbox" id="ngUnique" checked><span>不重复</span></label>
        <button class="btn sm ghost" id="ngShuffle">换一批</button>
        <button class="btn sm primary" id="ngRun">生成</button>
      </div>
      <div class="hint" style="margin-top:8px">词池每行写 <span class="mono">词|权重</span>（权重省略默认为 1；权重越大越常被抽到）。写 <span class="mono">（无）</span> 表示这一段输出为空，适合做可省略的后缀。模板里没用到的词池不参与计算。</div>
      <div class="tgrid c2" style="margin-top:10px">
        <label class="f"><span>词池 A <em id="ngCntA">—</em></span><textarea id="ngPoolA" class="mono" rows="6" spellcheck="false"></textarea></label>
        <label class="f"><span>词池 B <em id="ngCntB">—</em></span><textarea id="ngPoolB" class="mono" rows="6" spellcheck="false"></textarea></label>
        <label class="f"><span>词池 C <em id="ngCntC">—</em></span><textarea id="ngPoolC" class="mono" rows="6" spellcheck="false"></textarea></label>
        <label class="f"><span>词池 D <em id="ngCntD">—</em></span><textarea id="ngPoolD" class="mono" rows="6" spellcheck="false"></textarea></label>
      </div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">生成结果 <small>RESULTS</small><span class="ph-r"><button class="btn sm ghost" id="ngCopy">复制全部</button><button class="btn sm ghost" id="ngTxt">下载 TXT</button><button class="btn sm ghost" id="ngCsv">下载 CSV</button><button class="btn sm primary" id="ngJson">下载 JSON</button></span></div>
    <div class="tpanel-b">
      <div class="out" id="ngStats" style="font-size:12px;line-height:1.8;margin-bottom:8px">点“生成”开始。</div>
      <textarea id="ngOut" class="mono" readonly rows="14" style="width:100%;font-size:12px;line-height:1.7" placeholder="生成的名字会显示在这里，每行一个"></textarea>
    </div>
  </div>`;

  function parsePool(text) {
    var out = [], lines = text.split(/\r?\n/), total = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
      var word = line, weight = 1, idx = line.lastIndexOf('|');
      if (idx >= 0) { var w = parseFloat(line.slice(idx + 1).trim()); if (!isFinite(w) || w < 0) throw new Error('第 ' + (i + 1) + ' 行权重无效：' + line); word = line.slice(0, idx).trim(); weight = w; }
      if (!word) throw new Error('第 ' + (i + 1) + ' 行缺少词');
      var val = /^[（(]无[)）]$/.test(word) || word === '∅' ? '' : word;
      out.push({ word: val, label: word, weight: weight }); total += weight;
    }
    return { items: out, total: total };
  }
  function poolCountText(p) { return p.items.length + ' 个词 · 总权重 ' + Math.round(p.total * 1000) / 1000; }
  function loadPreset(name) {
    var p = PRESETS[name]; if (!p) return;
    $('#ngPreset').value = name; $('#ngTpl').value = p.tpl;
    $('#ngPoolA').value = p.pools.A; $('#ngPoolB').value = p.pools.B; $('#ngPoolC').value = p.pools.C; $('#ngPoolD').value = p.pools.D;
  }
  function updatePoolCounts() {
    ['A', 'B', 'C', 'D'].forEach(function (k) {
      var el = $('#ngCnt' + k), ta = $('#ngPool' + k);
      try { var p = parsePool(ta.value); el.textContent = poolCountText(p); el.style.color = ''; }
      catch (e) { el.textContent = '有错误：' + e.message; el.style.color = '#e05d5d'; }
    });
  }
  function pickWeighted(pool, rng) {
    var r = rng() * pool.total, acc = 0;
    for (var i = 0; i < pool.items.length; i++) { acc += pool.items[i].weight; if (r < acc) return pool.items[i]; }
    for (var j = pool.items.length - 1; j >= 0; j--) if (pool.items[j].weight > 0) return pool.items[j];
    return pool.items[0];
  }
  function run(silent) {
    var tpl = $('#ngTpl').value.trim();
    if (!tpl) { GK.toast('模板不能为空', 'err'); return; }
    var used = {}, unknown = null;
    tpl.replace(/\{([^{}]*)\}/g, function (m, k) { if (/^[ABCD]$/.test(k)) used[k] = 1; else unknown = k; return m; });
    if (unknown !== null) { GK.toast('模板里有不认识的占位符 {' + unknown + '}，只能用 {A} {B} {C} {D}', 'err'); return; }
    if (tpl.replace(/\{[ABCD]\}/g, '').match(/[{}]/)) { GK.toast('模板括号不配对，请用 {A} {B} {C} {D}', 'err'); return; }
    var keys = Object.keys(used);
    if (!keys.length) { GK.toast('模板里至少放一个 {A} ~ {D} 占位符', 'err'); return; }
    var pools = {};
    try { keys.forEach(function (k) { pools[k] = parsePool($('#ngPool' + k).value); if (!pools[k].items.length) throw new Error('词池 ' + k + ' 是空的'); if (!(pools[k].total > 0)) throw new Error('词池 ' + k + ' 的权重总和必须大于 0'); }); }
    catch (e) { GK.toast(e.message, 'err'); return; }
    var seedStr = $('#ngSeed').value.trim() || '0', count = Math.max(1, Math.min(500, parseInt($('#ngCount').value, 10) || 12)), unique = $('#ngUnique').checked;
    var rng = GK.mulberry32(GK.strHash(seedStr));
    var combos = 1; keys.forEach(function (k) { combos *= pools[k].items.filter(function (it) { return it.weight > 0; }).length; });
    var names = [], seen = {}, tries = 0, maxTries = count * 60 + 200;
    while (names.length < count && tries < maxTries) {
      tries++;
      var name = tpl.replace(/\{([ABCD])\}/g, function (m, k) { return pickWeighted(pools[k], rng).word; });
      if (!name) continue;
      if (unique && seen[name]) { if (tries >= maxTries) break; continue; }
      names.push(name); seen[name] = 1;
    }
    var wantMore = names.length < count && unique && combos < count;
    last = { preset: $('#ngPreset').value, template: tpl, seed: seedStr, count: count, names: names, pools: (function () { var o = {}; keys.forEach(function (k) { o[k] = pools[k].items.map(function (it) { return { word: it.label, weight: it.weight }; }); }); return o; })() };
    $('#ngPill').textContent = names.length + ' 个名字 · 种子 ' + seedStr;
    $('#ngOut').value = names.join('\n');
    var stat = '模板 <span class="mono">' + GK.esc(tpl) + '</span> · 种子 <span class="mono">' + GK.esc(seedStr) + '</span> · 请求 ' + count + ' 个，实际生成 <b>' + names.length + '</b> 个' + (unique ? '（不重复）' : '（允许重复）');
    var comboStr = keys.map(function (k) { return k + ' 池 ' + pools[k].items.length + ' 词'; }).join('，');
    stat += '<br>' + comboStr + '；按组合估算最多 <b>' + GK.fmt(combos, 0) + '</b> 种不同结果。';
    if (names.length < count) stat += '<br><b style="color:#e0a04d">' + (wantMore ? '词池组合数不足，无法凑满 ' + count + ' 个不重复名字，已生成全部 ' + names.length + ' 个。' : '尝试次数用完，只生成了 ' + names.length + ' 个不重复名字；可以减少数量或勾选“允许重复”。') + '</b>';
    stat += '<br><span style="color:var(--sub)">复现方式：预设/模板/四个词池 + 种子 + 数量 + 不重复选项保持一致，结果就完全一致。</span>';
    $('#ngStats').innerHTML = stat;
    updatePoolCounts();
    if (!silent) GK.toast('已生成 ' + names.length + ' 个名字');
  }
  function save(silent) { if (typeof ctx.touchState === 'function') ctx.touchState(silent ? { undo: false } : undefined); }
  $('#ngPreset').onchange = function () { loadPreset(this.value); updatePoolCounts(); run(true); save(); };
  $('#ngRun').onclick = function () { run(); save(); };
  $('#ngShuffle').onclick = function () {
    var seed = String(Math.floor(Math.random() * 900000000) + 100000000);
    $('#ngSeed').value = seed; run(); save();
    GK.toast('已换一批：新种子 ' + seed);
  };
  $('#ngCopy').onclick = function () { if (!last || !last.names.length) { GK.toast('还没有生成结果', 'err'); return; } GK.copy(last.names.join('\n')); };
  $('#ngTxt').onclick = function () { if (!last || !last.names.length) { GK.toast('还没有生成结果', 'err'); return; } GK.download('names-' + last.seed + '.txt', last.names.join('\n') + '\n', 'text/plain;charset=utf-8'); };
  $('#ngCsv').onclick = function () {
    if (!last || !last.names.length) { GK.toast('还没有生成结果', 'err'); return; }
    var rows = [['index', 'name']]; last.names.forEach(function (n, i) { rows.push([i + 1, n]); });
    GK.download('names-' + last.seed + '.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  };
  $('#ngJson').onclick = function () { if (!last || !last.names.length) { GK.toast('还没有生成结果', 'err'); return; } GK.download('names-' + last.seed + '.json', JSON.stringify(last, null, 2), 'application/json;charset=utf-8'); };
  var deb = GK.debounce(function () { updatePoolCounts(); save(true); }, 300);
  ['#ngTpl', '#ngSeed', '#ngCount', '#ngPoolA', '#ngPoolB', '#ngPoolC', '#ngPoolD'].forEach(function (s) { $(s).addEventListener('input', deb); });
  $('#ngUnique').addEventListener('change', function () { save(true); });
  $('#ngSeed').addEventListener('keydown', function (e) { if (e.key === 'Enter') { run(); save(); } });
  loadPreset('装备'); updatePoolCounts(); run(true);
});