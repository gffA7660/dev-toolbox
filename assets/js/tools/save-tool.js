/* 存档对比 / 合并 / 版本迁移 / 批量校验 */
GK.registerTool('save-tool', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var diffRows = [], batchRows = [];
  var SAMPLE_A = '{\n  "version": 1,\n  "timestamp": 1766000000000,\n  "level": 12,\n  "gold": 320,\n  "player": { "name": "星原旅人", "hp": 180, "mp": 40 },\n  "items": [ { "id": "wood", "n": 12 }, { "id": "stone", "n": 5 } ],\n  "flags": { "met_chief": true }\n}';
  var SAMPLE_B = '{\n  "version": 2,\n  "timestamp": 1766003600000,\n  "level": 14,\n  "gold": 280,\n  "player": { "name": "星原旅人", "hp": 220, "mp": 55, "title": "村子的朋友" },\n  "items": [ { "id": "wood", "n": 9 }, { "id": "twilight_iron", "n": 3 } ],\n  "flags": { "met_chief": true, "chief_gift": true },\n  "newField": "cloud-save"\n}';
  var SAMPLE_SCHEMA = '{\n  "version": "number",\n  "gold": "number",\n  "level": "number",\n  "player": { "name": "string", "hp": "number", "mp": "number" },\n  "items": "array",\n  "flags": "object"\n}';

  root.innerHTML = `
  <div class="tgrid c2">
    <div class="tpanel">
      <div class="tpanel-h">存档 A（本地 / 改前） <small>SAVE A</small><span class="ph-r"><button class="btn sm ghost" id="svSampleA">载入示例</button><button class="btn sm ghost" id="svClearA">清空</button></span></div>
      <div class="tpanel-b"><textarea id="svA" class="mono" rows="11" placeholder="粘贴存档 A 的 JSON" spellcheck="false"></textarea></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">存档 B（云端 / 改后） <small>SAVE B</small><span class="ph-r"><button class="btn sm ghost" id="svSampleB">载入示例</button><button class="btn sm ghost" id="svClearB">清空</button></span></div>
      <div class="tpanel-b"><textarea id="svB" class="mono" rows="11" placeholder="粘贴存档 B 的 JSON" spellcheck="false"></textarea></div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">字段对比 <small>FIELD DIFF</small><span class="ph-r"><input type="text" id="svFilter" placeholder="过滤路径 / 值…" style="height:26px;width:180px"><button class="btn sm primary" id="svDiffBtn">对比 A / B</button></span></div>
    <div class="tpanel-b">
      <div class="stat-row" id="svDiffStats">
        <div class="stat"><b id="svAdd">0</b><span>新增字段</span></div>
        <div class="stat"><b id="svDel">0</b><span>删除字段</span></div>
        <div class="stat"><b id="svChg">0</b><span>修改字段</span></div>
        <div class="stat"><b id="svSame">—</b><span>对比结论</span></div>
      </div>
      <div class="tbl-wrap" style="max-height:280px;margin-top:10px;border:1px solid var(--line);border-radius:5px"><table class="tbl"><thead><tr><th>字段路径</th><th>存档 A</th><th>存档 B</th><th>变化</th></tr></thead><tbody id="svDiffBody"><tr><td colspan="4" style="color:var(--dim)">粘贴两份存档后点“对比 A / B”。</td></tr></tbody></table></div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">合并存档 <small>MERGE</small><span class="ph-r"><span class="pill" id="svMergePill">—</span></span></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end">
          <label class="f"><span>默认合并策略</span><select id="svStrategy">
            <option value="b">以 B 为准（保留 A 独有字段）</option>
            <option value="a">以 A 为准（仅补 B 缺失字段）</option>
            <option value="newer">时间戳较新的一方</option>
            <option value="level">等级较高的一方</option>
          </select></label>
          <button class="btn sm primary" id="svMergeBtn">生成合并结果</button>
          <button class="btn sm ghost" id="svMergeDl">下载合并 JSON</button>
        </div>
        <label class="f" style="margin-top:8px"><span>逐字段覆盖规则 <em>每行：路径=left | right | newer | max | min（如 player.hp=left）</em></span>
          <textarea id="svRules" class="mono" rows="3" placeholder="player.name=left&#10;gold=max&#10;flags.chief_gift=right" spellcheck="false"></textarea></label>
        <textarea id="svMergeOut" class="mono" rows="8" readonly style="width:100%;margin-top:8px" placeholder="合并结果显示在这里"></textarea>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">版本迁移 + 字段校验 <small>MIGRATION · SCHEMA</small><span class="ph-r"><span class="pill" id="svMigPill">—</span></span></div>
      <div class="tpanel-b">
        <label class="f"><span>待迁移存档 <em>留空则用上面的存档 A</em></span><textarea id="svMigIn" class="mono" rows="3" placeholder="默认取存档 A" spellcheck="false"></textarea></label>
        <label class="f" style="margin-top:6px"><span>迁移脚本 <em>每个步骤写成“步骤名:”开头，下面填 JS 函数体，变量 save 可读写；例：save.gold = save.gold || 0;</em></span>
          <textarea id="svSteps" class="mono" rows="4" placeholder="v1 → v2:&#10;save.version = 2;&#10;save.gold = save.gold || 0;&#10;save.player.title = save.player.title || '新手';&#10;&#10;v2 → v3:&#10;save.version = 3;&#10;save.items = (save.items || []).map(i => ({ id: i.id, n: i.n == null ? 1 : i.n }));" spellcheck="false"></textarea></label>
        <label class="f" style="margin-top:6px"><span>字段结构（JSON，值为 string / number / boolean / array / object 或嵌套对象）</span>
          <textarea id="svSchema" class="mono" rows="3" placeholder='{"version":"number","gold":"number","player":{"name":"string"}}' spellcheck="false"></textarea></label>
        <div class="rowf" style="margin-top:8px">
          <button class="btn sm ghost" id="svMigSample">载入迁移示例</button>
          <button class="btn sm primary" id="svMigBtn">运行迁移</button>
          <button class="btn sm ghost" id="svMigDl">下载迁移结果</button>
          <span style="flex:1"></span>
          <span class="hint" style="margin:0">只有本机执行，不会上传</span>
        </div>
        <div class="out" id="svMigLog" style="margin-top:8px;max-height:150px;overflow:auto;min-height:44px">还没有运行迁移。</div>
        <textarea id="svMigOut" class="mono" rows="5" readonly style="width:100%;margin-top:8px" placeholder="迁移结果"></textarea>
      </div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">批量存档校验 <small>BATCH VALIDATE</small><span class="ph-r"><label class="btn sm ghost" style="height:25px">选择多个 JSON 文件<input type="file" id="svBatchFiles" accept=".json,application/json" multiple hidden></label><span class="pill" id="svBatchPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="tgrid c2">
        <label class="f"><span>每行一个存档 JSON（也从上方文件读取）</span><textarea id="svBatch" class="mono" rows="6" placeholder='{"version":3,"gold":280,"level":14,"player":{"name":"A","hp":220,"mp":55},"items":[],"flags":{}}' spellcheck="false"></textarea></label>
        <div class="f"><span>批量结果</span><div class="tbl-wrap" style="max-height:145px;border:1px solid var(--line);border-radius:5px"><table class="tbl"><thead><tr><th>#</th><th>版本</th><th>结果</th><th>问题</th></tr></thead><tbody id="svBatchBody"><tr><td colspan="4" style="color:var(--dim)">点“批量校验”</td></tr></tbody></table></div></div>
      </div>
      <div class="rowf" style="margin-top:8px"><button class="btn sm primary" id="svBatchBtn">批量校验</button><button class="btn sm ghost" id="svBatchClear">清空批量输入</button><span class="hint" style="margin:0">校验使用上方同一份“字段结构”；可通过全局撤销找回清空内容</span></div>
    </div>
  </div>`;

  function parseObj(txt, label) {
    if (!txt.trim()) throw new Error(label + ' 为空');
    var r = GK.parseJsonSafe(txt);
    if (!r.ok) throw new Error(label + ' 不是有效 JSON：' + r.error);
    return r.value;
  }
  function showVal(v) { if (v === undefined) return '—'; try { return typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v); } catch (e) { return String(v); } }
  function runDiff() {
    var a, b;
    try { a = parseObj($('#svA').value, '存档 A'); b = parseObj($('#svB').value, '存档 B'); } catch (e) { GK.toast(e.message, 'err'); return; }
    diffRows = GK.diffJson(a, b).filter(function (d) { return d.kind !== 'same'; });
    renderDiff();
  }
  function renderDiff() {
    var f = ($('#svFilter').value || '').trim().toLowerCase();
    var rows = diffRows.filter(function (d) { return !f || d.path.toLowerCase().indexOf(f) >= 0 || showVal(d.a).toLowerCase().indexOf(f) >= 0 || showVal(d.b).toLowerCase().indexOf(f) >= 0; });
    $('#svAdd').textContent = diffRows.filter(function (d) { return d.kind === 'added'; }).length;
    $('#svDel').textContent = diffRows.filter(function (d) { return d.kind === 'removed'; }).length;
    $('#svChg').textContent = diffRows.filter(function (d) { return d.kind === 'changed'; }).length;
    $('#svSame').textContent = diffRows.length ? diffRows.length + ' 处差异' : '完全一致';
    var colors = { added: '#3cb371', removed: '#e05d5d', changed: '#e0a04d' }, labels = { added: '新增', removed: '删除', changed: '修改' };
    $('#svDiffBody').innerHTML = rows.length ? rows.map(function (d) {
      return '<tr><td class="mono">' + GK.esc(d.path) + '</td><td class="mono" style="max-width:240px;word-break:break-all">' + GK.esc(showVal(d.a)) + '</td><td class="mono" style="max-width:240px;word-break:break-all">' + GK.esc(showVal(d.b)) + '</td><td><b style="color:' + colors[d.kind] + '">' + labels[d.kind] + '</b></td></tr>';
    }).join('') : '<tr><td colspan="4" style="color:var(--dim)">' + (diffRows.length ? '过滤后没有匹配的差异' : '两份存档完全一致') + '</td></tr>';
  }
  function getPath(o, path) {
    if (!path) return o; var parts = path.replace(/\[(\d+)\]/g, '.$1').split('.').filter(function (x) { return x !== ''; }), cur = o;
    for (var i = 0; i < parts.length; i++) { if (cur == null) return undefined; cur = cur[parts[i]]; }
    return cur;
  }
  function setPath(o, path, val) {
    var parts = path.split('.').filter(Boolean), cur = o;
    for (var i = 0; i < parts.length - 1; i++) { if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {}; cur = cur[parts[i]]; }
    cur[parts[parts.length - 1]] = val;
  }
  function parseRules(txt) {
    var rules = {};
    String(txt || '').split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line || line.indexOf('=') < 0) return;
      var i = line.indexOf('='); rules[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    });
    return rules;
  }
  function chooseBy(strategy, a, b) {
    if (strategy === 'a') return 'a'; if (strategy === 'b') return 'b';
    if (strategy === 'newer') {
      var ta = getPath(a, 'timestamp') ?? getPath(a, 'updatedAt') ?? getPath(a, 'savedAt') ?? getPath(a, 'time') ?? 0;
      var tb = getPath(b, 'timestamp') ?? getPath(b, 'updatedAt') ?? getPath(b, 'savedAt') ?? getPath(b, 'time') ?? 0;
      return Number(tb) >= Number(ta) ? 'b' : 'a';
    }
    if (strategy === 'level') {
      var la = Number(getPath(a, 'level') ?? getPath(a, 'lv') ?? 0), lb = Number(getPath(b, 'level') ?? getPath(b, 'lv') ?? 0);
      return lb >= la ? 'b' : 'a';
    }
    return 'b';
  }
  function mergeNode(a, b, strategy, rules, path) {
    var rule = rules[path], pick = rule || null;
    if (pick === 'left') pick = 'a'; else if (pick === 'right') pick = 'b';
    if (pick === 'max' || pick === 'min') {
      var x = Number(a), y = Number(b); if (isNaN(x)) return GK.deepClone(b); if (isNaN(y)) return GK.deepClone(a);
      return pick === 'max' ? Math.max(x, y) : Math.min(x, y);
    }
    if (pick === 'a' || pick === 'b') return GK.deepClone(pick === 'a' ? a : b);
    if (pick === 'newer' || pick === 'level') { var ps = chooseBy(pick, a, b); return GK.deepClone(ps === 'a' ? a : b); }
    if (a === undefined) return GK.deepClone(b); if (b === undefined) return GK.deepClone(a);
    var ao = a && typeof a === 'object' && !Array.isArray(a), bo = b && typeof b === 'object' && !Array.isArray(b);
    if (ao && bo) {
      var out = {}, keys = {};
      Object.keys(a).forEach(function (k) { keys[k] = 1; }); Object.keys(b).forEach(function (k) { keys[k] = 1; });
      Object.keys(keys).forEach(function (k) {
        var sub = path ? path + '.' + k : k;
        out[k] = mergeNode(a[k], b[k], strategy, rules, sub);
      });
      return out;
    }
    var side = chooseBy(strategy === 'newer' || strategy === 'level' ? strategy : strategy, a, b);
    return GK.deepClone(side === 'a' ? a : b);
  }
  function runMerge() {
    var a, b;
    try { a = parseObj($('#svA').value, '存档 A'); b = parseObj($('#svB').value, '存档 B'); } catch (e) { GK.toast(e.message, 'err'); return; }
    var strategy = $('#svStrategy').value, rules = parseRules($('#svRules').value);
    var useStrat = strategy;
    if ((strategy === 'newer' || strategy === 'level') && Object.keys(rules).length) useStrat = chooseBy(strategy, a, b);
    var merged = mergeNode(a, b, useStrat, rules, '');
    $('#svMergeOut').value = JSON.stringify(merged, null, 2);
    $('#svMergePill').textContent = '已合并 · ' + strategy;
  }
  function typeOk(v, t) {
    if (t === 'any') return true;
    if (t === 'array') return Array.isArray(v);
    if (t === 'object') return v !== null && typeof v === 'object' && !Array.isArray(v);
    if (t === 'null') return v === null;
    if (t === 'number') return typeof v === 'number' && isFinite(v);
    if (t === 'integer') return typeof v === 'number' && Math.floor(v) === v;
    return typeof v === t;
  }
  function validateSchema(obj, schema, prefix, issues) {
    prefix = prefix || ''; issues = issues || [];
    if (!schema || typeof schema !== 'object') return issues;
    Object.keys(schema).forEach(function (k) {
      var spec = schema[k], p = prefix ? prefix + '.' + k : k, v = obj != null && typeof obj === 'object' ? obj[k] : undefined;
      if (v === undefined) { issues.push(p + ' 缺失'); return; }
      if (spec && typeof spec === 'object' && !Array.isArray(spec)) { validateSchema(v, spec, p, issues); return; }
      var t = String(spec).toLowerCase();
      if (!typeOk(v, t)) issues.push(p + ' 类型不对：需要 ' + t + '，实际 ' + (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v));
    });
    return issues;
  }
  function parseSchema() {
    var txt = $('#svSchema').value.trim(); if (!txt) return null;
    try { return JSON.parse(txt); } catch (e) { throw new Error('字段结构不是有效 JSON：' + e.message); }
  }
  function getMigInput() {
    var t = $('#svMigIn').value.trim() || $('#svA').value.trim();
    return parseObj(t, '待迁移存档');
  }
  function parseSteps(txt) {
    var steps = [], cur = null;
    String(txt || '').split(/\r?\n/).forEach(function (line) {
      var t = line.trim();
      // 步骤头支持两种写法：① 行尾冒号 “v1 → v2：” ② 版本箭头行 “v1 → v2：说明文字”
      var m = /^([^:：\n]+?)\s*[:：]\s*$/.exec(t);
      var v = /^v\d+\s*(?:→|->)\s*v\d+(?:\s*[:：].*)?$/i.exec(t);
      if (m) { if (cur) steps.push(cur); cur = { name: m[1].trim(), body: [] }; }
      else if (v) { if (cur) steps.push(cur); cur = { name: t, body: [] }; }
      else if (cur) cur.body.push(line);
    });
    if (cur) steps.push(cur);
    return steps.map(function (s) { return { name: s.name, body: s.body.join('\n').trim() }; }).filter(function (s) { return s.body; });
  }
  function runMigrate() {
    var save, schema;
    try { save = getMigInput(); schema = parseSchema(); } catch (e) { GK.toast(e.message, 'err'); return; }
    var steps = parseSteps($('#svSteps').value);
    if (!steps.length) { GK.toast('请填写迁移脚本，步骤名以冒号结尾', 'err'); return; }
    var logs = [], cur = GK.deepClone(save), errCount = 0;
    steps.forEach(function (st, i) {
      try {
        var fn = new Function('save', '"use strict";\n' + st.body + '\n;return save;');
        var ret = fn(cur);
        if (ret !== undefined) cur = ret;
        var issues = schema ? validateSchema(cur, schema) : [];
        if (issues.length) { errCount += issues.length; logs.push('<b style="color:#e05d5d">第 ' + (i + 1) + ' 步 「' + GK.esc(st.name) + '」 完成，但校验 ' + issues.length + ' 项失败：</b><br>' + issues.map(GK.esc).join('；')); }
        else logs.push('<span style="color:#3cb371">第 ' + (i + 1) + ' 步 「' + GK.esc(st.name) + '」 完成</span>' + (schema ? ' · 字段校验通过' : ''));
      } catch (e) {
        errCount++; logs.push('<b style="color:#e05d5d">第 ' + (i + 1) + ' 步 「' + GK.esc(st.name) + '」 执行出错：' + GK.esc(e.message) + '</b>'); return;
      }
    });
    if (schema) {
      var finalIssues = validateSchema(cur, schema);
      logs.push(finalIssues.length ? '<b style="color:#e05d5d">最终校验：' + finalIssues.length + ' 项问题（' + finalIssues.map(GK.esc).join('；') + '）</b>' : '<span style="color:#3cb371">最终字段校验：全部通过</span>');
      if (finalIssues.length) errCount = errCount || finalIssues.length;
    } else logs.push('未填写字段结构，跳过字段校验。');
    $('#svMigLog').innerHTML = logs.join('<br>');
    $('#svMigOut').value = JSON.stringify(cur, null, 2);
    $('#svMigPill').textContent = errCount ? '有 ' + errCount + ' 项校验问题' : '迁移成功';
    GK.toast(errCount ? '迁移完成，但字段校验有 ' + errCount + ' 项问题' : '迁移完成');
  }
  function runBatch() {
    var schema;
    try { schema = parseSchema(); } catch (e) { GK.toast(e.message, 'err'); return; }
    var lines = $('#svBatch').value.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    batchRows = lines.map(function (line, i) {
      try {
        var obj = JSON.parse(line), iss = schema ? validateSchema(obj, schema) : [];
        return { i: i + 1, ver: obj && obj.version != null ? String(obj.version) : '—', ok: !iss.length, msg: iss.length ? iss.join('；') : (schema ? '通过' : 'JSON 有效（未设字段结构）') };
      } catch (e) { return { i: i + 1, ver: '—', ok: false, msg: '不是有效 JSON：' + e.message }; }
    });
    var okN = batchRows.filter(function (r) { return r.ok; }).length;
    $('#svBatchPill').textContent = okN + ' / ' + batchRows.length + ' 通过';
    $('#svBatchBody').innerHTML = batchRows.length ? batchRows.map(function (r) {
      return '<tr><td>' + r.i + '</td><td class="mono">' + GK.esc(r.ver) + '</td><td><b style="color:' + (r.ok ? '#3cb371' : '#e05d5d') + '">' + (r.ok ? '通过' : '失败') + '</b></td><td style="font-size:11px">' + GK.esc(r.msg) + '</td></tr>';
    }).join('') : '<tr><td colspan="4" style="color:var(--dim)">没有输入存档</td></tr>';
  }
  // 事件
  $('#svSampleA').onclick = function () { $('#svA').value = SAMPLE_A; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#svSampleB').onclick = function () { $('#svB').value = SAMPLE_B; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#svClearA').onclick = function () { $('#svA').value = ''; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#svClearB').onclick = function () { $('#svB').value = ''; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#svDiffBtn').onclick = runDiff; $('#svFilter').addEventListener('input', renderDiff);
  $('#svMergeBtn').onclick = runMerge; $('#svMergeDl').onclick = function () { if (!$('#svMergeOut').value) runMerge(); if ($('#svMergeOut').value) GK.download('save-merged.json', $('#svMergeOut').value, 'application/json;charset=utf-8'); };
  $('#svMigSample').onclick = function () {
    if (!$('#svA').value.trim()) $('#svA').value = SAMPLE_A;
    $('#svMigIn').value = '{\n  "version": 1,\n  "level": 12,\n  "player": { "name": "星原旅人", "hp": 180 },\n  "items": ["wood", "stone"]\n}'; $('#svSchema').value = SAMPLE_SCHEMA;
    $('#svSteps').value = 'v1 → v2：补 gold 与称号\nsave.version = 2;\nsave.gold = save.gold == null ? 0 : save.gold;\nsave.player = save.player || {};\nsave.player.title = save.player.title || "新手";\nsave.player.mp = save.player.mp == null ? 20 : save.player.mp;\nsave.flags = save.flags || {};\n\nv2 → v3：物品统一成 {id, n}\nsave.version = 3;\nsave.items = (save.items || []).map(function (x) { return typeof x === "string" ? { id: x, n: 1 } : { id: x.id, n: x.n == null ? 1 : x.n }; });';
    if (typeof ctx.touchState === 'function') ctx.touchState();
  };
  $('#svMigBtn').onclick = runMigrate;
  $('#svMigDl').onclick = function () { if (!$('#svMigOut').value) runMigrate(); if ($('#svMigOut').value) GK.download('save-migrated.json', $('#svMigOut').value, 'application/json;charset=utf-8'); };
  $('#svBatchBtn').onclick = runBatch;
  $('#svBatchClear').onclick = function () { $('#svBatch').value = ''; batchRows = []; $('#svBatchBody').innerHTML = '<tr><td colspan="4" style="color:var(--dim)">点“批量校验”</td></tr>'; $('#svBatchPill').textContent = '—'; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#svBatchFiles').onchange = function () {
    var fs = Array.prototype.slice.call(this.files || []); this.value = ''; if (!fs.length) return;
    Promise.all(fs.map(function (f) { return GK.readFile(f).then(function (t) { return t.trim(); }); })).then(function (list) {
      $('#svBatch').value = list.join('\n'); runBatch(); if (typeof ctx.touchState === 'function') ctx.touchState();
    });
  };
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 300);
  ['#svA', '#svB', '#svRules', '#svMigIn', '#svSteps', '#svSchema', '#svBatch'].forEach(function (s) { $(s).addEventListener('input', deb); });
  ctx.onTheme(function () {});
  // 首次为空态
});