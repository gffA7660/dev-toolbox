/* 随机抽签 v2：名单/已抽池/记录持久化 + 权重 + 随机种子 + 一次抽多组 + 记录导出 + 出现动画 */
GK.registerTool('random-draw', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">抽签名单 <small>NAME POOL</small><span class="ph-r"><span class="pill" id="listMeta">0 项</span></span></div>
        <div class="tpanel-b">
          <label class="f"><span>每行一个候选项（也支持逗号、顿号分隔）；需要权重时写「名字 = 权重」或「名字,权重」（如 剑士 = 3，数字越大越容易抽中）</span><textarea id="names" style="min-height:170px" spellcheck="false"></textarea></label>
          <div class="btn-group"><button class="btn sm ghost" id="sample">载入示例</button><button class="btn sm ghost" id="sampleW">权重示例</button><button class="btn sm ghost" id="clearNames">清空</button></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">抽取设置 <small>OPTIONS</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>每组抽取数量</span><input type="number" id="count" value="1" min="1" step="1"></label>
            <label class="f"><span>一次抽几组 <em>结果分组显示</em></span><input type="number" id="groups" value="1" min="1" max="99" step="1"></label>
          </div>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>随机种子 <em>留空 = 真随机</em></span><input type="text" id="seed" class="mono" placeholder="例如 12345" spellcheck="false"></label>
            <div class="f"><span>种子操作</span><div class="btn-group"><button class="btn sm ghost" id="newSeed" type="button">换种子</button><button class="btn sm ghost" id="clearSeed" type="button">清空</button></div></div>
          </div>
          <label class="f" style="margin-top:8px"><span>候选用词 <em>用于「候选 N 项 / 已抽 N 项 / 剩余候选 N 项」</em></span><select id="unit" style="max-width:220px"><option value="项">项（拍品 / 条目 / 名字）</option><option value="人">人（玩家 / 角色）</option><option value="个">个</option></select></label>
          <div class="chk-wrap" style="flex-direction:column;align-items:flex-start;gap:4px;margin:10px 0 12px">
            <label class="chk"><input type="checkbox" id="noRepeat" checked> 不重复（同一次抽取内不重复抽到同一人）</label>
            <label class="chk"><input type="checkbox" id="excludeDrawn" checked> 跨轮排除已抽（抽过的人进入已抽池，不再被抽到）</label>
            <label class="chk"><input type="checkbox" id="anim" checked> 结果出现动画</label>
          </div>
          <div class="btn-group">
            <button class="btn primary" id="draw">开始抽签</button>
            <button class="btn" id="resetPool">重置已抽池</button>
            <button class="btn ghost" id="clearLog">清空记录</button>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">本次结果 <small>RESULT</small><span class="ph-r"><span class="pill acc" id="resMeta">等待抽签</span><button class="btn sm ghost" id="cpRes">复制结果</button></span></div>
        <div class="tpanel-b">
          <div id="result" style="min-height:110px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><span class="hint">点击左侧“开始抽签”，结果会显示在这里。</span></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">已抽池 <small>DRAWN</small><span class="ph-r"><span class="pill" id="poolMeta">已抽 0 项</span></span></div>
        <div class="tpanel-b">
          <div id="pool" style="display:flex;flex-wrap:wrap;gap:6px;min-height:40px;align-items:center"></div>
          <div class="hint" style="margin-top:8px">点击已抽项上的 × 可把它放回候选池；名单、已抽池和抽取记录都会自动保存在本机浏览器。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">抽取记录 <small>HISTORY</small><span class="ph-r"><button class="btn sm ghost" id="dlLogJson">导出 JSON</button><button class="btn sm ghost" id="dlLog">导出 CSV</button><span class="pill" id="logMeta">最近 0 条</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:200px;border:none;border-radius:0"><table class="tbl" id="logTbl"></table></div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = '剑士·阿岩\n法师·小蓝\n游侠·风铃\n刺客·夜影\n牧师·白露\n战士·铁山\n术士·墨羽\n吟游诗人·青禾';
  var SAMPLE_W = '剑士·阿岩 = 3\n法师·小蓝 = 1\n游侠·风铃 = 2\n刺客·夜影 = 1\n牧师·白露 = 2\n战士·铁山 = 1';
  var drawn = [], log = [], lastGroups = [], rng = Math.random;

  function parseItems() {
    var raw = String($('#names').value || '');
    var map = {}, order = [];
    function add(name, w) {
      name = String(name || '').trim(); if (!name) return;
      w = parseFloat(w); if (!(w > 0)) w = 1;
      if (!(name in map)) { map[name] = w; order.push(name); }
      else map[name] = Math.max(map[name], w);
    }
    raw.split(/\n+/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var m = line.match(/^(.+?)\s*(?:=|,|，|\t)\s*([0-9]*\.?[0-9]+)$/);
      if (m && (line.indexOf('=') >= 0 || line.indexOf('\t') >= 0 || (line.split(/[,，]/).length === 2))) { add(m[1], m[2]); return; }
      line.split(/[,，、;；]+/).forEach(function (p) { add(p, 1); });
    });
    return order.map(function (n) { return { name: n, weight: map[n] }; });
  }
  function parseNames() { return parseItems().map(function (o) { return o.name; }); }
  function hashSeed(str) { str = String(str == null ? '' : str); if (/^\d+$/.test(str)) return (parseInt(str, 10) >>> 0) || 1; var h = 2166136261 >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h || 1) >>> 0; }
  function pruneDrawn() {
    var names = parseNames();
    var before = drawn.length;
    drawn = drawn.filter(function (n) { return names.indexOf(n) >= 0; });
    if (drawn.length !== before) save();
  }
  function save() {
    ctx.store.set('drawn', drawn);
    ctx.store.set('names', $('#names').value);
    ctx.store.set('log', log);
    ctx.store.set('lastGroups', lastGroups);
    ctx.store.set('groups', $('#groups').value);
    ctx.store.set('count', $('#count').value);
    ctx.store.set('seed', $('#seed').value);
    ctx.store.set('noRepeat', $('#noRepeat').checked ? 1 : 0);
    ctx.store.set('excludeDrawn', $('#excludeDrawn').checked ? 1 : 0);
    ctx.store.set('anim', $('#anim').checked ? 1 : 0);
    ctx.store.set('unit', $('#unit').value || '项');
  }
  function eligible() {
    var all = parseItems();
    if (!$('#excludeDrawn').checked) return all;
    return all.filter(function (o) { return drawn.indexOf(o.name) < 0; });
  }
  function totalWeight(list) { return list.reduce(function (s, o) { return s + o.weight; }, 0); }
  function pickWeighted(list) {
    var total = totalWeight(list), r = rng() * total, acc = 0;
    for (var i = 0; i < list.length; i++) { acc += list[i].weight; if (r < acc) return list[i].name; }
    return list[list.length - 1].name;
  }
  function drawOneGroup(pool, count, noRepeat) {
    var res = [], left = pool.slice();
    if (noRepeat) {
      for (var k = 0; k < count; k++) {
        var nm = pickWeighted(left); res.push(nm);
        left = left.filter(function (o) { return o.name !== nm; });
      }
    } else {
      for (var j = 0; j < count; j++) res.push(pickWeighted(left));
    }
    return res;
  }
  function unitWord() { var el = $('#unit'); return el && el.value ? el.value : '项'; }
  function updateMeta() {
    var all = parseItems(), el = eligible(), u = unitWord();
    var weighted = all.some(function (o) { return o.weight !== 1; });
    $('#listMeta').textContent = all.length + ' ' + u + (weighted ? ' · 权重抽签' : '');
    $('#poolMeta').textContent = '已抽 ' + drawn.length + ' / ' + all.length + ' ' + u;
    var p = '';
    if (!drawn.length) p = '<span class="hint">还没有已抽的' + GK.esc(u) + '</span>';
    else drawn.forEach(function (n) {
      p += '<span class="pill" style="padding:3px 4px 3px 9px">' + GK.esc(n) + ' <button data-rm="' + GK.esc(n) + '" title="放回候选池" style="border:none;background:none;color:var(--dim);cursor:pointer;font-size:13px;line-height:1;padding:0 3px">×</button></span>';
    });
    $('#pool').innerHTML = p;
    if (!lastGroups.length && !$('#result').querySelector('.draw-card')) $('#result').innerHTML = '<span class="hint">点击左侧“开始抽签”，结果会显示在这里。可抽候选 ' + el.length + ' ' + GK.esc(u) + '。</span>';
  }
  function renderResult(animate) {
    var box = $('#result');
    if (!lastGroups.length) { box.innerHTML = ''; updateMeta(); return; }
    var multi = lastGroups.length > 1, html = '', idx = 0, u = unitWord();
    lastGroups.forEach(function (g, gi) {
      if (multi) html += '<div style="flex-basis:100%;font-size:11px;font-weight:700;color:var(--sub);letter-spacing:.05em;margin-top:' + (gi ? '4px' : '0') + '">第 ' + (gi + 1) + ' 组</div>';
      var pos = 0;
      html += g.map(function (n) {
        idx++; pos++;
        var badge = multi ? (gi + 1) + '-' + pos : String(idx);
        return '<div class="draw-card" data-ci="' + (idx - 1) + '" style="display:flex;align-items:center;gap:8px;padding:8px 14px 8px 10px;border:1px solid var(--accent-b);background:var(--accent-s);border-radius:8px;font-weight:700;font-size:16px"><span style="font-family:var(--mono);font-size:11px;color:var(--accent-d);border:1px solid var(--accent-b);border-radius:4px;padding:0 5px">' + badge + '</span>' + GK.esc(n) + '</div>';
      }).join('');
    });
    box.innerHTML = html;
    var flat = [].concat.apply([], lastGroups);
    $('#resMeta').textContent = (multi ? lastGroups.length + ' 组 · 共 ' : '抽中 ') + flat.length + ' ' + u + ' · 剩余候选 ' + eligible().length + ' ' + u;
    if (animate) {
      Array.prototype.forEach.call(box.querySelectorAll('.draw-card'), function (el, i) {
        if (el.animate) el.animate([{ opacity: 0, transform: 'translateY(8px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(i * 45, 450), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      });
    }
    updateMeta();
  }
  function renderLog() {
    var h = '<thead><tr><th>时间</th><th class="num">组</th><th class="num">数量</th><th>抽中</th></tr></thead><tbody>';
    if (!log.length) h += '<tr><td colspan="4" class="muted" style="padding:12px">还没有抽取记录</td></tr>';
    else log.forEach(function (r) {
      h += '<tr><td class="mono">' + GK.esc(r.time) + '</td><td class="num">' + (r.group || 1) + '</td><td class="num">' + r.names.length + '</td><td>' + GK.esc(r.names.join('、')) + '</td></tr>';
    });
    h += '</tbody>';
    $('#logTbl').innerHTML = h;
    $('#logMeta').textContent = '最近 ' + log.length + ' 条';
  }
  function doDraw() {
    pruneDrawn();
    var all = parseItems();
    if (!all.length) { GK.toast('请先填写抽签名单', 'err'); return; }
    var pool = eligible();
    var count = Math.max(1, Math.floor(parseFloat($('#count').value) || 1));
    var groups = Math.max(1, Math.min(99, Math.floor(parseFloat($('#groups').value) || 1)));
    if (!pool.length) { GK.toast('候选池已空，请重置已抽池或添加名单', 'err'); return; }
    var noRepeat = $('#noRepeat').checked, exclude = $('#excludeDrawn').checked;
    if (noRepeat && count > pool.length) { GK.toast('可抽人数不足：剩余 ' + pool.length + ' 人，无法抽取 ' + count + ' 人', 'err'); return; }
    if (noRepeat && exclude && count * groups > pool.length) { GK.toast('可抽人数不足：剩余 ' + pool.length + ' 人，' + groups + ' 组共需 ' + (count * groups) + ' 人', 'err'); return; }
    var seedStr = $('#seed').value.trim();
    rng = seedStr ? GK.mulberry32(hashSeed(seedStr) + (Date.now() % 2 ? 0 : 0)) : GK.rand;
    // 同一种子可复现：把已抽池和组数并入种子偏移，保证跨轮不重复
    if (seedStr) {
      var off = drawn.length * 7919;
      rng = GK.mulberry32((hashSeed(seedStr) + off) >>> 0);
    }
    var simPool = pool.slice(), simDrawn = drawn.slice(), newGroups = [], newDrawn = [];
    try {
      for (var g = 0; g < groups; g++) {
        var curPool = exclude ? simPool : pool;
        if (!curPool.length) throw new Error('候选池已空');
        var one = drawOneGroup(curPool, count, noRepeat || exclude);
        newGroups.push(one);
        if (exclude) { one.forEach(function (n) { simDrawn.push(n); newDrawn.push(n); }); simPool = simPool.filter(function (o) { return simDrawn.indexOf(o.name) < 0; }); }
      }
    } catch (err) { GK.toast('可抽人数不足：' + err.message, 'err'); return; }
    lastGroups = newGroups;
    if (exclude) { newDrawn.forEach(function (n) { if (drawn.indexOf(n) < 0) drawn.push(n); }); }
    var now = new Date();
    var tm = [now.getHours(), now.getMinutes(), now.getSeconds()].map(function (v) { return String(v).padStart(2, '0'); }).join(':');
    for (var gi = newGroups.length - 1; gi >= 0; gi--) log.unshift({ time: tm, group: gi + 1, names: newGroups[gi].slice() });
    if (log.length > 40) log.length = 40;
    renderResult($('#anim').checked);
    renderLog();
    save();
  }
  $('#draw').onclick = doDraw;
  $('#resetPool').onclick = function () { drawn = []; save(); updateMeta(); GK.toast('已重置已抽池'); };
  $('#clearLog').onclick = function () {
    if (!log.length) { GK.toast('记录已经是空的'); return; }
    if (!$('#clearLog').dataset.armed) { $('#clearLog').dataset.armed = '1'; $('#clearLog').textContent = '再点一次确认清空'; setTimeout(function () { $('#clearLog').dataset.armed = ''; $('#clearLog').textContent = '清空记录'; }, 2600); return; }
    log = []; $('#clearLog').dataset.armed = ''; $('#clearLog').textContent = '清空记录'; save(); renderLog(); GK.toast('已清空记录');
  };
  $('#cpRes').onclick = function () {
    if (!lastGroups.length) { GK.toast('还没有抽签结果', 'err'); return; }
    var lines = [], idx = 0, multi = lastGroups.length > 1;
    lastGroups.forEach(function (g, gi) {
      if (multi) lines.push('第 ' + (gi + 1) + ' 组：');
      g.forEach(function (n, k) { idx++; lines.push((multi ? '  ' : '') + (multi ? (k + 1) : idx) + '. ' + n); });
    });
    GK.copy(lines.join('\n'));
  };
  $('#dlLog').onclick = function () {
    if (!log.length) { GK.toast('还没有抽取记录', 'err'); return; }
    var lines = ['time,group,count,names'];
    log.slice().reverse().forEach(function (r) { lines.push(r.time + ',' + (r.group || 1) + ',' + r.names.length + ',"' + r.names.join('、').replace(/"/g, '""') + '"'); });
    GK.download('random-draw-history.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
  };
  $('#dlLogJson').onclick = function () {
    if (!log.length) { GK.toast('还没有抽取记录', 'err'); return; }
    var obj = { app: 'Dev Toolbox', tool: 'random-draw', schema: 1, exportedAt: new Date().toISOString(), seed: $('#seed').value || '', count: Math.max(1, Math.floor(parseFloat($('#count').value) || 1)), groups: Math.max(1, Math.floor(parseFloat($('#groups').value) || 1)), unit: unitWord(), options: { noRepeat: $('#noRepeat').checked, excludeDrawn: $('#excludeDrawn').checked }, rounds: log.slice().reverse() };
    GK.download('random-draw.json', JSON.stringify(obj, null, 2), 'application/json;charset=utf-8');
  };
  $('#newSeed').onclick = function () { $('#seed').value = String(Math.floor(Math.random() * 900000) + 100000); save(); };
  $('#clearSeed').onclick = function () { $('#seed').value = ''; save(); };
  $('#pool').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-rm]'); if (!b) return;
    var name = b.dataset.rm; drawn = drawn.filter(function (x) { return x !== name; }); save(); updateMeta();
  });
  $('#names').addEventListener('input', updateMeta);
  $('#names').addEventListener('change', function () { pruneDrawn(); updateMeta(); save(); });
  $('#excludeDrawn').addEventListener('change', function () { updateMeta(); save(); });
  $('#noRepeat').addEventListener('change', save);
  $('#anim').addEventListener('change', save);
  $('#groups').addEventListener('change', save);
  $('#count').addEventListener('change', save);
  $('#unit').addEventListener('change', function () { save(); updateMeta(); renderResult(false); renderLog(); });
  $('#seed').addEventListener('change', save);
  $('#sample').onclick = function () { $('#names').value = SAMPLE; updateMeta(); save(); };
  $('#sampleW').onclick = function () { $('#names').value = SAMPLE_W; updateMeta(); save(); };
  $('#clearNames').onclick = function () {
    if ($('#names').value && !$('#clearNames').dataset.armed) { $('#clearNames').dataset.armed = '1'; $('#clearNames').textContent = '再点一次确认清空'; setTimeout(function () { $('#clearNames').dataset.armed = ''; $('#clearNames').textContent = '清空'; }, 2600); return; }
    $('#names').value = ''; $('#clearNames').dataset.armed = ''; $('#clearNames').textContent = '清空'; pruneDrawn(); updateMeta(); save();
  };

  // 恢复本机保存
  drawn = ctx.store.get('drawn', []) || [];
  log = ctx.store.get('log', []) || [];
  lastGroups = ctx.store.get('lastGroups', []) || [];
  var savedNames = ctx.store.get('names', null);
  $('#names').value = savedNames != null ? savedNames : '';
  if (ctx.store.get('groups', null) != null) $('#groups').value = ctx.store.get('groups');
  if (ctx.store.get('count', null) != null) $('#count').value = ctx.store.get('count');
  if (ctx.store.get('seed', null) != null) $('#seed').value = ctx.store.get('seed');
  if (ctx.store.get('noRepeat', null) != null) $('#noRepeat').checked = !!ctx.store.get('noRepeat');
  if (ctx.store.get('excludeDrawn', null) != null) $('#excludeDrawn').checked = !!ctx.store.get('excludeDrawn');
  if (ctx.store.get('anim', null) != null) $('#anim').checked = !!ctx.store.get('anim');
  if (ctx.store.get('unit', null) != null && Array.prototype.some.call($('#unit').options, function (o) { return o.value === ctx.store.get('unit'); })) $('#unit').value = ctx.store.get('unit');
  pruneDrawn();
  renderResult(false); renderLog(); updateMeta();

  ctx.registerState({
    full: true,
    get: function () {
      return { names: $('#names').value, drawn: drawn.slice(), log: log.slice(), lastGroups: lastGroups.map(function (g) { return g.slice(); }), count: $('#count').value, groups: $('#groups').value, seed: $('#seed').value, unit: $('#unit').value || '项', noRepeat: $('#noRepeat').checked ? 1 : 0, excludeDrawn: $('#excludeDrawn').checked ? 1 : 0, anim: $('#anim').checked ? 1 : 0 };
    },
    set: function (s) {
      if (!s) return;
      $('#names').value = s.names != null ? s.names : '';
      drawn = (s.drawn || []).slice(); log = (s.log || []).slice(); lastGroups = (s.lastGroups || []).map(function (g) { return g.slice(); });
      if (s.count != null) $('#count').value = s.count;
      if (s.groups != null) $('#groups').value = s.groups;
      if (s.seed != null) $('#seed').value = s.seed;
      if (s.unit != null && Array.prototype.some.call($('#unit').options, function (o) { return o.value === s.unit; })) $('#unit').value = s.unit;
      $('#noRepeat').checked = s.noRepeat == null ? true : !!s.noRepeat;
      $('#excludeDrawn').checked = s.excludeDrawn == null ? true : !!s.excludeDrawn;
      $('#anim').checked = s.anim == null ? true : !!s.anim;
      pruneDrawn(); renderResult(false); renderLog(); updateMeta();
    }
  });
});