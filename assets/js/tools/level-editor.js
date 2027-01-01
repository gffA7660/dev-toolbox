/* 关卡 / 地图编辑器：俯视绘制 + 区域/对象 + 撤销重做 + JSON / CSV / TMX + 等距预览 */
GK.registerTool('level-editor', function (root, ctx) {
  var TERR = [
    { id: 0, name: '空', color: '#1b222b' },
    { id: 1, name: '草地', color: '#4f8a52' },
    { id: 2, name: '泥地', color: '#8a6a45' },
    { id: 3, name: '水', color: '#3b7fb5' },
    { id: 4, name: '石板', color: '#7c8590' },
    { id: 5, name: '矿石', color: '#6d7fd6' },
    { id: 6, name: '树', color: '#2e6b3a' },
    { id: 7, name: '墙', color: '#a3a9b3' }
  ];
  var OBJT = [
    { type: 'spawn', name: '出生点', color: '#ffd166', zone: false },
    { type: 'portal', name: '传送点', color: '#5ec8f2', zone: false },
    { type: 'shop', name: '商店', color: '#f2a65a', zone: false },
    { type: 'monster', name: '刷怪点', color: '#e05d8a', zone: false },
    { type: 'house', name: '房屋区域', color: '#a07bf2', zone: true },
    { type: 'trigger', name: '触发区', color: '#ff6b6b', zone: true }
  ];
  var cols = 24, rows = 14, grid = new Array(cols * rows).fill(0), objs = [], nextId = 1;
  var zoom = 28, view = 'top', mode = 'paint', curTerrain = 1, curObj = 'spawn', selectedId = null;
  var hover = null, drag = null, painting = false, undoStack = [], redoStack = [];
  var $ = function (s) { return root.querySelector(s); };

  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">地图设置与工具 <small>LEVEL EDITOR</small><span class="ph-r"><span class="pill" id="lePill">—</span><button class="btn sm primary" id="leDlTop" title="按所选格式下载当前地图（JSON / CSV / TMX）">导出地图</button></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:92px;margin:0"><span>列数 W</span><input type="number" id="leCols" min="4" max="80" step="1" value="24"></label>
        <label class="f" style="width:92px;margin:0"><span>行数 H</span><input type="number" id="leRows" min="4" max="60" step="1" value="14"></label>
        <label class="f" style="width:110px;margin:0"><span>格子像素 <em>缩放</em></span><input type="number" id="leZoom" min="12" max="44" step="1" value="28"></label>
        <label class="f" style="width:140px;margin:0"><span>视图</span><select id="leView"><option value="top">俯视编辑</option><option value="iso">等距预览</option></select></label>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="leUndo" title="Ctrl+Z">撤销</button>
        <button class="btn sm ghost" id="leRedo" title="Ctrl+Y">重做</button>
        <button class="btn sm ghost" id="leDemo">载入示例</button>
        <button class="btn sm ghost" id="leClear">清空地图</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
        <span class="mini-label" style="margin:0">地形 / 工具</span>
        <button class="btn sm ghost" data-tool="paint" id="leToolPaint">画笔</button>
        <button class="btn sm ghost" data-tool="rect" id="leToolRect">矩形</button>
        <button class="btn sm ghost" data-tool="fill" id="leToolFill">填充</button>
        <button class="btn sm ghost" data-tool="erase" id="leToolErase">橡皮</button>
        <span id="leTerrPal" style="display:flex;gap:5px;flex-wrap:wrap"></span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
        <span class="mini-label" style="margin:0">对象 / 区域</span>
        <span id="leObjPal" style="display:flex;gap:5px;flex-wrap:wrap"></span>
        <span class="hint" style="margin:0">点击放置，区域类可拖出矩形；右键删除对象；切到等距视图查看斜视效果。</span>
      </div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">地图画布 <small>CANVAS</small><span class="ph-r"><span class="pill" id="leHover">—</span></span></div>
        <div class="tpanel-b">
          <div id="leWrap" style="overflow:auto;max-height:560px;background:var(--field);border:1px solid var(--line);border-radius:6px;padding:6px;text-align:center">
            <canvas id="leCv" style="display:block;margin:0 auto;cursor:crosshair;image-rendering:pixelated;max-width:none"></canvas>
          </div>
          <div class="hint" id="leHint" style="margin-top:8px">当前：画笔 · 草地。在画布上点击或拖动绘制；滚动画布查看更大的地图。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出预览 <small>EXPORT · JSON / CSV / TMX</small><span class="ph-r">
          <select id="leExpFmt" style="height:26px;width:150px"><option value="json">地图 JSON</option><option value="csv">地面层 CSV</option><option value="tmx">Tiled TMX</option></select>
          <button class="btn sm ghost" id="leRefreshOut">刷新</button>
          <button class="btn sm ghost" id="leCopyOut">复制</button>
          <button class="btn sm primary" id="leDlOut">下载</button>
        </span></div>
        <div class="tpanel-b"><textarea id="leOut" class="mono" readonly style="width:100%;height:170px;font-size:11px;line-height:1.5"></textarea>
        <div class="rowf" style="margin-top:8px"><button class="btn sm ghost" id="leDlObjCsv">另存对象列表 CSV</button><span class="hint" style="margin:0">JSON 含地形、对象与调色板；TMX 中 tileset 引用占位 tileset.png，可在 Tiled 里替换成自己的图块图。</span></div></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">图例与统计 <small>LEGEND</small></div>
        <div class="tpanel-b">
          <div class="stat-row"><div class="stat"><b id="leStatTiles">0</b><span>已绘制格</span></div><div class="stat"><b id="leStatObjs">0</b><span>对象数量</span></div><div class="stat"><b id="leStatSize">24×14</b><span>地图尺寸</span></div></div>
          <div id="leLegend" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">对象列表 <small>OBJECTS</small><span class="ph-r"><span class="pill" id="leSelPill">未选中</span></span></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>名称 / 备注</span><input type="text" id="leSelName" placeholder="如：村长 / 出生点"></label>
            <label class="f"><span>类型</span><select id="leSelType"></select></label>
          </div>
          <div class="g4" style="margin-top:8px">
            <label class="f"><span>X</span><input type="number" id="leSelX" min="0" step="1"></label>
            <label class="f"><span>Y</span><input type="number" id="leSelY" min="0" step="1"></label>
            <label class="f"><span>宽 W</span><input type="number" id="leSelW" min="1" step="1"></label>
            <label class="f"><span>高 H</span><input type="number" id="leSelH" min="1" step="1"></label>
          </div>
          <div class="rowf" style="margin-top:8px">
            <button class="btn sm primary" id="leSelApply">应用修改</button>
            <button class="btn sm ghost" id="leSelDel">删除对象</button>
          </div>
          <div class="hint" id="leSelHint" style="margin:6px 0 8px">点击画布上的对象，或在下方列表里选一个，可在这里改它的位置、大小和名称。</div>
          <div id="leObjList" style="max-height:150px;overflow:auto;margin:-2px -4px 0"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">操作说明 <small>SHORTCUTS</small></div>
        <div class="tpanel-b"><div class="hint" style="margin:0">Ctrl+Z 撤销，Ctrl+Y / Ctrl+Shift+Z 重做；矩形工具和区域对象按住拖动；右键删除对象；切换“等距预览”后画布只读。</div></div>
      </div>
    </div>
  </div>`;

  // 调色板按钮
  function buildPalette() {
    $('#leTerrPal').innerHTML = TERR.map(function (t) {
      return '<button class="chip" data-terr="' + t.id + '" style="display:flex;align-items:center;gap:5px" title="' + t.name + '"><i style="width:11px;height:11px;border-radius:2px;background:' + t.color + ';border:1px solid rgba(0,0,0,.25);display:inline-block"></i>' + t.name + '</button>';
    }).join('');
    $('#leObjPal').innerHTML = OBJT.map(function (o) {
      return '<button class="chip" data-obj="' + o.type + '" style="display:flex;align-items:center;gap:5px"><i style="width:11px;height:11px;border-radius:50%;background:' + o.color + ';display:inline-block"></i>' + o.name + '</button>';
    }).join('');
    $('#leSelType').innerHTML = OBJT.map(function (o) { return '<option value="' + o.type + '">' + o.name + '</option>'; }).join('');
    $('#leLegend').innerHTML = TERR.map(function (t) { return '<span style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--sub)"><i style="width:10px;height:10px;border-radius:2px;background:' + t.color + ';display:inline-block"></i>' + t.name + '</span>'; }).join('');
    $('#leTerrPal').querySelectorAll('[data-terr]').forEach(function (b) {
      b.onclick = function () { setTool('paint'); curTerrain = +b.dataset.terr; markTool(); };
    });
    $('#leObjPal').querySelectorAll('[data-obj]').forEach(function (b) {
      b.onclick = function () { mode = 'object'; curObj = b.dataset.obj; markTool(); };
    });
  }
  function setTool(t) { mode = t; if (t === 'erase') curTerrain = 0; markTool(); }
  function markTool() {
    ['paint', 'rect', 'fill', 'erase'].forEach(function (t) {
      var b = root.querySelector('[data-tool="' + t + '"]'); if (b) b.classList.toggle('on', mode === t);
    });
    root.querySelectorAll('[data-terr]').forEach(function (b) { b.classList.toggle('on', mode === 'paint' && +b.dataset.terr === curTerrain); });
    root.querySelectorAll('[data-obj]').forEach(function (b) { b.classList.toggle('on', mode === 'object' && b.dataset.obj === curObj); });
    var names = { paint: '画笔', rect: '矩形', fill: '填充', erase: '橡皮', object: '对象' };
    var tn = mode === 'object' ? (OBJT.find(function (o) { return o.type === curObj; }) || {}).name : (TERR.find(function (t) { return t.id === curTerrain; }) || {}).name;
    $('#leHint').textContent = view === 'iso' ? '等距视图只读预览，切回俯视编辑继续绘制。' : '当前：' + names[mode] + ' · ' + (tn || '') + (mode === 'rect' || mode === 'fill' ? '（按住 / 点击拖动）' : '') + '。右键删除对象。';
    draw();
  }
  function snapshot() { return { cols: cols, rows: rows, grid: grid.slice(), objs: objs.map(function (o) { return Object.assign({}, o); }) }; }
  function pushUndo() { undoStack.push(snapshot()); if (undoStack.length > 80) undoStack.shift(); redoStack = []; updateBtns(); }
  function restoreSnapshot(s) {
    cols = s.cols; rows = s.rows; grid = s.grid.slice(); objs = s.objs.map(function (o) { return Object.assign({}, o); });
    nextId = objs.reduce(function (m, o) { return Math.max(m, o.id || 0); }, 0) + 1;
    $('#leCols').value = cols; $('#leRows').value = rows;
    if (selectedId && !objs.some(function (o) { return o.id === selectedId; })) selectedId = null;
    afterChange(false);
  }
  function undo() { if (!undoStack.length) { GK.toast('没有可撤销的操作'); return; } redoStack.push(snapshot()); restoreSnapshot(undoStack.pop()); }
  function redo() { if (!redoStack.length) { GK.toast('没有可重做的操作'); return; } undoStack.push(snapshot()); restoreSnapshot(redoStack.pop()); }
  function updateBtns() { $('#leUndo').disabled = !undoStack.length; $('#leRedo').disabled = !redoStack.length; }
  function afterChange(touch) {
    if (touch !== false && typeof ctx.touchState === 'function') ctx.touchState({ undo: false });
    updateBtns(); renderObjects(); renderStats(); draw(); refreshOut();
  }
  function idx(x, y) { return y * cols + x; }
  function inMap(x, y) { return x >= 0 && y >= 0 && x < cols && y < rows; }
  function resizeMap(nc, nr) {
    nc = Math.max(4, Math.min(80, nc | 0)); nr = Math.max(4, Math.min(60, nr | 0));
    if (nc === cols && nr === rows) return;
    pushUndo();
    var ng = new Array(nc * nr).fill(0);
    for (var y = 0; y < Math.min(rows, nr); y++) for (var x = 0; x < Math.min(cols, nc); x++) ng[y * nc + x] = grid[idx(x, y)];
    cols = nc; rows = nr; grid = ng;
    objs = objs.filter(function (o) { return o.x < cols && o.y < rows; });
    $('#leCols').value = cols; $('#leRows').value = rows;
    afterChange();
  }
  function canvasPos(e) {
    var cv = $('#leCv'), r = cv.getBoundingClientRect();
    var sx = cv.width / r.width, sy = cv.height / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }
  function cellTop(px, py) { return { x: Math.floor(px / zoom), y: Math.floor(py / zoom) }; }
  function cellIso(px, py) {
    // 等距投影反算仅用于悬停预览，不编辑
    var tw = zoom * 1.35, th = tw * 0.5, ox = $('#leCv').width / 2, oy = 26;
    var x = ((px - ox) / (tw / 2) + (py - oy) / (th / 2)) / 2, y = ((py - oy) / (th / 2) - (px - ox) / (tw / 2)) / 2;
    return { x: Math.floor(x), y: Math.floor(y) };
  }
  function draw() {
    var cv = $('#leCv'), g = cv.getContext('2d');
    var cs = getComputedStyle(root);
    var bg = (cs.getPropertyValue('--field') || '#111').trim();
    if (view === 'iso') {
      var tw = Math.max(18, zoom * 1.35), th = tw / 2, ox = (cols + rows) * tw / 2 + 4, oy = 26;
      var W = Math.ceil((cols + rows) * tw / 2 + 16), H = Math.ceil((cols + rows) * th / 2 + tw + 30);
      cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // 地面 + 侧面
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var tid = grid[idx(x, y)], t = TERR[tid] || TERR[0];
        var cx = ox + (x - y) * tw / 2, cy = oy + (x + y) * th / 2;
        var top = tid !== 0;
        var depth = top ? Math.max(4, tw * 0.16) : 0;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + tw / 2, cy + th / 2); g.lineTo(cx, cy + th); g.lineTo(cx - tw / 2, cy + th / 2); g.closePath();
        g.fillStyle = t.color; g.fill();
        if (top) {
          g.fillStyle = 'rgba(0,0,0,.26)';
          g.beginPath(); g.moveTo(cx - tw / 2, cy + th / 2); g.lineTo(cx, cy + th); g.lineTo(cx, cy + th + depth); g.lineTo(cx - tw / 2, cy + th / 2 + depth); g.closePath(); g.fill();
          g.fillStyle = 'rgba(0,0,0,.42)';
          g.beginPath(); g.moveTo(cx + tw / 2, cy + th / 2); g.lineTo(cx, cy + th); g.lineTo(cx, cy + th + depth); g.lineTo(cx + tw / 2, cy + th / 2 + depth); g.closePath(); g.fill();
        }
        g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.7; g.stroke();
      }
      // 对象标记
      objs.forEach(function (o) {
        var ot = OBJT.find(function (q) { return q.type === o.type; }) || OBJT[0];
        var cx = ox + (o.x + (o.w - 1) / 2 - (o.y + (o.h - 1) / 2)) * tw / 2;
        var cy = oy + (o.x + (o.w - 1) / 2 + o.y + (o.h - 1) / 2) * th / 2 + th / 2;
        g.fillStyle = ot.color; g.globalAlpha = 0.9;
        g.beginPath(); g.arc(cx, cy - tw * 0.12, Math.max(5, tw * 0.16), 0, 7); g.fill(); g.globalAlpha = 1;
        g.fillStyle = '#fff'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(ot.name.charAt(0), cx, cy - tw * 0.12);
      });
      return;
    }
    cv.width = cols * zoom; cv.height = rows * zoom; cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
    g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
    for (var yy = 0; yy < rows; yy++) for (var xx = 0; xx < cols; xx++) {
      var tt = TERR[grid[idx(xx, yy)]] || TERR[0];
      g.fillStyle = tt.color; g.fillRect(xx * zoom, yy * zoom, zoom, zoom);
      if (tt.id === 5) { g.fillStyle = '#c8d4ff'; g.beginPath(); g.arc(xx * zoom + zoom * 0.35, yy * zoom + zoom * 0.55, zoom * 0.12, 0, 7); g.arc(xx * zoom + zoom * 0.65, yy * zoom + zoom * 0.38, zoom * 0.1, 0, 7); g.fill(); }
      if (tt.id === 6) { g.fillStyle = '#1d4d2a'; g.beginPath(); g.arc(xx * zoom + zoom / 2, yy * zoom + zoom / 2, zoom * 0.31, 0, 7); g.fill(); g.fillStyle = '#6b4a2b'; g.fillRect(xx * zoom + zoom * 0.45, yy * zoom + zoom * 0.55, zoom * 0.1, zoom * 0.3); }
      if (tt.id === 7) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(xx * zoom + zoom * 0.18, yy * zoom + zoom * 0.18, zoom * 0.64, zoom * 0.64); }
      if (tt.id === 3) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(xx * zoom + zoom * 0.2, yy * zoom + zoom * 0.55); g.quadraticCurveTo(xx * zoom + zoom * 0.5, yy * zoom + zoom * 0.4, xx * zoom + zoom * 0.8, yy * zoom + zoom * 0.55); g.stroke(); }
    }
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1;
    for (var gx = 0; gx <= cols; gx++) { g.beginPath(); g.moveTo(gx * zoom + 0.5, 0); g.lineTo(gx * zoom + 0.5, rows * zoom); g.stroke(); }
    for (var gy = 0; gy <= rows; gy++) { g.beginPath(); g.moveTo(0, gy * zoom + 0.5); g.lineTo(cols * zoom, gy * zoom + 0.5); g.stroke(); }
    // 对象
    objs.forEach(function (o) {
      var ot = OBJT.find(function (q) { return q.type === o.type; }) || OBJT[0];
      var x = o.x * zoom, y = o.y * zoom, w = o.w * zoom, h = o.h * zoom;
      g.fillStyle = ot.color + '55'; g.fillRect(x + 2, y + 2, w - 4, h - 4);
      g.strokeStyle = ot.color; g.lineWidth = o.id === selectedId ? 2.5 : 1.5; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
      g.fillStyle = ot.color; g.font = 'bold ' + Math.max(9, Math.min(14, zoom * 0.42)) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(o.w === 1 && o.h === 1 ? ot.name.charAt(0) : ot.name, x + w / 2, y + h / 2, w - 6);
      if (o.name && o.w * o.h > 1) { g.font = '9px sans-serif'; g.fillStyle = '#fff'; g.fillText(o.name, x + w / 2, y + h / 2 + 13, w - 8); }
    });
    if (drag && drag.kind === 'rect') {
      var rx = Math.min(drag.x, drag.cx), ry = Math.min(drag.y, drag.cy), rw = Math.abs(drag.cx - drag.x) + 1, rh = Math.abs(drag.cy - drag.y) + 1;
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(rx * zoom + 1, ry * zoom + 1, rw * zoom - 2, rh * zoom - 2); g.setLineDash([]);
    }
    if (drag && drag.kind === 'obj') {
      var ox = Math.min(drag.x, drag.cx), oy = Math.min(drag.y, drag.cy), ow = Math.abs(drag.cx - drag.x) + 1, oh = Math.abs(drag.cy - drag.y) + 1;
      var ot2 = OBJT.find(function (q) { return q.type === curObj; }) || OBJT[0];
      g.fillStyle = ot2.color + '55'; g.fillRect(ox * zoom, oy * zoom, ow * zoom, oh * zoom); g.strokeStyle = ot2.color; g.lineWidth = 2; g.strokeRect(ox * zoom, oy * zoom, ow * zoom, oh * zoom);
    }
    if (hover && inMap(hover.x, hover.y)) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(hover.x * zoom + 1, hover.y * zoom + 1, zoom - 2, zoom - 2); }
  }
  function renderStats() {
    var n = 0; for (var i = 0; i < grid.length; i++) if (grid[i]) n++;
    $('#leStatTiles').textContent = n; $('#leStatObjs').textContent = objs.length; $('#leStatSize').textContent = cols + '×' + rows;
    $('#lePill').textContent = cols + '×' + rows + ' · ' + n + ' 格 · ' + objs.length + ' 对象';
  }
  function renderObjects() {
    var list = $('#leObjList');
    if (!objs.length) { list.innerHTML = '<div class="hint" style="padding:8px">还没有对象。选“对象 / 区域”里的类型放到地图上。</div>'; }
    else list.innerHTML = objs.map(function (o) {
      var ot = OBJT.find(function (q) { return q.type === o.type; }) || OBJT[0];
      return '<div data-oid="' + o.id + '" style="display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:4px;cursor:pointer;font-size:12px;background:' + (o.id === selectedId ? 'var(--accent-s)' : 'transparent') + '"><i style="width:8px;height:8px;border-radius:50%;background:' + ot.color + ';flex:none"></i><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + GK.esc(o.name || ot.name) + '</span><span class="mono" style="color:var(--dim);font-size:10px">' + o.x + ',' + o.y + (o.w > 1 || o.h > 1 ? ' ' + o.w + '×' + o.h : '') + '</span></div>';
    }).join('');
    list.querySelectorAll('[data-oid]').forEach(function (el) { el.onclick = function () { selectedId = +el.dataset.oid; syncSel(); renderObjects(); draw(); }; });
    syncSel();
  }
  function syncSel() {
    var o = objs.find(function (x) { return x.id === selectedId; });
    $('#leSelPill').textContent = o ? '#' + o.id : '未选中';
    if (!o) {
      $('#leSelName').value = ''; $('#leSelX').value = ''; $('#leSelY').value = ''; $('#leSelW').value = ''; $('#leSelH').value = '';
      $('#leSelHint').textContent = '点击画布上的对象，或在下方列表里选一个，可在这里改它的位置、大小和名称。';
      return;
    }
    $('#leSelName').value = o.name || ''; $('#leSelType').value = o.type;
    $('#leSelX').value = o.x; $('#leSelY').value = o.y; $('#leSelW').value = o.w; $('#leSelH').value = o.h;
    $('#leSelHint').textContent = '对象 #' + o.id + ' · ' + (OBJT.find(function (q) { return q.type === o.type; }) || {}).name + '；修改后点“应用修改”。';
  }
  function objectAt(cx, cy) {
    for (var i = objs.length - 1; i >= 0; i--) { var o = objs[i]; if (cx >= o.x && cy >= o.y && cx < o.x + o.w && cy < o.y + o.h) return o; }
    return null;
  }
  function paintCell(cx, cy, v) { if (inMap(cx, cy) && grid[idx(cx, cy)] !== v) { grid[idx(cx, cy)] = v; return true; } return false; }
  function fillAt(cx, cy, v) {
    if (!inMap(cx, cy)) return false;
    var from = grid[idx(cx, cy)]; if (from === v) return false;
    var st = [[cx, cy]];
    while (st.length) {
      var p = st.pop(); if (!inMap(p[0], p[1]) || grid[idx(p[0], p[1])] !== from) continue;
      grid[idx(p[0], p[1])] = v;
      st.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
    }
    return true;
  }
  function bindCanvas() {
    var cv = $('#leCv');
    cv.addEventListener('contextmenu', function (e) {
      e.preventDefault(); if (view === 'iso') return;
      var p = canvasPos(e), c = cellTop(p.x, p.y), o = objectAt(c.x, c.y);
      if (!o) return;
      pushUndo(); objs = objs.filter(function (q) { return q.id !== o.id; }); if (selectedId === o.id) selectedId = null; afterChange();
    });
    cv.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || view === 'iso') return;
      var p = canvasPos(e), c = cellTop(p.x, p.y); if (!inMap(c.x, c.y)) return;
      cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
      drag = { kind: mode === 'rect' ? 'rect' : mode === 'object' ? 'obj' : null, x: c.x, y: c.y, cx: c.x, cy: c.y };
      if (mode === 'paint' || mode === 'erase') { pushUndo(); paintCell(c.x, c.y, mode === 'erase' ? 0 : curTerrain); painting = true; afterChange(); }
      else if (mode === 'fill') { pushUndo(); fillAt(c.x, c.y, curTerrain); afterChange(); }
      else if (mode === 'object') {
        var o = objectAt(c.x, c.y);
        // 点到已有对象时只选中编辑，不再新建重叠区域
        if (o) { drag = null; selectedId = o.id; renderObjects(); draw(); return; }
        draw();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (view === 'iso') return;
      var p = canvasPos(e), c = cellTop(p.x, p.y);
      if (!hover || hover.x !== c.x || hover.y !== c.y) {
        hover = c; $('#leHover').textContent = inMap(c.x, c.y) ? 'x ' + c.x + ' · y ' + c.y + ' · ' + (TERR[grid[idx(c.x, c.y)]] || TERR[0]).name : '—';
        if (!drag) draw();
      }
      if (!drag) return;
      drag.cx = Math.max(0, Math.min(cols - 1, c.x)); drag.cy = Math.max(0, Math.min(rows - 1, c.y));
      if (painting && (mode === 'paint' || mode === 'erase')) { if (paintCell(drag.cx, drag.cy, mode === 'erase' ? 0 : curTerrain)) { renderStats(); refreshOut(); } }
      if (drag.kind) draw();
    });
    function endDrag(e) {
      if (!drag) return;
      if (drag.kind === 'rect') {
        pushUndo();
        for (var y = Math.min(drag.y, drag.cy); y <= Math.max(drag.y, drag.cy); y++) for (var x = Math.min(drag.x, drag.cx); x <= Math.max(drag.x, drag.cx); x++) paintCell(x, y, mode === 'erase' ? 0 : curTerrain);
        drag = null; afterChange();
      } else if (drag.kind === 'obj') {
        var x0 = Math.min(drag.x, drag.cx), y0 = Math.min(drag.y, drag.cy), w = Math.abs(drag.cx - drag.x) + 1, h = Math.abs(drag.cy - drag.y) + 1;
        var ot = OBJT.find(function (q) { return q.type === curObj; }) || OBJT[0];
        if (!ot.zone && w === 1 && h === 1) { if (drag.x === drag.cx && drag.y === drag.cy) { w = 1; h = 1; } }
        if (!ot.zone) { x0 = drag.x; y0 = drag.y; w = 1; h = 1; }
        pushUndo();
        var o = { id: nextId++, type: ot.type, name: ot.name, x: x0, y: y0, w: w, h: h };
        objs.push(o); selectedId = o.id; drag = null; afterChange();
      } else { drag = null; painting = false; if (e && e.type === 'pointerup') { renderStats(); refreshOut(); } }
    }
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('pointerleave', function () { if (!drag) { hover = null; $('#leHover').textContent = '—'; draw(); } });
  }
  function expJson() {
    var layer = []; for (var y = 0; y < rows; y++) { var row = []; for (var x = 0; x < cols; x++) row.push(grid[idx(x, y)]); layer.push(row); }
    return JSON.stringify({ version: 1, name: 'xingyuan-map', cols: cols, rows: rows, tileSize: 16, terrainPalette: TERR.map(function (t) { return { id: t.id, name: t.name, color: t.color }; }), layers: { ground: layer }, objects: objs.map(function (o) { return Object.assign({}, o); }) }, null, 2);
  }
  function expCsv() { var outRows = []; for (var y = 0; y < rows; y++) { var r = []; for (var x = 0; x < cols; x++) r.push(grid[idx(x, y)]); outRows.push(r); } return GK.csvEncode(outRows); }
  function escXml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]; }); }
  function expTmx() {
    var ts = 16, lines = [];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<map version="1.10" tiledversion="1.11.0" orientation="orthogonal" renderorder="right-down" width="' + cols + '" height="' + rows + '" tilewidth="' + ts + '" tileheight="' + ts + '" infinite="0" nextlayerid="3" nextobjectid="' + (objs.length + 1) + '">');
    lines.push(' <tileset firstgid="1" name="terrain" tilewidth="' + ts + '" tileheight="' + ts + '" tilecount="' + (TERR.length - 1) + '" columns="' + (TERR.length - 1) + '">');
    lines.push('  <image source="tileset.png" width="' + ((TERR.length - 1) * ts) + '" height="' + ts + '"/>');
    for (var i = 1; i < TERR.length; i++) lines.push('  <tile id="' + (i - 1) + '" type="' + escXml(TERR[i].name) + '"/>');
    lines.push(' </tileset>');
    lines.push(' <layer id="1" name="ground" width="' + cols + '" height="' + rows + '">');
    lines.push('  <data encoding="csv">');
    for (var y = 0; y < rows; y++) {
      var r = []; for (var x = 0; x < cols; x++) { var v = grid[idx(x, y)]; r.push(v === 0 ? 0 : v); }
      lines.push(r.join(',') + (y < rows - 1 ? ',' : ''));
    }
    lines.push('  </data>');
    lines.push(' </layer>');
    lines.push(' <objectgroup id="2" name="objects">');
    objs.forEach(function (o) {
      var ot = OBJT.find(function (q) { return q.type === o.type; }) || OBJT[0];
      lines.push('  <object id="' + o.id + '" name="' + escXml(o.name || ot.name) + '" type="' + o.type + '" x="' + (o.x * ts) + '" y="' + (o.y * ts) + '" width="' + (o.w * ts) + '" height="' + (o.h * ts) + '"><properties><property name="name" value="' + escXml(o.name || ot.name) + '"/></properties></object>');
    });
    lines.push(' </objectgroup>');
    lines.push('</map>');
    return lines.join('\n');
  }
  function refreshOut() {
    var fmt = $('#leExpFmt').value, out = fmt === 'json' ? expJson() : fmt === 'csv' ? expCsv() : expTmx();
    $('#leOut').value = out; outData = out; outExt = fmt === 'json' ? 'json' : fmt === 'csv' ? 'csv' : 'tmx';
  }
  var outData = '', outExt = 'json';
  function loadDemo() {
    pushUndo();
    cols = 20; rows = 12; grid = new Array(cols * rows).fill(1);
    function rect(x, y, w, h, v) { for (var yy = y; yy < y + h; yy++) for (var xx = x; xx < x + w; xx++) if (inMap(xx, yy)) grid[idx(xx, yy)] = v; }
    rect(0, 0, 20, 1, 6); rect(0, 11, 20, 1, 6); rect(0, 0, 1, 12, 6); rect(19, 0, 1, 12, 6);
    rect(8, 4, 8, 4, 4); rect(13, 1, 5, 3, 4); rect(2, 7, 3, 2, 3); rect(3, 2, 2, 2, 5); rect(16, 8, 2, 1, 5); rect(10, 9, 5, 2, 2);
    rect(11, 5, 2, 2, 3);
    objs = [
      { id: 1, type: 'spawn', name: '玩家出生点', x: 4, y: 9, w: 1, h: 1 },
      { id: 2, type: 'portal', name: '去暗紫星', x: 17, y: 2, w: 1, h: 1 },
      { id: 3, type: 'shop', name: '交易大厅', x: 2, y: 5, w: 1, h: 1 },
      { id: 4, type: 'house', name: '玩家房屋', x: 13, y: 6, w: 3, h: 2 },
      { id: 5, type: 'trigger', name: '村长对话', x: 6, y: 3, w: 2, h: 2 },
      { id: 6, type: 'monster', name: '暗渊狼刷新点', x: 16, y: 8, w: 1, h: 1 }
    ];
    nextId = 7; selectedId = null; $('#leCols').value = cols; $('#leRows').value = rows;
    afterChange();
  }
  // 事件绑定
  buildPalette(); bindCanvas();
  $('#leCols').onchange = function () { resizeMap(parseInt(this.value, 10) || 24, rows); };
  $('#leRows').onchange = function () { resizeMap(cols, parseInt(this.value, 10) || 14); };
  $('#leZoom').oninput = function () { zoom = Math.max(12, Math.min(44, parseInt(this.value, 10) || 28)); draw(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); };
  $('#leView').onchange = function () { view = this.value; markTool(); };
  root.querySelectorAll('[data-tool]').forEach(function (b) {
    b.onclick = function () { if (b.dataset.tool === 'paint' && curTerrain === 0) curTerrain = 1; if (b.dataset.tool === 'erase') curTerrain = 0; setTool(b.dataset.tool); };
  });
  $('#leUndo').onclick = undo; $('#leRedo').onclick = redo;
  $('#leDemo').onclick = loadDemo;
  $('#leClear').onclick = function () { pushUndo(); grid = new Array(cols * rows).fill(0); objs = []; selectedId = null; afterChange(); };
  $('#leExpFmt').onchange = refreshOut;
  $('#leRefreshOut').onclick = refreshOut;
  $('#leCopyOut').onclick = function () { GK.copy(outData); };
  $('#leDlOut').onclick = function () { GK.download('level-map.' + outExt, outData, outExt === 'json' ? 'application/json' : outExt === 'csv' ? 'text/csv' : 'application/xml'); };
  $('#leDlTop').onclick = function () { refreshOut(); GK.download('level-map.' + outExt, outData, outExt === 'json' ? 'application/json' : outExt === 'csv' ? 'text/csv' : 'application/xml'); GK.toast('已导出地图文件（' + outExt.toUpperCase() + '）'); };
  $('#leDlObjCsv').onclick = function () { var rows = [['id', 'type', 'name', 'x', 'y', 'w', 'h']]; objs.forEach(function (o) { rows.push([o.id, o.type, o.name, o.x, o.y, o.w, o.h]); }); GK.download('level-objects.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8'); };
  $('#leSelApply').onclick = function () {
    var o = objs.find(function (x) { return x.id === selectedId; }); if (!o) { GK.toast('请先选择一个对象', 'err'); return; }
    pushUndo();
    o.type = $('#leSelType').value; o.name = $('#leSelName').value.trim();
    o.x = Math.max(0, Math.min(cols - 1, parseInt($('#leSelX').value, 10) || 0));
    o.y = Math.max(0, Math.min(rows - 1, parseInt($('#leSelY').value, 10) || 0));
    o.w = Math.max(1, Math.min(cols - o.x, parseInt($('#leSelW').value, 10) || 1));
    o.h = Math.max(1, Math.min(rows - o.y, parseInt($('#leSelH').value, 10) || 1));
    afterChange();
  };
  $('#leSelDel').onclick = function () { if (!selectedId) return; pushUndo(); objs = objs.filter(function (o) { return o.id !== selectedId; }); selectedId = null; afterChange(); };
  function onKey(e) {
    if (!root.isConnected) return; // 标签页切走后留在内存里，不再拦截当前页面的快捷键
    if (!(e.ctrlKey || e.metaKey) || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return;
    var k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  }
  document.addEventListener('keydown', onKey);
  ctx.onCleanup(function () { document.removeEventListener('keydown', onKey); });
  ctx.onTheme(function () { draw(); });
  ctx.registerState({
    full: true,
    labels: { cols: '地图列数', rows: '地图行数', zoom: '格子缩放', grid: '地形网格', objs: '地图对象' },
    hidden: ['view', 'mode', 'curTerrain', 'curObj', 'selectedId', 'nextId'],
    get: function () {
      return { cols: cols, rows: rows, zoom: zoom, view: view, mode: mode, curTerrain: curTerrain, curObj: curObj, selectedId: selectedId, grid: grid.slice(), objs: objs.map(function (o) { return Object.assign({}, o); }), nextId: nextId };
    },
    set: function (st) {
      if (!st || typeof st !== 'object') return;
      cols = st.cols || cols; rows = st.rows || rows; zoom = st.zoom || zoom; view = st.view || 'top'; mode = st.mode || 'paint';
      curTerrain = st.curTerrain != null ? st.curTerrain : 1; curObj = st.curObj || 'spawn';
      selectedId = st.selectedId || null;
      if (Array.isArray(st.grid) && st.grid.length === cols * rows) grid = st.grid.slice();
      if (Array.isArray(st.objs)) objs = st.objs.map(function (o) { return Object.assign({}, o); });
      nextId = st.nextId || (objs.reduce(function (m, o) { return Math.max(m, o.id); }, 0) + 1);
      $('#leCols').value = cols; $('#leRows').value = rows; $('#leZoom').value = zoom; $('#leView').value = view;
      undoStack = []; redoStack = [];
      markTool(); renderObjects(); renderStats(); refreshOut(); updateBtns();
    }
  });
  markTool(); renderObjects(); renderStats(); refreshOut(); updateBtns();
});