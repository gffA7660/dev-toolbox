/* 字体检查 + 位图字体导出：缺字高亮、基线预览、BMFont .fnt + PNG、子集字符清单 */
GK.registerTool('font-tool', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var fontName = null, fontFace = null, fontLabel = '', missingSet = {}, missingChars = [], uniqChars = [], coverage = null;
  var cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  var refHash = null, refInk = false;
  /* 解析字体 cmap 字符表：TTF / OTF 直接读，WOFF 用 DecompressionStream 解压；WOFF2 不支持 */
  function readCmap(c) {
    if (!c || c.length < 4) return null;
    var dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
    var n = dv.getUint16(2, false), recs = [];
    for (var i = 0; i < n; i++) {
      var p = 4 + i * 8; if (p + 8 > c.length) break;
      var off = dv.getUint32(p + 4, false);
      if (off + 2 <= c.length) recs.push({ plat: dv.getUint16(p, false), enc: dv.getUint16(p + 2, false), off: off, fmt: dv.getUint16(off, false) });
    }
    var chosen = recs.find(function (r) { return r.fmt === 12 && ((r.plat === 3 && r.enc === 10) || r.plat === 0); }) ||
      recs.find(function (r) { return r.fmt === 4 && ((r.plat === 3 && r.enc === 1) || r.plat === 0); }) ||
      recs.find(function (r) { return r.fmt === 12; }) || recs.find(function (r) { return r.fmt === 4; }) ||
      recs.find(function (r) { return r.fmt === 6 || r.fmt === 0; });
    if (!chosen) return null;
    var set = new Set(), off = chosen.off;
    if (chosen.fmt === 12) {
      var groups = dv.getUint32(off + 12, false);
      for (var gi = 0; gi < groups; gi++) {
        var gp = off + 16 + gi * 12; if (gp + 12 > c.length) break;
        var sc = dv.getUint32(gp, false), ec = Math.min(0x10FFFF, dv.getUint32(gp + 4, false)), sg = dv.getUint32(gp + 8, false);
        if (ec < sc) continue;
        for (var cp = sc; cp <= ec; cp++) if (sg + (cp - sc) !== 0) set.add(cp);
      }
    } else if (chosen.fmt === 4) {
      var segX2 = dv.getUint16(off + 6, false), segs = segX2 >> 1;
      var endBase = off + 14, startBase = endBase + segX2 + 2, deltaBase = startBase + segX2, roBase = deltaBase + segX2;
      for (var s = 0; s < segs; s++) {
        var end = dv.getUint16(endBase + s * 2, false), start = dv.getUint16(startBase + s * 2, false);
        if (start > end || startBase + s * 2 + 2 > c.length || roBase + s * 2 + 2 > c.length) continue;
        var delta = dv.getInt16(deltaBase + s * 2, false), ro = dv.getUint16(roBase + s * 2, false);
        for (var cp2 = start; cp2 <= end; cp2++) {
          if (cp2 === 0xFFFF) continue;
          var gid;
          if (ro === 0) gid = (cp2 + delta) & 0xFFFF;
          else {
            var addr = roBase + s * 2 + ro + (cp2 - start) * 2;
            if (addr + 2 > c.length) continue;
            gid = dv.getUint16(addr, false);
            if (gid !== 0) gid = (gid + delta) & 0xFFFF;
          }
          if (gid !== 0) set.add(cp2);
        }
      }
    } else if (chosen.fmt === 6) {
      var first = dv.getUint16(off + 6, false), cnt = dv.getUint16(off + 8, false);
      for (var k = 0; k < cnt && off + 10 + k * 2 + 2 <= c.length; k++) if (dv.getUint16(off + 10 + k * 2, false) !== 0) set.add(first + k);
    } else if (chosen.fmt === 0) {
      for (var k2 = 0; k2 < 256 && off + 6 + k2 < c.length; k2++) if (c[off + 6 + k2] !== 0) set.add(k2);
    }
    return set;
  }
  function parseCoverage(buf) {
    try {
      var u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
      if (u8.length < 12) return Promise.resolve({ ok: false, reason: '文件太小' });
      var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      var sig = dv.getUint32(0, false), isWoff = sig === 0x774F4646;
      if (!(sig === 0x00010000 || sig === 0x4F54544F || sig === 0x74727565 || isWoff)) {
        return Promise.resolve({ ok: false, reason: sig === 0x774F4632 ? 'WOFF2 的压缩变形表暂不支持自动读取' : '无法识别的字体格式' });
      }
      var numTables = dv.getUint16(isWoff ? 12 : 4, false), dirStart = isWoff ? 44 : 12, entSize = isWoff ? 20 : 16;
      var cmapOff = -1, compLen = 0, cmapLen = 0;
      for (var i = 0; i < numTables; i++) {
        var p = dirStart + i * entSize; if (p + entSize > u8.length) break;
        if (dv.getUint32(p, false) === 0x636D6170) {
          if (isWoff) { cmapOff = dv.getUint32(p + 4, false); compLen = dv.getUint32(p + 8, false); cmapLen = dv.getUint32(p + 12, false); }
          else { cmapOff = dv.getUint32(p + 8, false); cmapLen = dv.getUint32(p + 12, false); compLen = cmapLen; }
          break;
        }
      }
      if (cmapOff < 0 || cmapOff + compLen > u8.length) return Promise.resolve({ ok: false, reason: '字体里没有可读的 cmap 字符表' });
      var cmapBytes = u8.slice(cmapOff, cmapOff + compLen), ready = Promise.resolve(cmapBytes);
      if (isWoff && compLen < cmapLen) {
        if (typeof DecompressionStream === 'undefined') return Promise.resolve({ ok: false, reason: '当前浏览器不支持解压 WOFF 字符表' });
        ready = new Response(new Blob([cmapBytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
      }
      return ready.then(function (cb) {
        var set = readCmap(cb instanceof Uint8Array ? cb : new Uint8Array(cb));
        if (!set) return { ok: false, reason: '字体里没有可解析的 Unicode cmap 子表' };
        return { ok: true, set: set, count: set.size };
      }, function (e) { return { ok: false, reason: 'WOFF 字符表解压失败：' + (e && e.message ? e.message : '未知错误') }; });
    } catch (e) { return Promise.resolve({ ok: false, reason: '解析字符表失败：' + (e && e.message ? e.message : '未知错误') }); }
  }
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">本机字体与检查文本 <small>FONT INSPECTOR · LOCAL ONLY</small><span class="ph-r"><span class="pill" id="ftFontPill">未加载字体</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="flex:0 0 auto;margin:0"><span>选择字体文件（TTF / OTF / WOFF / WOFF2）</span><input type="file" id="ftFile" accept=".ttf,.otf,.woff,.woff2,font/*"></label>
        <label class="f" style="width:120px;margin:0"><span>字号 <em>px</em></span><input type="number" id="ftSize" min="8" max="120" step="1" value="32"></label>
        <label class="f" style="width:140px;margin:0"><span>行高倍数 <em>预览 / 导出</em></span><input type="number" id="ftLineMul" min="0.8" max="2.5" step="0.05" value="1.25"></label>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="ftSample">载入示例文本</button>
        <button class="btn sm ghost" id="ftClear">清空</button>
      </div>
      <label class="f" style="margin-top:10px"><span>检查文本 <em>会逐字检查字体里有没有这个字形；没有加载字体时只做系统字体排版预览</em></span>
        <textarea id="ftText" rows="4" placeholder="粘贴游戏里实际会用到的中文 / 英文 / 符号，例如：星原村村长：准备好了吗？HP +100，攻击力 +25。" spellcheck="false"></textarea></label>
      <div class="hint" style="margin-top:8px">字体只在当前页面本机加载，不会上传；刷新或关闭后会失效，需要重新选择文件。缺字检查直接读取字体的 cmap 字符表（支持 TTF / OTF / WOFF；WOFF2 暂不支持自动判断），字符表里没有的字符会标红。</div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">排版预览（基线 / 行高） <small>PREVIEW · BASELINE</small><span class="ph-r"><span class="pill acc" id="ftMetric">—</span></span></div>
        <div class="tpanel-b">
          <div style="background:var(--field);border:1px solid var(--line);border-radius:6px;padding:10px;overflow:auto"><canvas id="ftCv" style="display:block;max-width:100%"></canvas></div>
          <div class="hint" id="ftPreviewHint" style="margin-top:8px">上传字体后按选定字号绘制基线（蓝色实线）与上/下伸线（虚线），并标出缺字位置。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">缺字列表 <small>MISSING GLYPHS</small><span class="ph-r"><span class="pill" id="ftMissPill">—</span></span></div>
        <div class="tpanel-b"><div class="out" id="ftMissingOut" style="min-height:58px">还没有检查。先上传字体，再输入要检查的文本。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">文字实际预览 <small>LIVE TEXT</small></div>
        <div class="tpanel-b"><div id="ftHtmlPreview" style="min-height:58px;padding:10px 12px;background:var(--field);border:1px solid var(--line);border-radius:6px;font-size:28px;line-height:1.5;word-break:break-word"></div></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">统计与字符集 <small>STATS · CHARSET</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="ftTotal">0</b><span>总字符（去重）</span></div>
            <div class="stat"><b id="ftMissingN">0</b><span>缺字数量</span></div>
            <div class="stat"><b id="ftAscent">—</b><span>上伸 / 下伸（px）</span></div>
            <div class="stat"><b id="ftLineH">—</b><span>建议行高（px）</span></div>
          </div>
          <div class="hint" id="ftLineHint" style="margin-top:8px">行高 = 字号 × 行高倍数，也给出字体实际度量参考。</div>
          <div class="rowf" style="margin-top:8px"><button class="btn sm ghost" id="ftCopyChars">复制去重字符</button><button class="btn sm ghost" id="ftDlChars">下载字符清单</button></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">位图字体导出（BMFont） <small>BITMAP FONT · .FNT + PNG</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>图集最大宽 <em>px</em></span><select id="ftAtlasW"><option value="256">256</option><option value="512" selected>512</option><option value="1024">1024</option><option value="2048">2048</option></select></label>
            <label class="f"><span>字符间距 <em>px</em></span><input type="number" id="ftPad" min="0" max="8" step="1" value="1"></label>
          </div>
          <div class="rowf" style="margin-top:8px">
            <button class="btn sm primary" id="ftExportFnt">导出 .fnt + PNG 图集</button>
            <button class="btn sm ghost" id="ftCopySubset">复制子集命令</button>
          </div>
          <div class="hint" style="margin-top:8px">位图字体会把“检查文本”里的去重字符按当前字号排成 PNG 图集，并生成 BMFont 文本格式。中文字体子集化需要本机安装 Python fonttools：复制子集命令并在终端运行即可把几 MB 的字体裁到只含用到的字。</div>
          <div class="out" id="ftFntOut" style="margin-top:8px;min-height:42px">还没有导出。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">字体信息 <small>FONT INFO</small></div>
        <div class="tpanel-b"><div class="out" id="ftInfo" style="min-height:54px">未加载字体文件。</div></div>
      </div>
    </div>
  </div>`;

  // 已加载字体时只用该字体本身渲染（不带系统回退），否则缺字会被系统字体补上，无法与 .notdef 比对
  function fontCss(size) { return size + 'px ' + (fontName ? '"' + fontName + '"' : '"Microsoft YaHei","PingFang SC",sans-serif'); }
  function glyphHash(ch, size) {
    var W = Math.ceil(size * 1.8) + 8, H = Math.ceil(size * 1.9) + 8;
    cv.width = W; cv.height = H; g.clearRect(0, 0, W, H);
    g.font = fontCss(size); g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
    g.fillText(ch, 4, Math.ceil(size * 1.35));
    var d = g.getImageData(0, 0, W, H).data, h = 2166136261 >>> 0, ink = 0;
    for (var i = 0; i < d.length; i += 4) { if (d[i + 3] > 24) { ink++; h ^= i + (d[i + 3] > 128 ? 1 : 0); h = Math.imul(h, 16777619); } }
    return { hash: h >>> 0, ink: ink };
  }
  function computeRef(size) {
    if (!fontName) { refHash = null; refInk = false; return; }
    var r = glyphHash('\u{10FFFF}', size);
    refHash = r.hash; refInk = r.ink > 0;
  }
  function uniqueChars(text) {
    var seen = {}, out = [];
    Array.from(String(text || '')).forEach(function (ch) {
      if (ch === '\n' || ch === '\r' || ch === '\t') return;
      if (!seen[ch]) { seen[ch] = 1; out.push(ch); }
    });
    return out;
  }
  function hex4(ch) { var cp = ch.codePointAt(0); return 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'); }
  function analyze() {
    var text = $('#ftText').value, size = Math.max(8, Math.min(120, parseInt($('#ftSize').value, 10) || 32)), mul = Math.max(0.8, Math.min(2.5, parseFloat($('#ftLineMul').value) || 1.25));
    uniqChars = uniqueChars(text); missingSet = {}; missingChars = [];
    computeRef(size);
    if (fontName && coverage && coverage.ok) {
      uniqChars.forEach(function (ch) {
        if (/\s/.test(ch)) return;
        if (!coverage.set.has(ch.codePointAt(0))) { missingSet[ch] = 1; missingChars.push(ch); }
      });
    } else if (fontName && refInk) {
      uniqChars.forEach(function (ch) {
        if (/\s/.test(ch)) return;
        var r = glyphHash(ch, size);
        if (r.hash === refHash) { missingSet[ch] = 1; missingChars.push(ch); }
      });
    } else if (fontName) {
      $('#ftPreviewHint').textContent = '无法读取该字体的字符表（cmap），无法自动判断缺字；仍可正常预览与导出位图字体。';
    }
    // 度量
    g.font = fontCss(size);
    var m = g.measureText('星Ag');
    var asc = m.actualBoundingBoxAscent != null ? Math.ceil(m.actualBoundingBoxAscent) : Math.round(size * 0.8);
    var desc = m.actualBoundingBoxDescent != null ? Math.ceil(m.actualBoundingBoxDescent) : Math.round(size * 0.25);
    var lineH = Math.round(size * mul);
    $('#ftTotal').textContent = uniqChars.length;
    $('#ftMissingN').textContent = missingChars.length;
    $('#ftAscent').textContent = fontName ? asc + ' / ' + desc : '—';
    $('#ftLineH').textContent = lineH + ' px';
    $('#ftLineHint').textContent = '字号 ' + size + 'px × 行高倍数 ' + mul + ' = ' + lineH + 'px；字体实际字形上伸 ' + asc + 'px、下伸 ' + desc + 'px（加 2px 行间距约 ' + (asc + desc + 2) + 'px）。';
    $('#ftMissPill').textContent = !fontName ? '未加载字体' : missingChars.length ? '缺 ' + missingChars.length + ' 字' : '无缺字';
    if (!fontName) {
      $('#ftMissingOut').innerHTML = '<span style="color:var(--sub)">还没有加载字体文件。选择 TTF / OTF / WOFF 后再检查缺字。</span>';
    } else if (!refInk && !(coverage && coverage.ok)) {
      $('#ftMissingOut').innerHTML = '<span style="color:var(--sub)">无法自动判断缺字：该字体没有可见的缺字符号，或字符表格式不受支持（如 WOFF2）。可以先复制文本到系统字体里目视检查。</span>';
    } else if (!text.trim()) {
      $('#ftMissingOut').innerHTML = '<span style="color:var(--sub)">文本为空。输入要检查的文本，或点“载入示例文本”。</span>';
    } else if (!missingChars.length) {
      $('#ftMissingOut').innerHTML = '<span style="color:var(--ok,#3cb371)">全部 ' + uniqChars.length + ' 个去重字符在字体里都有字形，没有缺字。</span>';
    } else {
      $('#ftMissingOut').innerHTML = '<b style="color:var(--danger,#e05d5d)">缺少 ' + missingChars.length + ' 个字符：</b><div style="margin-top:6px;line-height:1.8">' + missingChars.map(function (ch) { return '<span style="display:inline-block;margin:2px 4px 2px 0;padding:2px 6px;border:1px solid var(--line2);border-radius:4px;background:var(--field)"><b style="color:#e05d5d">' + GK.esc(ch) + '</b> <small class="mono" style="color:var(--dim)">' + hex4(ch) + '</small></span>'; }).join('') + '</div>';
    }
    drawPreview(text, size, mul, asc, desc, lineH);
    var html = '';
    if (!text) html = '<span style="color:var(--dim);font-size:13px">输入文本后显示实际效果；缺字会显示为红色虚线框。</span>';
    else Array.from(text).forEach(function (ch) {
      if (ch === '\n') { html += '<br>'; return; }
      html += missingSet[ch] ? '<span style="color:#e05d5d;border-bottom:2px dashed #e05d5d;padding:0 1px" title="缺字 ' + hex4(ch) + '">□</span>' : GK.esc(ch);
    });
    var hp = $('#ftHtmlPreview'); hp.innerHTML = html; hp.style.fontFamily = (fontName ? '"' + fontName + '", ' : '') + '"Microsoft YaHei","PingFang SC",sans-serif';
    $('#ftMetric').textContent = uniqChars.length + ' 字符 · ' + (missingChars.length ? missingChars.length + ' 缺字' : '无缺字');
  }
  function drawPreview(text, size, mul, asc, desc, lineH) {
    var canvas = $('#ftCv'), wrap = canvas.parentElement, maxW = Math.max(320, Math.min(820, wrap.clientWidth - 22));
    var dpr = window.devicePixelRatio || 1, padX = 12, padTop = 14;
    g.font = fontCss(size);
    var lines = [], cur = '';
    var srcLines = String(text || '').split('\n');
    srcLines.forEach(function (para) {
      if (!para) { lines.push(''); return; }
      cur = '';
      Array.from(para).forEach(function (ch) {
        if (cur && g.measureText(cur + ch).width > maxW - padX * 2) { lines.push(cur); cur = ch; }
        else cur += ch;
      });
      lines.push(cur);
    });
    if (!text) lines = ['（输入文本后在这里预览）'];
    if (lines.length > 26) lines = lines.slice(0, 26);
    var H = padTop + lines.length * lineH + padTop + 4, W = maxW;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    var c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cs = getComputedStyle(root), bg = (cs.getPropertyValue('--field') || '#111').trim(), sub = (cs.getPropertyValue('--sub') || '#889').trim(), acc = (cs.getPropertyValue('--accent') || '#e80').trim();
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.font = fontCss(size); c.textBaseline = 'alphabetic';
    lines.forEach(function (ln, i) {
      var base = padTop + asc + i * lineH;
      // 基线与度量参考线
      c.strokeStyle = 'rgba(94,166,242,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(padX, base + 0.5); c.lineTo(W - padX, base + 0.5); c.stroke();
      c.strokeStyle = 'rgba(128,128,128,.35)'; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(padX, base - asc + 0.5); c.lineTo(W - padX, base - asc + 0.5); c.moveTo(padX, base + desc + 0.5); c.lineTo(W - padX, base + desc + 0.5); c.stroke(); c.setLineDash([]);
      var x = padX;
      Array.from(ln).forEach(function (ch) {
        var w = c.measureText(ch).width;
        if (missingSet[ch]) {
          c.strokeStyle = '#e05d5d'; c.lineWidth = 1.5; c.setLineDash([3, 2]);
          c.strokeRect(x + 1, base - asc, Math.max(w - 2, size * 0.55), asc + desc); c.setLineDash([]);
          c.fillStyle = 'rgba(224,93,93,.22)'; c.fillRect(x + 1, base - asc, Math.max(w - 2, size * 0.55), asc + desc);
        }
        c.fillStyle = (cs.getPropertyValue('--text') || '#ddd').trim();
        c.fillText(ch, x, base + (ch === '（' && !fontName ? 0 : 0)); x += w;
      });
    });
  }
  function loadFont(file) {
    if (fontFace && document.fonts && document.fonts.delete) { try { document.fonts.delete(fontFace); } catch (e) {} }
    coverage = null;
    GK.readFile(file, 'buffer').then(function (buf) {
      var fam = 'GKFont_' + Date.now();
      var ff = new FontFace(fam, buf);
      return Promise.all([parseCoverage(buf), ff.load()]).then(function (res) {
        var cov = res[0], loaded = res[1];
        document.fonts.add(loaded); fontFace = loaded; fontName = fam; fontLabel = file.name; coverage = cov;
        $('#ftFontPill').textContent = file.name + ' · ' + (loaded.status || 'loaded') + (cov.ok ? ' · ' + cov.count + ' 字符' : '');
        $('#ftInfo').innerHTML = '<b>' + GK.esc(file.name) + '</b>（' + GK.bytes(file.size) + '）已加载为本机字体。' + (cov.ok
          ? '已读取字符表 cmap，覆盖 <b>' + cov.count + '</b> 个码位，可精确检查缺字、实时预览与导出 BMFont。'
          : '未能自动读取字符表：' + GK.esc(cov.reason) + '。仍可预览与导出位图字体。');
        $('#ftPreviewHint').textContent = cov.ok ? '蓝色实线 = 基线，灰色虚线 = 字形的上伸 / 下伸边界；红色虚框表示字符表里没有的缺字。' : '蓝色实线 = 基线，灰色虚线 = 字形的上伸 / 下伸边界；该字体无法解析字符表，缺字可能检测不到。';
        analyze(); GK.toast('字体已加载：' + file.name);
      });
    }).catch(function (e) { console.error(e); GK.toast('字体加载失败：' + (e && e.message ? e.message : '文件格式不支持'), 'err'); });
  }
  function exportFnt() {
    if (!fontName) { GK.toast('请先上传字体文件', 'err'); return; }
    var text = $('#ftText').value;
    if (!text.trim()) { GK.toast('请先输入检查文本（决定位图字体包含哪些字）', 'err'); return; }
    var size = Math.max(8, Math.min(120, parseInt($('#ftSize').value, 10) || 32)), mul = Math.max(0.8, Math.min(2.5, parseFloat($('#ftLineMul').value) || 1.25));
    var maxW = parseInt($('#ftAtlasW').value, 10) || 512, pad = Math.max(0, parseInt($('#ftPad').value, 10) || 0);
    var chars = uniqueChars(text).slice(0, 4000);
    if (!chars.length) { GK.toast('没有可导出的字符', 'err'); return; }
    g.font = fontCss(size);
    var asc = Math.ceil(g.measureText('星Ag').actualBoundingBoxAscent || size * 0.8), desc = Math.ceil(g.measureText('星Ag').actualBoundingBoxDescent || size * 0.25);
    var lineH = Math.max(Math.round(size * mul), asc + desc + 2);
    var items = chars.map(function (ch) {
      var w = Math.max(ch === ' ' ? Math.ceil(size * 0.3) : 1, Math.ceil(g.measureText(ch).width));
      return { ch: ch, w: w + pad * 2, h: lineH + pad * 2, adv: w };
    });
    // 货架排版
    var x = 0, y = 0, rowH = 0, usedW = 0;
    items.forEach(function (it) {
      if (x > 0 && x + it.w > maxW) { x = 0; y += rowH; rowH = 0; }
      if (it.w > maxW) throw new Error('字符过宽，超出图集宽度');
      it.x = x; it.y = y; x += it.w; rowH = Math.max(rowH, it.h); usedW = Math.max(usedW, x);
    });
    var usedH = y + rowH;
    var atlas = document.createElement('canvas'); atlas.width = maxW; atlas.height = Math.max(1, usedH);
    var ag = atlas.getContext('2d'); ag.font = fontCss(size); ag.textBaseline = 'alphabetic'; ag.fillStyle = '#ffffff';
    items.forEach(function (it) {
      ag.fillText(it.ch, it.x + pad, it.y + pad + asc + Math.max(0, Math.floor((lineH - asc - desc) / 2)));
    });
    var fnt = ['info face="' + fontLabel.replace(/"/g, '') + '" size=' + size + ' bold=0 italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=' + pad + ',' + pad + ' outline=0',
      'common lineHeight=' + (lineH + pad * 2) + ' base=' + (asc + pad) + ' scaleW=' + maxW + ' scaleH=' + Math.max(1, usedH) + ' pages=1 packed=0 alphaChnl=0 redChnl=4 greenChnl=4 blueChnl=4',
      'page id=0 file="' + (fontLabel.replace(/\.[^.]+$/, '') || 'font') + '-atlas.png"',
      'chars count=' + items.length];
    items.forEach(function (it, i) {
      fnt.push('char id=' + it.ch.codePointAt(0) + ' x=' + (it.x + pad) + ' y=' + (it.y + pad) + ' width=' + it.adv + ' height=' + lineH + ' xoffset=0 yoffset=' + (asc - asc) + ' xadvance=' + it.adv + ' page=0 chnl=15');
    });
    var base = (fontLabel.replace(/\.[^.]+$/, '') || 'font') + '-bitmap';
    GK.download(base + '.fnt', fnt.join('\n'), 'text/plain;charset=utf-8');
    atlas.toBlob(function (blob) { GK.download(base + '-atlas.png', blob, 'image/png'); }, 'image/png');
    $('#ftFntOut').innerHTML = '已导出 <b>' + items.length + '</b> 个字符：<code style="font-family:var(--mono)">' + GK.esc(base) + '.fnt</code> + <code style="font-family:var(--mono)">' + GK.esc(base) + '-atlas.png</code>（图集 ' + maxW + '×' + Math.max(1, usedH) + 'px，行高 ' + lineH + 'px，base ' + asc + 'px）。';
    if (chars.length < uniqueChars(text).length) GK.toast('文本超过 4000 个去重字符，已截取前 4000 个');
  }
  // 事件
  $('#ftFile').onchange = function () { var f = this.files && this.files[0]; this.value = ''; if (f) loadFont(f); };
  var refresh = function () { analyze(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); };
  var deb = GK.debounce(refresh, 180);
  $('#ftText').addEventListener('input', deb); $('#ftSize').addEventListener('input', deb); $('#ftLineMul').addEventListener('input', deb);
  $('#ftSample').onclick = function () {
    $('#ftText').value = '星原村村长：准备好了吗？\n暗渊狼在村子北边游荡，带上暮铁剑和 3 个暗影水晶再出发。\nHP +100，攻击力 +25，拾取物品 [E]，打开背包 [Tab]。\nABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 ！？，。：；（）【】…—';
    analyze(); if (typeof ctx.touchState === 'function') ctx.touchState();
  };
  $('#ftClear').onclick = function () { $('#ftText').value = ''; analyze(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#ftCopyChars').onclick = function () { if (!uniqChars.length) { GK.toast('字符集为空'); return; } GK.copy(uniqChars.join('')); };
  $('#ftDlChars').onclick = function () {
    if (!uniqChars.length) { GK.toast('字符集为空'); return; }
    GK.download('font-charset.txt', uniqChars.join(''), 'text/plain;charset=utf-8');
    var cp = uniqChars.map(function (ch) { return ch.codePointAt(0); });
    GK.download('font-charset.json', JSON.stringify({ font: fontLabel || 'system', fontSize: parseInt($('#ftSize').value, 10) || 32, count: uniqChars.length, chars: uniqChars.join(''), codePoints: cp }, null, 2), 'application/json;charset=utf-8');
  };
  $('#ftExportFnt').onclick = function () { try { exportFnt(); } catch (e) { console.error(e); GK.toast('位图字体导出失败：' + e.message, 'err'); } };
  $('#ftCopySubset').onclick = function () {
    if (!uniqChars.length) { GK.toast('请先输入文本'); return; }
    var cmd = 'pyftsubset input.ttf --text-file=font-charset.txt --output-file=subset.ttf --layout-features="*" --glyph-names --symbol-cmap --legacy-cmap --notdef-glyph --notdef-outline --recommended-glyphs';
    GK.copy(cmd); $('#ftFntOut').innerHTML = '已复制子集命令（需要先下载字符清单为 <code>font-charset.txt</code>，并在本机安装 Python 与 <code>pip install fonttools</code>）：<br><code style="font-family:var(--mono);font-size:10.5px;word-break:break-all">' + GK.esc(cmd) + '</code>';
  };
  window.addEventListener('resize', GK.debounce(function () { analyze(); }, 150));
  ctx.onTheme(function () { analyze(); });
  ctx.onCleanup(function () { if (fontFace && document.fonts && document.fonts.delete) { try { document.fonts.delete(fontFace); } catch (e) {} } });
  analyze();
});