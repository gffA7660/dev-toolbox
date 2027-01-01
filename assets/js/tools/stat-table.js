/* 属性 / 数值成长表生成器：公式逐级计算，品质浮动，导出 CSV / JSON */
GK.registerTool('stat-table', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var last = null;
  var DEFAULT_TABLE = '生命,100+lv*20,round,5\n攻击,10+lv*3+floor(lv^1.2),round,5\n防御,5+lv*1.5,round,5\n战力,生命*0.1+攻击*2+防御*3,round,0';
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">成长公式 <small>STAT TABLE GENERATOR</small><span class="ph-r"><span class="pill acc" id="stPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:110px;margin:0"><span>最大等级 <em>1 ~ 999</em></span><input type="number" id="stMax" min="1" max="999" step="1" value="30"></label>
        <label class="f" style="width:110px;margin:0"><span>base 变量值</span><input type="number" id="stBase" step="1" value="0"></label>
        <button class="btn sm primary" id="stRun">生成数值表</button>
        <button class="btn sm ghost" id="stReset">恢复默认公式</button>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="stCsv">导出 CSV</button>
        <button class="btn sm primary" id="stJson">导出 JSON</button>
      </div>
      <label class="f" style="margin-top:10px"><span>属性公式表 <em>每行：属性名,公式,取整方式(none / round / floor / ceil),品质浮动%</em></span>
        <textarea id="stTable" class="mono" rows="6" spellcheck="false">${DEFAULT_TABLE}</textarea></label>
      <div class="hint" style="margin-top:6px">可用变量：<b>lv</b>（当前等级，从 1 开始）、<b>base</b>（上面的变量值），以及本表里排在当前行之前的属性名（用四舍五入后的结果参与后续计算）。支持 + - * / % ^、比较与三元表达式，函数：min / max / floor / ceil / round / abs / sqrt / pow / clamp(v,a,b) / if(条件,真值,假值) / log / exp。属性名可以用中文。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">数值表 <small>LEVEL TABLE · 基准（最低 ~ 最高）</small></div>
      <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:520px;border:none;border-radius:0"><table class="tbl" id="stWide"><thead id="stHead"></thead><tbody id="stBody"><tr><td colspan="4" style="color:var(--dim)">点“生成数值表”</td></tr></tbody></table></div></div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">错误与说明 <small>DIAGNOSTICS</small></div>
        <div class="tpanel-b"><div class="out" id="stOut" style="min-height:70px;font-size:12px;line-height:1.8">生成后显示解析结果与每级成长。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">单属性逐级明细 <small>DETAIL</small><span class="ph-r"><select id="stProp" style="height:26px;min-width:100px"></select></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:370px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>等级</th><th class="num">基准</th><th class="num">最低</th><th class="num">最高</th><th class="num">较上级成长</th><th class="num">成长率</th></tr></thead><tbody id="stDetail"><tr><td colspan="6" style="color:var(--dim)">生成后显示</td></tr></tbody></table></div></div>
      </div>
    </div>
  </div>`;

  function roundBy(v, mode) { if (mode === 'floor') return Math.floor(v); if (mode === 'ceil') return Math.ceil(v); if (mode === 'none') return v; return Math.round(v); }
  function fmtNum(v) { if (!isFinite(v)) return '—'; return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(Math.round(v * 100) / 100); }
  function parseRows() {
    var rows = [], names = {}, lines = $('#stTable').value.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
      var p = line.split(/[,\t]/).map(function (x) { return x.trim(); });
      if (p.length < 2) throw new Error('第 ' + (i + 1) + ' 行需要至少 2 列：属性名,公式');
      var name = p[0], expr = p[1], mode = (p[2] || 'round').toLowerCase(), floatPct = p[3] === undefined || p[3] === '' ? 0 : parseFloat(p[3]);
      if (!/^[A-Za-z_\u4e00-\u9fa5][A-Za-z0-9_\u4e00-\u9fa5]*$/.test(name)) throw new Error('第 ' + (i + 1) + ' 行属性名无效（只能用中英文、数字、下划线，不能以数字开头）');
      if (name === 'lv' || name === 'base' || name === 'pi' || name === 'e') throw new Error('第 ' + (i + 1) + ' 行属性名不能使用内置变量 ' + name);
      if (names[name]) throw new Error('第 ' + (i + 1) + ' 行属性名重复：' + name);
      if (!expr) throw new Error('第 ' + (i + 1) + ' 行公式为空');
      if (['round', 'floor', 'ceil', 'none'].indexOf(mode) < 0) throw new Error('第 ' + (i + 1) + ' 行取整方式只能是 round / floor / ceil / none');
      if (!isFinite(floatPct) || floatPct < 0 || floatPct > 100) throw new Error('第 ' + (i + 1) + ' 行品质浮动需在 0 ~ 100 之间');
      names[name] = 1; rows.push({ name: name, expr: expr, mode: mode, floatPct: floatPct });
    }
    if (!rows.length) throw new Error('公式表为空');
    return rows;
  }
  function run(silent) {
    var rows, maxLv, base;
    try {
      rows = parseRows(); maxLv = Math.max(1, Math.min(999, parseInt($('#stMax').value, 10) || 30)); base = parseFloat($('#stBase').value) || 0;
    } catch (e) { GK.toast(e.message, 'err'); $('#stOut').innerHTML = '<b style="color:#e05d5d">配置错误：</b>' + GK.esc(e.message); return; }
    var levels = [], prev = {};
    for (var lv = 1; lv <= maxLv; lv++) {
      var vars = { lv: lv, base: base }, rec = { lv: lv, stats: {} };
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i], val;
        try { val = GK.expr(r.expr, vars); } catch (e) { GK.toast('第 ' + (i + 1) + ' 行 ' + r.name + ' 在 ' + lv + ' 级出错：' + e.message, 'err'); $('#stOut').innerHTML = '<b style="color:#e05d5d">公式错误：</b>' + GK.esc(r.name) + '（第 ' + (i + 1) + ' 行，等级 ' + lv + '）：' + GK.esc(e.message); return; }
        var v = roundBy(val, r.mode), min, max;
        if (r.mode === 'none') { min = val * (1 - r.floatPct / 100); max = val * (1 + r.floatPct / 100); }
        else { min = roundBy(val * (1 - r.floatPct / 100), r.mode); max = roundBy(val * (1 + r.floatPct / 100), r.mode); }
        vars[r.name] = v;
        rec.stats[r.name] = { base: val, val: v, min: min, max: max, growth: lv === 1 ? 0 : v - prev[r.name], floatPct: r.floatPct };
      }
      prev = {}; rows.forEach(function (r2) { prev[r2.name] = rec.stats[r2.name].val; });
      levels.push(rec);
    }
    last = { rows: rows, maxLv: maxLv, base: base, levels: levels };
    render();
    if (!silent) GK.toast('已生成 1 ~ ' + maxLv + ' 级、' + rows.length + ' 项属性');
  }
  function render() {
    if (!last) return;
    var rows = last.rows, lvls = last.levels;
    $('#stPill').textContent = lvls.length + ' 级 × ' + rows.length + ' 属性';
    $('#stHead').innerHTML = '<tr><th>等级</th>' + rows.map(function (r) { return '<th class="num">' + GK.esc(r.name) + (r.floatPct ? ' <small style="color:var(--sub)">±' + r.floatPct + '%</small>' : '') + '</th>'; }).join('') + '</tr>';
    $('#stBody').innerHTML = lvls.map(function (rec) {
      return '<tr><td class="mono">' + rec.lv + '</td>' + rows.map(function (r) {
        var s = rec.stats[r.name];
        var sub = s.floatPct ? '<div style="font-size:10.5px;color:var(--sub);line-height:1.3">' + fmtNum(s.min) + ' ~ ' + fmtNum(s.max) + '</div>' : '';
        return '<td class="num"><b>' + fmtNum(s.val) + '</b>' + sub + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var sel = $('#stProp'); var cur = sel.value || rows[0].name;
    sel.innerHTML = rows.map(function (r) { return '<option value="' + GK.esc(r.name) + '">' + GK.esc(r.name) + '</option>'; }).join('');
    sel.value = rows.some(function (r) { return r.name === cur; }) ? cur : rows[0].name;
    renderDetail();
    var first = lvls[0], lastLv = lvls[lvls.length - 1];
    var info = rows.map(function (r) {
      var a = first.stats[r.name].val, b = lastLv.stats[r.name].val, g = (b - a) / Math.max(1, lvls.length - 1);
      return '<div>' + GK.esc(r.name) + '：1 级 <b>' + fmtNum(a) + '</b> → ' + last.maxLv + ' 级 <b>' + fmtNum(b) + '</b>，平均每级 +' + fmtNum(Math.round(g * 100) / 100) + '</div>';
    }).join('');
    $('#stOut').innerHTML = info + '<div class="hint" style="margin-top:6px">取整作用于基准值和上下限；后续属性引用的是取整后的基准值。品质浮动为 0 时最低 = 最高 = 基准。</div>';
  }
  function renderDetail() {
    if (!last) return; var name = $('#stProp').value, rows = last.rows, lvls = last.levels;
    $('#stDetail').innerHTML = lvls.map(function (rec) {
      var s = rec.stats[name], prevV = rec.lv === 1 ? null : lvls[rec.lv - 2].stats[name].val, growth = rec.lv === 1 ? '—' : (s.val - prevV >= 0 ? '+' : '') + fmtNum(s.val - prevV);
      var rate = prevV ? ((s.val - prevV) / Math.abs(prevV) * 100).toFixed(1) + '%' : '—';
      return '<tr><td class="mono">' + rec.lv + '</td><td class="num"><b>' + fmtNum(s.val) + '</b></td><td class="num">' + fmtNum(s.min) + '</td><td class="num">' + fmtNum(s.max) + '</td><td class="num">' + growth + '</td><td class="num">' + rate + '</td></tr>';
    }).join('');
  }
  $('#stRun').onclick = function () { run(); };
  $('#stProp').onchange = renderDetail;
  $('#stReset').onclick = function () { $('#stTable').value = DEFAULT_TABLE; $('#stMax').value = 30; $('#stBase').value = 0; run(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#stRun').onclick = function () { run(); };
  $('#stCsv').onclick = function () {
    if (!last) { GK.toast('先生成数值表', 'err'); return; }
    var h = ['等级'], rws = [];
    last.rows.forEach(function (r) { h.push(r.name + '_基准', r.name + '_最低', r.name + '_最高', r.name + '_成长'); });
    rws.push(h);
    last.levels.forEach(function (rec) {
      var line = [rec.lv];
      last.rows.forEach(function (r) { var s = rec.stats[r.name]; line.push(s.val, s.min, s.max, s.growth); });
      rws.push(line);
    });
    GK.download('stat-table-lv' + last.maxLv + '.csv', '\uFEFF' + GK.csvEncode(rws), 'text/csv;charset=utf-8');
  };
  $('#stJson').onclick = function () {
    if (!last) { GK.toast('先生成数值表', 'err'); return; }
    var out = { maxLv: last.maxLv, base: last.base, properties: last.rows.map(function (r) { return { name: r.name, formula: r.expr, round: r.mode, floatPct: r.floatPct }; }), rows: last.levels.map(function (rec) { var o = { lv: rec.lv }; last.rows.forEach(function (r) { var s = rec.stats[r.name]; o[r.name] = { base: s.val, min: s.min, max: s.max, growth: s.growth }; }); return o; }) };
    GK.download('stat-table-lv' + last.maxLv + '.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  };
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 300);
  ['#stTable', '#stMax', '#stBase'].forEach(function (s) { $(s).addEventListener('input', deb); });
  run(true);
});