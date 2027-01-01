/* 精灵切图 v2：可配置帧名/独立横纵间距/锚点/行列顺序/动画播放/洋葱皮/自动识别帧尺寸/单帧与 ZIP PNG/多引擎清单 */
GK.registerTool('sprite-frame', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">切图参数 <small>GRID PARAMS</small><span class="ph-r"><span class="pill" id="rowsPill">— 行</span></span></div>
        <div class="tpanel-b">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
            <label class="f" style="margin:0"><span>帧宽 <em>px</em></span><input type="number" id="fw" value="64" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>帧高 <em>px</em></span><input type="number" id="fh" value="64" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>列数 <em>每行几帧</em></span><input type="number" id="cols" value="4" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>帧数 <em>总帧</em></span><input type="number" id="count" value="8" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>边距 <em>px · 四周相同</em></span><input type="number" id="margin" value="0" min="0" step="1"></label>
            <label class="f" style="margin:0"><span>横向间距 X <em>px</em></span><input type="number" id="gap" value="0" min="0" step="1"></label>
            <label class="f" style="margin:0"><span>纵向间距 Y <em>px</em></span><input type="number" id="gapY" value="0" min="0" step="1"></label>
            <div class="f" style="margin:0"><span>读取顺序 <em>帧号排列</em></span><div class="seg" id="orderSeg"><button data-o="row" class="on">行优先</button><button data-o="col">列优先</button></div></div>
            <label class="f" style="margin:0"><span>偏移 X <em>px</em></span><input type="number" id="ox" value="0" step="1"></label>
            <label class="f" style="margin:0"><span>偏移 Y <em>px</em></span><input type="number" id="oy" value="0" step="1"></label>
            <label class="f" style="margin:0"><span>锚点 pivot X <em>0~1</em></span><input type="number" id="pivotX" value="0.5" min="0" max="1" step="0.05"></label>
            <label class="f" style="margin:0"><span>锚点 pivot Y <em>0~1，0.5 为居中</em></span><input type="number" id="pivotY" value="0.5" min="0" max="1" step="0.05"></label>
          </div>
          <div class="rowf" style="margin-top:12px;align-items:flex-end;gap:10px;flex-wrap:wrap">
            <label class="f" style="flex:1;min-width:150px;margin:0"><span>帧名前缀</span><input type="text" id="prefix" class="mono" value="frame_" spellcheck="false"></label>
            <label class="f" style="flex:none;width:110px;margin:0"><span>补零位数 <em>0 = 不补</em></span><input type="number" id="pad" value="2" min="0" max="8" step="1"></label>
            <label class="f" style="flex:none;width:110px;margin:0"><span>起始编号</span><input type="number" id="start" value="0" min="0" step="1"></label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:center;gap:8px;flex-wrap:wrap">
            <button class="btn sm" id="pickImg">载入精灵图预览（可选）</button>
            <input type="file" id="imgFile" accept="image/*" style="display:none">
            <button class="btn sm ghost" id="noImg" style="display:none">移除图片</button>
            <select id="detectMode" title="自动识别方式" style="font-size:11px;padding:2px 5px;max-width:236px">
              <option value="grid">按网格切（固定帧宽高）</option>
              <option value="content">按内容包围盒切（透明间隔）</option>
            </select>
            <button class="btn sm ghost" id="autoDetect" title="按所选方式自动识别帧尺寸、间距、边距与行列">自动识别帧尺寸</button>
          </div>
          <div class="hint" id="sheetInfo" style="margin-top:8px"></div>
          <div class="tnote" id="autoResult" style="display:none;margin-top:8px"></div>
          <div class="tnote" style="margin-top:8px">公式：x = 偏移X + 边距 + 列 × (帧宽 + 横向间距)，y 同理；行优先从左到右填满一行再换行；列优先从上到下填满一列再换列。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">帧坐标表 <small>FRAMES</small><span class="ph-r"><span class="pill" id="tblPill">—</span></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:330px;border:none;border-radius:0">
            <table class="tbl" id="frameTbl"><thead><tr><th>帧序号</th><th>帧名</th><th>列</th><th>行</th><th>x</th><th>y</th><th>w</th><th>h</th></tr></thead><tbody id="frameBody"></tbody></table>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">网格预览 <small>PREVIEW</small><span class="ph-r"><span class="pill acc" id="selPill">#0</span></span></div>
        <div class="tpanel-b">
          <div id="playRow" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
            <button class="btn xs" id="playBtn">播放</button>
            <label class="chk" style="margin:0" title="在选中帧位置叠加上一帧的半透明残影"><input type="checkbox" id="onion"> 洋葱皮</label>
            <label class="f" style="margin:0;width:76px"><span style="display:none">帧时长</span><input type="number" id="frameMs" value="100" min="10" max="5000" step="10" title="每帧时长 ms" style="width:76px;height:26px;padding:2px 5px"></label>
            <span class="hint" style="margin:0">ms/帧</span>
            <label class="f" style="margin:0;width:62px"><span style="display:none">FPS</span><input type="number" id="fps" value="10" min="1" max="60" step="1" title="播放帧率 FPS" style="width:62px;height:26px;padding:2px 5px"></label>
            <span class="hint" style="margin:0">FPS</span>
            <span style="flex:1"></span>
            <button class="btn xs ghost" id="prev">‹</button>
            <input type="number" id="seek" value="0" min="0" step="1" style="width:58px;height:26px;padding:2px 6px;text-align:center" title="帧序号">
            <button class="btn xs ghost" id="next">›</button>
          </div>
          <div id="cvWrap" style="position:relative"><canvas id="cv" style="display:block;border-radius:6px"></canvas></div>
          <div class="hint" id="selInfo" style="margin-top:10px"></div>
          <div class="rowf" style="margin-top:10px;flex-wrap:wrap;gap:6px">
            <button class="btn sm" id="cpSel">复制当前帧坐标</button>
            <button class="btn sm ghost" id="cpJson">复制 JSON</button>
            <button class="btn sm ghost" id="dlJson">下载 JSON</button>
            <button class="btn sm ghost" id="dlPng">导出当前帧 PNG</button>
            <button class="btn sm ghost" id="dlZip">导出全部帧 PNG（ZIP）</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">清单导出 <small>FRAME MANIFEST</small><span class="ph-r"><select id="fmtSel" style="font-size:11px;padding:2px 5px"><option value="generic">通用数组（自写脚本 / Cocos 自定义）</option><option value="phaser">Phaser / Pixi（frames 对象 + sourceSize）</option><option value="tp">TexturePacker JSON Hash</option><option value="cocos">Cocos Creator 精灵帧数组</option><option value="aseprite">Aseprite JSON</option></select></span></div>
        <div class="tpanel-b">
          <textarea id="jsonOut" class="code" style="min-height:190px;font-size:11.5px" readonly spellcheck="false"></textarea>
          <div class="hint" id="fmtHint" style="margin-top:8px"></div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var cv = $('#cv'), wrap = $('#cvWrap'), g = cv.getContext('2d');
  var img = null, imgURL = null, imgName = 'spritesheet.png', sel = 0, P = {}, L = { ox0: 0, oy0: 0, scale: 1 }, order = 'row', playTimer = 0, lastDetect = null;
  var FMTS = {
    generic: '通用数组：name / x / y / w / h / pivot / sourceW / sourceH，字段直白，适合自写加载脚本或任何能读 JSON 的引擎。',
    phaser: 'Phaser 3 / PixiJS 的 TexturePacker JSON Hash 格式：frames 为对象、每帧含 frame / rotated / trimmed / spriteSourceSize / sourceSize / pivot，meta.size 为整图尺寸，可直接 this.load.atlas 或 Assets.load。',
    tp: 'TexturePacker JSON Hash 格式：包含 frame / rotated / trimmed / spriteSourceSize / sourceSize / pivot 与 meta，可被 Cocos Creator、Phaser、Pixi 等直接读取。',
    cocos: 'Cocos Creator 精灵帧数组：rect / offset / rotated / trimmed / sourceSize / pivot，可导入 SpriteFrame 资源。',
    aseprite: 'Aseprite JSON 导出结构：frames 数组含 duration（毫秒），可直接作为帧动画数据。'
  };

  function num(id, min, def) {
    var v = parseFloat($(id).value); if (!isFinite(v)) v = def; v = Math.round(v);
    if (min !== null && v < min) v = min;
    if (id === '#ox' || id === '#oy') { v = Math.max(-9999, Math.min(9999, v)); }
    if (id === '#count' || id === '#cols') v = Math.min(v, 2000);
    return v;
  }
  function sheetSize() {
    return {
      w: P.ox + 2 * P.margin + P.cols * P.fw + Math.max(0, P.cols - 1) * P.gap,
      h: P.oy + 2 * P.margin + P.rows * P.fh + Math.max(0, P.rows - 1) * P.gapY
    };
  }
  function readParams() {
    P = {
      fw: num('#fw', 1, 64), fh: num('#fh', 1, 64), cols: num('#cols', 1, 4), count: num('#count', 1, 8),
      margin: num('#margin', 0, 0), gap: num('#gap', 0, 0), gapY: num('#gapY', 0, 0), ox: num('#ox', null, 0), oy: num('#oy', null, 0),
      prefix: $('#prefix').value, pad: Math.max(0, Math.min(8, Math.round(parseFloat($('#pad').value) || 0))), start: Math.max(0, Math.round(parseFloat($('#start').value) || 0)),
      px: Math.max(0, Math.min(1, parseFloat($('#pivotX').value) || 0)), py: Math.max(0, Math.min(1, parseFloat($('#pivotY').value) || 0)),
      frameMs: Math.max(10, parseFloat($('#frameMs').value) || 100)
    };
    P.rows = Math.ceil(P.count / P.cols);
    if (sel >= P.count) sel = P.count - 1; if (sel < 0) sel = 0;
  }
  function frameName(i) {
    var n = P.start + i, s = String(n);
    if (P.pad > 0) while (s.length < P.pad) s = '0' + s;
    return P.prefix + s;
  }
  function frameAt(i) {
    var col, row;
    if (order === 'col') { row = i % P.rows; col = Math.floor(i / P.rows); if (col >= P.cols) { row = i % P.rows; col = P.cols - 1; } }
    else { col = i % P.cols; row = Math.floor(i / P.cols); }
    var x = P.ox + P.margin + col * (P.fw + P.gap), y = P.oy + P.margin + row * (P.fh + P.gapY);
    return { name: frameName(i), x: x, y: y, w: P.fw, h: P.fh, col: col, row: row, i: i };
  }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }

  function redraw() {
    var W = Math.max(320, wrap.clientWidth || 600), H = 330, dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var ss = sheetSize(), sheetW = Math.max(1, ss.w), sheetH = Math.max(1, ss.h);
    var scale = Math.min((W - 40) / sheetW, (H - 40) / sheetH, 3); scale = Math.max(0.02, scale);
    var ox0 = (W - sheetW * scale) / 2, oy0 = (H - sheetH * scale) / 2;
    L = { ox0: ox0, oy0: oy0, scale: scale, sheetW: sheetW, sheetH: sheetH };
    g.clearRect(0, 0, W, H);
    var bg = cssVar('--panel2'), line = cssVar('--line'), line2 = cssVar('--line2'), accent = cssVar('--accent'), dim = cssVar('--muted');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = line2; g.setLineDash([4, 4]); g.lineWidth = 1; g.strokeRect(Math.round(ox0) + .5, Math.round(oy0) + .5, sheetW * scale, sheetH * scale); g.setLineDash([]);
    if (img) { try { g.drawImage(img, ox0, oy0, sheetW * scale, sheetH * scale); } catch (e) { } }
    // 洋葱皮：在选中帧位置叠加上一帧
    if (img && $('#onion').checked && P.count > 1) {
      var pf = frameAt((sel - 1 + P.count) % P.count), of = frameAt(sel);
      try { g.save(); g.globalAlpha = 0.32; g.drawImage(img, pf.x, pf.y, pf.w, pf.h, ox0 + of.x * scale, oy0 + of.y * scale, of.w * scale, of.h * scale); g.restore(); } catch (e) { }
    }
    if (!img) {
      for (var i = 0; i < P.count; i++) {
        var f0 = frameAt(i), sx0 = ox0 + (P.ox + P.margin + f0.col * (P.fw + P.gap)) * scale, sy0 = oy0 + (P.oy + P.margin + f0.row * (P.fh + P.gapY)) * scale;
        g.fillStyle = i % 2 ? 'rgba(128,128,128,.08)' : 'rgba(128,128,128,.14)'; g.fillRect(sx0, sy0, f0.w * scale, f0.h * scale);
        if (f0.w * scale > 24 && f0.h * scale > 16) { g.fillStyle = dim; g.font = '11px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('#' + i, sx0 + f0.w * scale / 2, sy0 + f0.h * scale / 2); }
      }
    }
    for (var j = 0; j < P.count; j++) { var fj = frameAt(j); g.strokeStyle = line; g.lineWidth = 1; g.strokeRect(Math.round(ox0 + (P.ox + P.margin + fj.col * (P.fw + P.gap)) * scale) + .5, Math.round(oy0 + (P.oy + P.margin + fj.row * (P.fh + P.gapY)) * scale) + .5, Math.round(fj.w * scale), Math.round(fj.h * scale)); }
    var sf = frameAt(sel), sx2 = ox0 + sf.x * scale, sy2 = oy0 + sf.y * scale, sw2 = sf.w * scale, sh2 = sf.h * scale;
    g.fillStyle = 'rgba(242,97,26,.18)'; g.fillRect(sx2, sy2, sw2, sh2);
    g.strokeStyle = accent; g.lineWidth = 2; g.strokeRect(Math.round(sx2) + 1, Math.round(sy2) + 1, Math.round(sw2) - 2, Math.round(sh2) - 2);
    // 锚点标记
    g.fillStyle = '#fff'; g.strokeStyle = accent; g.lineWidth = 1.5; g.beginPath(); g.arc(sx2 + sw2 * P.px, sy2 + sh2 * P.py, 4, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(sx2 + sw2 * P.px - 7, sy2 + sh2 * P.py); g.lineTo(sx2 + sw2 * P.px + 7, sy2 + sh2 * P.py); g.moveTo(sx2 + sw2 * P.px, sy2 + sh2 * P.py - 7); g.lineTo(sx2 + sw2 * P.px, sy2 + sh2 * P.py + 7); g.stroke();
    g.fillStyle = accent; g.font = 'bold 10px ui-monospace,monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
    var label = '#' + sel + ' (' + sf.x + ',' + sf.y + ')';
    var tw = g.measureText(label).width + 8, lx = Math.min(W - tw - 4, Math.max(4, sx2)), ly = Math.max(4, sy2 - 16); if (sy2 < 18) ly = Math.min(H - 16, sy2 + 2);
    g.fillRect(lx, ly, tw, 15); g.fillStyle = '#fff'; g.fillText(label, lx + 4, ly + 2);
  }

  function manifest() {
    var ss = sheetSize(), fmt = $('#fmtSel').value, frames = [];
    for (var i = 0; i < P.count; i++) { var f = frameAt(i); frames.push(f); }
    if (fmt === 'generic') return JSON.stringify(frames.map(function (f) { return { name: f.name, x: f.x, y: f.y, w: f.w, h: f.h, pivotX: P.px, pivotY: P.py, sourceW: ss.w, sourceH: ss.h }; }), null, 2);
    function hash() { var o = {}; frames.forEach(function (f) { o[f.name] = { frame: { x: f.x, y: f.y, w: f.w, h: f.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: ss.w, h: ss.h }, pivot: { x: P.px, y: P.py } }; }); return o; }
    if (fmt === 'phaser' || fmt === 'tp') return JSON.stringify({ frames: hash(), meta: { app: 'Dev Toolbox sprite-frame', version: '1.0', image: imgName, format: 'RGBA8888', size: { w: ss.w, h: ss.h }, scale: '1' } }, null, 2);
    if (fmt === 'cocos') return JSON.stringify(frames.map(function (f) { return { name: f.name, rect: [f.x, f.y, f.w, f.h], offset: [0, 0], rotated: 0, trimmed: false, sourceSize: { w: ss.w, h: ss.h }, pivot: [P.px, P.py] }; }), null, 2);
    return JSON.stringify({ frames: frames.map(function (f) { return { filename: f.name, frame: { x: f.x, y: f.y, w: f.w, h: f.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: ss.w, h: ss.h }, duration: P.frameMs }; }), meta: { app: 'Dev Toolbox', version: '1.0', image: imgName, format: 'RGBA8888', size: { w: ss.w, h: ss.h }, scale: '1', frameTags: [], layers: [] } }, null, 2);
  }

  function updateSheetInfo(ss) {
    ss = ss || sheetSize();
    var el = $('#sheetInfo');
    if (img) {
      var over = ss.w > img.naturalWidth || ss.h > img.naturalHeight;
      var fitCols = Math.max(1, Math.floor((img.naturalWidth - Math.abs(P.ox) - 2 * P.margin + P.gap) / (P.fw + P.gap)));
      var fitRows = Math.max(1, Math.floor((img.naturalHeight - Math.abs(P.oy) - 2 * P.margin + P.gapY) / (P.fh + P.gapY)));
      el.innerHTML = '图片尺寸 <b>' + img.naturalWidth + ' × ' + img.naturalHeight + '</b> px · 切图布局 <b class="mono">' + ss.w + ' × ' + ss.h + '</b> px · 偏移 (' + P.ox + ', ' + P.oy + ') · 锚点 (' + P.px + ', ' + P.py + ')' +
        (over ? ' <span style="color:var(--red)">（切图范围超出图片，请检查帧宽高 / 间距）</span>' : '') +
        ' · 当前参数可切 ' + fitCols + ' 列 × ' + fitRows + ' 行';
    } else {
      el.textContent = '整图布局 ' + ss.w + ' × ' + ss.h + ' px · 偏移 (' + P.ox + ', ' + P.oy + ') · 锚点 (' + P.px + ', ' + P.py + ')';
    }
  }
  function render() {
    readParams();
    var ss = sheetSize();
    $('#rowsPill').textContent = P.rows + ' 行 × ' + P.cols + ' 列';
    updateSheetInfo(ss);
    // 表格（完整列出全部帧，行数多时可滚动查看）
    var h = '', maxRows = P.count;
    for (var i = 0; i < maxRows; i++) {
      var f = frameAt(i);
      h += '<tr data-i="' + i + '" class="' + (i === sel ? 'selrow' : '') + '" style="cursor:pointer"><td class="num"><b>#' + i + '</b></td><td class="mono" style="font-size:11px">' + GK.esc(f.name) + '</td><td class="num">' + f.col + '</td><td class="num">' + f.row + '</td><td class="num">' + f.x + '</td><td class="num">' + f.y + '</td><td class="num">' + f.w + '</td><td class="num">' + f.h + '</td></tr>';
    }
    $('#frameBody').innerHTML = h;
    $('#tblPill').textContent = P.count + ' 帧';
    var sf = frameAt(sel);
    $('#selPill').textContent = '#' + sel;
    $('#selInfo').innerHTML = '当前帧 <b style="color:var(--ink)">#' + sel + '</b> · <span class="mono">' + GK.esc(sf.name) + '</span>（第 ' + sf.col + ' 列、第 ' + sf.row + ' 行）→ <span class="mono" style="font-family:var(--mono);color:var(--accent-d)">x: ' + sf.x + ', y: ' + sf.y + ', w: ' + sf.w + ', h: ' + sf.h + '</span> · pivot (' + P.px + ', ' + P.py + ')';
    if (+$('#seek').value !== sel) $('#seek').value = sel;
    $('#seek').max = P.count - 1;
    $('#jsonOut').value = manifest();
    $('#fmtHint').textContent = FMTS[$('#fmtSel').value] || '';
    redraw();
  }
  function select(i) { sel = Math.max(0, Math.min(P.count - 1, i)); render(); }

  root.addEventListener('input', function (e) {
    if (e.target.id === 'seek') { var v = parseInt(e.target.value, 10); if (isFinite(v)) { sel = Math.max(0, Math.min(P.count - 1, v)); render(); } return; }
    if (e.target.id === 'frameMs') { var ms = Math.max(10, parseFloat(e.target.value) || 100); $('#fps').value = Math.round(1000 / ms * 10) / 10; if (playTimer) restartPlay(); return; }
    if (e.target.id === 'fps') { var fp = Math.max(1, Math.min(60, parseFloat(e.target.value) || 10)); $('#frameMs').value = Math.round(1000 / fp); if (playTimer) restartPlay(); return; }
    if (['fw', 'fh', 'cols', 'count', 'margin', 'gap', 'gapY', 'ox', 'oy', 'pivotX', 'pivotY', 'prefix', 'pad', 'start'].indexOf(e.target.id) >= 0) render();
  });
  $('#orderSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-o]'); if (!b) return;
    order = b.dataset.o; Array.prototype.forEach.call(root.querySelectorAll('#orderSeg button'), function (x) { x.classList.toggle('on', x === b); }); render();
  });
  $('#fmtSel').addEventListener('change', render);
  $('#prev').onclick = function () { select(sel - 1); };
  $('#next').onclick = function () { select(sel + 1); };
  $('#frameBody').addEventListener('click', function (e) { var tr = e.target.closest('tr[data-i]'); if (tr) select(+tr.dataset.i); });
  $('#frameBody').addEventListener('dblclick', function (e) { var tr = e.target.closest('tr[data-i]'); if (tr) { var f = frameAt(+tr.dataset.i); GK.copy(JSON.stringify({ name: f.name, x: f.x, y: f.y, w: f.w, h: f.h, pivotX: P.px, pivotY: P.py })); GK.toast('已复制 ' + f.name); } });

  // 预览点击选帧（支持行优先/列优先）
  cv.addEventListener('click', function (e) {
    var rect = cv.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var wx = (mx - L.ox0) / L.scale - P.ox - P.margin, wy = (my - L.oy0) / L.scale - P.oy - P.margin;
    if (wx < 0 || wy < 0) return;
    var col = Math.floor(wx / (P.fw + P.gap)), row = Math.floor(wy / (P.fh + P.gapY));
    if (col >= P.cols || row >= P.rows) return;
    var fx = wx - col * (P.fw + P.gap), fy = wy - row * (P.fh + P.gapY); if (fx > P.fw || fy > P.fh) return;
    var idx = order === 'col' ? col * P.rows + row : row * P.cols + col;
    if (idx >= 0 && idx < P.count) select(idx);
  });
  cv.style.cursor = 'pointer';

  // 动画播放
  function stopPlay() { if (playTimer) { clearInterval(playTimer); playTimer = 0; } $('#playBtn').textContent = '播放'; $('#playBtn').classList.remove('primary'); }
  function restartPlay() { stopPlay(); playTimer = setInterval(function () { sel = (sel + 1) % P.count; render(); }, P.frameMs); $('#playBtn').textContent = '暂停'; $('#playBtn').classList.add('primary'); }
  $('#playBtn').onclick = function () { if (playTimer || !img) { stopPlay(); return; } readParams(); sel = (sel + 1) % P.count; render(); restartPlay(); };
  $('#onion').addEventListener('change', redraw);
  ctx.onCleanup(stopPlay);

  // 图片载入与识别
  $('#pickImg').onclick = function () { $('#imgFile').click(); };
  $('#imgFile').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (imgURL) URL.revokeObjectURL(imgURL);
    imgURL = URL.createObjectURL(f); imgName = f.name || 'spritesheet.png';
    var im = new Image();
    im.onload = function () { img = im; $('#noImg').style.display = ''; render(); GK.toast('已载入 ' + im.naturalWidth + '×' + im.naturalHeight); };
    im.onerror = function () { GK.toast('图片读取失败', 'err'); };
    im.src = imgURL;
  });
  $('#noImg').onclick = function () { stopPlay(); img = null; lastDetect = null; if (imgURL) { URL.revokeObjectURL(imgURL); imgURL = null; } $('#imgFile').value = ''; $('#noImg').style.display = 'none'; renderAutoResults(); render(); };

  // 固定网格识别：没有透明间隔或透明内容无法给出均匀网格时，用边缘变化周期猜网格（原逻辑）
  function edgeGridGuess(W, H, d) {
    var colDiff = new Float64Array(W), rowDiff = new Float64Array(H), x, y, idx, p;
    var stepY = H > 1024 ? 2 : 1, stepX = W > 1024 ? 2 : 1;
    for (y = 0; y < H; y += stepY) {
      for (x = 1; x < W; x++) {
        idx = (y * W + x) * 4; p = idx - 4;
        colDiff[x] += Math.abs(d[idx] - d[p]) + Math.abs(d[idx + 1] - d[p + 1]) + Math.abs(d[idx + 2] - d[p + 2]) + Math.abs(d[idx + 3] - d[p + 3]);
      }
    }
    for (x = 0; x < W; x += stepX) {
      for (y = 1; y < H; y++) {
        idx = (y * W + x) * 4; p = idx - W * 4;
        rowDiff[y] += Math.abs(d[idx] - d[p]) + Math.abs(d[idx + 1] - d[p + 1]) + Math.abs(d[idx + 2] - d[p + 2]) + Math.abs(d[idx + 3] - d[p + 3]);
      }
    }
    function periodDiv(len, diff) {
      var maxCells = Math.min(64, len);
      for (var cells = maxCells; cells >= 2; cells--) {
        if (len % cells) continue;
        var pp = len / cells; if (pp < 2) continue;
        var n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, matched = 0, k;
        for (k = 1; k + pp < len; k++) {
          var a = diff[k], b = diff[k + pp];
          n++; sx += a; sy += b; sxx += a * a; syy += b * b; sxy += a * b;
          if (a > 1e-6 && b > 1e-6) matched++;
        }
        if (n < 4 || matched < 2) continue;
        var va = sxx - sx * sx / n, vb = syy - sy * sy / n;
        if (va <= 1e-6 || vb <= 1e-6) continue;
        var r = (sxy - sx * sy / n) / Math.sqrt(va * vb);
        if (r >= 0.86) return { cells: cells, size: pp, score: r };
      }
      return null;
    }
    function bestDiv(len, diff) {
      var avg = 0, k; for (k = 1; k < len; k++) avg += diff[k]; avg /= Math.max(1, len - 1);
      if (avg < 1e-6) return null;
      var best = null;
      for (var cells = 2; cells <= 64 && cells <= len; cells++) {
        if (len % cells) continue;
        var size = len / cells, sum = 0, mn = Infinity, mx = -Infinity, leak = 0;
        for (k = 1; k < len; k++) {
          var dv = diff[k];
          if (k % size === 0) { sum += dv; if (dv < mn) mn = dv; if (dv > mx) mx = dv; }
          else if (dv > leak) leak = dv;
        }
        var avgB = sum / (cells - 1);
        var consistency = mx > 1e-6 ? mn / mx : 0;
        var purity = avgB / (avgB + 1.2 * leak);
        var score = (avgB / avg) * (0.55 + 0.45 * consistency) * purity;
        if (!best || score > best.score + 0.02 || (Math.abs(score - best.score) <= 0.02 && cells > best.cells)) best = { cells: cells, size: size, score: score };
      }
      return best;
    }
    var bx = periodDiv(W, colDiff), by = periodDiv(H, rowDiff);
    if (!bx && !by) {
      bx = bestDiv(W, colDiff); by = bestDiv(H, rowDiff);
      if (bx && bx.score < 1.25) bx = null;
      if (by && by.score < 1.25) by = null;
    }
    var tx = !!bx, ty = !!by;
    if (!tx && !ty) return null;
    function nearestDiv(len, target) {
      var bestN = 1, bestD = Infinity;
      for (var n = 1; n <= 64 && n <= len; n++) {
        if (len % n) continue;
        var sz = len / n, dd = Math.abs(sz - target) / Math.max(1, target);
        if (dd < bestD) { bestD = dd; bestN = n; }
      }
      return bestN;
    }
    var colsE, rowsE, fwE, fhE;
    if (tx && ty) { colsE = bx.cells; rowsE = by.cells; fwE = bx.size; fhE = by.size; }
    else if (tx) {
      colsE = bx.cells; fwE = bx.size;
      rowsE = nearestDiv(H, fwE); fhE = H / rowsE;
    } else {
      rowsE = by.cells; fhE = by.size;
      colsE = nearestDiv(W, fhE); fwE = W / colsE;
    }
    return { fw: Math.round(fwE), fh: Math.round(fhE), cols: colsE, rows: rowsE, count: Math.min(2000, Math.max(1, colsE * rowsE)), margin: 0, gap: 0, gapY: 0, ox: 0, oy: 0 };
  }

  // 同时计算两类结果：① 按网格切（固定帧宽高）② 按内容包围盒切（透明间隔）
  function buildAutoGuesses() {
    var W = img.naturalWidth, H = img.naturalHeight;
    var cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H;
    var g2 = cvs.getContext('2d'); g2.drawImage(img, 0, 0);
    var d = g2.getImageData(0, 0, W, H).data;
    var hasTrans = false, i;
    for (i = 3; i < d.length; i += 4) if (d[i] < 10) { hasTrans = true; break; }
    function colHas(x) { for (var y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 10) return true; return false; }
    function rowHas(y) { for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 10) return true; return false; }
    function segs(len, fn) {
      var arr = [], inS = false, st = 0;
      for (var k = 0; k < len; k++) {
        var h = fn(k);
        if (h && !inS) { inS = true; st = k; }
        else if (!h && inS) { inS = false; arr.push([st, k - 1]); }
      }
      if (inS) arr.push([st, len - 1]);
      return arr;
    }
    function median(a) { var s = a.slice().sort(function (p, q) { return p - q; }); return s[Math.floor(s.length / 2)]; }
    var xs = hasTrans ? segs(W, colHas) : [], ys = hasTrans ? segs(H, rowHas) : [];
    var content = null, grid = null;
    if (hasTrans && xs.length && ys.length && (xs.length >= 2 || ys.length >= 2)) {
      var ws = xs.map(function (s) { return s[1] - s[0] + 1; }), hs = ys.map(function (s) { return s[1] - s[0] + 1; });
      var fwT = median(ws), fhT = median(hs);
      var gapsX = [], gapsY = [];
      for (var a = 1; a < xs.length; a++) gapsX.push(xs[a][0] - xs[a - 1][1] - 1);
      for (var b = 1; b < ys.length; b++) gapsY.push(ys[b][0] - ys[b - 1][1] - 1);
      var gxT = gapsX.length ? median(gapsX) : 0, gyT = gapsY.length ? median(gapsY) : 0;
      var marginXT = Math.min(xs[0][0], W - 1 - xs[xs.length - 1][1]);
      var marginYT = Math.min(ys[0][0], H - 1 - ys[ys.length - 1][1]);
      var marginT = Math.max(0, Math.min(marginXT, marginYT));
      var colsT = Math.max(1, xs.length), rowsT = Math.max(1, ys.length);
      content = { fw: fwT, fh: fhT, cols: colsT, rows: rowsT, count: Math.min(2000, Math.max(1, colsT * rowsT)), margin: marginT, gap: gxT, gapY: gyT, ox: 0, oy: 0 };
    }
    if (hasTrans && (xs.length || ys.length)) {
      function pitchOf(arr) { if (arr.length < 2) return null; var ds = []; for (var k = 1; k < arr.length; k++) ds.push(arr[k][0] - arr[k - 1][0]); return median(ds); }
      var px = pitchOf(xs), py = pitchOf(ys);
      function fitAxis(len, pitch, nContent) {
        var best = null;
        if (nContent >= 2 && len % nContent === 0) {
          var sz0 = len / nContent;
          if (sz0 >= 2 && (!pitch || Math.abs(sz0 - pitch) <= Math.max(1, sz0 * 0.35))) best = { cells: nContent, size: sz0 };
        }
        if (pitch) {
          for (var n = 2; n <= 64 && n <= len; n++) {
            if (len % n) continue;
            var sz = len / n; if (sz < 2) continue;
            var dl = Math.abs(sz - pitch);
            if (dl <= Math.max(1, pitch * 0.2) && (!best || dl < Math.abs(best.size - pitch))) best = { cells: n, size: sz };
          }
        }
        return best;
      }
      function nearAxis(len, target) {
        var best = null;
        for (var n = 1; n <= 64 && n <= len; n++) {
          if (len % n) continue;
          var sz = len / n; if (sz < 2) continue;
          var dl = Math.abs(sz - target);
          if (!best || dl < best.d) best = { d: dl, cells: n, size: sz };
        }
        return best && best.d <= Math.max(1, target * 0.2) ? best : null;
      }
      var ax = fitAxis(W, px, xs.length), ay = fitAxis(H, py, ys.length);
      if (ax && !ay) ay = nearAxis(H, ax.size);
      if (ay && !ax) ax = nearAxis(W, ay.size);
      if (ax && ay) {
        var medW = median(xs.map(function (s) { return s[1] - s[0] + 1; }));
        var medH = median(ys.map(function (s) { return s[1] - s[0] + 1; }));
        if (ax.size >= medW && ay.size >= medH) {
          grid = { fw: Math.round(ax.size), fh: Math.round(ay.size), cols: ax.cells, rows: ay.cells, count: Math.min(2000, Math.max(1, ax.cells * ay.cells)), margin: 0, gap: 0, gapY: 0, ox: 0, oy: 0 };
        }
      }
    }
    if (!grid) grid = edgeGridGuess(W, H, d);
    return { grid: grid, content: content };
  }
  function guessText(g) { return '帧 ' + g.fw + '×' + g.fh + '，' + g.cols + ' 列 × ' + g.rows + ' 行，共 ' + g.count + ' 帧'; }
  function applyGuess(g) {
    if (!g) return false;
    $('#fw').value = g.fw; $('#fh').value = g.fh; $('#cols').value = g.cols; $('#count').value = g.count;
    $('#margin').value = g.margin; $('#gap').value = g.gap; $('#gapY').value = g.gapY; $('#ox').value = g.ox || 0; $('#oy').value = g.oy || 0;
    sel = 0; render();
    return true;
  }
  function renderAutoResults() {
    var box = $('#autoResult');
    if (!lastDetect || (!lastDetect.grid && !lastDetect.content)) { box.style.display = 'none'; box.innerHTML = ''; return; }
    var rows = '';
    [['grid', '按网格切（固定帧宽高）'], ['content', '按内容包围盒切（透明间隔）']].forEach(function (pair) {
      var key = pair[0], g = lastDetect[key];
      if (!g) { rows += '<div class="auto-line" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px"><b>' + pair[1] + '</b><span class="hint" style="margin:0">未检测到可用结果</span></div>'; return; }
      rows += '<div class="auto-line" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px"><b>' + pair[1] + '</b><span class="mono" style="font-family:var(--mono);font-size:11px">' + guessText(g) + '</span><span class="hint" style="margin:0">间距 ' + g.gap + '×' + g.gapY + '，边距 ' + g.margin + '</span>' +
        (lastDetect.applied === key ? '<span class="pill acc">当前采用</span>' : '<button class="btn xs" data-apply-guess="' + key + '">采用</button>') + '</div>';
    });
    box.innerHTML = '<div style="font-weight:600;color:var(--text)">自动识别结果</div>' + rows;
    box.style.display = '';
  }
  function autoDetect() {
    if (!img) { GK.toast('请先载入精灵图', 'err'); return; }
    var res = buildAutoGuesses();
    lastDetect = { grid: res.grid, content: res.content, applied: null };
    var want = $('#detectMode').value;
    var chosen = lastDetect[want] || lastDetect.grid || lastDetect.content;
    if (!chosen) { lastDetect = null; renderAutoResults(); GK.toast('未检测到明显的固定网格或内容间隔，请手动填写帧宽高、行列与间距', 'err'); return; }
    var usedKey = lastDetect[want] ? want : (lastDetect.grid ? 'grid' : 'content');
    applyGuess(chosen);
    lastDetect.applied = usedKey;
    renderAutoResults();
    var tip = usedKey === 'grid'
      ? '已按网格切识别：' + guessText(chosen) + '（固定帧宽高）'
      : '已按内容包围盒识别：' + guessText(chosen) + '（按每格内容并集）';
    if (usedKey !== want) tip = '未找到均匀网格，已改用' + (usedKey === 'content' ? '按内容包围盒切' : '按网格切') + '：' + guessText(chosen);
    GK.toast(tip);
  }
  $('#autoDetect').onclick = autoDetect;
  $('#autoResult').addEventListener('click', function (e) {
    var b = e.target.closest('[data-apply-guess]'); if (!b || !lastDetect) return;
    var key = b.dataset.applyGuess, g = lastDetect[key]; if (!g) return;
    $('#detectMode').value = key;
    applyGuess(g);
    lastDetect.applied = key;
    renderAutoResults();
    GK.toast('已采用' + (key === 'grid' ? '按网格切' : '按内容包围盒切') + '：' + guessText(g));
  });

  // 导出 PNG / ZIP
  function framePngBlob(f) {
    return new Promise(function (resolve, reject) {
      if (!img) { reject(new Error('请先载入精灵图')); return; }
      var cvs = document.createElement('canvas'); cvs.width = f.w; cvs.height = f.h; var g2 = cvs.getContext('2d');
      g2.clearRect(0, 0, f.w, f.h); g2.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      if (cvs.toBlob) cvs.toBlob(function (b) { b ? resolve(b) : reject(new Error('PNG 生成失败')); }, 'image/png'); else resolve(new Blob([cvs.toDataURL('image/png')], { type: 'image/png' }));
    });
  }
  var CRC_T = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    var enc = new TextEncoder(), now = new Date(), dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF, dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), len = f.data.length;
      var lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true); dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true); dv.setUint32(14, crc, true); dv.setUint32(18, len, true); dv.setUint32(22, len, true); dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true); lh.set(name, 30);
      parts.push(lh, f.data);
      var ch = new Uint8Array(46 + name.length), cv2 = new DataView(ch.buffer);
      cv2.setUint32(0, 0x02014b50, true); cv2.setUint16(4, 20, true); cv2.setUint16(6, 20, true); cv2.setUint16(8, 0x0800, true); cv2.setUint16(10, 0, true); cv2.setUint16(12, dosTime, true); cv2.setUint16(14, dosDate, true); cv2.setUint32(16, crc, true); cv2.setUint32(20, len, true); cv2.setUint32(24, len, true); cv2.setUint16(28, name.length, true); cv2.setUint32(42, offset, true); ch.set(name, 46);
      central.push(ch); offset += lh.length + len;
    });
    var cdSize = central.reduce(function (s, a) { return s + a.length; }, 0), eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [eocd]), { type: 'application/zip' });
  }
  $('#dlPng').onclick = function () {
    if (!img) { GK.toast('请先载入精灵图', 'err'); return; }
    readParams(); var f = frameAt(sel);
    framePngBlob(f).then(function (blob) { GK.download(f.name + '.png', blob, 'image/png'); GK.toast('已导出 ' + f.name + '.png'); }).catch(function (e) { GK.toast(e.message, 'err'); });
  };
  $('#dlZip').onclick = function () {
    if (!img) { GK.toast('请先载入精灵图', 'err'); return; }
    readParams(); var jobs = [], btn = this, oldText = btn.textContent;
    var n = Math.min(P.count, 2000); btn.disabled = true; btn.textContent = '正在导出 0/' + n;
    var idx = 0;
    function next() {
      if (idx >= n) {
        Promise.all(jobs).then(function (files) { GK.download('frames-' + P.cols + 'x' + P.rows + '.zip', zipStore(files), 'application/zip'); btn.disabled = false; btn.textContent = oldText; GK.toast('已导出 ' + n + ' 帧 PNG（ZIP）'); }).catch(function (e) { btn.disabled = false; btn.textContent = oldText; GK.toast(e.message, 'err'); });
        return;
      }
      var f = frameAt(idx++); btn.textContent = '正在导出 ' + idx + '/' + n;
      jobs.push(framePngBlob(f).then(function (blob) { return blob.arrayBuffer().then(function (ab) { return { name: f.name + '.png', data: new Uint8Array(ab) }; }); }));
      setTimeout(next, 0);
    }
    next();
  };
  $('#cpSel').onclick = function () { var f = frameAt(sel); GK.copy(JSON.stringify({ name: f.name, x: f.x, y: f.y, w: f.w, h: f.h, pivotX: P.px, pivotY: P.py })); };
  $('#cpJson').onclick = function () { GK.copy($('#jsonOut').value); };
  $('#dlJson').onclick = function () { GK.download('frames-' + $('#fmtSel').value + '.json', $('#jsonOut').value, 'application/json'); };

  ctx.onTheme(function () { redraw(); });
  ctx.onCleanup(function () { stopPlay(); if (imgURL) URL.revokeObjectURL(imgURL); });
  ctx.registerState({
    get: function () { return { order: order, fmt: $('#fmtSel').value }; },
    set: function (s) { if (!s) return; if (s.order) { order = s.order; Array.prototype.forEach.call(root.querySelectorAll('#orderSeg button'), function (x) { x.classList.toggle('on', x.dataset.o === order); }); } if (s.fmt) $('#fmtSel').value = s.fmt; }
  });
  render();
});
