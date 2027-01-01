/* 配置表校验工具 v2：TSV/自定义分隔符 + .xlsx 多表 + JSON 数组/字典/多表 + 枚举/唯一/外键/正则/长度/联合主键/条件必填/跨列表达式 + 规则模板 + 问题定位 */
GK.registerTool('config-validate', function (root, ctx) {
  root.innerHTML = `
  <div class="tstack">
    <div class="tpanel">
      <div class="tpanel-h">校验规则 <small>VALIDATION RULES</small><span class="ph-r"><span class="pill" id="rulePill">—</span></span></div>
      <div class="tpanel-b">
        <div style="display:grid;grid-template-columns:1fr 1.2fr 1.2fr;gap:10px">
          <label class="f" style="margin:0"><span>主键列名 <em>支持联合主键：type+id 或 type,id</em></span><input type="text" id="pk" class="mono" value="id" spellcheck="false"></label>
          <label class="f" style="margin:0"><span>必填字段 <em>逗号分隔</em></span><input type="text" id="required" class="mono" value="name,price" spellcheck="false"></label>
          <label class="f" style="margin:0"><span>数值字段 <em>逗号分隔</em></span><input type="text" id="numeric" class="mono" value="price,dropRate,stock" spellcheck="false"></label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px">
          <label class="f" style="margin:0"><span>范围规则 <em>每行：列 最小 最大（也支持 列 1-100 / 1~100）</em></span><textarea id="ranges" class="code" style="min-height:64px" spellcheck="false" placeholder="基础价值 1 100&#10;或 基础价值 1-100&#10;price 0 9999">price 0 9999
dropRate 0 1
stock 0 9999</textarea></label>
          <label class="f" style="margin:0"><span>枚举规则 <em>每行：列 值1,值2,值3（也支持 |）</em></span><textarea id="enumRules" class="code" style="min-height:64px" spellcheck="false" placeholder="type weapon,consumable,material"></textarea></label>
          <label class="f" style="margin:0"><span>其他唯一列 <em>逗号分隔，每列各自不可重复</em></span><textarea id="uniqueCols" class="code" style="min-height:64px" spellcheck="false" placeholder="code&#10;name"></textarea></label>
          <label class="f" style="margin:0"><span>正则规则 <em>每行：列 =&gt; 正则（JS 语法）</em></span><textarea id="regexRules" class="code" style="min-height:64px" spellcheck="false" placeholder="code =&gt; ^[A-Z]+_\\d+$"></textarea></label>
          <label class="f" style="margin:0"><span>长度规则 <em>每行：列 最小 最大（字符数，空=不限）</em></span><textarea id="lengthRules" class="code" style="min-height:64px" spellcheck="false" placeholder="name 1 12"></textarea></label>
          <label class="f" style="margin:0"><span>条件必填 <em>每行：列 when 条件列=值 或 !=值</em></span><textarea id="reqWhen" class="code" style="min-height:64px" spellcheck="false" placeholder="stock when type=consumable"></textarea></label>
          <label class="f" style="margin:0"><span>跨列条件 <em>每行一条 TRUE 才算通过 的表达式，用列名当变量；如 price &gt;= 0 &amp;&amp; (type != &quot;consumable&quot; || stock &gt; 0)</em></span><textarea id="crossRules" class="code" style="min-height:64px" spellcheck="false" placeholder="price &gt;= 0 &amp;&amp; (type != &quot;consumable&quot; || stock &gt; 0)"></textarea></label>
          <label class="f" style="margin:0"><span>外键引用 <em>每行：本列 -&gt; 目标表.目标列（同表可写 本列 -&gt; 目标列）</em></span><textarea id="refs" class="code" style="min-height:64px" spellcheck="false" placeholder="itemId -&gt; items.id"></textarea></label>
          <div class="f" style="margin:0"><span>规则模板 <em>保存后下次一键载入</em></span>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px"><select id="tplSel" style="flex:1;min-width:100px"><option value="">（选择模板）</option></select><button class="btn sm" id="tplSave">保存模板</button><button class="btn sm ghost" id="tplDel">删除</button><button class="btn sm ghost" id="tplFromItems" title="读取「物品表 / 道具表」工具里保存的物品，按中文列名生成主键、必填、数值、范围、枚举、正则、长度规则">按物品表生成规则</button></div>
          </div>
        </div>
        <div class="rule-box" style="margin-top:8px"><p class="rule-lead">字段与规则说明</p><p style="margin:0">数值字段为空但非必填时视为“未填写”不报错；范围/正则/长度规则里的列即使没写进“数值字段”也会自动校验。规则里的空行与 # 开头行会被忽略。跨列条件中 CSV 数值文本会自动转成数字、空值视为未填写，非数字参与数值比较会报“非法数值”；列名含空格、连字符或与 JS 保留字冲突时可用 [列名] 包裹（如 [drop-rate] &gt;= 0）。物品表 CSV（物品ID / 名称 / 类型 / 品质 / 基础价值…）可点「按物品表生成规则」一键生成中文列名规则并载入数据。</p></div>
      </div>
    </div>

    <div class="tgrid rl">
      <div class="tpanel">
        <div class="tpanel-h">配置数据 <small>CSV / TSV / JSON / XLSX</small><span class="ph-r"><span class="pill" id="fmtPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:center;margin-bottom:8px;flex-wrap:wrap">
            <div class="f" style="flex:none;margin:0"><span>格式</span><div class="seg" id="fmtSeg"><button data-f="auto" class="on">自动</button><button data-f="csv">CSV / 表格文本</button><button data-f="json">JSON</button></div></div>
            <label class="f" style="flex:none;width:130px;margin:0"><span>文本分隔符</span><select id="delim"><option value="auto">自动识别</option><option value="&#9;">Tab 制表符</option><option value=",">逗号</option><option value=";">分号</option><option value="|">竖线</option></select></label>
            <button class="btn sm" id="fileBtn">选择 .xlsx / .csv / .json 文件</button>
            <input type="file" id="fileInput" accept=".xlsx,.csv,.tsv,.txt,.json" style="display:none" data-nosave>
            <select id="sheetSel" style="display:none;max-width:170px"><option value="__all">全部工作表</option></select>
            <span style="flex:1"></span>
            <span class="pill" id="filePill" style="display:none">—</span>
          </div>
          <textarea id="data" class="code" style="min-height:250px" spellcheck="false" placeholder="粘贴 CSV / Excel 复制的 Tab 文本 / JSON 数组 / JSON 对象字典 {&quot;id&quot;:{...}}，或点击上方选择文件"></textarea>
          <div class="rowf" style="margin-top:10px;align-items:center;flex-wrap:wrap">
            <button class="btn sm" id="runBtn">校验</button>
            <button class="btn sm ghost" id="loadCsv">CSV 示例（5 类问题）</button>
            <button class="btn sm ghost" id="loadTsv">TSV 示例</button>
            <button class="btn sm ghost" id="loadJson">JSON 示例</button>
            <button class="btn sm ghost" id="loadDict">字典式 JSON 示例</button>
            <button class="btn sm ghost" id="clearBtn">清空</button>
            <span style="flex:1"></span>
            <span class="hint" id="autoHint">修改后自动校验</span>
          </div>
          <div id="colPills" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:10px"></div>
          <div id="tablePills" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px"></div>
        </div>
      </div>

      <div class="tstack">
        <div class="tpanel">
          <div class="tpanel-h">校验结果 <small>SUMMARY</small><span class="ph-r"><span class="pill" id="statusPill">—</span></span></div>
          <div class="tpanel-b">
            <div class="stat-row"><div class="stat"><b id="sTotal">—</b><span>数据行数</span></div><div class="stat good"><b id="sPass">—</b><span>通过行数</span></div><div class="stat bad"><b id="sFail">—</b><span>失败行数</span></div></div>
            <div class="stat-row" style="margin-top:8px"><div class="stat"><b id="sIssues">—</b><span>问题总数</span></div><div class="stat"><b id="sTypes">—</b><span>涉及问题类型</span></div><div class="stat"><b id="sTables">—</b><span>校验表数</span></div></div>
            <div class="rowf" style="margin-top:12px"><button class="btn sm" id="cpIssues">复制问题清单</button><button class="btn sm ghost" id="dlCsv">下载 issues.csv</button></div>
            <div class="hint" id="resHint" style="margin-top:10px"></div>
          </div>
        </div>
        <div class="tpanel">
          <div class="tpanel-h">检查项说明 <small>CHECKS</small></div>
          <div class="tpanel-b" style="font-size:12px;line-height:1.7;color:var(--muted)">
            <div>① 解析与列数：CSV 每行列数是否与表头一致；分隔符自动识别 Tab/逗号/分号/竖线</div>
            <div>② 主键重复 / 主键为空：支持联合主键（如 type+id）</div>
            <div>③ 必填 / 条件必填 / 缺字段 / 空值</div>
            <div>④ 数值校验、范围越界、枚举、正则、长度、其他列唯一</div>
            <div>⑤ 跨列条件表达式、外键引用（可跨 xlsx 工作表 / JSON 多表）</div>
          </div>
        </div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">问题清单 <small>ISSUES · 点击某行定位到数据</small><span class="ph-r"><span class="pill" id="issuePill">—</span></span></div>
      <div class="tpanel-b flush">
        <div id="jumpBox" class="out" style="display:none;margin:10px;padding:8px 10px;min-height:0"></div>
        <div class="tbl-wrap" style="max-height:340px;border:none;border-radius:0">
          <table class="tbl"><thead><tr><th style="width:90px">表</th><th style="width:88px">位置</th><th style="width:110px">主键</th><th style="width:86px">字段</th><th style="width:110px">问题类型</th><th>详情</th></tr></thead><tbody id="issueBody"></tbody></table>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE_CSV = 'id,name,type,price,dropRate,stock\n1001,铁剑,weapon,120,0.05,10\n1002,生命药水,consumable,30,0.25,99\n1003,星铁矿,material,0,0.1,50\n1002,暗影水晶,material,88,,20\n1005,,material,45,0.08,-3\n1006,暮铁矿,other,abc,1.5,20';
  var SAMPLE_TSV = 'id\tname\ttype\tprice\tdropRate\tstock\n1001\t铁剑\tweapon\t120\t0.05\t10\n1002\t生命药水\tconsumable\t30\t0.25\t99\n1002\t生命药水\tconsumable\t30\t0.25\t99\n1003\t星铁矿\tmaterial\t0\t0.1\t50';
  var SAMPLE_JSON = '[\n  { "id": "SK_001", "name": "火球术", "cd": 3, "damage": 40, "mp": 12 },\n  { "id": "SK_002", "name": "冰锥术", "cd": 2.5, "damage": "35", "mp": 8 },\n  { "id": "SK_002", "name": "", "cd": -1, "damage": 50, "mp": 10 },\n  { "id": "SK_003", "name": "雷击", "cd": "soon", "damage": 80 }\n]';
  var SAMPLE_DICT = '{\n  "SK_001": { "name": "火球术", "type": "active", "cd": 3, "damage": 40 },\n  "SK_002": { "name": "冰锥术", "type": "active", "cd": -1, "damage": 35 },\n  "SK_002b": { "name": "", "type": "passive", "cd": 0, "damage": 10 }\n}';
  var TSV = String.fromCharCode(9);
  var lastIssues = [], lastSummary = null, fileTables = null, fileLabel = '', curTables = [], lastRows = [];
  var templates = ctx.store.get('tpl', []) || [];
  var RULE_IDS = ['pk', 'required', 'numeric', 'ranges', 'enumRules', 'uniqueCols', 'regexRules', 'lengthRules', 'reqWhen', 'crossRules', 'refs'];

  function esc(s) { return GK.esc(s); }
  function splitList(s) { return String(s || '').split(/[,，\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function uniq(arr) { var o = []; arr.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function fmtMode() { var b = $('#fmtSeg button.on'); return b ? b.dataset.f : 'auto'; }
  function autoMode(text) { var t = String(text || '').trim(); return (t[0] === '[' || t[0] === '{') ? 'json' : 'csv'; }
  function detectDelim(text) {
    var sample = String(text || '').split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).slice(0, 8);
    var cands = [TSV, ',', ';', '|'], best = ',', bestScore = 0;
    cands.forEach(function (d) {
      var counts = sample.map(function (l) { return l.split(d).length - 1; });
      var sum = counts.reduce(function (a, b) { return a + b; }, 0); if (!sum) return;
      var first = counts[0] || 1, consistent = counts.filter(function (c) { return c === first && c > 0; }).length;
      var score = consistent * 100 + sum;
      if (score > bestScore) { bestScore = score; best = d; }
    });
    return best;
  }
  function parseCsv(text, delim) {
    text = String(text).replace(/^\uFEFF/, '');
    var rows = [], row = [], cur = '', inQ = false, i = 0, line = 1;
    while (i < text.length) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i += 2; continue; } inQ = false; i++; continue; }
        if (ch === '\n') line++; cur += ch; i++; continue;
      }
      if (ch === '"' && cur === '') { inQ = true; i++; continue; }
      if (ch === delim) { row.push(cur); cur = ''; i++; continue; }
      if (ch === '\r') { i++; continue; }
      if (ch === '\n') { row.push(cur); cur = ''; rows.push({ cells: row, line: line }); row = []; line++; i++; continue; }
      cur += ch; i++;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push({ cells: row, line: line }); }
    rows = rows.filter(function (r) { return !r.cells.every(function (c) { return String(c).trim() === ''; }); });
    if (!rows.length) return { error: '表格内容为空' };
    var header = rows[0].cells.map(function (h) { return String(h).trim(); });
    if (!header.length) return { error: '表头为空' };
    var recs = [];
    for (var r = 1; r < rows.length; r++) {
      var cells = rows[r].cells;
      recs.push({ cells: cells, line: rows[r].line, tooFew: cells.length < header.length, tooMany: cells.length > header.length, obj: null, raw: null });
    }
    return { name: 'main', columns: header, records: recs, lineMode: true, delim: delim };
  }
  function rowsToObjTable(name, header, rows) {
    var cols = header.slice(), recs = [];
    rows.forEach(function (r, idx) {
      if (!r || !r.some(function (c) { return String(c == null ? '' : c).trim() !== ''; })) return;
      var o = {}; cols.forEach(function (c, i) { o[c] = r[i] === undefined || r[i] === null ? '' : r[i]; });
      recs.push({ obj: o, line: idx + 2, index: idx, raw: o });
    });
    return { name: name, columns: cols, records: recs, lineMode: false };
  }
  function parseJsonTables(text) {
    var arr;
    try { arr = JSON.parse(text); } catch (e) { return { error: 'JSON 语法错误：' + e.message }; }
    var tables = [];
    function addArr(name, list) {
      var cols = [];
      list.forEach(function (it) { if (it && typeof it === 'object' && !Array.isArray(it)) Object.keys(it).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); });
      tables.push({ name: name, columns: cols, records: list.map(function (it, idx) { return { obj: it, raw: it, index: idx, line: idx + 2 }; }), lineMode: false });
    }
    function addDict(name, dict) {
      var cols = [];
      Object.keys(dict).forEach(function (k) { var it = dict[k]; if (it && typeof it === 'object' && !Array.isArray(it)) Object.keys(it).forEach(function (c) { if (cols.indexOf(c) < 0) cols.push(c); }); });
      var recs = [];
      Object.keys(dict).forEach(function (k, idx) {
        var it = dict[k];
        if (it && typeof it === 'object' && !Array.isArray(it)) { var o = {}; Object.keys(it).forEach(function (c) { o[c] = it[c]; }); o.__key = k; recs.push({ obj: o, raw: o, dictKey: k, index: idx, line: idx + 2 }); }
        else recs.push({ obj: { __key: k, value: it }, raw: it, dictKey: k, index: idx, line: idx + 2 });
      });
      if (cols.indexOf('__key') < 0) cols.push('__key');
      tables.push({ name: name, columns: cols, records: recs, lineMode: false });
    }
    if (Array.isArray(arr)) { addArr('main', arr); return { tables: tables }; }
    if (arr && typeof arr === 'object') {
      var keys = Object.keys(arr);
      if (arr.tables && typeof arr.tables === 'object' && !Array.isArray(arr.tables)) { Object.keys(arr.tables).forEach(function (k) { var v = arr.tables[k]; if (Array.isArray(v)) addArr(k, v); else if (v && typeof v === 'object') addDict(k, v); }); return { tables: tables }; }
      var allArr = keys.length > 0 && keys.every(function (k) { return Array.isArray(arr[k]); });
      var allObj = keys.length > 0 && keys.every(function (k) { return arr[k] && typeof arr[k] === 'object' && !Array.isArray(arr[k]); });
      if (allArr) { keys.forEach(function (k) { addArr(k, arr[k]); }); return { tables: tables }; }
      if (allObj) { addDict('main', arr); return { tables: tables }; }
      return { error: 'JSON 顶层需为对象数组、字典对象 {"id":{...}}，或多表对象 {"表名":[...]}' };
    }
    return { error: 'JSON 顶层需为数组或对象' };
  }

  function isCrossIdChar(x) { return !!x && /[A-Za-z0-9_$\u4e00-\u9fff]/.test(x); }
  function aliasNumericContext(expr, alias) {
    var re = new RegExp(alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), m;
    while ((m = re.exec(expr))) {
      var i = m.index, before = expr.slice(Math.max(0, i - 10), i), after = expr.slice(i + alias.length, i + alias.length + 10);
      if (/[<>]=?\s*$/.test(before) || /^\s*[<>]=?/.test(after)) return true;
      if (/[+\-*\/%]\s*$/.test(before) || /^\s*[+\-*\/%]/.test(after)) return true;
      if (/(?:==|!=|===|!==)\s*-?(?:\d+\.?\d*|\.\d+)\s*$/.test(before)) return true;
      if (/^\s*(?:==|!=|===|!==)\s*-?(?:\d+\.?\d*|\.\d+)/.test(after)) return true;
    }
    return false;
  }
  function compileCrossRule(src, cols) {
    var aliasMap = {};
    cols.forEach(function (c, i) { aliasMap[c] = '__c' + i; });
    var sortedCols = cols.filter(function (c) { return c && c.length; }).slice().sort(function (a, b) { return b.length - a.length; });
    var out = '', i = 0, used = {};
    while (i < src.length) {
      var ch = src[i];
      if (ch === '"' || ch === "'" || ch === '`') {
        var q = ch, j = i + 1;
        while (j < src.length) {
          if (src[j] === '\\') { j += 2; continue; }
          if (src[j] === q) { j++; break; }
          j++;
        }
        out += src.slice(i, j); i = j; continue;
      }
      if (ch === '[') {
        var end = src.indexOf(']', i + 1);
        if (end > i) {
          var inner = src.slice(i + 1, end).trim();
          if (Object.prototype.hasOwnProperty.call(aliasMap, inner)) {
            out += aliasMap[inner]; used[inner] = true; i = end + 1; continue;
          }
        }
      }
      var matched = null;
      for (var ci = 0; ci < sortedCols.length; ci++) {
        var c = sortedCols[ci];
        if (src.substr(i, c.length) !== c) continue;
        var prev = i > 0 ? src[i - 1] : '', next = src[i + c.length] || '';
        if (prev && (isCrossIdChar(prev) || prev === '.')) continue;
        if (next && isCrossIdChar(next)) continue;
        matched = c; break;
      }
      if (matched) { out += aliasMap[matched]; used[matched] = true; i += matched.length; continue; }
      if (/[A-Za-z_$\u4e00-\u9fff]/.test(ch)) {
        var mm = /^[A-Za-z0-9_$\u4e00-\u9fff]+/.exec(src.slice(i));
        out += mm[0]; i += mm[0].length; continue;
      }
      out += ch; i++;
    }
    var argNames = cols.map(function (c, ci) { return '__c' + ci; });
    var fn;
    try { fn = new Function(argNames.join(','), 'return (' + out + ');'); }
    catch (e) { return { error: e.message, compiled: out }; }
    var numericFlags = cols.map(function (c) { return used[c] ? aliasNumericContext(out, aliasMap[c]) : false; });
    return { fn: fn, argNames: argNames, colNames: cols, numericFlags: numericFlags, compiled: out };
  }
  function crossValue(v) {
    if (v === undefined || v === null) return undefined;
    if (typeof v === 'number' || typeof v === 'boolean') return v;
    if (typeof v === 'string') {
      var s = v.trim();
      if (s === '') return undefined;
      if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s) && isFinite(Number(s))) return Number(s);
      return v;
    }
    return v;
  }

  function parseRules() {
    var errors = [];
    var pkCols = uniq(String($('#pk').value || '').split(/[,，+]/).map(function (x) { return x.trim(); }).filter(Boolean));
    var required = uniq(splitList($('#required').value));
    var numeric = uniq(splitList($('#numeric').value));
    var uniqueCols = uniq(splitList($('#uniqueCols').value));
    var ranges = [], enums = [], regexes = [], lengths = [], reqWhen = [], cross = [], refs = [];
    function lines(id) { return String($(id).value || '').split(/\r?\n/).map(function (l, i) { return { s: l.trim(), no: i + 1 }; }).filter(function (x) { return x.s && x.s[0] !== '#'; }); }
    lines('#ranges').forEach(function (it) {
      var p = it.s.split(/[\s,，]+/).filter(Boolean), col = '', mn = NaN, mx = NaN;
      if (p.length === 3 && isFinite(parseFloat(p[1])) && isFinite(parseFloat(p[2]))) { col = p[0]; mn = parseFloat(p[1]); mx = parseFloat(p[2]); }
      else {
        var rm = /^(.+?)[\s,，]+([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:-|~|～|到|至)\s*([+-]?(?:\d+\.?\d*|\.\d+))$/.exec(it.s);
        if (!rm) rm = /^(.+?)[\s,，]+([+-]?(?:\d+\.?\d*|\.\d+))[\s,，]+(?:-|~|～|到|至)?[\s,，]*([+-]?(?:\d+\.?\d*|\.\d+))$/.exec(it.s);
        if (rm) { col = rm[1].trim(); mn = parseFloat(rm[2]); mx = parseFloat(rm[3]); }
      }
      if (!col || !isFinite(mn) || !isFinite(mx)) { errors.push('范围规则第 ' + it.no + ' 行格式错误：' + it.s + '（写成「列 最小 最大」或「列 1-100」）'); return; }
      if (mn > mx) { errors.push('范围规则第 ' + it.no + ' 行：最小值大于最大值'); return; }
      ranges.push({ col: col, min: mn, max: mx });
    });
    lines('#enumRules').forEach(function (it) {
      var m = /^(\S+)\s+(.+)$/.exec(it.s); if (!m) { errors.push('枚举规则第 ' + it.no + ' 行格式错误：' + it.s); return; }
      enums.push({ col: m[1], vals: uniq(m[2].split(/[,，|]/).map(function (x) { return x.trim(); }).filter(Boolean)) });
    });
    lines('#regexRules').forEach(function (it) {
      var m = /^(\S+)\s*(?:=>|=~)\s*(.+)$/.exec(it.s) || /^(\S+)\s+(.+)$/.exec(it.s);
      if (!m) { errors.push('正则规则第 ' + it.no + ' 行格式错误：' + it.s); return; }
      try { regexes.push({ col: m[1], re: new RegExp(m[2]), src: m[2] }); } catch (e) { errors.push('正则规则第 ' + it.no + ' 行正则语法错误：' + e.message); }
    });
    lines('#lengthRules').forEach(function (it) {
      var p = it.s.split(/[\s,，]+/); if (p.length < 2 || p.length > 3) { errors.push('长度规则第 ' + it.no + ' 行格式错误：' + it.s); return; }
      var mn = p[1] === '' || p[1] === '-' ? 0 : parseFloat(p[1]), mx = p[2] === undefined || p[2] === '' || p[2] === '-' ? Infinity : parseFloat(p[2]);
      if (!isFinite(mn) || (p[2] !== undefined && p[2] !== '' && p[2] !== '-' && !isFinite(mx))) { errors.push('长度规则第 ' + it.no + ' 行数值无效：' + it.s); return; }
      lengths.push({ col: p[0], min: mn, max: mx });
    });
    lines('#reqWhen').forEach(function (it) {
      var m = /^(\S+)\s+when\s+(\S+?)\s*(=|!=|==)\s*(.*)$/i.exec(it.s);
      if (!m) { errors.push('条件必填第 ' + it.no + ' 行格式错误（例：stock when type=consumable）：' + it.s); return; }
      reqWhen.push({ col: m[1], condCol: m[2], neq: m[3] === '!=', val: m[4].trim() });
    });
    lines('#crossRules').forEach(function (it) {
      cross.push({ src: it.s, no: it.no });
    });
    lines('#refs').forEach(function (it) {
      var m = /^(\S+)\s*->\s*(?:(.+?)\.)?([A-Za-z0-9_\u4e00-\u9fa5]+)$/.exec(it.s);
      if (!m) { errors.push('外键规则第 ' + it.no + ' 行格式错误（例：itemId -> items.id）：' + it.s); return; }
      refs.push({ col: m[1], table: m[2] || '', target: m[3], raw: it.s });
    });
    return { pkCols: pkCols, required: required, numeric: numeric, uniqueCols: uniqueCols, ranges: ranges, enums: enums, regexes: regexes, lengths: lengths, reqWhen: reqWhen, cross: cross, refs: refs, errors: errors };
  }

  function getSourceTables() {
    if (fileTables) {
      var sel = $('#sheetSel').value;
      if (sel && sel !== '__all') return fileTables.filter(function (t) { return t.name === sel; });
      return fileTables;
    }
    var raw = $('#data').value;
    if (!raw.trim()) return null;
    var mode = fmtMode(); if (mode === 'auto') mode = autoMode(raw);
    if (mode === 'json') { var r = parseJsonTables(raw); if (r.error) return { error: r.error }; return r.tables; }
    var dsel = $('#delim').value, delim = dsel === 'auto' ? detectDelim(raw) : dsel;
    var p = parseCsv(raw, delim); if (p.error) return { error: p.error }; return [p];
  }

  function validate() {
    lastIssues = []; lastSummary = null; lastRows = [];
    var src = getSourceTables();
    var st = $('#statusPill'), jb = $('#jumpBox'); jb.style.display = 'none';
    if (!src) {
      $('#fmtPill').textContent = '等待输入'; $('#colPills').innerHTML = ''; $('#tablePills').innerHTML = '';
      ['sTotal', 'sPass', 'sFail', 'sIssues'].forEach(function (id) { $('#' + id).textContent = '0'; }); $('#sTypes').textContent = '0 类'; $('#sTables').textContent = '0';
      $('#issueBody').innerHTML = '<tr><td colspan="6" class="muted" style="padding:14px">粘贴 CSV / TSV / JSON 或选择 .xlsx 文件后开始校验</td></tr>';
      $('#issuePill').textContent = '0 条'; st.className = 'pill'; st.textContent = '等待输入'; $('#resHint').textContent = ''; $('#rulePill').textContent = '—'; return;
    }
    if (src.error) {
      lastIssues.push({ table: '—', loc: '整份数据', row: null, key: '—', field: '—', type: '解析错误', detail: src.error });
      lastSummary = { total: 0, pass: 0, fail: 0, global: 1, tables: 0 };
      curTables = []; renderResult(false); return;
    }
    curTables = src;
    var rules = parseRules();
    $('#rulePill').textContent = rules.errors.length ? ('规则错误 ' + rules.errors.length) : '规则正常';
    var issues = [];
    rules.errors.forEach(function (msg) { issues.push({ table: '规则', loc: '规则', row: null, key: '—', field: '—', type: '规则错误', detail: msg }); });
    var totalRows = 0, badRows = {}, byType = {}, passCount = 0, tableInfo = [];
    // 预先建各表记录/列信息
    var tableMap = {};
    src.forEach(function (t) {
      tableMap[t.name] = t;
      var recs = t.records.map(function (rec, ri) {
        var o = {};
        if (t.lineMode) { rec.cells.forEach(function (c, i) { if (i < t.columns.length) o[t.columns[i]] = c; }); }
        else if (rec.obj && typeof rec.obj === 'object' && !Array.isArray(rec.obj)) { o = rec.obj; }
        else o = null;
        return o;
      });
      t._objs = recs;
    });
    // 目标表列值集合（外键）
    function refSet(ref, selfTable) {
      var tn = ref.table || selfTable.name, t = tableMap[tn]; if (!t) return { err: '目标表“' + tn + '”不存在' };
      if (t.columns.indexOf(ref.target) < 0) return { err: '目标列“' + tn + '.' + ref.target + '”不存在' };
      var s = {}; t._objs.forEach(function (o) { if (o && ref.target in o && o[ref.target] !== '' && o[ref.target] != null) s[String(o[ref.target]).trim()] = 1; });
      return { set: s, table: tn };
    }
    src.forEach(function (t) {
      var cols = t.columns;
      var crossCompiled = [];
      rules.cross.forEach(function (cr) {
        var cc = compileCrossRule(cr.src, cols);
        if (cc.error) issues.push({ table: t.name, loc: '规则', row: null, key: '—', field: '跨列', type: '规则错误', detail: '跨列条件第 ' + cr.no + ' 行语法错误（表 ' + t.name + '）：' + cc.error + '（' + cr.src + '）' });
        else { cc.src = cr.src; cc.no = cr.no; crossCompiled.push(cc); }
      });
      var colText = (t.lineMode ? '表头/文本' : '字段');
      $('#colPills').innerHTML = '';
      // 列存在性提示（只对第一张或所有表累积到全局 issue）
      if (rules.pkCols.length && !rules.pkCols.every(function (c) { return cols.indexOf(c) >= 0 || c === '__key'; })) {
        var missingPk = rules.pkCols.filter(function (c) { return cols.indexOf(c) < 0 && c !== '__key'; });
        issues.push({ table: t.name, loc: colText, row: null, key: '—', field: missingPk.join(','), type: '缺少列', detail: '主键列“' + missingPk.join(',') + '”不在表中' });
      }
      rules.required.forEach(function (c) { if (cols.indexOf(c) < 0) issues.push({ table: t.name, loc: colText, row: null, key: '—', field: c, type: '规则提示', detail: '必填列“' + c + '”不在表中，已忽略' }); });
      rules.numeric.concat(rules.ranges.map(function (r) { return r.col; })).forEach(function (c, i, arr) { if (arr.indexOf(c) !== i) return; if (cols.indexOf(c) < 0) issues.push({ table: t.name, loc: colText, row: null, key: '—', field: c, type: '规则提示', detail: '数值列“' + c + '”不在表中，已忽略' }); });
      rules.uniqueCols.forEach(function (c) { if (cols.indexOf(c) < 0) issues.push({ table: t.name, loc: colText, row: null, key: '—', field: c, type: '规则提示', detail: '唯一列“' + c + '”不在表中，已忽略' }); });
      // 外键目标预解析
      var refs = rules.refs.map(function (r) { var rs = refSet(r, t); if (rs.err) issues.push({ table: t.name, loc: '规则', row: null, key: '—', field: r.col, type: '规则错误', detail: '外键 ' + r.raw + '：' + rs.err }); return { r: r, set: rs.set || null, err: rs.err || null }; });
      var pkMap = {}, uniqMaps = {}; rules.uniqueCols.forEach(function (c) { uniqMaps[c] = {}; });
      var rangeCols = rules.ranges.map(function (r) { return r.col; }), numCheck = uniq(rules.numeric.concat(rangeCols));
      var enumsByCol = {}; rules.enums.forEach(function (e) { enumsByCol[e.col] = e; });
      var regexByCol = {}; rules.regexes.forEach(function (r) { (regexByCol[r.col] = regexByCol[r.col] || []).push(r); });
      var lenByCol = {}; rules.lengths.forEach(function (r) { (lenByCol[r.col] = lenByCol[r.col] || []).push(r); });
      var keyName = t.name + '\u0001', rowsBad = 0;
      t.records.forEach(function (rec, ri) {
        var o = t._objs[ri], loc = t.lineMode ? ('第 ' + rec.line + ' 行') : ('第 ' + (ri + 1) + ' 项');
        var keyText = '';
        function add(field, type, detail) {
          issues.push({ table: t.name, loc: loc, row: ri + 1, line: rec.line, key: keyText || '—', field: field || '—', type: type, detail: detail, raw: o ? JSON.parse(JSON.stringify(o)) : null });
          if (!badRows[keyName + ri]) { badRows[keyName + ri] = true; rowsBad++; }
          byType[type] = (byType[type] || 0) + 1;
        }
        if (t.lineMode && (rec.tooFew || rec.tooMany)) add('整行', '列数不一致', '该行有 ' + rec.cells.length + ' 列，表头有 ' + cols.length + ' 列（分隔符：' + (t.delim === TSV ? 'Tab' : t.delim) + '）');
        if (o === null) { add('整项', '格式错误', '数组元素不是对象，无法校验'); return; }
        var v0 = function (c) { return c === '__key' && o.__key !== undefined ? o.__key : o[c]; };
        // 主键
        if (rules.pkCols.length) {
          var vals = rules.pkCols.map(function (c) { var v = v0(c); return v === undefined || v === null ? '' : String(v).trim(); });
          if (vals.some(function (x) { return x === ''; })) add(rules.pkCols.join('+'), '主键为空', '主键列“' + rules.pkCols.join('+') + '”的值有空缺，无法查重');
          else { keyText = vals.join(' | '); if (pkMap[keyText] !== undefined) add(rules.pkCols.join('+'), '主键重复', '主键值“' + keyText + '”重复，首次出现在' + pkMap[keyText]); else pkMap[keyText] = loc; }
        } else if (o.__key !== undefined) keyText = String(o.__key);
        // 必填
        rules.required.forEach(function (c) {
          if (cols.indexOf(c) < 0) return;
          var v = o[c];
          if (v === undefined) add(c, '缺字段', '缺少必填字段“' + c + '”');
          else if (v === null || String(v).trim() === '') add(c, '空值', '必填字段“' + c + '”为空');
        });
        // 条件必填
        rules.reqWhen.forEach(function (rq) {
          if (cols.indexOf(rq.col) < 0 || cols.indexOf(rq.condCol) < 0) return;
          var cv = o[rq.condCol]; cv = cv === undefined || cv === null ? '' : String(cv).trim();
          var hit = rq.neq ? (cv !== rq.val) : (cv === rq.val);
          if (!hit) return;
          var v = o[rq.col];
          if (v === undefined || v === null || String(v).trim() === '') add(rq.col, '条件必填', '当 ' + rq.condCol + (rq.neq ? ' != ' : ' = ') + rq.val + ' 时，“' + rq.col + '”必填');
        });
        // 其他列唯一
        rules.uniqueCols.forEach(function (c) {
          if (cols.indexOf(c) < 0) return;
          var v = o[c]; if (v === undefined || v === null || String(v).trim() === '') return;
          var s = String(v).trim();
          if (uniqMaps[c][s] !== undefined) add(c, '唯一重复', '“' + c + '”的值 “' + s + '” 重复，首次出现在' + uniqMaps[c][s]);
          else uniqMaps[c][s] = loc;
        });
        // 数值 + 范围
        numCheck.forEach(function (c) {
          if (cols.indexOf(c) < 0) return;
          var v = o[c]; if (v === undefined || v === null || String(v).trim() === '') return;
          var rawStr = String(v).trim(), num = Number(rawStr);
          if (!isFinite(num) || /^0[xX]/.test(rawStr)) { add(c, '非法数值', '“' + c + '”的值 “' + rawStr + '” 不是有效数字'); return; }
          rules.ranges.forEach(function (r) { if (r.col === c && (num < r.min || num > r.max)) add(c, '数值越界', '“' + c + '”= ' + rawStr + '，超出允许范围 ' + r.min + ' ~ ' + r.max); });
        });
        // 枚举
        Object.keys(enumsByCol).forEach(function (c) {
          if (cols.indexOf(c) < 0) return; var v = o[c]; if (v === undefined || v === null || String(v).trim() === '') return;
          var s = String(v).trim(); if (enumsByCol[c].vals.indexOf(s) < 0) add(c, '枚举非法', '“' + c + '”= “' + s + '” 不在枚举 [' + enumsByCol[c].vals.join(', ') + '] 中');
        });
        // 正则
        Object.keys(regexByCol).forEach(function (c) {
          if (cols.indexOf(c) < 0) return; var v = o[c]; if (v === undefined || v === null || String(v).trim() === '') return;
          regexByCol[c].forEach(function (r) { if (!r.re.test(String(v))) add(c, '正则不匹配', '“' + c + '”= “' + String(v) + '” 不匹配 /' + r.src + '/'); });
        });
        // 长度
        Object.keys(lenByCol).forEach(function (c) {
          if (cols.indexOf(c) < 0) return; var v = o[c]; if (v === undefined || v === null || String(v).trim() === '') return;
          var len = Array.from(String(v)).length;
          lenByCol[c].forEach(function (r) { if (len < r.min || len > r.max) add(c, '长度不符', '“' + c + '”长度 ' + len + '，要求 ' + (r.max === Infinity ? '≥ ' + r.min : r.min + ' ~ ' + r.max)); });
        });
        // 跨列条件（按表列名编译为安全别名变量；数值文本转数字，空值视为 undefined）
        crossCompiled.forEach(function (cr) {
          var args = [], badCols = [];
          cr.colNames.forEach(function (col, ci) {
            var raw = col === '__key' && o.__key !== undefined ? o.__key : o[col];
            var norm = crossValue(raw);
            if (cr.numericFlags[ci]) {
              var rawStr = raw === undefined || raw === null ? '' : String(raw).trim();
              if (rawStr !== '' && typeof norm !== 'number') badCols.push({ col: col, raw: rawStr });
            }
            args.push(norm);
          });
          if (badCols.length) {
            badCols.forEach(function (b) { add(b.col, '非法数值', '跨列条件需要数值，但“' + b.col + '”的值 “' + b.raw + '” 不是有效数字（' + cr.src + '）'); });
            return;
          }
          try { var ok = cr.fn.apply(null, args); if (!ok) add('跨列', '条件不满足', '跨列条件不成立：' + cr.src); }
          catch (err) { add('跨列', '规则执行错误', '跨列条件执行出错：' + (err && err.message ? err.message : err) + '（' + cr.src + '）'); }
        });
        // 外键
        refs.forEach(function (rf) {
          if (rf.err) return; if (cols.indexOf(rf.r.col) < 0) return;
          var v = o[rf.r.col]; if (v === undefined || v === null || String(v).trim() === '') return;
          if (rf.set[String(v).trim()] !== 1) add(rf.r.col, '外键缺失', '“' + rf.r.col + '”= “' + String(v) + '” 在目标表 ' + (rf.r.table || t.name) + '.' + rf.r.target + ' 中不存在');
        });
      });
      if (t.records.length > rowsBad) passCount += t.records.length - rowsBad;
      totalRows += t.records.length;
      tableInfo.push(t.name + ':' + t.records.length + '行');
    });
    var badCount = Object.keys(badRows).length;
    var globalIssueRows = issues.filter(function (x) { return x.row == null; }).length;
    var finalByType = {};
    issues.forEach(function (x) { finalByType[x.type] = (finalByType[x.type] || 0) + 1; });
    lastIssues = issues; lastSummary = { total: totalRows, pass: passCount, fail: badCount, byType: finalByType, global: globalIssueRows, tables: src.length };
    lastRows = src.map(function (t) { return t.name + '（' + t.columns.length + ' 列 · ' + t.records.length + ' 行）'; });
    // 列信息：合并所有表显示或单表
    var allCols = uniq(src.reduce(function (a, t) { return a.concat(t.columns); }, []));
    $('#colPills').innerHTML = '<span class="mini-label" style="margin:0 4px 0 0">' + (src.length > 1 ? '全部列' : '识别列') + '</span>' + allCols.map(function (c) { return '<span class="pill">' + esc(c) + '</span>'; }).join('');
    $('#tablePills').innerHTML = '<span class="mini-label" style="margin:0 4px 0 0">数据表</span>' + lastRows.map(function (s) { return '<span class="pill acc">' + esc(s) + '</span>'; }).join('');
    var mode = fileTables ? 'XLSX 文件' : (fmtMode() === 'auto' ? (autoMode($('#data').value) === 'json' ? 'JSON' : 'CSV') : fmtMode().toUpperCase());
    var dsel = $('#delim').value, dlabel = dsel === 'auto' ? ('自动 → ' + (detectDelim($('#data').value) === TSV ? 'Tab' : detectDelim($('#data').value))) : (dsel === TSV ? 'Tab' : dsel);
    $('#fmtPill').textContent = fileLabel ? ('XLSX · ' + fileLabel) : (mode === 'JSON' ? 'JSON' : ('CSV · 分隔符 ' + dlabel));
    renderResult(true);
  }

  function renderResult(ok) {
    var issues = lastIssues, sum = lastSummary;
    $('#sTotal').textContent = sum ? sum.total : '0'; $('#sPass').textContent = sum ? sum.pass : '0'; $('#sFail').textContent = sum ? sum.fail : '0';
    $('#sIssues').textContent = issues.length; $('#sTables').textContent = sum ? sum.tables : '0';
    var types = uniq(issues.map(function (x) { return x.type; }));
    $('#sTypes').textContent = types.length ? types.length + ' 类' : '0 类';
    var st = $('#statusPill'), ruleErr = issues.filter(function (x) { return x.type === '规则错误'; }).length;
    if (!sum) { st.className = 'pill bad'; st.textContent = '解析失败'; }
    else if (!issues.length) { st.className = 'pill good'; st.textContent = '全部通过'; }
    else if (sum.fail > 0) { st.className = 'pill bad'; st.textContent = '未通过'; }
    else if (ruleErr) { st.className = 'pill bad'; st.textContent = '规则错误（未通过）'; }
    else { st.className = 'pill warn'; st.textContent = '通过（有提示）'; }
    var h = '';
    issues.slice(0, 800).forEach(function (x, idx) {
      var cls = x.type === '规则提示' ? 'warn' : 'bad';
      h += '<tr class="iss-row" data-i="' + idx + '" style="cursor:' + (x.row != null ? 'pointer' : 'default') + '"><td class="mono">' + esc(x.table) + '</td><td class="mono">' + esc(x.loc) + '</td><td class="mono">' + esc(x.key) + '</td><td class="mono">' + esc(x.field) + '</td><td><span class="pill ' + cls + '">' + esc(x.type) + '</span></td><td>' + esc(x.detail) + '</td></tr>';
    });
    $('#issueBody').innerHTML = h || '<tr><td colspan="6" class="good" style="padding:14px;color:var(--green)">未发现任何问题，配置表通过全部校验。</td></tr>';
    $('#issuePill').textContent = issues.length + ' 条' + (issues.length > 800 ? '（仅显示前 800）' : '');
    if (sum) { var tstat = Object.keys(sum.byType || {}).map(function (k) { return k + ' ×' + sum.byType[k]; }).join('，'); $('#resHint').textContent = issues.length ? ('问题分布：' + tstat) : '主键唯一、必填完整、数值/枚举/正则/长度合法，跨列条件与外键全部满足。'; }
    else $('#resHint').textContent = '修复解析错误后会重新校验。';
    lastIssues._lastSummary = sum;
  }

  function jumpTo(idx) {
    var x = lastIssues[idx]; if (!x || x.row == null) return;
    var jb = $('#jumpBox'); jb.style.display = '';
    var tbl = curTables.filter(function (t) { return t.name === x.table; })[0];
    var rec = tbl ? tbl.records[x.row - 1] : null;
    var detail = '已定位：' + x.table + ' · ' + x.loc + (x.key && x.key !== '—' ? ' · 主键 ' + x.key : '');
    jb.textContent = detail + '\n' + (rec && rec.raw ? JSON.stringify(rec.raw, null, 2) : (rec ? JSON.stringify(rec.cells) : ''));
    if (!fileTables && fmtMode() !== 'json' && String($('#data').value).trim()[0] !== '[' && String($('#data').value).trim()[0] !== '{') {
      var ta = $('#data'), targetLine = rec ? rec.line : x.row + 1, lines = ta.value.split('\n'), start = 0;
      for (var i = 0; i < targetLine - 1 && i < lines.length; i++) start += lines[i].length + 1;
      var end = start + ((lines[targetLine - 1] || '').length);
      ta.focus(); ta.setSelectionRange(start, end);
      var lh = Math.max(16, (ta.scrollHeight - 20) / Math.max(1, lines.length));
      ta.scrollTop = Math.max(0, (targetLine - 1) * lh - ta.clientHeight / 2 + lh / 2);
    }
  }
  $('#issueBody').addEventListener('click', function (e) { var tr = e.target.closest('tr.iss-row'); if (!tr) return; jumpTo(+tr.dataset.i); });

  function issuesText() { return lastIssues.map(function (x) { return '[' + x.type + '] ' + x.table + ' · ' + x.loc + ' · 主键 ' + x.key + ' · 字段 ' + x.field + '：' + x.detail; }).join('\n'); }
  $('#cpIssues').onclick = function () { if (!lastIssues.length) { GK.toast('没有问题需要复制', 'err'); return; } GK.copy(issuesText()); };
  $('#dlCsv').onclick = function () {
    if (!lastIssues.length) { GK.toast('没有问题可导出', 'err'); return; }
    var lines = ['表,位置,主键,字段,问题类型,详情'];
    lastIssues.forEach(function (x) { lines.push([x.table, x.loc, x.key, x.field, x.type, x.detail].map(function (c) { return /[",\r\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(',')); });
    GK.download('validation_issues.csv', '\uFEFF' + lines.join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
  };

  function loadSample(kind) {
    fileTables = null; fileLabel = ''; $('#filePill').style.display = 'none'; $('#sheetSel').style.display = 'none';
    if (kind === 'csv') { $('#data').value = SAMPLE_CSV; $('#delim').value = 'auto'; $('#fmtSeg button[data-f="auto"]').click(); $('#pk').value = 'id'; $('#required').value = 'name,price'; $('#numeric').value = 'price,dropRate,stock'; $('#ranges').value = 'price 0 9999\ndropRate 0 1\nstock 0 9999'; $('#enumRules').value = 'type weapon,consumable,material'; $('#uniqueCols').value = ''; $('#regexRules').value = ''; $('#lengthRules').value = 'name 1 10'; $('#reqWhen').value = ''; $('#crossRules').value = ''; $('#refs').value = ''; }
    else if (kind === 'tsv') { $('#data').value = SAMPLE_TSV; $('#delim').value = 'auto'; $('#fmtSeg button[data-f="auto"]').click(); $('#pk').value = 'id'; $('#required').value = 'name,price'; $('#numeric').value = 'price,dropRate,stock'; $('#ranges').value = 'price 0 9999\ndropRate 0 1\nstock 0 9999'; $('#enumRules').value = 'type weapon,consumable,material'; $('#uniqueCols').value = ''; $('#regexRules').value = ''; $('#lengthRules').value = ''; $('#reqWhen').value = ''; $('#crossRules').value = ''; $('#refs').value = ''; }
    else if (kind === 'dict') { $('#data').value = SAMPLE_DICT; $('#delim').value = 'auto'; $('#fmtSeg button[data-f="auto"]').click(); $('#pk').value = '__key'; $('#required').value = 'name'; $('#numeric').value = 'cd,damage'; $('#ranges').value = 'cd 0 60\ndamage 0 9999'; $('#enumRules').value = 'type active,passive'; $('#uniqueCols').value = ''; $('#regexRules').value = ''; $('#lengthRules').value = ''; $('#reqWhen').value = ''; $('#crossRules').value = 'type == "passive" ? cd == 0 : cd >= 0'; $('#refs').value = ''; }
    else { $('#data').value = SAMPLE_JSON; $('#delim').value = 'auto'; $('#fmtSeg button[data-f="auto"]').click(); $('#pk').value = 'id'; $('#required').value = 'name,damage'; $('#numeric').value = 'cd,damage,mp'; $('#ranges').value = 'cd 0 60\ndamage 0 9999\nmp 0 999'; $('#enumRules').value = ''; $('#uniqueCols').value = ''; $('#regexRules').value = 'id => ^SK_\\d+$'; $('#lengthRules').value = ''; $('#reqWhen').value = ''; $('#crossRules').value = ''; $('#refs').value = ''; }
    validate();
  }
  $('#loadCsv').onclick = function () { loadSample('csv'); };
  $('#loadTsv').onclick = function () { loadSample('tsv'); };
  $('#loadJson').onclick = function () { loadSample('json'); };
  $('#loadDict').onclick = function () { loadSample('dict'); };
  $('#clearBtn').onclick = function () { fileTables = null; fileLabel = ''; $('#filePill').style.display = 'none'; $('#sheetSel').style.display = 'none'; $('#data').value = ''; validate(); };
  $('#runBtn').onclick = function () { validate(); if (lastSummary) GK.toast(lastIssues.length ? ('校验完成：' + lastIssues.length + ' 个问题') : '校验完成：全部通过'); };
  $('#fileBtn').onclick = function () { $('#fileInput').click(); };
  $('#fileInput').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var name = f.name, lower = name.toLowerCase();
    var done = function (tables, label, isXlsx) {
      fileTables = tables; fileLabel = label; $('#filePill').style.display = ''; $('#filePill').textContent = label;
      $('#data').value = ''; // 文件模式不显示文本
      if (isXlsx && tables.length > 1) { $('#sheetSel').style.display = ''; $('#sheetSel').innerHTML = '<option value="__all">全部工作表</option>' + tables.map(function (t) { return '<option value="' + esc(t.name) + '">' + esc(t.name) + '</option>'; }).join(''); }
      else { $('#sheetSel').style.display = 'none'; $('#sheetSel').innerHTML = '<option value="__all">全部工作表</option>'; }
      validate();
    };
    if (lower.endsWith('.xlsx')) {
      GK.xlsx(f).then(function (sheets) {
        var tables = sheets.map(function (sh) { var t = GK.xlsxToTable(sh); return rowsToObjTable(sh.name, t.columns, t.rows); });
        done(tables, name, true);
      }).catch(function (err) { GK.toast('读取 xlsx 失败：' + err.message, 'err'); });
    } else {
      GK.readFile(f, 'text').then(function (txt) {
        var raw = String(txt).replace(/^\uFEFF/, '');
        var isJson = lower.endsWith('.json') || raw.trim()[0] === '[' || raw.trim()[0] === '{';
        if (isJson) { var r = parseJsonTables(raw); if (r.error) { GK.toast(r.error, 'err'); return; } done(r.tables, name, false); }
        else { var dsel = $('#delim').value, delim = dsel === 'auto' || dsel === '' ? detectDelim(raw) : dsel; if (lower.endsWith('.tsv')) delim = TSV; var p = parseCsv(raw, delim); if (p.error) { GK.toast(p.error, 'err'); return; } p.name = name.replace(/\.[^.]+$/, '') || 'main'; done([p], name, false); }
      }).catch(function (err) { GK.toast('读取文件失败：' + err.message, 'err'); });
    }
    e.target.value = '';
  });
  $('#sheetSel').addEventListener('change', validate);
  var auto = GK.debounce(function () { validate(); }, 320);
  root.addEventListener('input', function (e) {
    if (e.target.id === 'data') { fileTables = null; fileLabel = ''; $('#filePill').style.display = 'none'; $('#sheetSel').style.display = 'none'; auto(); return; }
    if (RULE_IDS.indexOf(e.target.id) >= 0) auto();
  });
  root.addEventListener('change', function (e) { if (e.target.id === 'delim') { fileTables = null; validate(); } });
  $('#fmtSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]'); if (!b) return;
    Array.prototype.forEach.call(root.querySelectorAll('#fmtSeg button'), function (x) { x.classList.toggle('on', x === b); });
    fileTables = null; fileLabel = ''; $('#filePill').style.display = 'none'; validate();
  });

  function renderTpl() {
    $('#tplSel').innerHTML = '<option value="">（选择模板）</option>' + templates.map(function (t, i) { return '<option value="' + i + '">' + esc(t.name) + '</option>'; }).join('');
  }
  $('#tplSave').onclick = function () {
    var name = ctx.prompt('模板名称（例如：道具表规则）', '模板 ' + (templates.length + 1)); if (!name) return;
    var rules = {}; RULE_IDS.forEach(function (id) { rules[id] = $('#' + id).value; });
    var idx = -1; templates.forEach(function (t, i) { if (t.name === name) idx = i; });
    var item = { name: name.trim(), rules: rules };
    if (idx >= 0) templates[idx] = item; else templates.push(item);
    ctx.store.set('tpl', templates); renderTpl(); $('#tplSel').value = String(idx >= 0 ? idx : templates.length - 1); GK.toast('已保存规则模板');
  };
  $('#tplDel').onclick = function () {
    var v = $('#tplSel').value; if (v === '') { GK.toast('请先选择要删除的模板', 'err'); return; }
    var t = templates[+v]; if (!t) return;
    if (!window.confirm('删除模板“' + t.name + '”？')) return;
    templates.splice(+v, 1); ctx.store.set('tpl', templates); renderTpl(); GK.toast('已删除模板');
  };
  $('#tplSel').addEventListener('change', function () {
    var v = this.value; if (v === '') return; var t = templates[+v]; if (!t) return;
    RULE_IDS.forEach(function (id) { if (t.rules && t.rules[id] != null) $('#' + id).value = t.rules[id]; });
    validate(); GK.toast('已载入模板：' + t.name);
  });
  function itemToolRows() {
    var saved = GK.toolStore('item-table').get('state', null), arr = null;
    if (saved) {
      if (Array.isArray(saved.items)) arr = saved.items;
      else if (saved.p && saved.p[0] && Array.isArray(saved.p[0].items)) arr = saved.p[0].items;
      else if (saved.state && saved.state.p && saved.state.p[0] && Array.isArray(saved.state.p[0].items)) arr = saved.state.p[0].items;
    }
    return arr && arr.length ? arr : null;
  }
  function itemRowsCsv(arr) {
    var rows = [['物品ID', '名称', '类型', '品质', '攻击', '防御', '回复', '基础价值', '权重', '掉落分组', '备注']];
    arr.forEach(function (x) {
      rows.push([x.id || '', x.name || '', x.type || '', x.rarity || '', x.atk == null ? 0 : x.atk, x.def == null ? 0 : x.def, x.heal == null ? 0 : x.heal, x.value == null ? 0 : x.value, x.weight == null ? 10 : x.weight, x.dropGroup || x.group || '', x.note || '']);
    });
    return GK.csvEncode(rows);
  }
  $('#tplFromItems').onclick = function () {
    var arr = itemToolRows();
    if (!arr) { GK.toast('物品表工具里还没有保存的物品：先打开「物品表 / 道具表」载入示例或添加物品，它会自动保存', 'err'); return; }
    var types = ['装备', '消耗品', '材料', '任务道具', '货币', '其他'], rars = ['普通', '精良', '稀有', '史诗', '传说'];
    arr.forEach(function (x) { var t = String(x.type || '').trim(), r = String(x.rarity || '').trim(); if (t && types.indexOf(t) < 0) types.push(t); if (r && rars.indexOf(r) < 0) rars.push(r); });
    $('#pk').value = '物品ID';
    $('#required').value = '物品ID,名称';
    $('#numeric').value = '攻击,防御,回复,基础价值,权重';
    $('#ranges').value = '攻击 0 99999\n防御 0 99999\n回复 0 999999\n基础价值 0 9999999\n权重 0 999999';
    $('#enumRules').value = '类型 ' + types.join(',') + '\n品质 ' + rars.join(',');
    $('#uniqueCols').value = '';
    $('#regexRules').value = '物品ID => ^[A-Za-z0-9_\\-]+$';
    $('#lengthRules').value = '名称 1 60';
    $('#reqWhen').value = '';
    $('#crossRules').value = '';
    $('#refs').value = '';
    var curData = String($('#data').value || '').trim();
    var firstLine = (curData.split(/\r?\n/)[0] || '');
    if (!fileTables && (!curData || !/物品ID|基础价值/.test(firstLine))) {
      $('#data').value = itemRowsCsv(arr);
      var autoBtn = root.querySelector('#fmtSeg button[data-f="auto"]');
      if (autoBtn) root.querySelectorAll('#fmtSeg button').forEach(function (b) { b.classList.toggle('on', b === autoBtn); });
      if ($('#delim')) $('#delim').value = 'auto';
    }
    validate();
    GK.toast('已按物品表生成中文规则并重新校验');
  };
  renderTpl();
  validate();
});