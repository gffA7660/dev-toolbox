/* Lua 格式化 / 压缩 / 语法校验 / 表 ↔ JSON */
GK.registerTool('lua-fmt', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-b tight" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button class="btn primary" id="fmt">格式化</button>
      <button class="btn" id="min">压缩为单行</button>
      <span style="width:1px;height:20px;background:var(--line);margin:0 2px"></span>
      <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">缩进</span>
        <select id="indent" style="width:96px;height:30px;padding:4px 8px"><option value="2">2 空格</option><option value="1">1 空格</option><option value="3">3 空格</option><option value="4">4 空格</option><option value="6">6 空格</option><option value="8">8 空格</option><option value="tab">Tab</option></select>
      </label>
      <label class="chk"><input type="checkbox" id="keepCmt" checked> 保留注释</label>
      <label class="chk"><input type="checkbox" id="splitLong" checked> 长表拆行</label>
      <label class="chk"><input type="checkbox" id="alignEq" checked> 配置表对齐 =</label>
      <label class="chk"><input type="checkbox" id="sortKeys"> 按键排序</label>
      <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">引号</span>
        <select id="quoteMode" style="width:96px;height:30px;padding:4px 8px"><option value="keep">保持原样</option><option value="double">统一双引号</option><option value="single">统一单引号</option></select>
      </label>
      <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">换行</span>
        <select id="eol" style="width:84px;height:30px;padding:4px 8px"><option value="lf">LF</option><option value="crlf">CRLF</option></select>
      </label>
      <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">最大行宽</span>
        <input type="number" id="maxW" value="0" min="0" max="400" step="10" style="width:64px;height:30px" title="0 表示不限制；超出时在逗号处折行">
      </label>
      <span style="flex:1"></span>
      <button class="btn sm ghost" id="sample">载入示例</button>
      <button class="btn sm ghost" id="clear">清空</button>
      <button class="btn sm" id="cp">复制结果</button>
      <button class="btn sm" id="dl">下载 .lua</button>
      <button class="btn sm ghost" id="toIn">结果放回输入</button>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">Lua 源码 <small>INPUT</small><span class="ph-r"><span class="pill" id="inMeta">0 行</span></span></div>
      <div class="tpanel-b"><textarea id="in" class="code" style="min-height:380px" spellcheck="false" placeholder="粘贴 Lua 脚本…"></textarea></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">格式化结果 <small>OUTPUT</small><span class="ph-r"><span class="pill" id="errPill"></span><span class="pill" id="outMeta">0 行</span></span></div>
      <div class="tpanel-b">
        <textarea id="out" class="code" style="min-height:380px" spellcheck="false" readonly></textarea>
        <div class="tnote" id="msg" style="margin-top:10px"></div>
        <pre id="errBox" class="code" style="display:none;margin-top:8px;padding:10px 12px;border:1px solid var(--line2);border-radius:8px;background:var(--bg2);overflow:auto;font-size:12px;line-height:1.6"></pre>
      </div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px" id="convPanel">
    <div class="tpanel-h">Lua 表 ↔ JSON 转换 <small>TABLE CONVERTER</small><span class="ph-r"><button class="btn sm ghost" id="convSample">示例表</button><button class="btn sm ghost" id="convSampleJson">示例 JSON</button></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:center">
        <button class="btn primary sm" id="btnL2J">Lua 表 → JSON</button>
        <button class="btn primary sm" id="btnJ2L">JSON → Lua 表</button>
        <span class="pill" id="convPill">支持嵌套表、数组、字符串/数字/布尔/nil、[key]=value 与 name=value 写法</span>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="cpConv">复制</button>
        <button class="btn sm ghost" id="dlConv">下载</button>
        <button class="btn sm ghost" id="convToIn">结果作为源文本</button>
      </div>
      <div class="tgrid c2" style="margin-top:10px">
        <div><div class="mini-label">转换输入</div><textarea id="convIn" class="code" style="min-height:180px" spellcheck="false" placeholder='local Config = { id = "fireball", damage = { base = 40, growth = 6 } }'></textarea></div>
        <div><div class="mini-label">转换输出</div><textarea id="convOut" class="code" style="min-height:180px" spellcheck="false" readonly></textarea></div>
      </div>
      <div class="tnote" id="convMsg" style="margin-top:8px"></div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = '-- 技能配置：火球术\nlocal Fireball = {\n    id="fireball", name="火球术", cooldown=3.5,\n    damage={base=40,growth=6},\n    tags = {"fire","aoe","magic"},\n}\n\nfunction Fireball:cast(caster,target)\n  if not target or target.hp<=0 then return false end\n  local dmg=self.damage.base+caster.int*1.2\n  target:takeDamage(dmg,"fire")\n  for i=1,3 do caster:playEffect("fire_"..i) end\n  return true\nend\n\n-- 单行测试\nlocal function add(a,b) return a+b end print(add(1,2))';
  var CONV_SAMPLE = 'local Fireball = {\n  id = "fireball",\n  name = "火球术",\n  cooldown = 3.5,\n  damage = { base = 40, growth = 6 },\n  tags = { "fire", "aoe", "magic" },\n  flags = { [1] = true, [2] = false },\n}';
  var CONV_SAMPLE_JSON = '{\n  "id": "fireball",\n  "name": "火球术",\n  "damage": { "base": 40, "growth": 6 },\n  "tags": ["fire", "aoe"],\n  "enabled": true\n}';
  var KEYWORDS = { and: 1, break: 1, do: 1, else: 1, elseif: 1, end: 1, false: 1, for: 1, function: 1, goto: 1, if: 1, in: 1, local: 1, nil: 1, not: 1, or: 1, repeat: 1, return: 1, then: 1, true: 1, until: 1, while: 1 };
  var STMT = { local: 1, 'if': 1, 'for': 1, 'while': 1, repeat: 1, 'return': 1, 'function': 1, do: 1, break: 1, goto: 1 };
  var OPS3 = ['...'];
  var OPS2 = ['..', '==', '~=', '<=', '>=', '//', '<<', '>>', '::'];

  function longBracket(src, i) {
    if (src[i] !== '[') return null;
    var j = i + 1; while (src[j] === '=') j++;
    if (src[j] !== '[') return null;
    return { eq: j - i - 1, start: j + 1 };
  }
  function tokenize(src) {
    var tokens = [], i = 0, nl = 0, n = src.length, line = 1, lexErrors = [];
    while (i < n) {
      var c = src[i];
      if (c === '\n') { nl++; line++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '-' && src[i + 1] === '-') {
        var lb = longBracket(src, i + 2);
        if (lb) {
          var close = ']' + '='.repeat(lb.eq) + ']', e = src.indexOf(close, lb.start);
          if (e < 0) { lexErrors.push({ line: line, msg: '长注释未闭合（缺少 ' + close + '）' }); e = n; } else e += close.length;
          var chunk = src.slice(i, e), nls = (chunk.match(/\n/g) || []).length;
          tokens.push({ type: 'comment', value: chunk, nl: nl, line: line, lineComment: false }); line += nls; nl = 0; i = e; continue;
        }
        var e2 = src.indexOf('\n', i); if (e2 < 0) e2 = n;
        tokens.push({ type: 'comment', value: src.slice(i, e2), nl: nl, line: line, lineComment: true }); nl = 0; i = e2; continue;
      }
      if (c === '[') {
        var lb2 = longBracket(src, i);
        if (lb2) {
          var close2 = ']' + '='.repeat(lb2.eq) + ']', e3 = src.indexOf(close2, lb2.start);
          if (e3 < 0) { lexErrors.push({ line: line, msg: '长字符串未闭合（缺少 ' + close2 + '）' }); e3 = n; } else e3 += close2.length;
          var chunk2 = src.slice(i, e3), nls2 = (chunk2.match(/\n/g) || []).length;
          tokens.push({ type: 'string', value: chunk2, nl: nl, line: line, long: true }); line += nls2; nl = 0; i = e3; continue;
        }
      }
      if (c === '"' || c === "'") {
        var j = i + 1, closed = false, l0 = line;
        while (j < n) {
          if (src[j] === '\\') { if (src[j + 1] === '\n') line++; j += 2; }
          else if (src[j] === '\n') { break; }
          else if (src[j] === c) { j++; closed = true; break; }
          else j++;
        }
        if (!closed) { lexErrors.push({ line: l0, msg: '字符串未闭合' }); if (j > n) j = n; }
        tokens.push({ type: 'string', value: src.slice(i, j), nl: nl, line: l0 }); nl = 0; i = j; continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        var m = /^(0[xX][0-9a-fA-F]*(\.[0-9a-fA-F]*)?([pP][+-]?\d+)?|\d+(\.\d*)?([eE][+-]?\d+)?|\.\d+([eE][+-]?\d+)?)/.exec(src.slice(i));
        var val = m ? m[0] : c;
        tokens.push({ type: 'number', value: val, nl: nl, line: line }); nl = 0; i += val.length; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        var k = i + 1; while (k < n && /[A-Za-z0-9_]/.test(src[k])) k++;
        tokens.push({ type: 'name', value: src.slice(i, k), nl: nl, line: line }); nl = 0; i = k; continue;
      }
      var tri = src.slice(i, i + 3), two = src.slice(i, i + 2);
      if (OPS3.indexOf(tri) >= 0) { tokens.push({ type: 'op', value: tri, nl: nl, line: line }); nl = 0; i += 3; continue; }
      if (OPS2.indexOf(two) >= 0) { tokens.push({ type: 'op', value: two, nl: nl, line: line }); nl = 0; i += 2; continue; }
      tokens.push({ type: 'op', value: c, nl: nl, line: line }); nl = 0; i++;
    }
    return { tokens: tokens, errors: lexErrors };
  }

  function validate(tokens) {
    var stack = [], br = [], errors = [];
    function fail(line, msg) { errors.push({ line: line, msg: msg }); }
    function closeBlock(line, closer) {
      var top = stack[stack.length - 1];
      if (!top) { fail(line, '多余的 ' + closer + '，前面没有对应的块开始（function / if / for / while / do / repeat）'); return; }
      if (closer === 'until') {
        if (top.type !== 'repeat') { fail(line, 'until 与第 ' + top.line + ' 行的 ' + top.open + ' 不匹配，缺少 end'); return; }
        stack.pop(); return;
      }
      if (top.type === 'repeat') { fail(line, 'end 与第 ' + top.line + ' 行的 repeat 不匹配，repeat 应以 until 结束'); return; }
      if (top.type === 'if' && !top.thenSeen) fail(top.line, 'if 缺少 then');
      if (top.type === 'loop' && !top.doSeen) fail(top.line, top.open + ' 缺少 do');
      stack.pop();
    }
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (t.type === 'comment') continue;
      if (t.type === 'op') {
        if (t.value === '(' || t.value === '[' || t.value === '{') br.push({ ch: t.value, line: t.line });
        else if (t.value === ')' || t.value === ']' || t.value === '}') {
          var pairs = { ')': '(', ']': '[', '}': '{' }, topB = br[br.length - 1];
          if (!topB) fail(t.line, '多余的 ' + t.value + '，没有对应的 ' + pairs[t.value]);
          else if (topB.ch !== pairs[t.value]) fail(t.line, '括号不匹配：第 ' + topB.line + ' 行的 ' + topB.ch + ' 与这里的 ' + t.value + ' 不对应');
          else br.pop();
        }
        continue;
      }
      if (t.type !== 'name') continue;
      var v = t.value, top = stack[stack.length - 1], prev = tokens[i - 1], prev2 = tokens[i - 2];
      if (v === 'if') { if (prev && prev.value === 'elseif') { /* handled below */ } else stack.push({ type: 'if', line: t.line, thenSeen: false, open: 'if' }); }
      else if (v === 'then') {
        if (!top || top.type !== 'if') fail(t.line, '多余的 then，前面没有对应的 if / elseif');
        else { if (top.thenSeen) fail(t.line, 'if / elseif 条件后出现重复的 then'); top.thenSeen = true; }
      }
      else if (v === 'elseif') {
        if (!top || top.type !== 'if') fail(t.line, 'elseif 前面没有对应的 if');
        else { if (!top.thenSeen) fail(top.line, '上一条 if / elseif 缺少 then'); top.thenSeen = false; top.line = t.line; }
      }
      else if (v === 'else') {
        if (!top || top.type !== 'if') fail(t.line, 'else 前面没有对应的 if');
        else { if (!top.thenSeen) fail(top.line, 'if 缺少 then'); top.thenSeen = true; }
        if (prev && prev.value === 'else') fail(t.line, '连续的 else，中间缺少语句或 end');
      }
      else if (v === 'function') { stack.push({ type: 'function', line: t.line, open: 'function' }); }
      else if (v === 'for' || v === 'while') { stack.push({ type: 'loop', line: t.line, open: v, doSeen: false }); }
      else if (v === 'do') {
        if (top && top.type === 'loop' && !top.doSeen) top.doSeen = true;
        else stack.push({ type: 'do', line: t.line, open: 'do' });
      }
      else if (v === 'repeat') { stack.push({ type: 'repeat', line: t.line, open: 'repeat' }); }
      else if (v === 'until') { closeBlock(t.line, 'until'); }
      else if (v === 'end') { closeBlock(t.line, 'end'); }
      else if (v === 'goto' || v === 'break') { /* ok */ }
    }
    stack.forEach(function (b) {
      if (b.type === 'if' && !b.thenSeen) fail(b.line, 'if 缺少 then');
      else if (b.type === 'loop' && !b.doSeen) fail(b.line, b.open + ' 缺少 do');
      else if (b.type === 'repeat') fail(b.line, 'repeat 缺少对应的 until');
      else fail(b.line, b.open + ' 缺少对应的 end');
    });
    br.forEach(function (b) { fail(b.line, '括号 ' + b.ch + ' 未闭合'); });
    errors.sort(function (a, b) { return a.line - b.line; });
    return errors;
  }

  function isUnary(tokens, idx) {
    var tk = tokens[idx]; if (tk.type !== 'op' || ['-', '~', '#'].indexOf(tk.value) < 0) return false;
    if (tk.value === '#') return true;
    var p = tokens[idx - 1]; if (!p) return true;
    if (p.type === 'op') return [')', ']', '}'].indexOf(p.value) < 0;
    if (p.type === 'name' && KEYWORDS[p.value] && ['true', 'false', 'nil', 'end'].indexOf(p.value) < 0) return true;
    return false;
  }

  // 把简单键值表按 key 排序（只处理 { key = value, ... } 形式且键均为单个标识符/字符串）
  function sortTableTokens(tokens) {
    var out = tokens.slice();
    function findClose(arr, startIdx) {
      var d = 0;
      for (var i = startIdx; i < arr.length; i++) {
        if (arr[i].type !== 'op') continue;
        if (arr[i].value === '{') d++;
        else if (arr[i].value === '}') { d--; if (d === 0) return i; }
      }
      return -1;
    }
    function splitEntries(arr, from, to) {
      var entries = [], cur = [], d = 0;
      for (var i = from; i < to; i++) {
        var t = arr[i];
        if (t.type === 'op') {
          if (t.value === '{' || t.value === '(' || t.value === '[') d++;
          else if (t.value === '}' || t.value === ')' || t.value === ']') d--;
          if (t.value === ',' && d === 0) { if (cur.length) entries.push(cur); cur = []; continue; }
        }
        cur.push(t);
      }
      if (cur.length) entries.push(cur);
      return entries;
    }
    function entryKey(e) {
      // 单键 key = value
      var eq = -1, d = 0;
      for (var i = 0; i < e.length; i++) {
        var t = e[i];
        if (t.type === 'op' && (t.value === '(' || t.value === '[' || t.value === '{')) d++;
        else if (t.type === 'op' && (t.value === ')' || t.value === ']' || t.value === '}')) d--;
        else if (t.type === 'op' && t.value === '=' && d === 0) { eq = i; break; }
        else if (t.type === 'op' && ['[', '{', '('].indexOf(t.value) >= 0) { }
      }
      if (eq <= 0) return null;
      if (eq === 1 && (e[0].type === 'name' || e[0].type === 'string')) {
        var k = e[0].value;
        if (e[0].type === 'string') k = k.replace(/^["']|["']$/g, '');
        return k;
      }
      return null;
    }
    function processBlock(arr, openIdx) {
      var closeIdx = findClose(arr, openIdx); if (closeIdx < 0) return arr;
      var inner = arr.slice(openIdx + 1, closeIdx);
      var entries = splitEntries(inner, 0, inner.length);
      if (entries.length > 1) {
        var allSimple = entries.every(function (e) { return entryKey(e) !== null; });
        if (allSimple) {
          var sorted = entries.map(function (e, i) { return { e: e, k: entryKey(e), i: i }; }).sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i; });
          var rebuilt = [], commaTok = { type: 'op', value: ',', nl: 0, line: 0 };
          sorted.forEach(function (x, idx) { if (idx > 0) rebuilt.push(commaTok); rebuilt = rebuilt.concat(x.e); });
          entries = sorted.map(function (x) { return x.e; });
          inner = rebuilt;
        }
        // 递归处理每个条目里的嵌套表
        var newInner = [];
        entries.forEach(function (e, i) {
          if (i > 0) newInner.push({ type: 'op', value: ',', nl: 0, line: 0 });
          for (var j = 0; j < e.length; j++) {
            if (e[j].type === 'op' && e[j].value === '{') {
              var sub = processBlock(e, j);
              var subClose = findClose(sub, j);
              if (subClose > j) { newInner = newInner.concat(sub.slice(j, subClose + 1)); j = subClose; continue; }
            }
            newInner.push(e[j]);
          }
        });
        inner = newInner;
      } else if (entries.length === 1) {
        entries[0].forEach(function (t) { inner = inner; });
      }
      return arr.slice(0, openIdx + 1).concat(inner).concat(arr.slice(closeIdx));
    }
    for (var i = 0; i < out.length; i++) {
      if (out[i].type === 'op' && out[i].value === '{') {
        var res = processBlock(out, i);
        var close = findClose(res, i);
        if (close > i) { out = res; i = close; }
        else break;
      }
    }
    return out;
  }

  function format(tokens, indentUnit, opts) {
    var out = [], cur = '', indent = 0, exprDepth = 0, tableDepth = 0, parenStack = [], funcPending = false;
    function ind() { return indentUnit.repeat(Math.max(0, indent)); }
    function pushLine(forceBlank) {
      var line = cur.replace(/\s+$/, '');
      if (line === '') { if (forceBlank && out.length && out[out.length - 1] !== '') out.push(''); }
      else out.push(line);
      cur = '';
    }
    function nl() { pushLine(false); }
    function append(tk, i) {
      if (cur === '') {
        var lv = indent + (tableDepth > 0 ? (tk.value === '}' ? tableDepth - 1 : tableDepth) : 0);
        cur = indentUnit.repeat(Math.max(0, lv));
      }
      else if (needSpace(tokens, i, cur)) cur += ' ';
      cur += tk.value;
    }
    function needSpace(tks, i, line) {
      if (line === '') return false;
      var p = tks[i - 1], t = tks[i]; if (!p) return false;
      if (t.type === 'comment') return true;
      var pv = p.value, tv = t.value;
      if ([')', ']', ',', ';', '.', ':'].indexOf(tv) >= 0) return false;
      if (['(', '[', '.'].indexOf(pv) >= 0) return false;
      if (pv === ':') return false;
      if (isUnary(tks, i - 1)) return false;
      if (tv === '(') {
        if (p.type === 'name' && !KEYWORDS[pv]) return false;
        if (pv === ')' || pv === ']' || pv === '}' || p.type === 'string' || pv === 'function') return false;
        return true;
      }
      if (tv === '[') {
        if (p.type === 'name' && !KEYWORDS[pv]) return false;
        if (pv === ')' || pv === ']' || pv === '}' || p.type === 'string') return false;
        return true;
      }
      if (tv === '{') return !(pv === '(' || pv === '[');
      if (pv === '{') return tv !== '}';
      if (tv === '}') return pv !== '{';
      if (tv === '::' || pv === '::') return false;
      if (tv === '...') return true;
      if (tv === '=' || pv === '=') return true;
      return true;
    }

    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i], prev = tokens[i - 1];
      // 原样保留换行（不在 () / [] / 表内部时）
      if (t.nl > 0 && cur !== '' && exprDepth === 0 && !(opts.splitLong && tableDepth > 0)) {
        if (t.nl >= 2) { nl(); pushLine(true); } else nl();
      } else if (t.nl >= 2 && cur === '' && !(opts.splitLong && tableDepth > 0)) {
        if (out.length && out[out.length - 1] !== '') out.push('');
      }
      // 自动断句：单行压缩后的代码，在最外层根据关键字/语句边界恢复分行
      if (cur !== '' && exprDepth === 0 && tableDepth === 0 && prev) {
        var needBreak = false;
        if (t.type === 'name' && STMT[t.value]) {
          if (t.value === 'do') needBreak = false;
          else needBreak = true;
          if ((t.value === 'if' || t.value === 'for' || t.value === 'while' || t.value === 'function') && prev.type === 'name' && ['else', 'elseif'].indexOf(prev.value) >= 0) needBreak = false;
          if (prev.value === 'local' || prev.value === 'return' || prev.value === 'then' || prev.value === 'else' || prev.value === 'goto') needBreak = false;
          if (t.value === 'function' && prev.type === 'op' && ['=', '(', ',', '{', '[', ':'].indexOf(prev.value) >= 0) needBreak = false;
          if (t.value === 'function' && prev.type === 'name' && !KEYWORDS[prev.value] && prev.value !== 'local') needBreak = false;
        } else if (t.type === 'name' && !KEYWORDS[t.value]) {
          if (prev.value === ')' || prev.value === '}' || prev.type === 'string' || prev.type === 'number' || (prev.type === 'name' && !KEYWORDS[prev.value])) needBreak = true;
        }
        if (needBreak) nl();
      }
      if (opts.splitLong && tableDepth > 0 && cur !== '' && t.type === 'op' && t.value === '}' && !(prev && prev.type === 'op' && prev.value === '{')) nl();
      // 块结束 / 分支关键字：先换行并回退缩进
      if (t.type === 'name' && (t.value === 'end' || t.value === 'else' || t.value === 'elseif' || t.value === 'until')) {
        if (cur !== '') nl();
        indent = Math.max(0, indent - 1);
      }
      append(t, i);
      // 注释
      if (t.type === 'comment') { if (t.lineComment) nl(); continue; }
      if (t.type === 'op') {
        if (t.value === '(' || t.value === '[') { exprDepth++; parenStack.push({ kind: t.value, func: funcPending }); funcPending = false; }
        else if (t.value === '{') {
          tableDepth++;
          if (opts.splitLong) { if (!(tokens[i + 1] && tokens[i + 1].value === '}')) nl(); }
        }
        else if (t.value === ')' || t.value === ']') {
          exprDepth = Math.max(0, exprDepth - 1);
          var ps = parenStack.pop();
          if (ps && ps.func) { nl(); indent++; }
        }
        else if (t.value === '}') tableDepth = Math.max(0, tableDepth - 1);
        else if (t.value === ';' && exprDepth === 0 && tableDepth === 0) nl();
        else if (opts.splitLong && t.value === ',' && tableDepth > 0 && exprDepth === 0) nl();
        else if (opts.splitLong && t.value === ';' && tableDepth > 0 && exprDepth === 0) nl();
        continue;
      }
      if (t.type === 'name') {
        if (t.value === 'then' || t.value === 'do' || t.value === 'repeat') {
          if (opts.splitLong && t.value === 'do' && tableDepth > 0) { } // 不影响
          nl(); indent++;
        }
        else if (t.value === 'else') { nl(); indent++; }
        else if (t.value === 'function') { funcPending = true; }
        else if (t.value === 'end') {
          var nx = tokens[i + 1];
          var joiners = [')', ',', ';', '.', ':', '[', '(', 'else', 'elseif', 'until', 'end'];
          var binOps = ['+', '-', '*', '/', '%', '^', '..', '==', '~=', '<=', '>=', '<', '>', 'and', 'or'];
          if (!nx || !(joiners.indexOf(nx.value) >= 0 || binOps.indexOf(nx.value) >= 0)) nl();
        }
      }
    }
    if (cur !== '') pushLine(false);
    return out;
  }

  function alignEquals(lines) {
    var res = lines.slice(), run = [], depth = 0;
    function flush() {
      if (run.length > 1) {
        var maxLen = 0;
        run.forEach(function (r) { maxLen = Math.max(maxLen, r.key.length); });
        run.forEach(function (r) { res[r.idx] = r.indent + r.key + ' '.repeat(maxLen - r.key.length) + ' = ' + r.val; });
      }
      run = [];
    }
    var fieldRe = /^(\s*)([A-Za-z_\u4e00-\u9fa5][\w\u4e00-\u9fa5]*)\s*=\s*(.+)$/;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      // 简单跟踪大括号嵌套深度（忽略字符串内的括号）
      var stripped = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
      var m = fieldRe.exec(line);
      if (depth > 0 && m && line.indexOf('==') < 0) {
        run.push({ idx: i, indent: m[1], key: m[2], val: m[3] });
      } else {
        flush();
      }
      for (var k = 0; k < stripped.length; k++) {
        if (stripped[k] === '{') depth++;
        else if (stripped[k] === '}') depth = Math.max(0, depth - 1);
      }
      if (depth === 0) flush();
    }
    flush();
    return res;
  }

  function wrapLines(lines, maxW) {
    if (!maxW || maxW < 20) return lines;
    var res = [];
    lines.forEach(function (line) {
      if (line.length <= maxW || /^--/.test(line.trim())) { res.push(line); return; }
      var baseIndent = (/^\s*/.exec(line) || [''])[0];
      var contIndent = baseIndent + '  ';
      var cur = '', curIndent = baseIndent, inStr = false, quote = '';
      var body = line.slice(baseIndent.length);
      function push() { res.push(curIndent + cur.replace(/\s+$/, '')); cur = ''; curIndent = contIndent; }
      var lastBreak = -1;
      for (var i = 0; i < body.length; i++) {
        var ch = body[i];
        if (inStr) { if (ch === '\\') i++; else if (ch === quote) inStr = false; cur += ch; continue; }
        if (ch === '"' || ch === "'") { inStr = true; quote = ch; cur += ch; continue; }
        cur += ch;
        if (ch === ',') lastBreak = cur.length;
        if (cur.length + curIndent.length >= maxW) {
          if (lastBreak > 0 && lastBreak < cur.length) {
            var rest = cur.slice(lastBreak).replace(/^\s+/, '');
            cur = cur.slice(0, lastBreak).replace(/,\s*$/, ',');
            push();
            cur = rest;
          } else push();
          lastBreak = -1;
        }
      }
      if (cur.trim() !== '') res.push(curIndent + cur.replace(/\s+$/, ''));
    });
    return res;
  }

  function convertQuotes(tokens, mode) {
    if (mode === 'keep') return tokens;
    var target = mode === 'single' ? "'" : '"';
    tokens.forEach(function (t) {
      if (t.type !== 'string' || t.long) return;
      var v = t.value;
      if (v.length < 2 || v[0] !== '"' && v[0] !== "'") return;
      var inner = v.slice(1, -1);
      // 先还原原引号转义，再转义目标引号
      inner = inner.replace(new RegExp('\\\\' + v[0], 'g'), v[0]);
      if (target === "'") inner = inner.replace(/(^|[^\\])"/g, "$1\\\"");
      else inner = inner.replace(/(^|[^\\])'/g, "$1'").replace(/\\'/g, "'");
      t.value = target + inner + target;
    });
    return tokens;
  }

  function minify(tokens) {
    var out = '', prev = null;
    tokens.forEach(function (t) {
      if (t.type === 'comment') return;
      if (t.type === 'string' && t.value.indexOf('\n') >= 0) { out += t.value; prev = t; return; }
      var need = false;
      if (prev && out !== '') {
        var a = out[out.length - 1], b = t.value[0];
        if (/[A-Za-z0-9_]/.test(a) && /[A-Za-z0-9_]/.test(b)) need = true;
        if (a === '-' && b === '-') need = true;
        if (prev.type === 'number' && b === '.') need = true;
      }
      out += (need ? ' ' : '') + t.value; prev = t;
    });
    return out;
  }

  var last = '';
  function setMsg(html, type) { var el = $('#msg'); el.className = 'tnote' + (type ? ' ' + type : ''); el.innerHTML = html; }
  function showErrors(srcLines, errors) {
    var box = $('#errBox'), pill = $('#errPill');
    if (!errors.length) { box.style.display = 'none'; box.textContent = ''; pill.className = 'pill good'; pill.textContent = '语法检查通过'; return; }
    var e = errors[0];
    pill.className = 'pill bad'; pill.textContent = '语法错误 · 第 ' + e.line + ' 行' + (errors.length > 1 ? '（共 ' + errors.length + ' 处）' : '');
    var out = [];
    var from = Math.max(1, e.line - 2), to = Math.min(srcLines.length, e.line + 2);
    for (var l = from; l <= to; l++) {
      out.push((l === e.line ? '> ' : '  ') + String(l).padStart(4, ' ') + ' | ' + srcLines[l - 1]);
      if (l === e.line) out.push('       | ' + ' '.repeat(Math.max(0, Math.min(srcLines[l - 1].length, 40))) + '^ ' + e.msg);
    }
    errors.slice(0, 8).forEach(function (x) { out.push('第 ' + x.line + ' 行：' + x.msg); });
    box.textContent = out.join('\n'); box.style.display = 'block';
  }

  function run(mode) {
    var src = $('#in').value;
    if (!src.trim()) { $('#out').value = ''; last = ''; setMsg('输入为空，请先粘贴 Lua 源码。'); $('#errPill').className = 'pill'; $('#errPill').textContent = ''; $('#errBox').style.display = 'none'; return; }
    var tk = tokenize(src), tokens = tk.tokens, srcLines = src.split(/\r?\n/);
    var errors = tk.errors.concat(validate(tokens));
    errors.sort(function (a, b) { return a.line - b.line; });
    $('#inMeta').textContent = srcLines.length + ' 行';
    showErrors(srcLines, errors);
    if (errors.length) {
      $('#out').value = ''; last = '';
      setMsg('<b>语法校验未通过</b>：第 ' + errors[0].line + ' 行 ' + GK.esc(errors[0].msg) + '。请先修正再格式化。', 'err');
      $('#outMeta').textContent = '0 行';
      return;
    }
    var keep = $('#keepCmt').checked;
    var view = tokens.slice();
    if (!keep) view = view.filter(function (t) { return t.type !== 'comment'; });
    if (mode === 'fmt') {
      var opts = { splitLong: $('#splitLong').checked };
      view = convertQuotes(view, $('#quoteMode').value);
      if ($('#sortKeys').checked) view = sortTableTokens(view);
      var indentUnit = $('#indent').value === 'tab' ? '\t' : ' '.repeat(Math.max(1, parseInt($('#indent').value, 10) || 2));
      var lines = format(view, indentUnit, opts);
      if ($('#alignEq').checked) lines = alignEquals(lines);
      var maxW = parseInt($('#maxW').value, 10) || 0;
      if (maxW > 0) lines = wrapLines(lines, maxW);
      var res = lines.join('\n');
      last = res;
      $('#out').value = res;
      var olines = lines.length;
      $('#outMeta').textContent = olines + ' 行 · ' + GK.bytes(new Blob([res]).size);
      setMsg('<b>已格式化</b>：统一缩进与空格' + (keep ? '，保留注释。' : '，已去除注释。') + ($('#sortKeys').checked ? ' 表项已按键排序。' : ''), 'ok');
    } else {
      var res2 = minify(view);
      last = res2;
      $('#out').value = res2;
      $('#outMeta').textContent = '1 行 · ' + GK.bytes(new Blob([res2]).size);
      setMsg('<b>已压缩为单行</b>：' + GK.bytes(new Blob([res2]).size) + '（已去除注释与多余空白）。', 'ok');
    }
  }
  function eolize(s) { return $('#eol').value === 'crlf' ? s.replace(/\r?\n/g, '\r\n') : s.replace(/\r\n/g, '\n'); }

  $('#fmt').onclick = function () { run('fmt'); };
  $('#min').onclick = function () { run('min'); };
  ['indent', 'keepCmt', 'splitLong', 'alignEq', 'sortKeys', 'quoteMode', 'maxW'].forEach(function (id) { $('#' + id).onchange = function () { run('fmt'); }; });
  $('#sample').onclick = function () { $('#in').value = SAMPLE; run('fmt'); };
  $('#clear').onclick = function () { $('#in').value = ''; $('#out').value = ''; $('#inMeta').textContent = '0 行'; $('#outMeta').textContent = '0 行'; $('#errPill').className = 'pill'; $('#errPill').textContent = ''; $('#errBox').style.display = 'none'; setMsg('已清空。'); };
  $('#cp').onclick = function () { if (!$('#out').value) { GK.toast('没有可复制的结果', 'err'); return; } GK.copy(eolize($('#out').value)); };
  $('#dl').onclick = function () { if (!$('#out').value) { GK.toast('没有可下载的结果', 'err'); return; } GK.download('formatted.lua', eolize($('#out').value), 'text/plain;charset=utf-8'); };
  $('#toIn').onclick = function () { if (!$('#out').value) return; $('#in').value = $('#out').value; run('fmt'); };

  // ===== Lua 表 ↔ JSON =====
  function luaToValue(src) {
    var r = tokenize(src), toks = r.tokens.filter(function (t) { return t.type !== 'comment'; });
    if (r.errors.length) throw new Error('第 ' + r.errors[0].line + ' 行：' + r.errors[0].msg);
    var pos = 0;
    function peek() { return toks[pos]; }
    function next() { return toks[pos++]; }
    function err(msg, t) { throw new Error('第 ' + ((t && t.line) || 1) + ' 行：' + msg); }
    function parseVal() {
      var t = peek();
      if (!t) err('意外的结尾，缺少值');
      if (t.type === 'op' && ['-', '~', '#'].indexOf(t.value) >= 0) {
        var op = next();
        if (op.value === '-' && peek() && peek().type === 'number') return -parseNum(next());
        err('不支持的表达式 ' + op.value, op);
      }
      if (t.type === 'string') { next(); return decodeLuaString(t.value); }
      if (t.type === 'number') { next(); return parseNum(t); }
      if (t.type === 'name') {
        next();
        if (t.value === 'true') return true;
        if (t.value === 'false') return false;
        if (t.value === 'nil') return null;
        if (t.value === 'function') err('不支持 function，只能转换纯数据表', t);
        err('无法解析的标识符 ' + t.value, t);
      }
      if (t.type === 'op' && t.value === '{') return parseTable();
      err('无法解析的符号 ' + t.value, t);
    }
    function parseNum(t) {
      var v = t.value;
      if (/^0[xX]/.test(v)) return parseInt(v, 16);
      var n = Number(v); return isNaN(n) ? 0 : n;
    }
    function decodeLuaString(raw) {
      if (raw[0] === '[') {
        var m = /^\[(=*)\[([\s\S]*)\]\1\]$/.exec(raw);
        var s = m ? m[2] : raw;
        return s.replace(/^\r?\n/, '');
      }
      var q = raw[0], body = raw.slice(1, raw.length - 1), out = '';
      for (var i = 0; i < body.length; i++) {
        var c = body[i];
        if (c !== '\\') { out += c; continue; }
        var n = body[++i];
        if (n === 'n') out += '\n';
        else if (n === 't') out += '\t';
        else if (n === 'r') out += '\r';
        else if (n === 'a') out += '\x07';
        else if (n === 'b') out += '\b';
        else if (n === 'f') out += '\f';
        else if (n === 'v') out += '\v';
        else if (n === '\\') out += '\\';
        else if (n === '"') out += '"';
        else if (n === "'") out += "'";
        else if (n === '\n') out += '\n';
        else if (n === 'x') { var h = body.substr(i + 1, 2); out += String.fromCharCode(parseInt(h, 16) || 0); i += 2; }
        else if (/[0-9]/.test(n || '')) { var d = n; while (d.length < 3 && /[0-9]/.test(body[i + 1] || '')) d += body[++i]; out += String.fromCharCode(parseInt(d, 10)); }
        else if (n === 'u') {
          var m2 = /^\{([0-9a-fA-F]+)\}/.exec(body.slice(i + 1));
          if (m2) { out += String.fromCodePoint(parseInt(m2[1], 16)); i += m2[0].length; } else out += 'u';
        }
        else if (n !== undefined) out += n;
      }
      return out;
    }
    function parseTable() {
      var open = next(); // {
      var arr = [], obj = {}, hasKey = false, maxIdx = 0, hasExplicitIndex = false;
      while (true) {
        var t = peek();
        if (!t) err('表未闭合，缺少 }', open);
        if (t.type === 'op' && t.value === '}') { next(); break; }
        if (t.type === 'op' && t.value === '[') {
          next(); var k = parseVal();
          var eq = next(); if (!eq || eq.value !== '=') err('期望 ] =', eq);
          var v = parseVal();
          obj[String(k)] = v; hasKey = true; hasExplicitIndex = true;
        } else if (t.type === 'name' && toks[pos + 1] && toks[pos + 1].type === 'op' && toks[pos + 1].value === '=') {
          next(); next(); obj[t.value] = parseVal(); hasKey = true;
        } else {
          arr.push(parseVal()); maxIdx++; if (arr.length > maxIdx) maxIdx = arr.length;
        }
        var sep = peek();
        if (sep && sep.type === 'op' && (sep.value === ',' || sep.value === ';')) next();
        else if (sep && !(sep.type === 'op' && sep.value === '}')) err('表项之间缺少逗号或分号', sep);
      }
      if (!hasKey) return arr;
      for (var i = 0; i < arr.length; i++) obj[String(i + 1)] = arr[i];
      // 若只有 1..n 连续整数键，视为数组
      var keys = Object.keys(obj);
      var isArr = keys.length > 0 && keys.every(function (k) { return /^[1-9]\d*$/.test(k) && Number(k) <= keys.length; });
      if (isArr) { var out = []; for (var j = 1; j <= keys.length; j++) out.push(obj[String(j)]); return out; }
      return obj;
    }
    // 跳过可选前缀 local name = / return
    if (peek() && peek().type === 'name' && peek().value === 'local') next();
    if (peek() && peek().type === 'name' && peek().value !== 'return' && toks[pos + 1] && toks[pos + 1].type === 'op' && toks[pos + 1].value === '=') { pos += 2; }
    if (peek() && peek().type === 'name' && peek().value === 'return') next();
    var val = parseVal();
    if (pos < toks.length) err('表结束后还有多余内容：' + toks[pos].value, toks[pos]);
    return val;
  }
  function luaStr(s) { return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"'; }
  function isIdent(k) { return /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && !KEYWORDS[k]; }
  function jsonToLua(val, lv, indentUnit) {
    lv = lv || 0;
    var pad = indentUnit.repeat(lv), pad2 = indentUnit.repeat(lv + 1);
    if (val === null) return 'nil';
    if (typeof val === 'string') return luaStr(val);
    if (typeof val === 'number') return isFinite(val) ? String(val) : (val > 0 ? 'math.huge' : '-math.huge');
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (Array.isArray(val)) {
      if (!val.length) return '{}';
      var simple = val.every(function (x) { return x === null || ['string', 'number', 'boolean'].indexOf(typeof x) >= 0; });
      if (simple && val.join(',').length < 64) return '{ ' + val.map(function (x) { return jsonToLua(x, 0, indentUnit); }).join(', ') + ' }';
      return '{\n' + val.map(function (x) { return pad2 + jsonToLua(x, lv + 1, indentUnit) + ','; }).join('\n') + '\n' + pad + '}';
    }
    var keys = Object.keys(val);
    if (!keys.length) return '{}';
    return '{\n' + keys.map(function (k) {
      var key = isIdent(k) ? k : '[' + luaStr(k) + ']';
      return pad2 + key + ' = ' + jsonToLua(val[k], lv + 1, indentUnit) + ',';
    }).join('\n') + '\n' + pad + '}';
  }
  function convMsg(html, type) { var el = $('#convMsg'); el.className = 'tnote' + (type ? ' ' + type : ''); el.innerHTML = html; }
  function l2j() {
    var src = $('#convIn').value;
    if (!src.trim()) { convMsg('请输入 Lua 表源码。', 'err'); return; }
    try {
      var val = luaToValue(src);
      var out = JSON.stringify(val, null, 2);
      if (out === undefined) out = 'null';
      $('#convOut').value = out;
      convMsg('<b>转换完成</b>：Lua 表 → JSON（' + out.split('\n').length + ' 行）。', 'ok');
    } catch (e) { $('#convOut').value = ''; convMsg('<b>转换失败</b>：' + GK.esc(e.message), 'err'); }
  }
  function j2l() {
    var src = $('#convIn').value;
    if (!src.trim()) { convMsg('请输入 JSON。', 'err'); return; }
    try {
      var parsed = JSON.parse(src.replace(/^\uFEFF/, ''));
      var indentUnit = $('#indent').value === 'tab' ? '\t' : ' '.repeat(Math.max(1, parseInt($('#indent').value, 10) || 2));
      var body = jsonToLua(parsed, 0, indentUnit);
      var out = 'local Config = ' + body;
      $('#convOut').value = out;
      convMsg('<b>转换完成</b>：JSON → Lua 表（' + out.split('\n').length + ' 行，变量名 Config 可自行修改）。', 'ok');
    } catch (e) { $('#convOut').value = ''; convMsg('<b>转换失败</b>：' + GK.esc(e.message), 'err'); }
  }
  $('#btnL2J').onclick = l2j;
  $('#btnJ2L').onclick = j2l;
  $('#convSample').onclick = function () { $('#convIn').value = CONV_SAMPLE; l2j(); };
  $('#convSampleJson').onclick = function () { $('#convIn').value = CONV_SAMPLE_JSON; j2l(); };
  $('#cpConv').onclick = function () { if (!$('#convOut').value) { GK.toast('没有可复制的结果', 'err'); return; } GK.copy($('#convOut').value); };
  $('#dlConv').onclick = function () {
    if (!$('#convOut').value) { GK.toast('没有可下载的结果', 'err'); return; }
    var isJson = $('#convOut').value.trim()[0] === '{' || $('#convOut').value.trim()[0] === '[';
    GK.download(isJson ? 'converted.json' : 'converted.lua', $('#convOut').value, 'text/plain;charset=utf-8');
  };
  $('#convToIn').onclick = function () { if (!$('#convOut').value) return; $('#in').value = $('#convOut').value; run('fmt'); };

  $('#in').value = '';
  $('#convIn').value = '';
  run('fmt');
});