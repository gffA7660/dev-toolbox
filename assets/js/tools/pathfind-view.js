/* A* / BFS / Dijkstra 寻路对比：可编辑网格、4/8 方向、禁止斜穿墙角、路径 / 访问格可视化 */
GK.registerTool('pathfind-view', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var W = 28, H = 18, grid = [], start = { x: 2, y: 2 }, end = { x: 25, y: 15 };
  var dirs8 = true, noCorner = true, overlayAll = false, selected = 'astar-octile', results = {}, hover = null, paint = null, tool = 'wall', density = 25;
  var ALGS = [
    { k: 'bfs', name: 'BFS', color: '#4fa3d8', kind: 'bfs' },
    { k: 'dijkstra', name: 'Dijkstra', color: '#e0a04d', kind: 'astar', h: 'zero' },
    { k: 'astar-manhattan', name: 'A* 曼哈顿', color: '#9b7be0', kind: 'astar', h: 'manhattan' },
    { k: 'astar-euclid', name: 'A* 欧氏', color: '#4fb58a', kind: 'astar', h: 'euclid' },
    { k: 'astar-chebyshev', name: 'A* 切比雪夫', color: '#e07b9b', kind: 'astar', h: 'chebyshev' },
    { k: 'astar-octile', name: 'A* 八角距离', color: '#5ac8c8', kind: 'astar', h: 'octile' }
  ];
  var SQ2 = Math.SQRT2;
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">地图与工具 <small>PATHFINDING COMPARISON · BFS / DIJKSTRA / A*</small><span class="ph-r"><span class="pill acc" id="pfPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:9px;flex-wrap:wrap">
        <label class="f" style="width:90px;margin:0"><span>工具</span><select id="pfTool"><option value="wall">画墙</option><option value="erase">擦除</option><option value="start">放起点</option><option value="end">放终点</option></select></label>
        <label class="f" style="width:100px;margin:0"><span>方向</span><select id="pfDirs"><option value="4">4 方向</option><option value="8" selected>8 方向（含斜走）</option></select></label>
        <label class="chk" style="margin-bottom:5px"><input type="checkbox" id="pfCorner" checked><span>禁止斜穿墙角</span></label>
        <label class="f" style="width:82px;margin:0"><span>随机密度 <em>%</em></span><input type="number" id="pfDensity" min="5" max="60" step="1" value="25"></label>
        <button class="btn sm primary" id="pfRun">运行对比</button>
        <button class="btn sm" id="pfRandom">随机障碍</button>
        <button class="btn sm" id="pfDemo">示例地图</button>
        <button class="btn sm ghost" id="pfClear">清空墙</button>
        <span style="width:1px;height:24px;background:var(--line)"></span>
        <label class="f" style="width:76px;margin:0"><span>宽</span><input type="number" id="pfW" min="8" max="70" step="1" value="28"></label>
        <label class="f" style="width:76px;margin:0"><span>高</span><input type="number" id="pfH" min="6" max="45" step="1" value="18"></label>
        <button class="btn sm ghost" id="pfResize">应用尺寸</button>
      </div>
      <div class="hint" style="margin-top:8px">左键拖动按当前工具编辑，右键擦除墙。起点（绿色）和终点（红色）不能画墙；改完松手会自动重新对比。4 方向每步代价 1；8 方向直走 1、斜走 √2。开启“禁止斜穿墙角”时，斜走要求两侧直角格都不是墙。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">网格地图 <small>CLICK / DRAG TO EDIT</small><span class="ph-r"><span class="pill" id="pfMapPill">—</span></span></div>
        <div class="tpanel-b">
          <div style="border:1px solid var(--line);border-radius:6px;background:var(--field);padding:8px;overflow:auto;text-align:center"><canvas id="pfCanvas" style="display:block;margin:0 auto;touch-action:none;cursor:crosshair"></canvas></div>
          <div class="rowf" style="margin-top:8px;align-items:center;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--sub)">
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#343c4a;vertical-align:-1px;margin-right:4px"></i>墙</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#4fb58a;vertical-align:-1px;margin-right:4px"></i>起点</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#e05d5d;vertical-align:-1px;margin-right:4px"></i>终点</span>
            <span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--accent);opacity:.3;vertical-align:-1px;margin-right:4px"></i>选中算法的访问格</span>
            <label class="chk" style="margin:0"><input type="checkbox" id="pfOverlay"><span>同时叠加全部算法的路径</span></label>
            <span style="flex:1"></span><span id="pfSelName">—</span>
          </div>
        </div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">对比结果 <small>CLICK A ROW TO VISUALIZE</small><span class="ph-r"><span class="pill" id="pfBestPill">—</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:360px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>算法</th><th class="num">路径代价</th><th class="num">步数</th><th class="num">访问格</th><th class="num">平均耗时</th><th>状态</th></tr></thead><tbody id="pfBody"><tr><td colspan="6" style="color:var(--dim)">点“运行对比”</td></tr></tbody></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">结论 <small>NOTES</small></div>
        <div class="tpanel-b"><div class="out" id="pfSummary" style="min-height:90px;font-size:12px;line-height:1.8">—</div></div>
      </div>
    </div>
  </div>`;

  function emptyGrid(w, h) { var g = []; for (var y = 0; y < h; y++) { var r = []; for (var x = 0; x < w; x++) r.push(0); g.push(r); } return g; }
  function inB(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  function wall(x, y) { return !inB(x, y) || grid[y][x] === 1; }
  function heuristic(name, x, y) {
    var dx = Math.abs(x - end.x), dy = Math.abs(y - end.y);
    if (name === 'zero') return 0;
    if (name === 'manhattan') return dx + dy;
    if (name === 'euclid') return Math.sqrt(dx * dx + dy * dy);
    if (name === 'chebyshev') return Math.max(dx, dy);
    return Math.max(dx, dy) + (SQ2 - 1) * Math.min(dx, dy);
  }
  function neighbors(x, y) {
    var out = [];
    var card = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]];
    for (var i = 0; i < 4; i++) { var nx = x + card[i][0], ny = y + card[i][1]; if (inB(nx, ny) && !wall(nx, ny)) out.push({ x: nx, y: ny, c: 1 }); }
    if (dirs8) {
      var diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (var j = 0; j < 4; j++) {
        var dx = diag[j][0], dy = diag[j][1], ax = x + dx, ay = y + dy;
        if (!inB(ax, ay) || wall(ax, ay)) continue;
        if (noCorner && (wall(x + dx, y) || wall(x, y + dy))) continue;
        out.push({ x: ax, y: ay, c: SQ2 });
      }
    }
    return out;
  }
  function runOne(alg) {
    var N = W * H, startIdx = start.y * W + start.x, endIdx = end.y * W + end.x;
    var g = new Float64Array(N); g.fill(Infinity);
    var came = new Int32Array(N); came.fill(-1);
    var visited = new Uint8Array(N), order = [], path = null, found = false;
    if (wall(start.x, start.y) || wall(end.x, end.y)) return { found: false, cost: Infinity, steps: 0, visited: 0, visits: visited, path: null, order: [] };
    if (alg.kind === 'bfs') {
      var q = [startIdx], head = 0; g[startIdx] = 0; visited[startIdx] = 1;
      while (head < q.length) {
        var cur = q[head++]; order.push(cur);
        if (cur === endIdx) { found = true; break; }
        var cx = cur % W, cy = (cur - cx) / W, nb = neighbors(cx, cy);
        for (var i = 0; i < nb.length; i++) {
          var ni = nb[i].y * W + nb[i].x; if (visited[ni]) continue;
          visited[ni] = 1; came[ni] = cur; g[ni] = g[cur] + 1; q.push(ni);
        }
      }
    } else {
      var heap = [];
      function less(a, b) { return a.f < b.f - 1e-12 || (Math.abs(a.f - b.f) <= 1e-12 && a.h < b.h - 1e-12); }
      function push(it) { heap.push(it); var i = heap.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (less(heap[i], heap[p])) { var t = heap[i]; heap[i] = heap[p]; heap[p] = t; i = p; } else break; } }
      function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var i = 0, n = heap.length; while (true) { var l = i * 2 + 1, r = l + 1, m = i; if (l < n && less(heap[l], heap[m])) m = l; if (r < n && less(heap[r], heap[m])) m = r; if (m === i) break; var t = heap[i]; heap[i] = heap[m]; heap[m] = t; i = m; } } return top; }
      g[startIdx] = 0;
      var h0 = heuristic(alg.h, start.x, start.y);
      push({ idx: startIdx, f: h0, g: 0, h: h0 });
      var closed = new Uint8Array(N);
      while (heap.length) {
        var it = pop();
        if (closed[it.idx]) continue;
        closed[it.idx] = 1; visited[it.idx] = 1; order.push(it.idx);
        if (it.idx === endIdx) { found = true; break; }
        var ux = it.idx % W, uy = (it.idx - ux) / W, nb2 = neighbors(ux, uy);
        for (var k = 0; k < nb2.length; k++) {
          var vx = nb2[k].x, vy = nb2[k].y, vi = vy * W + vx; if (closed[vi]) continue;
          var ng = it.g + nb2[k].c;
          if (ng + 1e-12 < g[vi]) { g[vi] = ng; came[vi] = it.idx; var hh = heuristic(alg.h, vx, vy); push({ idx: vi, f: ng + hh, g: ng, h: hh }); }
        }
      }
    }
    if (found) {
      path = []; var cur2 = endIdx; while (cur2 !== -1) { path.push(cur2); if (cur2 === startIdx) break; cur2 = came[cur2]; } path.reverse();
      if (path[0] !== startIdx) { found = false; path = null; }
    }
    var cost = 0, steps = 0;
    if (found && path) {
      steps = path.length - 1;
      for (var s = 1; s < path.length; s++) { var ax2 = path[s - 1] % W, ay2 = (path[s - 1] - ax2) / W, bx2 = path[s] % W, by2 = (path[s] - bx2) / W; cost += (ax2 !== bx2 && ay2 !== by2) ? SQ2 : 1; }
    }
    return { found: found, cost: cost, steps: steps, visited: order.length, visits: visited, order: order, path: path };
  }
  function runAll() {
    results = {};
    ALGS.forEach(function (alg) {
      var reps = 7, totalMs = 0, first = null;
      for (var r = 0; r < reps; r++) { var t0 = performance.now(); var res = runOne(alg); var dt = performance.now() - t0; if (r === 0) first = res; else totalMs += dt; }
      first.avgMs = (totalMs / (reps - 1)); results[alg.k] = first;
    });
    var bestCost = Infinity, bestAlg = null;
    ALGS.forEach(function (alg) { var r = results[alg.k]; if (r && r.found && r.cost < bestCost - 1e-9) { bestCost = r.cost; bestAlg = alg; } });
    lastBest = bestAlg ? bestAlg.k : null;
    renderResults(); draw(); save(true);
  }
  var lastBest = null;
  function renderResults() {
    var foundCount = 0;
    $('#pfBody').innerHTML = ALGS.map(function (alg) {
      var r = results[alg.k]; if (!r) return '';
      if (r.found) foundCount++;
      var isBest = lastBest === alg.k && r.found;
      return '<tr data-k="' + alg.k + '" style="cursor:pointer;' + (selected === alg.k ? 'background:var(--accent-s)' : '') + '"><td><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + alg.color + ';margin-right:6px"></i><b>' + alg.name + '</b>' + (isBest ? ' <span class="pill" style="color:#4fb58a;border-color:#4fb58a66">最短</span>' : '') + '</td><td class="num mono">' + (r.found ? r.cost.toFixed(2) : '—') + '</td><td class="num">' + (r.found ? r.steps : '—') + '</td><td class="num">' + r.visited + '</td><td class="num mono">' + r.avgMs.toFixed(3) + ' ms</td><td>' + (r.found ? '<span class="pill" style="color:#4fb58a;border-color:#4fb58a66">已找到</span>' : '<span class="pill" style="color:#e05d5d;border-color:#e05d5d66">无路径</span>') + '</td></tr>';
    }).join('');
    var sel = ALGS.find(function (a) { return a.k === selected; }) || ALGS[0];
    $('#pfSelName').innerHTML = '当前可视化：<b style="color:' + sel.color + '">' + sel.name + '</b>';
    $('#pfMapPill').textContent = W + '×' + H + ' · ' + (dirs8 ? '8 方向' : '4 方向') + (dirs8 && noCorner ? ' · 禁斜穿角' : '');
    $('#pfPill').textContent = W + '×' + H + ' · ' + foundCount + ' / ' + ALGS.length + ' 个算法找到路径';
    var best = ALGS.find(function (a) { return a.k === lastBest; });
    $('#pfBestPill').textContent = best ? '最短：' + best.name + '（' + results[best.k].cost.toFixed(2) + '）' : (foundCount ? '已出结果' : '无可行路径');
    $('#pfBestPill').style.color = best ? '#4fb58a' : (foundCount ? '' : '#e05d5d');
    // 结论
    if (!foundCount) {
      $('#pfSummary').innerHTML = '<b style="color:#e05d5d">所有算法都没有找到从起点到终点的路径。</b><br>检查起点 / 终点是否被墙围死，或点“清空墙”重新摆放障碍。';
      return;
    }
    var fastest = null, leastVisit = null, minTime = Infinity, minVis = Infinity;
    ALGS.forEach(function (alg) { var r = results[alg.k]; if (r.found && r.avgMs < minTime) { minTime = r.avgMs; fastest = alg; } if (r.visited < minVis) { minVis = r.visited; leastVisit = alg; } });
    var ties = ALGS.filter(function (alg) { var r = results[alg.k]; return r.found && Math.abs(r.cost - results[lastBest].cost) < 1e-9; }).map(function (a) { return a.name; });
    var html = '';
    html += '最短路径代价 <b>' + results[lastBest].cost.toFixed(2) + '</b>，达到该代价的算法：<b>' + ties.join('、') + '</b>。<br>';
    html += '访问格最少：<b style="color:' + leastVisit.color + '">' + leastVisit.name + '</b>（' + results[leastVisit.k].visited + ' 格）；平均耗时最快：<b style="color:' + fastest.color + '">' + fastest.name + '</b>（' + results[fastest.k].avgMs.toFixed(3) + ' ms，小网格计时会有波动，可多点几轮）。<br>';
    if (dirs8 && results['astar-manhattan'] && results['astar-manhattan'].found && results[lastBest].found && results['astar-manhattan'].cost > results[lastBest].cost + 1e-9) html += '<b style="color:#e0a04d">注意：</b>8 方向斜走代价 √2 时，曼哈顿距离会高估剩余代价（不可采纳），所以 A* 曼哈顿这次找到的路径比最短路径长（' + results['astar-manhattan'].cost.toFixed(2) + ' &gt; ' + results[lastBest].cost.toFixed(2) + '）。<br>';
    if (dirs8 && noCorner) html += '已禁止斜穿墙角：斜走时两侧直角格必须先可通行，路径不会贴着墙角钻过去（在 2 格宽的走廊里无法斜穿，实际更符合游戏碰撞）。<br>';
    html += '启发式说明：' + (dirs8 ? '8 方向下八角距离（octile）最紧；欧氏、切比雪夫仍可采纳但偏松；曼哈顿会高估。' : '4 方向下曼哈顿距离最紧且精确；欧氏、切比雪夫、八角距离都偏松（不超过真实代价，可采纳）。') + '<br>';
    html += 'BFS 按步数最少搜索，不考虑直走 / 斜走的代价差；Dijkstra 可看作启发式为 0 的 A*。';
    $('#pfSummary').innerHTML = html;
  }
  function cellFromEvent(e) { var cv = $('#pfCanvas'), r = cv.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / r.width * W), y: Math.floor((e.clientY - r.top) / r.height * H) }; }
  function draw() {
    var cv = $('#pfCanvas'); if (!cv || !grid.length) return;
    var wrapW = Math.max(280, (cv.parentElement.clientWidth || 660) - 18);
    var cell = Math.max(6, Math.min(26, Math.floor(wrapW / W)));
    var dw = cell * W, dh = cell * H, dpr = window.devicePixelRatio || 1;
    cv.style.width = dw + 'px'; cv.style.height = dh + 'px'; cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, dw, dh);
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--card').trim() || '#1b1f27'; g.fillRect(0, 0, dw, dh);
    g.strokeStyle = 'rgba(128,128,128,0.13)'; g.lineWidth = 1;
    for (var x = 0; x <= W; x++) { g.beginPath(); g.moveTo(x * cell + .5, 0); g.lineTo(x * cell + .5, dh); g.stroke(); }
    for (var y = 0; y <= H; y++) { g.beginPath(); g.moveTo(0, y * cell + .5); g.lineTo(dw, y * cell + .5); g.stroke(); }
    // 墙
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (grid[y][x] === 1) { g.fillStyle = '#343c4a'; g.fillRect(x * cell, y * cell, cell, cell); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x * cell, y * cell, cell, 1); }
    var selAlg = ALGS.find(function (a) { return a.k === selected; }) || ALGS[0], selRes = results[selected];
    // 选中算法的访问格
    if (selRes) {
      g.fillStyle = selAlg.color; g.globalAlpha = 0.22;
      for (var i = 0; i < selRes.order.length; i++) { var idx = selRes.order[i], vx = idx % W, vy = (idx - vx) / W; g.fillRect(vx * cell, vy * cell, cell, cell); }
      g.globalAlpha = 1;
      // 访问序号（格子够大时）
      if (cell >= 18) {
        g.fillStyle = '#ffffff'; g.font = '9px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (var j = 0; j < selRes.order.length; j++) { var id2 = selRes.order[j], x2 = id2 % W, y2 = (id2 - x2) / W; g.fillText(String(j), x2 * cell + cell / 2, y2 * cell + cell / 2); }
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      }
    }
    // 叠加全部路径（细线）
    if (overlayAll) {
      ALGS.forEach(function (alg) {
        var r = results[alg.k]; if (!r || !r.found || !r.path || alg.k === selected) return;
        g.save(); g.strokeStyle = alg.color; g.lineWidth = 2; g.globalAlpha = 0.8; g.beginPath();
        r.path.forEach(function (id3, k) { var px = (id3 % W) * cell + cell / 2, py = Math.floor(id3 / W) * cell + cell / 2; if (k === 0) g.moveTo(px, py); else g.lineTo(px, py); });
        g.stroke(); g.restore();
      });
    }
    // 选中算法路径
    if (selRes && selRes.found && selRes.path) {
      g.fillStyle = selAlg.color; g.globalAlpha = 0.5;
      selRes.path.forEach(function (id4) { var px = id4 % W, py = (id4 - px) / W; g.fillRect(px * cell, py * cell, cell, cell); });
      g.globalAlpha = 1; g.strokeStyle = selAlg.color; g.lineWidth = Math.max(2, cell * 0.16); g.lineJoin = 'round'; g.beginPath();
      selRes.path.forEach(function (id5, k) { var px = (id5 % W) * cell + cell / 2, py = Math.floor(id5 / W) * cell + cell / 2; if (k === 0) g.moveTo(px, py); else g.lineTo(px, py); });
      g.stroke();
    }
    // 起点终点
    function mark(pt, col, label) {
      var cx = pt.x * cell + cell / 2, cy = pt.y * cell + cell / 2, r = Math.max(3, cell * 0.4);
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
      if (cell >= 13) { g.fillStyle = '#fff'; g.font = 'bold ' + Math.max(9, cell * 0.55) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cx, cy + 0.5); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
    }
    mark(start, '#4fb58a', '起'); mark(end, '#e05d5d', '终');
    if (hover && inB(hover.x, hover.y)) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2); }
  }
  function applyPaint(x, y, mode) {
    if (!inB(x, y)) return false;
    if ((x === start.x && y === start.y) || (x === end.x && y === end.y)) return false;
    var want = mode === 'wall' ? 1 : 0;
    if (grid[y][x] === want) return false;
    grid[y][x] = want; return true;
  }
  function paintAt(x, y) {
    if (!inB(x, y)) return false;
    if (tool === 'start' || tool === 'end') {
      if (tool === 'start') { if (x === end.x && y === end.y) { GK.toast('起点和终点不能在同一格', 'err'); return false; } start = { x: x, y: y }; }
      else { if (x === start.x && y === start.y) { GK.toast('起点和终点不能在同一格', 'err'); return false; } end = { x: x, y: y }; }
      grid[y][x] = 0; return false; // 需要 rerun
    }
    return applyPaint(x, y, tool === 'erase' ? 'erase' : 'wall');
  }
  var cvEl = $('#pfCanvas');
  cvEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cvEl.addEventListener('pointerdown', function (e) {
    e.preventDefault(); var p = cellFromEvent(e); if (!inB(p.x, p.y)) return;
    if (e.button === 2) { if (applyPaint(p.x, p.y, 'erase')) { runAll(); } return; }
    var special = (tool === 'start' || tool === 'end');
    if (special) { paintAt(p.x, p.y); paint = null; runAll(); return; }
    paint = { mode: tool, last: p.x + ',' + p.y, changed: false };
    if (paintAt(p.x, p.y)) { paint.changed = true; draw(); }
    try { cvEl.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cvEl.addEventListener('pointermove', function (e) {
    var p = cellFromEvent(e);
    if (!hover || hover.x !== p.x || hover.y !== p.y) { hover = p; if (!paint) draw(); }
    if (!paint) return;
    var key = p.x + ',' + p.y; if (key === paint.last) return; paint.last = key;
    if (paintAt(p.x, p.y)) { paint.changed = true; draw(); }
  });
  function endPaint() { if (!paint) return; var changed = paint.changed; paint = null; if (changed) runAll(); }
  cvEl.addEventListener('pointerup', endPaint);
  cvEl.addEventListener('pointercancel', endPaint);
  cvEl.addEventListener('pointerleave', function () { hover = null; if (!paint) draw(); });
  $('#pfBody').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-k]'); if (!tr) return; selected = tr.dataset.k; renderResults(); draw(); save(true);
  });
  $('#pfRun').onclick = function () { readOpts(); runAll(); };
  function readOpts() { dirs8 = $('#pfDirs').value === '8'; noCorner = $('#pfCorner').checked; density = Math.max(5, Math.min(60, parseInt($('#pfDensity').value, 10) || 25)); }
  $('#pfDirs').onchange = function () { readOpts(); runAll(); save(); };
  $('#pfCorner').onchange = function () { readOpts(); runAll(); save(); };
  $('#pfOverlay').onchange = function () { overlayAll = this.checked; draw(); save(true); };
  $('#pfTool').onchange = function () { tool = this.value; save(true); };
  $('#pfDensity').addEventListener('input', function () { density = Math.max(5, Math.min(60, parseInt(this.value, 10) || 25)); save(true); });
  $('#pfRandom').onclick = function () {
    readOpts(); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) grid[y][x] = (!(x === start.x && y === start.y) && !(x === end.x && y === end.y) && Math.random() * 100 < density) ? 1 : 0;
    runAll(); GK.toast('已随机放置约 ' + density + '% 的墙');
  };
  $('#pfDemo').onclick = function () {
    readOpts(); grid = emptyGrid(W, H); start = { x: 1, y: Math.floor(H / 2) }; end = { x: W - 2, y: Math.floor(H / 2) };
    function setW(x, y) { if (inB(x, y) && !(x === start.x && y === start.y) && !(x === end.x && y === end.y)) grid[y][x] = 1; }
    // 竖墙与缺口
    var bars = [0.22, 0.46, 0.7];
    bars.forEach(function (fx, bi) { var bx = Math.round(W * fx); for (var y = 1; y < H - 1; y++) { var gap = (bi % 2 === 0) ? Math.round(H * 0.26) : Math.round(H * 0.74); if (Math.abs(y - gap) <= 1) continue; setW(bx, y); } });
    // 横墙
    for (var x = Math.round(W * 0.3); x <= Math.round(W * 0.58); x++) { var hy = Math.round(H * 0.52); if (x % 9 !== 0) setW(x, hy); }
    for (x = Math.round(W * 0.55); x <= Math.round(W * 0.88); x++) { var hy2 = Math.round(H * 0.28); if (x % 8 !== 0) setW(x, hy2); }
    // 少量随机块（固定种子可复现）
    var rng = GK.mulberry32(20261227); for (var yy = 1; yy < H - 1; yy++) for (var xx = 1; xx < W - 1; xx++) { if (rng() < 0.07) setW(xx, yy); }
    grid[start.y][start.x] = 0; grid[end.y][end.x] = 0;
    runAll(); GK.toast('已载入示例地图');
  };
  $('#pfClear').onclick = function () { grid = emptyGrid(W, H); grid[start.y][start.x] = 0; grid[end.y][end.x] = 0; runAll(); save(); };
  $('#pfResize').onclick = function () {
    var nw = Math.max(8, Math.min(70, parseInt($('#pfW').value, 10) || W)), nh = Math.max(6, Math.min(45, parseInt($('#pfH').value, 10) || H));
    var ng = emptyGrid(nw, nh);
    for (var y = 0; y < Math.min(H, nh); y++) for (var x = 0; x < Math.min(W, nw); x++) ng[y][x] = grid[y][x];
    W = nw; H = nh; grid = ng;
    if (!inB(start.x, start.y)) start = { x: 1, y: Math.min(H - 2, Math.floor(H / 2)) };
    if (!inB(end.x, end.y)) end = { x: W - 2, y: Math.min(H - 2, Math.floor(H / 2)) };
    if (start.x === end.x && start.y === end.y) end = { x: W - 2, y: H - 2 };
    grid[start.y][start.x] = 0; grid[end.y][end.x] = 0;
    $('#pfW').value = W; $('#pfH').value = H; runAll(); GK.toast('地图尺寸已改为 ' + W + '×' + H);
  };
  function save(silent) { if (typeof ctx.touchState === 'function') ctx.touchState(silent ? { undo: false } : undefined); }
  ctx.registerState({
    full: true,
    get: function () { return { w: W, h: H, grid: grid.map(function (r) { return r.join(''); }), start: start, end: end, dirs8: dirs8, noCorner: noCorner, overlayAll: overlayAll, selected: selected, tool: tool, density: density }; },
    set: function (st) {
      if (!st || !Array.isArray(st.grid)) return;
      W = st.w || W; H = st.h || H; grid = st.grid.map(function (line) { return String(line).split('').map(function (c) { return parseInt(c, 10) || 0; }); });
      start = st.start || start; end = st.end || end; dirs8 = st.dirs8 !== false; noCorner = st.noCorner !== false; overlayAll = !!st.overlayAll; selected = st.selected || selected; tool = st.tool || 'wall'; density = st.density || 25;
      $('#pfW').value = W; $('#pfH').value = H; $('#pfDirs').value = dirs8 ? '8' : '4'; $('#pfCorner').checked = noCorner; $('#pfOverlay').checked = overlayAll; $('#pfTool').value = tool; $('#pfDensity').value = density;
      runAll();
    }
  });
  // 初始化
  grid = emptyGrid(W, H); readOpts(); $('#pfOverlay').checked = overlayAll;
  runAll();
  window.addEventListener('resize', GK.debounce(function () { draw(); }, 180));
});