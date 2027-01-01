/* 2D 跳跃 / 物理计算器：跳跃高度、滞空时间、最大跳距、平台可达性、轨迹图 */
GK.registerTool('jump-physics', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var last = null;
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">物理参数 <small>2D PLATFORMER JUMP CALCULATOR</small><span class="ph-r"><span class="pill acc" id="jpPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:150px;margin:0"><span>重力 <em>px/s²，向下为正</em></span><input type="number" id="jpG" min="1" max="100000" step="10" value="2200"></label>
        <label class="f" style="width:150px;margin:0"><span>跳跃初速度 <em>px/s</em></span><input type="number" id="jpV" min="1" max="10000" step="10" value="760"></label>
        <label class="f" style="width:150px;margin:0"><span>水平移动速度 <em>px/s</em></span><input type="number" id="jpS" min="0" max="10000" step="10" value="260"></label>
        <label class="f" style="width:120px;margin:0"><span>1 格大小 <em>px</em></span><input type="number" id="jpTile" min="4" max="512" step="1" value="32"></label>
        <label class="f" style="width:150px;margin:0"><span>终端下落速度 <em>px/s，0 = 不限</em></span><input type="number" id="jpTerm" min="0" max="10000" step="10" value="1500"></label>
        <button class="btn sm primary" id="jpRun">计算</button>
      </div>
      <div class="hint" style="margin-top:8px">公式：跳跃高度 h = v² / 2g；到顶点时间 t↑ = v / g；水平跳距 = 水平速度 × 总滞空时间。终端速度只限制下落阶段：先以重力加速到终端速度，再匀速下落。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">计算结果 <small>RESULTS</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="jpHeight">—</b><span>最大跳跃高度</span></div>
            <div class="stat"><b id="jpAirtime">—</b><span>总滞空时间</span></div>
            <div class="stat"><b id="jpDist">—</b><span>最大水平跳距</span></div>
            <div class="stat"><b id="jpApex">—</b><span>到最高点时间</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="jpHeightTile">—</b><span>跳跃高度（格）</span></div>
            <div class="stat"><b id="jpDistTile">—</b><span>跳距（格）</span></div>
            <div class="stat"><b id="jpFall">—</b><span>从顶点下落时间</span></div>
            <div class="stat"><b id="jpMinPlat">—</b><span>舒适平台高度建议</span></div>
          </div>
          <div class="out" id="jpOut" style="margin-top:10px;font-size:12px;line-height:1.8">调整参数后点“计算”。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">平台高度可达性 <small>PLATFORM REACHABILITY</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>平台高度</th><th class="num">像素</th><th>单跳可达</th><th class="num">离最高点余量</th><th>说明</th></tr></thead><tbody id="jpPlat"><tr><td colspan="5" style="color:var(--dim)">计算后显示 1 ~ 8 格高度</td></tr></tbody></table></div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">跳跃轨迹 <small>TRAJECTORY</small><span class="ph-r"><span class="pill">1 格 = <b id="jpTileShow">32</b> px</span></span></div>
        <div class="tpanel-b"><canvas id="jpChart" style="width:100%;height:330px;display:block"></canvas><div class="hint" id="jpChartHint" style="margin-top:6px">横轴为水平位移（全速起跳），纵轴为高度；虚线标出最高点和最大跳距。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">手感参数建议 <small>COYOTE TIME / JUMP BUFFER</small></div>
        <div class="tpanel-b"><div class="out" id="jpTips" style="font-size:12px;line-height:1.9">计算后给出土狼时间与跳跃缓冲的起步建议。</div></div>
      </div>
    </div>
  </div>`;

  function calc() {
    var g = parseFloat($('#jpG').value), v = parseFloat($('#jpV').value), s = parseFloat($('#jpS').value), tile = parseFloat($('#jpTile').value), term = parseFloat($('#jpTerm').value) || 0;
    if (!(g > 0)) { GK.toast('重力必须大于 0', 'err'); return; }
    if (!(v > 0)) { GK.toast('跳跃初速度必须大于 0', 'err'); return; }
    if (!(s >= 0)) { GK.toast('水平速度不能为负', 'err'); return; }
    if (!(tile > 0)) { GK.toast('1 格大小必须大于 0', 'err'); return; }
    if (term < 0) term = 0;
    var h = v * v / (2 * g), tUp = v / g, fallT;
    if (!term || term >= v) fallT = tUp;
    else { var dCap = term * term / (2 * g); if (h <= dCap) fallT = Math.sqrt(2 * h / g); else fallT = term / g + (h - dCap) / term; }
    var air = tUp + fallT, dist = s * air;
    last = { g: g, v: v, s: s, tile: tile, term: term, h: h, tUp: tUp, fallT: fallT, air: air, dist: dist };
    render();
  }
  function render() {
    if (!last) return; var L = last;
    $('#jpPill').textContent = 'h ' + L.h.toFixed(1) + 'px · t ' + L.air.toFixed(2) + 's';
    $('#jpHeight').textContent = L.h.toFixed(1) + ' px'; $('#jpAirtime').textContent = L.air.toFixed(3) + ' s'; $('#jpDist').textContent = L.dist.toFixed(1) + ' px'; $('#jpApex').textContent = L.tUp.toFixed(3) + ' s';
    $('#jpHeightTile').textContent = (L.h / L.tile).toFixed(2) + ' 格'; $('#jpDistTile').textContent = (L.dist / L.tile).toFixed(2) + ' 格'; $('#jpFall').textContent = L.fallT.toFixed(3) + ' s';
    var comfortable = Math.floor(L.h * 0.8 / L.tile * 100) / 100;
    $('#jpMinPlat').textContent = comfortable + ' 格';
    $('#jpOut').innerHTML = '跳跃峰值约 <b>' + (L.h / L.tile).toFixed(2) + ' 格</b>，全速平跳能跨 <b>' + (L.dist / L.tile).toFixed(2) + ' 格</b> 的水平缺口（起跳和落地在同一高度）。' + (L.term && L.term < L.v ? '<br>终端速度 ' + L.term + ' px/s 低于跳跃初速度，下落阶段比上升阶段慢 ' + ((L.fallT / L.tUp - 1) * 100).toFixed(1) + '%。' : '') + '<br>关卡设计建议：普通平台高度不超过 <b>' + comfortable + ' 格</b>，水平缺口留 <b>' + Math.max(1, Math.floor(L.dist / L.tile * 0.7)) + ' 格</b> 以内，玩家会感觉轻松；把关键跳跃放在峰值 70% ~ 85% 比较有挑战又不挫败。';
    // 平台表 1..8 格
    var rows = '';
    for (var n = 1; n <= 8; n++) {
      var hh = n * L.tile, ok = hh <= L.h + 1e-9, margin = L.h - hh, use = hh <= L.h * 0.85;
      rows += '<tr><td class="mono">' + n + ' 格</td><td class="num">' + GK.fmt(hh, 0) + ' px</td><td>' + (ok ? '<span class="pill" style="color:#4fb58a;border-color:#4fb58a66">可以</span>' : '<span class="pill" style="color:#e05d5d;border-color:#e05d5d66">够不到</span>') + '</td><td class="num">' + (ok ? '+' + margin.toFixed(1) + ' px' : margin.toFixed(1) + ' px') + '</td><td style="font-size:11.5px;color:var(--sub)">' + (ok ? (use ? '舒适，推荐作为常规平台' : '接近极限，只适合挑战跳') : '需要二段跳 / 弹簧 / 垫脚物') + '</td></tr>';
    }
    $('#jpPlat').innerHTML = rows;
    $('#jpTileShow').textContent = L.tile;
    draw();
    var frame60 = 1000 / 60;
    $('#jpTips').innerHTML = '<b>土狼时间（Coyote Time）</b>：离开平台边缘后仍允许起跳的宽限，建议 <b>80 ~ 120 ms</b>（60 FPS 约 5 ~ 7 帧，当前帧长 ' + frame60.toFixed(1) + ' ms）。<br><b>跳跃缓冲（Jump Buffer）</b>：落地前提前按跳仍然生效的窗口，建议 <b>100 ~ 150 ms</b>（60 FPS 约 6 ~ 9 帧）。<br><b>可变跳高</b>：松开跳跃键时把上升速度乘以 0.4 ~ 0.5，或给下落额外 1.3 ~ 1.6 倍重力，小跳高度约为满跳的 ' + (0.45 * 0.45 * 100).toFixed(0) + '% ~ ' + (0.5 * 0.5 * 100).toFixed(0) + '%。<br><b>不要做的</b>：土狼时间与跳跃缓冲不要超过 200 ms，否则会出现“明明已经掉下去还能跳”和“连跳吞键”的错觉。';
  }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888'; }
  function draw() {
    var cv = $('#jpChart'), L = last; if (!L) return;
    var w = cv.clientWidth || 420, h = cv.clientHeight || 330, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var padL = 44, padR = 16, padT = 16, padB = 26, pw = w - padL - padR, ph = h - padT - padB;
    var xmax = Math.max(L.dist, L.tile * 2, 1) * 1.08, ymax = Math.max(L.h, L.tile * 2) * 1.15;
    var X = function (x) { return padL + pw * x / xmax; }, Y = function (y) { return padT + ph - ph * y / ymax; };
    // 网格（格）
    g.strokeStyle = css('--line'); g.lineWidth = 1; g.font = '10px monospace'; g.fillStyle = css('--sub');
    var nx = Math.ceil(xmax / L.tile), ny = Math.ceil(ymax / L.tile);
    for (var i = 0; i <= nx; i++) { var x = X(i * L.tile); g.beginPath(); g.moveTo(x + .5, padT); g.lineTo(x + .5, padT + ph); g.stroke(); if (i % 2 === 0) g.fillText(i + '格', x + 2, h - 8); }
    for (var j = 0; j <= ny; j++) { var y = Y(j * L.tile); g.beginPath(); g.moveTo(padL, y + .5); g.lineTo(w - padR, y + .5); g.stroke(); if (j % 2 === 0) g.fillText(j * L.tile + '', 4, y + 3); }
    // 地面
    g.strokeStyle = css('--text'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(padL, Y(0)); g.lineTo(w - padR, Y(0)); g.stroke();
    // 轨迹：模拟直到落地
    var pts = [], t = 0, dt = 1 / 240, y = 0, vy = L.v, x = 0, landed = false;
    while (t < L.air + 0.2 && pts.length < 4000) {
      pts.push([x, Math.max(0, y)]); if (landed) break;
      t += dt; vy -= L.g * dt; if (L.term && vy < -L.term) vy = -L.term; y += vy * dt; x += L.s * dt;
      if (y <= 0 && t > dt) { y = 0; pts.push([x, 0]); landed = true; }
    }
    if (!pts.length) pts.push([0, 0]);
    var col = css('--accent') || '#4fa3d8';
    // 填充
    g.beginPath(); pts.forEach(function (p, i) { var px = X(p[0]), py = Y(p[1]); if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); });
    g.lineTo(X(pts[pts.length - 1][0]), Y(0)); g.lineTo(X(0), Y(0)); g.closePath(); g.fillStyle = col; g.globalAlpha = 0.12; g.fill(); g.globalAlpha = 1;
    // 线
    g.beginPath(); pts.forEach(function (p, i) { var px = X(p[0]), py = Y(p[1]); if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); });
    g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    // 顶点 & 最高点虚线
    var apexX = X(L.s * L.tUp), apexY = Y(L.h);
    g.save(); g.setLineDash([4, 3]); g.strokeStyle = '#e0a04d'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(padL, apexY); g.lineTo(w - padR, apexY); g.stroke();
    g.beginPath(); g.moveTo(X(L.dist), padT); g.lineTo(X(L.dist), Y(0)); g.stroke(); g.restore();
    g.fillStyle = '#e0a04d'; g.beginPath(); g.arc(apexX, apexY, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = css('--text'); g.font = '11px sans-serif'; g.fillText('峰值 ' + L.h.toFixed(1) + 'px / ' + (L.h / L.tile).toFixed(2) + '格', Math.min(w - padR - 150, Math.max(padL + 4, apexX - 30)), Math.max(padT + 12, apexY - 7));
    g.fillStyle = '#e0a04d'; g.beginPath(); g.arc(X(L.dist), Y(0), 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = css('--text'); g.fillText('落点 ' + L.dist.toFixed(1) + 'px', Math.min(w - padR - 92, X(L.dist) + 6), Y(0) - 7);
  }
  $('#jpRun').onclick = calc;
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); calc(); }, 250);
  ['#jpG', '#jpV', '#jpS', '#jpTile', '#jpTerm'].forEach(function (s) { $(s).addEventListener('input', deb); });
  window.addEventListener('resize', GK.debounce(function () { if (last) draw(); }, 200));
  calc();
});