/* 九宫格（9-slice）切图辅助：切线叠图、CSS border-image 实时拉伸、Unity / 9-patch 导出、生成 .9.png */
GK.registerTool('nine-slice', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var source = null, srcW = 0, srcH = 0, srcUrl = '', srcName = 'button.png', dragging = null, dragState = null;
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">图片与四边边距 <small>9-SLICE HELPER</small><span class="ph-r"><span class="pill acc" id="nsPill">等待图片</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="btn sm primary" style="height:28px">选择图片<input type="file" id="nsFile" accept="image/*" hidden></label>
        <button class="btn sm" id="nsDemo">载入示例图</button>
        <button class="btn sm ghost" id="nsClear">清空</button>
        <span style="width:1px;height:26px;background:var(--line);margin:0 2px"></span>
        <label class="f" style="width:82px;margin:0"><span>左 L <em>px</em></span><input type="number" id="nsL" min="0" step="1" value="24"></label>
        <label class="f" style="width:82px;margin:0"><span>右 R <em>px</em></span><input type="number" id="nsR" min="0" step="1" value="24"></label>
        <label class="f" style="width:82px;margin:0"><span>上 T <em>px</em></span><input type="number" id="nsT" min="0" step="1" value="24"></label>
        <label class="f" style="width:82px;margin:0"><span>下 B <em>px</em></span><input type="number" id="nsB" min="0" step="1" value="24"></label>
        <label class="f" style="width:104px;margin:0"><span>拉伸方式</span><select id="nsRepeat"><option value="stretch">stretch</option><option value="round">round</option><option value="repeat">repeat</option></select></label>
      </div>
      <div class="hint" style="margin-top:8px">边距是原图上“不拉伸的角块大小”。可以在左侧图片上直接拖动四条切线。九宫格要求 L + R 小于图片宽、T + B 小于图片高，中间至少保留 1 像素的拉伸区。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">原图与切线 <small>SOURCE · DRAG CUT LINES</small><span class="ph-r"><span class="pill" id="nsDim">—</span></span></div>
        <div class="tpanel-b">
          <div id="nsSrcWrap" style="border:1px solid var(--line);border-radius:6px;background:var(--field);padding:10px;text-align:center;overflow:auto"><canvas id="nsSrcCanvas" style="display:block;margin:0 auto;touch-action:none;cursor:default"></canvas><div id="nsEmpty" class="hint" style="margin:22px 0;font-size:12.5px">还没有图片。点上方“选择图片”，或者先载入示例图看看效果。</div></div>
          <div class="hint" style="margin-top:6px">橙色虚线为切线；四个角块带淡色遮罩，表示保持原尺寸不拉伸；点击并拖动切线可调整边距。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">九宫格分区 <small>SLICE GRID</small></div>
        <div class="tpanel-b"><div id="nsGrid" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;font-size:11px;text-align:center"></div><div class="hint" id="nsGridHint" style="margin-top:7px">加载图片后显示 9 个分区的源像素尺寸。</div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">CSS 拉伸预览 <small>LIVE BORDER-IMAGE</small><span class="ph-r"><span class="pill" id="nsPreviewPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
            <label class="f" style="width:120px;margin:0"><span>预览宽 <em id="nsPWShow">300 px</em></span><input type="range" id="nsPW" min="120" max="800" step="2" value="300" style="width:100%"></label>
            <label class="f" style="width:120px;margin:0"><span>预览高 <em id="nsPHShow">110 px</em></span><input type="range" id="nsPH" min="44" max="500" step="2" value="110" style="width:100%"></label>
            <label class="f" style="width:130px;margin:0"><span>边框缩放 <em id="nsScaleShow">1.00×</em></span><input type="range" id="nsScale" min="0.3" max="3" step="0.05" value="1" style="width:100%"></label>
          </div>
          <div style="margin-top:10px;padding:16px;border-radius:6px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;min-height:150px;overflow:auto;background-color:var(--card);background-image:linear-gradient(45deg,var(--field) 25%,transparent 25%),linear-gradient(-45deg,var(--field) 25%,transparent 25%),linear-gradient(45deg,transparent 75%,var(--field) 75%),linear-gradient(-45deg,transparent 75%,var(--field) 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0">
            <div id="nsPreview" style="box-sizing:border-box;width:300px;height:110px;border-style:solid;border-color:transparent;border-width:24px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:15px;text-shadow:0 1px 2px rgba(0,0,0,.45)">预览文字</div>
          </div>
          <div class="hint" id="nsPreviewHint" style="margin-top:6px">真实 CSS border-image 渲染结果：拖动上方滑块改变尺寸，检查四角是否糊、边缘是否被拉花。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出代码 <small>CSS · UNITY · 9-PATCH</small><span class="ph-r">
          <button class="btn sm ghost" id="nsCopyCss">复制 CSS</button><button class="btn sm ghost" id="nsDlCss">下载 CSS</button><button class="btn sm" id="nsDlJson">下载 JSON</button><button class="btn sm primary" id="nsDlNine">下载 9-patch PNG</button>
        </span></div>
        <div class="tpanel-b"><textarea id="nsCode" class="mono" readonly rows="11" style="width:100%;font-size:11px;line-height:1.55" spellcheck="false"></textarea><div class="hint" id="nsExportHint" style="margin-top:6px">导出内容随边距实时更新。Unity 使用 Sprite.border 顺序（left, bottom, right, top）；9-patch PNG 会加 1px 透明边框并在上/左画黑色拉伸标记，可直接放进 Android res/drawable。</div></div>
      </div>
    </div>
  </div>`;

  function margins() {
    var l = Math.max(0, Math.round(parseFloat($('#nsL').value) || 0)), r = Math.max(0, Math.round(parseFloat($('#nsR').value) || 0)), t = Math.max(0, Math.round(parseFloat($('#nsT').value) || 0)), b = Math.max(0, Math.round(parseFloat($('#nsB').value) || 0));
    if (source) {
      if (l + r > srcW - 1) { var ex = l + r - (srcW - 1); r = Math.max(0, r - ex); if (l + r > srcW - 1) l = Math.max(0, srcW - 1 - r); }
      if (t + b > srcH - 1) { var ey = t + b - (srcH - 1); b = Math.max(0, b - ey); if (t + b > srcH - 1) t = Math.max(0, srcH - 1 - b); }
    }
    return { l: l, r: r, t: t, b: b };
  }
  function normalizeInputs() {
    if (!source) return; var m = margins();
    $('#nsL').value = m.l; $('#nsR').value = m.r; $('#nsT').value = m.t; $('#nsB').value = m.b;
  }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888'; }
  function loadSource(canvas, name, resetMargins) {
    source = canvas; srcW = canvas.width; srcH = canvas.height; srcName = (name || 'image').replace(/\.[^.]+$/, '') + '.png';
    try { srcUrl = canvas.toDataURL('image/png'); } catch (e) { srcUrl = ''; }
    $('#nsEmpty').style.display = 'none'; $('#nsDim').textContent = srcW + ' × ' + srcH + ' px';
    if (resetMargins) { var d = Math.min(28, Math.floor(Math.min(srcW, srcH) / 4)); $('#nsL').value = d; $('#nsR').value = d; $('#nsT').value = d; $('#nsB').value = d; }
    normalizeInputs(); render();
  }
  function makeDemo() {
    var c = document.createElement('canvas'); c.width = 200; c.height = 128; var g = c.getContext('2d');
    g.clearRect(0, 0, 200, 128);
    // 外描边圆角矩形
    var pad = 4, r = 26, x = pad, y = pad, w = 200 - pad * 2, h = 128 - pad * 2;
    function rr(g2, xx, yy, ww, hh, rad) { g2.beginPath(); g2.moveTo(xx + rad, yy); g2.arcTo(xx + ww, yy, xx + ww, yy + hh, rad); g2.arcTo(xx + ww, yy + hh, xx, yy + hh, rad); g2.arcTo(xx, yy + hh, xx, yy, rad); g2.arcTo(xx, yy, xx + ww, yy, rad); g2.closePath(); }
    var grad = g.createLinearGradient(0, y, 0, y + h); grad.addColorStop(0, '#5fb0e6'); grad.addColorStop(0.48, '#3a82c9'); grad.addColorStop(1, '#2a63a8');
    g.fillStyle = '#1d3557'; rr(g, x, y, w, h, r); g.fill();
    g.fillStyle = grad; rr(g, x + 5, y + 5, w - 10, h - 10, r - 4); g.fill();
    // 顶部高光
    g.save(); rr(g, x + 12, y + 10, w - 24, 34, 14); g.clip(); var hg = g.createLinearGradient(0, y + 8, 0, y + 46); hg.addColorStop(0, 'rgba(255,255,255,0.42)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hg; g.fillRect(x, y, w, 50); g.restore();
    // 内描边
    g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; rr(g, x + 8, y + 8, w - 16, h - 16, r - 6); g.stroke();
    g.fillStyle = '#ffffff'; g.font = 'bold 30px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.fillText('按钮', 100, 67); g.shadowColor = 'transparent';
    loadSource(c, 'demo-button.png', true);
  }
  function render() {
    var has = !!source, m = margins();
    if (!has) {
      $('#nsSrcCanvas').width = 0; $('#nsSrcCanvas').height = 0; $('#nsEmpty').style.display = ''; $('#nsDim').textContent = '—'; $('#nsPill').textContent = '等待图片';
      $('#nsPreview').style.borderImageSource = 'none'; $('#nsGrid').innerHTML = ''; $('#nsGridHint').textContent = '加载图片后显示 9 个分区的源像素尺寸。'; $('#nsCode').value = ''; $('#nsExportHint').textContent = '先载入图片。'; return;
    }
    $('#nsEmpty').style.display = 'none';
    $('#nsPill').textContent = srcW + '×' + srcH + ' · 边距 ' + m.l + '/' + m.r + '/' + m.t + '/' + m.b;
    // 原图 canvas 显示尺度
    var wrapW = Math.max(240, ($('#nsSrcWrap').clientWidth || 520) - 24), maxH = 420;
    var scale = Math.min(wrapW / srcW, maxH / srcH); if (srcW < 360 && srcH < 260) scale = Math.min(scale, Math.max(1, Math.min(2.4, wrapW / srcW, maxH / srcH)));
    var dw = Math.max(1, Math.round(srcW * scale)), dh = Math.max(1, Math.round(srcH * scale));
    var cv = $('#nsSrcCanvas'), dpr = window.devicePixelRatio || 1;
    cv.style.width = dw + 'px'; cv.style.height = dh + 'px'; cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, dw, dh);
    // 棋盘底
    for (var yy = 0; yy < dh; yy += 10) for (var xx = 0; xx < dw; xx += 10) { g.fillStyle = ((xx / 10 + yy / 10) % 2 === 0) ? css('--field') : css('--card'); g.fillRect(xx, yy, 10, 10); }
    g.imageSmoothingEnabled = scale < 1; g.drawImage(source, 0, 0, dw, dh);
    var sx = dw / srcW, sy = dh / srcH;
    var lx = m.l * sx, rx = (srcW - m.r) * sx, ty = m.t * sy, by = (srcH - m.b) * sy;
    // 四角淡遮罩
    g.fillStyle = 'rgba(224,160,77,0.16)';
    g.fillRect(0, 0, lx, ty); g.fillRect(rx, 0, dw - rx, ty); g.fillRect(0, by, lx, dh - by); g.fillRect(rx, by, dw - rx, dh - by);
    // 切线
    function vline(x) { g.save(); g.setLineDash([7, 5]); g.strokeStyle = '#e0a04d'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(Math.round(x) + .5, 0); g.lineTo(Math.round(x) + .5, dh); g.stroke(); g.restore(); }
    function hline(y) { g.save(); g.setLineDash([7, 5]); g.strokeStyle = '#e0a04d'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, Math.round(y) + .5); g.lineTo(dw, Math.round(y) + .5); g.stroke(); g.restore(); }
    vline(lx); vline(rx); hline(ty); hline(by);
    // 标签
    g.font = 'bold 11px monospace'; g.textBaseline = 'top';
    function tag(text, x, y, align) { var tw = g.measureText(text).width + 8; var tx = align === 'right' ? x - tw : x; var tyy = y; g.fillStyle = 'rgba(20,28,40,0.82)'; g.fillRect(tx, tyy, tw, 16); g.fillStyle = '#ffd28a'; g.fillText(text, tx + 4, tyy + 2); }
    tag('L=' + m.l, Math.max(2, lx + 4), 3, 'left');
    tag('R=' + m.r, Math.min(dw - 2, rx - 4), 3, 'right');
    tag('T=' + m.t, 4, Math.max(20, ty + 3), 'left');
    tag('B=' + m.b, 4, Math.min(dh - 18, by + 3), 'left');
    // 中心区标记
    g.fillStyle = 'rgba(224,160,77,0.9)'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var cx = (lx + rx) / 2, cy = (ty + by) / 2; if (rx - lx > 66 && by - ty > 20) g.fillText('拉伸区 ' + (srcW - m.l - m.r) + '×' + (srcH - m.t - m.b), cx, cy);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    // CSS 预览
    var pw = parseFloat($('#nsPW').value) || 300, ph = parseFloat($('#nsPH').value) || 110, bs = parseFloat($('#nsScale').value) || 1;
    $('#nsPWShow').textContent = pw + ' px'; $('#nsPHShow').textContent = ph + ' px'; $('#nsScaleShow').textContent = bs.toFixed(2) + '×';
    var fitScale = bs;
    if ((m.l + m.r) * fitScale > pw - 8) fitScale = Math.max(0.05, (pw - 8) / Math.max(1, m.l + m.r));
    if ((m.t + m.b) * fitScale > ph - 8) fitScale = Math.min(fitScale, Math.max(0.05, (ph - 8) / Math.max(1, m.t + m.b)));
    var bwL = Math.max(0, m.l * fitScale), bwR = Math.max(0, m.r * fitScale), bwT = Math.max(0, m.t * fitScale), bwB = Math.max(0, m.b * fitScale);
    var pv = $('#nsPreview');
    pv.style.width = pw + 'px'; pv.style.height = ph + 'px';
    pv.style.borderImageSource = srcUrl ? 'url("' + srcUrl + '")' : 'none';
    pv.style.borderImageSlice = m.t + ' ' + m.r + ' ' + m.b + ' ' + m.l + ' fill';
    pv.style.borderImageWidth = bwT.toFixed(2) + 'px ' + bwR.toFixed(2) + 'px ' + bwB.toFixed(2) + 'px ' + bwL.toFixed(2) + 'px';
    pv.style.borderWidth = bwT.toFixed(2) + 'px ' + bwR.toFixed(2) + 'px ' + bwB.toFixed(2) + 'px ' + bwL.toFixed(2) + 'px';
    pv.style.borderImageRepeat = $('#nsRepeat').value;
    pv.style.borderStyle = 'solid'; pv.style.borderColor = 'transparent';
    $('#nsPreviewPill').textContent = pw + '×' + ph + ' · ' + $('#nsRepeat').value;
    $('#nsPreviewHint').textContent = fitScale < bs - 0.001 ? '预览框空间不足，边框实际按 ' + fitScale.toFixed(2) + '× 缩小显示（不会改变导出的原图边距）。' : '真实 CSS border-image 渲染结果：拖动上方滑块改变尺寸，检查四角是否糊、边缘是否被拉花。';
    // 九宫格分区
    var cw = srcW - m.l - m.r, ch = srcH - m.t - m.b;
    var cells = [
      { n: '左上角', w: m.l, h: m.t, corner: true }, { n: '上边（横向拉伸）', w: cw, h: m.t }, { n: '右上角', w: m.r, h: m.t, corner: true },
      { n: '左边（纵向拉伸）', w: m.l, h: ch }, { n: '中间（双向拉伸）', w: cw, h: ch, center: true }, { n: '右边（纵向拉伸）', w: m.r, h: ch },
      { n: '左下角', w: m.l, h: m.b, corner: true }, { n: '下边（横向拉伸）', w: cw, h: m.b }, { n: '右下角', w: m.r, h: m.b, corner: true }
    ];
    $('#nsGrid').innerHTML = cells.map(function (c) {
      return '<div style="padding:5px 3px;border-radius:4px;border:1px solid ' + (c.center ? 'var(--accent)' : 'var(--line)') + ';background:' + (c.center ? 'var(--accent-s)' : c.corner ? 'var(--field)' : 'var(--card)') + '"><div style="color:var(--sub)">' + c.n + '</div><div class="mono" style="margin-top:2px;font-weight:700">' + c.w + ' × ' + c.h + '</div></div>';
    }).join('');
    $('#nsGridHint').textContent = '源图 ' + srcW + '×' + srcH + '：角块保持 1:1，横向边使用 ' + m.l + '×' + m.t + ' 等角块模板拉伸，中间 ' + cw + '×' + ch + ' 双向拉伸。';
    // 导出文本
    var base = srcName.replace(/\.png$/i, '');
    var cssText = '/* 九宫格：' + srcName + '（' + srcW + '×' + srcH + '） */\n.' + base.replace(/[^A-Za-z0-9_-]/g, '_') + ' {\n  box-sizing: border-box;\n  border-style: solid;\n  border-color: transparent;\n  border-width: ' + m.t + 'px ' + m.r + 'px ' + m.b + 'px ' + m.l + 'px;\n  border-image-source: url("' + srcName + '");\n  border-image-slice: ' + m.t + ' ' + m.r + ' ' + m.b + ' ' + m.l + ' fill;\n  border-image-width: ' + m.t + 'px ' + m.r + 'px ' + m.b + 'px ' + m.l + 'px;\n  border-image-repeat: ' + $('#nsRepeat').value + ';\n}\n/* Unity Sprite.border（Vector4 left, bottom, right, top） */\n/* new Vector4(' + m.l + 'f, ' + m.b + 'f, ' + m.r + 'f, ' + m.t + 'f) */\n/* 9-patch（左, 上, 右, 下）：' + m.l + ', ' + m.t + ', ' + m.r + ', ' + m.b + ' */';
    $('#nsCode').value = cssText;
    $('#nsExportHint').textContent = '9-patch 数值（左, 上, 右, 下）= ' + m.l + ', ' + m.t + ', ' + m.r + ', ' + m.b + '；Unity Sprite.border（left, bottom, right, top）= (' + m.l + ', ' + m.b + ', ' + m.r + ', ' + m.t + ')。';
  }
  function exportObj() {
    var m = margins(), cw = srcW - m.l - m.r, ch = srcH - m.t - m.b, rep = $('#nsRepeat').value, base = srcName.replace(/\.png$/i, '').replace(/[^A-Za-z0-9_-]/g, '_');
    return {
      file: srcName, size: { width: srcW, height: srcH }, margins: { left: m.l, right: m.r, top: m.t, bottom: m.b },
      slices: { columns: [m.l, cw, m.r], rows: [m.t, ch, m.b] },
      css: { selector: '.' + base, 'border-image-source': 'url("' + srcName + '")', 'border-image-slice': m.t + ' ' + m.r + ' ' + m.b + ' ' + m.l + ' fill', 'border-image-width': m.t + 'px ' + m.r + 'px ' + m.b + 'px ' + m.l + 'px', 'border-image-repeat': rep },
      unity: { spriteBorder: { left: m.l, bottom: m.b, right: m.r, top: m.t }, vector4: [m.l, m.b, m.r, m.t] },
      ninePatch: { left: m.l, top: m.t, right: m.r, bottom: m.b },
      cssText: $('#nsCode').value
    };
  }
  function buildNinePatch() {
    var m = margins(), c = document.createElement('canvas'); c.width = srcW + 2; c.height = srcH + 2; var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height); g.drawImage(source, 1, 1);
    g.fillStyle = '#000000';
    var sw = srcW - m.l - m.r, sh = srcH - m.t - m.b;
    // 上边横向拉伸标记
    g.fillRect(1 + m.l, 0, Math.max(1, sw), 1);
    // 左边纵向拉伸标记
    g.fillRect(0, 1 + m.t, 1, Math.max(1, sh));
    return c;
  }
  // 事件
  $('#nsFile').onchange = function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    if (!/^image\//.test(f.type)) { GK.toast('请选择图片文件', 'err'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0);
        var d = Math.min(24, Math.floor(Math.min(c.width, c.height) / 4));
        $('#nsL').value = d; $('#nsR').value = d; $('#nsT').value = d; $('#nsB').value = d;
        loadSource(c, f.name, false); save();
        GK.toast('已载入 ' + f.name + '（' + c.width + '×' + c.height + '）');
      };
      img.onerror = function () { GK.toast('图片解码失败', 'err'); };
      img.src = reader.result;
    };
    reader.onerror = function () { GK.toast('读取文件失败', 'err'); };
    reader.readAsDataURL(f);
  };
  $('#nsDemo').onclick = function () { makeDemo(); save(); GK.toast('已载入示例图，可直接拖动切线或改边距'); };
  $('#nsClear').onclick = function () { source = null; srcW = srcH = 0; srcUrl = ''; render(); save(); };
  ['#nsL', '#nsR', '#nsT', '#nsB'].forEach(function (s) {
    $(s).addEventListener('input', function () { render(); save(true); });
    $(s).addEventListener('change', function () { normalizeInputs(); render(); save(); });
  });
  ['#nsPW', '#nsPH', '#nsScale'].forEach(function (s) { $(s).addEventListener('input', function () { render(); save(true); }); $(s).addEventListener('change', function () { save(); }); });
  $('#nsRepeat').onchange = function () { render(); save(); };
  function save(silent) { if (typeof ctx.touchState === 'function') ctx.touchState(silent ? { undo: false } : undefined); }
  // 源图拖动切线
  function evImg(e) { var cv = $('#nsSrcCanvas'), rect = cv.getBoundingClientRect(); return { x: (e.clientX - rect.left) / rect.width * srcW, y: (e.clientY - rect.top) / rect.height * srcH }; }
  $('#nsSrcCanvas').addEventListener('pointerdown', function (e) {
    if (!source) return; var p = evImg(e), m = margins();
    var cand = [{ k: 'l', d: Math.abs(p.x - m.l), pos: p.x }, { k: 'r', d: Math.abs(p.x - (srcW - m.r)), pos: p.x }, { k: 't', d: Math.abs(p.y - m.t), pos: p.y }, { k: 'b', d: Math.abs(p.y - (srcH - m.b)), pos: p.y }];
    cand.sort(function (a, b) { return a.d - b.d; });
    var th = Math.max(8, Math.min(srcW, srcH) * 0.04);
    if (cand[0].d <= th) { dragging = cand[0].k; dragState = p; try { this.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); }
  });
  $('#nsSrcCanvas').addEventListener('pointermove', function (e) {
    if (!source) return; var p = evImg(e);
    if (!dragging) {
      var m = margins(), th = Math.max(8, Math.min(srcW, srcH) * 0.04);
      var near = Math.min(Math.abs(p.x - m.l), Math.abs(p.x - (srcW - m.r))) <= th || Math.min(Math.abs(p.y - m.t), Math.abs(p.y - (srcH - m.b))) <= th;
      this.style.cursor = near ? (Math.min(Math.abs(p.x - m.l), Math.abs(p.x - (srcW - m.r))) <= Math.min(Math.abs(p.y - m.t), Math.abs(p.y - (srcH - m.b))) ? 'ew-resize' : 'ns-resize') : 'default'; return;
    }
    if (dragging === 'l') $('#nsL').value = Math.max(0, Math.min(srcW - margins().r - 1, Math.round(p.x)));
    else if (dragging === 'r') $('#nsR').value = Math.max(0, Math.min(srcW - margins().l - 1, Math.round(srcW - p.x)));
    else if (dragging === 't') $('#nsT').value = Math.max(0, Math.min(srcH - margins().b - 1, Math.round(p.y)));
    else if (dragging === 'b') $('#nsB').value = Math.max(0, Math.min(srcH - margins().t - 1, Math.round(srcH - p.y)));
    render();
  });
  function endDrag() { if (!dragging) return; dragging = null; normalizeInputs(); render(); save(); }
  $('#nsSrcCanvas').addEventListener('pointerup', endDrag);
  $('#nsSrcCanvas').addEventListener('pointercancel', endDrag);
  $('#nsCopyCss').onclick = function () { if (!source) { GK.toast('先载入图片', 'err'); return; } GK.copy($('#nsCode').value); };
  $('#nsDlCss').onclick = function () { if (!source) { GK.toast('先载入图片', 'err'); return; } GK.download(srcName.replace(/\.png$/i, '') + '-9slice.css', $('#nsCode').value, 'text/css;charset=utf-8'); };
  $('#nsDlJson').onclick = function () { if (!source) { GK.toast('先载入图片', 'err'); return; } GK.download(srcName.replace(/\.png$/i, '') + '-9slice.json', JSON.stringify(exportObj(), null, 2), 'application/json;charset=utf-8'); };
  $('#nsDlNine').onclick = function () {
    if (!source) { GK.toast('先载入图片', 'err'); return; }
    var c = buildNinePatch(), name = srcName.replace(/\.png$/i, '');
    var b64 = c.toDataURL('image/png').split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    GK.download(name + '.9.png', new Blob([arr], { type: 'image/png' }), 'image/png');
  };
  ctx.registerState({
    full: true,
    get: function () { return { l: $('#nsL').value, r: $('#nsR').value, t: $('#nsT').value, b: $('#nsB').value, repeat: $('#nsRepeat').value, pw: $('#nsPW').value, ph: $('#nsPH').value, scale: $('#nsScale').value }; },
    set: function (st) {
      if (!st) return;
      if (st.l !== undefined) $('#nsL').value = st.l; if (st.r !== undefined) $('#nsR').value = st.r; if (st.t !== undefined) $('#nsT').value = st.t; if (st.b !== undefined) $('#nsB').value = st.b;
      if (st.repeat) $('#nsRepeat').value = st.repeat; if (st.pw) $('#nsPW').value = st.pw; if (st.ph) $('#nsPH').value = st.ph; if (st.scale) $('#nsScale').value = st.scale;
      render();
    }
  });
  render();
  window.addEventListener('resize', GK.debounce(function () { if (source) render(); }, 180));
});