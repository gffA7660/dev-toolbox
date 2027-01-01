/* 像素-Tile-世界单位换算器 v2 */
GK.registerTool('tile-unit', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tpanel">
      <div class="tpanel-h">瓦片与单位设置 <small>SETUP</small></div>
      <div class="tpanel-b">
        <div class="g2">
          <label class="f"><span>Tile 宽（像素）</span><input type="number" id="tw" value="16" min="0.001" step="any"></label>
          <label class="f"><span>Tile 高（像素）</span><input type="number" id="th" value="16" min="0.001" step="any"></label>
        </div>
        <div class="g2">
          <label class="f"><span>PPU 每世界单位像素数 <em>pixels / unit</em></span><input type="number" id="ppu" value="16" min="0.0001" step="any"></label>
          <label class="f"><span>每 Tile 对应世界单位 <em>units / tile</em></span><input type="number" id="uw" value="1" min="0.0001" step="any"></label>
        </div>
        <div class="g2">
          <label class="f"><span>坐标系</span><select id="coord">
            <option value="tl">左上原点 · Y 向下（Godot / Phaser / 画布）</option>
            <option value="bl">左下原点 · Y 向上（Unity 世界坐标）</option>
            <option value="center">中心原点 · Y 向上</option>
          </select></label>
          <label class="f"><span>锚点（像素点对应的世界原点）</span><select id="anchor">
            <option value="tl">精灵左上角</option>
            <option value="center">精灵中心</option>
            <option value="bottom">脚底（底边中点）</option>
            <option value="custom">自定义偏移</option>
          </select></label>
        </div>
        <div class="g2" id="anchorCustom" style="display:none">
          <label class="f"><span>锚点偏移 X（格内 px）</span><input type="number" id="ax" value="0" step="any"></label>
          <label class="f"><span>锚点偏移 Y（格内 px）</span><input type="number" id="ay" value="0" step="any"></label>
        </div>
        <div class="g2">
          <label class="f"><span>网格投影</span><select id="proj">
            <option value="ortho">正交方格</option>
            <option value="iso">等距 2:1 斜格（isometric）</option>
          </select></label>
          <div class="f"><span>常用 Tile 尺寸</span>
            <div class="btn-group" id="presets">
              <button class="btn sm subtle" data-t="8">8</button>
              <button class="btn sm subtle" data-t="16">16</button>
              <button class="btn sm subtle" data-t="32">32</button>
              <button class="btn sm subtle" data-t="48">48</button>
              <button class="btn sm subtle" data-t="64">64</button>
            </div>
          </div>
        </div>
        <div class="stat-row" style="margin-top:12px">
          <div class="stat"><b id="sTile">16 × 16</b><span>单格像素尺寸</span></div>
          <div class="stat"><b id="sPxU">16 px</b><span>1 世界单位 = ? px</span></div>
          <div class="stat"><b id="sUPx">0.0625 u</b><span>1 px = ? 世界单位</span></div>
        </div>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">网格预览 <small>PREVIEW · 可拖动平移 / 滚轮缩放 / 点击取点</small><span class="ph-r"><span class="pill acc" id="pvTag">像素 (0, 0)</span><button class="btn xs" id="pvReset" style="margin-left:6px">重置视图</button></span></div>
      <div class="tpanel-b">
        <div class="canvas-box"><canvas id="cv" width="600" height="260" style="cursor:crosshair"></canvas></div>
        <div class="hint" style="margin-top:8px">预览已支持任意范围：左键拖动平移，滚轮缩放，单击任意格子把像素坐标写回下方输入框（<span id="pvHit">—</span>）；双击画布恢复视图。等距模式下按 2:1 菱形绘制。</div>
      </div>
    </div>
  </div>

  <div class="tgrid c3" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">① 像素坐标 → Tile / 世界 <small>PX → TILE</small></div>
      <div class="tpanel-b">
        <div class="g2">
          <label class="f"><span>像素 X</span><input type="number" id="px" value="52" step="any"></label>
          <label class="f"><span>像素 Y</span><input type="number" id="py" value="20" step="any"></label>
        </div>
        <div class="out" id="outA" style="min-height:150px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpA">复制结果</button></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">② Tile 坐标 → 像素 / 世界 <small>TILE → PX</small></div>
      <div class="tpanel-b">
        <div class="g4">
          <label class="f"><span>Tile 列</span><input type="number" id="tx" value="3" step="1"></label>
          <label class="f"><span>Tile 行</span><input type="number" id="ty" value="1" step="1"></label>
          <label class="f"><span>格内偏移 X</span><input type="number" id="ox" value="4" step="any"></label>
          <label class="f"><span>格内偏移 Y</span><input type="number" id="oy" value="6" step="any"></label>
        </div>
        <div class="out" id="outB" style="min-height:150px;margin-top:10px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpB">复制结果</button></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">③ 世界坐标 → 像素 / Tile <small>WORLD → PX</small></div>
      <div class="tpanel-b">
        <div class="g2">
          <label class="f"><span>世界 X（u）</span><input type="number" id="wx" value="3.25" step="any"></label>
          <label class="f"><span>世界 Y（u）</span><input type="number" id="wy" value="1.375" step="any"></label>
        </div>
        <div class="out" id="outC" style="min-height:150px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpC">复制结果</button></div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">④ 屏幕坐标 ⇄ 世界坐标（相机） <small>SCREEN ↔ WORLD</small></div>
      <div class="tpanel-b">
        <div class="g3">
          <label class="f"><span>屏幕 X（px）</span><input type="number" id="scX" value="960" step="any"></label>
          <label class="f"><span>屏幕 Y（px）</span><input type="number" id="scY" value="540" step="any"></label>
          <label class="f"><span>相机缩放 zoom</span><input type="number" id="camZoom" value="1" min="0.01" step="any"></label>
        </div>
        <div class="g4">
          <label class="f"><span>视口宽（px）</span><input type="number" id="scrW" value="1920" step="any"></label>
          <label class="f"><span>视口高（px）</span><input type="number" id="scrH" value="1080" step="any"></label>
          <label class="f"><span>相机中心 X（世界 u）</span><input type="number" id="camX" value="0" step="any"></label>
          <label class="f"><span>相机中心 Y（世界 u）</span><input type="number" id="camY" value="0" step="any"></label>
        </div>
        <div class="out" id="outD" style="margin-top:10px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpD">复制结果</button><button class="btn sm ghost" id="centerCam">屏幕中心标定</button></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">⑤ 代码片段导出 <small>CODE SNIPPET</small>
        <span class="ph-r"><div class="seg" id="codeLang"><button data-l="cs" class="on">C#</button><button data-l="gd">GDScript</button><button data-l="lua">Lua</button></div></span></div>
      <div class="tpanel-b">
        <div class="out" id="codeOut" style="max-height:230px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm primary" id="cpCode">复制代码</button><button class="btn sm" id="dlCode">下载 .txt</button></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function nv(el, def) { var v = parseFloat(el.value); return isFinite(v) ? v : def; }
  function f(v, d) { return GK.round(v, d == null ? 4 : d).toString(); }
  var last = { a: '', b: '', c: '', d: '', code: '' };
  var view = { zoom: 1, panX: 0, panY: 0, dragging: false, moved: 0 };
  var codeLang = 'cs';

  function reading() {
    var tw = nv($('#tw'), 16), th = nv($('#th'), 16), ppu = nv($('#ppu'), 16);
    if (tw <= 0) tw = 16; if (th <= 0) th = 16; if (ppu <= 0) ppu = 16;
    return { tw: tw, th: th, ppu: ppu, coord: $('#coord').value, anchorMode: $('#anchor').value, proj: $('#proj').value };
  }
  function anchorPx(R) {
    var tw = R.tw, th = R.th;
    if (R.anchorMode === 'center') return { x: tw / 2, y: th / 2 };
    if (R.anchorMode === 'bottom') return { x: tw / 2, y: th };
    if (R.anchorMode === 'custom') return { x: nv($('#ax'), 0), y: nv($('#ay'), 0) };
    return { x: 0, y: 0 };
  }
  function pxToWorld(px, py, R, ap) {
    var x = (px - ap.x) / R.ppu, y;
    if (R.coord === 'tl') y = (py - ap.y) / R.ppu;
    else y = (ap.y - py) / R.ppu;
    return { x: x, y: y };
  }
  function worldToPx(wx, wy, R, ap) {
    var px = wx * R.ppu + ap.x, py;
    if (R.coord === 'tl') py = wy * R.ppu + ap.y;
    else py = ap.y - wy * R.ppu;
    return { x: px, y: py };
  }

  function calc() {
    var R = reading(), tw = R.tw, th = R.th, ppu = R.ppu;
    var ap = anchorPx(R);
    $('#sTile').textContent = f(tw, 2) + ' × ' + f(th, 2);
    $('#sPxU').textContent = f(ppu, 4) + ' px';
    $('#sUPx').textContent = f(1 / ppu, 5) + ' u';
    $('#anchorCustom').style.display = R.anchorMode === 'custom' ? '' : 'none';
    // ① 像素 → Tile/世界
    var px = nv($('#px'), 0), py = nv($('#py'), 0);
    var col = Math.floor(px / tw), row = Math.floor(py / th);
    var offx = px - col * tw, offy = py - row * th;
    var w = pxToWorld(px, py, R, ap);
    var isoA = '';
    if (R.proj === 'iso') {
      var hw = tw / 2, hh = th / 2;
      var u = (px / hw + py / hh) / 2, v = (py / hh - px / hw) / 2;
      isoA = '\n[等距 2:1 斜格]\n  斜格列 u = ' + f(u, 3) + ' , 斜格行 v = ' + f(v, 3) + '\n  斜格 (col,row) = (' + Math.floor(u) + ', ' + Math.floor(v) + ')';
    }
    last.a = '[像素坐标]\n  X = ' + f(px) + ' px , Y = ' + f(py) + ' px\n[Tile 坐标]\n  列 col = ' + col + ' , 行 row = ' + row + '\n  格内偏移 = ' + f(offx) + ' , ' + f(offy) + ' px\n  格内比例 = ' + f(offx / tw * 100, 1) + '% , ' + f(offy / th * 100, 1) + '%\n[世界坐标 · ' + R.coord + ' · 锚点 ' + R.anchorMode + ']\n  X = ' + f(w.x) + ' u , Y = ' + f(w.y) + ' u\n[Tile 左上角像素]\n  (' + f(col * tw) + ', ' + f(row * th) + ')' + isoA;
    $('#outA').textContent = last.a;
    // ② Tile → 像素/世界
    var tx = Math.floor(nv($('#tx'), 0)), ty = Math.floor(nv($('#ty'), 0));
    var ox = nv($('#ox'), 0), oy = nv($('#oy'), 0);
    var bx = tx * tw, by = ty * th, qx = bx + ox, qy = by + oy;
    var w2 = pxToWorld(qx, qy, R, ap);
    var isoB = '';
    if (R.proj === 'iso') {
      var ix = (tx - ty) * tw / 2 + ox, iy = (tx + ty) * th / 2 + oy;
      isoB = '\n[等距 2:1 屏幕坐标]\n  屏幕 X = ' + f(ix) + ' px , 屏幕 Y = ' + f(iy) + ' px\n  （公式：x = (col - row) × 宽/2，y = (col + row) × 高/2）';
    }
    last.b = '[Tile 左上角像素]\n  (' + f(bx) + ', ' + f(by) + ')\n[Tile 中心像素]\n  (' + f(bx + tw / 2) + ', ' + f(by + th / 2) + ')\n[锚点像素 · ' + R.anchorMode + ']\n  (' + f(bx + ap.x) + ', ' + f(by + ap.y) + ')\n[含格内偏移的像素]\n  (' + f(qx) + ', ' + f(qy) + ')\n[该点世界坐标]\n  X = ' + f(w2.x) + ' u\n  Y = ' + f(w2.y) + ' u' + isoB;
    $('#outB').textContent = last.b;
    // ③ 世界 → 像素/Tile
    var wx = nv($('#wx'), 0), wy = nv($('#wy'), 0);
    var p3 = worldToPx(wx, wy, R, ap);
    var ccol = Math.floor(p3.x / tw), crow = Math.floor(p3.y / th);
    last.c = '[像素坐标 · ' + R.coord + ' · 锚点 ' + R.anchorMode + ']\n  X = ' + f(p3.x) + ' px , Y = ' + f(p3.y) + ' px\n[Tile 坐标]\n  列 col = ' + ccol + ' , 行 row = ' + crow + '\n  格内偏移 = ' + f(p3.x - ccol * tw) + ' , ' + f(p3.y - crow * th) + ' px\n[所在 Tile 左上角像素]\n  (' + f(ccol * tw) + ', ' + f(crow * th) + ')';
    $('#outC').textContent = last.c;
    // ④ 屏幕 ⇄ 世界
    var scX = nv($('#scX'), 0), scY = nv($('#scY'), 0), scrW = nv($('#scrW'), 1920), scrH = nv($('#scrH'), 1080);
    var camX = nv($('#camX'), 0), camY = nv($('#camY'), 0), zoom = nv($('#camZoom'), 1);
    if (zoom <= 0) zoom = 1;
    var yUp = R.coord !== 'tl';
    var wx4 = camX + (scX - scrW / 2) / zoom / ppu;
    var wy4 = camY + (yUp ? -1 : 1) * (scY - scrH / 2) / zoom / ppu;
    var sxBack = (wx4 - camX) * ppu * zoom + scrW / 2;
    var syBack = (yUp ? camY - wy4 : wy4 - camY) * ppu * zoom + scrH / 2;
    last.d = '[屏幕坐标 → 世界坐标]\n  屏幕 (' + f(scX) + ', ' + f(scY) + ') px ，视口 ' + f(scrW) + ' × ' + f(scrH) + ' px\n  相机中心 (' + f(camX) + ', ' + f(camY) + ') u ，缩放 ' + f(zoom, 3) + '×\n  世界坐标 = (' + f(wx4) + ', ' + f(wy4) + ') u\n  对应像素偏移 = (' + f((scX - scrW / 2) / zoom, 2) + ', ' + f((scY - scrH / 2) / zoom, 2) + ') px\n[世界 → 屏幕 验证]\n  屏幕 = (' + f(sxBack, 2) + ', ' + f(syBack, 2) + ') px';
    $('#outD').textContent = last.d;

    $('#pvTag').textContent = (R.proj === 'iso' ? '等距像素 (' : '像素 (') + f(px, 2) + ', ' + f(py, 2) + ')';
    drawPreview(R, px, py, col, row);
    buildCode(R, ap);
  }

  function drawPreview(R, px, py, col, row) {
    var cv = $('#cv');
    var w = cv.clientWidth || 600, h = 260, dpr = window.devicePixelRatio || 1;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cs = getComputedStyle(document.documentElement);
    var line = cs.getPropertyValue('--line2').trim(), acc = cs.getPropertyValue('--accent').trim(), dim = cs.getPropertyValue('--dim').trim(), sub = cs.getPropertyValue('--sub').trim(), card = cs.getPropertyValue('--card').trim();
    g.clearRect(0, 0, w, h);
    g.fillStyle = card; g.fillRect(0, 0, w, h);
    var tw = R.tw, th = R.th;
    var base = Math.min((w - 40) / (4 * tw), (h - 44) / (3 * th));
    var scale = base * view.zoom;
    var cs2 = tw * scale, ch2 = th * scale;
    var originX = w / 2 + view.panX, originY = h / 2 + view.panY;
    var iso = R.proj === 'iso';
    g.save();
    // 背景格
    var minC = Math.floor((-originX) / cs2) - 1, maxC = Math.ceil((w - originX) / cs2) + 1;
    var minR = Math.floor((-originY) / ch2) - 1, maxR = Math.ceil((h - originY) / ch2) + 1;
    if (iso) {
      // 等距范围扩大
      minC = -40; maxC = 40; minR = -40; maxR = 40;
    }
    var count = 0;
    for (var r = minR; r <= maxR && count < 4000; r++) {
      for (var c = minC; c <= maxC && count < 4000; c++) {
        count++;
        var x, y;
        if (iso) {
          if (Math.abs(r) > 18 || Math.abs(c) > 18) continue;
          x = originX + (c - r) * cs2 / 2;
          y = originY + (c + r) * ch2 / 2;
          if (x < -cs2 || x > w + cs2 || y < -ch2 || y > h + ch2) continue;
          g.beginPath(); g.moveTo(x, y - ch2 / 2); g.lineTo(x + cs2 / 2, y); g.lineTo(x, y + ch2 / 2); g.lineTo(x - cs2 / 2, y); g.closePath();
          g.strokeStyle = (c === col && r === row) ? acc : line; g.lineWidth = (c === col && r === row) ? 1.8 : 1; g.stroke();
          if (c === col && r === row) { g.fillStyle = acc; g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; }
          if (cs2 > 44 && Math.abs(c) < 8 && Math.abs(r) < 8) { g.fillStyle = dim; g.font = '9px Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c + ',' + r, x, y); }
        } else {
          x = originX + c * cs2; y = originY + r * ch2;
          if (x > w || y > h || x + cs2 < 0 || y + ch2 < 0) continue;
          if (c === col && r === row) { g.fillStyle = acc; g.globalAlpha = 0.16; g.fillRect(x, y, cs2, ch2); g.globalAlpha = 1; }
          g.strokeStyle = (c === col && r === row) ? acc : line; g.lineWidth = (c === col && r === row) ? 1.8 : 1;
          g.strokeRect(x + 0.5, y + 0.5, cs2 - 1, ch2 - 1);
          if (cs2 > 38 && ch2 > 22) { g.fillStyle = dim; g.font = '9px Consolas, monospace'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('(' + c + ',' + r + ')', x + 3, y + 2); }
        }
      }
    }
    // 标记点
    var mx, my;
    if (iso) {
      // 像素坐标按正交预览位置放置，同时标出斜格中心
      mx = originX + (px - col * tw) * scale + (col - row) * cs2 / 2;
      my = originY + (py - row * th) * scale + (col + row) * ch2 / 2;
    } else {
      mx = originX + px * scale; my = originY + py * scale;
    }
    g.strokeStyle = acc; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(mx - 8, my); g.lineTo(mx + 8, my); g.moveTo(mx, my - 8); g.lineTo(mx, my + 8); g.stroke();
    g.fillStyle = acc; g.beginPath(); g.arc(mx, my, 3.5, 0, Math.PI * 2); g.fill();
    g.restore();
    g.fillStyle = sub; g.font = '11px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom';
    g.fillText('单格 ' + f(tw, 2) + ' × ' + f(th, 2) + ' px · 显示缩放 ' + f(scale, 3) + '× · 拖动平移 / 滚轮缩放 / 点击取点', 12, h - 8);
  }
  function canvasToPixel(e) {
    var R = reading(), cv = $('#cv'), rect = cv.getBoundingClientRect();
    var w = cv.clientWidth || 600, h = 260;
    var tw = R.tw, th = R.th;
    var base = Math.min((w - 40) / (4 * tw), (h - 44) / (3 * th));
    var scale = base * view.zoom;
    var x = e.clientX - rect.left - (w / 2 + view.panX), y = e.clientY - rect.top - (h / 2 + view.panY);
    var iso = R.proj === 'iso';
    if (iso) {
      // 反算近似斜格
      var cs2 = tw * scale, ch2 = th * scale;
      var u = (x / (cs2 / 2) + y / (ch2 / 2)) / 2, v = (y / (ch2 / 2) - x / (cs2 / 2)) / 2;
      var cc = Math.floor(u), rr = Math.floor(v);
      var px = cc * tw + ((u - cc) * tw), py = rr * th + ((v - rr) * th);
      return { px: px, py: py };
    }
    return { px: x / scale, py: y / scale };
  }

  function buildCode(R, ap) {
    var ppu = R.ppu, tw = R.tw, th = R.th, yUp = R.coord !== 'tl';
    var lines;
    if (codeLang === 'cs') {
      lines = [
        '// Unity C# · Tile ' + tw + '×' + th + ' · PPU ' + ppu + ' · 锚点 ' + R.anchorMode,
        'public const float TileW = ' + tw + 'f, TileH = ' + th + 'f, PPU = ' + ppu + 'f;',
        'public const float AnchorX = ' + ap.x + 'f, AnchorY = ' + ap.y + 'f;',
        'public static Vector2 PixelToWorld(float px, float py) {',
        '    float x = (px - AnchorX) / PPU;',
        '    float y = ' + (yUp ? '(AnchorY - py)' : '(py - AnchorY)') + ' / PPU;',
        '    return new Vector2(x, y);',
        '}',
        'public static Vector2 WorldToPixel(float wx, float wy) {',
        '    float px = wx * PPU + AnchorX;',
        '    float py = ' + (yUp ? 'AnchorY - wy * PPU' : 'wy * PPU + AnchorY') + ';',
        '    return new Vector2(px, py);',
        '}',
        'public static Vector2Int PixelToTile(float px, float py) {',
        '    return new Vector2Int(Mathf.FloorToInt(px / TileW), Mathf.FloorToInt(py / TileH));',
        '}'
      ];
    } else if (codeLang === 'gd') {
      lines = [
        '# Godot GDScript · Tile ' + tw + '×' + th + ' · PPU ' + ppu + ' · 锚点 ' + R.anchorMode,
        'const TILE_W := ' + tw + '.0',
        'const TILE_H := ' + th + '.0',
        'const PPU := ' + ppu + '.0',
        'const ANCHOR := Vector2(' + ap.x + ', ' + ap.y + ')',
        'func pixel_to_world(px: float, py: float) -> Vector2:',
        '    var x := (px - ANCHOR.x) / PPU',
        '    var y := ' + (yUp ? '(ANCHOR.y - py)' : '(py - ANCHOR.y)') + ' / PPU',
        '    return Vector2(x, y)',
        'func world_to_pixel(wx: float, wy: float) -> Vector2:',
        '    var px := wx * PPU + ANCHOR.x',
        '    var py := ' + (yUp ? 'ANCHOR.y - wy * PPU' : 'wy * PPU + ANCHOR.y') + '',
        '    return Vector2(px, py)',
        'func pixel_to_tile(px: float, py: float) -> Vector2i:',
        '    return Vector2i(floori(px / TILE_W), floori(py / TILE_H))'
      ];
    } else {
      lines = [
        '-- Lua / Love2D · Tile ' + tw + '×' + th + ' · PPU ' + ppu + ' · 锚点 ' + R.anchorMode,
        'local TILE_W, TILE_H, PPU = ' + tw + ', ' + th + ', ' + ppu,
        'local AX, AY = ' + ap.x + ', ' + ap.y,
        'local function pixelToWorld(px, py)',
        '  return (px - AX) / PPU, ' + (yUp ? '(AY - py)' : '(py - AY)') + ' / PPU',
        'end',
        'local function worldToPixel(wx, wy)',
        '  return wx * PPU + AX, ' + (yUp ? 'AY - wy * PPU' : 'wy * PPU + AY'),
        'end',
        'local function pixelToTile(px, py)',
        '  return math.floor(px / TILE_W), math.floor(py / TILE_H)',
        'end'
      ];
    }
    last.code = lines.join('\n');
    $('#codeOut').textContent = last.code;
  }

  root.addEventListener('input', function (e) {
    if (e.target.id === 'ppu') {
      var tw = nv($('#tw'), 16), ppu = nv($('#ppu'), 16);
      if (ppu > 0 && tw > 0) $('#uw').value = GK.round(tw / ppu, 5);
    } else if (e.target.id === 'uw') {
      var tw2 = nv($('#tw'), 16), uw = nv($('#uw'), 1);
      if (uw > 0 && tw2 > 0) $('#ppu').value = GK.round(tw2 / uw, 5);
    } else if (e.target.id === 'tw') {
      var tw3 = nv($('#tw'), 16), ppu3 = nv($('#ppu'), 16);
      if (tw3 > 0 && ppu3 > 0) $('#uw').value = GK.round(tw3 / ppu3, 5);
    }
    calc();
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'proj' && e.target.value === 'iso') {
      var tw = nv($('#tw'), 16);
      $('#th').value = GK.round(tw / 2, 4);
      view.zoom = 1; view.panX = 0; view.panY = 0;
    }
    calc();
  });
  $('#presets').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-t]'); if (!b) return;
    var t = +b.dataset.t; $('#tw').value = t;
    $('#th').value = $('#proj').value === 'iso' ? GK.round(t / 2, 4) : t;
    calc();
  });
  $('#codeLang').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-l]'); if (!b) return;
    codeLang = b.dataset.l;
    Array.prototype.forEach.call(root.querySelectorAll('#codeLang button'), function (x) { x.classList.toggle('on', x === b); });
    calc();
  });
  $('#cpCode').onclick = function () { GK.copy(last.code); };
  $('#dlCode').onclick = function () { GK.download('tile-unit-' + codeLang + '.txt', last.code); };
  $('#cpA').onclick = function () { GK.copy(last.a); };
  $('#cpB').onclick = function () { GK.copy(last.b); };
  $('#cpC').onclick = function () { GK.copy(last.c); };
  $('#cpD').onclick = function () { GK.copy(last.d); };
  $('#centerCam').onclick = function () { $('#scX').value = nv($('#scrW'), 1920) / 2; $('#scY').value = nv($('#scrH'), 1080) / 2; calc(); };
  $('#pvReset').onclick = function () { view.zoom = 1; view.panX = 0; view.panY = 0; drawPreview(reading(), nv($('#px'), 0), nv($('#py'), 0), 0, 0); };
  // 画布交互：滚轮缩放 / 拖动平移 / 点击取点 / 双击复位
  var cv = $('#cv');
  cv.addEventListener('wheel', function (e) {
    e.preventDefault();
    var k = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    view.zoom = Math.max(0.05, Math.min(80, view.zoom * k));
    var R = reading(), tw = R.tw, th = R.th;
    calc();
  }, { passive: false });
  cv.addEventListener('mousedown', function (e) {
    view.dragging = true; view.moved = 0; view.sx = e.clientX; view.sy = e.clientY; view.spx = view.panX; view.spy = view.panY;
    e.preventDefault();
  });
  window.addEventListener('mousemove', function (e) {
    if (!view.dragging) return;
    var dx = e.clientX - view.sx, dy = e.clientY - view.sy;
    view.moved = Math.max(view.moved, Math.abs(dx) + Math.abs(dy));
    view.panX = view.spx + dx; view.panY = view.spy + dy;
    calc();
  });
  window.addEventListener('mouseup', function (e) {
    if (!view.dragging) return;
    view.dragging = false;
    if (view.moved < 4) {
      var p = canvasToPixel(e);
      $('#px').value = GK.round(p.px, 2); $('#py').value = GK.round(p.py, 2);
      calc();
    }
  });
  cv.addEventListener('dblclick', function () { view.zoom = 1; view.panX = 0; view.panY = 0; calc(); });
  ctx.onTheme(calc);
  calc();
});