/* 边界值 / 测试用例生成器：等价类 + 边界点 + 异常输入 + 组合测试，导出 CSV / JSON */
GK.registerTool('test-cases', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var TYPES = [['int', '整数'], ['float', '小数'], ['string', '字符串']];
  var DEMO = [
    { name: '玩家等级', type: 'int', min: '1', max: '100', required: true, maxLen: '' },
    { name: '金币数量', type: 'int', min: '0', max: '999999', required: true, maxLen: '' },
    { name: '昵称', type: 'string', min: '', max: '', required: true, maxLen: '12' },
    { name: '折扣率', type: 'float', min: '0', max: '100', required: true, maxLen: '' },
    { name: '备注', type: 'string', min: '', max: '', required: false, maxLen: '50' }
  ];
  var fields = JSON.parse(JSON.stringify(DEMO));
  root.innerHTML = `
  <style>
    #tcFieldsTable input, #tcFieldsTable select { width:100%; border:1px solid var(--line); border-radius:4px; background:var(--bg); color:var(--text); padding:3px 5px; font-size:11.5px; height:26px; }
    #tcFieldsTable td { padding:4px 5px; vertical-align:middle; }
    #tcBody code { font-size:11px; word-break:break-all; }
  </style>
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">字段定义 <small>FIELDS</small><span class="ph-r"><span class="pill" id="tcPill">—</span><button class="btn xs" id="tcAdd">＋ 添加字段</button><button class="btn xs ghost" id="tcDemo">载入示例</button></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" id="tcFieldsTable" style="border:none;border-radius:0">
            <table class="tbl"><thead><tr><th style="min-width:96px">字段名</th><th style="width:74px">类型</th><th style="width:78px">最小值</th><th style="width:86px">最大值</th><th style="width:50px;text-align:center">必填</th><th style="width:76px">最大长度</th><th style="width:30px"></th></tr></thead><tbody id="tcFieldsBody"></tbody></table>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">测试用例 <small>TEST CASES</small><span class="ph-r"><label class="chk" style="margin:0"><input type="checkbox" id="tcCombos" checked>附加双字段组合测试</label><button class="btn xs ghost" id="tcRun">重新生成</button></span></div>
        <div class="tpanel-b">
          <div class="stat-row" id="tcStats"></div>
          <div id="tcNotes" style="margin:8px 0"></div>
          <div class="tbl-wrap" style="max-height:380px"><table class="tbl"><thead><tr><th style="width:62px">用例</th><th>字段</th><th style="width:78px">类别</th><th>输入值</th><th>预期结果</th><th style="width:34%">说明</th></tr></thead><tbody id="tcBody"></tbody></table></div>
          <div class="btn-group" style="margin-top:9px">
            <button class="btn sm" id="tcCsv">导出 CSV</button>
            <button class="btn sm" id="tcJson">导出 JSON</button>
            <button class="btn sm ghost" id="tcCopy">复制用例表</button>
          </div>
        </div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">等价类划分 <small>EQUIVALENCE CLASSES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>字段</th><th>有效等价类</th><th>无效等价类</th></tr></thead><tbody id="tcClassBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">生成规则 <small>RULES</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">每个字段先划等价类，再针对边界逐点取值</p>
          <ul>
            <li><b>数值字段：</b>自动覆盖 最小−1 / 最小值 / 最小+1 / 最大值−1 / 最大值 / 最大+1 / 0 / 1 / −1 / 空 / 非数字；整数还会加小数测试。</li>
            <li><b>字符串字段：</b>覆盖 空 / 纯空格 / 1 字符 / 最大长度−1 / 最大长度 / 最大长度+1 / 超长 / 特殊字符 / 中文 / emoji。</li>
            <li><b>预期结果：</b>按当前字段的上下限、必填和最大长度自动判定“有效”或“无效：原因”，字段改了以后用例会同步更新。</li>
            <li><b>组合测试：</b>对相邻字段两两组合“都有效 / 前者无效 / 后者无效 / 都无效”，最多附加 60 条。</li>
          </ul>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">口径说明 <small>NOTES</small></div>
        <div class="tpanel-b"><div class="hint" style="line-height:1.8">长度按 JavaScript 字符串长度（UTF-16 码元）计算，emoji 通常占 2 个长度，这与多数前端 maxlength 行为一致。导出的 CSV 带 BOM，可直接用 Excel 打开。</div></div>
      </div>
    </div>
  </div>`;
  var lastCases = [], lastClasses = [];
  function esc(s) { return GK.esc(String(s == null ? '' : s)); }
  function renderFields() {
    $n('tcFieldsBody').innerHTML = fields.map(function (f, i) {
      return '<tr data-fi="' + i + '">' +
        '<td><input type="text" data-fk="name" value="' + esc(f.name) + '" placeholder="字段名"></td>' +
        '<td><select data-fk="type">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></td>' +
        '<td><input type="number" data-fk="min" value="' + esc(f.min) + '"' + (f.type === 'string' ? ' disabled' : '') + ' placeholder="—"></td>' +
        '<td><input type="number" data-fk="max" value="' + esc(f.max) + '"' + (f.type === 'string' ? ' disabled' : '') + ' placeholder="—"></td>' +
        '<td style="text-align:center"><input type="checkbox" data-fk="required"' + (f.required ? ' checked' : '') + ' style="width:auto;height:auto"></td>' +
        '<td><input type="number" data-fk="maxLen" min="1" value="' + esc(f.maxLen) + '"' + (f.type === 'string' ? '' : ' disabled') + ' placeholder="' + (f.type === 'string' ? '如 12' : '—') + '"></td>' +
        '<td><button class="grp-del" data-delfield="' + i + '" title="删除字段">×</button></td></tr>';
    }).join('') || '<tr><td colspan="7" style="color:var(--dim);padding:12px">还没有字段，点右上角“添加字段”。</td></tr>';
  }
  function numText(n) { var r = Math.round(n * 10000) / 10000; return String(r); }
  function displayVal(v) {
    if (v === '') return '(空字符串)';
    if (v.indexOf('\n') >= 0 || /\n/.test(v)) return JSON.stringify(v.slice(0, 20)) + '…';
    if (v.length > 30) return JSON.stringify(v.slice(0, 22)) + ' …（共 ' + v.length + ' 字符）';
    return JSON.stringify(v);
  }
  function judgeNumeric(f, raw) {
    var lo = parseFloat(f.min), hi = parseFloat(f.max);
    if (raw === '') return f.required ? { ok: false, exp: '无效：必填项为空' } : { ok: true, exp: '有效：可留空' };
    if (!/^-?\d+(\.\d+)?$/.test(raw)) return { ok: false, exp: '无效：不是合法数字' };
    var v = parseFloat(raw);
    if (f.type === 'int' && Math.abs(v - Math.round(v)) > 1e-9) return { ok: false, exp: '无效：必须是整数' };
    if (isFinite(lo) && v < lo) return { ok: false, exp: '无效：低于最小值 ' + numText(lo) };
    if (isFinite(hi) && v > hi) return { ok: false, exp: '无效：高于最大值 ' + numText(hi) };
    return { ok: true, exp: '有效：在 [' + (isFinite(lo) ? numText(lo) : '-∞') + ', ' + (isFinite(hi) ? numText(hi) : '+∞') + '] 内' };
  }
  function judgeString(f, raw) {
    var maxLen = parseInt(f.maxLen, 10);
    if (raw === '') return f.required ? { ok: false, exp: '无效：必填项为空' } : { ok: true, exp: '有效：可留空' };
    if (raw.trim() === '') return f.required ? { ok: false, exp: '无效：纯空格视为空' } : { ok: true, exp: '有效：允许空格' };
    if (isFinite(maxLen) && maxLen > 0 && raw.length > maxLen) return { ok: false, exp: '无效：长度超过 ' + maxLen + '（实际 ' + raw.length + '）' };
    return { ok: true, exp: '有效：长度 ' + raw.length + (isFinite(maxLen) && maxLen > 0 ? ' / ' + maxLen : '') };
  }
  function judge(f, raw) { return f.type === 'string' ? judgeString(f, raw) : judgeNumeric(f, raw); }
  function genFieldCases(f, idx) {
    var out = [], name = f.name || ('字段' + (idx + 1)), seenRaw = {};
    function push(cat, raw, disp, note) {
      if (seenRaw[raw]) return;
      seenRaw[raw] = 1;
      var j = judge(f, raw);
      out.push({ field: name, type: f.type, category: cat, raw: raw, input: disp != null ? disp : displayVal(raw), expected: j.exp, valid: j.ok, note: note || '' });
    }
    if (f.type === 'string') {
      var ml = parseInt(f.maxLen, 10); if (!isFinite(ml) || ml < 1) ml = 20;
      var typ = '星原玩家';
      if (typ.length > ml) typ = typ.slice(0, ml);
      push('等价类', typ, JSON.stringify(typ), '典型合法字符串');
      if (!f.required) push('等价类', '', '(空字符串)', '非必填字段允许为空');
      else push('边界值', '', '(空字符串)', '必填字段为空');
      push('边界值', 'a', '"a"', '1 个字符');
      if (ml >= 2) push('边界值', 'a'.repeat(ml - 1), '"' + 'a'.repeat(Math.min(ml - 1, 12)) + (ml - 1 > 12 ? '…"' : '"') + ' (长度 ' + (ml - 1) + ')', '最大长度 − 1');
      push('边界值', 'a'.repeat(ml), '"' + 'a'.repeat(Math.min(ml, 12)) + (ml > 12 ? '…"' : '"') + ' (长度 ' + ml + ')', '最大长度');
      push('边界值', 'a'.repeat(ml + 1), '"' + 'a'.repeat(Math.min(ml + 1, 12)) + (ml > 11 ? '…"' : '"') + ' (长度 ' + (ml + 1) + ')', '最大长度 + 1');
      if (ml < 255) push('异常输入', 'a'.repeat(255), '"a" × 255', '超长字符串（255 字符）');
      push('异常输入', '   ', '"   "（3 个空格）', '纯空格');
      var sp = '!@#$%^&*()_+-=[]{};:,.?/';
      push('等价类', sp.slice(0, Math.min(sp.length, ml)), JSON.stringify(sp.slice(0, Math.min(sp.length, ml))), '特殊字符');
      push('等价类', '星原测试角色'.slice(0, ml), JSON.stringify('星原测试角色'.slice(0, ml)), '中文字符');
      push('异常输入', 'A中B', '"A中B"（长度 3）', '中英混合 / 非 ASCII 字符');
      // dedupe raw duplicates that have same display? keep intentional cases
      return out;
    }
    var lo = parseFloat(f.min), hi = parseFloat(f.max);
    if (!isFinite(lo)) lo = 0;
    if (!isFinite(hi)) hi = 100;
    if (hi < lo) { var tmp = lo; lo = hi; hi = tmp; }
    var mid = f.type === 'int' ? Math.round((lo + hi) / 2) : Math.round((lo + hi) / 2 * 100) / 100;
    push('等价类', numText(mid), numText(mid), '范围内典型值');
    push('边界值', numText(lo), numText(lo), '最小值');
    push('边界值', numText(hi), numText(hi), '最大值');
    if (hi - lo >= 2) {
      push('边界值', numText(lo + 1), numText(lo + 1), '最小值 + 1');
      push('边界值', numText(hi - 1), numText(hi - 1), '最大值 − 1');
    }
    push('边界值', numText(lo - 1), numText(lo - 1), '最小值 − 1');
    push('边界值', numText(hi + 1), numText(hi + 1), '最大值 + 1');
    if (!(lo <= 0 && 0 <= hi)) push('异常输入', '0', '0', '0 不在范围内');
    if (!(lo <= 1 && 1 <= hi)) push('异常输入', '1', '1', '1 不在范围内');
    if (0 >= lo && 0 <= hi) push('边界值', '-1', '-1', '负数（-1）');
    else if (!(lo <= -1 && -1 <= hi)) push('异常输入', '-1', '-1', '负数（-1）');
    push('边界值', '', '(空)', '空值');
    push('异常输入', 'abc', '"abc"', '非数字字符');
    push('异常输入', '1e12', '1e12（科学计数 / 超大值）', '超大数值');
    if (f.type === 'int') push('异常输入', String(lo + 0.5), numText(lo + 0.5), '整数字段输入小数');
    return out;
  }
  function validSample(f) {
    if (f.type === 'string') { var ml = parseInt(f.maxLen, 10) || 8; return '星原'.slice(0, Math.max(1, Math.min(4, ml))); }
    var lo = parseFloat(f.min), hi = parseFloat(f.max); if (!isFinite(lo)) lo = 0; if (!isFinite(hi)) hi = 100; if (hi < lo) { var t = lo; lo = hi; hi = t; }
    var v = lo + Math.min(1, (hi - lo) / 2); if (f.type === 'int') v = Math.round((lo + hi) / 2);
    return numText(f.type === 'float' ? Math.round(v * 100) / 100 : v);
  }
  function invalidSample(f) {
    if (f.type === 'string') { var ml = parseInt(f.maxLen, 10) || 12; return 'a'.repeat(ml + 1); }
    var lo = parseFloat(f.min), hi = parseFloat(f.max); if (!isFinite(lo)) lo = 1; if (!isFinite(hi)) hi = 100;
    return numText(lo - 1);
  }
  function generate() {
    var cases = [], classes = [];
    var names = {};
    fields.forEach(function (f, i) {
      var nm = String(f.name || '').trim();
      if (names[nm]) cases.push({ field: nm, type: f.type, category: '提示', raw: '', input: '—', expected: '字段名重复', valid: false, note: '字段名重复，建议改成唯一名字' });
      names[nm] = 1;
      genFieldCases(f, i).forEach(function (c) { cases.push(c); });
      if (f.type === 'string') {
        var ml = parseInt(f.maxLen, 10) || 20;
        classes.push({ field: nm || ('字段' + (i + 1)), valid: '非空字符串且长度 ≤ ' + ml + '（含中文、特殊字符）' + (f.required ? '' : '；允许为空'), invalid: '长度 > ' + ml + '、超长 255、' + (f.required ? '空字符串、纯空格、' : '') + '（emoji 按 UTF-16 长度判断）' });
      } else {
        var lo = parseFloat(f.min), hi = parseFloat(f.max);
        if (!isFinite(lo)) lo = 0; if (!isFinite(hi)) hi = 100; if (hi < lo) { var t = lo; lo = hi; hi = t; }
        classes.push({ field: nm || ('字段' + (i + 1)), valid: '[' + numText(lo) + ', ' + numText(hi) + '] 内的' + (f.type === 'int' ? '整数' : '小数') + (f.required ? '' : '；允许为空'), invalid: '小于 ' + numText(lo) + '、大于 ' + numText(hi) + '、非数字、' + (f.required ? '空值、' : '') + (f.type === 'int' ? '小数、' : '') + '超大值' });
      }
    });
    // pairwise combos
    if ($n('tcCombos').checked && fields.length >= 2) {
      var comboCount = 0;
      function shortVal(v) { if (v === '') return '(空)'; return v.length > 14 ? '"' + v.slice(0, 9) + '…"（' + v.length + ' 字符）' : JSON.stringify(v); }
      for (var i = 0; i < fields.length - 1 && comboCount < 60; i++) {
        var a = fields[i], b = fields[i + 1];
        var an = a.name || ('字段' + (i + 1)), bn = b.name || ('字段' + (i + 2));
        var av = validSample(a), ai = invalidSample(a), bv = validSample(b), bi = invalidSample(b);
        var combos = [
          [av, bv, true, '有效：两个字段都合法'],
          [ai, bv, false, '无效：' + an + ' 非法（' + shortVal(ai) + '）'],
          [av, bi, false, '无效：' + bn + ' 非法（' + shortVal(bi) + '）'],
          [ai, bi, false, '无效：' + an + ' 与 ' + bn + ' 同时非法']
        ];
        combos.forEach(function (cb) {
          if (comboCount >= 60) return;
          var rawA = cb[0], rawB = cb[1], dispA = shortVal(rawA), dispB = shortVal(rawB);
          cases.push({ field: an + ' + ' + bn, type: '组合', category: '组合测试', raw: dispA + ' ; ' + dispB, input: an + '=' + dispA + '；' + bn + '=' + dispB, expected: cb[3], valid: cb[2], note: '双字段合法 / 非法组合，验证错误提示优先级与提交拦截' });
          comboCount++;
        });
      }
    }
    return { cases: cases, classes: classes };
  }
  function run() {
    var g = generate(); lastCases = g.cases; lastClasses = g.classes;
    var validN = lastCases.filter(function (c) { return c.valid; }).length, invalidN = lastCases.filter(function (c) { return !c.valid && c.category !== '提示'; }).length;
    $n('tcPill').textContent = lastCases.length + ' 条用例 · ' + fields.length + ' 个字段';
    $n('tcStats').innerHTML =
      '<div class="stat"><b>' + fields.length + '</b><span>字段数</span></div>' +
      '<div class="stat"><b>' + lastCases.length + '</b><span>测试用例总数</span></div>' +
      '<div class="stat ok"><b>' + validN + '</b><span>有效用例</span></div>' +
      '<div class="stat bad"><b>' + invalidN + '</b><span>无效 / 异常用例</span></div>';
    var badFields = fields.filter(function (f) { return !String(f.name || '').trim(); }).length;
    $n('tcNotes').innerHTML = badFields ? '<div class="tnote err">有 ' + badFields + ' 个字段还没写名称，用例里会临时用“字段N”代替。</div>' : '<div class="tnote ok">字段定义完整，修改任意输入后用例表会实时重建。</div>';
    $n('tcBody').innerHTML = lastCases.map(function (c, i) {
      var id = 'TC-' + String(i + 1).padStart(3, '0');
      return '<tr><td class="mono" style="font-size:11px"><b>' + id + '</b></td><td style="font-size:12px"><b>' + esc(c.field) + '</b><br><span style="font-size:10.5px;color:var(--dim)">' + esc(c.type) + '</span></td><td><span class="pill ' + (c.category === '边界值' ? '' : c.category === '组合测试' ? 'ok' : '') + '" style="font-size:10px">' + esc(c.category) + '</span></td><td><code>' + esc(c.input) + '</code></td><td style="font-size:11.5px;color:' + (c.valid ? '#248e47' : '#c0392b') + ';font-weight:600">' + esc(c.expected) + '</td><td style="font-size:11px;color:var(--sub)">' + esc(c.note) + '</td></tr>';
    }).join('') || '<tr><td colspan="6" style="color:var(--dim)">添加字段后自动生成用例</td></tr>';
    $n('tcClassBody').innerHTML = lastClasses.map(function (c) { return '<tr><td><b>' + esc(c.field) + '</b></td><td style="font-size:11.5px;color:var(--sub);line-height:1.65">' + esc(c.valid) + '</td><td style="font-size:11.5px;color:var(--sub);line-height:1.65">' + esc(c.invalid) + '</td></tr>'; }).join('') || '<tr><td colspan="3" style="color:var(--dim)">暂无字段</td></tr>';
    ctx.touchState({ undo: false });
  }
  var debRun = GK.debounce(function () { run(); ctx.touchState(); }, 260);
  $n('tcFieldsBody').addEventListener('input', function (e) {
    var tr = e.target.closest('tr'), k = e.target.getAttribute('data-fk'); if (!tr || !k) return;
    var i = Number(tr.dataset.fi), f = fields[i]; if (!f) return;
    if (k === 'required') f.required = e.target.checked; else f[k] = e.target.value;
    debRun();
  });
  $n('tcFieldsBody').addEventListener('change', function (e) {
    var tr = e.target.closest('tr'), k = e.target.getAttribute('data-fk'); if (!tr || !k) return;
    var i = Number(tr.dataset.fi), f = fields[i]; if (!f) return;
    if (k === 'type') { f.type = e.target.value; renderFields(); run(); ctx.touchState(); return; }
    if (k === 'required') f.required = e.target.checked; else f[k] = e.target.value;
    run(); ctx.touchState();
  });
  $n('tcFieldsBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-delfield]'); if (!b) return;
    fields.splice(Number(b.getAttribute('data-delfield')), 1); renderFields(); run(); ctx.touchState();
  });
  $n('tcAdd').addEventListener('click', function () {
    fields.push({ name: '字段' + (fields.length + 1), type: 'int', min: '1', max: '10', required: true, maxLen: '' });
    renderFields(); run(); ctx.touchState();
    var lastRow = $n('tcFieldsBody').querySelector('tr:last-child input[data-fk="name"]'); if (lastRow) lastRow.select();
  });
  $n('tcDemo').addEventListener('click', function () { fields = JSON.parse(JSON.stringify(DEMO)); $n('tcCombos').checked = true; renderFields(); run(); ctx.touchState(); GK.toast('已载入 5 个字段的示例'); });
  $n('tcCombos').addEventListener('change', function () { run(); ctx.touchState(); });
  $n('tcRun').addEventListener('click', function () { run(); });
  $n('tcCsv').addEventListener('click', function () {
    var rows = [['用例编号', '字段', '类型', '测试类别', '输入值', '预期结果', '是否有效', '说明']];
    lastCases.forEach(function (c, i) { rows.push(['TC-' + String(i + 1).padStart(3, '0'), c.field, c.type, c.category, c.input, c.expected, c.valid ? '有效' : '无效', c.note]); });
    GK.download('test-cases.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  });
  $n('tcJson').addEventListener('click', function () {
    GK.download('test-cases.json', JSON.stringify({ format: 'dev-toolbox.test-cases', generatedAt: new Date().toISOString(), fields: fields, equivalenceClasses: lastClasses, cases: lastCases.map(function (c, i) { return Object.assign({ id: 'TC-' + String(i + 1).padStart(3, '0') }, c); }) }, null, 2), 'application/json;charset=utf-8');
  });
  $n('tcCopy').addEventListener('click', function () {
    var lines = ['字段\t类别\t输入值\t预期结果'];
    lastCases.forEach(function (c) { lines.push(c.field + '\t' + c.category + '\t' + c.input + '\t' + c.expected); });
    GK.copy(lines.join('\n'));
  });
  ctx.registerState({
    full: true,
    get: function () { return { fields: JSON.parse(JSON.stringify(fields)), combos: $n('tcCombos').checked }; },
    set: function (v) { if (!v || !Array.isArray(v.fields)) return; fields = v.fields; if (typeof v.combos === 'boolean') $n('tcCombos').checked = v.combos; renderFields(); run(); }
  });
  function refreshAll() { renderFields(); run(); }
  refreshAll();
  var deb = GK.debounce(function () { run(); ctx.touchState({ undo: false }); }, 500);
  // expose
  root.__tc = { generate: generate, getCases: function () { return lastCases; } };
});