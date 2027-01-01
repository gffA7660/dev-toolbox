/* JSON 格式化 / 校验 / 树形折叠 / 路径查询 / 两段对比 / 容错修复 / 数组转表格 / 大整数保护 / 本地文件 */
GK.registerTool('json-tool', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-b tight" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button class="btn primary" id="fmt">格式化</button>
      <button class="btn" id="min">压缩</button>
      <button class="btn" id="check">仅校验</button>
      <button class="btn" id="repair">一键修复</button>
      <span style="width:1px;height:20px;background:var(--line);margin:0 2px"></span>
      <button class="btn" id="esc">转义 →</button>
      <button class="btn" id="unesc">反转义 →</button>
      <span style="width:1px;height:20px;background:var(--line);margin:0 2px"></span>
      <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">缩进</span>
        <select id="indent" style="width:110px;height:30px;padding:4px 8px"><option value="2">2 空格</option><option value="1">1 空格</option><option value="3">3 空格</option><option value="4">4 空格</option><option value="6">6 空格</option><option value="8">8 空格</option><option value="0">Tab</option></select>
      </label>
      <label class="chk"><input type="checkbox" id="sortKeys"> 键名排序</label>
      <label class="chk" title="允许 // 与 /* */ 注释、尾逗号、智能引号"><input type="checkbox" id="lenient" checked> 容忍注释与尾逗号</label>
      <span style="flex:1"></span>
      <button class="btn ghost sm" id="fileBtn">打开文件</button>
      <input type="file" id="fileInput" accept=".json,.txt,.jsonc" style="display:none" data-nosave>
      <button class="btn ghost sm" id="sample">载入示例</button>
      <button class="btn ghost sm" id="clear">清空</button>
      <button class="btn sm" id="copy">复制结果</button>
      <button class="btn sm" id="dl">下载</button>
      <button class="btn sm ghost" id="toIn">结果放回输入</button>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">输入 <small>INPUT · 可拖入文件</small><span class="ph-r"><span class="pill" id="inMeta">0 字符</span></span></div>
      <div class="tpanel-b">
        <textarea id="in" class="code" style="min-height:340px" spellcheck="false" placeholder='粘贴 JSON 文本，例如 {"id":"sword_01","atk":12}，也可以把 .json 文件拖到这里'></textarea>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">输出 <small>OUTPUT</small><span class="ph-r"><span class="pill" id="outMeta">0 字符</span></span></div>
      <div class="tpanel-b">
        <textarea id="out" class="code" style="min-height:340px" spellcheck="false" placeholder="结果会显示在这里…"></textarea>
        <div class="tnote" id="msg" style="margin-top:10px">等待输入 JSON。</div>
        <div class="tnote err" id="bigWarn" style="margin-top:8px;display:none"></div>
        <div class="stat-row" style="margin-top:10px">
          <div class="stat"><b id="sKeys">0</b><span>键数量</span></div><div class="stat"><b id="sItems">0</b><span>数组元素</span></div><div class="stat"><b id="sDepth">0</b><span>最大深度</span></div><div class="stat"><b id="sBytes">0 B</b><span>压缩后大小</span></div>
        </div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">树形视图 <small>JSON TREE · 可折叠</small><span class="ph-r"><button class="btn xs ghost" id="treeAll">展开全部</button><button class="btn xs ghost" id="treeNone">收起全部</button><button class="btn xs ghost" id="treeDepth">展开 3 层</button></span></div>
      <div class="tpanel-b"><div id="treeBox" class="out" style="min-height:180px;max-height:380px;overflow:auto;font-family:var(--mono);font-size:12px">格式化或校验后在这里显示 JSON 树。</div></div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">路径查询 <small>JSONPATH / jq 风格</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end">
            <label class="f" style="margin:0"><span>路径表达式 <em>支持 .key、[0]、[*]、*、..key，多结果用换行分隔</em></span><input type="text" id="jqPath" class="mono" value=".stats.atk" spellcheck="false" placeholder=".items[*].id 或 ..name"></label>
            <button class="btn sm" id="runQuery">查询</button><button class="btn sm ghost" id="cpQuery">复制结果</button>
          </div>
          <div class="out" id="queryOut" style="margin-top:8px;min-height:72px;max-height:150px;overflow:auto;white-space:pre-wrap">输入路径后点查询。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">数组转表格 <small>ARRAY → TABLE</small><span class="ph-r"><span class="pill" id="arrPill">—</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:170px;border:none;border-radius:0"><table class="tbl" id="arrTbl"><tbody><tr><td class="muted" style="padding:12px">当结果顶层是数组时，这里会自动展开成完整表格（行数较多时可滚动查看）。</td></tr></tbody></table></div></div>
      </div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">两段 JSON 对比 <small>DIFF</small><span class="ph-r"><span class="pill" id="diffPill">—</span><button class="btn sm ghost" id="diffSample">载入示例</button><button class="btn sm ghost" id="cpDiff">复制差异</button><button class="btn sm ghost" id="dlDiff">下载 diff.json</button></span></div>
    <div class="tpanel-b">
      <div class="tgrid c2" style="gap:12px">
        <label class="f" style="margin:0"><span>JSON A（旧）</span><textarea id="diffA" class="code" style="min-height:100px" spellcheck="false" placeholder="粘贴旧版 JSON…"></textarea></label>
        <label class="f" style="margin:0"><span>JSON B（新）</span><textarea id="diffB" class="code" style="min-height:100px" spellcheck="false" placeholder="粘贴新版 JSON…"></textarea></label>
      </div>
      <div class="rowf" style="margin-top:8px"><button class="btn sm" id="runDiff">对比 A 与 B</button><span class="hint" id="diffHint">A 为旧值、B 为新值；对比同样支持注释与尾逗号容错。</span></div>
      <div class="tbl-wrap" style="margin-top:10px;max-height:240px"><table class="tbl"><thead><tr><th style="width:180px">路径</th><th style="width:84px">变化</th><th>旧值 A</th><th>新值 B</th></tr></thead><tbody id="diffBody"><tr><td colspan="4" class="muted" style="padding:12px">点击「对比 A 与 B」查看差异。</td></tr></tbody></table></div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = '{\n  "id": "sword_iron_01",\n  "name": "铁剑",\n  "type": "weapon",\n  "rarity": 2,\n  "stats": { "atk": 12, "critRate": 0.05 },\n  "price": 120,\n  "tags": ["melee", "starter"]\n}';
  var lastOut = '', lastVal = undefined, lastHasVal = false, lastBigs = [], lastDiff = [];

  function msg(text, type) { var el = $('#msg'); el.className = 'tnote' + (type ? ' ' + type : ''); el.innerHTML = text; }
  function indentStr() { var v = $('#indent').value; return v === '0' ? '\t' : Number(v); }
  function sortDeep(v) {
    if (Array.isArray(v)) return v.map(sortDeep);
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { o[k] = sortDeep(v[k]); }); return o; }
    return v;
  }
  // 清理注释 / 尾逗号 / BOM / 智能引号
  function cleanJson(text) {
    var s = String(text || '').replace(/^\uFEFF/, '');
    // 智能引号替换仅发生在字符串定界符外的 “ ” ‘ ’ 不好区分，仅把成对弯双引号与单引号做简单归一
    s = s.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
    var out = '', i = 0, inStr = false, esc = false, cut = 0;
    while (i < s.length) {
      var ch = s[i], next = s[i + 1];
      if (inStr) {
        if (ch === '"') { // 判断是否为尾逗号前的闭合引号不清；
        }
        out += ch;
        if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false;
        i++; continue;
      }
      if (ch === '"') { inStr = true; out += ch; i++; continue; }
      if (ch === '/' && next === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (ch === '/' && next === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i += 2; continue; }
      if (ch === ',') {
        // 向前看下一个非空白字符，若为 } 或 ] 则去掉尾逗号
        var j = i + 1; while (j < s.length && /\s/.test(s[j])) j++;
        if (s[j] === '}' || s[j] === ']') { i++; continue; }
      }
      out += ch; i++;
    }
    // 去掉对象/数组最后一项后的换行缩进问题交给 JSON.parse 自行处理
    return out;
  }
  function locateError(raw, message) {
    var line = 0, col = 0, m = /line (\d+) column (\d+)/i.exec(message), m2 = /position (\d+)/i.exec(message);
    if (m) { line = +m[1]; col = +m[2]; }
    else if (m2) { var before = raw.slice(0, +m2[1]), ls = before.split('\n'); line = ls.length; col = ls[ls.length - 1].length + 1; }
    if (!line) return message;
    var srcLine = raw.split('\n')[line - 1] || '', caret = srcLine.slice(0, Math.max(0, col - 1)).replace(/[^\t]/g, ' ') + '^';
    return '第 ' + line + ' 行，第 ' + col + ' 列：' + message + '\n' + srcLine + '\n' + caret;
  }
  function parseWithReport(text, silent) {
    var raw = text == null ? $('#in').value : text;
    if (!raw || !raw.trim()) { if (!silent) msg('输入为空，请先粘贴或输入 JSON 文本。', 'err'); return null; }
    var lenient = $('#lenient').checked, cleaned = lenient ? cleanJson(raw) : raw;
    var pr = GK.parseJsonSafe(cleaned);
    if (pr.ok) {
      lastBigs = pr.bigInts || [];
      if (lastBigs.length) { var bw = $('#bigWarn'); bw.style.display = ''; bw.textContent = '检测到 ' + lastBigs.length + ' 个 64 位大整数（如 ' + lastBigs[0] + '），已按字符串保留，避免 JSON.parse 丢精度；原始整数不合法时可用「一键修复」重新规范化。'; }
      else { $('#bigWarn').style.display = 'none'; }
      return { ok: true, val: pr.value, cleaned: cleaned };
    }
    lastBigs = []; $('#bigWarn').style.display = 'none';
    if (!silent) {
      var detail = locateError(cleaned, pr.error);
      msg('<b>JSON 校验失败</b><br>' + GK.esc(detail).replace(/\n/g, '<br>').replace(/ /g, '&nbsp;') + (lenient ? '<br>已尝试容忍注释与尾逗号；如不想要容错可取消勾选「容忍注释与尾逗号」。' : ''), 'err');
    }
    return { ok: false, error: pr.error, cleaned: cleaned };
  }
  function statObj(v) {
    var keys = 0, items = 0, depth = 0;
    (function walk(x, d) {
      if (Array.isArray(x)) { items += x.length; depth = Math.max(depth, d); x.forEach(function (i) { walk(i, d + 1); }); }
      else if (x && typeof x === 'object') { var ks = Object.keys(x); keys += ks.length; depth = Math.max(depth, d); ks.forEach(function (k) { walk(x[k], d + 1); }); }
    })(v, 0);
    return { keys: keys, items: items, depth: depth };
  }
  function updateMeta() { $('#inMeta').textContent = $('#in').value.length + ' 字符'; $('#outMeta').textContent = $('#out').value.length + ' 字符'; }
  function statsOf(val) {
    var s = statObj(val); $('#sKeys').textContent = s.keys; $('#sItems').textContent = s.items; $('#sDepth').textContent = s.depth;
    try { $('#sBytes').textContent = GK.bytes(new Blob([JSON.stringify(val)]).size); } catch (e) { $('#sBytes').textContent = '—'; }
  }
  function setOut(text) { $('#out').value = text; lastOut = text; updateMeta(); }
  function setVal(r) { lastVal = r.val; lastHasVal = true; renderTree(r.val); renderArrayTable(r.val); runQuery(true); }

  // ---------- 树形视图 ----------
  function esc(s) { return GK.esc(s); }
  function buildTree(v, key, path, depth, forceDepth) {
    var isObj = v && typeof v === 'object', isArr = Array.isArray(v);
    if (!isObj) {
      var cls = v === null ? 'jt-null' : typeof v === 'number' ? 'jt-num' : typeof v === 'boolean' ? 'jt-bool' : 'jt-str';
      var txt = v === null ? 'null' : typeof v === 'string' ? JSON.stringify(v) : String(v);
      return '<div class="jt-leaf" data-depth="' + depth + '"><span class="jt-key">' + (key !== null ? esc(key) : '') + '</span><span class="jt-' + (key !== null ? 'colon' : 'none') + '">' + (key !== null ? ': ' : '') + '</span><span class="' + cls + '">' + esc(txt) + '</span></div>';
    }
    var keys = isArr ? v.map(function (_, i) { return i; }) : Object.keys(v);
    var open = forceDepth === 'all' ? true : forceDepth === 'none' ? false : depth < 3;
    var h = '<div class="jt-node' + (open ? '' : ' jt-closed') + '" data-depth="' + depth + '" data-path="' + esc(path || '$') + '">';
    h += '<div class="jt-head"><button class="jt-tg" title="折叠/展开">' + (open ? '−' : '+') + '</button><span class="jt-key">' + (key !== null ? esc(key) : '') + '</span>' + (key !== null ? '<span class="jt-colon">: </span>' : '') + '<span class="jt-sum">' + (isArr ? '[' + keys.length + ' 项]' : '{' + keys.length + ' 个键}') + '</span></div>';
    h += '<div class="jt-kids" style="' + (open ? '' : 'display:none') + '">';
    var lim = Math.min(keys.length, 300);
    for (var i = 0; i < lim; i++) { var k = keys[i], cp = isArr ? path + '[' + k + ']' : (path ? path + '.' + k : k); h += buildTree(v[k], String(k), cp, depth + 1, forceDepth); }
    if (keys.length > lim) h += '<div class="jt-more">… 还有 ' + (keys.length - lim) + ' 项未显示（避免超大数组卡顿）</div>';
    h += '</div></div>'; return h;
  }
  var treeForce = null;
  function renderTree(v) {
    var box = $('#treeBox');
    if (v === undefined) { box.textContent = '暂无数据'; return; }
    if (v === null || typeof v !== 'object') { box.innerHTML = buildTree(v, null, '$', 0, null); return; }
    box.innerHTML = buildTree(v, null, '', 0, treeForce);
    treeForce = null;
  }
  $('#treeBox').addEventListener('click', function (e) {
    var btn = e.target.closest('.jt-tg'); if (!btn) return;
    var node = btn.closest('.jt-node'), kids = node.querySelector(':scope > .jt-kids');
    var closed = node.classList.toggle('jt-closed'); kids.style.display = closed ? 'none' : ''; btn.textContent = closed ? '+' : '−';
  });
  function rerenderTree(mode) { if (!lastHasVal) return; treeForce = mode === 'depth' ? null : mode; var tmp = lastVal; if (mode === 'depth') { $('#treeBox').innerHTML = buildTree(tmp, null, '', 0, null); } else { treeForce = mode; renderTree(tmp); } }
  $('#treeAll').onclick = function () { rerenderTree('all'); };
  $('#treeNone').onclick = function () { rerenderTree('none'); };
  $('#treeDepth').onclick = function () { rerenderTree('depth'); };

  // ---------- 路径查询 ----------
  function tokenizePath(p) {
    p = String(p || '').trim(); if (!p) return [];
    if (p[0] === '$') p = p.slice(1);
    var tokens = [], i = 0;
    while (i < p.length) {
      var ch = p[i];
      if (ch === '.') {
        if (p[i + 1] === '.') { i += 2; var m = /^[A-Za-z0-9_$\-\u4e00-\u9fa5]+/.exec(p.slice(i)); if (m) { tokens.push({ t: 'rec', name: m[0] }); i += m[0].length; } else if (p[i] === '*') { tokens.push({ t: 'recwild' }); i++; } else if (p[i] === '[') { /* 交给下一轮 */ } continue; }
        i++;
        if (p[i] === '*') { tokens.push({ t: 'wild' }); i++; continue; }
        var m2 = /^[A-Za-z0-9_$\-\u4e00-\u9fa5]+/.exec(p.slice(i)); if (m2) { tokens.push({ t: 'prop', name: m2[0] }); i += m2[0].length; } continue;
      }
      if (ch === '[') {
        var end = p.indexOf(']', i); if (end < 0) break; var inner = p.slice(i + 1, end).trim(); i = end + 1;
        if (inner === '*' || inner === '') tokens.push({ t: 'wild' });
        else if (/^-?\d+$/.test(inner)) tokens.push({ t: 'index', i: parseInt(inner, 10) });
        else if (/^['"].*['"]$/.test(inner)) tokens.push({ t: 'prop', name: inner.slice(1, -1) });
        else tokens.push({ t: 'prop', name: inner });
        continue;
      }
      var m3 = /^[^.\[]+/.exec(p.slice(i)); if (m3) { tokens.push({ t: 'prop', name: m3[0] }); i += m3[0].length; } else i++;
    }
    return tokens;
  }
  function runQuery(silent) {
    var out = $('#queryOut');
    if (!lastHasVal) { if (!silent) out.textContent = '请先格式化或校验一段 JSON。'; return; }
    var path = $('#jqPath').value.trim();
    if (!path) { out.textContent = '请输入路径，例如 .stats.atk、.items[*].id、..name'; return; }
    var tokens = tokenizePath(path), cur = [{ path: '$', v: lastVal }];
    function recFind(v, name, base, acc) {
      if (v && typeof v === 'object') {
        if (!Array.isArray(v) && Object.prototype.hasOwnProperty.call(v, name)) acc.push({ path: base + '.' + name, v: v[name] });
        if (Array.isArray(v)) v.forEach(function (it, idx) { recFind(it, name, base + '[' + idx + ']', acc); });
        else Object.keys(v).forEach(function (k) { recFind(v[k], name, base + '.' + k, acc); });
      }
    }
    tokens.forEach(function (tk) {
      var nxt = [];
      cur.forEach(function (it) {
        var v = it.v;
        if (tk.t === 'prop') { if (v && typeof v === 'object' && !Array.isArray(v) && Object.prototype.hasOwnProperty.call(v, tk.name)) nxt.push({ path: it.path + '.' + tk.name, v: v[tk.name] }); else if (Array.isArray(v)) v.forEach(function (el, idx) { if (el && typeof el === 'object' && Object.prototype.hasOwnProperty.call(el, tk.name)) nxt.push({ path: it.path + '[' + idx + '].' + tk.name, v: el[tk.name] }); }); }
        else if (tk.t === 'index') { if (Array.isArray(v)) { var idx2 = tk.i < 0 ? v.length + tk.i : tk.i; if (idx2 >= 0 && idx2 < v.length) nxt.push({ path: it.path + '[' + idx2 + ']', v: v[idx2] }); } }
        else if (tk.t === 'wild') { if (Array.isArray(v)) v.forEach(function (el, idx) { nxt.push({ path: it.path + '[' + idx + ']', v: el }); }); else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { nxt.push({ path: it.path + '.' + k, v: v[k] }); }); }
        else if (tk.t === 'rec') recFind(v, tk.name, it.path, nxt);
        else if (tk.t === 'recwild') recFind(v, '', it.path, nxt);
      });
      cur = nxt;
    });
    if (!cur.length) { out.textContent = '没有匹配结果：' + path; $('#queryMeta') && ($('#queryMeta').textContent = ''); return; }
    var lim = cur.slice(0, 200);
    out.textContent = lim.map(function (it) { return it.path + '  =>  ' + (typeof it.v === 'object' ? JSON.stringify(it.v) : JSON.stringify(it.v)); }).join('\n') + (cur.length > 200 ? '\n… 共 ' + cur.length + ' 条，仅显示前 200 条' : '');
    out.dataset.json = JSON.stringify(cur.map(function (it) { return it.v; }));
  }
  $('#runQuery').onclick = function () { runQuery(false); };
  $('#cpQuery').onclick = function () { var d = $('#queryOut').dataset.json; if (!d) { GK.toast('请先查询出结果', 'err'); return; } GK.copy(d); };

  // ---------- 数组转表格 ----------
  function renderArrayTable(v) {
    var tbl = $('#arrTbl');
    if (!Array.isArray(v)) { $('#arrPill').textContent = '非数组'; tbl.innerHTML = '<tbody><tr><td class="muted" style="padding:12px">顶层不是数组，无表格视图。</td></tr></tbody>'; return; }
    if (!v.length) { $('#arrPill').textContent = '空数组'; tbl.innerHTML = '<tbody><tr><td class="muted" style="padding:12px">数组为空。</td></tr></tbody>'; return; }
    var headers = [], rows = v;
    if (rows.every(function (r) { return r && typeof r === 'object' && !Array.isArray(r); })) rows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (headers.indexOf(k) < 0) headers.push(k); }); });
    else if (rows.every(Array.isArray)) { var w = Math.max.apply(null, rows.map(function (r) { return r.length; })); for (var i = 0; i < w; i++) headers.push('列' + (i + 1)); }
    else headers = ['值'];
    var lim = rows.length;
    var h = '<thead><tr><th>#</th>' + headers.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>';
    for (var r = 0; r < lim; r++) {
      var row = rows[r];
      var cellVals = Array.isArray(row) ? headers.map(function (_, ci) { return row[ci]; }) : headers.map(function (k) { return row && typeof row === 'object' ? row[k] : row; });
      h += '<tr><td class="num">' + (r + 1) + '</td>' + cellVals.map(function (val) {
        var txt = val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
        return '<td class="mono">' + esc(txt).replace(/\n/g, '↵') + '</td>';
      }).join('') + '</tr>';
    }
    h += '</tbody>'; tbl.innerHTML = h; $('#arrPill').textContent = rows.length + ' 行 × ' + headers.length + ' 列';
  }

  // ---------- 主操作 ----------
  function doFormat() {
    var r = parseWithReport(null); if (!r || !r.ok) return;
    var val = $('#sortKeys').checked ? sortDeep(r.val) : r.val, out;
    try { out = JSON.stringify(val, null, indentStr()); } catch (e) { msg('格式化失败：' + esc(e.message), 'err'); return; }
    if (out === undefined) out = 'undefined';
    setOut(out); statsOf(r.val); setVal(r);
    msg('<b>校验通过</b>，已格式化输出（' + out.split('\n').length + ' 行）。' + (lastBigs.length ? ' 已保留 ' + lastBigs.length + ' 个大整数为字符串。' : ''), 'ok');
  }
  function doMin() {
    var r = parseWithReport(null); if (!r || !r.ok) return;
    var val = $('#sortKeys').checked ? sortDeep(r.val) : r.val;
    setOut(JSON.stringify(val)); statsOf(r.val); setVal({ val: r.val });
    msg('<b>校验通过</b>，已压缩为单行（' + new Blob([$('#out').value]).size + ' 字节）。', 'ok');
  }
  function doCheck() {
    var r = parseWithReport(null); if (!r || !r.ok) return;
    statsOf(r.val); setVal(r);
    msg('<b>校验通过</b>，这是一段合法的 JSON。可以继续点“格式化”或“压缩”。', 'ok');
  }
  function doRepair() {
    var raw = $('#in').value; if (!raw.trim()) { msg('输入为空，没有可修复的内容。', 'err'); return; }
    var cleaned = cleanJson(raw);
    // 额外修复：去掉对象/数组末尾残留逗号后仍非法时，尝试去掉控制字符与重复逗号
    cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');
    var pr = GK.parseJsonSafe(cleaned);
    if (!pr.ok) {
      // 尝试给未加引号的键补双引号
      var guess = cleaned.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$\-]*)(\s*:)/g, '$1"$2"$3');
      pr = GK.parseJsonSafe(guess);
      if (pr.ok) cleaned = guess;
    }
    if (!pr.ok) { var detail = locateError(cleaned, pr.error); msg('<b>一键修复未能完全解析</b>：' + esc(detail).replace(/\n/g, '<br>').replace(/ /g, '&nbsp;') + '<br>已尝试：去除注释、尾逗号、BOM、智能引号、无引号键名。', 'err'); return; }
    var val = $('#sortKeys').checked ? sortDeep(pr.value) : pr.value, out = JSON.stringify(val, null, indentStr());
    $('#in').value = cleaned; setOut(out); statsOf(pr.value); lastBigs = pr.bigInts || []; setVal({ val: pr.value });
    msg('<b>已修复并格式化</b>：已清理注释 / 尾逗号 / BOM / 智能引号（如存在）。' + (lastBigs.length ? ' 大整数 ' + lastBigs.length + ' 个按字符串保留。' : ''), 'ok');
  }
  function doEscape() {
    var raw = $('#in').value; if (!raw) { msg('输入为空，没有可转义的内容。', 'err'); return; }
    setOut(JSON.stringify(raw).slice(1, -1)); msg('<b>已转义</b>：输出为字符串内容（不含首尾双引号），可直接嵌入代码或配置。', 'ok');
  }
  function doUnescape() {
    var raw = $('#in').value.trim(); if (!raw) { msg('输入为空，没有可反转义的内容。', 'err'); return; }
    try {
      var out;
      if (raw[0] === '"' && raw[raw.length - 1] === '"') out = JSON.parse(raw);
      else { try { out = JSON.parse('"' + raw.replace(/(^|[^\\])"/g, '$1\\"') + '"'); } catch (e1) { out = JSON.parse('"' + raw + '"'); } }
      if (typeof out !== 'string') throw new Error('输入不是转义字符串');
      setOut(out); msg('<b>已反转义</b>：已还原为原始文本。', 'ok');
    } catch (e) { msg('<b>反转义失败</b>：输入内容不是合法的转义字符串（' + esc(e.message) + '）。', 'err'); }
  }

  // ---------- 对比 ----------
  function diffVals(a, b, path, out) {
    if (out.length > 800) return;
    if (a === b) return;
    var ta = a === null ? 'null' : Array.isArray(a) ? 'array' : typeof a, tb = b === null ? 'null' : Array.isArray(b) ? 'array' : typeof b;
    if (ta !== tb) { out.push({ path: path, kind: '类型变化', a: a, b: b }); return; }
    if (ta === 'array') {
      var n = Math.max(a.length, b.length);
      for (var i = 0; i < n; i++) { if (i >= a.length) out.push({ path: path + '[' + i + ']', kind: '新增', b: b[i] }); else if (i >= b.length) out.push({ path: path + '[' + i + ']', kind: '删除', a: a[i] }); else diffVals(a[i], b[i], path + '[' + i + ']', out); }
      return;
    }
    if (ta === 'object') {
      var keys = Object.keys(a); Object.keys(b).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      keys.forEach(function (k) {
        if (!(k in a)) out.push({ path: path + '.' + k, kind: '新增', b: b[k] });
        else if (!(k in b)) out.push({ path: path + '.' + k, kind: '删除', a: a[k] });
        else diffVals(a[k], b[k], path + '.' + k, out);
      });
      return;
    }
    out.push({ path: path, kind: '修改', a: a, b: b });
  }
  function runDiff() {
    var ra = parseWithReport($('#diffA').value, true), rb = parseWithReport($('#diffB').value, true);
    if (!ra || !ra.ok) { $('#diffPill').textContent = 'A 解析失败'; $('#diffPill').className = 'pill bad'; $('#diffBody').innerHTML = '<tr><td colspan="4" style="padding:12px;color:var(--red)">JSON A 解析失败：' + esc(ra ? (ra.error || '') : '') + '</td></tr>'; return; }
    if (!rb || !rb.ok) { $('#diffPill').textContent = 'B 解析失败'; $('#diffPill').className = 'pill bad'; $('#diffBody').innerHTML = '<tr><td colspan="4" style="padding:12px;color:var(--red)">JSON B 解析失败：' + esc(rb ? (rb.error || '') : '') + '</td></tr>'; return; }
    var out = []; diffVals(ra.val, rb.val, '$', out); lastDiff = out;
    $('#diffPill').textContent = out.length ? (out.length + ' 处差异') : '完全相同';
    $('#diffPill').className = 'pill ' + (out.length ? 'warn' : 'good');
    function fmtV(v) { if (v === undefined) return '—'; return typeof v === 'object' ? JSON.stringify(v) : String(v); }
    $('#diffBody').innerHTML = out.length ? out.map(function (d) {
      var cls = d.kind === '新增' ? 'good' : d.kind === '删除' ? 'bad' : 'warn';
      return '<tr><td class="mono">' + esc(d.path) + '</td><td><span class="pill ' + cls + '">' + d.kind + '</span></td><td class="mono">' + esc(fmtV(d.a)) + '</td><td class="mono">' + esc(fmtV(d.b)) + '</td></tr>';
    }).join('') : '<tr><td colspan="4" style="padding:12px;color:var(--green)">两段 JSON 完全一致。</td></tr>';
  }
  $('#diffSample').onclick = function () {
    $('#diffA').value = '{"id": 1001, "name": "铁剑", "price": 120, "tags": ["melee"]}';
    $('#diffB').value = '{"id": 1001, "name": "精铁剑", "price": 150, "tags": ["melee", "starter"], "weight": 3.5}';
    runDiff();
  };
  $('#runDiff').onclick = runDiff;
  $('#cpDiff').onclick = function () { if (!lastDiff.length) { GK.toast('请先对比', 'err'); return; } GK.copy(lastDiff.map(function (d) { return d.kind + ' ' + d.path + (d.a !== undefined ? ' 旧=' + JSON.stringify(d.a) : '') + (d.b !== undefined ? ' 新=' + JSON.stringify(d.b) : ''); }).join('\n')); };
  $('#dlDiff').onclick = function () { if (!lastDiff.length) { GK.toast('请先对比', 'err'); return; } GK.download('json_diff.json', JSON.stringify(lastDiff, null, 2), 'application/json'); };

  // ---------- 事件 ----------
  $('#fmt').onclick = doFormat; $('#min').onclick = doMin; $('#check').onclick = doCheck; $('#repair').onclick = doRepair;
  $('#esc').onclick = doEscape; $('#unesc').onclick = doUnescape;
  $('#in').addEventListener('input', updateMeta);
  $('#out').addEventListener('input', function () { lastOut = $('#out').value; updateMeta(); });
  $('#sample').onclick = function () { $('#in').value = SAMPLE; updateMeta(); doFormat(); };
  $('#clear').onclick = function () { $('#in').value = ''; setOut(''); lastHasVal = false; $('#treeBox').textContent = '格式化或校验后在这里显示 JSON 树。'; $('#arrTbl').innerHTML = '<tbody><tr><td class="muted" style="padding:12px">当结果顶层是数组时，这里会自动展开成表格。</td></tr></tbody>'; $('#arrPill').textContent = '—'; $('#queryOut').textContent = '输入路径后点查询。'; msg('已清空输入与输出。'); updateMeta(); };
  $('#copy').onclick = function () { if (!$('#out').value) { GK.toast('还没有可复制的结果', 'err'); return; } GK.copy($('#out').value); };
  $('#dl').onclick = function () { if (!$('#out').value) { GK.toast('还没有可下载的结果', 'err'); return; } var isJson = /^[\s]*[\[{]/.test($('#out').value.trim()); GK.download(isJson ? 'data.json' : 'result.txt', $('#out').value, isJson ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8'); };
  $('#toIn').onclick = function () { if (!$('#out').value) return; $('#in').value = $('#out').value; updateMeta(); };
  $('#fileBtn').onclick = function () { $('#fileInput').click(); };
  function loadFile(file) {
    GK.readFile(file, 'text').then(function (txt) {
      $('#in').value = String(txt).replace(/^\uFEFF/, ''); updateMeta(); doFormat(); if (lastBigs.length) GK.toast('已打开 ' + file.name + '（含大整数，已按字符串保留）'); else GK.toast('已打开 ' + file.name);
    }).catch(function (err) { GK.toast('读取文件失败：' + err.message, 'err'); });
  }
  $('#fileInput').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (f) loadFile(f); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { $('#in').addEventListener(ev, function (e) { e.preventDefault(); $('#in').style.outline = '2px dashed var(--accent)'; }); });
  ['dragleave', 'drop'].forEach(function (ev) { $('#in').addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); $('#in').style.outline = ''; }); });
  $('#in').addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) loadFile(f); });

  $('#in').value = '';
  updateMeta();
});