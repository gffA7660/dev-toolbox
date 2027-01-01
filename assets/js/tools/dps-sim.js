/* 多技能循环 DPS 模拟：优先级循环、冷却、施放耗时、GCD、DOT 刷新、法力 */
GK.registerTool('dps-sim', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var sim = null;
  var DEFAULT_TABLE = '普通攻击,120,0,0.6,0,0,0,0\n烈焰斩,420,6,0.8,0,0,2,15\n毒刃,80,0,0.5,8,45,0,5\n大招,1200,25,1.5,0,0,10,40';
  var COLORS = ['#4fa3d8', '#e0a04d', '#4fb58a', '#9b7be0', '#e07b9b', '#c4a35a', '#5ac8c8', '#d86e6e'];
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">技能循环配置 <small>ROTATION DPS SIMULATOR</small><span class="ph-r"><span class="pill acc" id="dpPill">等待模拟</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:120px;margin:0"><span>战斗时长 <em>秒</em></span><input type="number" id="dpDur" min="1" max="3600" step="1" value="30"></label>
        <label class="f" style="width:120px;margin:0"><span>公共冷却 GCD <em>秒</em></span><input type="number" id="dpGcd" min="0" max="10" step="0.05" value="0.5"></label>
        <label class="chk" style="margin-bottom:5px"><input type="checkbox" id="dpManaOn"><span>启用蓝量限制</span></label>
        <label class="f" style="width:110px;margin:0"><span>法力上限</span><input type="number" id="dpManaMax" min="0" step="10" value="300"></label>
        <label class="f" style="width:110px;margin:0"><span>初始法力</span><input type="number" id="dpManaInit" min="0" step="10" value="300"></label>
        <label class="f" style="width:120px;margin:0"><span>每秒回蓝</span><input type="number" id="dpRegen" min="0" step="0.5" value="8"></label>
        <button class="btn sm primary" id="dpRun">开始模拟</button>
        <button class="btn sm ghost" id="dpReset">恢复默认表</button>
        <button class="btn sm ghost" id="dpCsv">导出 CSV</button>
      </div>
      <label class="f" style="margin-top:10px"><span>技能表 <em>每行：名称,直接伤害,冷却秒,施放秒,持续秒,持续每秒伤害(DOT),初始冷却秒,法力消耗；从上到下为施放优先级</em></span>
        <textarea id="dpTable" class="mono" rows="5" spellcheck="false">${DEFAULT_TABLE}</textarea></label>
      <div class="hint" style="margin-top:6px">循环规则：每次空闲时，从表顶往下找第一个“冷却完毕且蓝量足够”的技能施放；施放占用 max(施放耗时, GCD)，冷却从施放瞬间开始计时。DOT 在同一技能再次施放时刷新（旧 DOT 提前结算到刷新瞬间）。直接伤害记为施放瞬间命中。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">模拟结果 <small>SUMMARY</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="dpTotal">—</b><span>总伤害</span></div>
            <div class="stat"><b id="dpDps">—</b><span>平均 DPS</span></div>
            <div class="stat"><b id="dpCasts">—</b><span>施放总次数</span></div>
            <div class="stat"><b id="dpIdle">—</b><span>空转时间</span></div>
          </div>
          <div class="out" id="dpOut" style="margin-top:10px;font-size:12px;line-height:1.8">点“开始模拟”生成结果。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">每秒伤害构成 <small>DAMAGE TIMELINE</small><span class="ph-r"><span class="pill" id="dpTimePill">—</span></span></div>
        <div class="tpanel-b"><canvas id="dpChart" style="width:100%;height:240px;display:block"></canvas><div id="dpLegend" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:7px;font-size:11px;color:var(--sub)"></div><div class="hint" id="dpChartHint" style="margin-top:5px">每根柱子是一个时间分段内的伤害（直接伤害实色 + DOT 按上半透明叠加），悬停看数值。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">各技能占比 <small>BY SKILL</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>技能</th><th class="num">总伤害</th><th class="num">占比</th><th class="num">施放次数</th><th class="num">每次平均</th><th class="num">DPS 贡献</th><th class="num">直接 / DOT</th></tr></thead><tbody id="dpBody"><tr><td colspan="7" style="color:var(--dim)">运行后显示</td></tr></tbody></table></div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">施放日志 <small>CAST LOG · 前 200 条</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:560px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>#</th><th class="num">时间 s</th><th>技能</th><th class="num">直接伤害</th><th class="num">施放耗时</th><th class="num">法力变化</th></tr></thead><tbody id="dpLog"><tr><td colspan="6" style="color:var(--dim)">运行后显示</td></tr></tbody></table></div></div>
      </div>
    </div>
  </div>`;

  function parseTable() {
    var rows = [], lines = $('#dpTable').value.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
      var p = line.split(/[,\t]/).map(function (x) { return x.trim(); });
      if (p.length < 7) throw new Error('第 ' + (i + 1) + ' 行至少需要 7 列：名称,直接伤害,冷却,施放耗时,持续秒,持续每秒伤害,初始冷却（第 8 列法力消耗可选）');
      var name = p[0] || ('技能' + (i + 1)), nums = p.slice(1, 8).map(parseFloat), manaCost = p[8] === undefined || p[8] === '' ? 0 : parseFloat(p[8]);
      if (!nums.every(function (v) { return isFinite(v) && v >= 0; })) throw new Error('第 ' + (i + 1) + ' 行有无效或负数');
      if (!isFinite(manaCost) || manaCost < 0) throw new Error('第 ' + (i + 1) + ' 行法力消耗无效');
      if (nums[2] <= 0) throw new Error('第 ' + (i + 1) + ' 行施放耗时必须大于 0（否则循环会无限快）');
      rows.push({ name: name, dmg: nums[0], cd: nums[1], cast: nums[2], dotDur: nums[3], dotDps: nums[4], initCd: nums[5], manaCost: manaCost, idx: rows.length, dotOpen: null, color: COLORS[rows.length % COLORS.length], casts: 0, direct: 0, dotDmg: 0, dotSlices: [] });
    }
    if (!rows.length) throw new Error('技能表为空');
    return rows;
  }
  function run() {
    var skills, dur, gcd, manaOn, manaMax, mana, regen;
    try {
      skills = parseTable(); dur = Math.max(1, Math.min(3600, parseFloat($('#dpDur').value) || 30)); gcd = Math.max(0, parseFloat($('#dpGcd').value) || 0);
      manaOn = $('#dpManaOn').checked; manaMax = Math.max(0, parseFloat($('#dpManaMax').value) || 0); mana = Math.max(0, Math.min(manaMax, parseFloat($('#dpManaInit').value) || 0)); regen = Math.max(0, parseFloat($('#dpRegen').value) || 0);
    } catch (e) { GK.toast(e.message, 'err'); return; }
    if (!(dur > 0)) { GK.toast('战斗时长必须大于 0', 'err'); return; }
    var readyAt = skills.map(function (s) { return s.initCd; });
    var t = 0, freeAt = 0, log = [], idle = 0, noManaSkip = 0, manaBlocked = 0, guard = 0, maxLoops = 200000, manaT = 0;
    function advanceMana(toT) { if (manaOn && regen > 0 && toT > manaT) { mana = Math.min(manaMax, mana + regen * (toT - manaT)); } if (toT > manaT) manaT = toT; }
    function closeDot(s, endT) { if (s.dotOpen) { var e = Math.min(endT, dur); if (e > s.dotOpen.start) { var dmg = (e - s.dotOpen.start) * s.dotOpen.dps; s.dotDmg += dmg; s.dotSlices.push({ start: s.dotOpen.start, end: e, dmg: dmg }); } s.dotOpen = null; } }
    while (t < dur - 1e-9 && ++guard < maxLoops) {
      var castAt = Math.max(t, freeAt);
      advanceMana(castAt);
      if (castAt > t) t = castAt;
      if (t >= dur - 1e-9) break;
      var pick = -1;
      for (var i = 0; i < skills.length; i++) {
        if (readyAt[i] <= t + 1e-9) { if (!manaOn || mana >= skills[i].manaCost - 1e-9) { pick = i; break; } else { noManaSkip++; } }
      }
      if (pick < 0) {
        // 推演下一个可能的事件：冷却好了，或蓝攒够
        var nxt = Infinity;
        for (var j = 0; j < skills.length; j++) {
          var cand = readyAt[j];
          if (manaOn && mana < skills[j].manaCost - 1e-9) { if (regen <= 1e-9) continue; cand = Math.max(cand, t + (skills[j].manaCost - mana) / regen); }
          if (cand < nxt) nxt = cand;
        }
        if (!isFinite(nxt) || nxt >= dur) { idle += Math.max(0, dur - t); break; }
        if (nxt > t) idle += nxt - t;
        advanceMana(nxt); t = nxt; continue;
      }
      var sk = skills[pick], beforeMana = mana;
      if (manaOn) { mana -= sk.manaCost; if (mana < 0) mana = 0; }
      sk.casts++; sk.direct += sk.dmg;
      if (sk.dotDur > 0 && sk.dotDps > 0) { closeDot(sk, t); sk.dotOpen = { start: t, dps: sk.dotDps }; }
      log.push({ n: log.length + 1, t: t, name: sk.name, si: pick, dmg: sk.dmg, cast: sk.cast, manaBefore: beforeMana, manaAfter: mana, color: sk.color });
      readyAt[pick] = t + sk.cd;
      freeAt = t + Math.max(sk.cast, gcd);
      t += 1e-9;
    }
    var truncated = guard >= maxLoops;
    skills.forEach(function (s) { closeDot(s, dur); });
    var totalDirect = 0, totalDot = 0, totalCasts = 0;
    skills.forEach(function (s) { totalDirect += s.direct; totalDot += s.dotDmg; totalCasts += s.casts; });
    var total = totalDirect + totalDot;
    // 时间分桶
    var bins = Math.max(8, Math.min(60, Math.round(dur)));
    if (dur > 60) bins = 60; var bw = dur / bins;
    var binData = []; for (var b = 0; b < bins; b++) binData.push({ direct: new Array(skills.length).fill(0), dot: new Array(skills.length).fill(0), total: 0 });
    log.forEach(function (c) {
      var bi = Math.min(bins - 1, Math.max(0, Math.floor(c.t / bw)));
      binData[bi].direct[c.si] += c.dmg; binData[bi].total += c.dmg;
    });
    skills.forEach(function (s, si) {
      s.dotSlices.forEach(function (sl) {
        for (var b = 0; b < bins; b++) {
          var a = Math.max(sl.start, b * bw), e = Math.min(sl.end, (b + 1) * bw); if (e > a) { var d = (e - a) * s.dotDps; binData[b].dot[si] += d; binData[b].total += d; }
        }
      });
    });
    sim = { skills: skills, dur: dur, gcd: gcd, manaOn: manaOn, manaMax: manaMax, mana: mana, regen: regen, total: total, totalDirect: totalDirect, totalDot: totalDot, totalCasts: totalCasts, idle: idle, log: log, bins: binData, bw: bw, truncated: truncated, noManaSkip: noManaSkip };
    render();
  }
  function render() {
    if (!sim) return; var S = sim, skills = S.skills;
    $('#dpPill').textContent = S.dur + ' 秒 · ' + S.totalCasts + ' 次施放';
    $('#dpTotal').textContent = GK.fmt(S.total, 0); $('#dpDps').textContent = GK.fmt(S.total / S.dur, 1); $('#dpCasts').textContent = S.totalCasts; $('#dpIdle').textContent = S.idle.toFixed(2) + ' s';
    var top = skills.slice().sort(function (a, b) { return (b.direct + b.dotDmg) - (a.direct + a.dotDmg); })[0];
    $('#dpOut').innerHTML = '直接伤害 <b>' + GK.fmt(S.totalDirect, 0) + '</b>（' + (S.total ? S.totalDirect / S.total * 100 : 0).toFixed(1) + '%），DOT 伤害 <b>' + GK.fmt(S.totalDot, 0) + '</b>（' + (S.total ? S.totalDot / S.total * 100 : 0).toFixed(1) + '%）。最高伤害技能：<b>' + GK.esc(top.name) + '</b>。<br>' + (S.manaOn ? (S.regen > 0 ? '法力持续回复 ' + S.regen + '/s，' : '注意：回蓝为 0，') + '结束时剩余法力 <b>' + S.mana.toFixed(1) + '</b>' + (S.manaBlocked || S.noManaSkip > 0 ? '；循环中有因蓝不够而跳过的技能或等待' : '') + '。' : '未启用蓝量限制，技能只要冷却好就会施放。') + (S.truncated ? '<br><b style="color:#e0a04d">已达到 200000 次循环上限，结果按截断时刻统计。</b>' : '') + '<br>把高伤害技能放上面会优先施放；把冷却刚好卡在 GCD 上的技能组合起来，空转越少 DPS 越高。';
    // 占比表
    $('#dpBody').innerHTML = skills.map(function (s, i) {
      var tot = s.direct + s.dotDmg;
      return '<tr><td><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + s.color + ';margin-right:5px"></i><b>' + GK.esc(s.name) + '</b><small style="color:var(--dim)"> #' + (i + 1) + '</small></td><td class="num">' + GK.fmt(tot, 0) + '</td><td class="num">' + (S.total ? (tot / S.total * 100).toFixed(1) : '0.0') + '%</td><td class="num">' + s.casts + '</td><td class="num">' + (s.casts ? GK.fmt(tot / s.casts, 0) : '—') + '</td><td class="num">' + (tot / S.dur).toFixed(1) + '</td><td class="num">' + GK.fmt(s.direct, 0) + ' / ' + GK.fmt(s.dotDmg, 0) + '</td></tr>';
    }).join('');
    // 日志
    var maxLog = Math.min(S.log.length, 200);
    $('#dpLog').innerHTML = S.log.slice(0, maxLog).map(function (c) {
      return '<tr><td>' + c.n + '</td><td class="num mono">' + c.t.toFixed(2) + '</td><td><i style="display:inline-block;width:7px;height:7px;border-radius:2px;background:' + c.color + ';margin-right:5px"></i>' + GK.esc(c.name) + '</td><td class="num">' + GK.fmt(c.dmg, 0) + '</td><td class="num">' + c.cast + 's</td><td class="num mono">' + (S.manaOn ? c.manaBefore.toFixed(0) + ' → ' + c.manaAfter.toFixed(0) : '—') + '</td></tr>';
    }).join('') + (S.log.length > maxLog ? '<tr><td colspan="6" style="color:var(--dim)">日志只显示前 200 条，共 ' + S.log.length + ' 条</td></tr>' : '');
    $('#dpLegend').innerHTML = skills.map(function (s) { return '<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + s.color + ';margin-right:4px"></i>' + GK.esc(s.name) + '</span>'; }).join('');
    $('#dpTimePill').textContent = '每柱 ' + S.bw.toFixed(2) + ' 秒';
    drawChart();
    var peak = S.bins.reduce(function (a, b) { return b.total > a.total ? b : a; }, S.bins[0]);
    $('#dpChartHint').textContent = '每柱 ' + S.bw.toFixed(2) + ' 秒，共 ' + S.bins.length + ' 段；最高一段在第 ' + (S.bins.indexOf(peak) * S.bw).toFixed(1) + ' ~ ' + ((S.bins.indexOf(peak) + 1) * S.bw).toFixed(1) + ' 秒，造成 ' + GK.fmt(peak.total, 0) + ' 伤害。悬停柱子看直接 / DOT 明细。';
  }
  function drawChart() {
    var cv = $('#dpChart'), S = sim; if (!S) return;
    var w = cv.clientWidth || 500, h = cv.clientHeight || 240, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var padL = 46, padR = 10, padT = 10, padB = 24, pw = w - padL - padR, ph = h - padT - padB;
    var maxV = Math.max.apply(null, S.bins.map(function (b) { return b.total; })) || 1; maxV *= 1.08;
    var line = getComputedStyle(document.documentElement).getPropertyValue('--line').trim() || '#333';
    var sub = getComputedStyle(document.documentElement).getPropertyValue('--sub').trim() || '#888';
    g.strokeStyle = line; g.fillStyle = sub; g.font = '10px monospace';
    for (var i = 0; i <= 4; i++) { var y = padT + ph - ph * i / 4; g.beginPath(); g.moveTo(padL, y + .5); g.lineTo(w - padR, y + .5); g.stroke(); g.fillText(GK.fmt(maxV * i / 4, 0), 4, y + 3); }
    var bwPx = pw / S.bins.length, gap = Math.min(4, bwPx * 0.18), bwActual = Math.max(1, bwPx - gap);
    S.bins.forEach(function (b, bi) {
      var x = padL + bi * bwPx + gap / 2, yBase = padT + ph;
      var yCursor = yBase;
      b.direct.forEach(function (v, si) { if (v <= 0) return; var hh = v / maxV * ph; g.fillStyle = S.skills[si].color; g.fillRect(x, yCursor - hh, bwActual, hh); yCursor -= hh; });
      b.dot.forEach(function (v, si) { if (v <= 0) return; var hh = v / maxV * ph; g.globalAlpha = 0.45; g.fillStyle = S.skills[si].color; g.fillRect(x, yCursor - hh, bwActual, hh); g.globalAlpha = 1; yCursor -= hh; });
    });
    g.fillStyle = sub; g.fillText('0s', padL, h - 6); g.fillText(S.dur + 's', w - padR - 24, h - 6);
    if (S.idle > 0.01 && S.total === 0) g.fillText('没有技能被施放', padL + 8, padT + 16);
  }
  $('#dpRun').onclick = run;
  $('#dpReset').onclick = function () { $('#dpTable').value = DEFAULT_TABLE; $('#dpDur').value = 30; $('#dpGcd').value = 0.5; $('#dpManaOn').checked = false; $('#dpManaMax').value = 300; $('#dpManaInit').value = 300; $('#dpRegen').value = 8; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#dpCsv').onclick = function () {
    if (!sim) { GK.toast('先运行一次模拟', 'err'); return; }
    var S = sim, rows = [['技能', '优先级', '总伤害', '直接伤害', 'DOT伤害', '占比%', '施放次数', 'DPS贡献']];
    S.skills.forEach(function (s, i) { var tot = s.direct + s.dotDmg; rows.push([s.name, i + 1, tot.toFixed(2), s.direct.toFixed(2), s.dotDmg.toFixed(2), (S.total ? tot / S.total * 100 : 0).toFixed(2), s.casts, (tot / S.dur).toFixed(2)]); });
    rows.push([]); rows.push(['战斗时长', S.dur, '总伤害', S.total.toFixed(2), '平均DPS', (S.total / S.dur).toFixed(2), '空转秒', S.idle.toFixed(2)]);
    GK.download('dps-sim-' + S.dur + 's.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  };
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 300);
  ['#dpDur', '#dpGcd', '#dpManaOn', '#dpManaMax', '#dpManaInit', '#dpRegen', '#dpTable'].forEach(function (s) { $(s).addEventListener('input', deb); $(s).addEventListener('change', deb); });
  window.addEventListener('resize', GK.debounce(function () { if (sim) drawChart(); }, 200));
});