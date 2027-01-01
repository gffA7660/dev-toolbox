/* 刷怪 / 波次压力模拟：刷新间隔、同屏上限、视野外刷新、入屏延迟、击杀耗时、AOE 阶段 */
GK.registerTool('spawn-sim', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var DEFAULTS = { spInterval: 2.5, spMaxAlive: 2, spEnterDelay: 2, spOffscreenCap: 6, spKill: 6, spAoeStart: 30, spAoeKill: 1.2, spDuration: 120 };
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">压力曲线 <small>PRESSURE CURVE</small><span class="ph-r"><span class="pill" id="spPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="canvas-box"><canvas id="spCanvas" width="760" height="300"></canvas></div>
          <div class="hint" style="margin-top:6px">蓝色 = 同屏怪物数，橙色 = 视野外排队等待入场的怪物数，虚线 = 同屏上限，竖线 = 玩家 AOE 开始时刻。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">逐秒明细 <small>PER SECOND</small><span class="ph-r"><button class="btn xs ghost" id="spCsv">导出 CSV</button><button class="btn xs ghost" id="spJson">导出 JSON</button></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:270px;border:none;border-radius:0">
          <table class="tbl"><thead><tr><th class="num">秒</th><th class="num">同屏</th><th class="num">视野外排队</th><th class="num">累计到达</th><th class="num">累计击杀</th><th class="num">刷新被挡</th><th>阶段</th></tr></thead><tbody id="spBody"></tbody></table>
        </div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">模拟结果 <small>RESULT</small></div>
        <div class="tpanel-b"><div class="stat-row" id="spStats"></div><div id="spVerdict" style="margin-top:8px"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">刷新规则参数 <small>SPAWN RULES</small><span class="ph-r"><button class="btn xs ghost" id="spDemo">恢复示例</button></span></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>刷怪间隔 <em>秒 / 次</em></span><input type="number" id="spInterval" value="2.5" min="0.1" step="0.1"></label>
            <label class="f"><span>同屏上限 <em>视野内最多几只</em></span><input type="number" id="spMaxAlive" value="2" min="0" step="1"></label>
            <label class="f"><span>基础击杀耗时 <em>秒 / 只</em></span><input type="number" id="spKill" value="6" min="0.1" step="0.1"></label>
            <label class="f"><span>模拟时长 <em>秒</em></span><input type="number" id="spDuration" value="120" min="5" max="3600" step="5"></label>
          </div>
          <label class="chk" style="margin-top:8px"><input type="checkbox" id="spOffscreen" checked>仅在视野外刷新（走到玩家附近才计入同屏）</label>
          <div class="g2" style="margin-top:6px">
            <label class="f"><span>视野外入屏延迟 <em>秒</em></span><input type="number" id="spEnterDelay" value="2" min="0" step="0.1"></label>
            <label class="f"><span>视野外待机上限 <em>只</em></span><input type="number" id="spOffscreenCap" value="6" min="0" step="1"></label>
          </div>
          <label class="chk" style="margin-top:8px"><input type="checkbox" id="spAoeOn" checked>启用 AOE 阶段（到点后击杀变快）</label>
          <div class="g2" style="margin-top:6px">
            <label class="f"><span>AOE 开始时间 <em>秒</em></span><input type="number" id="spAoeStart" value="30" min="0" step="1"></label>
            <label class="f"><span>AOE 阶段击杀耗时 <em>秒 / 只</em></span><input type="number" id="spAoeKill" value="1.2" min="0.1" step="0.1"></label>
          </div>
          <div class="hint" style="margin-top:7px">适合检查“同屏最多 2 只 + 只在视线外刷新”这类规则在不同击杀速度下的真实压力：刷新间隔越短，同屏上限越容易长期打满，玩家 AOE 开始后压力会明显下降。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">模拟规则 <small>HOW IT WORKS</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">每次刷新尝试都受同屏上限约束，而不是“想刷就刷”</p>
          <ul>
            <li>每到一个刷新间隔就尝试刷 1 只：视野内已满同屏上限就记为“刷新被挡”。</li>
            <li>勾选“视野外刷新”时，刷出的怪先进入视野外队列，经过入屏延迟且视野内有空位才走进来；没勾选则立刻出现在视野内。</li>
            <li>每只怪按击杀耗时被击杀；AOE 开始后，已在场的怪剩余时间会缩短到 AOE 击杀耗时，新刷出的怪也按 AOE 耗时击杀。</li>
            <li>稳态数量取最后 25% 时段的同屏数量平均值；模拟步长 0.25 秒，按秒汇总展示。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  var last = null;
  function val(id, min, max) { var v = parseFloat($n(id).value); if (!isFinite(v)) v = DEFAULTS[id]; if (min !== undefined) v = Math.max(min, v); if (max !== undefined) v = Math.min(max, v); return v; }
  function simulate() {
    var p = {
      interval: val('spInterval', 0.1), maxAlive: Math.round(val('spMaxAlive', 0)), enterDelay: val('spEnterDelay', 0), offscreenCap: Math.round(val('spOffscreenCap', 0)),
      killTime: val('spKill', 0.1), duration: Math.round(val('spDuration', 5, 3600)), offscreen: $n('spOffscreen').checked,
      aoeOn: $n('spAoeOn').checked, aoeStart: val('spAoeStart', 0), aoeKill: val('spAoeKill', 0.1)
    };
    var dt = 0.25, steps = Math.round(p.duration / dt), visible = [], queue = [], nextSpawn = p.interval, aoeDone = false;
    var attempts = 0, arrivals = 0, blocked = 0, kills = 0, peakVisible = 0, peakQueue = 0, sec = [], sumVisible = 0, samples = 0;
    for (var k = 1; k <= steps; k++) {
      var t = k * dt;
      var inAoe = p.aoeOn && t >= p.aoeStart - 1e-9;
      if (inAoe && !aoeDone) { aoeDone = true; visible.forEach(function (m) { m.remain = Math.min(m.remain, p.aoeKill); }); }
      // decay / kill
      for (var i = visible.length - 1; i >= 0; i--) {
        visible[i].remain -= dt;
        if (visible[i].remain <= 1e-9) { visible.splice(i, 1); kills++; }
      }
      // promote queued offscreen mobs
      while (queue.length && queue[0].ready <= t + 1e-9 && visible.length < p.maxAlive) {
        var m = queue.shift(); m.remain = Math.min(m.remain, p.aoeOn && t >= p.aoeStart ? p.aoeKill : m.maxRemain || p.killTime);
        visible.push(m);
      }
      // spawn attempt
      if (t >= nextSpawn - 1e-9) {
        nextSpawn += p.interval;
        // if interval < dt, catch up multiple attempts
        var guard = 0;
        while (t >= nextSpawn - p.interval - 1e-9 + 0 - 1e-9 && guard++ < 200) { /* handled below */ break; }
        attempts++;
        var canSpawn = visible.length < p.maxAlive && (!p.offscreen || queue.length < p.offscreenCap);
        if (canSpawn) {
          arrivals++;
          var kt = inAoe ? p.aoeKill : p.killTime;
          if (p.offscreen) queue.push({ ready: t + p.enterDelay, remain: kt, maxRemain: kt });
          else visible.push({ remain: kt, maxRemain: kt });
        } else blocked++;
      }
      // handle sub-interval spawning when interval < step dt: attempt after spawn while nextSpawn <= t
      var g2 = 0;
      while (nextSpawn <= t + 1e-9 && g2++ < 400) {
        var nst = nextSpawn; nextSpawn += p.interval; attempts++;
        var ok = visible.length < p.maxAlive && (!p.offscreen || queue.length < p.offscreenCap);
        if (ok) {
          arrivals++;
          var kt2 = inAoe ? p.aoeKill : p.killTime;
          if (p.offscreen) queue.push({ ready: nst + p.enterDelay, remain: kt2, maxRemain: kt2 });
          else visible.push({ remain: kt2, maxRemain: kt2 });
        } else blocked++;
      }
      peakVisible = Math.max(peakVisible, visible.length); peakQueue = Math.max(peakQueue, queue.length);
      sumVisible += visible.length; samples++;
      if (k % 4 === 0) {
        sec.push({ t: Math.round(t), visible: visible.length, queue: queue.length, arrivals: arrivals, kills: kills, blocked: blocked, phase: (p.aoeOn && t >= p.aoeStart) ? 'AOE' : '常规', sumVisible: visible.length });
      }
    }
    var steadyFrom = Math.floor(sec.length * 0.75), steadyArr = sec.slice(steadyFrom), steadyAvg = steadyArr.length ? steadyArr.reduce(function (s, x) { return s + x.visible; }, 0) / steadyArr.length : 0;
    var avgVisible = samples ? sumVisible / samples : 0;
    var perMin = p.duration > 0 ? arrivals / (p.duration / 60) : 0;
    var blockedPct = attempts ? blocked / attempts * 100 : 0;
    return { p: p, attempts: attempts, arrivals: arrivals, blocked: blocked, blockedPct: blockedPct, kills: kills, peakVisible: peakVisible, peakQueue: peakQueue, avgVisible: avgVisible, steadyAvg: steadyAvg, perMin: perMin, demandPerMin: 60 / p.interval, sec: sec };
  }
  function run() {
    var r = simulate(); last = r;
    $n('spPill').textContent = r.arrivals + ' 只到达 · 稳态 ' + r.steadyAvg.toFixed(1) + ' 只同屏';
    $n('spStats').innerHTML =
      '<div class="stat"><b>' + r.perMin.toFixed(1) + '</b><span>每分钟实际到达（需求 ' + r.demandPerMin.toFixed(1) + '）</span></div>' +
      '<div class="stat"><b>' + r.steadyAvg.toFixed(1) + ' / ' + r.p.maxAlive + '</b><span>稳态同屏 / 上限</span></div>' +
      '<div class="stat"><b>' + r.peakVisible + '</b><span>同屏峰值</span></div>' +
      '<div class="stat"><b>' + r.blockedPct.toFixed(0) + '%</b><span>刷新被挡比例（' + r.blocked + ' / ' + r.attempts + '）</span></div>';
    var fill = r.p.maxAlive ? r.steadyAvg / r.p.maxAlive : 0, vTxt, vCls;
    if (r.peakVisible === 0) { vTxt = '没有任何怪物到达：检查刷怪间隔、同屏上限或视野外待机上限（是否被设为 0）。'; vCls = 'err'; }
    else if (r.steadyAvg >= r.p.maxAlive - 0.05) { vTxt = '同屏长期打满上限：刷新间隔 ' + r.p.interval + ' 秒、击杀耗时 ' + r.p.killTime + ' 秒，玩家几乎一直在清场。' + (r.p.aoeOn ? 'AOE 开始后稳态为 ' + (r.sec.filter(function (s) { return s.phase === 'AOE'; }).slice(-8).reduce(function (a, s, _, arr) { return a + s.visible / arr.length; }, 0)).toFixed(1) + ' 只。' : '可考虑缩短刷新间隔或降低同屏上限。'); vCls = 'warn'; }
    else if (r.blockedPct >= 15) { vTxt = '刷新被挡 ' + r.blockedPct.toFixed(0) + '%：同屏上限在限制实际到达量，稳态约 ' + r.steadyAvg.toFixed(1) + ' 只；若想更热闹，需要提高上限或加快击杀。'; vCls = 'ok'; }
    else { vTxt = '刷新几乎不被挡：到达量接近刷新间隔决定的需求（每分钟 ' + r.perMin.toFixed(1) + ' 只），同屏维持在约 ' + r.steadyAvg.toFixed(1) + ' 只，压力平稳。'; vCls = 'ok'; }
    $n('spVerdict').innerHTML = '<div class="tnote ' + (vCls === 'ok' ? 'ok' : vCls === 'err' ? 'err' : '') + '"><b>结论：</b>' + GK.esc(vTxt) + '</div>';
    $n('spBody').innerHTML = r.sec.map(function (s) {
      return '<tr' + (s.phase === 'AOE' && s.t === r.p.aoeStart ? '' : '') + '><td class="num mono">' + s.t + '</td><td class="num mono"><b>' + s.visible + '</b></td><td class="num mono">' + s.queue + '</td><td class="num mono">' + s.arrivals + '</td><td class="num mono">' + s.kills + '</td><td class="num mono">' + s.blocked + '</td><td>' + (s.phase === 'AOE' ? '<span class="pill ok" style="font-size:10px">AOE 阶段</span>' : '<span class="pill" style="font-size:10px">常规</span>') + '</td></tr>';
    }).join('');
    draw(r);
    ctx.touchState({ undo: false });
  }
  function draw(r) {
    var cv = $n('spCanvas'), c2 = cv.getContext('2d'), cs = getComputedStyle(document.documentElement), W = 760, H = 300;
    var col = { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', line: cs.getPropertyValue('--line2').trim() || '#94a3b8', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0', red: '#c0392b', green: '#248e47' };
    cv.width = W; cv.height = H; c2.clearRect(0, 0, W, H); c2.fillStyle = col.card; c2.fillRect(0, 0, W, H);
    var sec = r.sec; if (!sec.length) return;
    var L = 40, R = W - 18, T = 34, B = H - 34;
    var maxY = Math.max(r.p.maxAlive, r.peakVisible, r.peakQueue, 2) + 1;
    for (var g = 0; g <= 4; g++) {
      var yy = B - (B - T) * g / 4;
      c2.strokeStyle = 'rgba(128,140,160,.2)'; c2.lineWidth = 1; c2.beginPath(); c2.moveTo(L, yy + .5); c2.lineTo(R, yy + .5); c2.stroke();
      c2.fillStyle = col.sub; c2.font = '10px Consolas,monospace'; c2.textAlign = 'right'; c2.fillText(String(Math.round(maxY * g / 4)), L - 5, yy + 3); c2.textAlign = 'left';
    }
    var maxT = sec[sec.length - 1].t || 1, xOf = function (t) { return L + (R - L) * (t - 1) / Math.max(1, maxT - 1); }, yOf = function (v) { return B - (B - T) * v / maxY; };
    // x labels
    var xt = Math.max(1, Math.ceil(maxT / 8));
    for (var tx = 0; tx <= maxT; tx += xt) { var xx = xOf(Math.max(1, tx)); c2.fillStyle = col.sub; c2.font = '10px Consolas,monospace'; c2.textAlign = 'center'; c2.fillText(tx + 's', xx, B + 15); c2.textAlign = 'left'; }
    // maxAlive dashed line
    if (r.p.maxAlive > 0) {
      var ya = yOf(r.p.maxAlive);
      c2.strokeStyle = col.red; c2.lineWidth = 1.2; c2.setLineDash([5, 4]); c2.beginPath(); c2.moveTo(L, ya); c2.lineTo(R, ya); c2.stroke(); c2.setLineDash([]);
      c2.fillStyle = col.red; c2.font = '10px "Microsoft YaHei UI",sans-serif'; c2.fillText('同屏上限 ' + r.p.maxAlive, L + 6, ya - 5);
    }
    // AOE marker
    if (r.p.aoeOn && r.p.aoeStart <= maxT && r.p.aoeStart >= 0) {
      var xa = xOf(Math.max(1, r.p.aoeStart));
      c2.strokeStyle = col.accent; c2.lineWidth = 1.4; c2.setLineDash([3, 3]); c2.beginPath(); c2.moveTo(xa, T - 8); c2.lineTo(xa, B); c2.stroke(); c2.setLineDash([]);
      c2.fillStyle = col.accent; c2.font = '700 10.5px "Microsoft YaHei UI",sans-serif'; c2.textAlign = 'center'; c2.fillText('AOE 开始 ' + r.p.aoeStart + 's', Math.max(L + 50, Math.min(R - 50, xa)), T - 12); c2.textAlign = 'left';
    }
    // series
    function line(key, color, fill) {
      c2.beginPath(); sec.forEach(function (s, i) { var x = xOf(s.t), y = yOf(s[key]); if (i === 0) c2.moveTo(x, y); else c2.lineTo(x, y); });
      if (fill) { c2.lineTo(xOf(sec[sec.length - 1].t), B); c2.lineTo(xOf(sec[0].t), B); c2.closePath(); c2.fillStyle = fill; c2.fill(); }
      c2.beginPath(); sec.forEach(function (s, i) { var x = xOf(s.t), y = yOf(s[key]); if (i === 0) c2.moveTo(x, y); else c2.lineTo(x, y); });
      c2.strokeStyle = color; c2.lineWidth = 2; c2.stroke();
    }
    line('queue', '#b45309', null);
    line('visible', col.blue, 'rgba(42,111,208,.12)');
    // legend
    c2.font = '10.5px "Microsoft YaHei UI",sans-serif'; c2.fillStyle = col.sub;
    var lx = 14, ly = 14;
    c2.fillStyle = col.blue; c2.fillRect(lx, ly - 8, 12, 3); c2.fillStyle = col.sub; c2.fillText('同屏怪物数', lx + 17, ly - 2);
    c2.fillStyle = '#b45309'; c2.fillRect(lx + 100, ly - 8, 12, 3); c2.fillStyle = col.sub; c2.fillText('视野外排队', lx + 117, ly - 2);
    c2.fillStyle = col.red; c2.fillRect(lx + 200, ly - 8, 12, 2); c2.fillStyle = col.sub; c2.fillText('同屏上限', lx + 217, ly - 2);
  }
  function summary() {
    if (!last) return '';
    var r = last, p = r.p;
    return ['刷怪压力模拟', '间隔=' + p.interval + 's 同屏上限=' + p.maxAlive + ' 视野外刷新=' + (p.offscreen ? '是（延迟 ' + p.enterDelay + 's，待机上限 ' + p.offscreenCap + '）' : '否') + ' 击杀=' + p.killTime + 's 时长=' + p.duration + 's' + (p.aoeOn ? ' AOE=' + p.aoeStart + 's 起 ' + p.aoeKill + 's/只' : ' 无AOE'),
      '刷新尝试 ' + r.attempts + ' 次，实际到达 ' + r.arrivals + ' 只（每分钟 ' + r.perMin.toFixed(1) + '），被挡 ' + r.blocked + ' 次（' + r.blockedPct.toFixed(1) + '%），击杀 ' + r.kills + ' 只',
      '平均同屏 ' + r.avgVisible.toFixed(2) + '，稳态 ' + r.steadyAvg.toFixed(2) + '，峰值 ' + r.peakVisible + '，视野外队列峰值 ' + r.peakQueue].join('\n');
  }
  Object.keys(DEFAULTS).forEach(function (id) { $n(id).addEventListener('input', GK.debounce(run, 180)); });
  ['spOffscreen', 'spAoeOn'].forEach(function (id) { $n(id).addEventListener('change', run); });
  $n('spDemo').addEventListener('click', function () { Object.keys(DEFAULTS).forEach(function (k) { $n(k).value = DEFAULTS[k]; }); $n('spOffscreen').checked = true; $n('spAoeOn').checked = true; run(); GK.toast('已恢复示例参数'); });
  $n('spCsv').addEventListener('click', function () {
    var rows = [['秒', '同屏', '视野外排队', '累计到达', '累计击杀', '刷新被挡', '阶段']];
    last.sec.forEach(function (s) { rows.push([s.t, s.visible, s.queue, s.arrivals, s.kills, s.blocked, s.phase]); });
    GK.download('spawn-sim.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  });
  $n('spJson').addEventListener('click', function () {
    GK.download('spawn-sim.json', JSON.stringify({ format: 'dev-toolbox.spawn-sim', generatedAt: new Date().toISOString(), params: last.p, summary: { attempts: last.attempts, arrivals: last.arrivals, blocked: last.blocked, blockedPct: last.blockedPct, kills: last.kills, perMinute: last.perMin, demandPerMinute: last.demandPerMin, avgVisible: last.avgVisible, steadyAvgVisible: last.steadyAvg, peakVisible: last.peakVisible, peakQueue: last.peakQueue }, series: last.sec.map(function (s) { return { t: s.t, visible: s.visible, queue: s.queue, arrivals: s.arrivals, kills: s.kills, blocked: s.blocked, phase: s.phase }; }) }, null, 2), 'application/json;charset=utf-8');
  });
  ctx.registerState({
    full: true,
    get: function () { return { f: Object.keys(DEFAULTS).map(function (k) { return [k, $n(k).value]; }), off: $n('spOffscreen').checked, aoe: $n('spAoeOn').checked }; },
    set: function (v) { if (!v) return; (v.f || []).forEach(function (kv) { if ($n(kv[0])) $n(kv[0]).value = kv[1]; }); if (typeof v.off === 'boolean') $n('spOffscreen').checked = v.off; if (typeof v.aoe === 'boolean') $n('spAoeOn').checked = v.aoe; run(); }
  });
  run();
  ctx.onTheme(function () { if (last) draw(last); });
  root.__sp = { simulate: simulate, get: function () { return last; } };
});