/* 批量 ID 生成器 v2：日期占位、随机/短 ID、字母/十六进制编号、保留区间、已有列表续号查重、自定义导出列 */
GK.registerTool('batch-id', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">编号规则 <small>ID RULE</small><span class="ph-r"><span class="pill" id="modePill">顺序编号</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:center;margin-bottom:10px">
            <div class="seg" id="modeSeg"><button data-m="seq" class="on">顺序编号</button><button data-m="rand">随机 / 短 ID</button></div>
            <div class="seg" id="numSeg"><button data-n="dec" class="on">十进制</button><button data-n="alpha">字母 A,B…AA</button><button data-n="hex">十六进制</button></div>
            <label class="chk" id="hexUpperF"><input type="checkbox" id="hexUpper" checked> 十六进制大写</label>
          </div>
          <div class="rowf">
            <label class="f"><span>前缀 <em>可用 {date} {yyyy} {MM} {dd} {HH} {mm} {n} {n:4}</em></span><input type="text" id="prefix" class="mono" value="ITEM_" spellcheck="false" style="font-family:var(--mono)"></label>
            <label class="f"><span>后缀 <em>同样可放 {n}、日期占位或随机 {rand}</em></span><input type="text" id="suffix" class="mono" value="" spellcheck="false" style="font-family:var(--mono)" placeholder="例如 _v1 或 _{n}"></label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end">
            <label class="f" style="flex:none;width:172px;margin:0"><span>日期占位参考日 <em>{date} 等取这一天</em></span><input type="date" id="dateRef"></label>
            <label class="f" id="seqOpts" style="display:flex;gap:8px;flex:1;margin:0">
              <span style="flex:1"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">起始值 <em style="font-weight:400;color:var(--dim)">字母 1=A</em></span><input type="number" id="start" value="1" step="1"></span>
              <span style="flex:1"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">数量</span><input type="number" id="count" value="24" min="1" max="20000" step="1"></span>
              <span style="flex:1"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">步长</span><input type="number" id="step" value="1" step="1"></span>
              <span style="flex:1"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">补零位数</span><input type="number" id="pad" value="3" min="0" max="12" step="1"></span>
            </label>
            <div id="randOpts" style="display:none;gap:8px;flex:1">
              <span style="flex:1"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">数量</span><input type="number" id="randCount" value="24" min="1" max="20000" step="1" style="width:100%"></span>
              <span style="flex:1"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">随机长度</span><input type="number" id="randLen" value="8" min="1" max="64" step="1" style="width:100%"></span>
              <span style="flex:1.4"><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">字符集</span><select id="randSet" style="width:100%"><option value="upper">大写字母 A-Z</option><option value="lower">小写字母 a-z</option><option value="digits">数字 0-9</option><option value="alnum">字母 + 数字</option><option value="hex" selected>十六进制 0-9a-f</option><option value="hexUpper">十六进制大写</option><option value="short">短 ID（不含易混淆 0O1lI）</option><option value="custom">自定义字符集…</option></select></span>
              <span style="flex:1.2" id="randCustomF" hidden><span style="display:block;font-size:11.5px;color:var(--muted);font-weight:700;margin-bottom:5px">自定义字符</span><input type="text" id="randCustom" class="mono" value="ABCDEFGHJKLMNPQRSTUVWXYZ23456789" style="width:100%"></span>
            </div>
          </div>
          <div class="rowf" style="margin-top:12px;align-items:flex-end">
            <label class="f" style="flex:1;margin:0"><span>列表分隔符 <em>仅影响复制 / TXT</em></span>
              <select id="sepSel">
                <option value="\n" selected>换行（每行一个）</option>
                <option value=", ">逗号 + 空格（, ）</option>
                <option value=",">纯逗号（,）</option>
                <option value=" ">空格</option>
                <option value="; ">分号 + 空格（; ）</option>
                <option value="\t">制表符 Tab</option>
                <option value="__custom">自定义…</option>
              </select>
            </label>
            <label class="f" id="sepCustomF" style="flex:1;margin:0;display:none"><span>自定义分隔符</span><input type="text" id="sepCustom" value=" | "></label>
            <label class="chk" style="margin-bottom:6px"><input type="checkbox" id="skipExisting"> 跳过已有列表里的 ID</label>
          </div>
          <div class="rowf" style="margin-top:12px;align-items:center">
            <span class="mini-label" style="margin:0">快捷模板</span>
            <button class="btn xs ghost" data-tpl="ITEM_|3|1|1|24">物品 ITEM_001</button>
            <button class="btn xs ghost" data-tpl="QUEST_|3|1|1|20">任务 QUEST_001</button>
            <button class="btn xs ghost" data-tpl="NPC_|4|1001|1|15">NPC_1001</button>
            <button class="btn xs ghost" data-tpl="level_|2|1|1|12">关卡 level_01</button>
            <button class="btn xs ghost" data-tpl="B_|2|20|-2|10">倒序 B_20 → B_02</button>
            <button class="btn xs ghost" data-tpl="ITEM_{date}_|3|1|1|24">带日期 ITEM_{date}_001</button>
          </div>
          <div class="tnote" id="ruleNote" style="margin-top:12px"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">保留区间 <small>SKIP RANGES</small></div>
        <div class="tpanel-b">
          <textarea id="exclRanges" class="code mono" style="min-height:64px" spellcheck="false" placeholder="每行一个区间或数值，例如：&#10;100-200&#10;500&#10;1000-1000（支持小数/负数）"></textarea>
          <div class="hint" style="margin-top:6px">顺序编号命中区间内的数值会被跳过；十六进制 / 字母编号按对应的内部序号（十进制数值）判断。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">已有 ID 列表 <small>EXISTING IDS</small><span class="ph-r"><button class="btn xs ghost" id="impFileBtn">读取文件</button><input type="file" id="impFile" accept=".txt,.csv,.json,.log" style="display:none"><button class="btn xs ghost" id="maxBtn">从最大 ID 续号</button><button class="btn xs ghost" id="clearExist">清空</button><span class="pill" id="existPill">0 个</span></span></div>
        <div class="tpanel-b">
          <textarea id="existing" class="code mono" style="min-height:70px" spellcheck="false" placeholder="每行一个已有 ID（或粘贴逗号/空格分隔的列表；也支持 JSON 数组），例如：&#10;ITEM_001&#10;ITEM_002&#10;ITEM_007"></textarea>
          <div class="hint" id="existHint" style="margin-top:6px">点「从最大 ID 续号」会把起始值设为已有最大编号 + 步长；勾选上方「跳过已有列表里的 ID」生成时自动避开重复。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">效果预览（前 8 个） <small>PREVIEW</small></div>
        <div class="tpanel-b"><div class="rowf" id="chips" style="gap:6px"></div></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">生成结果 <small>OUTPUT</small>
        <span class="ph-r" style="display:flex;gap:5px">
          <button class="btn xs" id="cp">复制全部</button>
          <button class="btn xs ghost" id="dlTxt">下载 TXT</button>
          <button class="btn xs ghost" id="dlCsv">下载 CSV</button>
          <button class="btn xs ghost" id="dlJson">下载 JSON</button>
        </span>
      </div>
      <div class="tpanel-b">
        <div class="stat-row" style="margin-bottom:12px">
          <div class="stat"><b id="sRange">ITEM_001 → ITEM_024</b><span>编号范围</span></div>
          <div class="stat"><b id="sCount">24</b><span>生成数量</span></div>
          <div class="stat"><b id="sBytes">—</b><span>列表体积</span></div>
        </div>
        <label class="f" style="margin-top:0"><span>导出列 <em>逗号分隔；可用变量：{index} 第几个、{id} 完整 ID、{n} 编号值、{date} 参考日期、{prefix}、{suffix}；其他词作为空列占位</em></span><input type="text" id="cols" class="mono" value="index,id" spellcheck="false"></label>
        <textarea id="out" class="code" style="min-height:380px;margin-top:10px" readonly spellcheck="false"></textarea>
        <div class="hint" style="margin-top:8px">CSV / JSON 按上方「导出列」生成；默认导出 <span style="font-family:var(--mono);font-size:11.5px">index,id</span>，可直接用 Excel / WPS / 飞书表格打开后继续补充策划字段。</div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function intv(id, def) { var v = parseInt($(id).value, 10); return isFinite(v) ? v : def; }
  function intOf(sel, def) { var v = parseInt($(sel).value, 10); return isFinite(v) ? v : def; }
  function padStr(n, pad) {
    var neg = n < 0, s = Math.abs(n).toString(16).toUpperCase();
    if (pad > 0 && s.length < pad) s = '0'.repeat(pad - s.length) + s;
    return (neg ? '-' : '') + s;
  }
  function alphaStr(n) {
    var neg = n < 0; n = Math.abs(Math.round(n));
    if (n === 0) return neg ? '-0' : '0';
    var s = '';
    while (n > 0) { var r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return (neg ? '-' : '') + s;
  }
  function fmtNum(n, type, pad, hexUpper) {
    if (type === 'alpha') return alphaStr(n);
    if (type === 'hex') { var s = padStr(n, pad); return hexUpper ? s : s.toLowerCase(); }
    var neg = n < 0, s = String(Math.abs(Math.round(n)));
    if (pad > 0 && s.length < pad) s = '0'.repeat(pad - s.length) + s;
    return (neg ? '-' : '') + s;
  }
  function sepVal() {
    var v = $('#sepSel').value;
    if (v === '__custom') return $('#sepCustom').value || '\n';
    return v.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  }
  function refDate() {
    var v = $('#dateRef').value;
    if (v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    return new Date();
  }
  function dateTokens() {
    var d = refDate(), now = new Date();
    var yyyy = String(d.getFullYear()), MM = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
    return {
      date: yyyy + MM + dd, yyyy: yyyy, yy: yyyy.slice(-2), MM: MM, dd: dd,
      HH: ('0' + now.getHours()).slice(-2), mm: ('0' + now.getMinutes()).slice(-2), ss: ('0' + now.getSeconds()).slice(-2)
    };
  }
  function applyDate(tpl) {
    var t = dateTokens();
    return String(tpl).replace(/\{(date|yyyy|yy|MM|dd|HH|mm|ss)\}/g, function (_, k) { return t[k]; });
  }
  function parseRanges(text) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var m = /^(-?\d+(?:\.\d+)?)\s*[-~,，到至]\s*(-?\d+(?:\.\d+)?)$/.exec(line);
      if (m) { var a = parseFloat(m[1]), b = parseFloat(m[2]); out.push([Math.min(a, b), Math.max(a, b)]); }
      else { var v = parseFloat(line); if (isFinite(v)) out.push([v, v]); }
    });
    return out;
  }
  function inRanges(n, ranges) { for (var i = 0; i < ranges.length; i++) if (n >= ranges[i][0] && n <= ranges[i][1]) return true; return false; }
  function parseExisting() {
    var raw = $('#existing').value.trim(); if (!raw) return [];
    var arr;
    if (raw[0] === '[') {
      try { arr = JSON.parse(raw); } catch (e) { arr = null; }
      if (Array.isArray(arr)) return arr.map(function (x) { return typeof x === 'object' && x ? String(x.id || x.ID || x.value || '') : String(x); }).filter(Boolean);
    }
    return raw.split(/[\s,;，；]+/).map(function (x) { return x.replace(/^["']|["']$/g, '').trim(); }).filter(Boolean);
  }
  function extractNum(id, pre, suf) {
    var s = id;
    if (pre && s.indexOf(pre) === 0) s = s.slice(pre.length);
    if (suf && s.length >= suf.length && s.slice(-suf.length) === suf) s = s.slice(0, -suf.length);
    var type = curType;
    if (type === 'alpha') {
      var m = /([A-Za-z]+)\s*$/.exec(s);
      if (!m) return null;
      var v = 0, t = m[1].toUpperCase();
      for (var i = 0; i < t.length; i++) v = v * 26 + (t.charCodeAt(i) - 64);
      return v;
    }
    if (type === 'hex') {
      var m2 = /([0-9a-fA-F]+)\s*$/.exec(s);
      if (!m2) return null;
      return parseInt(m2[1], 16);
    }
    var m3 = /(-?\d+)(?!.*\d)/.exec(s);
    return m3 ? parseInt(m3[1], 10) : null;
  }
  function randStr(len, chars) {
    var out = '', arr = new Uint32Array(len);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr); else for (var k = 0; k < len; k++) arr[k] = Math.floor(Math.random() * 4294967296);
    for (var i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  }
  var CHARSETS = { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digits: '0123456789', alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', hex: '0123456789abcdef', hexUpper: '0123456789ABCDEF', short: 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' };
  function curChars() {
    var k = $('#randSet').value;
    if (k === 'custom') return ($('#randCustom').value || CHARSETS.short).replace(/[\r\n]/g, '') || 'X';
    return CHARSETS[k] || CHARSETS.hex;
  }

  var curMode = 'seq', curType = 'dec';
  var lastIds = [], lastNums = [], lastTxt = '', lastSkipped = 0, lastExisting = [];

  function calc() {
    var preRaw = $('#prefix').value, sufRaw = $('#suffix').value;
    var sep = sepVal();
    var pre = applyDate(preRaw), suf = applyDate(sufRaw);
    var existing = parseExisting();
    lastExisting = existing;
    var existSet = {}; existing.forEach(function (x) { existSet[x] = 1; });
    lastIds = []; lastNums = []; lastSkipped = 0;
    var count, type = curType;
    if (curMode === 'rand') {
      count = Math.max(1, Math.min(20000, intv('#randCount', 24)));
      var len = Math.max(1, Math.min(64, intv('#randLen', 8)));
      var chars = curChars(), seen = {};
      var tries = 0, maxTries = count * 40 + 5000;
      while (lastIds.length < count && tries < maxTries) {
        tries++;
        var rnd = randStr(len, chars);
        var id = pre.replace(/\{rand\}/g, rnd) + (pre.indexOf('{rand}') >= 0 ? '' : rnd) + suf.replace(/\{rand\}/g, rnd);
        // 若前缀/后缀里已有 {rand}，随机串替换到占位处；否则放中间
        if (pre.indexOf('{rand}') >= 0) id = pre + suf.replace(/\{rand\}/g, rnd);
        if (pre.indexOf('{rand}') >= 0 || suf.indexOf('{rand}') >= 0) { id = pre.replace(/\{rand\}/g, rnd) + suf.replace(/\{rand\}/g, rnd); }
        if (seen[id]) { lastSkipped++; continue; }
        if ($('#skipExisting').checked && existSet[id]) { lastSkipped++; continue; }
        seen[id] = 1; lastIds.push(id); lastNums.push(NaN);
      }
    } else {
      count = Math.max(1, Math.min(20000, intv('#count', 1)));
      var start = parseFloat($('#start').value); if (!isFinite(start)) start = 1;
      // 内部支持小数步长，但编号按十进制整数/字母/十六进制
      var step = parseFloat($('#step').value); if (!isFinite(step)) step = 1;
      var pad = Math.max(0, Math.min(12, intv('#pad', 0)));
      var hexUpper = $('#hexUpper').checked;
      var ranges = parseRanges($('#exclRanges').value);
      var hasN = /\{n(?::\d+)?\}/.test(preRaw) || /\{n(?::\d+)?\}/.test(sufRaw);
      var skipExist = $('#skipExisting').checked;
      var n = start, tries = 0, maxTries = count * 100 + 50000 + 10000;
      var skippedReserved = 0, skippedExist = 0;
      while (lastIds.length < count && tries < maxTries) {
        tries++;
        var num = Math.round(n), id;
        if (inRanges(num, ranges)) { skippedReserved++; lastSkipped++; n += step; continue; }
        var numStr = fmtNum(num, type, pad, hexUpper);
        if (hasN) {
          id = pre.replace(/\{n(?::(\d+))?\}/g, function (_, w) { return fmtNum(num, type, w !== undefined ? parseInt(w, 10) : pad, hexUpper); }) +
            suf.replace(/\{n(?::(\d+))?\}/g, function (_, w) { return fmtNum(num, type, w !== undefined ? parseInt(w, 10) : pad, hexUpper); });
        } else id = pre + numStr + suf;
        if (skipExist && existSet[id]) { skippedExist++; lastSkipped++; n += step; continue; }
        lastIds.push(id); lastNums.push(num); n += step;
      }
      lastSkippedReserved = skippedReserved; lastSkippedExist = skippedExist;
    }
    lastTxt = lastIds.join(sep);
    $('#out').value = lastTxt;
    $('#sRange').textContent = lastIds.length ? (lastIds.length === 1 ? lastIds[0] : lastIds[0] + ' → ' + lastIds[lastIds.length - 1]) : '—';
    $('#sCount').textContent = lastIds.length + (lastIds.length < (curMode === 'rand' ? intv('#randCount', 24) : intv('#count', 1)) ? '（不足）' : '');
    $('#sBytes').textContent = GK.bytes(new Blob([lastTxt]).size);
    var h = '';
    lastIds.slice(0, 8).forEach(function (x) { h += '<span class="pill acc" style="font-size:11.5px">' + GK.esc(x) + '</span>'; });
    if (lastIds.length > 8) h += '<span class="hint">… 共 ' + lastIds.length + ' 个</span>';
    $('#chips').innerHTML = h || '<span class="hint">没有生成任何 ID</span>';
    $('#existPill').textContent = existing.length + ' 个已有 ID';
    var notes = [];
    if (curMode === 'seq') {
      if (lastSkippedReserved) notes.push('已跳过保留区间内的 ' + lastSkippedReserved + ' 个编号。');
      if (lastSkippedExist) notes.push('已跳过已有列表中的 ' + lastSkippedExist + ' 个 ID。');
      if (step === 0) notes.push('<span style="color:var(--red)">注意：步长为 0，除被跳过的编号外所有 ID 相同</span>');
      var pad = Math.max(0, intv('#pad', 0));
      if (curType === 'alpha') notes.push('字母编号规则：1=A、26=Z、27=AA、28=AB…（补零位数对字母编号不生效）。');
      else if (curType === 'hex') notes.push('十六进制编号按 ' + (($('#hexUpper').checked) ? '大写' : '小写') + '输出，补零位数同样生效。');
      if (lastIds.length < intv('#count', 1)) notes.push('<span style="color:var(--red)">只生成了 ' + lastIds.length + ' / ' + intv('#count', 1) + ' 个：区间跳过 / 已有查重后候选不足，请调整起始值、步长或保留区间。</span>');
      if (/\{n/.test(preRaw + sufRaw)) notes.push('检测到前缀/后缀里有 {n} 占位符，序号会插入到占位符位置，不再自动拼接在中间。');
    } else {
      notes.push('随机 ID 使用' + ((window.crypto && crypto.getRandomValues) ? '加密安全随机数' : '普通随机数') + '生成，单次生成内保证不重复' + ($('#skipExisting').checked ? '，并跳过已有列表中的 ID' : '') + '。');
      var want = intv('#randCount', 24);
      if (lastIds.length < want) notes.push('<span style="color:var(--red)">随机空间不足：只生成了 ' + lastIds.length + ' / ' + want + ' 个，请增加随机长度或扩大字符集。</span>');
      if (lastSkipped) notes.push('因重复或已在已有列表中而重试 ' + lastSkipped + ' 次。');
    }
    if (!notes.length) notes.push('规则正常：按当前设置将生成 ' + lastIds.length + ' 个 ID。');
    $('#ruleNote').innerHTML = notes.join('<br>');
  }
  var lastSkippedReserved = 0, lastSkippedExist = 0;

  function setMode(m) {
    curMode = m;
    Array.prototype.forEach.call(root.querySelectorAll('#modeSeg button'), function (b) { b.classList.toggle('on', b.dataset.m === m); });
    $('#seqOpts').style.display = m === 'seq' ? 'flex' : 'none';
    $('#randOpts').style.display = m === 'rand' ? 'flex' : 'none';
    $('#modePill').textContent = m === 'seq' ? '顺序编号' : '随机 ID';
    calc();
  }
  function setType(t) {
    curType = t;
    Array.prototype.forEach.call(root.querySelectorAll('#numSeg button'), function (b) { b.classList.toggle('on', b.dataset.n === t); });
    $('#hexUpperF').style.display = t === 'hex' ? '' : 'none';
    calc();
  }

  root.addEventListener('input', function (e) {
    if (e.target.id === 'sepSel') $('#sepCustomF').style.display = e.target.value === '__custom' ? '' : 'none';
    if (e.target.id === 'randSet') $('#randCustomF').hidden = e.target.value !== 'custom';
    calc();
  });
  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tpl]'); if (!t) return;
    var p = t.dataset.tpl.split('|');
    setMode('seq'); setType('dec');
    $('#prefix').value = p[0]; $('#pad').value = p[1]; $('#start').value = p[2]; $('#step').value = p[3]; $('#count').value = p[4];
    $('#suffix').value = ''; calc();
  });
  $('#modeSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-m]'); if (b) setMode(b.dataset.m); });
  $('#numSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-n]'); if (b) setType(b.dataset.n); });
  $('#maxBtn').onclick = function () {
    var existing = parseExisting();
    if (!existing.length) { GK.toast('请先在下方粘贴或读取已有 ID 列表', 'err'); return; }
    if (curMode !== 'seq') setMode('seq');
    if (curType === 'rand') curType = 'dec';
    var pre = applyDate($('#prefix').value), suf = applyDate($('#suffix').value);
    var max = -Infinity, found = 0;
    existing.forEach(function (id) { var n = extractNum(id, pre, suf); if (n !== null && isFinite(n)) { found++; if (n > max) max = n; } });
    if (!found) { GK.toast('未能从已有 ID 中解析出编号；请确认前缀/后缀与编号类型是否匹配', 'err'); return; }
    var step = parseFloat($('#step').value); if (!isFinite(step) || step === 0) step = 1;
    if (step < 0) step = Math.abs(step);
    $('#start').value = max + step;
    calc();
    GK.toast('已从最大编号 ' + fmtNum(max, curType, 0, true) + ' 续号，新起始值 ' + (max + step));
  };
  $('#impFileBtn').onclick = function () { $('#impFile').click(); };
  $('#impFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    GK.readFile(f, 'text').then(function (txt) { $('#existing').value = txt; calc(); GK.toast('已载入 ' + f.name); }).catch(function (e) { GK.toast('读取失败：' + e.message, 'err'); });
    this.value = '';
  });
  $('#clearExist').onclick = function () { $('#existing').value = ''; calc(); };
  $('#cp').onclick = function () { if (!lastIds.length) { GK.toast('没有可复制的 ID', 'err'); return; } GK.copy(lastTxt); GK.toast('已复制 ' + lastIds.length + ' 个 ID'); };
  function colsList() { return ($('#cols').value || 'index,id').split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function colVal(col, id, i) {
    var d = dateTokens();
    var map = { index: i + 1, id: id, n: isNaN(lastNums[i]) ? '' : lastNums[i], date: d.date, yyyy: d.yyyy, prefix: applyDate($('#prefix').value), suffix: applyDate($('#suffix').value), size: '' };
    return map[col] !== undefined ? String(map[col]) : '';
  }
  function tableRows() {
    var cols = colsList();
    return lastIds.map(function (id, i) { return cols.map(function (c) { return colVal(c, id, i); }); });
  }
  $('#dlTxt').onclick = function () { if (!lastIds.length) { GK.toast('没有可下载的结果', 'err'); return; } GK.download('ids.txt', lastIds.join('\n') + '\n', 'text/plain;charset=utf-8'); };
  $('#dlCsv').onclick = function () {
    if (!lastIds.length) { GK.toast('没有可下载的结果', 'err'); return; }
    var cols = colsList(), lines = [cols.map(csvCell).join(',')];
    tableRows().forEach(function (r) { lines.push(r.map(csvCell).join(',')); });
    GK.download('ids.csv', '\uFEFF' + lines.join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
  };
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  $('#dlJson').onclick = function () {
    if (!lastIds.length) { GK.toast('没有可下载的结果', 'err'); return; }
    var cols = colsList();
    var arr = lastIds.map(function (id, i) { var o = {}; cols.forEach(function (c, k) { o[c] = colVal(c, id, i); }); return o; });
    GK.download('ids.json', JSON.stringify(arr, null, 2), 'application/json');
  };
  (function initDate() {
    var d = new Date(); $('#dateRef').value = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  })();
  calc();
});