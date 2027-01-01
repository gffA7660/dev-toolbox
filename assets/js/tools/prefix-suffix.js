/* 批量前后缀 v2：加/去前后缀、正则替换、仅奇数/偶数行或指定列、每行不同前后缀、字母/十六进制序号、单行引号列表/SQL IN/Lua 表/JSON 数组模板 */
GK.registerTool('prefix-suffix', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">前后缀规则 <small>RULES</small></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
        <div class="f" style="flex:none;margin:0"><span>操作</span><div class="seg" id="opSeg"><button data-o="add" class="on">添加前缀/后缀</button><button data-o="remove">去除前缀/后缀</button></div></div>
        <label class="f" style="flex:1;min-width:150px"><span>前缀 <em>开头添加 / 去除的内容</em></span><input type="text" id="pre" class="mono" value='"' placeholder='例如 " 或 ID_'></label>
        <label class="f" style="flex:1;min-width:150px"><span>后缀 <em>结尾添加 / 去除的内容</em></span><input type="text" id="suf" class="mono" value='",' placeholder='例如 ", 或 _v1'></label>
      </div>
      <div class="rowf" style="margin-top:8px;align-items:flex-end;flex-wrap:wrap">
        <label class="chk" style="margin-bottom:6px"><input type="checkbox" id="useNum"> 插入自动序号 {n}</label>
        <label class="f" style="margin:0;width:110px"><span>序号类型</span><select id="numType"><option value="dec">十进制 1,2,3</option><option value="alpha">字母 A,B,C…AA</option><option value="hex">十六进制</option></select></label>
        <label class="f" style="margin:0;width:100px"><span>起始序号</span><input type="number" id="start" value="1" step="1"></label>
        <label class="f" style="margin:0;width:96px"><span>补零位数 <em>十进制</em></span><input type="number" id="pad" value="3" min="0" max="10" step="1"></label>
        <label class="f" style="margin:0;width:96px"><span>递增值</span><input type="number" id="step" value="1" step="1"></label>
        <label class="chk" style="margin-bottom:6px"><input type="checkbox" id="skipEmpty" checked> 跳过空行</label>
        <label class="chk" style="margin-bottom:6px"><input type="checkbox" id="trim"> 先去除首尾空格</label>
      </div>
      <div class="rowf" style="margin-top:8px;align-items:flex-end;flex-wrap:wrap">
        <div class="f" style="flex:none;margin:0"><span>作用范围</span><div class="seg" id="targetSeg"><button data-t="all" class="on">全部行</button><button data-t="odd">奇数行</button><button data-t="even">偶数行</button><button data-t="col">指定列</button></div></div>
        <label class="f" style="margin:0;width:92px"><span>列分隔符 <em>可输 \\t</em></span><input type="text" id="tgtDelim" class="mono" value="\t" maxlength="4"></label>
        <label class="f" style="margin:0;width:92px"><span>目标列 <em>1 起，负数倒数</em></span><input type="number" id="tgtCol" value="1" step="1"></label>
        <label class="f" style="flex:1;min-width:140px"><span>每行正则替换 <em>查找 =&gt; 替换，可留空</em></span><input type="text" id="reFind" class="mono" placeholder="例如 (\\d+) =&gt; [$1]"></label>
        <label class="f" style="flex:1;min-width:140px"><span>每行正则替换为 <em>仅在上方填了查找时生效；支持 $1</em></span><input type="text" id="reRepl" class="mono" placeholder="留空表示删除"></label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">
        <label class="f" style="margin:0"><span>每行不同前缀 <em>可选，每行一个；留空的行用上面的统一前缀</em></span><textarea id="perPre" class="code" style="min-height:52px" spellcheck="false"></textarea></label>
        <label class="f" style="margin:0"><span>每行不同后缀 <em>可选，每行一个；留空的行用上面的统一后缀</em></span><textarea id="perSuf" class="code" style="min-height:52px" spellcheck="false"></textarea></label>
      </div>
      <div class="hint" style="margin-top:6px">序号占位符：<b>{n}</b> 按补零位数填充；<b>{n:4}</b> 临时指定宽度；字母序号 1=A、26=Z、27=AA；十六进制可用补零位数。前缀和后缀都能用占位符，每行前后缀里可用 <b>{n}</b>。</div>
      <div class="btn-group" style="margin-top:10px">
        <button class="btn sm ghost" id="presetQuote">预设：包双引号 + 逗号</button>
        <button class="btn sm ghost" id="presetId">预设：ID_ + 序号</button>
        <button class="btn sm ghost" id="presetBracket">预设：包方括号</button>
        <button class="btn sm ghost" id="sample">载入示例</button>
        <button class="btn sm ghost" id="clear">清空</button>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">输入 <small>INPUT</small><span class="ph-r"><span class="pill" id="inMeta">0 行</span></span></div>
      <div class="tpanel-b"><textarea id="in" class="code" style="min-height:230px" spellcheck="false" placeholder="每行一项，例如：&#10;铁剑&#10;生命药水&#10;星铁矿"></textarea></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">输出 <small>OUTPUT</small><span class="ph-r"><span class="pill" id="outMeta">0 行</span><button class="btn sm ghost" id="cp">复制</button><button class="btn sm ghost" id="dl">下载</button></span></div>
      <div class="tpanel-b"><textarea id="out" class="code" style="min-height:230px" spellcheck="false" readonly></textarea></div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">模板输出 <small>TEMPLATES · 策划常用格式</small><span class="ph-r"><select id="outFmt" style="height:26px;padding:2px 6px;font-size:12px;width:auto"><option value="single">单行单引号逗号列表 'a','b','c'</option><option value="double">单行双引号逗号列表 "a","b","c"</option><option value="sql">SQL IN ('a','b','c')</option><option value="lua">Lua 表 { "a", "b", "c" }</option><option value="json">JSON 数组 ["a","b","c"]</option><option value="none">不生成</option></select><button class="btn xs ghost" id="cpTpl">复制模板</button></span></div>
    <div class="tpanel-b"><textarea id="tplOut" class="code" style="min-height:64px" spellcheck="false" readonly></textarea></div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = '铁剑\n生命药水\n星铁矿\n暗影水晶\n暮铁矿';
  var lastList = [], opMode = 'add', target = 'all';
  function escTxt(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
  function escDq(s) { return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }
  function unescDelim(s) { s = String(s == null ? '' : s); if (s === '\\t') return '\t'; if (s === '\\n') return '\n'; return s; }
  function seqStr(idx, start, stepVal, type, pad) {
    var n = Math.round(start + idx * stepVal);
    if (type === 'alpha') {
      var neg = n < 0; n = Math.abs(n); if (n === 0) return neg ? '-0' : '0';
      var s = ''; while (n > 0) { var r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
      return (neg ? '-' : '') + s.padStart(pad, 'A');
    }
    if (type === 'hex') { var h = Math.abs(n).toString(16).toUpperCase(); return (n < 0 ? '-' : '') + h.padStart(pad, '0'); }
    return (n < 0 ? '-' : '') + String(Math.abs(n)).padStart(pad, '0');
  }
  function subst(tpl, idx, start, stepVal, type, pad) {
    return String(tpl || '').replace(/\{n(?::(\d+))?\}/g, function (_, w) {
      var width = w !== undefined ? Number(w) : pad;
      if (type === 'alpha') { var n = Math.round(start + idx * stepVal); var s = seqStr(idx, start, stepVal, 'alpha', 0); return (n < 0 ? '-' : '') + s.replace('-', '').padStart(width, 'A'); }
      return seqStr(idx, start, stepVal, type, width);
    });
  }
  function buildTemplate(list) {
    var fmt = $('#outFmt').value;
    if (fmt === 'none') { $('#tplOut').value = ''; return; }
    if (fmt === 'single') $('#tplOut').value = list.map(function (x) { return "'" + escTxt(x) + "'"; }).join(',');
    else if (fmt === 'double') $('#tplOut').value = list.map(function (x) { return '"' + escDq(x) + '"'; }).join(',');
    else if (fmt === 'sql') $('#tplOut').value = 'IN (' + list.map(function (x) { return "'" + escTxt(x) + "'"; }).join(', ') + ')';
    else if (fmt === 'lua') $('#tplOut').value = '{ ' + list.map(function (x) { return '"' + escDq(x) + '"'; }).join(', ') + ' }';
    else if (fmt === 'json') $('#tplOut').value = JSON.stringify(list);
  }
  function process() {
    var raw = $('#in').value;
    var pre = $('#pre').value, suf = $('#suf').value;
    var useNum = $('#useNum').checked && opMode === 'add', start = parseFloat($('#start').value) || 0;
    var stepVal = parseFloat($('#step').value); if (!isFinite(stepVal) || stepVal === 0) stepVal = 1;
    var pad = Math.max(0, Math.min(10, Math.floor(parseFloat($('#pad').value) || 0)));
    var type = $('#numType').value, skip = $('#skipEmpty').checked, trim = $('#trim').checked;
    var perPre = $('#perPre').value.split(/\r?\n/), perSuf = $('#perSuf').value.split(/\r?\n/);
    var reRaw = $('#reFind').value, reRepl = $('#reRepl').value, re = null, reErr = '';
    if (reRaw) {
      var parts = reRaw.split(/\s*=>\s*/);
      var pat = parts.length > 1 ? parts[0] : reRaw, rep = parts.length > 1 ? parts[1] : reRepl;
      try { re = { re: new RegExp(pat, 'g'), rep: rep }; } catch (e) { reErr = e.message; }
    }
    var lines = raw === '' ? [] : raw.split(/\r?\n/), inCount = lines.length, skipped = 0, out = [], seq = 0, logicalLine = 0;
    var delim = unescDelim($('#tgtDelim').value) || '\t', colIdx = parseInt($('#tgtCol').value, 10) || 1;
    lines.forEach(function (line, li) {
      var l = trim ? line.trim() : line;
      if (skip && l.trim() === '') { skipped++; return; }
      logicalLine++;
      var shouldApply = target === 'all' || (target === 'odd' && logicalLine % 2 === 1) || (target === 'even' && logicalLine % 2 === 0) || target === 'col';
      var pTpl = (perPre[seq] !== undefined && perPre[seq] !== '') ? perPre[seq] : pre;
      var sTpl = (perSuf[seq] !== undefined && perSuf[seq] !== '') ? perSuf[seq] : suf;
      var pStr = useNum ? subst(pTpl, seq, start, stepVal, type, pad) : pTpl;
      var sStr = useNum ? subst(sTpl, seq, start, stepVal, type, pad) : sTpl;
      function transform(text) {
        if (re) text = text.replace(re.re, re.rep);
        if (!shouldApply) return text;
        if (opMode === 'remove') {
          if (pStr && text.indexOf(pStr) === 0) text = text.slice(pStr.length);
          if (sStr && text.length >= sStr.length && text.slice(text.length - sStr.length) === sStr) text = text.slice(0, text.length - sStr.length);
          return text;
        }
        if (useNum) {
          var hasPlaceholder = /\{n(?::\d+)?\}/.test(pTpl) || /\{n(?::\d+)?\}/.test(sTpl);
          if (!hasPlaceholder) return pStr + seqStr(seq, start, stepVal, type, pad) + text + sStr;
        }
        return pStr + text + sStr;
      }
      var res;
      if (target === 'col') {
        var cells = l.split(delim), idx = colIdx < 0 ? cells.length + colIdx : colIdx - 1;
        if (idx >= 0 && idx < cells.length) cells[idx] = transform(cells[idx]);
        res = cells.join(delim);
      } else res = transform(l);
      out.push(res);
      seq++;
    });
    lastList = out;
    $('#out').value = out.join('\n');
    $('#inMeta').textContent = inCount + ' 行' + (skipped ? ' · 跳过空行 ' + skipped : '');
    $('#outMeta').textContent = out.length + ' 行' + (reErr ? ' · 正则错误：' + reErr : '');
    buildTemplate(out);
  }
  root.addEventListener('input', process);
  root.addEventListener('change', function (e) { if (e.target.id === 'outFmt') buildTemplate(lastList); else process(); });
  $('#opSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-o]'); if (!b) return; opMode = b.dataset.o; Array.prototype.forEach.call(root.querySelectorAll('#opSeg button'), function (x) { x.classList.toggle('on', x === b); }); process(); });
  $('#targetSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (!b) return; target = b.dataset.t; Array.prototype.forEach.call(root.querySelectorAll('#targetSeg button'), function (x) { x.classList.toggle('on', x === b); }); process(); });
  function preset(pre, suf, num, padV) { opMode = 'add'; Array.prototype.forEach.call(root.querySelectorAll('#opSeg button'), function (x) { x.classList.toggle('on', x.dataset.o === 'add'); }); $('#pre').value = pre; $('#suf').value = suf; $('#useNum').checked = !!num; if (padV != null) $('#pad').value = padV; process(); }
  $('#presetQuote').onclick = function () { preset('"', '",', false); };
  $('#presetId').onclick = function () { preset('ID_', '', true, 3); };
  $('#presetBracket').onclick = function () { preset('[', '],', false); };
  $('#sample').onclick = function () { $('#in').value = SAMPLE; process(); };
  $('#clear').onclick = function () { $('#in').value = ''; process(); };
  $('#cp').onclick = function () { if (!$('#out').value) { GK.toast('没有可复制的结果', 'err'); return; } GK.copy($('#out').value); };
  $('#dl').onclick = function () { if (!$('#out').value) { GK.toast('没有可下载的结果', 'err'); return; } GK.download('prefixed.txt', $('#out').value); };
  $('#cpTpl').onclick = function () { if (!$('#tplOut').value) { GK.toast('没有可复制的模板输出', 'err'); return; } GK.copy($('#tplOut').value); };
  $('#in').value = '';
  process();
});