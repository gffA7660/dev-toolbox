/* 2D 网格距离 & 范围可视化工具 v2：扇形/直线/环形/十字/自定义掩码 + 最小射程 + 障碍与视线遮挡 + 占多格角色边缘距离 + 六边形网格 + 200×200 + PNG 导出 */
GK.registerTool('grid-range', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">网格与范围参数 <small>GRID &amp; RANGE</small></div>
        <div class="tpanel-b">
          <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">
            <label class="f" style="margin:0"><span>网格宽 <em>1~200 列</em></span><input type="number" id="gw" value="15" min="1" max="200" step="1"></label>
            <label class="f" style="margin:0"><span>网格高 <em>1~200 行</em></span><input type="number" id="gh" value="15" min="1" max="200" step="1"></label>
            <label class="f" style="margin:0"><span>起点 X <em>角色左上列</em></span><input type="number" id="cx" value="7" min="0" step="1"></label>
            <label class="f" style="margin:0"><span>起点 Y <em>角色左上行</em></span><input type="number" id="cy" value="7" min="0" step="1"></label>
            <label class="f" style="margin:0"><span>最大半径 <em>支持小数</em></span><input type="number" id="rad" value="4" min="0" max="400" step="0.1"></label>
            <label class="f" style="margin:0"><span>最小射程 <em>小于此距离不可选</em></span><input type="number" id="minRad" value="0" min="0" max="400" step="0.1"></label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end;flex-wrap:wrap">
            <div class="f" style="flex:none;margin:0"><span>范围形状</span>
              <div class="seg" id="shapeSeg"><button data-s="circle" class="on">圆形</button><button data-s="cone">扇形</button><button data-s="line">直线</button><button data-s="ring">环形</button><button data-s="cross">十字</button><button data-s="custom">自定义</button></div>
            </div>
            <label class="f" style="margin:0;width:96px"><span>朝向角度° <em>0=右，顺时针</em></span><input type="number" id="dirDeg" value="0" min="0" max="360" step="1"></label>
            <label class="f" style="margin:0;width:96px"><span>扇形角度° <em>1~360</em></span><input type="number" id="coneDeg" value="90" min="1" max="360" step="1"></label>
            <label class="f" style="margin:0;width:80px"><span>角色宽 <em>格</em></span><input type="number" id="actorW" value="1" min="1" max="20" step="1"></label>
            <label class="f" style="margin:0;width:80px"><span>角色高 <em>格</em></span><input type="number" id="actorH" value="1" min="1" max="20" step="1"></label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end;flex-wrap:wrap">
            <div class="f" style="flex:none;margin:0"><span>度量方式</span>
              <div class="seg" id="metricSeg"><button data-m="euclid" class="on">欧氏</button><button data-m="manhattan">曼哈顿</button><button data-m="chebyshev">切比雪夫</button><button data-m="hex">六边形</button></div>
            </div>
            <div class="f" style="flex:none;margin:0"><span>网格类型</span>
              <div class="seg" id="gridSeg"><button data-g="square" class="on">方格</button><button data-g="hex">六边形</button></div>
            </div>
            <label class="chk" style="margin:0 0 4px"><input type="checkbox" id="losOn" checked> 障碍与视线遮挡</label>
            <span style="flex:1"></span>
            <button class="btn sm ghost" id="resetAll">恢复默认</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
            <label class="f" style="margin:0"><span>障碍 / 墙坐标 <em>每行一个 x,y 或 x y</em></span><textarea id="obstacles" class="code" style="min-height:58px" spellcheck="false" placeholder="3,7&#10;4,7&#10;5,6"></textarea></label>
            <label class="f" style="margin:0"><span>自定义掩码 <em>每行 0/1 或 #/.，或直接点击网格切换；留空=全可选</em></span><textarea id="customMask" class="code" style="min-height:58px" spellcheck="false" placeholder="001100&#10;011110&#10;001100"></textarea></label>
          </div>
          <div class="hint" style="margin-top:6px">起点 (cx,cy) 是占多格角色的左上角；距离从角色边缘算起，朝向与扇形/直线从角色中心算角度。点击或拖动网格可移动角色。障碍格不可选，视线被墙挡住且超出范围的格子会标记为「墙挡」。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">范围高亮图 <small>RANGE MAP</small><span class="ph-r"><span class="pill acc" id="mapPill">—</span></span></div>
        <div class="tpanel-b">
          <div id="cvWrap" style="overflow:auto"><canvas id="cv" style="display:block;border-radius:6px;cursor:crosshair"></canvas></div>
          <div class="hint" id="mapHint" style="margin-top:8px">颜色越深表示离角色越近；加粗描边 = 可达边界；深色格 = 墙/障碍；斜线阴影 = 被墙挡住。悬停任意格子查看距离与遮挡状态。</div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">范围统计 <small>STATS</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="sCount">—</b><span>最终可达格子</span></div>
            <div class="stat"><b id="sRatio">—</b><span>占整张网格</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="sBlocked">—</b><span>墙挡 / 障碍格</span></div>
            <div class="stat"><b id="sShape">—</b><span>当前形状</span></div>
          </div>
          <div class="tbl-wrap" style="margin-top:10px">
            <table class="tbl"><thead><tr><th>度量</th><th class="num">可达格数</th><th class="num">最大距离</th></tr></thead><tbody id="cmpBody"></tbody></table>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">悬停格子 <small>INSPECT</small></div>
        <div class="tpanel-b"><div id="hoverBox" class="out" style="min-height:96px">把鼠标移到左侧网格上查看坐标、各度量距离与视线遮挡…</div></div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">可达坐标列表 <small>COORDS</small>
          <span class="ph-r" style="display:flex;gap:5px;flex-wrap:wrap"><button class="btn xs ghost" id="cpCsv">复制 CSV</button><button class="btn xs ghost" id="cpJson">复制 JSON</button><button class="btn xs ghost" id="dlCsv">下载 CSV</button><button class="btn xs ghost" id="dlJson">下载 JSON</button><button class="btn xs ghost" id="dlPng">导出 PNG</button></span>
        </div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:260px;border:none;border-radius:0">
            <table class="tbl"><thead><tr><th style="width:44px">#</th><th class="num">x</th><th class="num">y</th><th class="num">距离</th><th>备注</th></tr></thead><tbody id="coordBody"></tbody></table>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var cv = $('#cv'), wrap = $('#cvWrap'), g = cv.getContext('2d');
  var S = { gw: 15, gh: 15, cx: 7, cy: 7, rad: 4, minRad: 0, metric: 'euclid', shape: 'circle', dirDeg: 0, coneDeg: 90, actorW: 1, actorH: 1, grid: 'square', losOn: true, obstacles: [], blocked: [], mask: null, maskW: 0, maskH: 0 };
  var hover = null, L = { cell: 24, ox: 0, oy: 0, hex: false }, dragging = false, lastCells = [], cells = [], lastBlocked = 0;

  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }
  function rgba(hex, a) { var c = GK.color.hexToRgb(hex); return c ? 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')' : 'rgba(242,97,26,' + a + ')'; }
  function key(x, y) { return x + ',' + y; }
  function isObstacle(x, y) { return S.obstacles[key(x, y)] === true; }
  function isActor(x, y) { return x >= S.cx && x < S.cx + S.actorW && y >= S.cy && y < S.cy + S.actorH; }
  function parseObstacles(txt, gw, gh) {
    var o = {};
    String(txt || '').split(/\r?\n/).forEach(function (line) {
      var m = /^\s*(-?\d+)\s*[,，\s]\s*(-?\d+)\s*$/.exec(line); if (!m) return;
      var x = +m[1], y = +m[2]; if (x >= 0 && y >= 0 && x < gw && y < gh) o[key(x, y)] = true;
    });
    return o;
  }
  function parseMask(txt, gw, gh) {
    var lines = String(txt || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l.length; });
    if (!lines.length) return null;
    var arr = new Uint8Array(gw * gh);
    for (var y = 0; y < gh; y++) {
      var line = lines[y] || ''; var parts = line.split(/\s+/);
      for (var x = 0; x < gw; x++) {
        var ch = parts.length > 1 ? parts[x] : line[x];
        arr[y * gw + x] = (ch === '1' || ch === '#' || ch === 'o' || ch === 'X' || ch === 'x') ? 1 : 0;
      }
    }
    return { data: arr, w: gw, h: gh };
  }
  function hexDist(ax, ay, bx, by) {
    function cube(x, y) { var q = x - ((y - (y & 1)) >> 1), r = y; return [q, r, -q - r]; }
    var a = cube(ax, ay), b = cube(bx, by);
    return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  }
  // 角色矩形到格子的最小 dx/dy（占多格时从边缘起算）
  function edgeDelta(x, y) {
    var dx = x < S.cx ? S.cx - x : x > S.cx + S.actorW - 1 ? x - (S.cx + S.actorW - 1) : 0;
    var dy = y < S.cy ? S.cy - y : y > S.cy + S.actorH - 1 ? y - (S.cy + S.actorH - 1) : 0;
    return [dx, dy];
  }
  function actorCenterXY() { return [S.cx + (S.actorW - 1) / 2, S.cy + (S.actorH - 1) / 2]; }
  function metricDist(m, x, y) {
    if (m === 'hex') {
      var best = 1e9;
      for (var ay = S.cy; ay < S.cy + S.actorH; ay++) for (var ax = S.cx; ax < S.cx + S.actorW; ax++) best = Math.min(best, hexDist(ax, ay, x, y));
      return best;
    }
    var d = edgeDelta(x, y), dx = d[0], dy = d[1];
    if (m === 'euclid') return Math.hypot(dx, dy);
    if (m === 'manhattan') return dx + dy;
    return Math.max(dx, dy);
  }
  function angleDiff(x, y) {
    var c = actorCenterXY(), vx = x - c[0], vy = y - c[1];
    if (vx === 0 && vy === 0) return 0;
    var deg = Math.atan2(vy, vx) * 180 / Math.PI, d = Math.abs(((deg - S.dirDeg + 540) % 360) - 180);
    return d;
  }
  function rawInShape(x, y) {
    var d = metricDist(S.metric, x, y), r = S.rad;
    if (d > r + 1e-9) return false;
    if (S.shape === 'circle') return d >= S.minRad - 1e-9;
    if (S.shape === 'ring') return d >= S.minRad - 1e-9 && d <= r + 1e-9 && !(S.minRad <= 0 && d === 0);
    if (S.shape === 'cone') { if (d < S.minRad - 1e-9) return false; return S.coneDeg >= 360 || angleDiff(x, y) <= S.coneDeg / 2 + 1e-9; }
    if (S.shape === 'cross') { if (d < S.minRad - 1e-9) return false; var ed = edgeDelta(x, y); return ed[0] === 0 || ed[1] === 0; }
    if (S.shape === 'line') {
      var c = actorCenterXY(), vx = x - c[0], vy = y - c[1], a = S.dirDeg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
      var along = vx * cs + vy * sn, perp = Math.abs(-vx * sn + vy * cs), half = Math.max(S.actorW, S.actorH) / 2;
      if (along < Math.max(0, half - 0.5) - 1e-9 + S.minRad || along > r + half + 1e-9) return false;
      return perp <= 0.5 + 1e-9;
    }
    if (S.shape === 'custom') {
      if (!S.mask || S.mask.w !== S.gw || S.mask.h !== S.gh) return true;
      return !!S.mask.data[y * S.gw + x];
    }
    return false;
  }
  function losBlocked(x, y) {
    if (!S.losOn || isObstacle(x, y) || isActor(x, y)) return false;
    var c = actorCenterXY(), sx = c[0], sy = c[1], tx = x, ty = y;
    var steps = Math.max(1, Math.ceil(Math.hypot(tx - sx, ty - sy) * 4));
    var seen = {};
    for (var i = 1; i < steps; i++) {
      var t = i / steps, px = Math.round(sx + (tx - sx) * t), py = Math.round(sy + (ty - sy) * t);
      var k = px + ',' + py; if (seen[k]) continue; seen[k] = 1;
      if (px === x && py === y) continue;
      if (isObstacle(px, py) && !isActor(px, py)) return true;
    }
    return false;
  }

  function readInputs() {
    S.gw = Math.max(1, Math.min(200, Math.round(parseFloat($('#gw').value) || 15)));
    S.gh = Math.max(1, Math.min(200, Math.round(parseFloat($('#gh').value) || 15)));
    S.actorW = Math.max(1, Math.min(20, Math.round(parseFloat($('#actorW').value) || 1)));
    S.actorH = Math.max(1, Math.min(20, Math.round(parseFloat($('#actorH').value) || 1)));
    S.cx = Math.max(0, Math.min(Math.max(0, S.gw - 1), Math.round(parseFloat($('#cx').value) || 0)));
    S.cy = Math.max(0, Math.min(Math.max(0, S.gh - 1), Math.round(parseFloat($('#cy').value) || 0)));
    S.rad = Math.max(0, Math.min(400, parseFloat($('#rad').value) || 0));
    S.minRad = Math.max(0, Math.min(400, parseFloat($('#minRad').value) || 0));
    S.dirDeg = ((parseFloat($('#dirDeg').value) || 0) % 360 + 360) % 360;
    S.coneDeg = Math.max(1, Math.min(360, parseFloat($('#coneDeg').value) || 90));
    S.obstacles = parseObstacles($('#obstacles').value, S.gw, S.gh);
    S.mask = parseMask($('#customMask').value, S.gw, S.gh);
  }
  function syncInputs() { $('#gw').value = S.gw; $('#gh').value = S.gh; $('#cx').value = S.cx; $('#cy').value = S.cy; $('#rad').value = S.rad; $('#minRad').value = S.minRad; $('#cx').max = S.gw - 1; $('#cy').max = S.gh - 1; }

  function computeAll() {
    readInputs();
    cells = []; lastCells = []; lastBlocked = 0;
    var counts = { euclid: 0, manhattan: 0, chebyshev: 0, hex: 0 }, maxD = { euclid: 0, manhattan: 0, chebyshev: 0, hex: 0 };
    for (var y = 0; y < S.gh; y++) for (var x = 0; x < S.gw; x++) {
      ['euclid', 'manhattan', 'chebyshev', 'hex'].forEach(function (m) { var d = metricDist(m, x, y); if (d > maxD[m]) maxD[m] = d; if (d <= S.rad + 1e-9) counts[m]++; });
      if (isObstacle(x, y)) continue;
      if (!rawInShape(x, y)) continue;
      var blocked = losBlocked(x, y);
      cells.push({ x: x, y: y, d: metricDist(S.metric, x, y), blocked: blocked, actor: isActor(x, y) });
      if (blocked) lastBlocked++; else lastCells.push({ x: x, y: y, d: metricDist(S.metric, x, y) });
    }
    lastCells.sort(function (a, b) { return a.d - b.d || a.y - b.y || a.x - b.x; });
    var cur = lastCells.length, total = S.gw * S.gh;
    $('#sCount').textContent = cur + ' 格';
    $('#sRatio').textContent = GK.round(cur / total * 100, 2) + '%';
    $('#sBlocked').textContent = lastBlocked + ' 格';
    var shapeNames = { circle: '圆形/半径', cone: '扇形 ' + GK.round(S.coneDeg, 0) + '° 朝 ' + GK.round(S.dirDeg, 0) + '°', line: '直线 朝 ' + GK.round(S.dirDeg, 0) + '°', ring: '环形 ' + S.minRad + '~' + S.rad, cross: '十字', custom: '自定义掩码' };
    $('#sShape').textContent = shapeNames[S.shape];
    var names = { euclid: ['欧氏 Euclidean', '圆形'], manhattan: ['曼哈顿 Manhattan', '菱形'], chebyshev: ['切比雪夫 Chebyshev', '方形'], hex: ['六边形 Hex', '六边形距离'] };
    var h = '';
    ['euclid', 'manhattan', 'chebyshev', 'hex'].forEach(function (m) {
      h += '<tr' + (m === S.metric ? ' class="selrow"' : '') + '><td><b>' + names[m][0] + '</b>' + (m === S.metric ? ' <span class="pill acc">当前</span>' : '') + '<div class="hint" style="font-size:11px">' + names[m][1] + '</div></td><td class="num"><b>' + counts[m] + '</b> 格</td><td class="num">' + GK.round(maxD[m], 2) + '</td></tr>';
    });
    $('#cmpBody').innerHTML = h;
    var ch = '', lim = Math.min(lastCells.length, 600);
    for (var k = 0; k < lim; k++) {
      var c = lastCells[k], tag = (c.x === S.cx && c.y === S.cy && !S.actorW && !S.actorH) ? '<span class="pill acc">起点</span>' : (isActor(c.x, c.y) ? '<span class="pill acc">角色</span>' : (Math.abs(c.d - S.rad) < 1e-6 ? '<span class="pill">边界</span>' : ''));
      ch += '<tr><td class="num">' + (k + 1) + '</td><td class="num">' + c.x + '</td><td class="num">' + c.y + '</td><td class="num">' + GK.round(c.d, 2) + '</td><td>' + tag + '</td></tr>';
    }
    if (lastCells.length > lim) ch += '<tr><td colspan="5" class="muted" style="padding:8px">共 ' + lastCells.length + ' 格，仅显示前 ' + lim + ' 格；完整列表请用复制/下载</td></tr>';
    $('#coordBody').innerHTML = ch || '<tr><td colspan="5" class="muted" style="padding:12px">范围内没有可达格子</td></tr>';
    $('#mapPill').textContent = names[S.metric][0].split(' ')[0] + ' · ' + shapeNames[S.shape] + ' · ' + cur + ' 格' + (lastBlocked ? ' · 墙挡 ' + lastBlocked : '');
    draw(); updateHover();
  }

  // 六边形中心（odd-r 偏移：奇数行右移半格）
  function hexCenter(x, y) {
    var cw = L.cell, rh = L.cell * 0.8660254;
    return { x: L.ox + x * cw + ((y & 1) ? cw / 2 : 0) + cw / 2, y: L.oy + y * rh + rh / 2 };
  }
  function drawHexPath(px, py, cw) {
    var r = cw / Math.sqrt(3);
    g.beginPath();
    for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i - 30), x = px + r * Math.cos(a), y = py + r * Math.sin(a); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.closePath();
  }
  function draw() {
    var hex = S.grid === 'hex';
    var Wav = Math.max(320, wrap.clientWidth || 520);
    var rw = hex ? 2.15 : 1.35, rh2 = hex ? 1.75 : 1.35;
    var cell = Math.min((Wav - 44) / (S.gw * rw), 500 / (S.gh * rh2), hex ? 40 : 46);
    cell = Math.max(5, cell);
    var boardW, boardH;
    if (hex) { boardW = S.gw * cell + cell * 0.5; boardH = S.gh * cell * 0.8660254 + cell * 0.15; }
    else { boardW = S.gw * cell; boardH = S.gh * cell; }
    var padL = hex ? 16 : 22, padT = 20, padR = 14, padB = 12;
    var Wc = Math.max(Wav, boardW + padL + padR), Hc = Math.max(120, boardH + padT + padB);
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = Wc + 'px'; cv.style.height = Hc + 'px'; cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    L = { cell: cell, ox: padL + (Wc - padL - padR - boardW) / 2, oy: padT, W: Wc, H: Hc, hex: hex };
    var accent = cssVar('--accent'), line = cssVar('--line'), line2 = cssVar('--line2'), panel2 = cssVar('--panel2'), field = cssVar('--field'), ink = cssVar('--muted'), txt = cssVar('--text');
    g.clearRect(0, 0, Wc, Hc); g.fillStyle = panel2; g.fillRect(0, 0, Wc, Hc);
    if (!hex) {
      g.fillStyle = field; g.fillRect(L.ox, L.oy, boardW, boardH);
      // 障碍底
      for (var oy = 0; oy < S.gh; oy++) for (var ox = 0; ox < S.gw; ox++) if (isObstacle(ox, oy)) { g.fillStyle = rgba('#3b4252', 0.85); g.fillRect(L.ox + ox * cell, L.oy + oy * cell, cell + .5, cell + .5); }
    } else {
      g.fillStyle = field; g.fillRect(L.ox - 4, L.oy - 4, boardW + 8, boardH + 8);
    }
    var cellMap = {};
    cells.forEach(function (c) { cellMap[c.x + ',' + c.y] = c; });
    for (var y = 0; y < S.gh; y++) for (var x = 0; x < S.gw; x++) {
      var c = cellMap[x + ',' + y], obs = isObstacle(x, y), actor = isActor(x, y);
      var px, py, cw;
      if (hex) { var hc = hexCenter(x, y); px = hc.x; py = hc.y; cw = cell; }
      else { px = L.ox + x * cell; py = L.oy + y * cell; cw = cell; }
      if (c && !obs) {
        var t = S.rad <= 0 ? 1 : 1 - c.d / (S.rad + 1), a = 0.14 + Math.max(0, t) * 0.42;
        g.fillStyle = c.blocked ? 'rgba(120,125,140,0.28)' : rgba(accent, a);
        if (hex) { drawHexPath(px, py, cw); g.fill(); } else g.fillRect(px, py, cw, cw);
      }
      if (actor) {
        g.fillStyle = rgba(accent, 0.35);
        if (hex) { drawHexPath(px, py, cw); g.fill(); } else g.fillRect(px, py, cw, cw);
      }
      if (obs) {
        g.fillStyle = 'rgba(45,50,62,0.9)';
        if (hex) { drawHexPath(px, py, cw); g.fill(); g.strokeStyle = '#1f2430'; g.lineWidth = 1.2; g.stroke(); } else g.fillRect(px, py, cw, cw);
      }
      if (c && c.blocked && !obs) {
        if (hex) { drawHexPath(px, py, cw); g.save(); g.clip(); g.strokeStyle = 'rgba(160,166,180,.55)'; g.lineWidth = 1; for (var q = -cw; q < cw * 2; q += 6) { g.beginPath(); g.moveTo(px - cw + q, py + cw); g.lineTo(px + q, py - cw); g.stroke(); } g.restore(); }
        else { g.strokeStyle = 'rgba(160,166,180,.55)'; g.lineWidth = 1; for (var q2 = 4; q2 < cw * 1.6; q2 += 6) { g.beginPath(); g.moveTo(px + q2, py + cw); g.lineTo(px + q2 - cw, py); g.stroke(); } }
      }
    }
    // 网格线
    g.strokeStyle = line; g.lineWidth = 1;
    if (!hex) {
      g.beginPath();
      for (var i = 0; i <= S.gw; i++) { var xx = Math.round(L.ox + i * cell) + .5; g.moveTo(xx, L.oy); g.lineTo(xx, L.oy + boardH); }
      for (var j = 0; j <= S.gh; j++) { var yy = Math.round(L.oy + j * cell) + .5; g.moveTo(L.ox, yy); g.lineTo(L.ox + boardW, yy); }
      g.stroke();
    } else {
      for (var hy = 0; hy < S.gh; hy++) for (var hx = 0; hx < S.gw; hx++) { var hc2 = hexCenter(hx, hy); drawHexPath(hc2.x, hc2.y, cell); g.stroke(); }
    }
    // 最终可达边界描边
    var visMap = {}; lastCells.forEach(function (c) { visMap[c.x + ',' + c.y] = 1; });
    if (!hex) {
      g.strokeStyle = accent; g.lineWidth = 2.4; g.beginPath();
      lastCells.forEach(function (c) {
        var px = L.ox + c.x * cell, py = L.oy + c.y * cell;
        if (!visMap[c.x + ',' + (c.y - 1)]) { g.moveTo(px, py); g.lineTo(px + cell, py); }
        if (!visMap[c.x + ',' + (c.y + 1)]) { g.moveTo(px, py + cell); g.lineTo(px + cell, py + cell); }
        if (!visMap[(c.x - 1) + ',' + c.y]) { g.moveTo(px, py); g.lineTo(px, py + cell); }
        if (!visMap[(c.x + 1) + ',' + c.y]) { g.moveTo(px + cell, py); g.lineTo(px + cell, py + cell); }
      });
      g.stroke();
    } else {
      g.strokeStyle = accent; g.lineWidth = 2.2;
      lastCells.forEach(function (c) { var hc3 = hexCenter(c.x, c.y); drawHexPath(hc3.x, hc3.y, cell); g.stroke(); });
    }
    // 刻度
    g.fillStyle = ink; g.font = '10px ui-monospace,monospace'; g.textBaseline = 'middle';
    var step = cell >= 22 ? 1 : cell >= 12 ? 2 : cell >= 7 ? 5 : 10;
    g.textAlign = 'center';
    for (var x3 = 0; x3 < S.gw; x3 += step) g.fillText(String(x3), L.ox + (x3 + .5) * cell, L.oy - 10);
    g.textAlign = 'right';
    for (var y3 = 0; y3 < S.gh; y3 += step) g.fillText(String(y3), L.ox - 6, L.oy + (y3 + .5) * cell);
    // 角色标记
    if (!hex) {
      var rx = L.ox + S.cx * cell, ry = L.oy + S.cy * cell, rw2 = S.actorW * cell, rh3 = S.actorH * cell;
      g.strokeStyle = accent; g.lineWidth = 2.4; g.strokeRect(rx + 1.2, ry + 1.2, rw2 - 2.4, rh3 - 2.4);
      var ccx = rx + rw2 / 2, ccy = ry + rh3 / 2, r = Math.max(2.5, Math.min(7, cell * 0.2));
      g.beginPath(); g.arc(ccx, ccy, r, 0, Math.PI * 2); g.fillStyle = accent; g.fill(); g.strokeStyle = cssVar('--card'); g.lineWidth = 1.5; g.stroke();
    } else {
      var hc4 = hexCenter(S.cx, S.cy); drawHexPath(hc4.x, hc4.y, cell); g.strokeStyle = accent; g.lineWidth = 2.4; g.stroke();
      g.beginPath(); g.arc(hc4.x, hc4.y, Math.max(2.5, cell * 0.16), 0, Math.PI * 2); g.fillStyle = accent; g.fill();
    }
    // 悬停高亮
    if (hover && hover.x >= 0 && hover.y >= 0 && hover.x < S.gw && hover.y < S.gh) {
      g.strokeStyle = txt; g.lineWidth = 2; g.setLineDash([3, 2]);
      if (hex) { var hc5 = hexCenter(hover.x, hover.y); drawHexPath(hc5.x, hc5.y, cell); g.stroke(); }
      else g.strokeRect(L.ox + hover.x * cell + 1, L.oy + hover.y * cell + 1, cell - 2, cell - 2);
      g.setLineDash([]);
    }
    g.strokeStyle = line2; g.lineWidth = 1; g.strokeRect(Math.round(L.ox) + .5, Math.round(L.oy) + .5, boardW, boardH);
  }

  function updateHover() {
    if (!hover) { $('#hoverBox').innerHTML = '把鼠标移到左侧网格上查看该格坐标、各度量距离与视线遮挡…'; return; }
    var x = hover.x, y = hover.y, obs = isObstacle(x, y), bl = losBlocked(x, y), raw = rawInShape(x, y), inF = !obs && raw && !bl;
    var e = metricDist('euclid', x, y), m = metricDist('manhattan', x, y), c = metricDist('chebyshev', x, y), hx = metricDist('hex', x, y);
    function line(n, d, cur) { return '<div style="display:flex;justify-content:space-between;gap:8px"><span>' + n + '</span><b style="color:' + (cur ? 'var(--accent-d)' : 'var(--text)') + '">' + GK.round(d, 2) + (d <= S.rad + 1e-9 && d >= S.minRad - 1e-9 ? ' 在距离内' : (d > S.rad ? ' 超最大半径' : ' 小于最小射程')) + '</b></div>'; }
    var status = obs ? '障碍 / 墙格，不可选' : !raw ? '超出形状范围' : bl ? '在形状内，但视线被墙挡住' : '可达';
    $('#hoverBox').innerHTML =
      '<div style="font-size:13px;margin-bottom:6px">坐标 <b style="color:var(--ink)">(' + x + ', ' + y + ')</b> ' + (isActor(x, y) ? '<span class="pill acc">角色占格</span>' : '') + (obs ? ' <span class="pill bad">障碍</span>' : '') + '</div>' +
      line('欧氏 euclid', e, S.metric === 'euclid') + line('曼哈顿 manhattan', m, S.metric === 'manhattan') + line('切比雪夫 chebyshev', c, S.metric === 'chebyshev') + line('六边形 hex', hx, S.metric === 'hex') +
      '<div style="margin-top:6px;color:' + (inF ? 'var(--green)' : 'var(--muted)') + '">' + status + (raw && bl ? '（关闭「障碍与视线遮挡」可忽略）' : '') + '</div>';
  }

  function cellFromEvent(e) {
    var rect = cv.getBoundingClientRect(), mx = e.clientX - rect.left - L.ox, my = e.clientY - rect.top - L.oy;
    if (L.hex) {
      var cw = L.cell, rh = cw * 0.8660254, row = Math.floor(my / rh);
      var best = null, bd = 1e9;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var x = Math.floor(mx / cw) + dx, y = row + dy; if (x < 0 || y < 0 || x >= S.gw || y >= S.gh) continue;
        var hc = hexCenter(x, y), d = Math.hypot(mx - (hc.x - L.ox), my - (hc.y - L.oy)); if (d < bd) { bd = d; best = { x: x, y: y }; }
      }
      return best;
    }
    var gx = Math.floor(mx / L.cell), gy = Math.floor(my / L.cell);
    if (gx < 0 || gy < 0 || gx >= S.gw || gy >= S.gh) return null; return { x: gx, y: gy };
  }
  cv.addEventListener('pointerdown', function (e) {
    var c = cellFromEvent(e); if (!c) return;
    if (S.shape === 'custom' && (e.shiftKey || e.button === 2)) { // Shift+点击 切换自定义掩码
      var m = parseMask($('#customMask').value, S.gw, S.gh) || { data: new Uint8Array(S.gw * S.gh), w: S.gw, h: S.gh };
      m.data[c.y * S.gw + c.x] = m.data[c.y * S.gw + c.x] ? 0 : 1;
      var lines = []; for (var y = 0; y < S.gh; y++) { var s = ''; for (var x = 0; x < S.gw; x++) s += m.data[y * S.gw + x] ? '1' : '0'; lines.push(s); } $('#customMask').value = lines.join('\n'); computeAll(); return;
    }
    dragging = true; S.cx = Math.min(c.x, S.gw - S.actorW); S.cy = Math.min(c.y, S.gh - S.actorH); syncInputs(); hover = c;
    if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { } }
    computeAll();
  });
  cv.addEventListener('pointermove', function (e) {
    var c = cellFromEvent(e);
    if (dragging && c) { S.cx = Math.min(c.x, S.gw - S.actorW); S.cy = Math.min(c.y, S.gh - S.actorH); syncInputs(); hover = c; computeAll(); return; }
    var changed = (!!c !== !!hover) || (c && hover && (c.x !== hover.x || c.y !== hover.y));
    hover = c; if (changed) { draw(); updateHover(); }
  });
  cv.addEventListener('pointerup', function () { dragging = false; });
  cv.addEventListener('pointerleave', function () { if (dragging) return; hover = null; draw(); updateHover(); });
  cv.addEventListener('contextmenu', function (e) { if (S.shape === 'custom') e.preventDefault(); });

  root.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('#shapeSeg,#metricSeg,#gridSeg')) return;
    if (['gw', 'gh', 'cx', 'cy', 'rad', 'minRad', 'dirDeg', 'coneDeg', 'actorW', 'actorH', 'obstacles', 'customMask'].indexOf(e.target.id) >= 0) {
      if (e.target.id === 'gw' || e.target.id === 'gh') { readInputs(); $('#cx').max = S.gw - 1; $('#cy').max = S.gh - 1; }
      computeAll();
    }
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'losOn') { computeAll(); return; }
    if (['gw', 'gh', 'cx', 'cy', 'rad', 'minRad', 'dirDeg', 'coneDeg', 'actorW', 'actorH'].indexOf(e.target.id) >= 0) { syncInputs(); computeAll(); }
  });
  $('#shapeSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-s]'); if (!b) return; S.shape = b.dataset.s; Array.prototype.forEach.call(root.querySelectorAll('#shapeSeg button'), function (x) { x.classList.toggle('on', x === b); }); computeAll(); });
  $('#metricSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-m]'); if (!b) return; S.metric = b.dataset.m; Array.prototype.forEach.call(root.querySelectorAll('#metricSeg button'), function (x) { x.classList.toggle('on', x === b); }); computeAll(); });
  $('#gridSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-g]'); if (!b) return;
    S.grid = b.dataset.g; Array.prototype.forEach.call(root.querySelectorAll('#gridSeg button'), function (x) { x.classList.toggle('on', x === b); });
    if (S.grid === 'hex') { S.metric = 'hex'; Array.prototype.forEach.call(root.querySelectorAll('#metricSeg button'), function (x) { x.classList.toggle('on', x.dataset.m === 'hex'); }); }
    else if (S.metric === 'hex') { S.metric = 'euclid'; Array.prototype.forEach.call(root.querySelectorAll('#metricSeg button'), function (x) { x.classList.toggle('on', x.dataset.m === 'euclid'); }); }
    computeAll();
  });
  $('#resetAll').onclick = function () {
    $('#cx').value = 7; $('#cy').value = 7; $('#gw').value = 15; $('#gh').value = 15; $('#rad').value = 4; $('#minRad').value = 0; $('#dirDeg').value = 0; $('#coneDeg').value = 90; $('#actorW').value = 1; $('#actorH').value = 1; $('#obstacles').value = ''; $('#customMask').value = ''; $('#losOn').checked = true;
    S.shape = 'circle'; S.metric = 'euclid'; S.grid = 'square';
    root.querySelectorAll('#shapeSeg button').forEach(function (x) { x.classList.toggle('on', x.dataset.s === 'circle'); });
    root.querySelectorAll('#metricSeg button').forEach(function (x) { x.classList.toggle('on', x.dataset.m === 'euclid'); });
    root.querySelectorAll('#gridSeg button').forEach(function (x) { x.classList.toggle('on', x.dataset.g === 'square'); });
    syncInputs(); computeAll();
  };

  function csv() { return 'x,y,distance\n' + lastCells.map(function (c) { return c.x + ',' + c.y + ',' + GK.round(c.d, 3); }).join('\n'); }
  function jsonData() { return JSON.stringify({ grid: [S.gw, S.gh], origin: [S.cx, S.cy], shape: S.shape, metric: S.metric, radius: S.rad, minRadius: S.minRad, cells: lastCells.map(function (c) { return [c.x, c.y, GK.round(c.d, 3)]; }) }, null, 2); }
  $('#cpCsv').onclick = function () { GK.copy(csv()); };
  $('#cpJson').onclick = function () { GK.copy(JSON.stringify(lastCells.map(function (c) { return [c.x, c.y]; }))); };
  $('#dlCsv').onclick = function () { var head = '# grid ' + S.gw + 'x' + S.gh + ' origin (' + S.cx + ',' + S.cy + ') shape ' + S.shape + ' metric ' + S.metric + ' radius ' + S.rad + ' minRadius ' + S.minRad + '\n'; GK.download('range_cells.csv', '\ufeff' + head + csv() + '\n', 'text/csv;charset=utf-8'); };
  $('#dlJson').onclick = function () { GK.download('range_cells.json', jsonData(), 'application/json'); };
  $('#dlPng').onclick = function () {
    var keep = hover; hover = null; draw();
    cv.toBlob(function (blob) { GK.download('range_map.png', blob, 'image/png'); if (keep) { hover = keep; draw(); } }, 'image/png');
    ctx.toast ? ctx.toast('已导出 PNG') : 0;
  };
  ctx.onTheme(draw);
  ctx.onCleanup(function () { dragging = false; });
  computeAll();
});