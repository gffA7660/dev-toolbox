/* 程序生成地牢 / 迷宫房间 + 连通性检查：种子可复现、房间 / 走廊 / 连通 / 死路，点击墙格可手动挖开或封上 */
GK.registerTool('dungeon-gen', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var W = 44, H = 30, grid = [], rooms = [], start = null, exit = null, stats = null, seed = '', hover = null;
  var params = { rooms: 8, minR: 5, maxR: 9, spacing: 1, corridor: 1, loops: false };
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">生成参数 <small>DUNGEON GENERATOR · CONNECTIVITY CHECK</small><span class="ph-r"><span class="pill acc" id="dgPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:130px;margin:0"><span>种子 <em>数字或字符串</em></span><input type="text" id="dgSeed" class="mono" value="xingyuan-01"></label>
        <label class="f" style="width:86px;margin:0"><span>宽 <em>格</em></span><input type="number" id="dgW" min="12" max="120" step="1" value="44"></label>
        <label class="f" style="width:86px;margin:0"><span>高 <em>格</em></span><input type="number" id="dgH" min="12" max="120" step="1" value="30"></label>
        <label class="f" style="width:96px;margin:0"><span>房间数</span><input type="number" id="dgRooms" min="1" max="60" step="1" value="8"></label>
        <label class="f" style="width:86px;margin:0"><span>房间最小 <em>边</em></span><input type="number" id="dgMin" min="3" max="24" step="1" value="5"></label>
        <label class="f" style="width:86px;margin:0"><span>房间最大 <em>边</em></span><input type="number" id="dgMax" min="3" max="30" step="1" value="9"></label>
        <label class="f" style="width:86px;margin:0"><span>最小间距 <em>格</em></span><input type="number" id="dgSpace" min="0" max="6" step="1" value="1"></label>
        <label class="f" style="width:92px;margin:0"><span>走廊宽 <em>格</em></span><input type="number" id="dgCorr" min="1" max="5" step="1" value="1"></label>
        <label class="chk" style="margin-bottom:5px"><input type="checkbox" id="dgLoops"><span>加环路走廊</span></label>
        <button class="btn sm primary" id="dgRun">生成地牢</button>
        <button class="btn sm ghost" id="dgShuffle">换种子</button>
      </div>
      <div class="hint" style="margin-top:8px">生成算法：按种子随机放置互不重叠、间隔不少于“最小间距”的矩形房间 → 每个新房间用 L 形走廊连到最近的已有房间（宽度可调）→ 可选再加 1 ~ 2 条环路走廊 → BFS 检查起点到出口的连通性。点击画布上的墙格 / 地板格可以手动挖开或封上并立即重算。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">地牢地图 <small>CLICK A CELL TO TOGGLE WALL / FLOOR</small><span class="ph-r"><span class="pill" id="dgEditPill">—</span></span></div>
        <div class="tpanel-b">
          <div style="border:1px solid var(--line);border-radius:6px;background:var(--field);padding:8px;overflow:auto;text-align:center"><canvas id="dgCanvas" style="display:block;margin:0 auto;image-rendering:pixelated;cursor:crosshair;touch-action:none"></canvas></div>
          <div class="rowf" style="margin-top:8px;align-items:center;flex-wrap:wrap;gap:12px;font-size:11.5px;color:var(--sub)">
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#343c4a;vertical-align:-1px;margin-right:4px"></i>墙</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#3d6fa3;vertical-align:-1px;margin-right:4px"></i>房间地板</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#e0a04d;vertical-align:-1px;margin-right:4px"></i>走廊</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#4fb58a;vertical-align:-1px;margin-right:4px"></i>起点</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#e05d5d;vertical-align:-1px;margin-right:4px"></i>出口</span>
            <span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#7fe3e3;vertical-align:0;margin-right:4px"></i>死路</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#9b3030;vertical-align:-1px;margin-right:4px"></i>孤立（不可达）</span>
            <button class="btn sm ghost" id="dgRecalc">重新检查</button>
          </div>
        </div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">连通性结果 <small>BFS REPORT</small><span class="ph-r"><span class="pill" id="dgConnPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="dgRoomsStat">—</b><span>已放置房间</span></div>
            <div class="stat acc"><b id="dgFloorStat">—</b><span>可行走格</span></div>
            <div class="stat"><b id="dgReachStat">—</b><span>从起点可达</span></div>
            <div class="stat"><b id="dgDeadStat">—</b><span>死路格 / 占比</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="dgFarStat">—</b><span>最远点距离（步）</span></div>
            <div class="stat"><b id="dgExitStat">—</b><span>出口坐标</span></div>
            <div class="stat"><b id="dgIsoStat">—</b><span>孤立地板格</span></div>
            <div class="stat"><b id="dgCorrStat">—</b><span>走廊格</span></div>
          </div>
          <div class="out" id="dgOut" style="margin-top:10px;font-size:12px;line-height:1.8">—</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出 <small>EXPORT</small><span class="ph-r"><button class="btn sm ghost" id="dgDlCsv">导出 CSV</button><button class="btn sm primary" id="dgDlJson">导出 JSON</button></span></div>
        <div class="tpanel-b"><div class="hint" id="dgExportHint" style="margin:0">JSON 包含 grid（0 墙 / 1 房间地板 / 2 走廊）、房间矩形、起点、出口、死路坐标与统计；CSV 每格一个数字。</div></div>
      </div>
    </div>
  </div>`;

  function cloneGrid(g) { return g.map(function (r) { return r.slice(); }); }
  function readParams() {
    seed = ($('#dgSeed').value || '').trim() || '0';
    var w = Math.max(12, Math.min(120, parseInt($('#dgW').value, 10) || 44)), h = Math.max(12, Math.min(120, parseInt($('#dgH').value, 10) || 30));
    var rc = Math.max(1, Math.min(60, parseInt($('#dgRooms').value, 10) || 8));
    var mn = Math.max(3, Math.min(24, parseInt($('#dgMin').value, 10) || 5)), mx = Math.max(mn, Math.min(30, parseInt($('#dgMax').value, 10) || 9));
    mx = Math.min(mx, Math.min(w, h) - 2); mn = Math.min(mn, mx);
    var sp = Math.max(0, Math.min(6, parseInt($('#dgSpace').value, 10) || 0)), cw = Math.max(1, Math.min(5, parseInt($('#dgCorr').value, 10) || 1));
    params = { rooms: rc, minR: mn, maxR: mx, spacing: sp, corridor: cw, loops: $('#dgLoops').checked };
    return { w: w, h: h, p: params };
  }
  function carveRect(cx, cy, w, h, val) {
    for (var y = Math.max(1, cy); y < Math.min(H - 1, cy + h); y++) for (var x = Math.max(1, cx); x < Math.min(W - 1, cx + w); x++) grid[y][x] = val;
  }
  function carveH(x1, x2, y, cw, val) {
    var off = Math.floor((cw - 1) / 2);
    for (var x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (var k = 0; k < cw; k++) { var yy = y + k - off; if (yy > 0 && yy < H - 1) grid[yy][Math.max(0, Math.min(W - 1, x))] = grid[yy][x] === 1 ? 1 : val; }
  }
  function carveV(y1, y2, x, cw, val) {
    var off = Math.floor((cw - 1) / 2);
    for (var y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (var k = 0; k < cw; k++) { var xx = x + k - off; if (xx > 0 && xx < W - 1) grid[y][Math.max(0, Math.min(W - 1, xx))] = grid[y][xx] === 1 ? 1 : val; }
  }
  function connect(a, b, forceOrder) {
    var ax = Math.floor(a.x + a.w / 2), ay = Math.floor(a.y + a.h / 2), bx = Math.floor(b.x + b.w / 2), by = Math.floor(b.y + b.h / 2);
    var cw = params.corridor;
    var horizontalFirst = forceOrder !== undefined ? forceOrder : false;
    if (horizontalFirst) { carveH(ax, bx, ay, cw, 2); carveV(ay, by, bx, cw, 2); }
    else { carveV(ay, by, ax, cw, 2); carveH(ax, bx, by, cw, 2); }
  }
  function generate() {
    var rp = readParams(); W = rp.w; H = rp.h;
    var rng = GK.mulberry32(GK.strHash(seed));
    grid = []; for (var y = 0; y < H; y++) { var row = []; for (var x = 0; x < W; x++) row.push(0); grid.push(row); }
    rooms = [];
    var tries = 0, maxTries = params.rooms * 120;
    while (rooms.length < params.rooms && tries < maxTries) {
      tries++;
      var rw = params.minR + Math.floor(rng() * (params.maxR - params.minR + 1));
      var rh = params.minR + Math.floor(rng() * (params.maxR - params.minR + 1));
      if (rw > W - 2) rw = W - 2; if (rh > H - 2) rh = H - 2;
      var rx = 1 + Math.floor(rng() * Math.max(1, W - 2 - rw)), ry = 1 + Math.floor(rng() * Math.max(1, H - 2 - rh));
      var sp = params.spacing, ok = true;
      for (var i = 0; i < rooms.length; i++) {
        var o = rooms[i];
        if (rx < o.x + o.w + sp && rx + rw + sp > o.x && ry < o.y + o.h + sp && ry + rh + sp > o.y) { ok = false; break; }
      }
      if (!ok) continue;
      rooms.push({ x: rx, y: ry, w: rw, h: rh });
    }
    rooms.forEach(function (r) { carveRect(r.x, r.y, r.w, r.h, 1); });
    // 每个新房间连到最近的已连接房间
    for (var k = 1; k < rooms.length; k++) {
      var a = rooms[k], best = 0, bestD = Infinity;
      for (var j = 0; j < k; j++) {
        var b = rooms[j], dx = (a.x + a.w / 2) - (b.x + b.w / 2), dy = (a.y + a.h / 2) - (b.y + b.h / 2), d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = j; }
      }
      connect(a, rooms[best], rng() < 0.5);
    }
    // 可选环路
    if (params.loops && rooms.length >= 3) {
      var extra = Math.min(2, rooms.length - 2);
      for (var e = 0; e < extra; e++) {
        var i1 = Math.floor(rng() * rooms.length), i2 = Math.floor(rng() * rooms.length);
        if (i1 !== i2 && Math.abs(i1 - i2) > 1) connect(rooms[i1], rooms[i2], rng() < 0.5);
      }
    }
    start = rooms.length ? { x: Math.floor(rooms[0].x + rooms[0].w / 2), y: Math.floor(rooms[0].y + rooms[0].h / 2) } : { x: 1, y: 1 };
    recompute(true);
    render();
  }
  function recompute(keepExit) {
    var dq = [], dist = [], y, x;
    for (y = 0; y < H; y++) { dist.push(new Array(W).fill(-1)); }
    var totalFloor = 0, corr = 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { if (grid[y][x]) totalFloor++; if (grid[y][x] === 2) corr++; }
    var sr = grid[start.y] && grid[start.y][start.x];
    if (sr) {
      dist[start.y][start.x] = 0; dq.push([start.x, start.y]); var head = 0;
      while (head < dq.length) {
        var cur = dq[head++], cxx = cur[0], cyy = cur[1], cd = dist[cyy][cxx];
        var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var d = 0; d < 4; d++) {
          var nx = cxx + dirs[d][0], ny = cyy + dirs[d][1];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (!grid[ny][nx] || dist[ny][nx] >= 0) continue;
          dist[ny][nx] = cd + 1; dq.push([nx, ny]);
        }
      }
    }
    var reached = dq.length, iso = totalFloor - reached;
    // 出口：可达房间中心中最远的一个
    var bestRoom = null, bestD = -1;
    rooms.forEach(function (r) {
      var cx = Math.floor(r.x + r.w / 2), cy = Math.floor(r.y + r.h / 2), dd = (dist[cy] && dist[cy][cx] >= 0) ? dist[cy][cx] : -1;
      if (dd > bestD) { bestD = dd; bestRoom = { x: cx, y: cy }; }
    });
    if (!keepExit || !exit) {
      if (bestRoom && bestD > 0) exit = bestRoom;
      else { var far = { x: start.x, y: start.y }, fd = 0; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (dist[y][x] > fd) { fd = dist[y][x]; far = { x: x, y: y }; } exit = far; }
    } else if (bestRoom && bestD > 0) {
      // 手动编辑后出口仍取最远可达房间中心，避免出口被封死
      if (!grid[exit.y] || !grid[exit.y][exit.x] || dist[exit.y][exit.x] < 0) exit = bestRoom;
    }
    if (!grid[exit.y] || !grid[exit.y][exit.x]) exit = start;
    // 死路
    var dead = [];
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!grid[y][x]) continue;
      var n = 0; if (x > 0 && grid[y][x - 1]) n++; if (x < W - 1 && grid[y][x + 1]) n++; if (y > 0 && grid[y - 1][x]) n++; if (y < H - 1 && grid[y + 1][x]) n++;
      if (n === 1) dead.push({ x: x, y: y });
    }
    var farD = 0, farPt = { x: start.x, y: start.y };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (dist[y][x] > farD) { farD = dist[y][x]; farPt = { x: x, y: y }; }
    var exitD = (dist[exit.y] && dist[exit.y][exit.x] >= 0) ? dist[exit.y][exit.x] : -1;
    stats = { rooms: rooms.length, requested: params.rooms, totalFloor: totalFloor, corridor: corr, reached: reached, isolated: iso, dead: dead, deadRatio: totalFloor ? dead.length / totalFloor : 0, farD: farD, farPt: farPt, exitD: exitD, dist: dist, connected: iso === 0 && reached > 0 && exitD >= 0 };
  }
  function renderStats() {
    var st = stats;
    $('#dgPill').textContent = W + '×' + H + ' · 种子 ' + seed + ' · ' + st.rooms + ' 个房间';
    $('#dgRoomsStat').textContent = st.rooms + ' / ' + st.requested;
    $('#dgFloorStat').textContent = st.totalFloor; $('#dgReachStat').textContent = st.reached;
    $('#dgDeadStat').textContent = st.dead.length + ' 格 · ' + (st.deadRatio * 100).toFixed(1) + '%';
    $('#dgFarStat').textContent = st.farD + ' 步'; $('#dgExitStat').textContent = '(' + exit.x + ', ' + exit.y + ')'; $('#dgIsoStat').textContent = st.isolated; $('#dgCorrStat').textContent = st.corridor;
    var pill = $('#dgConnPill');
    if (st.reached === 0) { pill.textContent = '起点被堵死'; pill.style.color = '#e05d5d'; }
    else if (st.isolated > 0) { pill.textContent = '不连通 · ' + st.isolated + ' 格孤立'; pill.style.color = '#e05d5d'; }
    else if (st.exitD < 0) { pill.textContent = '出口不可达'; pill.style.color = '#e05d5d'; }
    else { pill.textContent = '起点 → 出口连通'; pill.style.color = '#4fb58a'; }
    var out = '';
    if (!grid[start.y] || !grid[start.y][start.x]) out += '<b style="color:#e05d5d">起点 (' + start.x + ', ' + start.y + ') 被墙封住了</b>；可以点击把它重新挖开，或重新生成。<br>';
    if (st.isolated > 0 && st.reached > 0) out += '有 <b>' + st.isolated + '</b> 格地板从起点走不到（地图上标为暗红），通常是手动封路或额外环路切断造成的。<br>';
    if (st.exitD >= 0) out += '起点 (' + start.x + ', ' + start.y + ') → 出口 (' + exit.x + ', ' + exit.y + ') 最短路径 <b>' + st.exitD + '</b> 步；全图最远可达点 (' + st.farPt.x + ', ' + st.farPt.y + ') 距离 <b>' + st.farD + '</b> 步。<br>';
    out += '死路 ' + st.dead.length + ' 格（占可行走格 ' + (st.deadRatio * 100).toFixed(1) + '%）；死路太高说明走廊分支多，适合放宝箱 / 刷怪点，超过 20% 可能会让玩家绕路烦躁。';
    if (st.rooms < st.requested) out += '<br><b style="color:#e0a04d">只放下了 ' + st.rooms + ' 个房间（请求 ' + st.requested + ' 个）</b>：可以减小房间尺寸、最小间距，或增大画布。';
    $('#dgOut').innerHTML = out;
  }
  function draw() {
    var cv = $('#dgCanvas'), st = stats; if (!st) return;
    var wrapW = Math.max(240, (cv.parentElement.clientWidth || 640) - 18), cell = Math.max(3, Math.floor(wrapW / W));
    cell = Math.min(cell, 22);
    var dw = cell * W, dh = cell * H, dpr = window.devicePixelRatio || 1;
    cv.style.width = dw + 'px'; cv.style.height = dh + 'px'; cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, dw, dh);
    var cs = { wall: '#343c4a', room: '#3d6fa3', corr: '#e0a04d', start: '#4fb58a', exit: '#e05d5d', iso: '#9b3030', dead: '#7fe3e3' };
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var v = grid[y][x], col = cs.wall;
      if (v === 1) col = cs.room; else if (v === 2) col = cs.corr;
      if (v) { if (st.reached === 0 || (st.dist[y] && st.dist[y][x] < 0)) col = cs.iso; }
      g.fillStyle = col; g.fillRect(x * cell, y * cell, cell, cell);
    }
    if (cell >= 7) { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; for (var gx = 0; gx <= W; gx++) { g.beginPath(); g.moveTo(gx * cell + .5, 0); g.lineTo(gx * cell + .5, dh); g.stroke(); } for (var gy = 0; gy <= H; gy++) { g.beginPath(); g.moveTo(0, gy * cell + .5); g.lineTo(dw, gy * cell + .5); g.stroke(); } }
    // 房间外框
    if (cell >= 5) { g.strokeStyle = 'rgba(150,200,255,0.35)'; g.lineWidth = 1; rooms.forEach(function (r) { g.strokeRect(r.x * cell + .5, r.y * cell + .5, r.w * cell - 1, r.h * cell - 1); }); }
    // 死路
    if (cell >= 5) { g.fillStyle = cs.dead; st.dead.forEach(function (d) { g.beginPath(); g.arc(d.x * cell + cell / 2, d.y * cell + cell / 2, Math.max(1.5, cell * 0.16), 0, Math.PI * 2); g.fill(); }); }
    // 起点 / 出口
    function marker(p, col, label) {
      var cx = p.x * cell + cell / 2, cy = p.y * cell + cell / 2, rr = Math.max(3, cell * 0.42);
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
      if (cell >= 12) { g.fillStyle = '#fff'; g.font = 'bold ' + Math.max(9, cell * 0.6) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cx, cy + 0.5); }
    }
    marker(start, cs.start, '起'); marker(exit, cs.exit, '终');
    // 悬停高亮
    if (hover && hover.x >= 0 && hover.x < W && hover.y >= 0 && hover.y < H) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2); }
    $('#dgEditPill').textContent = '每格 ' + cell + 'px · ' + W + '×' + H;
  }
  function render() { if (!stats) return; renderStats(); draw(); }
  function cellFromEvent(e) { var cv = $('#dgCanvas'), r = cv.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / r.width * W), y: Math.floor((e.clientY - r.top) / r.height * H) }; }
  // 事件
  $('#dgRun').onclick = function () { generate(); save(); GK.toast('已生成：' + stats.rooms + ' 个房间，' + (stats.connected ? '起点到出口连通' : '存在不连通区域')); };
  $('#dgShuffle').onclick = function () { var s = 'd' + Math.floor(Math.random() * 1e9).toString(36); $('#dgSeed').value = s; generate(); save(); GK.toast('新种子：' + s); };
  $('#dgRecalc').onclick = function () { recompute(true); render(); save(); };
  $('#dgCanvas').addEventListener('mousemove', function (e) { if (!stats) return; var p = cellFromEvent(e); if (!hover || hover.x !== p.x || hover.y !== p.y) { hover = p; draw(); } });
  $('#dgCanvas').addEventListener('mouseleave', function () { hover = null; draw(); });
  $('#dgCanvas').addEventListener('click', function (e) {
    if (!stats) return; var p = cellFromEvent(e);
    if (p.x <= 0 || p.y <= 0 || p.x >= W - 1 || p.y >= H - 1) { GK.toast('边界格保持为墙，不能编辑最外圈', 'err'); return; }
    if (p.x === start.x && p.y === start.y) { GK.toast('起点格不能封住，请直接移动起点（重新生成或改种子）'); return; }
    grid[p.y][p.x] = grid[p.y][p.x] ? 0 : 2;
    recompute(true); render(); save(true);
  });
  $('#dgDlJson').onclick = function () {
    if (!stats) return;
    var out = { seed: seed, width: W, height: H, params: params, grid: grid.map(function (r) { return r.join(''); }), gridLegend: { '0': 'wall', '1': 'room_floor', '2': 'corridor' }, rooms: rooms, start: start, exit: exit, deadEnds: stats.dead, stats: { roomsPlaced: stats.rooms, roomsRequested: stats.requested, floorCells: stats.totalFloor, corridorCells: stats.corridor, reachableFromStart: stats.reached, isolatedCells: stats.isolated, farthestDistance: stats.farD, farthestPoint: stats.farPt, exitDistance: stats.exitD, deadEndCount: stats.dead.length, deadEndRatio: +stats.deadRatio.toFixed(4), connected: stats.connected } };
    GK.download('dungeon-' + String(seed).replace(/[^A-Za-z0-9_-]/g, '_') + '-' + W + 'x' + H + '.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  };
  $('#dgDlCsv').onclick = function () {
    if (!stats) return;
    var rows = grid.map(function (r) { return r.slice(); });
    GK.download('dungeon-' + String(seed).replace(/[^A-Za-z0-9_-]/g, '_') + '-' + W + 'x' + H + '.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  };
  function save(silent) { if (typeof ctx.touchState === 'function') ctx.touchState(silent ? { undo: false } : undefined); }
  ctx.registerState({
    full: true,
    get: function () { return { seed: $('#dgSeed').value, w: W, h: H, p: params, rooms: rooms, start: start, exit: exit, grid: grid.map(function (r) { return r.join(''); }) }; },
    set: function (st) {
      if (!st || !Array.isArray(st.grid)) return;
      seed = st.seed || seed; $('#dgSeed').value = seed; W = st.w || W; H = st.h || H;
      $('#dgW').value = W; $('#dgH').value = H;
      if (st.p) { params = st.p; $('#dgRooms').value = params.rooms; $('#dgMin').value = params.minR; $('#dgMax').value = params.maxR; $('#dgSpace').value = params.spacing; $('#dgCorr').value = params.corridor; $('#dgLoops').checked = !!params.loops; }
      rooms = Array.isArray(st.rooms) ? st.rooms : [];
      start = st.start || { x: 1, y: 1 }; exit = st.exit || start;
      grid = st.grid.map(function (line) { return String(line).split('').map(function (c) { return parseInt(c, 10) || 0; }); });
      recompute(true); render();
    }
  });
  generate();
});