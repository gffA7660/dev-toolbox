/* 精灵图集打包 + 序列帧合成：货架 / MaxRects、透明裁边、TexturePacker / Phaser JSON、GIF 导出 */
GK.registerTool('atlas-pack', function (root, ctx) {
  var imgs = [], packed = null, animTimer = null, animIdx = 0, animLast = 0, animPlaying = false, gifBusy = false;
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">图片与打包参数 <small>ATLAS PACKER</small><span class="ph-r"><span class="pill" id="atMeta">0 张图片</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="flex:0 0 auto;margin:0"><span>选择 PNG / WebP（可多选序列帧）</span><input type="file" id="atFiles" accept="image/png,image/webp,image/gif" multiple></label>
        <button class="btn sm ghost" id="atDemo">载入示例序列帧</button>
        <button class="btn sm ghost" id="atClear">清空</button>
        <span style="flex:1"></span>
        <button class="btn sm primary" id="atPack">开始打包</button>
      </div>
      <div class="g4" style="margin-top:10px">
        <label class="f"><span>图集最大宽 <em>px</em></span><input type="number" id="atMaxW" min="64" max="8192" step="1" value="512"></label>
        <label class="f"><span>图集最大高 <em>MaxRects 用</em></span><input type="number" id="atMaxH" min="64" max="8192" step="1" value="512"></label>
        <label class="f"><span>帧间距 <em>px</em></span><input type="number" id="atPad" min="0" max="64" step="1" value="2"></label>
        <div class="f"><span>排版算法</span><select id="atAlgo"><option value="shelf">货架 Shelf（简单稳定）</option><option value="maxrects">MaxRects（更紧凑）</option></select></div>
      </div>
      <div class="g4" style="margin-top:8px">
        <div class="f"><span>排序</span><select id="atSort"><option value="name">文件名自然序（序列帧）</option><option value="height">高度从大到小</option><option value="area">面积从大到小</option></select></div>
        <div class="f"><span>图集尺寸</span><select id="atP2"><option value="1">补齐到 2 的幂</option><option value="0">按实际使用尺寸</option></select></div>
        <div class="f"><span>JSON 格式</span><select id="atFmt"><option value="tp">TexturePacker JSON (Hash)</option><option value="phaser">Phaser 3 JSON (Array)</option><option value="pixi">通用 JSON (Hash 精简)</option></select></div>
        <label class="f"><span>图集文件名 <em>不含扩展名</em></span><input type="text" id="atName" class="mono" value="atlas" spellcheck="false"></label>
      </div>
      <div class="rowf" style="margin-top:10px;align-items:center;gap:14px">
        <label class="chk" style="margin:0"><input type="checkbox" id="atTrim" checked> 裁掉透明边（保留 sourceSize / spriteSourceSize）</label>
        <label class="chk" style="margin:0"><input type="checkbox" id="atRot" disabled> 旋转 90°（暂不支持）</label>
        <span class="hint" style="margin:0">透明裁边会让图集更紧凑；序列帧预览始终使用未裁边的完整帧。</span>
      </div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">图集预览 <small>ATLAS PREVIEW</small><span class="ph-r"><span class="pill acc" id="atSizePill">—</span><span class="pill" id="atFillPill">—</span></span></div>
        <div class="tpanel-b">
          <div id="atCvWrap" style="background:repeating-conic-gradient(var(--field) 0 25%,var(--line) 0 50%) 0 0/16px 16px;border:1px solid var(--line);border-radius:6px;overflow:auto;text-align:center;min-height:160px;padding:8px">
            <canvas id="atCv" style="display:inline-block;border:1px solid var(--line);image-rendering:pixelated;max-width:100%"></canvas>
          </div>
          <div class="rowf" style="margin-top:10px">
            <button class="btn sm primary" id="atDlPng">导出图集 PNG</button>
            <button class="btn sm" id="atDlJson">导出 JSON</button>
            <button class="btn sm ghost" id="atCpJson">复制 JSON</button>
            <span style="flex:1"></span>
            <span class="hint" style="margin:0">PNG 与 JSON 使用同名图集文件（如 atlas.png / atlas.json）</span>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">帧坐标表 <small>FRAMES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:250px;border:none;border-radius:0"><table class="tbl" id="atTbl"><thead><tr><th>#</th><th>文件名</th><th>原尺寸</th><th>裁边后</th><th>图集位置 x, y</th><th>裁边偏移</th></tr></thead><tbody id="atBody"><tr><td colspan="6" style="color:var(--dim)">还没有图片</td></tr></tbody></table></div></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">序列帧预览 <small>ANIMATION · GIF</small></div>
        <div class="tpanel-b">
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <div style="width:150px;height:150px;flex:none;background:repeating-conic-gradient(var(--field) 0 25%,var(--line) 0 50%) 0 0/14px 14px;border:1px solid var(--line);border-radius:6px;display:flex;align-items:center;justify-content:center">
              <canvas id="atAnim" width="150" height="150" style="image-rendering:pixelated;max-width:100%;max-height:100%"></canvas>
            </div>
            <div style="flex:1;min-width:150px">
              <div class="g2">
                <label class="f"><span>帧率 <em>FPS</em></span><input type="number" id="atFps" min="1" max="60" step="1" value="10"></label>
                <label class="f"><span>GIF 最大边 <em>px，建议 ≤ 256</em></span><input type="number" id="atGifMax" min="16" max="512" step="8" value="160"></label>
              </div>
              <div class="rowf" style="margin-top:8px">
                <button class="btn sm" id="atPlay">播放预览</button>
                <button class="btn sm ghost" id="atGif">导出 GIF</button>
              </div>
              <div class="hint" id="atAnimHint" style="margin-top:8px">载入多张图片后按文件名自然序播放；示例序列帧包含 12 帧。</div>
            </div>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">JSON 预览 <small>OUTPUT</small></div>
        <div class="tpanel-b"><textarea id="atJsonOut" class="mono" readonly style="width:100%;height:190px;font-size:11px;line-height:1.5" placeholder="打包后在这里显示 JSON"></textarea></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">统计 <small>STATS</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="atN">0</b><span>帧数</span></div>
            <div class="stat"><b id="atOrigArea">0</b><span>原始像素面积</span></div>
            <div class="stat"><b id="atPackArea">0</b><span>裁边后面积</span></div>
            <div class="stat"><b id="atRatio">—</b><span>图集填充率</span></div>
          </div>
          <div class="hint" id="atWarn" style="margin-top:8px">选择图片后点击“开始打包”。</div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function natural(a, b) { return String(a).localeCompare(String(b), 'zh-CN', { numeric: true, sensitivity: 'base' }); }
  function trimInfo(canvas, w, h) {
    if (!$('#atTrim').checked) return { x: 0, y: 0, w: w, h: h, trimmed: false };
    try {
      var g = canvas.getContext('2d'), d = g.getImageData(0, 0, w, h).data;
      var x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return { x: 0, y: 0, w: w, h: h, trimmed: false };
      return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, trimmed: !(x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1) };
    } catch (e) { return { x: 0, y: 0, w: w, h: h, trimmed: false }; }
  }
  function addItem(name, source, w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(source, 0, 0, w, h);
    var t = trimInfo(cv, w, h);
    imgs.push({ name: name, canvas: cv, w: w, h: h, trim: t });
  }
  function loadImages(fileList) {
    var arr = Array.prototype.slice.call(fileList || []).sort(function (a, b) { return natural(a.name, b.name); });
    if (!arr.length) return;
    arr.reduce(function (p, f) {
      return p.then(function () {
        return new Promise(function (res) {
          var url = URL.createObjectURL(f);
          var im = new Image();
          im.onload = function () { addItem(f.name, im, im.naturalWidth || im.width, im.naturalHeight || im.height); URL.revokeObjectURL(url); res(); };
          im.onerror = function () { URL.revokeObjectURL(url); GK.toast('无法读取图片：' + f.name, 'err'); res(); };
          im.src = url;
        });
      });
    }, Promise.resolve()).then(function () {
      packed = null; refreshAll(); GK.toast('已载入 ' + imgs.length + ' 张图片');
    });
  }
  function makeDemo() {
    imgs = [];
    var W = 48, H = 48, N = 12;
    for (var k = 0; k < N; k++) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var g = cv.getContext('2d'), t = k / N * Math.PI * 2;
      var cx = W / 2, cy = 30 + Math.sin(t * 2) * 10, rx = 12 + Math.sin(t * 2 + 1) * 2, ry = 12 - Math.sin(t * 2 + 1) * 2;
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(cx, 44, 12, 3, 0, 0, 7); g.fill();
      var grd = g.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 16); grd.addColorStop(0, '#8df0d0'); grd.addColorStop(1, '#1f7a78');
      g.fillStyle = grd; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = '#0b1d22'; g.beginPath(); g.arc(cx - 4, cy - 2, 1.5, 0, 7); g.arc(cx + 4, cy - 2, 1.5, 0, 7); g.fill();
      addItem('slime_' + String(k + 1).padStart(3, '0') + '.png', cv, W, H);
    }
    packed = null; refreshAll();
  }
  function shelfPack(items, maxW, pad) {
    var x = 0, y = 0, rowH = 0, usedW = 0;
    items.forEach(function (it) {
      var w = it.pw, h = it.ph;
      if (x > 0 && x + w > maxW) { x = 0; y += rowH + pad; rowH = 0; }
      if (w > maxW) throw new Error('图片 ' + it.name + ' 宽 ' + w + ' 超过图集最大宽 ' + maxW);
      it.x = x; it.y = y; it.placed = true;
      x += w + pad; rowH = Math.max(rowH, h); usedW = Math.max(usedW, x - pad);
    });
    return { w: usedW, h: y + rowH };
  }
  function maxRectsPack(items, maxW, maxH, pad) {
    var free = [{ x: 0, y: 0, w: maxW, h: maxH }];
    function intersects(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
    function contains(a, b) { return a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h; }
    items.forEach(function (it) {
      var w = it.pw + pad, h = it.ph + pad, bi = -1, bs = Infinity, bs2 = Infinity;
      for (var i = 0; i < free.length; i++) {
        var r = free[i]; if (r.w < w || r.h < h) continue;
        var s1 = Math.min(r.w - w, r.h - h), s2 = Math.max(r.w - w, r.h - h);
        if (s1 < bs || (s1 === bs && s2 < bs2)) { bs = s1; bs2 = s2; bi = i; }
      }
      if (bi < 0) throw new Error('图集放不下：' + it.name + '，请增大图集最大宽高或减小间距');
      var chosen = { x: it.baseX + free[bi].x, y: it.baseY + free[bi].y };
      var used = { x: free[bi].x, y: free[bi].y, w: w, h: h };
      var next = [];
      free.forEach(function (fr) {
        if (!intersects(fr, used)) { next.push(fr); return; }
        if (used.x > fr.x) next.push({ x: fr.x, y: fr.y, w: used.x - fr.x, h: fr.h });
        if (used.x + used.w < fr.x + fr.w) next.push({ x: used.x + used.w, y: fr.y, w: fr.x + fr.w - (used.x + used.w), h: fr.h });
        if (used.y > fr.y) next.push({ x: fr.x, y: fr.y, w: fr.w, h: used.y - fr.y });
        if (used.y + used.h < fr.y + fr.h) next.push({ x: fr.x, y: used.y + used.h, w: fr.w, h: fr.y + fr.h - (used.y + used.h) });
      });
      var keep = [];
      for (var a = 0; a < next.length; a++) {
        var dead = false;
        for (var b = 0; b < next.length; b++) if (a !== b && contains(next[b], next[a])) { dead = true; break; }
        if (!dead) keep.push(next[a]);
      }
      free = keep;
      it.x = chosen.x; it.y = chosen.y; it.placed = true;
    });
    // 第二次排版：用上方占位后的实际坐标
    items.forEach(function (it) { it.x = it.x; it.y = it.y; });
    var uw = 0, uh = 0;
    items.forEach(function (it) { uw = Math.max(uw, it.x + it.pw); uh = Math.max(uh, it.y + it.ph); });
    return { w: uw, h: uh };
  }
  function nextPow2(v) { var p = 1; while (p < v) p *= 2; return p; }
  function doPack() {
    if (!imgs.length) { GK.toast('请先载入图片', 'err'); return; }
    var maxW = Math.max(16, parseInt($('#atMaxW').value, 10) || 512);
    var maxH = Math.max(16, parseInt($('#atMaxH').value, 10) || 512);
    var pad = Math.max(0, parseInt($('#atPad').value, 10) || 0);
    var algo = $('#atAlgo').value, sort = $('#atSort').value, p2 = $('#atP2').value === '1';
    var list = imgs.map(function (im) { return { ref: im, name: im.name, pw: im.trim.w, ph: im.trim.h }; });
    if (sort === 'height') list.sort(function (a, b) { return b.ph - a.ph || natural(a.name, b.name); });
    else if (sort === 'area') list.sort(function (a, b) { return b.pw * b.ph - a.pw * a.ph || natural(a.name, b.name); });
    else list.sort(function (a, b) { return natural(a.name, b.name); });
    var size;
    try {
      if (algo === 'maxrects') {
        // baseX/baseY 用于兼容；该实现直接把 chosen 坐标写回 it.x/it.y
        list.forEach(function (it) { it.baseX = 0; it.baseY = 0; });
        size = maxRectsPack(list, maxW, maxH, pad);
      } else size = shelfPack(list, maxW, pad);
    } catch (e) { $('#atWarn').textContent = e.message; GK.toast(e.message, 'err'); return; }
    if (p2) { size.w = nextPow2(size.w); size.h = nextPow2(size.h); }
    var atlas = document.createElement('canvas'); atlas.width = Math.max(1, size.w); atlas.height = Math.max(1, size.h);
    var g = atlas.getContext('2d');
    list.forEach(function (it) {
      var im = it.ref;
      g.drawImage(im.canvas, im.trim.x, im.trim.y, im.trim.w, im.trim.h, it.x, it.y, it.pw, it.ph);
    });
    packed = { atlas: atlas, w: size.w, h: size.h, items: list, origArea: imgs.reduce(function (s, i) { return s + i.w * i.h; }, 0), packArea: list.reduce(function (s, i) { return s + i.pw * i.ph; }, 0) };
    drawPreview(); renderTable(); renderJson(); renderAnim(); updateStats();
  }
  function drawPreview() {
    var cv = $('#atCv');
    if (!packed) {
      cv.width = 300; cv.height = 150; var g0 = cv.getContext('2d'); g0.clearRect(0, 0, 300, 150);
      g0.fillStyle = 'rgba(128,128,128,.7)'; g0.font = '12px sans-serif'; g0.textAlign = 'center'; g0.fillText('选择图片后点击“开始打包”', 150, 80);
      return;
    }
    cv.width = packed.w; cv.height = packed.h;
    cv.getContext('2d').drawImage(packed.atlas, 0, 0);
    var maxShow = 720;
    var scale = Math.min(1, maxShow / Math.max(packed.w, packed.h));
    cv.style.width = Math.max(120, Math.round(packed.w * scale)) + 'px';
    cv.style.height = 'auto';
  }
  function renderTable() {
    if (!packed) { $('#atBody').innerHTML = '<tr><td colspan="6" style="color:var(--dim)">还没有打包</td></tr>'; return; }
    $('#atBody').innerHTML = packed.items.map(function (it, i) {
      var im = it.ref;
      return '<tr><td>' + (i + 1) + '</td><td>' + GK.esc(it.name) + '</td><td>' + im.w + '×' + im.h + '</td><td>' + im.trim.w + '×' + im.trim.h + '</td><td class="mono">' + it.x + ', ' + it.y + '</td><td>' + (im.trim.trimmed ? im.trim.x + ', ' + im.trim.y + '（已裁）' : '未裁') + '</td></tr>';
    }).join('');
  }
  function buildJson() {
    if (!packed) return '';
    var fmt = $('#atFmt').value, imgName = ($('#atName').value || 'atlas').replace(/[\\/:*?"<>|]/g, '_');
    var framesObj = {}, framesArr = [];
    packed.items.forEach(function (it) {
      var im = it.ref;
      var fr = { x: it.x, y: it.y, w: im.trim.w, h: im.trim.h };
      var entry = { frame: fr, rotated: false, trimmed: im.trim.trimmed, spriteSourceSize: { x: im.trim.x, y: im.trim.y, w: im.trim.w, h: im.trim.h }, sourceSize: { w: im.w, h: im.h } };
      framesObj[it.name] = entry;
      framesArr.push(Object.assign({ filename: it.name }, entry));
    });
    var meta = { app: 'Dev Toolbox Atlas Pack', version: '1.0', image: imgName + '.png', format: 'RGBA8888', size: { w: packed.w, h: packed.h }, scale: '1' };
    if (fmt === 'phaser') return JSON.stringify({ frames: framesArr, meta: meta }, null, 2);
    if (fmt === 'pixi') return JSON.stringify({ frames: framesObj, meta: meta }, null, 2);
    return JSON.stringify({ frames: framesObj, meta: meta }, null, 2);
  }
  function renderJson() { $('#atJsonOut').value = buildJson(); }
  function updateStats() {
    if (!packed) {
      $('#atMeta').textContent = imgs.length + ' 张图片'; $('#atN').textContent = imgs.length;
      $('#atOrigArea').textContent = '0'; $('#atPackArea').textContent = '0'; $('#atRatio').textContent = '—';
      $('#atSizePill').textContent = '—'; $('#atFillPill').textContent = '—';
      $('#atWarn').textContent = imgs.length ? '图片已就绪，点击“开始打包”。' : '选择图片后点击“开始打包”。';
      return;
    }
    var fill = packed.packArea / Math.max(1, packed.w * packed.h);
    $('#atMeta').textContent = packed.items.length + ' 帧 · ' + packed.w + '×' + packed.h;
    $('#atN').textContent = packed.items.length;
    $('#atOrigArea').textContent = (packed.origArea / 1000).toFixed(1) + 'k px²';
    $('#atPackArea').textContent = (packed.packArea / 1000).toFixed(1) + 'k px²';
    $('#atRatio').textContent = (fill * 100).toFixed(1) + '%';
    $('#atSizePill').textContent = packed.w + ' × ' + packed.h + ' px';
    $('#atFillPill').textContent = '填充 ' + (fill * 100).toFixed(1) + '%';
    $('#atWarn').textContent = '图集 ' + packed.w + '×' + packed.h + '，共 ' + packed.items.length + ' 帧；透明裁边节省 ' + Math.max(0, 100 - packed.packArea / Math.max(1, packed.origArea) * 100).toFixed(1) + '% 的像素面积。';
  }
  function refreshAll() {
    if (imgs.length && !packed) doPack();
    if (!imgs.length) { packed = null; drawPreview(); renderTable(); renderJson(); updateStats(); }
    renderAnim();
  }
  /* ----- 序列帧预览 & GIF ----- */
  function animFrames() {
    return imgs.slice().sort(function (a, b) { return natural(a.name, b.name); });
  }
  function renderAnim() {
    var cv = $('#atAnim'), g = cv.getContext('2d');
    g.clearRect(0, 0, 150, 150);
    var fs = animFrames();
    $('#atAnimHint').textContent = fs.length ? (fs.length + ' 帧，按文件名播放；帧率 ' + ($('#atFps').value || 10) + ' FPS。仅前 60 帧会导出为 GIF。') : '载入多张图片后播放；点“载入示例序列帧”可直接看效果。';
    if (!fs.length) return;
    var f = fs[animIdx % fs.length], sc = Math.min(140 / f.w, 140 / f.h, 4);
    g.imageSmoothingEnabled = false;
    g.drawImage(f.canvas, (150 - f.w * sc) / 2, (150 - f.h * sc) / 2, f.w * sc, f.h * sc);
  }
  function tick(ts) {
    if (!animPlaying) return;
    var fs = animFrames(), fps = Math.max(1, Math.min(60, parseFloat($('#atFps').value) || 10));
    if (!animLast) animLast = ts;
    if (ts - animLast >= 1000 / fps) { animLast = ts; animIdx = (animIdx + 1) % Math.max(1, fs.length); renderAnim(); }
    animTimer = requestAnimationFrame(tick);
  }
  function toggleAnim() {
    if (!imgs.length) { GK.toast('请先载入图片', 'err'); return; }
    animPlaying = !animPlaying;
    $('#atPlay').textContent = animPlaying ? '暂停预览' : '播放预览';
    if (animPlaying) { animLast = 0; animTimer = requestAnimationFrame(tick); }
    else { cancelAnimationFrame(animTimer); animTimer = null; }
  }
  function makeGif() {
    if (gifBusy) return;
    var fs = animFrames().slice(0, 60);
    if (!fs.length) { GK.toast('请先载入序列帧', 'err'); return; }
    gifBusy = true; GK.toast('正在生成 GIF…');
    setTimeout(function () {
      try {
        var maxDim = Math.max(16, Math.min(512, parseInt($('#atGifMax').value, 10) || 160));
        var fw = fs[0].w, fh = fs[0].h, sc = Math.min(1, maxDim / Math.max(fw, fh));
        var W = Math.max(1, Math.round(fw * sc)), H = Math.max(1, Math.round(fh * sc));
        var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d', { willReadFrequently: true });
        var frames = [];
        fs.forEach(function (f) {
          g.clearRect(0, 0, W, H);
          var k = Math.min(W / f.w, H / f.h), dw = f.w * k, dh = f.h * k;
          g.drawImage(f.canvas, (W - dw) / 2, (H - dh) / 2, dw, dh);
          frames.push(g.getImageData(0, 0, W, H));
        });
        var fps = Math.max(1, Math.min(60, parseFloat($('#atFps').value) || 10));
        var blob = gifEncode(frames, W, H, Math.max(2, Math.round(100 / fps)));
        GK.download(($('#atName').value || 'atlas') + '-anim.gif', blob, 'image/gif');
        GK.toast('已导出 GIF：' + W + '×' + H + '，' + frames.length + ' 帧');
      } catch (e) { console.error(e); GK.toast('GIF 生成失败：' + e.message, 'err'); }
      gifBusy = false;
    }, 30);
  }
  function gifEncode(frames, W, H, delayCs) {
    var out = [], pal = [];
    for (var r = 0; r < 6; r++) for (var g = 0; g < 6; g++) for (var b = 0; b < 6; b++) pal.push([r * 51, g * 51, b * 51]);
    function u16(a, v) { a.push(v & 255, (v >> 8) & 255); }
    function str(a, s) { for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i)); }
    str(out, 'GIF89a'); u16(out, W); u16(out, H); out.push(0xF7, 0, 0);
    for (var i = 0; i < 256; i++) { var c = pal[i] || [0, 0, 0]; out.push(c[0], c[1], c[2]); }
    out.push(0x21, 0xFF, 0x0B); str(out, 'NETSCAPE2.0'); out.push(0x03, 0x01, 0, 0, 0);
    frames.forEach(function (img) {
      out.push(0x21, 0xF9, 0x04, 0x09); u16(out, delayCs); out.push(255, 0);
      out.push(0x2C); u16(out, 0); u16(out, 0); u16(out, W); u16(out, H); out.push(0);
      var d = img.data, px = new Uint8Array(W * H);
      for (var p = 0, j = 0; p < px.length; p++, j += 4) {
        var a = d[j + 3];
        if (a < 128) { px[p] = 255; continue; }
        var rr = d[j] * a / 255, gg = d[j + 1] * a / 255, bb = d[j + 2] * a / 255;
        var ri = Math.round(Math.min(255, rr) / 51), gi = Math.round(Math.min(255, gg) / 51), bi = Math.round(Math.min(255, bb) / 51);
        px[p] = ri * 36 + gi * 6 + bi;
      }
      out.push(8);
      var enc = lzwEncode(px);
      for (var z = 0; z < enc.length; z++) out.push(enc[z]);
    });
    out.push(0x3B);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }
  function lzwEncode(px) {
    var clear = 256, end = 257, next = 258, codeSize = 9, dict = new Map(), bytes = [], cur = 0, bits = 0;
    function emit(code) {
      cur |= code << bits; bits += codeSize;
      while (bits >= 8) { bytes.push(cur & 255); cur >>>= 8; bits -= 8; }
    }
    emit(clear);
    var prefix = px[0];
    for (var i = 1; i < px.length; i++) {
      var k = px[i], key = prefix * 256 + k;
      if (dict.has(key)) { prefix = dict.get(key); continue; }
      emit(prefix);
      if (next < 4096) {
        dict.set(key, next++);
        if (next === (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(clear); dict.clear(); next = 258; codeSize = 9;
      }
      prefix = k;
    }
    emit(prefix); emit(end);
    if (bits > 0) bytes.push(cur & 255);
    var out = [];
    for (var s = 0; s < bytes.length; s += 255) {
      var chunk = bytes.slice(s, s + 255);
      out.push(chunk.length); for (var j = 0; j < chunk.length; j++) out.push(chunk[j]);
    }
    out.push(0);
    return out;
  }
  // 事件
  $('#atFiles').onchange = function () { loadImages(this.files); this.value = ''; };
  $('#atDemo').onclick = makeDemo;
  $('#atClear').onclick = function () { imgs = []; packed = null; animPlaying = false; cancelAnimationFrame(animTimer); refreshAll(); };
  $('#atPack').onclick = doPack;
  ['#atAlgo', '#atSort', '#atP2', '#atFmt', '#atTrim'].forEach(function (s) { $(s).addEventListener('change', function () { if (imgs.length) doPack(); }); });
  ['#atMaxW', '#atMaxH', '#atPad', '#atName'].forEach(function (s) { $(s).addEventListener('input', function () { if (packed) { if (s === '#atName') renderJson(); else doPack(); } }); });
  $('#atDlPng').onclick = function () {
    if (!packed) { GK.toast('请先打包', 'err'); return; }
    packed.atlas.toBlob(function (blob) { GK.download(($('#atName').value || 'atlas').replace(/[\\/:*?"<>|]/g, '_') + '.png', blob, 'image/png'); }, 'image/png');
  };
  $('#atDlJson').onclick = function () {
    if (!packed) { GK.toast('请先打包', 'err'); return; }
    GK.download(($('#atName').value || 'atlas').replace(/[\\/:*?"<>|]/g, '_') + '.json', buildJson(), 'application/json;charset=utf-8');
  };
  $('#atCpJson').onclick = function () { if (packed) GK.copy(buildJson()); else GK.toast('请先打包', 'err'); };
  $('#atPlay').onclick = toggleAnim;
  $('#atFps').addEventListener('input', renderAnim);
  $('#atGif').onclick = makeGif;
  window.addEventListener('resize', GK.debounce(function () { if (packed) drawPreview(); }, 120));
  ctx.onCleanup(function () { animPlaying = false; cancelAnimationFrame(animTimer); });
  ctx.onTheme(function () { if (packed) drawPreview(); });
  drawPreview(); updateStats(); renderAnim();
});