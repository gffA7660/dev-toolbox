/* CSV / TSV / XLSX ⇄ JSON / Lua 表 / TypeScript 类型 v2：保留空字符串与尾零、按列强制类型、字典 JSON 转 CSV、拖入文件、xlsx、Lua/TS 输出、引号换行预览修正 */
GK.registerTool('csv-json', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid c2">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">转换设置 <small>OPTIONS</small><span class="ph-r"><span class="pill" id="filePill" style="display:none">—</span></span></div>
        <div class="tpanel-b">
          <div class="f"><span>转换方向</span><div class="seg" id="dirSeg"><button data-d="c2j" class="on">表格文本 → JSON</button><button data-d="j2c">JSON → CSV</button></div></div>
          <div class="g3">
            <label class="f"><span>CSV 分隔符</span><select id="delim"><option value="auto">自动识别</option><option value="comma">逗号 ,</option><option value="semi">分号 ;</option><option value="tab">Tab</option><option value="pipe">竖线 |</option></select></label>
            <label class="f" id="indentWrap"><span>JSON 缩进</span><select id="indent"><option value="2">2 空格</option><option value="1">1 空格</option><option value="3">3 空格</option><option value="4">4 空格</option><option value="6">6 空格</option><option value="8">8 空格</option><option value="tab">Tab</option><option value="0">压缩单行</option></select></label>
            <label class="f" id="outFmtWrap"><span>输出格式</span><select id="outFmt"><option value="json">JSON 数组</option><option value="lua">Lua 表</option><option value="ts">TypeScript 类型</option></select></label>
          </div>
          <div class="rowf" style="margin-top:8px;align-items:center;flex-wrap:wrap">
            <label class="f" id="headerWrap" style="flex:none;margin:0"><span>首行处理</span><label class="chk" style="height:30px"><input type="checkbox" id="hasHeader" checked> 首行是表头</label></label>
            <button class="btn sm ghost" id="fileBtn" style="margin-bottom:1px">选择文件</button>
            <input type="file" id="fileInput" accept=".csv,.tsv,.txt,.json,.xlsx" style="display:none" data-nosave>
            <select id="sheetSel" style="display:none;max-width:160px"></select>
            <span class="hint" style="margin:0">也可直接把 .csv / .tsv / .json / .xlsx 拖到下方输入框</span>
          </div>
          <div class="rowf" style="margin-top:8px;flex-wrap:wrap">
            <label class="chk" id="inferWrap"><input type="checkbox" id="infer" checked> 类型推断（数字 / 布尔）</label>
            <label class="chk"><input type="checkbox" id="emptyNull"> 空格子转 null</label>
            <label class="chk"><input type="checkbox" id="keepZero" checked> 保留数字尾零（0.50 不转 0.5）</label>
            <label class="chk"><input type="checkbox" id="omitMissing"> 缺列时省略字段</label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 130px;gap:10px;margin-top:8px" id="typeWrap">
            <label class="f" style="margin:0"><span>按列强制类型 <em>每行：列名 类型；类型：string / int / float / bool / array / json（未写的列按上面的自动推断）</em></span><textarea id="colTypes" class="code" style="min-height:58px" spellcheck="false" placeholder="itemId string&#10;tags array&#10;meta json"></textarea></label>
            <label class="f" style="margin:0"><span>数组拆分符 <em>array 列按它拆</em></span><input type="text" id="arrSep" value="|" maxlength="4"></label>
          </div>
          <div class="btn-group" style="margin-top:10px"><button class="btn sm ghost" id="sample">载入示例</button><button class="btn sm ghost" id="clear">清空</button><button class="btn sm ghost" id="swapToIn">结果放回输入</button></div>
          <div class="hint" id="warnBox" style="margin-top:8px"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h"><span id="inTitle">CSV / TSV 文本</span> <small>INPUT · 可拖入文件</small><span class="ph-r"><span class="pill" id="inMeta">0 行</span></span></div>
        <div class="tpanel-b"><textarea id="in" class="code" style="min-height:230px" spellcheck="false"></textarea></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h"><span id="outTitle">JSON 数组</span> <small>OUTPUT</small><span class="ph-r"><span class="pill" id="outMeta">—</span><button class="btn sm ghost" id="cp">复制</button><button class="btn sm ghost" id="dl">下载</button></span></div>
        <div class="tpanel-b"><textarea id="out" class="code" style="min-height:230px" spellcheck="false" readonly></textarea></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">表格预览 <small>PREVIEW · 前 8 行</small><span class="ph-r"><span class="pill" id="prevMeta"></span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:220px;border:none;border-radius:0"><table class="tbl" id="prev"></table></div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = 'id,name,type,price,stackable,desc,tags\n1001,铁剑,weapon,0.50,false,新手武器,近战|单手\n1002,生命药水,consumable,35,true,"恢复 50 点生命值\n可叠加",药水|消耗\n1003,星铁矿,material,8,true,用于锻造的常见矿石,材料\n1004,暗影水晶,rare,0,true,"稀有材料, 可在夜晚采集",材料|稀有';
  var SAMPLE_JSON = '[\n  { "id": 1001, "name": "铁剑", "type": "weapon", "price": 0.50 },\n  { "id": 1002, "name": "生命药水", "type": "consumable", "price": 35 }\n]';
  var dir = 'c2j', xlsxSheets = null, lastWarns = [], lastOutKind = 'json', lastRowsData = { arr: [], headers: [] };
  var DELIMS = { comma: ',', semi: ';', tab: '\t', pipe: '|' };

  function getDelim(text) {
    var v = $('#delim').value;
    if (v !== 'auto') return DELIMS[v] || ',';
    var first = String(text || '').split(/\r?\n/).find(function (l) { return l.trim() !== ''; }) || '', best = ',', bestN = 0;
    [',', ';', '\t', '|'].forEach(function (d) { var n = first.split(d).length - 1; if (n > bestN) { bestN = n; best = d; } });
    return best;
  }
  function delimLabel(d) { return d === '\t' ? 'Tab' : d === ',' ? '逗号' : d === ';' ? '分号' : d === '|' ? '竖线' : d; }
  function splitCSV(text, delim) {
    text = String(text).replace(/^\uFEFF/, '');
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += ch; }
      else if (ch === '"' && cur === '') inQ = true;
      else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (ch !== '\r') cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return !(r.length === 1 && r[0].trim() === ''); });
  }
  function inferVal(s, keepZero, emptyNull) {
    var raw = String(s);
    if (raw.trim() === '') return emptyNull ? null : '';
    var t = raw.trim();
    if (/^(true|false)$/i.test(t)) return t.toLowerCase() === 'true';
    if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(t) && t.replace(/[-.]/g, '').length <= 15) {
      if (keepZero && /\.\d*0$/.test(t)) return raw;
      return Number(t);
    }
    return s;
  }
  function parseTypeRules() {
    var map = {};
    String($('#colTypes').value || '').split(/\r?\n/).forEach(function (line) {
      var s = line.trim(); if (!s || s[0] === '#') return;
      var m = /^(\S+)\s*[:：]?\s+(\S+)$/.exec(s) || /^(\S+)[:：](\S+)$/.exec(s); if (!m) return;
      var ty = m[2].toLowerCase();
      if (ty === 'str' || ty === 'text') ty = 'string'; if (ty === 'integer') ty = 'int'; if (ty === 'num' || ty === 'number') ty = 'float'; if (ty === 'boolean') ty = 'bool'; if (ty === 'list' || ty === 'tags') ty = 'array'; if (ty === 'object') ty = 'json';
      map[m[1]] = ty;
    });
    return map;
  }
  function castVal(v, ty, col, rowNo, warns) {
    if (v === null || v === undefined) return v;
    var raw = String(v);
    if (ty === 'string') return raw;
    if (raw.trim() === '') return '';
    if (ty === 'int') { if (/^[+-]?\d+$/.test(raw.trim())) return parseInt(raw.trim(), 10); warns.push('第 ' + rowNo + ' 行“' + col + '”=“' + raw + '”无法转为 int，保留原字符串'); return raw; }
    if (ty === 'float') { var n = Number(raw.trim()); if (raw.trim() !== '' && isFinite(n)) return n; warns.push('第 ' + rowNo + ' 行“' + col + '”=“' + raw + '”无法转为 float，保留原字符串'); return raw; }
    if (ty === 'bool') { var t = raw.trim().toLowerCase(); if (['true', '1', 'yes', 'y', '是'].indexOf(t) >= 0) return true; if (['false', '0', 'no', 'n', '否'].indexOf(t) >= 0) return false; warns.push('第 ' + rowNo + ' 行“' + col + '”=“' + raw + '”无法转为 bool，保留原字符串'); return raw; }
    if (ty === 'array') { var sep = $('#arrSep').value || '|'; return raw === '' ? [] : raw.split(sep).map(function (x) { return x.trim(); }); }
    if (ty === 'json') { try { return JSON.parse(raw); } catch (e) { warns.push('第 ' + rowNo + ' 行“' + col + '”JSON 解析失败，保留原字符串'); return raw; } }
    return v;
  }
  function csvToJson(text) {
    var delim = getDelim(text), rows = splitCSV(text, delim);
    if (!rows.length) throw new Error('没有解析到任何数据行');
    var hasHeader = $('#hasHeader').checked, infer = $('#infer').checked, emptyNull = $('#emptyNull').checked, keepZero = $('#keepZero').checked, omitMissing = $('#omitMissing').checked;
    var typeRules = parseTypeRules(), warns = [];
    var headers = hasHeader ? rows[0].map(function (h, i) { return (h.trim() || ('列' + (i + 1))); }) : rows[0].map(function (_, i) { return '列' + (i + 1); });
    var seen = {};
    headers = headers.map(function (h) { if (seen[h]) { seen[h]++; return h + '_' + seen[h]; } seen[h] = 1; return h; });
    var dataRows = hasHeader ? rows.slice(1) : rows;
    var arr = dataRows.map(function (r, ri) {
      var o = {};
      headers.forEach(function (h, i) {
        if (i >= r.length && omitMissing) return;
        var raw = r[i] === undefined ? '' : r[i];
        var val = infer ? inferVal(raw, keepZero, emptyNull) : (raw === '' && emptyNull ? null : raw);
        if (typeRules[h]) val = castVal(raw, typeRules[h], h, ri + (hasHeader ? 2 : 1), warns);
        o[h] = val;
      });
      return o;
    });
    return { arr: arr, headers: headers, rows: dataRows.length, delim: delim, warns: warns };
  }
  function csvCell(v, delim) {
    if (v === null || v === undefined) return '';
    var s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /["\n\r]/.test(s) || s.indexOf(delim) >= 0 ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function jsonToCsv(text) {
    var pr = GK.parseJsonSafe(text);
    if (!pr.ok) throw new Error('JSON 语法错误：' + pr.error);
    var data = pr.value, warns = [];
    if (pr.bigInts.length) warns.push('检测到 ' + pr.bigInts.length + ' 个 64 位大整数（如 ' + pr.bigInts[0] + '），已按字符串保留避免精度丢失');
    var notes = [];
    if (Array.isArray(data)) { /* 保持 */ }
    else if (data && typeof data === 'object') {
      var keys = Object.keys(data);
      if (!keys.length) throw new Error('对象为空，没有可转换的数据');
      var allObj = keys.every(function (k) { return data[k] && typeof data[k] === 'object' && !Array.isArray(data[k]); });
      var allArr = keys.every(function (k) { return Array.isArray(data[k]); });
      if (allObj) {
        var hasKey = keys.some(function (k) { var o = data[k]; return Object.prototype.hasOwnProperty.call(o, '__key') || Object.prototype.hasOwnProperty.call(o, 'key'); });
        data = keys.map(function (k) { var o = {}; if (!hasKey) o.__key = k; Object.keys(data[k]).forEach(function (c) { o[c] = data[k][c]; }); return o; });
        notes.push('检测到字典结构 {"id":{…}}，已把外层键转为 __key 列展开为多行');
      } else if (allArr) {
        data = keys.map(function (k) { return { __table: k, __items: data[k] }; });
        notes.push('检测到「表名 → 数组」多表字典，已逐表合并为行并加 __table 列');
      } else {
        data = keys.map(function (k) { return { key: k, value: data[k] }; });
        notes.push('检测到键值对象，已转成 key / value 两列');
      }
    } else throw new Error('JSON 顶层需要是对象数组、字典对象或单个对象');
    if (!data.length) throw new Error('数据为空，没有可转换的数据');
    if (Array.isArray(data[0]) && data.every(Array.isArray)) {
      var width = Math.max.apply(null, data.map(function (r) { return r.length; }));
      var hdrs = []; for (var hi = 0; hi < width; hi++) hdrs.push('列' + (hi + 1));
      data = data.map(function (r) { var o = {}; hdrs.forEach(function (h, i) { o[h] = r[i] === undefined ? '' : r[i]; }); return o; });
      notes.push('检测到二维数组，已按 列1、列2… 转成对象行');
    }
    var headers = [];
    data.forEach(function (row) {
      if (row && typeof row === 'object' && !Array.isArray(row)) Object.keys(row).forEach(function (k) { if (headers.indexOf(k) < 0) headers.push(k); });
      else throw new Error('数组元素必须是对象或二维数组，例如 {"id":1,"name":"铁剑"}');
    });
    var delim = getDelim(text === '' ? ',' : ',');
    if ($('#delim').value === 'auto') delim = ','; else delim = DELIMS[$('#delim').value] || ',';
    var lines = [headers.map(function (h) { return csvCell(h, delim); }).join(delim)];
    data.forEach(function (row) { lines.push(headers.map(function (h) { return csvCell(row[h], delim); }).join(delim)); });
    return { csv: lines.join('\n'), headers: headers, rows: data.length, delim: delim, objects: data, warns: warns, notes: notes };
  }

  // ---- 输出格式：Lua / TypeScript ----
  var LUA_KEYWORDS = /^(and|break|do|else|elseif|end|false|for|function|goto|if|in|local|nil|not|or|repeat|return|then|true|until|while)$/;
  function luaStr(s) { return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"'; }
  function luaKey(k) { return /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && !LUA_KEYWORDS.test(k) ? k : '[' + luaStr(k) + ']'; }
  function luaVal(v, ind) {
    if (v === null || v === undefined) return 'nil';
    if (typeof v === 'number') return isFinite(v) ? String(v) : '0';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'string') return luaStr(v);
    if (Array.isArray(v)) {
      if (!v.length) return '{}';
      var simple = v.every(function (x) { return x === null || typeof x !== 'object'; });
      if (simple) return '{ ' + v.map(function (x) { return luaVal(x, ind); }).join(', ') + ' }';
      return '{\n' + v.map(function (x) { return ind + '  ' + luaVal(x, ind + '  ') + ','; }).join('\n') + '\n' + ind + '}';
    }
    var keys = Object.keys(v); if (!keys.length) return '{}';
    return '{\n' + keys.map(function (k) { return ind + '  ' + luaKey(k) + ' = ' + luaVal(v[k], ind + '  ') + ','; }).join('\n') + '\n' + ind + '}';
  }
  function toLua(arr) {
    return '-- 由 Dev Toolbox csv-json 生成\nreturn ' + (Array.isArray(arr) ? '{\n' + arr.map(function (o) { return '  ' + luaVal(o, '  ') + ','; }).join('\n') + '\n}' : luaVal(arr, '')) + '\n';
  }
  function tsTypeOf(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number') return 'number'; if (typeof v === 'boolean') return 'boolean'; if (typeof v === 'string') return 'string';
    if (Array.isArray(v)) { var ts = []; v.forEach(function (x) { var t = tsTypeOf(x); if (ts.indexOf(t) < 0) ts.push(t); }); return ts.length ? '(' + ts.join(' | ') + ')[]' : 'unknown[]'; }
    return 'Record<string, unknown>';
  }
  function toTS(arr) {
    var headers = []; arr.forEach(function (o) { Object.keys(o).forEach(function (k) { if (headers.indexOf(k) < 0) headers.push(k); }); });
    var lines = ['// 由 Dev Toolbox csv-json 生成', 'export interface Row {'];
    headers.forEach(function (h) {
      var ts = []; arr.forEach(function (o) { if (!(h in o)) return; var t = tsTypeOf(o[h]); if (ts.indexOf(t) < 0) ts.push(t); });
      if (!ts.length) ts.push('unknown');
      var opt = arr.some(function (o) { return !(h in o); }) ? '?' : '';
      lines.push('  ' + (/^[A-Za-z_$][\w$]*$/.test(h) ? h : JSON.stringify(h)) + opt + ': ' + ts.join(' | ') + ';');
    });
    lines.push('}', '', 'export type RowTable = Row[];', '');
    return lines.join('\n');
  }

  function deltaFormat() {
    var f = $('#outFmt').value;
    if (dir !== 'c2j') return 'csv';
    return f;
  }
  function run() {
    var raw = $('#in').value;
    lastWarns = [];
    if (!raw.trim()) { $('#out').value = ''; $('#outMeta').textContent = '—'; $('#prev').innerHTML = ''; $('#prevMeta').textContent = ''; $('#inMeta').textContent = '0 行'; $('#warnBox').textContent = ''; return; }
    try {
      if (dir === 'c2j') {
        var r = csvToJson(raw), fmt = $('#outFmt').value;
        var indv = $('#indent').value, ind = indv === '0' ? 0 : indv === 'tab' ? '\t' : Number(indv);
        var out, kind = 'json', fname = 'data.json', mime = 'application/json;charset=utf-8';
        if (fmt === 'lua') { out = toLua(r.arr); kind = 'lua'; fname = 'data.lua'; mime = 'text/plain;charset=utf-8'; }
        else if (fmt === 'ts') { out = toTS(r.arr); kind = 'ts'; fname = 'data.ts'; mime = 'text/plain;charset=utf-8'; }
        else { out = JSON.stringify(r.arr, null, ind); }
        lastOutKind = kind; $('#out').value = out;
        var labels = { json: 'JSON 数组', lua: 'Lua 表', ts: 'TypeScript 类型' };
        $('#outTitle').textContent = labels[fmt];
        $('#outMeta').textContent = r.arr.length + ' 条 · ' + GK.bytes(new Blob([out]).size);
        $('#inMeta').textContent = (r.rows + ($('#hasHeader').checked ? 1 : 0)) + ' 行 · 分隔符 ' + delimLabel(r.delim);
        lastWarns = r.warns; renderPrev(r.arr, r.headers); lastRowsData = { arr: r.arr, headers: r.headers };
      } else {
        var r2 = jsonToCsv(raw);
        lastOutKind = 'csv'; $('#out').value = r2.csv;
        $('#outMeta').textContent = r2.rows + ' 行 · ' + GK.bytes(new Blob([r2.csv]).size);
        $('#inMeta').textContent = r2.rows + ' 条数据';
        lastWarns = r2.warns.concat(r2.notes || []);
        renderPrev(r2.objects.slice(0, 8), r2.headers); lastRowsData = { arr: r2.objects, headers: r2.headers };
      }
      $('#warnBox').innerHTML = lastWarns.length ? ('<b>提示（' + lastWarns.length + '）：</b>' + lastWarns.slice(0, 8).map(function (w) { return GK.esc(w); }).join('；') + (lastWarns.length > 8 ? ' …' : '')) : '';
    } catch (e) {
      $('#out').value = '转换失败：' + e.message; $('#outMeta').textContent = '出错'; lastOutKind = 'err';
      $('#prev').innerHTML = ''; $('#prevMeta').textContent = ''; $('#warnBox').textContent = '';
    }
  }
  function renderPrev(arr, headers) {
    var h = '<thead><tr><th>#</th>' + headers.map(function (k) { return '<th>' + GK.esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>';
    if (!arr.length) h += '<tr><td colspan="' + (headers.length + 1) + '" class="muted" style="padding:12px">没有数据</td></tr>';
    arr.slice(0, 8).forEach(function (o, i) {
      h += '<tr><td class="num">' + (i + 1) + '</td>' + headers.map(function (k) {
        var v = o[k], txt;
        if (!(k in o)) txt = '<span class="muted">（缺失）</span>';
        else if (v === null) txt = '<span class="muted">null</span>';
        else if (v === '') txt = '<span class="muted">""（空字符串）</span>';
        else txt = GK.esc(typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/\n/g, '↵');
        return '<td class="mono">' + txt + '</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody>'; $('#prev').innerHTML = h;
    $('#prevMeta').textContent = headers.length + ' 列 × ' + arr.length + ' 行（预览前 8 行；单元格内换行显示为 ↵）';
  }

  function setDir(d, keepSample) {
    dir = d;
    Array.prototype.forEach.call(root.querySelectorAll('#dirSeg button'), function (x) { x.classList.toggle('on', x.dataset.d === d); });
    $('#inTitle').textContent = d === 'c2j' ? 'CSV / TSV 文本' : 'JSON（数组 / 字典 / 对象）';
    $('#outTitle').textContent = d === 'c2j' ? 'JSON 数组' : 'CSV 文本';
    $('#headerWrap').style.display = d === 'c2j' ? '' : 'none';
    $('#inferWrap').style.display = d === 'c2j' ? '' : 'none';
    $('#typeWrap').style.display = d === 'c2j' ? '' : 'none';
    $('#indentWrap').style.display = d === 'c2j' ? '' : 'none';
    $('#outFmtWrap').style.display = d === 'c2j' ? '' : 'none';
    var zero = $('#keepZero').closest('.chk'), miss = $('#omitMissing').closest('.chk');
    if (zero) zero.style.display = d === 'c2j' ? '' : 'none'; if (miss) miss.style.display = d === 'c2j' ? '' : 'none';
    $('#in').placeholder = d === 'c2j' ? '粘贴 CSV / Excel 复制的 Tab 文本，或拖入 .csv/.tsv/.xlsx 文件…' : '粘贴 JSON 对象数组 [{"id":1}]、字典 {"1001":{…}}，或拖入 .json/.xlsx 文件…';
    if (!keepSample) $('#in').value = '';
    run();
  }
  function setFilePill(txt) { var p = $('#filePill'); if (txt) { p.style.display = ''; p.textContent = txt; } else p.style.display = 'none'; }
  function handleFile(file) {
    var name = file.name || 'file', lower = name.toLowerCase();
    if (lower.endsWith('.xlsx')) {
      GK.xlsx(file).then(function (sheets) {
        xlsxSheets = sheets; var sel = $('#sheetSel'); sel.style.display = ''; sel.innerHTML = sheets.map(function (s, i) { return '<option value="' + i + '">' + GK.esc(s.name) + '</option>'; }).join('');
        loadSheet(0, name); GK.toast('已读取 xlsx：' + name + '（' + sheets.length + ' 个工作表）');
      }).catch(function (err) { GK.toast('读取 xlsx 失败：' + err.message, 'err'); });
      return;
    }
    xlsxSheets = null; $('#sheetSel').style.display = 'none'; setFilePill(name);
    GK.readFile(file, 'text').then(function (txt) {
      var raw = String(txt).replace(/^\uFEFF/, ''), isJson = lower.endsWith('.json') || raw.trim()[0] === '[' || raw.trim()[0] === '{';
      if (lower.endsWith('.tsv')) { $('#delim').value = 'tab'; } else if (lower.endsWith('.csv')) { $('#delim').value = 'auto'; }
      if (isJson && dir !== 'j2c') { setDir('j2c', true); $('#in').value = raw; run(); }
      else if (!isJson && dir !== 'c2j') { setDir('c2j', true); $('#in').value = raw; run(); }
      else { $('#in').value = raw; run(); }
    }).catch(function (err) { GK.toast('读取文件失败：' + err.message, 'err'); });
  }
  function loadSheet(idx, fname) {
    if (!xlsxSheets || !xlsxSheets[idx]) return;
    var sh = xlsxSheets[idx];
    if (dir !== 'c2j') setDir('c2j', true);
    $('#delim').value = 'tab'; $('#hasHeader').checked = true;
    var delim = '\t';
    var txt = sh.rows.map(function (r) { return r.map(function (c) { return csvCell(c, delim); }).join(delim); }).join('\n');
    $('#in').value = txt; setFilePill((fname || 'xlsx') + ' · ' + sh.name); run();
  }
  $('#sheetSel').addEventListener('change', function () { loadSheet(+this.value, (fileLabelCache || 'xlsx')); });
  var fileLabelCache = '';
  var origHandle = handleFile;
  $('#fileBtn').onclick = function () { $('#fileInput').click(); };
  $('#fileInput').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; fileLabelCache = f.name; origHandle(f); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { $('#in').addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); $('#in').style.outline = '2px dashed var(--accent)'; }); });
  ['dragleave', 'drop'].forEach(function (ev) { $('#in').addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); $('#in').style.outline = ''; }); });
  $('#in').addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { fileLabelCache = f.name; handleFile(f); } });
  $('#dirSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-d]'); if (b) { xlsxSheets = null; $('#sheetSel').style.display = 'none'; setFilePill(''); setDir(b.dataset.d); } });
  root.addEventListener('input', function (e) { if (['in', 'colTypes', 'arrSep'].indexOf(e.target.id) >= 0) { run(); } });
  root.addEventListener('change', function (e) { if (['delim', 'indent', 'hasHeader', 'infer', 'emptyNull', 'keepZero', 'omitMissing', 'outFmt'].indexOf(e.target.id) >= 0) run(); });
  $('#sample').onclick = function () { xlsxSheets = null; $('#sheetSel').style.display = 'none'; setFilePill(''); $('#delim').value = 'auto'; $('#in').value = dir === 'c2j' ? SAMPLE : SAMPLE_JSON; run(); };
  $('#clear').onclick = function () { $('#in').value = ''; run(); };
  $('#swapToIn').onclick = function () {
    if (!$('#out').value || $('#outMeta').textContent === '出错') return;
    var prevOut = $('#out').value, t = dir;
    xlsxSheets = null; $('#sheetSel').style.display = 'none'; setFilePill('');
    if (t === 'c2j') { setDir('j2c', true); $('#in').value = prevOut; } else { setDir('c2j', true); $('#in').value = prevOut; }
    run();
  };
  $('#cp').onclick = function () { if (!$('#out').value) { GK.toast('还没有可复制的结果', 'err'); return; } GK.copy($('#out').value); };
  $('#dl').onclick = function () {
    if (!$('#out').value) { GK.toast('还没有可下载的结果', 'err'); return; }
    if (dir === 'c2j') {
      var fmt = $('#outFmt').value;
      if (fmt === 'lua') GK.download('data.lua', $('#out').value, 'text/plain;charset=utf-8');
      else if (fmt === 'ts') GK.download('data.ts', $('#out').value, 'text/plain;charset=utf-8');
      else GK.download('data.json', $('#out').value, 'application/json;charset=utf-8');
    } else GK.download('data.csv', '\ufeff' + $('#out').value, 'text/csv;charset=utf-8');
  };
  setDir('c2j');
});