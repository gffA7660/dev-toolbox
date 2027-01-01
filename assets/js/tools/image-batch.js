/* 批量图片 / 图标处理：多尺寸 PNG、多合一 .ico、商店素材裁剪、SVG 多倍图、WebP 体积对比 */
GK.registerTool('image-batch', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var ICON_SIZES = [16, 32, 48, 64, 128, 256, 512], ICO_SIZES = [16, 32, 48, 64, 128, 256];
  var SPECS = {
    steam_capsule: { w: 616, h: 353, label: 'Steam 胶囊 616×353' },
    steam_small: { w: 460, h: 215, label: 'Steam 小胶囊 460×215' },
    itch_cover: { w: 630, h: 500, label: 'itch 封面 630×500' },
    mobile_portrait: { w: 1080, h: 1920, label: '手机竖屏 1080×1920' },
    mobile_landscape: { w: 1920, h: 1080, label: '横屏 1920×1080' }
  };
  root.innerHTML = `
  <style>
    #ibDrop { border: 1.5px dashed var(--line2); border-radius: 8px; padding: 18px 14px; text-align: center; cursor: pointer; color: var(--sub); font-size: 12.5px; line-height: 1.8; background: var(--field2); transition: border-color .15s, background .15s; }
    #ibDrop:hover, #ibDrop.over { border-color: var(--accent); background: var(--accent-soft, rgba(242,97,26,.08)); color: var(--text); }
    #ibDrop b { color: var(--text); }
    #ibSourceList table { width: 100%; }
    .ib-file { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border: 1px solid var(--line); border-radius: 6px; margin-top: 5px; font-size: 11.5px; cursor: pointer; background: var(--field); }
    .ib-file.on { border-color: var(--accent); }
    .ib-file .nm { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ib-file .rm { color: var(--sub); padding: 0 4px; border: none; background: none; cursor: pointer; font-size: 14px; }
    .ib-file .rm:hover { color: #c0392b; }
    .ib-sizes label { display: inline-flex; align-items: center; gap: 4px; margin: 0 9px 5px 0; font-size: 12px; color: var(--sub); cursor: pointer; }
  </style>
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">源图片 <small>SOURCE IMAGES</small><span class="ph-r"><span class="pill" id="ibCount">0 张</span></span></div>
        <div class="tpanel-b">
          <div id="ibDrop"><b>点击选择图片</b>，或把 PNG / JPG / WebP / SVG 拖到这里<br><span style="font-size:11.5px">可一次选多张；所有处理都在本机浏览器完成，不会上传。</span><input type="file" id="ibFiles" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon,.svg,.png,.jpg,.jpeg,.webp,.ico" style="display:none"></div>
          <div id="ibSourceList"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">处理结果 <small>OUTPUT FILES</small><span class="ph-r"><span class="pill" id="ibPill">等待选择图片</span></span></div>
        <div class="tpanel-b">
          <div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">
            <div class="canvas-box checker" style="width:190px;flex:none;padding:4px"><canvas id="ibPreview" width="180" height="130" style="display:block;width:100%;height:112px;object-fit:contain"></canvas></div>
            <div class="hint" id="ibHint" style="flex:1;min-width:180px">载入图片后点右侧“开始批量处理”。图标输出为透明底 PNG；.ico 内含 16 / 32 / 48 / 64 / 128 / 256 六个尺寸；商店素材按所选方式裁剪或留边。</div>
          </div>
          <div class="tbl-wrap" style="margin-top:8px;max-height:270px"><table class="tbl"><thead><tr><th>输出文件</th><th>类型</th><th class="num">尺寸</th><th class="num">大小</th><th style="width:64px">下载</th></tr></thead><tbody id="ibOutBody"><tr><td colspan="5" style="color:var(--dim)">还没有输出</td></tr></tbody></table></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">WebP 体积对比 <small>WEBP SIZE</small><span class="ph-r"><span class="hint" id="ibWebpSave"></span></span></div>
        <div class="tpanel-b">
          <div class="canvas-box"><canvas id="ibChart" width="760" height="170"></canvas></div>
          <div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>图片</th><th class="num">尺寸</th><th class="num">原图</th><th class="num">WebP</th><th class="num">节省</th></tr></thead><tbody id="ibWebpBody"><tr><td colspan="5" style="color:var(--dim)">处理后会在这里对比原图与 WebP 体积</td></tr></tbody></table></div>
        </div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">输出规格 <small>SPECS</small></div>
        <div class="tpanel-b">
          <div class="f"><span>图标 PNG 尺寸 <em>透明底、居中裁成正方形</em></span><div class="ib-sizes" id="ibSizes">${ICON_SIZES.map(function (s) { return '<label><input type="checkbox" name="ibSize" value="' + s + '" checked>' + s + '</label>'; }).join('')}</div></div>
          <label class="chk" style="margin-top:4px"><input type="checkbox" id="ibIco" checked>生成 Windows .ico（16 / 32 / 48 / 64 / 128 / 256 多合一）</label>
          <label class="chk" style="margin-top:2px"><input type="checkbox" id="ibSvgMulti" checked>SVG 额外输出 @1x / @2x / @3x / @4x 倍图</label>
          <div class="f" style="margin-top:9px"><span>商店 / 平台素材规格 <em>按比例适配，不拉伸</em></span>
            <div class="ib-sizes" id="ibSpecs">${Object.keys(SPECS).map(function (k, i) { return '<label><input type="checkbox" name="ibSpec" value="' + k + '"' + (i < 3 ? ' checked' : '') + '>' + SPECS[k].label + '</label>'; }).join('')}</div>
          </div>
          <div class="g2" style="margin-top:6px">
            <label class="f"><span>适配方式</span><select id="ibFit"><option value="cover">cover：居中裁剪铺满</option><option value="contain">contain：完整保留并留边</option></select></label>
            <label class="f"><span>留边底色 <em>仅 contain 生效</em></span><input type="color" id="ibBg" value="#000000" style="height:32px;padding:2px"></label>
          </div>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>WebP 质量 <em>1–100</em></span><input type="number" id="ibQuality" value="85" min="1" max="100" step="1"></label>
            <label class="f"><span>单次最多图片</span><input type="text" value="20 张（建议）" disabled></label>
          </div>
          <div class="btn-group" style="margin-top:10px">
            <button class="btn primary" id="ibRun">开始批量处理</button>
            <button class="btn" id="ibDlAll" disabled>打包下载 ZIP</button>
            <button class="btn ghost" id="ibCsv" disabled>体积对比 CSV</button>
            <button class="btn ghost" id="ibClear">清空</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">批量处理说明 <small>NOTES</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">一次选图，按勾选清单批量出全套资源</p>
          <ul>
            <li><b>应用图标：</b>输出 16–512 的透明底 PNG，再打成一个标准多尺寸 <code>.ico</code>，可直接给 Windows 快捷方式 / 程序图标使用。</li>
            <li><b>商店素材：</b>Steam 胶囊、itch 封面、手机截图按固定分辨率输出；cover 会居中裁掉多余部分，contain 保留整张图并补底色。</li>
            <li><b>SVG 倍图：</b>矢量图按画布尺寸输出 1x–4x PNG，适合做高清图标和界面切图。</li>
            <li><b>WebP 对比：</b>用当前质量把每张图重新编码成 WebP，并列出原图与 WebP 的字节数和节省比例。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  var srcs = [], outList = [], webps = [], selectedSrc = -1, running = false;
  function fmtBytes(n) { if (!isFinite(n)) return '—'; if (n < 1024) return n + ' B'; if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'; return (n / 1024 / 1024).toFixed(2) + ' MB'; }
  function toBlobP(canvas, type, q) { return new Promise(function (resolve) { canvas.toBlob(function (b) { resolve(b); }, type, q); }); }
  function baseName(n) { return n.replace(/\.[^.]+$/, ''); }
  function clampNum(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function readSvgSize(text) {
    var wm = text.match(/\bwidth\s*=\s*["']?\s*([\d.]+)/i), hm = text.match(/\bheight\s*=\s*["']?\s*([\d.]+)/i);
    if (wm && hm && parseFloat(wm[1]) > 0 && parseFloat(hm[1]) > 0) return { w: Math.round(parseFloat(wm[1])), h: Math.round(parseFloat(hm[1])) };
    var vb = text.match(/viewBox\s*=\s*["']\s*[-.\d]+\s+[-.\d]+\s+([\d.]+)\s+([\d.]+)/i);
    if (vb) return { w: Math.round(parseFloat(vb[1])), h: Math.round(parseFloat(vb[2])) };
    return { w: 256, h: 256 };
  }
  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) { return /\.(png|jpe?g|webp|gif|svg|bmp|ico)$/i.test(f.name) || /^image\//.test(f.type || ''); });
    if (!files.length) { GK.toast('没有可处理的图片文件', 'err'); return; }
    var jobs = files.slice(0, 20).map(function (f) {
      var rec = { name: f.name, size: f.size, type: f.type || '', url: URL.createObjectURL(f), img: new Image(), width: 0, height: 0, isSvg: /\.svg$/i.test(f.name) || f.type === 'image/svg+xml', loaded: false, error: false };
      srcs.push(rec);
      return finishLoad(rec, f);
    });
    $n('ibPill').textContent = '正在读取图片…';
    Promise.all(jobs).then(function () {
      var bad = srcs.filter(function (r) { return r.error; });
      renderSources(); renderPreview();
      $n('ibPill').textContent = srcs.length ? srcs.length + ' 张已载入' : '等待选择图片';
      if (srcs.length) { runBatch(); } else if (bad.length) GK.toast('图片无法解码，换一张试试', 'err');
      ctx.touchState();
    });
  }
  function finishLoad(rec, f) {
    return new Promise(function (resolve) {
      function done() { resolve(rec); }
      rec.img.onload = function () {
        var nw = rec.img.naturalWidth || rec.img.width || 0, nh = rec.img.naturalHeight || rec.img.height || 0;
        if ((!nw || !nh) && rec.isSvg) {
          f.text().then(function (t) { var s = readSvgSize(t); rec.width = s.w; rec.height = s.h; rec.loaded = true; rec.img.width = s.w; rec.img.height = s.h; done(); }).catch(function () { rec.width = 256; rec.height = 256; rec.loaded = true; done(); });
          return;
        }
        if (nw > 0 && nh > 0) { rec.width = nw; rec.height = nh; rec.loaded = true; }
        else rec.error = true;
        done();
      };
      rec.img.onerror = function () {
        if (rec.isSvg) {
          // Some headless / file modes reject SVG without explicit size; read size and retry with explicit width/height is complex -> mark error
        }
        rec.error = true; done();
      };
      rec.img.src = rec.url;
      if (rec.isSvg && f.text) {
        f.text().then(function (t) { rec._svg = readSvgSize(t); }).catch(function () {});
      }
    });
  }
  function renderSources() {
    $n('ibCount').textContent = srcs.length + ' 张';
    if (!srcs.length) { $n('ibSourceList').innerHTML = ''; return; }
    $n('ibSourceList').innerHTML = srcs.map(function (r, i) {
      return '<div class="ib-file' + (i === selectedSrc ? ' on' : '') + '" data-src="' + i + '">' +
        '<span class="nm"><b>' + GK.esc(r.name) + '</b>' + (r.loaded ? ' · ' + r.width + '×' + r.height : (r.error ? ' · 无法读取' : ' · 读取中…')) + ' · ' + fmtBytes(r.size) + (r.isSvg ? ' · SVG' : '') + '</span>' +
        '<button class="rm" data-rmsrc="' + i + '" title="移除">×</button></div>';
    }).join('');
    // selected index valid
    if (selectedSrc >= srcs.length) selectedSrc = srcs.length - 1;
    renderPreview();
  }
  function renderPreview() {
    var cv = $n('ibPreview'), c2 = cv.getContext('2d'), r = srcs[selectedSrc];
    c2.clearRect(0, 0, cv.width, cv.height);
    if (!r || !r.loaded) return;
    var sw = r.width, sh = r.height, sc = Math.min(cv.width / sw, cv.height / sh);
    c2.drawImage(r.img, (cv.width - sw * sc) / 2, (cv.height - sh * sc) / 2, sw * sc, sh * sc);
  }
  function drawFit(canvas, rec, W, H, mode, bg) {
    canvas.width = W; canvas.height = H;
    var c2 = canvas.getContext('2d');
    c2.clearRect(0, 0, W, H);
    if (mode === 'contain' && bg) { c2.fillStyle = bg; c2.fillRect(0, 0, W, H); }
    var sw = rec.width, sh = rec.height;
    var sc = mode === 'cover' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh);
    var dw = sw * sc, dh = sh * sc;
    c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
    try { c2.drawImage(rec.img, (W - dw) / 2, (H - dh) / 2, dw, dh); } catch (_) {}
  }
  function buildIco(entries) {
    var total = 6 + 16 * entries.length;
    entries.forEach(function (e) { total += e.bytes.length; });
    var out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint16(0, 0, true); dv.setUint16(2, 1, true); dv.setUint16(4, entries.length, true);
    var off = 6 + 16 * entries.length;
    entries.forEach(function (e, i) {
      var p = 6 + i * 16;
      out[p] = e.size >= 256 ? 0 : e.size; out[p + 1] = e.size >= 256 ? 0 : e.size; out[p + 2] = 0; out[p + 3] = 0;
      dv.setUint16(p + 4, 1, true); dv.setUint16(p + 6, 32, true); dv.setUint32(p + 8, e.bytes.length, true); dv.setUint32(p + 12, off, true);
      out.set(e.bytes, off); off += e.bytes.length;
    });
    return out;
  }
  function pushOut(name, kind, w, h, bytes, mime) { outList.push({ name: name, kind: kind, w: w, h: h, size: bytes.length, u8: bytes, mime: mime }); }
  function selectedSizes() { return Array.prototype.slice.call(root.querySelectorAll('input[name="ibSize"]:checked')).map(function (x) { return parseInt(x.value, 10); }).sort(function (a, b) { return a - b; }); }
  function selectedSpecs() { return Array.prototype.slice.call(root.querySelectorAll('input[name="ibSpec"]:checked')).map(function (x) { return x.value; }); }
  async function runBatch() {
    if (running) return;
    var loaded = srcs.filter(function (r) { return r.loaded; });
    if (!loaded.length) { GK.toast('先选择至少一张能读取的图片', 'err'); return; }
    running = true;
    $n('ibRun').disabled = true; $n('ibPill').textContent = '正在处理…';
    outList = []; webps = [];
    var canvas = document.createElement('canvas');
    var sizes = selectedSizes(), specs = selectedSpecs(), doIco = $n('ibIco').checked, doSvgMulti = $n('ibSvgMulti').checked;
    var fit = $n('ibFit').value, bg = $n('ibBg').value || '#000000', q = clampNum(parseInt($n('ibQuality').value, 10) || 85, 1, 100) / 100;
    try {
      for (var ri = 0; ri < loaded.length; ri++) {
        var rec = loaded[ri], base = baseName(rec.name);
        // 1) SVG 多倍图
        if (rec.isSvg && doSvgMulti) {
          for (var sc = 1; sc <= 4; sc++) {
            var sw = clampNum(Math.round(rec.width * sc), 1, 4096), sh = clampNum(Math.round(rec.height * sc), 1, 4096);
            canvas.width = sw; canvas.height = sh;
            var cx = canvas.getContext('2d'); cx.clearRect(0, 0, sw, sh); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
            var ss = Math.min(sw / rec.width, sh / rec.height);
            try { cx.drawImage(rec.img, (sw - rec.width * ss) / 2, (sh - rec.height * ss) / 2, rec.width * ss, rec.height * ss); } catch (_) {}
            var sb = await toBlobP(canvas, 'image/png'); if (!sb) continue;
            pushOut(base + '@' + sc + 'x.png', 'SVG ' + sc + 'x', sw, sh, new Uint8Array(await sb.arrayBuffer()), 'image/png');
          }
        }
        // 2) 图标 PNG
        for (var si = 0; si < sizes.length; si++) {
          var s = sizes[si];
          drawFit(canvas, rec, s, s, 'cover', null);
          var ib = await toBlobP(canvas, 'image/png'); if (!ib) continue;
          pushOut(base + '-' + s + '.png', '图标 PNG', s, s, new Uint8Array(await ib.arrayBuffer()), 'image/png');
        }
        // 3) 多合一 ICO
        if (doIco) {
          var entries = [];
          for (var ii = 0; ii < ICO_SIZES.length; ii++) {
            var isz = ICO_SIZES[ii];
            drawFit(canvas, rec, isz, isz, 'cover', null);
            var eb = await toBlobP(canvas, 'image/png'); if (!eb) continue;
            entries.push({ size: isz, bytes: new Uint8Array(await eb.arrayBuffer()) });
          }
          if (entries.length) pushOut(base + '.ico', '多尺寸 ICO', 256, 256, buildIco(entries), 'image/x-icon');
        }
        // 4) 商店 / 平台素材规格
        for (var pi = 0; pi < specs.length; pi++) {
          var sp = SPECS[specs[pi]]; if (!sp) continue;
          drawFit(canvas, rec, sp.w, sp.h, fit, bg);
          var pb = await toBlobP(canvas, 'image/png'); if (!pb) continue;
          pushOut(base + '-' + specs[pi] + '-' + sp.w + 'x' + sp.h + '.png', '规格裁剪', sp.w, sp.h, new Uint8Array(await pb.arrayBuffer()), 'image/png');
        }
        // 5) WebP 对比
        var wSc = Math.min(1, 4096 / Math.max(rec.width, rec.height));
        var ww = Math.max(1, Math.round(rec.width * wSc)), wh = Math.max(1, Math.round(rec.height * wSc));
        drawFit(canvas, rec, ww, wh, 'contain', null);
        var wb = await new Promise(function (resolve) { canvas.toBlob(function (b) { resolve(b); }, 'image/webp', q); });
        if (wb && /webp/i.test(wb.type || '')) {
          webps.push({ name: rec.name, w: ww, h: wh, orig: rec.size, webp: wb.size, blob: wb });
        } else {
          webps.push({ name: rec.name, w: ww, h: wh, orig: rec.size, webp: 0, blob: null, unsupported: true });
        }
      }
      renderOutputs(); renderWebps(); renderPreview();
      $n('ibPill').textContent = '完成 · ' + outList.length + ' 个输出文件';
      $n('ibDlAll').disabled = !outList.length; $n('ibCsv').disabled = !webps.length;
      $n('ibHint').textContent = '已处理 ' + loaded.length + ' 张源图，生成 ' + outList.length + ' 个文件' + (webps.length ? '，并完成 WebP 体积对比' : '') + '。点每行“下载”单独保存，或点“打包下载 ZIP”一次拿走。';
      ctx.touchState({ undo: false });
    } catch (err) {
      $n('ibPill').textContent = '处理出错';
      GK.toast('处理失败：' + (err && err.message ? err.message : err), 'err');
    }
    running = false; $n('ibRun').disabled = false;
  }
  function renderOutputs() {
    if (!outList.length) { $n('ibOutBody').innerHTML = '<tr><td colspan="5" style="color:var(--dim)">还没有输出</td></tr>'; return; }
    $n('ibOutBody').innerHTML = outList.map(function (o, i) {
      var pill = o.kind === '多尺寸 ICO' ? 'ok' : '';
      return '<tr><td style="font-size:11.5px;word-break:break-all"><b class="mono">' + GK.esc(o.name) + '</b></td><td><span class="pill ' + pill + '" style="font-size:10px">' + GK.esc(o.kind) + '</span></td><td class="num mono">' + o.w + '×' + o.h + '</td><td class="num mono">' + fmtBytes(o.size) + '</td><td><button class="btn xs ghost" data-out="' + i + '">下载</button></td></tr>';
    }).join('');
  }
  function renderWebps() {
    if (!webps.length) { $n('ibWebpBody').innerHTML = '<tr><td colspan="5" style="color:var(--dim)">处理后会在这里对比原图与 WebP 体积</td></tr>'; $n('ibWebpSave').textContent = ''; drawWebpChart(); return; }
    var totO = 0, totW = 0;
    $n('ibWebpBody').innerHTML = webps.map(function (w) {
      if (w.unsupported) return '<tr><td>' + GK.esc(w.name) + '</td><td class="num mono">' + w.w + '×' + w.h + '</td><td class="num mono">' + fmtBytes(w.orig) + '</td><td colspan="2" style="color:#c0392b">当前浏览器不支持 WebP 编码</td></tr>';
      totO += w.orig; totW += w.webp;
      var pct = w.orig ? (1 - w.webp / w.orig) * 100 : 0;
      return '<tr><td style="font-size:11.5px">' + GK.esc(w.name) + '</td><td class="num mono">' + w.w + '×' + w.h + '</td><td class="num mono">' + fmtBytes(w.orig) + '</td><td class="num mono"><b>' + fmtBytes(w.webp) + '</b></td><td class="num mono"><span class="pill ' + (pct >= 0 ? 'ok' : 'bad') + '">' + (pct >= 0 ? '省 ' : '增 ') + Math.abs(pct).toFixed(1) + '%</span></td></tr>';
    }).join('');
    if (totO) { var tp = (1 - totW / totO) * 100; $n('ibWebpSave').textContent = '合计 ' + fmtBytes(totO) + ' → ' + fmtBytes(totW) + '，' + (tp >= 0 ? '省 ' : '增 ') + Math.abs(tp).toFixed(1) + '%'; }
    drawWebpChart();
  }
  function drawWebpChart() {
    var cv = $n('ibChart'), c2 = cv.getContext('2d'), cs = getComputedStyle(document.documentElement), W = 760, H = 170;
    cv.width = W; cv.height = H; c2.clearRect(0, 0, W, H);
    var col = { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0' };
    c2.fillStyle = col.card; c2.fillRect(0, 0, W, H);
    var ws = webps.filter(function (w) { return !w.unsupported; });
    c2.font = '11px "Microsoft YaHei UI",sans-serif'; c2.fillStyle = col.sub;
    if (!ws.length) { c2.fillText('加载图片后显示：灰蓝 = 原图体积，橙色 = WebP 体积', 14, 88); return; }
    c2.fillText('原图 vs WebP 体积（越小越好）', 14, 17);
    // legend
    c2.fillStyle = col.blue; c2.fillRect(W - 170, 9, 10, 10); c2.fillStyle = col.sub; c2.fillText('原图', W - 156, 18);
    c2.fillStyle = col.accent; c2.fillRect(W - 110, 9, 10, 10); c2.fillStyle = col.sub; c2.fillText('WebP', W - 96, 18);
    var shown = ws.slice(0, 8), maxV = Math.max.apply(null, shown.map(function (w) { return Math.max(w.orig, w.webp); }).concat([1]));
    var padL = 16, padR = 16, baseY = H - 30, top = 34, groupW = (W - padL - padR) / shown.length;
    shown.forEach(function (w, i) {
      var gx = padL + i * groupW + 8, bw = Math.min(34, (groupW - 26) / 2);
      var h1 = (baseY - top) * w.orig / maxV, h2 = (baseY - top) * w.webp / maxV;
      c2.fillStyle = col.blue; c2.fillRect(gx, baseY - h1, bw, h1);
      c2.fillStyle = col.accent; c2.fillRect(gx + bw + 4, baseY - h2, bw, h2);
      c2.fillStyle = col.sub; c2.font = '9.5px Consolas,monospace'; c2.textAlign = 'center';
      var nm = w.name.length > 10 ? w.name.slice(0, 9) + '…' : w.name;
      c2.fillText(nm, gx + bw + 2, baseY + 13);
      c2.fillStyle = col.text; c2.fillText(fmtBytes(w.webp), gx + bw + 2, baseY + 25);
      c2.textAlign = 'left';
      if (ws.length > shown.length && i === shown.length - 1) { c2.fillStyle = col.sub; c2.fillText('…共 ' + ws.length + ' 张', W - 70, baseY + 13); }
    });
  }
  // events
  $n('ibDrop').addEventListener('click', function (e) { if (e.target.tagName !== 'INPUT') $n('ibFiles').click(); });
  $n('ibFiles').addEventListener('change', function () { addFiles(this.files); this.value = ''; });
  $n('ibDrop').addEventListener('dragover', function (e) { e.preventDefault(); this.classList.add('over'); });
  $n('ibDrop').addEventListener('dragleave', function () { this.classList.remove('over'); });
  $n('ibDrop').addEventListener('drop', function (e) { e.preventDefault(); this.classList.remove('over'); addFiles(e.dataTransfer.files); });
  $n('ibSourceList').addEventListener('click', function (e) {
    var rm = e.target.closest('[data-rmsrc]');
    if (rm) {
      e.stopPropagation();
      var i = Number(rm.getAttribute('data-rmsrc')), r = srcs[i]; if (!r) return;
      try { URL.revokeObjectURL(r.url); } catch (_) {}
      srcs.splice(i, 1);
      if (selectedSrc === i) selectedSrc = srcs.length ? 0 : -1; else if (selectedSrc > i) selectedSrc--;
      renderSources();
      if (!srcs.length) { outList = []; webps = []; renderOutputs(); renderWebps(); $n('ibDlAll').disabled = true; $n('ibCsv').disabled = true; $n('ibPill').textContent = '等待选择图片'; }
      ctx.touchState();
      return;
    }
    var f = e.target.closest('[data-src]'); if (!f) return;
    selectedSrc = Number(f.getAttribute('data-src')); renderSources();
  });
  $n('ibOutBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-out]'); if (!b) return;
    var o = outList[Number(b.getAttribute('data-out'))]; if (!o) return;
    GK.download(o.name, new Blob([o.u8], { type: o.mime || 'application/octet-stream' }), o.mime);
  });
  $n('ibRun').addEventListener('click', runBatch);
  $n('ibDlAll').addEventListener('click', function () {
    if (!outList.length) return;
    var zip = GK.zipStore(outList.map(function (o) { return { name: o.name, data: o.u8 }; }));
    GK.download('image-batch-output.zip', new Blob([zip], { type: 'application/zip' }), 'application/zip');
    GK.toast('已打包 ' + outList.length + ' 个文件');
  });
  $n('ibCsv').addEventListener('click', function () {
    var rows = [['图片', '宽', '高', '原图字节', 'WebP字节', '节省百分比']];
    webps.forEach(function (w) { rows.push([w.name, w.w, w.h, w.orig, w.unsupported ? '' : w.webp, w.unsupported ? '' : (w.orig ? ((1 - w.webp / w.orig) * 100).toFixed(2) : '0')]); });
    GK.download('webp-size-compare.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  });
  $n('ibClear').addEventListener('click', function () {
    srcs.forEach(function (r) { try { URL.revokeObjectURL(r.url); } catch (_) {} });
    srcs = []; outList = []; webps = []; selectedSrc = -1;
    renderSources(); renderOutputs(); renderWebps(); renderPreview();
    $n('ibPill').textContent = '等待选择图片'; $n('ibDlAll').disabled = true; $n('ibCsv').disabled = true;
    $n('ibHint').textContent = '载入图片后点右侧“开始批量处理”。';
    ctx.touchState();
  });
  ctx.registerState({
    full: true,
    get: function () { return { ico: $n('ibIco').checked, svgMulti: $n('ibSvgMulti').checked, fit: $n('ibFit').value, bg: $n('ibBg').value, quality: $n('ibQuality').value, sizes: selectedSizes(), specs: selectedSpecs() }; },
    set: function (v) {
      if (!v) return;
      if (typeof v.ico === 'boolean') $n('ibIco').checked = v.ico;
      if (typeof v.svgMulti === 'boolean') $n('ibSvgMulti').checked = v.svgMulti;
      if (v.fit) $n('ibFit').value = v.fit;
      if (v.bg) $n('ibBg').value = v.bg;
      if (v.quality) $n('ibQuality').value = v.quality;
      if (Array.isArray(v.sizes)) root.querySelectorAll('input[name="ibSize"]').forEach(function (x) { x.checked = v.sizes.indexOf(parseInt(x.value, 10)) >= 0; });
      if (Array.isArray(v.specs)) root.querySelectorAll('input[name="ibSpec"]').forEach(function (x) { x.checked = v.specs.indexOf(x.value) >= 0; });
    }
  });
  ctx.onCleanup(function () { srcs.forEach(function (r) { try { URL.revokeObjectURL(r.url); } catch (_) {} }); });
  ctx.onTheme(function () { drawWebpChart(); });
  renderSources(); renderOutputs(); renderWebps();
  root.__ib = { sources: function () { return srcs.map(function (r) { return { name: r.name, width: r.width, height: r.height, loaded: r.loaded }; }); }, outputs: function () { return outList.map(function (o) { return { name: o.name, kind: o.kind, w: o.w, h: o.h, size: o.size, icoMagic: o.kind === '多尺寸 ICO' ? Array.from(o.u8.slice(0, 6)) : null }; }); }, webps: function () { return webps.map(function (w) { return { name: w.name, w: w.w, h: w.h, orig: w.orig, webp: w.webp, unsupported: !!w.unsupported }; }); } };
});