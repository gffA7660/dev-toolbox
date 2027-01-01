/* 经济 / 资源产出消耗模拟：多周期存量、净流量、耗尽周期、通胀、卡脖子资源 */
GK.registerTool('economy-sim', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var sim = null, activeShow = '';
  var DEFAULT_TABLE = '金币,100,50,30,5000\n木材,20,10,6,200\n暮铁,0,2,3,100\n体力,100,240,300,240';
  var COLORS = ['#4fa3d8', '#e0a04d', '#4fb58a', '#9b7be0', '#e07b9b', '#c4a35a', '#5ac8c8', '#d86e6e'];
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">资源与周期参数 <small>ECONOMY SIMULATOR</small><span class="ph-r"><span class="pill acc" id="ecPill">等待模拟</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:100px;margin:0"><span>周期单位</span><select id="ecUnit"><option value="天">天</option><option value="小时">小时</option><option value="分钟">分钟</option></select></label>
        <label class="f" style="width:110px;margin:0"><span>模拟步数 <em>周期数</em></span><input type="number" id="ecSteps" min="1" max="2000" step="1" value="60"></label>
        <label class="f" style="width:130px;margin:0"><span>初始玩家人数</span><input type="number" id="ecPlayers" min="1" max="100000000" step="1" value="10000"></label>
        <label class="f" style="width:120px;margin:0"><span>每周期人数增长 <em>%</em></span><input type="number" id="ecGrowth" min="-50" max="200" step="0.1" value="0"></label>
        <button class="btn sm primary" id="ecRun">开始模拟</button>
        <button class="btn sm ghost" id="ecReset">恢复默认表</button>
        <button class="btn sm ghost" id="ecCsv">导出 CSV</button>
      </div>
      <label class="f" style="margin-top:10px"><span>资源表 <em>每行：资源名,人均初始,每周期产出,每周期消耗(需求),人均上限</em></span>
        <textarea id="ecTable" class="mono" rows="6" spellcheck="false">${DEFAULT_TABLE}</textarea></label>
      <div class="hint" style="margin-top:6px">人均存量先加上产出再扣除需求，超过上限的部分记为溢出，低于 0 的部分记为缺口（卡脖子）。每周期总需求按当周期玩家人数计算。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">模拟结论 <small>SUMMARY</small><span class="ph-r"><span class="pill" id="ecBottlePill">—</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="ecHorizon">—</b><span>模拟总周期</span></div>
            <div class="stat"><b id="ecPlayersEnd">—</b><span>期末玩家人数</span></div>
            <div class="stat"><b id="ecActive">—</b><span>卡脖子资源</span></div>
            <div class="stat"><b id="ecInf">—</b><span>人均总财富变化</span></div>
          </div>
          <div id="ecChips" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"></div>
          <div class="tbl-wrap" style="max-height:300px;margin-top:10px;border:1px solid var(--line);border-radius:5px"><table class="tbl"><thead><tr><th>资源</th><th class="num">初始总量</th><th class="num">期末总量</th><th class="num">累计产出</th><th class="num">累计需求</th><th class="num">实际消耗</th><th class="num">累计缺口</th><th class="num">累计溢出</th><th class="num">净流量/周期</th><th class="num">耗尽周期</th></tr></thead><tbody id="ecBody"><tr><td colspan="10" style="color:var(--dim)">点“开始模拟”生成结果</td></tr></tbody></table></div>
          <div class="hint" id="ecHint" style="margin-top:8px">耗尽周期 = 人均存量首次被扣到 0 的周期（净流量为负的资源才会出现）。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">样本周期明细 <small>STEP SNAPSHOT</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:220px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>周期</th><th class="num">人数</th><th>资源</th><th class="num">人均存量</th><th class="num">总量</th><th class="num">实际消耗</th><th class="num">缺口</th><th class="num">溢出</th></tr></thead><tbody id="ecSnap"><tr><td colspan="8" style="color:var(--dim)">模拟后显示第 1、5、10、20、40… 周期</td></tr></tbody></table></div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">人均存量曲线 <small>STOCK PER PLAYER</small><span class="ph-r"><select id="ecShow" style="height:26px;min-width:110px"></select></span></div>
        <div class="tpanel-b"><canvas id="ecChart" style="width:100%;height:250px;display:block"></canvas><div class="hint" id="ecChartHint" style="margin-top:6px">曲线为该资源人均存量随周期变化，灰虚线为上限，红点标出首次耗尽。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">总量曲线 <small>TOTAL STOCK</small></div>
        <div class="tpanel-b"><canvas id="ecChart2" style="width:100%;height:200px;display:block"></canvas><div class="hint" id="ecChart2Hint" style="margin-top:6px">按资源各自峰值归一化叠放，方便对比谁先见顶、谁先见底。</div></div>
      </div>
    </div>
  </div>`;

  function parseTable() {
    var rows = [], names = {}, lines = $('#ecTable').value.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
      var p = line.split(/[,\t]/).map(function (x) { return x.trim(); });
      if (p.length < 5) throw new Error('第 ' + (i + 1) + ' 行需要 5 列：名称,初始,产出,消耗,上限');
      var name = p[0], init = parseFloat(p[1]), prod = parseFloat(p[2]), cons = parseFloat(p[3]), cap = parseFloat(p[4]);
      if (!name) throw new Error('第 ' + (i + 1) + ' 行缺少资源名');
      if ([init, prod, cons, cap].some(function (v) { return !isFinite(v); })) throw new Error('第 ' + (i + 1) + ' 行有无效数字');
      if (init < 0 || prod < 0 || cons < 0 || cap <= 0) throw new Error('第 ' + (i + 1) + ' 行：初始/产出/消耗不能为负，上限必须大于 0');
      if (names[name]) name = name + '#' + (i + 1); names[name] = 1;
      rows.push({ name: name, init: init, prod: prod, cons: cons, cap: cap, color: COLORS[rows.length % COLORS.length] });
    }
    if (!rows.length) throw new Error('资源表为空');
    return rows;
  }
  function run() {
    var res, steps, players0, growth;
    try {
      res = parseTable();
      steps = Math.max(1, Math.min(2000, parseInt($('#ecSteps').value, 10) || 60));
      players0 = Math.max(1, Math.min(1e8, parseFloat($('#ecPlayers').value) || 10000));
      growth = Math.max(-50, Math.min(200, parseFloat($('#ecGrowth').value) || 0));
      $('#ecUnit').value; // 保留单位选择
    } catch (e) { GK.toast(e.message, 'err'); return; }
    var unit = $('#ecUnit').value;
    var stepsData = [], players = players0;
    res.forEach(function (r) {
      r.stock = r.init; r.totalStock = r.init * players; r.totalProd = 0; r.totalDemand = 0; r.totalConsumed = 0; r.totalShort = 0; r.totalWaste = 0; r.exhaustStep = null;
      r.curve = [r.init]; r.totalCurve = [r.init * players];
    });
    stepsData.push({ k: 0, players: players, res: res.map(function (r) { return { name: r.name, stock: r.init, total: r.init * players, demand: 0, consumed: 0, short: 0, waste: 0 }; }) });
    for (var k = 1; k <= steps; k++) {
      if (k > 1) players = players * (1 + growth / 100);
      var snap = [];
      res.forEach(function (r) {
        var before = r.stock, demand = r.cons, after = before + r.prod - demand, waste = 0, short = 0, consumed;
        if (after > r.cap) { waste = after - r.cap; after = r.cap; }
        if (after < 0) { short = -after; after = 0; }
        consumed = Math.min(before + r.prod, demand);
        r.stock = after; r.totalStock = after * players;
        r.totalProd += r.prod * players; r.totalDemand += demand * players; r.totalConsumed += consumed * players; r.totalShort += short * players; r.totalWaste += waste * players;
        if (r.exhaustStep === null && after <= 1e-9 && r.prod - r.cons < 0) r.exhaustStep = k;
        r.curve.push(after); r.totalCurve.push(after * players);
        snap.push({ name: r.name, stock: after, total: after * players, prod: r.prod * players, demand: demand * players, consumed: consumed * players, short: short * players, waste: waste * players });
      });
      stepsData.push({ k: k, players: players, res: snap });
    }
    sim = { res: res, steps: steps, players0: players0, playersEnd: players, growth: growth, unit: unit, stepsData: stepsData };
    activeShow = res[0].name; $('#ecShow').innerHTML = res.map(function (r) { return '<option value="' + GK.esc(r.name) + '">' + GK.esc(r.name) + '</option>'; }).join('');
    render();
  }
  function render() {
    if (!sim) return;
    var res = sim.res, steps = sim.steps;
    $('#ecPill').textContent = steps + ' 个' + sim.unit + ' · ' + res.length + ' 种资源';
    $('#ecHorizon').textContent = steps + ' ' + sim.unit; $('#ecPlayersEnd').textContent = GK.fmt(sim.playersEnd, 0);
    $('#ecActive').textContent = res.filter(function (r) { return r.prod - r.cons < 0; }).length + ' / ' + res.length;
    // 人均总财富变化：初始以各资源初始+上限? 用总量/人数比：sim.res init sum vs end sum（不含溢出）
    var initSum = res.reduce(function (s, r) { return s + r.init; }, 0), endSum = res.reduce(function (s, r) { return s + r.stock; }, 0);
    var wealthPct = initSum > 0 ? (endSum - initSum) / initSum * 100 : 0;
    $('#ecInf').textContent = (wealthPct >= 0 ? '+' : '') + wealthPct.toFixed(1) + '%';
    var chips = '';
    res.forEach(function (r) {
      var net = r.prod - r.cons, txt, style = '';
      if (net < 0) { txt = r.name + '：每' + sim.unit + '净 ' + GK.fmt(net, 1) + (r.exhaustStep !== null ? '，第 ' + r.exhaustStep + ' ' + sim.unit + '耗尽' : '，' + steps + ' ' + sim.unit + '内未耗尽'); style = 'border-color:#e05d5d88;color:#e05d5d'; }
      else if (net > 0) { txt = r.name + '：每' + sim.unit + '净 +' + GK.fmt(net, 1) + (r.stock >= r.cap - 1e-9 ? '，已触上限（溢出）' : '，存量上升'); style = 'border-color:#4fb58a88;color:#4fb58a'; }
      else { txt = r.name + '：每' + sim.unit + '收支平衡'; }
      chips += '<span class="pill" style="' + style + '">' + GK.esc(txt) + '</span>';
    });
    $('#ecChips').innerHTML = chips;
    var bottle = res.filter(function (r) { return r.prod - r.cons < 0; });
    $('#ecBottlePill').textContent = bottle.length ? bottle.length + ' 种净流出' : '全部自给';
    var rows = '';
    res.forEach(function (r) {
      var net = r.prod - r.cons, status = net < 0 ? (r.exhaustStep !== null ? '第 ' + r.exhaustStep + ' ' + sim.unit + '耗尽' : '净流出') : (r.stock >= r.cap - 1e-9 ? '已达上限' : net > 0 ? '上升' : '平衡');
      rows += '<tr><td><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + r.color + ';margin-right:5px"></i><b>' + GK.esc(r.name) + '</b></td><td class="num">' + GK.fmt(r.init * sim.players0, 0) + '</td><td class="num">' + GK.fmt(r.totalStock, 0) + '</td><td class="num">' + GK.fmt(r.totalProd, 0) + '</td><td class="num">' + GK.fmt(r.totalDemand, 0) + '</td><td class="num">' + GK.fmt(r.totalConsumed, 0) + '</td><td class="num"' + (r.totalShort > 0 ? ' style="color:#e05d5d"' : '') + '>' + GK.fmt(r.totalShort, 0) + '</td><td class="num">' + GK.fmt(r.totalWaste, 0) + '</td><td class="num">' + GK.fmt(net, 2) + '</td><td class="num">' + (r.exhaustStep !== null ? r.exhaustStep : '—') + '</td></tr>';
    });
    $('#ecBody').innerHTML = rows;
    // 样本周期
    var sampleKs = [1, 5, 10, 20, 40, Math.floor(steps * 0.75), steps].filter(function (v, i, a) { return v >= 1 && v <= steps && a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    var srows = '';
    sampleKs.forEach(function (k) {
      var sd = sim.stepsData[k];
      sd.res.forEach(function (x, idx) {
        srows += '<tr>' + (idx === 0 ? '<td rowspan="' + sd.res.length + '">' + k + '</td><td class="num" rowspan="' + sd.res.length + '">' + GK.fmt(sd.players, 0) + '</td>' : '') + '<td>' + GK.esc(x.name) + '</td><td class="num">' + GK.fmt(x.stock, 2) + '</td><td class="num">' + GK.fmt(x.total, 0) + '</td><td class="num">' + GK.fmt(x.consumed, 0) + '</td><td class="num"' + (x.short > 0 ? ' style="color:#e05d5d"' : '') + '>' + GK.fmt(x.short, 0) + '</td><td class="num">' + GK.fmt(x.waste, 0) + '</td></tr>';
      });
    });
    $('#ecSnap').innerHTML = srows;
    if (!res.some(function (r) { return r.name === activeShow; })) activeShow = res[0].name;
    $('#ecShow').value = activeShow;
    var r = res.find(function (x) { return x.name === activeShow; }) || res[0];
    drawLine($('#ecChart'), [{ values: r.curve, color: r.color, fill: true }], 0, Math.max(r.cap, Math.max.apply(null, r.curve)) * 1.08, r.cap, r.exhaustStep);
    // 多资源归一化
    var multi = res.map(function (q) {
      var mx = Math.max.apply(null, q.curve) || 1;
      return { values: q.curve.map(function (v) { return v / mx; }), color: q.color, fill: false };
    });
    drawLine($('#ecChart2'), multi, 0, 1.05, null, null);
    $('#ecChartHint').textContent = r.name + '：人均初始 ' + GK.fmt(r.init, 2) + '，上限 ' + GK.fmt(r.cap, 2) + '，期末 ' + GK.fmt(r.stock, 2) + '，每' + sim.unit + '净流量 ' + GK.fmt(r.prod - r.cons, 2) + '。灰虚线为人均上限' + (r.exhaustStep !== null ? '，红点为首次耗尽的第 ' + r.exhaustStep + ' ' + sim.unit + '。' : '。');
    $('#ecHint').textContent = '按 ' + GK.fmt(sim.players0, 0) + ' 名玩家起步、每' + sim.unit + '人数增长 ' + sim.growth + '%，共模拟 ' + steps + ' 个' + sim.unit + '。净流量/周期 = 每周期产出 − 每周期消耗（单名玩家）。末期累计缺口和溢出都按当周期人数折算。';
  }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888'; }
  function drawLine(cv, series, ymin, ymax, cap, markX) {
    var w = cv.clientWidth || 400, h = cv.clientHeight || 200, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    var padL = 46, padR = 12, padT = 10, padB = 22, pw = w - padL - padR, ph = h - padT - padB;
    var n = series[0] ? series[0].values.length : 2; if (n < 2) n = 2;
    var line = css('--line'), sub = css('--sub'), txt = css('--text');
    g.strokeStyle = line; g.lineWidth = 1; g.fillStyle = sub; g.font = '10px monospace';
    for (var i = 0; i <= 4; i++) {
      var y = padT + ph - ph * i / 4, val = ymin + (ymax - ymin) * i / 4;
      g.beginPath(); g.moveTo(padL, y + .5); g.lineTo(w - padR, y + .5); g.stroke();
      g.fillText(val.toFixed(ymax <= 1.2 ? 2 : 0), 4, y + 3);
    }
    var xAt = function (idx) { return padL + pw * idx / (n - 1); }, yAt = function (v) { return padT + ph - ph * Math.max(0, Math.min(1, (v - ymin) / (ymax - ymin || 1))); };
    if (cap != null && cap <= ymax) { g.save(); g.setLineDash([4, 3]); g.strokeStyle = '#e0a04d'; g.beginPath(); g.moveTo(padL, yAt(cap)); g.lineTo(w - padR, yAt(cap)); g.stroke(); g.restore(); }
    g.fillStyle = sub; g.fillText('0', padL, h - 6); g.fillText('周期 ' + (n - 1), w - padR - 44, h - 6);
    series.forEach(function (s) {
      if (!s.values.length) return;
      g.beginPath();
      s.values.forEach(function (v, idx) { var x = xAt(idx), y = yAt(v); if (idx === 0) g.moveTo(x, y); else g.lineTo(x, y); });
      g.strokeStyle = s.color; g.lineWidth = s.fill ? 2 : 1.4; g.globalAlpha = s.fill ? 1 : 0.8; g.stroke();
      if (s.fill) {
        g.lineTo(xAt(s.values.length - 1), padT + ph); g.lineTo(xAt(0), padT + ph); g.closePath();
        g.globalAlpha = 0.1; g.fillStyle = s.color; g.fill();
      }
      g.globalAlpha = 1;
    });
    if (markX != null && markX < n && series[0]) {
      var mx = xAt(markX), my = yAt(series[0].values[markX]);
      g.fillStyle = '#e05d5d'; g.beginPath(); g.arc(mx, my, 3.5, 0, Math.PI * 2); g.fill();
    }
  }
  $('#ecRun').onclick = run;
  $('#ecShow').onchange = function () { activeShow = this.value; render(); };
  $('#ecReset').onclick = function () { $('#ecTable').value = DEFAULT_TABLE; $('#ecSteps').value = 60; $('#ecPlayers').value = 10000; $('#ecGrowth').value = 0; $('#ecUnit').value = '天'; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#ecCsv').onclick = function () {
    if (!sim) { GK.toast('先运行一次模拟', 'err'); return; }
    var rows = [['周期', '玩家人数', '资源', '人均存量', '总量', '产出', '需求', '实际消耗', '缺口', '溢出']];
    sim.stepsData.forEach(function (sd) { sd.res.forEach(function (x) { rows.push([sd.k, sd.players.toFixed(2), x.name, x.stock.toFixed(4), x.total.toFixed(2), x.prod != null ? x.prod.toFixed(2) : '', x.demand.toFixed(2), x.consumed.toFixed(2), x.short.toFixed(2), x.waste.toFixed(2)]); }); });
    GK.download('economy-sim-' + sim.steps + sim.unit + '.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  };
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 300);
  ['#ecUnit', '#ecSteps', '#ecPlayers', '#ecGrowth', '#ecTable'].forEach(function (s) { $(s).addEventListener('input', deb); $(s).addEventListener('change', deb); });
  window.addEventListener('resize', GK.debounce(function () { if (sim) { drawLine($('#ecChart'), [{ values: (sim.res.find(function (x) { return x.name === activeShow; }) || sim.res[0]).curve, color: (sim.res.find(function (x) { return x.name === activeShow; }) || sim.res[0]).color, fill: true }], 0, Math.max((sim.res.find(function (x) { return x.name === activeShow; }) || sim.res[0]).cap, Math.max.apply(null, (sim.res.find(function (x) { return x.name === activeShow; }) || sim.res[0]).curve)) * 1.08, (sim.res.find(function (x) { return x.name === activeShow; }) || sim.res[0]).cap, (sim.res.find(function (x) { return x.name === activeShow; }) || sim.res[0]).exhaustStep); render(); } }, 200));
});