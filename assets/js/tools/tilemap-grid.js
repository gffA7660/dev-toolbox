/* Tile 地图格子计算器 v2：正交/等距斜格 + 整数倍建议尺寸 + 图层/层高 + 相机可见范围 + chunk 与内存估算 + Tiled TMX / CSV 图层 / 瓦片贴图预览 */
GK.registerTool('tilemap-grid', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">地图与 Tile 尺寸 <small>MAP &amp; TILE SIZE</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end;gap:12px;margin-bottom:10px">
            <div class="f" style="flex:none;width:170px;margin:0"><span>网格类型</span><select id="proj"><option value="ortho">正交方格 orthogonal</option><option value="iso">等距斜格 isometric</option></select></div>
            <div id="isoWrap" class="rowf" style="flex:1;gap:10px;align-items:flex-end;display:none">
              <label class="f" style="flex:1;margin:0"><span>等距列数 <em>菱形列</em></span><input type="number" id="isoCols" value="20" min="1" max="500" step="1"></label>
              <label class="f" style="flex:1;margin:0"><span>等距行数 <em>菱形行</em></span><input type="number" id="isoRows" value="20" min="1" max="500" step="1"></label>
            </div>
            <label class="btn sm ghost" style="cursor:pointer;flex:none;margin-bottom:1px">载入瓦片贴图<input type="file" id="tileImgFile" accept="image/*" style="display:none"></label>
            <button class="btn sm ghost" id="noTileImg" style="flex:none;display:none">移除贴图</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">
            <label class="f" style="margin:0"><span>地图宽 <em>px（等距模式为屏幕兜底尺寸，仅作参考）</em></span><input type="number" id="mw" value="1920" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>地图高 <em>px</em></span><input type="number" id="mh" value="1080" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>Tile 宽 <em>px（等距为菱形宽）</em></span><input type="number" id="tw" value="64" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>Tile 高 <em>px（等距为菱形高）</em></span><input type="number" id="th" value="64" min="1" step="1"></label>
          </div>
          <div class="rowf" style="margin-top:12px;align-items:center;flex-wrap:wrap">
            <span class="mini-label" style="margin:0">预设</span>
            <button class="btn xs ghost" data-p="1920,1080,64,64">1920×1080 / 64</button>
            <button class="btn xs ghost" data-p="1920,1080,32,32">1920×1080 / 32</button>
            <button class="btn xs ghost" data-p="3840,2160,16,16">4K / 16</button>
            <button class="btn xs ghost" data-p="1000,700,48,48">1000×700 / 48</button>
            <button class="btn xs ghost" data-p="512,512,32,32">512 方块 / 32</button>
          </div>
          <div class="tnote" style="margin-top:10px">行列数按 <b>向上取整</b>：边缘不足一格的部分也会算作一格，并在下方提示剩余像素。等距模式按菱形排布，整图包围盒宽 = (列+行)×Tile宽/2，高 = (列+行)×Tile高/2。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">计算结果 <small>RESULTS</small><span class="ph-r"><span class="pill" id="fitPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="sCols">—</b><span>列数（横向格子）</span></div>
            <div class="stat acc"><b id="sRows">—</b><span>行数（纵向格子）</span></div>
            <div class="stat"><b id="sTotal">—</b><span>总格子数</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="sRx">—</b><span>横向边界余数</span></div>
            <div class="stat"><b id="sRy">—</b><span>纵向边界余数</span></div>
            <div class="stat"><b id="sUsed" style="font-size:13px;line-height:1.7">—</b><span>实际占用像素</span></div>
          </div>
          <div class="tnote" id="fitNote" style="margin-top:10px"></div>
          <div class="out" id="sugBox" style="margin-top:8px"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">图层 · 层高 · Chunk · 相机 <small>LAYERS · CHUNKS · CAMERA</small></div>
        <div class="tpanel-b">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
            <label class="f" style="margin:0"><span>图层数 <em>layers</em></span><input type="number" id="layers" value="3" min="1" max="64" step="1"></label>
            <label class="f" style="margin:0"><span>每层高度 <em>px · 层高</em></span><input type="number" id="layerH" value="64" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>Chunk 边长 <em>tile 数</em></span><input type="number" id="chunkSize" value="16" min="1" max="256" step="1"></label>
            <label class="f" style="margin:0"><span>每格字节数 <em>估算用</em></span><input type="number" id="bytesPer" value="4" min="1" step="1"></label>
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:10px">
            <label class="f" style="margin:0"><span>相机 X <em>px</em></span><input type="number" id="camX" value="0" step="1"></label>
            <label class="f" style="margin:0"><span>相机 Y <em>px</em></span><input type="number" id="camY" value="0" step="1"></label>
            <label class="f" style="margin:0"><span>相机宽 <em>px</em></span><input type="number" id="camW" value="1280" min="1" step="1"></label>
            <label class="f" style="margin:0"><span>相机高 <em>px</em></span><input type="number" id="camH" value="720" min="1" step="1"></label>
          </div>
          <div class="out" id="extraOut" style="margin-top:10px"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">每格像素边界 <small>CELL BOUNDS</small><span class="ph-r"><span class="pill" id="cellPill">—</span></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:270px;border:none;border-radius:0">
            <table class="tbl"><thead><tr><th>格子 #</th><th>列, 行</th><th class="num">x</th><th class="num">y</th><th class="num">w</th><th class="num">h</th><th class="num">x2</th><th class="num">y2</th></tr></thead><tbody id="cellBody"></tbody></table>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">地图网格预览 <small>PREVIEW</small><span class="ph-r"><span class="pill" id="pvPill">—</span></span></div>
        <div class="tpanel-b">
          <div id="cvWrap" style="position:relative"><canvas id="cv" style="display:block;border-radius:6px;cursor:crosshair"></canvas></div>
          <div class="hint" id="hoverInfo" style="margin-top:8px;min-height:18px">把鼠标移到预览图上可查看对应的格子坐标与像素范围。</div>
          <div class="hint" style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap"><span><i style="display:inline-block;width:10px;height:10px;background:var(--panel2);border:1px solid var(--line2);margin-right:4px;vertical-align:-1px"></i>完整格子</span><span><i style="display:inline-block;width:10px;height:10px;background:var(--accent-s);border:1px solid var(--accent);margin-right:4px;vertical-align:-1px"></i>边缘不足一格的剩余区域 / 当前悬停格</span></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">边界数组与导出 <small>TMX · CSV · JSON</small>
          <span class="ph-r" style="display:flex;gap:5px;flex-wrap:wrap"><button class="btn xs ghost" id="cpEdges">复制边界数组</button><button class="btn xs ghost" id="cpJson">复制每格 JSON</button><button class="btn xs" id="dlJson">下载 .json</button></span>
        </div>
        <div class="tpanel-b">
          <div class="out" id="edgesOut" style="max-height:150px"></div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end;gap:8px;flex-wrap:wrap">
            <label class="f" style="flex:none;width:120px;margin:0"><span>CSV 图层</span><select id="csvLayer"></select></label>
            <button class="btn sm" id="dlCsv">下载 CSV 图层</button>
            <button class="btn sm" id="dlTmx">下载 Tiled TMX</button>
            <button class="btn sm ghost" id="cpTmx">复制 TMX</button>
          </div>
          <div class="hint" style="margin-top:8px">xEdges / yEdges 为每列 / 每行的起止像素坐标（长度 = 格子数 + 1）；CSV 图层为 cols × rows 的 0 矩阵（0 = 空瓦片），可直接导入 Tiled 的图块层；TMX 内嵌 tileset 占位（tiles.png 512×512，可自行替换）。</div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var cv = $('#cv'), wrap = $('#cvWrap'), g = cv.getContext('2d');
  var M = {}, L = { x: 0, y: 0, s: 1 }, hoverCell = null, tileImg = null, tileURL = null;
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }
  function num(id, min, def) { var v = Math.round(parseFloat($(id).value)); if (!isFinite(v)) v = def; return Math.max(min, Math.min(100000, v)); }

  function cellRect(c, r) {
    if (M.iso) {
      var cx = (c - r) * M.tw / 2 + M.rows * M.tw / 2, cy = (c + r) * M.th / 2 + M.th / 2;
      return { x: cx - M.tw / 2, y: cy - M.th / 2, w: M.tw, h: M.th, cx: cx, cy: cy };
    }
    var x = c * M.tw, y = r * M.th;
    return { x: x, y: y, w: Math.min(M.tw, M.w - x), h: Math.min(M.th, M.h - y) };
  }
  function cellPath(cr) {
    if (!M.iso) { g.rect(cr.x, cr.y, cr.w, cr.h); return; }
    g.moveTo(cr.cx, cr.y); g.lineTo(cr.x + cr.w, cr.cy); g.lineTo(cr.cx, cr.y + cr.h); g.lineTo(cr.x, cr.cy); g.closePath();
  }
  function layout() {
    var dpr = window.devicePixelRatio || 1, W = Math.max(320, wrap.clientWidth || 560), H = 350;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var pad = 18, s = Math.min((W - pad * 2) / Math.max(1, M.bw), (H - pad * 2) / Math.max(1, M.bh));
    var dw = M.bw * s, dh = M.bh * s, ox = (W - dw) / 2, oy = (H - dh) / 2;
    L = { x: ox, y: oy, s: s, dw: dw, dh: dh, W: W, H: H };
    var bg = cssVar('--panel2'), line = cssVar('--line'), line2 = cssVar('--line2'), accent = cssVar('--accent'), cellA = cssVar('--field'), cellB = cssVar('--panel2'), ink = cssVar('--muted');
    g.clearRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = cellA; g.fillRect(ox, oy, dw, dh);
    var dense = M.cols > 140 || M.rows > 110;
    if (!dense) {
      for (var r = 0; r < M.rows; r++) for (var c = 0; c < M.cols; c++) {
        var cr = cellRect(c, r);
        if ((r + c) % 2 === 1) { g.fillStyle = cellB; g.beginPath(); cellPath(cr); g.fill(); }
        if (tileImg) {
          g.save(); g.beginPath(); cellPath(cr); g.clip();
          try { g.drawImage(tileImg, ox + cr.x * s, oy + cr.y * s, cr.w * s, cr.h * s); } catch (e) { }
          g.restore();
        }
      }
    }
    g.strokeStyle = line; g.lineWidth = 1;
    if (M.iso) {
      for (var ri = 0; ri < M.rows; ri++) for (var ci = 0; ci < M.cols; ci++) { g.beginPath(); cellPath(cellRect(ci, ri)); g.stroke(); }
      if (M.cols * M.rows > 4000) { g.strokeStyle = line2; g.strokeRect(ox, oy, dw, dh); }
    } else {
      g.beginPath();
      for (var c2 = 0; c2 <= M.cols; c2++) { var xx = Math.round(ox + c2 * M.tw * s) + .5; g.moveTo(xx, oy); g.lineTo(xx, oy + dh); }
      for (var r2 = 0; r2 <= M.rows; r2++) { var yy = Math.round(oy + r2 * M.th * s) + .5; g.moveTo(ox, yy); g.lineTo(ox + dw, yy); }
      g.stroke();
      if (M.rx > 0) { var rx0 = M.w - M.rx; g.fillStyle = 'rgba(242,97,26,.22)'; g.fillRect(ox + rx0 * s, oy, M.rx * s, dh); g.strokeStyle = accent; g.lineWidth = 1.5; g.strokeRect(Math.round(ox + rx0 * s) + .5, Math.round(oy) + .5, Math.round(M.rx * s), Math.round(dh)); }
      if (M.ry > 0) { var ry0 = M.h - M.ry; g.fillStyle = 'rgba(242,97,26,.22)'; g.fillRect(ox, oy + ry0 * s, dw, M.ry * s); g.strokeStyle = accent; g.lineWidth = 1.5; g.strokeRect(Math.round(ox) + .5, Math.round(oy + ry0 * s) + .5, Math.round(dw), Math.round(M.ry * s)); }
    }
    // 悬停高亮
    if (hoverCell) {
      var hc = cellRect(hoverCell.c, hoverCell.r);
      g.fillStyle = 'rgba(242,97,26,.28)'; g.strokeStyle = accent; g.lineWidth = 2; g.beginPath(); cellPath(hc); g.fill(); g.stroke();
    }
    g.strokeStyle = line2; g.lineWidth = 1; g.strokeRect(Math.round(ox) + .5, Math.round(oy) + .5, Math.round(dw), Math.round(dh));
    g.fillStyle = ink; g.font = '11px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText((M.iso ? '等距 ' : '') + Math.round(M.bw) + ' × ' + Math.round(M.bh) + ' px  ·  ' + M.cols + ' 列 × ' + M.rows + ' 行', W / 2, Math.min(H - 14, oy + dh + 5));
  }
  function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }
  function visibleRange() {
    var cx = parseFloat($('#camX').value) || 0, cy = parseFloat($('#camY').value) || 0, cw = Math.max(1, parseFloat($('#camW').value) || 1280), ch = Math.max(1, parseFloat($('#camH').value) || 720);
    if (!M.iso) {
      var c0 = Math.max(0, Math.floor(cx / M.tw)), c1 = Math.min(M.cols - 1, Math.ceil((cx + cw) / M.tw) - 1);
      var r0 = Math.max(0, Math.floor(cy / M.th)), r1 = Math.min(M.rows - 1, Math.ceil((cy + ch) / M.th) - 1);
      if (c1 < c0 || r1 < r0) return { text: '相机范围 [ ' + cx + ', ' + cy + ' → ' + (cx + cw) + ', ' + (cy + ch) + ' ] 在地图外，可见 0 格', count: 0 };
      return { text: '相机范围 [ ' + cx + ', ' + cy + ' → ' + (cx + cw) + ', ' + (cy + ch) + ' ] 可见列 ' + c0 + '~' + c1 + '（' + (c1 - c0 + 1) + ' 列），行 ' + r0 + '~' + r1 + '（' + (r1 - r0 + 1) + ' 行），共 ' + ((c1 - c0 + 1) * (r1 - r0 + 1)) + ' 格', count: (c1 - c0 + 1) * (r1 - r0 + 1) };
    }
    var cnt = 0;
    for (var r = 0; r < M.rows; r++) for (var c = 0; c < M.cols; c++) { var cr = cellRect(c, r); if (cr.x + cr.w > cx && cr.x < cx + cw && cr.y + cr.h > cy && cr.y < cy + ch) cnt++; }
    return { text: '相机范围 [ ' + cx + ', ' + cy + ' → ' + (cx + cw) + ', ' + (cy + ch) + ' ]（等距按菱形包围盒相交估算）可见约 ' + cnt + ' 格 / 共 ' + M.total + ' 格', count: cnt };
  }

  function calc() {
    M.iso = $('#proj').value === 'iso';
    M.tw = num('#tw', 1, 64); M.th = num('#th', 1, 64);
    if (M.iso) {
      M.cols = Math.max(1, Math.min(500, Math.round(parseFloat($('#isoCols').value) || 20))); M.rows = Math.max(1, Math.min(500, Math.round(parseFloat($('#isoRows').value) || 20)));
      M.w = (M.cols + M.rows) * M.tw / 2; M.h = (M.cols + M.rows) * M.th / 2; M.rx = 0; M.ry = 0;
      M.bw = M.w; M.bh = M.h;
      $('#sRx').textContent = '—'; $('#sRy').textContent = '—'; $('#sUsed').textContent = Math.round(M.bw) + '×' + Math.round(M.bh);
      $('#fitPill').textContent = '等距斜格 · 无需裁切'; $('#fitPill').className = 'pill acc';
      $('#fitNote').innerHTML = '等距斜格：<b>' + M.cols + ' 列 × ' + M.rows + ' 行</b> 个菱形（每个 ' + M.tw + '×' + M.th + ' px），整图包围盒 <b>' + Math.round(M.bw) + ' × ' + Math.round(M.bh) + ' px</b>。屏幕坐标换算：screenX = (col − row) × ' + (M.tw / 2) + ' + ' + Math.round(M.rows * M.tw / 2) + '，screenY = (col + row) × ' + (M.th / 2) + ' + ' + (M.th / 2) + '。';
      $('#sugBox').textContent = '[等距尺寸建议]\n  按列/行菱形排布，整图宽 = (列+行)×' + (M.tw / 2) + ' = ' + Math.round(M.bw) + ' px，高 = (列+行)×' + (M.th / 2) + ' = ' + Math.round(M.bh) + ' px；需要贴图集时按这个包围盒取整到 2 的幂（' + Math.pow(2, Math.ceil(Math.log2(Math.max(1, M.bw)))) + ' × ' + Math.pow(2, Math.ceil(Math.log2(Math.max(1, M.bh)))) + '）。';
    } else {
      M.w = num('#mw', 1, 1920); M.h = num('#mh', 1, 1080);
      M.cols = Math.ceil(M.w / M.tw); M.rows = Math.ceil(M.h / M.th);
      M.rx = M.w % M.tw; M.ry = M.h % M.th; M.bw = M.w; M.bh = M.h;
      var fullCols = Math.floor(M.w / M.tw), fullRows = Math.floor(M.h / M.th);
      $('#sRx').textContent = M.rx + ' px'; $('#sRy').textContent = M.ry + ' px';
      $('#sUsed').textContent = (M.cols * M.tw) + '×' + (M.rows * M.th);
      $('#fitPill').textContent = (M.rx === 0 && M.ry === 0) ? '刚好整除' : '含不足一格的部分'; $('#fitPill').className = 'pill ' + ((M.rx === 0 && M.ry === 0) ? 'good' : 'warn');
      var notes = [];
      if (M.rx === 0 && M.ry === 0) notes.push('<b>完美贴合</b>：地图尺寸刚好是 tile 尺寸的整数倍，没有剩余像素。');
      else { notes.push('横向：' + M.w + ' ÷ ' + M.tw + ' = ' + fullCols + ' 格余 <b>' + M.rx + ' px</b>；纵向：' + M.h + ' ÷ ' + M.th + ' = ' + fullRows + ' 格余 <b>' + M.ry + ' px</b>。'); notes.push('最后一行 / 最后一列是不完整的格子（宽或高等于余数），总格子数 = ceil(' + M.w + '/' + M.tw + ') × ceil(' + M.h + '/' + M.th + ') = ' + M.total + '。'); }
      $('#fitNote').innerHTML = notes.join('<br>');
      function sug(len, t, axis) {
        var down = Math.floor(len / t) * t, up = Math.ceil(len / t) * t;
        if (len % t === 0) return '  ' + axis + ' ' + len + ' px 已是 ' + t + ' 的整数倍（' + (len / t) + ' 格）';
        return '  ' + axis + ' ' + len + ' px：裁到 ' + down + ' px（少 ' + (len - down) + ' px / ' + Math.floor(len / t) + ' 格）或扩到 ' + up + ' px（多 ' + (up - len) + ' px / ' + Math.ceil(len / t) + ' 格）';
      }
      $('#sugBox').textContent = '[整数倍建议尺寸]\n' + sug(M.w, M.tw, '宽') + '\n' + sug(M.h, M.th, '高');
    }
    M.total = M.cols * M.rows;
    $('#sCols').textContent = M.cols + ' 列'; $('#sRows').textContent = M.rows + ' 行'; $('#sTotal').textContent = M.total.toLocaleString() + ' 格';

    // 图层 / chunk / 内存 / 相机
    var layers = Math.max(1, Math.min(64, Math.round(parseFloat($('#layers').value) || 3)));
    var layerH = Math.max(1, Math.round(parseFloat($('#layerH').value) || 64));
    var chunk = Math.max(1, Math.round(parseFloat($('#chunkSize').value) || 16));
    var bpt = Math.max(1, Math.round(parseFloat($('#bytesPer').value) || 4));
    var cc = Math.ceil(M.cols / chunk), cr = Math.ceil(M.rows / chunk), chunks = cc * cr, mem = M.total * layers * bpt;
    var layerLines = [];
    for (var li = 0; li < Math.min(layers, 8); li++) layerLines.push('L' + li + '  y=' + (li * layerH) + '~' + ((li + 1) * layerH));
    if (layers > 8) layerLines.push('…共 ' + layers + ' 层');
    // 更新 CSV 图层下拉
    var selL = $('#csvLayer'); var curVal = selL.value || '1';
    var optH = ''; for (var l2 = 1; l2 <= layers; l2++) optH += '<option value="' + l2 + '">图层 ' + l2 + '</option>';
    selL.innerHTML = optH; selL.value = String(Math.min(layers, Math.max(1, parseInt(curVal) || 1)));
    var vis = visibleRange();
    $('#extraOut').textContent = '[图层 / 层高]\n  共 ' + layers + ' 层，每层 ' + M.total.toLocaleString() + ' 格，每层高 ' + layerH + ' px；层叠预览：' + layerLines.join('，') + '\n' +
      '  图层总高度（像素叠放）= ' + (layers * layerH) + ' px\n[Chunk 区块]\n  每块 ' + chunk + '×' + chunk + ' 格 → ' + M.cols + ' 列 × ' + M.rows + ' 行 共划分为 ' + cc + ' × ' + cr + ' = ' + chunks.toLocaleString() + ' 个 chunk；末列/末行块可能不满\n[内存估算]\n  总格数 ' + M.total.toLocaleString() + ' × ' + layers + ' 层 × ' + bpt + ' 字节/格 = ' + fmtBytes(mem) + '（' + mem.toLocaleString() + ' 字节）；若每格 8 字节（gid + 标志位）约 ' + fmtBytes(mem * 2) + '\n[相机可见 tile 范围]\n  ' + vis.text;
    M.visCount = vis.count;
    // 每格表
    var lim = Math.min(M.total, 300), h = '';
    for (var i = 0; i < lim; i++) {
      var c = i % M.cols, r = Math.floor(i / M.cols), cr3 = cellRect(c, r);
      h += '<tr><td class="num"><b>#' + i + '</b></td><td class="num">' + c + ', ' + r + '</td><td class="num">' + Math.round(cr3.x * 100) / 100 + '</td><td class="num">' + Math.round(cr3.y * 100) / 100 + '</td><td class="num">' + cr3.w + '</td><td class="num">' + cr3.h + '</td><td class="num">' + Math.round((cr3.x + cr3.w) * 100) / 100 + '</td><td class="num">' + Math.round((cr3.y + cr3.h) * 100) / 100 + '</td></tr>';
    }
    $('#cellBody').innerHTML = h; $('#cellPill').textContent = M.total > 300 ? ('显示前 300 / 共 ' + M.total) : (M.total + ' 格');
    // 边界数组
    var xs = [], ys = [];
    for (var c4 = 0; c4 <= M.cols; c4++) xs.push(c4 * M.tw); for (var r4 = 0; r4 <= M.rows; r4++) ys.push(r4 * M.th);
    M.xEdges = xs; M.yEdges = ys;
    $('#edgesOut').innerHTML = '<span style="color:var(--accent-d)">xEdges</span> = [' + xs.join(', ') + ']\n<span style="color:var(--accent-d)">yEdges</span> = [' + ys.join(', ') + ']';
    $('#pvPill').textContent = (M.iso ? '等距 · ' : '') + Math.round(M.bw) + '×' + Math.round(M.bh) + ' px';
    draw();
  }
  function draw() { layout(); }

  function cellsJson() {
    var arr = [];
    for (var r = 0; r < M.rows; r++) for (var c = 0; c < M.cols; c++) {
      var cr = cellRect(c, r);
      var o = { index: r * M.cols + c, col: c, row: r, x: Math.round(cr.x * 100) / 100, y: Math.round(cr.y * 100) / 100, w: cr.w, h: cr.h };
      if (M.iso) { o.screenX = Math.round(cr.cx * 100) / 100; o.screenY = Math.round(cr.cy * 100) / 100; }
      arr.push(o);
    }
    return arr;
  }
  function csvLayerText() {
    var rows = [];
    for (var r = 0; r < M.rows; r++) { var row = []; for (var c = 0; c < M.cols; c++) row.push(0); rows.push(row.join(',')); }
    return rows.join(',\n');
  }
  function tmxText() {
    var layers = Math.max(1, Math.min(64, Math.round(parseFloat($('#layers').value) || 3)));
    var csv = csvLayerText(), x = [];
    x.push('<?xml version="1.0" encoding="UTF-8"?>');
    x.push('<map version="1.10" tiledversion="1.10.2" orientation="' + (M.iso ? 'isometric' : 'orthogonal') + '" renderorder="right-down" width="' + M.cols + '" height="' + M.rows + '" tilewidth="' + M.tw + '" tileheight="' + M.th + '" infinite="0" nextlayerid="' + (layers + 1) + '" nextobjectid="1">');
    x.push(' <properties><property name="grid" value="' + (M.iso ? 'isometric' : 'orthogonal') + '"/><property name="sourceWidth" type="int" value="' + Math.round(M.bw) + '"/><property name="sourceHeight" type="int" value="' + Math.round(M.bh) + '"/></properties>');
    x.push(' <tileset firstgid="1" name="tiles" tilewidth="' + M.tw + '" tileheight="' + M.th + '" tilecount="64" columns="8"><image source="tiles.png" width="' + (M.tw * 8) + '" height="' + (M.th * 8) + '"/></tileset>');
    for (var l = 0; l < layers; l++) {
      x.push(' <layer id="' + (l + 1) + '" name="图层 ' + (l + 1) + '" width="' + M.cols + '" height="' + M.rows + '"><data encoding="csv">');
      x.push(csv);
      x.push('</data></layer>');
    }
    x.push('</map>');
    return x.join('\n');
  }

  root.addEventListener('input', function (e) {
    if (['mw', 'mh', 'tw', 'th', 'isoCols', 'isoRows', 'layers', 'layerH', 'chunkSize', 'bytesPer', 'camX', 'camY', 'camW', 'camH'].indexOf(e.target.id) >= 0) calc();
  });
  $('#proj').addEventListener('change', function () { $('#isoWrap').style.display = this.value === 'iso' ? '' : 'none'; calc(); });
  root.addEventListener('click', function (e) {
    var p = e.target.closest('[data-p]'); if (!p) return;
    var a = p.dataset.p.split(','); $('#proj').value = 'ortho'; $('#isoWrap').style.display = 'none';
    $('#mw').value = a[0]; $('#mh').value = a[1]; $('#tw').value = a[2]; $('#th').value = a[3]; calc();
  });
  cv.addEventListener('mousemove', function (e) {
    var rect = cv.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var wx = (mx - L.x) / L.s, wy = (my - L.y) / L.s;
    if (wx < 0 || wy < 0 || wx >= M.bw || wy >= M.bh) { hoverCell = null; $('#hoverInfo').textContent = '把鼠标移到预览图上可查看对应的格子坐标与像素范围。'; draw(); return; }
    var c, r;
    if (M.iso) {
      var u = (wx - M.rows * M.tw / 2) / (M.tw / 2), v = (wy - M.th / 2) / (M.th / 2);
      c = Math.round((u + v) / 2); r = Math.round((v - u) / 2);
      if (c < 0 || r < 0 || c >= M.cols || r >= M.rows) { hoverCell = null; $('#hoverInfo').textContent = '悬停在等距网格之外（菱形空隙）。'; draw(); return; }
    } else { c = Math.floor(wx / M.tw); r = Math.floor(wy / M.th); if (c >= M.cols || r >= M.rows) { hoverCell = null; draw(); return; } }
    hoverCell = { c: c, r: r };
    var cr = cellRect(c, r), edge = (!M.iso && (cr.w !== M.tw || cr.h !== M.th)) ? '（边缘不完整格）' : '';
    $('#hoverInfo').innerHTML = '格子 <b style="color:var(--ink)">#' + (r * M.cols + c) + '</b>（列 ' + c + '，行 ' + r + '）→ 像素 <span style="font-family:var(--mono)">x: ' + Math.round(cr.x) + ', y: ' + Math.round(cr.y) + ', w: ' + cr.w + ', h: ' + cr.h + '</span> ' + edge + (M.iso ? ' · 屏幕中心 (' + Math.round(cr.cx) + ', ' + Math.round(cr.cy) + ')' : '');
    draw();
  });
  cv.addEventListener('mouseleave', function () { hoverCell = null; $('#hoverInfo').textContent = '把鼠标移到预览图上可查看对应的格子坐标与像素范围。'; draw(); });

  $('#tileImgFile').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (tileURL) URL.revokeObjectURL(tileURL);
    tileURL = URL.createObjectURL(f); var im = new Image();
    im.onload = function () { tileImg = im; $('#noTileImg').style.display = ''; calc(); GK.toast('已载入瓦片贴图：' + im.naturalWidth + '×' + im.naturalHeight); };
    im.onerror = function () { GK.toast('瓦片贴图读取失败', 'err'); };
    im.src = tileURL;
  });
  $('#noTileImg').onclick = function () { tileImg = null; if (tileURL) { URL.revokeObjectURL(tileURL); tileURL = null; } $('#tileImgFile').value = ''; $('#noTileImg').style.display = 'none'; calc(); };

  $('#cpEdges').onclick = function () { GK.copy(JSON.stringify({ xEdges: M.xEdges, yEdges: M.yEdges })); };
  $('#cpJson').onclick = function () { if (M.total > 100000) { GK.toast('格子数超过 10 万，请改用“复制边界数组”', 'err'); return; } GK.copy(JSON.stringify(cellsJson())); };
  $('#dlJson').onclick = function () {
    if (M.total > 100000) { GK.toast('格子数超过 10 万，请改用“复制边界数组”', 'err'); return; }
    var data = { projection: M.iso ? 'isometric' : 'orthogonal', map: { width: Math.round(M.bw), height: Math.round(M.bh), cols: M.cols, rows: M.rows }, tile: { width: M.tw, height: M.th }, cols: M.cols, rows: M.rows, total: M.total, remainder: { x: M.rx, y: M.ry }, xEdges: M.xEdges, yEdges: M.yEdges, cells: cellsJson() };
    GK.download('tilemap_grid.json', JSON.stringify(data, null, 2), 'application/json');
  };
  $('#dlCsv').onclick = function () { GK.download('tilemap_layer_' + ($('#csvLayer').value || 1) + '.csv', csvLayerText(), 'text/csv;charset=utf-8'); };
  $('#dlTmx').onclick = function () { GK.download('tilemap.tmx', tmxText(), 'application/xml;charset=utf-8'); };
  $('#cpTmx').onclick = function () { GK.copy(tmxText()); };
  ctx.onTheme(draw);
  ctx.onCleanup(function () { if (tileURL) URL.revokeObjectURL(tileURL); });
  ctx.registerState({
    get: function () { return { proj: $('#proj').value, csvLayer: $('#csvLayer').value }; },
    set: function (s) { if (!s) return; if (s.proj === 'iso' || s.proj === 'ortho') { $('#proj').value = s.proj; $('#isoWrap').style.display = s.proj === 'iso' ? '' : 'none'; } }
  });
  calc();
});