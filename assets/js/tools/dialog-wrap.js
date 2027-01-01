/* 对话文本自动换行排版器 v2：富文本标签零宽、行高/字间距/段间距/首行缩进/左右内边距、推字下移避头尾、上传字体、分页、多段对话、JSON/行号导出 */
GK.registerTool('dialog-wrap', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">排版参数 <small>TYPOGRAPHY</small><span class="ph-r"><span class="pill" id="fontPill">系统字体</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end">
            <label class="f" style="flex:1;min-width:90px;margin:0"><span>字号 <em>px</em></span><input type="number" id="fs" value="22" min="8" max="96" step="1"></label>
            <label class="f" style="flex:1;min-width:100px;margin:0"><span>每行宽度 <em>px（含左右内边距）</em></span><input type="number" id="w" value="440" min="80" max="2000" step="10"></label>
            <label class="f" style="flex:1.3;min-width:130px;margin:0"><span>字体</span>
              <select id="fontSel">
                <option value="sans" selected>无衬线（黑体）</option>
                <option value="bold">无衬线加粗</option>
                <option value="serif">衬线（宋体风格）</option>
                <option value="mono">等宽（代码风格）</option>
                <option value="custom">自定义字体名…</option>
              </select>
            </label>
            <button class="btn sm ghost" id="loadFontBtn" title="加载游戏实际使用的 TTF / OTF / WOFF 字体，按真实字宽排版">上传字体文件</button>
            <input type="file" id="fontFile" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" style="display:none">
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end">
            <label class="f" style="flex:1;margin:0"><span>自定义字体名 <em>填写本机可识别字体，如楷体 KaiTi、霞鹜文楷</em></span>
              <input type="text" id="fontName" value="KaiTi" placeholder="例如 KaiTi / STKaiti / 霞鹜文楷">
            </label>
            <label class="f" style="flex:none;width:118px;margin:0"><span>字重</span>
              <select id="fontWeight"><option value="400" selected>常规 400</option><option value="500">中等 500</option><option value="600">半粗 600</option><option value="700">粗体 700</option></select>
            </label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end;flex-wrap:wrap">
            <label class="f" style="flex:1;min-width:78px;margin:0"><span>行高 <em>倍数</em></span><input type="number" id="lh" value="1.5" min="0.8" max="4" step="0.05"></label>
            <label class="f" style="flex:1;min-width:78px;margin:0"><span>字间距 <em>px</em></span><input type="number" id="ls" value="0" min="-5" max="30" step="0.5"></label>
            <label class="f" style="flex:1;min-width:78px;margin:0"><span>段间距 <em>px</em></span><input type="number" id="paraGap" value="6" min="0" max="100" step="1"></label>
            <label class="f" style="flex:1;min-width:78px;margin:0"><span>首行缩进 <em>px</em></span><input type="number" id="indentFirst" value="0" min="0" max="400" step="1"></label>
            <label class="f" style="flex:1;min-width:70px;margin:0"><span>左内边距 <em>px</em></span><input type="number" id="padL" value="18" min="0" max="200" step="1"></label>
            <label class="f" style="flex:1;min-width:70px;margin:0"><span>右内边距 <em>px</em></span><input type="number" id="padR" value="18" min="0" max="200" step="1"></label>
            <label class="f" style="flex:1;min-width:70px;margin:0"><span>上内边距 <em>px</em></span><input type="number" id="padT" value="14" min="0" max="200" step="1"></label>
            <label class="f" style="flex:1;min-width:70px;margin:0"><span>下内边距 <em>px</em></span><input type="number" id="padB" value="14" min="0" max="200" step="1"></label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:center">
            <label class="chk"><input type="checkbox" id="kinsoku" checked> 避头尾标点</label>
            <select id="kinsokuMode" style="width:auto;height:28px;padding:2px 8px;font-size:12px">
              <option value="hang">标点悬挂（超出设定宽度，可能被引擎二次换行）</option>
              <option value="push" selected>把上一字推到下一行（不超宽，推荐）</option>
            </select>
            <label class="chk"><input type="checkbox" id="wordBreak" checked> 英文单词整体换行</label>
            <label class="chk"><input type="checkbox" id="multiDlg"> 多段对话（用 --- 分隔）</label>
            <label class="chk"><input type="checkbox" id="outTags"> 输出保留富文本标签</label>
          </div>
          <div class="rowf" style="margin-top:8px;align-items:flex-end">
            <label class="f" style="flex:1;margin:0"><span>行首禁则字符 <em>这些标点不能出现在行首</em></span><input type="text" id="headForbid" class="mono" value="，。、；：？！…—·．,.;:!?)]}”’」』】》〉］｝%‰℃"></label>
            <label class="f" style="flex:1;margin:0"><span>行尾禁则字符 <em>这些符号不能留在行尾</em></span><input type="text" id="tailForbid" class="mono" value="（【《「『〈［｛“‘([{"></label>
          </div>
          <div class="rowf" style="margin-top:8px;align-items:center">
            <label class="chk"><input type="checkbox" id="paginate"> 每页固定行数分页</label>
            <label class="f" style="margin:0;width:110px"><span style="display:inline">每页行数</span><input type="number" id="perPage" value="4" min="1" max="60" step="1" style="width:70px;height:26px"></label>
            <span class="hint" id="tagHint"></span>
          </div>
          <div class="f" style="margin-top:12px">
            <span>对话文案 <em>支持多段，手动换行会保留为分段；[color=red]…[/color]、[b]、[i] 等富文本标签不计宽度</em></span>
            <textarea id="text" style="min-height:140px;font-size:13px;line-height:1.7" spellcheck="false"></textarea>
          </div>
          <div class="rowf" style="margin-top:6px">
            <button class="btn sm ghost" id="sample1">示例：NPC 提示</button>
            <button class="btn sm ghost" id="sample2">示例：带颜色标签</button>
            <button class="btn sm ghost" id="sample3">示例：多段对话</button>
            <span style="flex:1"></span>
            <span class="hint" id="inMeta"></span>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">折行结果 <small>WRAPPED TEXT</small><span class="ph-r"><span class="pill" id="resPill">—</span></span></div>
        <div class="tpanel-b">
          <textarea id="out" class="code" style="min-height:170px" readonly spellcheck="false"></textarea>
          <div class="rowf" style="margin-top:10px">
            <button class="btn sm primary" id="cp">复制折行结果</button>
            <button class="btn sm ghost" id="cpRaw">复制带行号结果</button>
            <button class="btn sm ghost" id="dl">下载 dialog.txt</button>
            <button class="btn sm ghost" id="dlNumbered">下载带行号 .txt</button>
            <button class="btn sm ghost" id="dlJson">导出分行 .json</button>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">对话框预览（1:1 实际字号） <small>LIVE PREVIEW</small><span class="ph-r"><span class="pill" id="pvMeta">—</span></span></div>
        <div class="tpanel-b">
          <div id="pvOuter" style="overflow:auto;padding-bottom:4px">
            <div id="pv" style="display:inline-block;vertical-align:top;border:1px solid var(--line2);border-radius:10px;background:var(--panel2);position:relative;box-sizing:border-box">
              <div id="pvLines"></div>
            </div>
          </div>
          <div class="hint" style="margin-top:10px">预览框外宽 = 每行宽度（含左右内边距），按真实字体测量；富文本标签按颜色/粗体渲染但不占宽度，超出宽度的行会标红线。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">每行宽度统计 <small>LINE WIDTHS</small></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0">
            <table class="tbl"><thead><tr><th style="width:38px">行号</th><th style="width:40px">页</th><th>内容</th><th style="width:74px" class="num">宽度 px</th><th style="width:62px" class="num">占宽</th><th style="width:66px">状态</th></tr></thead><tbody id="rows"></tbody></table>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE1 = '喂，新来的冒险者！你终于醒了。这里是星原村——往东走是暗影狼出没的森林，夜里千万不要独自靠近暗紫星。\n要是你准备好了，就去找铁匠老周领一把暮铁镐，再带上足够的火把（至少 5 支）。记住：遇到暗渊狼别硬拼，先回村补给！';
  var SAMPLE2 = '系统提示：背包里的 [color=red]暗紫晶体[/color] 已满（stack limit: 999）。\n请前往「锻造铺」使用 [b]Super Hammer v2.5[/b] 进行合成，FPS 掉到 30 以下时建议先关闭 Shadow Quality。\n获得 [color=#FFD166]星原币 ×100[/color]，[i]装备强化成功[/i]！';
  var SAMPLE3 = '铁匠老周：这把剑的剑刃有点卷了，拿去磨一磨还能再战十年。\n---\n村长：夜晚的森林里全是暗影狼，记得带够火把再去。\n---\n药师阿青：这些草药能回复 30 点生命值，省着点用。';
  var mc = document.createElement('canvas').getContext('2d');
  var lines = [], blocks = [], uploadedFamily = null, uploadedName = '';
  var HEAD_FORBID = '', TAIL_FORBID = '';

  function fontStr() {
    var fs = Math.max(8, Math.min(96, parseFloat($('#fs').value) || 22));
    var sel = $('#fontSel').value;
    var wt = $('#fontWeight').value || '400';
    var weight = sel === 'bold' ? '700 ' : (wt + ' ');
    var fam;
    if (sel === 'serif') fam = '"SimSun", "Songti SC", "Noto Serif SC", serif';
    else if (sel === 'mono') fam = 'ui-monospace, Consolas, "Courier New", "Noto Sans Mono CJK SC", monospace';
    else if (sel === 'upload' && uploadedFamily) fam = '"' + uploadedFamily + '", "Microsoft YaHei", "PingFang SC", sans-serif';
    else if (sel === 'custom') {
      var cn = ($('#fontName').value || '').replace(/["\\]/g, '').trim() || 'KaiTi';
      fam = '"' + cn + '", "Microsoft YaHei", "PingFang SC", sans-serif';
    }
    else fam = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    return weight + fs + 'px ' + fam;
  }
  function lsVal() { return Math.max(-5, Math.min(30, parseFloat($('#ls').value) || 0)); }
  function measure(str) {
    mc.font = fontStr();
    var base = mc.measureText(str).width;
    var chars = Array.from(str).length;
    return base + lsVal() * chars;
  }
  function isCjkOrPunct(ch) {
    var c = ch.charCodeAt(0);
    return (c >= 0x2460 && c <= 0x24FF) || (c >= 0x3000 && c <= 0x303F) || (c >= 0x3040 && c <= 0x30FF) || (c >= 0x3400 && c <= 0x9FFF) || (c >= 0xF900 && c <= 0xFAFF) || (c >= 0xFF00 && c <= 0xFFEF) || (c >= 0x2010 && c <= 0x2027 && '‘’“”…—'.indexOf(ch) >= 0);
  }
  function isAsciiWord(ch) { return /[A-Za-z0-9_'\-]/.test(ch); }

  // 只识别白名单富文本标签：[color=red] [b] [i] [font=red] 及 <b> <strong> <i> <em> <font color="red"> 等；
  // 未知标签（如 [Warning]）和畸形标签（如 <b and c>）按普通字符保留，不吞字
  function parseInlineTag(raw, i) {
    var ch = raw[i], open = ch === '[';
    var m = (open ? /^\[(\/?)([A-Za-z][^\]\r\n]*)\]/ : /^<(\/?)([A-Za-z][^>\r\n]*)>/).exec(raw.slice(i));
    if (!m) return null;
    var closing = !!m[1], full = m[2].trim(), key = '', val = null;
    if (open) {
      var eq = full.indexOf('=');
      key = (eq >= 0 ? full.slice(0, eq) : full).trim().toLowerCase();
      if (eq >= 0) { val = full.slice(eq + 1).trim(); if (val === '') return null; }
      if (/\s/.test(key)) return null;
    } else {
      var mm = /^([A-Za-z]+)(?:\s+color\s*=\s*["']?([^"'\s>]+)["']?|=([^"'\s>]+))?\s*$/.exec(full);
      if (!mm) return null;
      key = mm[1].toLowerCase(); val = mm[2] || mm[3] || null;
    }
    var kindMap = { color: 'color', c: 'color', font: 'color', b: 'bold', bold: 'bold', strong: 'bold', i: 'italic', italic: 'italic', em: 'italic' };
    var kind = kindMap[key]; if (!kind) return null;
    if (closing && val != null) return null;
    if (kind !== 'color' && val != null) return null;
    return { raw: m[0], closing: closing, kind: kind, val: val };
  }
  // 解析富文本：仅白名单标签作为零宽标签，不参与宽度计算
  function parseInline(para) {
    var chars = [], stack = [], pending = '', i = 0, raw = para;
    function curStyle() {
      var s = { color: null, bold: false, italic: false };
      stack.forEach(function (f) { if (f.k === 'color') s.color = f.v; else if (f.k === 'bold') s.bold = true; else if (f.k === 'italic') s.italic = true; });
      return s;
    }
    while (i < raw.length) {
      if (raw[i] === '[' || raw[i] === '<') {
        var tg = parseInlineTag(raw, i);
        if (tg) {
          if (tg.closing) {
            for (var x = stack.length - 1; x >= 0; x--) if (stack[x].k === tg.kind) { stack.splice(x, 1); break; }
            if (chars.length) chars[chars.length - 1].tagsAfter += tg.raw; else pending += tg.raw;
          } else {
            if (tg.kind === 'color') stack.push({ k: 'color', v: tg.val || '#e5484d' });
            else stack.push({ k: tg.kind });
            pending += tg.raw;
          }
          i += tg.raw.length; continue;
        }
      }
      var code = raw.codePointAt(i), ch = String.fromCodePoint(code);
      chars.push({ ch: ch, style: curStyle(), tagsBefore: pending, tagsAfter: '' });
      pending = ''; i += ch.length;
    }
    if (pending && chars.length) chars[chars.length - 1].tagsAfter += pending;
    // 合并英文单词（要求样式相同且中间没有内嵌标签）
    function styleEq(a, b) { return a.color === b.color && a.bold === b.bold && a.italic === b.italic; }
    var units = [], k = 0;
    var wordBreak = $('#wordBreak').checked;
    while (k < chars.length) {
      var c0 = chars[k];
      if (wordBreak && isAsciiWord(c0.ch)) {
        var text = c0.ch, last = c0, j = k + 1;
        while (j < chars.length && isAsciiWord(chars[j].ch) && styleEq(chars[j].style, c0.style) && !chars[j].tagsBefore) { text += chars[j].ch; last = chars[j]; j++; }
        units.push({ text: text, style: c0.style, tagsBefore: c0.tagsBefore, tagsAfter: last.tagsAfter });
        k = j;
      } else {
        units.push({ text: c0.ch, style: c0.style, tagsBefore: c0.tagsBefore, tagsAfter: c0.tagsAfter, space: c0.ch === ' ' || c0.ch === '\t' });
        k++;
      }
    }
    return units;
  }
  function unitW(u) { if (u._w === undefined) u._w = measure(u.text); return u._w; }
  function expandLongUnits(units, innerMax) {
    var out = [];
    units.forEach(function (u) {
      var chars = Array.from(u.text);
      if (chars.length > 1 && unitW(u) > innerMax + 0.01) {
        chars.forEach(function (ch, i) {
          out.push({ text: ch, style: u.style, tagsBefore: i === 0 ? u.tagsBefore : '', tagsAfter: i === chars.length - 1 ? u.tagsAfter : '' });
        });
      } else out.push(u);
    });
    return out;
  }

  function wrapParagraph(para, opts) {
    var maxContent = opts.maxW - opts.padL - opts.padR;
    if (maxContent < 20) maxContent = 20;
    var units = opts.wordBreak === undefined ? parseInline(para) : parseInline(para);
    if (!units.length) return [makeLine([], 0, 0, false, null, true, true)];
    units = expandLongUnits(units, maxContent);
    var kinsoku = opts.kinsoku, mode = opts.kinsokuMode, headF = opts.headForbid, tailF = opts.tailForbid;
    var outLines = [], cur = [], curW = 0, lineIdx = 0, hanging = false;
    function avail() { return maxContent - (lineIdx === 0 ? opts.indentFirst : 0); }
    function lineWidth(arr) { var w = 0; arr.forEach(function (u) { w += unitW(u); }); return w; }
    function flush(endPara, isHang) {
      outLines.push(makeLine(cur, curW, avail(), !!isHang, null, lineIdx === 0, !!endPara));
      cur = []; curW = 0; lineIdx++; hanging = false;
    }
    for (var i = 0; i < units.length; i++) {
      var u = units[i], wu = unitW(u);
      var a = avail();
      if (u.space && cur.length === 0) continue;
      if (cur.length === 0 || curW + wu <= a + 0.01) {
        if (cur.length === 0 && wu > a + 0.01) {
          // 单字超宽也只能放下并标记溢出
        }
        cur.push(u); curW += wu; continue;
      }
      // 放不下：空格在行尾 → 丢弃并换行
      if (u.space) { var lw = curW; flush(false, false); continue; }
      var ch = u.text;
      var isHead = kinsoku && ch.length === 1 && headF.indexOf(ch) >= 0;
      if (isHead) {
        if (mode === 'hang') {
          cur.push(u); curW += wu; flush(false, true); continue;
        } else {
          // 推字下移：把当前行最后一个可见单位（连同可能的前置标签）推到下一行，与禁则标点一起
          if (cur.length > 1) {
            var lastUnit = cur.pop(); curW -= unitW(lastUnit);
            flush(false, false);
            cur.push(lastUnit); curW = unitW(lastUnit);
            var a2 = avail();
            if (curW + wu <= a2 + 0.01) { cur.push(u); curW += wu; }
            else { cur.push(u); curW += wu; flush(false, true); }
            continue;
          }
          // 行里只有一个字，无法再推：只能悬挂并标记
          cur.push(u); curW += wu; flush(false, true); continue;
        }
      }
      // 行尾避尾：当前行最后是左括号/左引号 → 带到下一行
      var carry = null;
      if (kinsoku && cur.length > 1) {
        var lu = cur[cur.length - 1];
        if (lu.text.length === 1 && tailF.indexOf(lu.text) >= 0) { carry = cur.pop(); curW -= unitW(carry); }
      }
      if (cur.length) flush(false, false);
      if (carry) { cur.push(carry); curW += unitW(carry); }
      cur.push(u); curW += wu;
      // 若带过来的括号+当前字仍超宽，标记溢出由宽度判断自然处理
    }
    if (cur.length || outLines.length === 0) { outLines.push(makeLine(cur, curW, avail(), hanging, null, lineIdx === 0, true)); }
    else { outLines[outLines.length - 1].paraEnd = true; }
    return outLines;
  }
  function makeLine(units, width, availW, hanging, dlg, paraStart, paraEnd) {
    return { units: units.slice(), visible: units.map(function (u) { return u.text; }).join(''), tagsText: units.map(function (u) { return (u.tagsBefore || '') + u.text + (u.tagsAfter || ''); }).join(''), width: width, avail: availW, hanging: !!hanging, paraStart: !!paraStart, paraEnd: !!paraEnd };
  }

  function calc() {
    HEAD_FORBID = $('#headForbid').value; TAIL_FORBID = $('#tailForbid').value;
    var text = $('#text').value;
    var maxW = Math.max(80, Math.min(2000, parseFloat($('#w').value) || 440));
    var fs = Math.max(8, Math.min(96, parseFloat($('#fs').value) || 22));
    var opts = {
      maxW: maxW, fs: fs,
      padL: Math.max(0, Math.min(200, parseFloat($('#padL').value) || 0)),
      padR: Math.max(0, Math.min(200, parseFloat($('#padR').value) || 0)),
      padT: Math.max(0, Math.min(200, parseFloat($('#padT').value) || 0)),
      padB: Math.max(0, Math.min(200, parseFloat($('#padB').value) || 0)),
      lh: Math.max(0.8, Math.min(4, parseFloat($('#lh').value) || 1.5)),
      ls: lsVal(),
      paraGap: Math.max(0, Math.min(100, parseFloat($('#paraGap').value) || 0)),
      indentFirst: Math.max(0, Math.min(400, parseFloat($('#indentFirst').value) || 0)),
      kinsoku: $('#kinsoku').checked,
      kinsokuMode: $('#kinsokuMode').value,
      wordBreak: $('#wordBreak').checked,
      headForbid: HEAD_FORBID, tailForbid: TAIL_FORBID,
      paginate: $('#paginate').checked,
      perPage: Math.max(1, Math.min(60, parseInt($('#perPage').value, 10) || 4)),
      multiDlg: $('#multiDlg').checked,
      outTags: $('#outTags').checked
    };
    mc.font = fontStr();
    var dlgTexts = opts.multiDlg ? text.split(/\r?\n\s*---\s*\r?\n/) : [text];
    blocks = []; lines = [];
    dlgTexts.forEach(function (dt, di) {
      var paras = dt.split(/\r?\n/);
      var dlines = [];
      paras.forEach(function (p) { dlines = dlines.concat(wrapParagraph(p, opts)); });
      var pages = opts.paginate ? Math.max(1, Math.ceil(dlines.length / opts.perPage)) : 1;
      var block = { index: di + 1, lines: dlines, pages: pages };
      blocks.push(block);
      dlines.forEach(function (l, i) {
        l.dialogue = di + 1; l.page = opts.paginate ? Math.floor(i / opts.perPage) + 1 : 1; l.pageCount = pages;
        l.overflow = l.width > l.avail + 0.01 && !l.hanging;
        lines.push(l);
      });
    });
    // 输出文本
    var outChunks = [];
    blocks.forEach(function (b) {
      outChunks.push(b.lines.map(function (l) { return opts.outTags ? l.tagsText : l.visible; }).join('\n'));
    });
    var out = outChunks.join('\n---\n');
    $('#out').value = out;
    var overCount = lines.filter(function (l) { return l.overflow; }).length;
    var hangCount = lines.filter(function (l) { return l.hanging; }).length;
    var totalPages = blocks.reduce(function (a, b) { return a + b.pages; }, 0);
    $('#resPill').textContent = lines.length + ' 行' + (opts.paginate ? ' · ' + totalPages + ' 页' : '') + ' · 字号 ' + fs + 'px';
    $('#inMeta').textContent = text.length + ' 字符 · ' + blocks.length + ' 段对话';
    // 统计标签
    var tagCount = 0; (text.match(/\[\/?[A-Za-z][^\]\r\n]*\]|<\/?[A-Za-z][^>\r\n]*>/g) || []).forEach(function () { tagCount++; });
    $('#tagHint').textContent = tagCount ? '已识别 ' + tagCount + ' 个富文本标签（不占宽度）' : '';
    $('#fontPill').textContent = uploadedFamily && $('#fontSel').value === 'upload' ? '已加载：' + uploadedName : ( $('#fontSel').value === 'custom' ? '自定义：' + ($('#fontName').value || 'KaiTi') : '系统字体');
    // 预览
    var lhPx = fs * opts.lh;
    var pv = $('#pv');
    pv.style.width = maxW + 'px';
    pv.style.padding = opts.padT + 'px ' + opts.padR + 'px ' + opts.padB + 'px ' + opts.padL + 'px';
    pv.style.font = fontStr();
    pv.style.letterSpacing = opts.ls + 'px';
    pv.style.lineHeight = opts.lh;
    var pl = $('#pvLines');
    pl.style.width = Math.max(20, maxW - opts.padL - opts.padR) + 'px';
    pl.style.font = fontStr();
    pl.style.lineHeight = opts.lh;
    pl.style.letterSpacing = opts.ls + 'px';
    var ph = '';
    blocks.forEach(function (b) {
      if (opts.multiDlg) ph += '<div style="font-size:12px;font-weight:700;color:var(--muted);margin:2px 0 6px;padding-bottom:3px;border-bottom:1px dashed var(--line2)">对话 ' + b.index + ' / ' + blocks.length + '</div>';
      var pgCount = opts.paginate ? b.pages : 1;
      for (var pg = 1; pg <= pgCount; pg++) {
        if (opts.paginate) ph += '<div style="font-size:11px;color:var(--dim);margin:' + (pg > 1 ? '8px' : '2px') + ' 0 2px">第 ' + pg + ' / ' + pgCount + ' 页</div>';
        b.lines.forEach(function (l) {
          if (opts.paginate && l.page !== pg) return;
          var isOver = l.overflow;
          var style = 'white-space:pre;line-height:' + opts.lh + ';height:' + lhPx + 'px;';
          if (l.paraStart && opts.indentFirst) style += 'padding-left:' + opts.indentFirst + 'px;';
          if (l.paraEnd && opts.paraGap) style += 'margin-bottom:' + opts.paraGap + 'px;';
          if (isOver) style += 'background:var(--red-s);outline:1px solid var(--red);';
          if (l.hanging) style += 'text-decoration:underline wavy var(--red);text-underline-offset:3px;';
          var inner = '';
          if (!l.visible) inner = '&nbsp;';
          else l.units.forEach(function (u) {
            var st = '';
            if (u.style.color) st += 'color:' + u.style.color.replace(/[;"<>]/g, '') + ';';
            if (u.style.bold) st += 'font-weight:700;';
            if (u.style.italic) st += 'font-style:italic;';
            inner += st ? '<span style="' + st + '">' + GK.esc(u.text) + '</span>' : GK.esc(u.text);
          });
          ph += '<div style="' + style + '">' + inner + '</div>';
        });
      }
    });
    $('#pvLines').innerHTML = ph || '<span class="hint">（空）</span>';
    $('#pvMeta').textContent = maxW + ' px 宽 · ' + (overCount ? overCount + ' 行超宽' : '') + (overCount && hangCount ? ' · ' : '') + (hangCount ? hangCount + ' 行悬挂' : '') + (!overCount && !hangCount ? '全部行在宽度内' : '');
    $('#pvMeta').className = 'pill ' + (overCount ? 'bad' : (hangCount ? 'warn' : 'good'));
    // 表格
    var rows = '';
    lines.forEach(function (l, i) {
      var pct = l.avail > 0 ? Math.round(l.width / l.avail * 100) : 0;
      var st = l.overflow ? '<span class="pill bad">超宽</span>' : (l.hanging ? '<span class="pill warn">悬挂</span>' : '<span class="pill good">正常</span>');
      var prev = l.visible.length > 34 ? l.visible.slice(0, 34) + '…' : l.visible;
      rows += '<tr' + (l.overflow ? ' style="background:var(--red-s)"' : '') + '><td class="num">' + (i + 1) + '</td><td class="num">' + l.page + '</td><td class="mono" style="white-space:pre-wrap">' + (l.visible ? GK.esc(prev) : '<span class="muted">（空行）</span>') + '</td><td class="num">' + GK.fmt(l.width, 1) + '</td><td class="num">' + pct + '%</td><td>' + st + '</td></tr>';
    });
    $('#rows').innerHTML = rows || '<tr><td colspan="6" class="muted" style="padding:12px">暂无内容</td></tr>';
    lastMeta = { fs: fs, maxW: maxW, lh: opts.lh, ls: opts.ls, paraGap: opts.paraGap, indentFirst: opts.indentFirst, padL: opts.padL, padR: opts.padR, padT: opts.padT, padB: opts.padB, paginate: opts.paginate, perPage: opts.perPage, multiDlg: opts.multiDlg, outTags: opts.outTags, blocks: blocks.length };
  }
  var lastMeta = {};

  // 字体上传
  $('#loadFontBtn').onclick = function () { $('#fontFile').click(); };
  $('#fontFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    if (typeof FontFace === 'undefined') { GK.toast('当前浏览器不支持 FontFace，无法加载字体文件', 'err'); return; }
    GK.readFile(f, 'buffer').then(function (buf) {
      var fam = 'GKFont_' + Date.now();
      var ff = new FontFace(fam, buf);
      return ff.load().then(function (loaded) {
        document.fonts.add(loaded);
        uploadedFamily = fam; uploadedName = f.name;
        var sel = $('#fontSel');
        var old = sel.querySelector('option[value="upload"]');
        if (old) old.remove();
        var opt = document.createElement('option'); opt.value = 'upload'; opt.textContent = '上传字体：' + f.name;
        sel.appendChild(opt); sel.value = 'upload';
        return document.fonts.load('16px "' + fam + '"');
      });
    }).then(function () { calc(); GK.toast('字体已加载：' + f.name); })
      .catch(function (e) { GK.toast('字体加载失败：' + e.message, 'err'); });
    this.value = '';
  });

  root.addEventListener('input', function (e) {
    if (['text', 'fs', 'w', 'fontSel', 'fontName', 'fontWeight', 'lh', 'ls', 'paraGap', 'indentFirst', 'padL', 'padR', 'padT', 'padB', 'kinsoku', 'kinsokuMode', 'wordBreak', 'multiDlg', 'outTags', 'paginate', 'perPage', 'headForbid', 'tailForbid'].indexOf(e.target.id) >= 0) calc();
  });
  root.addEventListener('change', function (e) { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT') calc(); });
  $('#sample1').onclick = function () { $('#multiDlg').checked = false; $('#text').value = SAMPLE1; calc(); };
  $('#sample2').onclick = function () { $('#multiDlg').checked = false; $('#text').value = SAMPLE2; calc(); };
  $('#sample3').onclick = function () { $('#multiDlg').checked = true; $('#text').value = SAMPLE3; calc(); };
  $('#cp').onclick = function () { if (!$('#out').value) { GK.toast('没有可复制的内容', 'err'); return; } GK.copy($('#out').value); };
  function numberedText() {
    var out = [], n = 0;
    blocks.forEach(function (b) {
      if (blocks.length > 1) out.push('【对话 ' + b.index + '】');
      b.lines.forEach(function (l) { n++; out.push(String(n).padStart(2, ' ') + '. ' + l.visible); });
      if (blocks.length > 1) out.push('');
    });
    return out.join('\n').replace(/\n+$/, '');
  }
  $('#cpRaw').onclick = function () {
    if (!lines.length) { GK.toast('没有可复制的内容', 'err'); return; }
    GK.copy(lines.map(function (l, i) { return (i + 1) + '\t' + GK.fmt(l.width, 1) + 'px\t' + l.visible; }).join('\n'));
  };
  $('#dl').onclick = function () { GK.download('dialog.txt', $('#out').value, 'text/plain;charset=utf-8'); };
  $('#dlNumbered').onclick = function () { GK.download('dialog-numbered.txt', numberedText() + '\n', 'text/plain;charset=utf-8'); };
  $('#dlJson').onclick = function () {
    var arr = lines.map(function (l, i) {
      var o = { dialogue: l.dialogue, line: i + 1, page: l.page, pageCount: l.pageCount, text: l.visible, widthPx: round1(l.width), availablePx: round1(l.avail), paragraphStart: l.paraStart, paragraphEnd: l.paraEnd, hanging: l.hanging, overflow: l.overflow };
      return o;
    });
    GK.download('dialog-lines.json', JSON.stringify(arr, null, 2), 'application/json');
  };
  function round1(v) { return Math.round(v * 10) / 10; }

  ctx.onTheme(function () { calc(); });
  $('#text').value = '';
  calc();
});