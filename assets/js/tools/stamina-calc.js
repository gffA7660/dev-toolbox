/* 体力 / 冷却恢复计算器：恢复间隔、自然回满、跨天 5 点刷新、活动截止多时区换算 */
GK.registerTool('stamina-calc', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var TZS = [
    { id: 'Asia/Shanghai', name: '北京（Asia/Shanghai）' },
    { id: 'Asia/Tokyo', name: '东京（Asia/Tokyo）' },
    { id: 'Asia/Singapore', name: '新加坡（Asia/Singapore）' },
    { id: 'Europe/London', name: '伦敦（Europe/London）' },
    { id: 'America/Los_Angeles', name: '洛杉矶（America/Los_Angeles）' },
    { id: 'America/New_York', name: '纽约（America/New_York）' },
    { id: 'UTC', name: 'UTC' }
  ];
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">计算结果 <small>SUMMARY</small><span class="ph-r"><span class="pill" id="stPill">—</span></span></div>
        <div class="tpanel-b"><div class="stat-row" id="stStats"></div><div id="stNotes" style="margin-top:8px"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">体力恢复时间线 <small>NEXT 24 HOURS</small></div>
        <div class="tpanel-b"><div class="canvas-box"><canvas id="stCanvas" width="760" height="230"></canvas></div>
          <div class="hint" style="margin-top:6px">橙色竖线是每日 5 点刷新（直接补满），蓝线是体力随时间恢复的曲线；未勾选“启用 5 点刷新”时曲线只按自然恢复增长到上限。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">分档到达时刻 <small>MILESTONES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0">
          <table class="tbl"><thead><tr><th class="num">目标体力</th><th class="num">还需恢复</th><th>自然到达时刻</th><th class="num">距现在</th><th>说明</th></tr></thead><tbody id="stTableBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">活动截止时间 · 多时区对照 <small>DEADLINE IN TIMEZONES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>时区</th><th>活动截止当地时间</th><th>距截止</th></tr></thead><tbody id="stTzBody"></tbody></table>
        </div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">体力与恢复参数 <small>STAMINA</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>体力上限</span><input type="number" id="stMax" value="120" min="1" step="1"></label>
            <label class="f"><span>当前体力</span><input type="number" id="stCur" value="30" min="0" step="1"></label>
            <label class="f"><span>恢复速度 <em>每多少分钟回 1 点</em></span><input type="number" id="stRate" value="6" min="0.1" step="0.1"></label>
            <label class="f"><span>每次玩法消耗 <em>点 / 次</em></span><input type="number" id="stCost" value="6" min="0.1" step="1"></label>
            <label class="f"><span>当前时间 <em>本机时间</em></span><input type="datetime-local" id="stNow"></label>
            <label class="f"><span>分档步长 <em>每多少点列一档</em></span><input type="number" id="stStep" value="20" min="1" step="1"></label>
            <label class="f"><span>每日刷新时刻 <em>小时，0–23，默认 5 点</em></span><input type="number" id="stReset" value="5" min="0" max="23" step="1"></label>
            <label class="f"><span>刷新方式</span><select id="stResetOn"><option value="1">每天 5 点刷新补满</option><option value="0">不启用每日刷新</option></select></label>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">活动截止 <small>EVENT DEADLINE</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>截止日期时间 <em>按下方时区填写</em></span><input type="datetime-local" id="stDl"></label>
            <label class="f"><span>该时间所在时区</span><select id="stTz"></select></label>
          </div>
          <div class="hint" id="stDlHint" style="margin-top:6px"></div>
          <div class="btn-group" style="margin-top:10px">
            <button class="btn sm" id="stUseNow">现在时间填入</button>
            <button class="btn sm ghost" id="stDemo">恢复示例</button>
            <button class="btn sm ghost" id="stCopy">复制摘要</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">计算口径 <small>FORMULA</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">把“多少分钟回 1 点”和“每天 5 点补满”放在同一条时间线上</p>
          <ul>
            <li>自然回满时刻 = 现在 +（上限 − 当前体力）× 恢复间隔；距回满 = 还需恢复的点数 × 间隔。</li>
            <li>如果自然回满晚于下一次 5 点刷新，那么实际会被刷新提前补满，表格会同时标出自然时刻和刷新时刻。</li>
            <li>截止时可用体力：截止早于下次刷新时按自然恢复向上取整到点；跨过 5 点刷新后直接补满。</li>
            <li>多时区对照：先把填写的截止时间按所选时区换算成绝对时刻，再显示到北京、东京、伦敦、洛杉矶等时区。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  var DEFAULT = { stMax: 120, stCur: 30, stRate: 6, stCost: 6, stStep: 20, stReset: 5 };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toInput(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtDur(ms) { if (!isFinite(ms)) return '—'; var neg = ms < 0; ms = Math.abs(ms); var m = Math.floor(ms / 60000), d = Math.floor(m / 1440); m %= 1440; var h = Math.floor(m / 60); m %= 60; var s = neg ? '已过 ' : ''; if (d) s += d + ' 天 '; return s + (h ? h + ' 小时 ' : '') + m + ' 分钟'; }
  function localParts(str) { var m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); return m ? { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5] } : null; }
  function tzOffsetMs(date, tz) {
    var dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var parts = {}; dtf.formatToParts(date).forEach(function (p) { if (p.type !== 'literal') parts[p.type] = p.value; });
    var asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    return asUTC - date.getTime();
  }
  function zonedToUtc(str, tz) {
    var p = localParts(str); if (!p) return null;
    var wall = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, 0), utc = wall;
    for (var i = 0; i < 3; i++) utc = wall - tzOffsetMs(new Date(utc), tz);
    return new Date(utc);
  }
  function fmtInTz(date, tz) {
    if (!date || isNaN(date.getTime())) return '—';
    var dtf = new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit' });
    var parts = {}; dtf.formatToParts(date).forEach(function (p) { if (p.type !== 'literal') parts[p.key || p.type] = p.value; });
    return parts.year + '-' + parts.month + '-' + parts.day + ' ' + (parts.weekday || '') + ' ' + parts.hour + ':' + parts.minute;
  }
  function fmtInTzShort(date, tz) {
    if (!date || isNaN(date.getTime())) return '—';
    var dtf = new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hourCycle: 'h23', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit' });
    var parts = {}; dtf.formatToParts(date).forEach(function (p) { if (p.type !== 'literal') parts[p.type] = p.value; });
    return parts.month + '-' + parts.day + ' ' + (parts.weekday || '') + ' ' + parts.hour + ':' + parts.minute;
  }
  function nextResetAfter(t, resetH) {
    var c = new Date(t.getFullYear(), t.getMonth(), t.getDate(), resetH, 0, 0, 0);
    if (c.getTime() <= t.getTime()) c = new Date(c.getTime() + 86400000);
    return c;
  }
  function compute() {
    var max = Math.max(1, parseFloat($n('stMax').value) || 120);
    var cur = Math.max(0, Math.min(max, parseFloat($n('stCur').value)));
    if (!isFinite(cur)) cur = 0;
    var rate = Math.max(0.1, parseFloat($n('stRate').value) || 6);
    var cost = Math.max(0.1, parseFloat($n('stCost').value) || 6);
    var step = Math.max(1, parseFloat($n('stStep').value) || 20);
    var resetH = Math.max(0, Math.min(23, Math.round(parseFloat($n('stReset').value))));
    if (!isFinite(resetH)) resetH = 5;
    var resetOn = $n('stResetOn').value === '1';
    var now = new Date($n('stNow').value || '');
    if (!isNaN(new Date($n('stNow').value || '').getTime()) === false) now = new Date(NaN);
    var errors = [];
    if (isNaN(now.getTime())) { errors.push('“当前时间”无法识别，请重新选择日期时间。'); now = new Date(); }
    var intervalMs = rate * 60000;
    var missing = Math.max(0, max - cur);
    var naturalFull = new Date(now.getTime() + missing * intervalMs);
    var nextReset = nextResetAfter(now, resetH);
    var resetNeeded = resetOn && missing > 0 && naturalFull.getTime() > nextReset.getTime();
    var actualFull = resetNeeded ? nextReset : naturalFull;
    var fullMs = actualFull.getTime() - now.getTime();
    // milestones
    var milestones = [], seen = {};
    for (var v = step; v < max; v += step) { if (v > cur) { milestones.push(v); seen[v] = 1; } }
    if (cur < max) milestones.push(max); else milestones.unshift(max);
    milestones = milestones.filter(function (v, i) { return milestones.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    var ms = milestones.map(function (v) {
      var need = Math.max(0, v - cur), t = new Date(now.getTime() + need * intervalMs);
      var crossed = resetOn && v < max && t.getTime() > nextReset.getTime();
      return { target: v, need: need, time: t, cross: crossed, actual: crossed ? nextReset : t, isMax: v === max };
    });
    // deadline
    var dlStr = $n('stDl').value, tz = $n('stTz').value || 'Asia/Shanghai', dlUtc = dlStr ? zonedToUtc(dlStr, tz) : null;
    var dl = { str: dlStr, tz: tz, utc: dlUtc, past: false, stamina: null, runs: 0, cross: false, msLeft: null };
    if (dlUtc && !isNaN(dlUtc.getTime())) {
      dl.msLeft = dlUtc.getTime() - now.getTime();
      if (dl.msLeft <= 0) { dl.past = true; dl.stamina = 0; dl.runs = 0; }
      else {
        var crossesReset = resetOn && dlUtc.getTime() >= nextReset.getTime();
        dl.cross = crossesReset;
        if (crossesReset) { dl.stamina = max; }
        else { var gain = Math.floor(dl.msLeft / intervalMs); dl.stamina = Math.min(max, cur + gain); }
        dl.runs = Math.floor(dl.stamina / cost + 1e-9);
      }
    }
    return { max: max, cur: cur, rate: rate, cost: cost, step: step, resetH: resetH, resetOn: resetOn, now: now, intervalMs: intervalMs, missing: missing, naturalFull: naturalFull, nextReset: nextReset, resetNeeded: resetNeeded, actualFull: actualFull, fullMs: fullMs, milestones: ms, deadline: dl, errors: errors };
  }
  function run() {
    var r = compute();
    var now = r.now;
    $n('stPill').textContent = r.cur + ' / ' + r.max + ' 体力 · 每 ' + r.rate + ' 分钟回 1';
    if (r.errors.length) $n('stNotes').innerHTML = '<div class="tnote err">' + r.errors.map(GK.esc).join('；') + '</div>';
    var dl = r.deadline;
    $n('stStats').innerHTML =
      '<div class="stat"><b>' + fmtLocal(r.actualFull).slice(5) + '</b><span>首次回满（' + (r.resetNeeded ? '5 点刷新补满' : '自然回满') + '）</span></div>' +
      '<div class="stat"><b>' + fmtDur(r.fullMs) + '</b><span>距首次回满</span></div>' +
      '<div class="stat"><b>' + (r.cur >= r.max ? '已满' : fmtLocal(r.naturalFull).slice(5)) + '</b><span>自然回满时刻（不靠刷新）</span></div>' +
      '<div class="stat"><b>' + (dl.utc ? (dl.past ? '已截止' : dl.stamina + ' 点 / ' + dl.runs + ' 次') : '未设置') + '</b><span>活动截止时可用体力' + (dl.utc ? '（每次 ' + r.cost + ' 点）' : '') + '</span></div>';
    var notes = [];
    if (r.cur >= r.max) notes.push({ t: 'ok', s: '当前体力已满，不需要恢复；消耗 ' + r.cost + ' 点后开始按每 ' + r.rate + ' 分钟 1 点回升。' });
    else if (r.resetNeeded) notes.push({ t: 'info', s: '按自然恢复要等到 ' + fmtLocal(r.naturalFull) + ' 才满，但 ' + fmtLocal(r.nextReset) + ' 是下一次 5 点刷新，会直接补满，提前 ' + fmtDur(r.naturalFull.getTime() - r.nextReset.getTime()) + '。' });
    else notes.push({ t: 'ok', s: '自然回满 ' + fmtLocal(r.naturalFull) + '，早于下一次 ' + r.resetH + ' 点刷新（' + fmtLocal(r.nextReset) + '）。' });
    if (r.missing > 0 && r.rate * r.missing > 24 * 60) notes.push({ t: 'warn', s: '自然回满超过 24 小时（需要 ' + fmtDur(r.missing * r.intervalMs) + '），实际主要靠每日刷新补满。' });
    if (dl.utc) {
      if (dl.past) notes.push({ t: 'warn', s: '活动已在 ' + fmtInTzShort(dl.utc, dl.tz) + '（所选时区）截止，当前时间已超过截止时间 ' + fmtDur(-dl.msLeft) + '。' });
      else if (dl.cross) notes.push({ t: 'info', s: '截止时间 ' + fmtInTzShort(dl.utc, dl.tz) + ' 跨过了 ' + fmtLocal(r.nextReset) + ' 的刷新：截止时体力为满 ' + r.max + ' 点，最多可打 ' + dl.runs + ' 次（每次消耗 ' + r.cost + ' 点）。' });
      else notes.push({ t: 'info', s: '截止前可自然恢复到 ' + dl.stamina + ' 点（恢复 ' + (dl.stamina - r.cur) + ' 点），按每次 ' + r.cost + ' 点可打 ' + dl.runs + ' 次。' });
    } else notes.push({ t: 'info', s: '还没有设置活动截止时间；填写后可以看截止时能攒多少体力、能打几次。' });
    notes = notes.concat(r.errors.map(function (e) { return { t: 'bad', s: e }; }));
    $n('stNotes').innerHTML = notes.map(function (n) { return '<div class="tnote ' + (n.t === 'ok' ? 'ok' : n.t === 'bad' ? 'err' : '') + '" style="margin-top:' + (n === notes[0] ? '0' : '6px') + '">' + GK.esc(n.s) + '</div>'; }).join('');
    $n('stTableBody').innerHTML = r.milestones.map(function (m) {
      var note = m.isMax ? (r.resetNeeded ? '自然回满晚于刷新，实际在 ' + fmtLocal(r.nextReset).slice(5) + ' 被刷新补满' : '体力回满') : (m.cross ? '会先跨过 ' + r.resetH + ' 点刷新，实际在 ' + fmtLocal(r.nextReset).slice(5) + ' 直接补满' : '正常到达');
      return '<tr><td class="num mono"><b>' + m.target + '</b></td><td class="num mono">' + m.need + '</td><td class="mono">' + fmtLocal(m.time) + '</td><td class="num mono">' + (m.cross || m.isMax && r.resetNeeded ? '约 ' + fmtDur(Math.max(0, r.nextReset.getTime() - now.getTime())) + '（刷新）' : fmtDur(Math.max(0, m.time.getTime() - now.getTime()))) + '</td><td style="font-size:11.5px;color:var(--sub)">' + GK.esc(note) + '</td></tr>';
    }).join('');
    // timezone table
    if (dl.utc) {
      $n('stDlHint').textContent = '填写的截止时间：' + fmtInTz(dl.utc, dl.tz) + '（' + dl.tz + '）';
      $n('stTzBody').innerHTML = TZS.map(function (z) {
        var diff = dl.utc.getTime() - now.getTime();
        return '<tr><td>' + z.name + (!z.id.includes('/') && z.name.indexOf(z.id) < 0 ? '（' + z.id + '）' : '') + '</td><td class="mono">' + fmtInTz(dl.utc, z.id) + '</td><td class="mono" style="font-size:11.5px">' + (diff <= 0 ? '已截止 ' + fmtDur(-diff) : '还剩 ' + fmtDur(diff)) + '</td></tr>';
      }).join('');
    } else {
      $n('stDlHint').textContent = '未填写截止时间，多时区对照为空。';
      $n('stTzBody').innerHTML = '<tr><td colspan="3" style="color:var(--dim)">填写活动截止时间后，这里会列出各时区的当地截止时刻。</td></tr>';
    }
    draw(r);
    ctx.touchState({ undo: false });
  }
  function draw(r) {
    var cv = $n('stCanvas'), c2 = cv.getContext('2d'), cs = getComputedStyle(document.documentElement), W = 760, H = 230;
    var col = { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0', green: '#248e47' };
    cv.width = W; cv.height = H; c2.clearRect(0, 0, W, H); c2.fillStyle = col.card; c2.fillRect(0, 0, W, H);
    var L = 44, R = W - 20, T = 26, B = H - 36, now = r.now, span = 24 * 3600000;
    // y grid
    for (var g = 0; g <= 4; g++) {
      var yy = B - (B - T) * g / 4;
      c2.strokeStyle = 'rgba(128,140,160,.2)'; c2.beginPath(); c2.moveTo(L, yy + .5); c2.lineTo(R, yy + .5); c2.stroke();
      c2.fillStyle = col.sub; c2.font = '10px Consolas,monospace'; c2.textAlign = 'right'; c2.fillText(String(Math.round(r.max * g / 4)), L - 5, yy + 3); c2.textAlign = 'left';
    }
    // x labels every 6h
    for (var h = 0; h <= 24; h += 6) {
      var xx = L + (R - L) * h / 24;
      c2.strokeStyle = 'rgba(128,140,160,.15)'; c2.beginPath(); c2.moveTo(xx + .5, T); c2.lineTo(xx + .5, B); c2.stroke();
      var lb = new Date(now.getTime() + h * 3600000);
      c2.fillStyle = col.sub; c2.font = '10px Consolas,monospace'; c2.textAlign = 'center'; c2.fillText(h === 0 ? '现在' : pad(lb.getHours()) + ':00', xx, B + 15); c2.textAlign = 'left';
    }
    // reset markers within 24h
    if (r.resetOn) {
      var rr = r.nextReset.getTime();
      while (rr <= now.getTime() + span) {
        var xr = L + (R - L) * (rr - now.getTime()) / span;
        c2.strokeStyle = col.accent; c2.lineWidth = 1.3; c2.setLineDash([4, 3]); c2.beginPath(); c2.moveTo(xr, T - 4); c2.lineTo(xr, B); c2.stroke(); c2.setLineDash([]);
        c2.fillStyle = col.accent; c2.font = '700 10px "Microsoft YaHei UI",sans-serif'; c2.textAlign = 'center';
        c2.fillText(r.resetH + ' 点刷新', Math.max(L + 30, Math.min(R - 30, xr)), T - 8); c2.textAlign = 'left';
        rr += 86400000;
      }
    }
    // stamina function
    function staminaAt(ms) {
      var cur = r.cur, t = now.getTime();
      if (r.resetOn) {
        var lastReset = new Date(r.nextReset.getTime() > t ? new Date(r.nextReset.getTime() - 86400000).getTime() : r.nextReset.getTime());
        // if reset occurred before now, value = max
        if (lastReset.getTime() <= t) return r.max;
      }
      return Math.min(r.max, r.cur + (ms - t) / r.intervalMs);
    }
    // when reset is within next 24h, actual curve: before first reset natural, at reset -> max
    var firstReset = r.resetOn ? r.nextReset.getTime() : Infinity;
    function valueAt(ms) {
      if (ms >= firstReset) return r.max;
      return Math.min(r.max, r.cur + (ms - now.getTime()) / r.intervalMs);
    }
    c2.beginPath();
    var steps = 240, first = true;
    for (var i = 0; i <= steps; i++) {
      var ms = now.getTime() + span * i / steps, x = L + (R - L) * i / steps, v = valueAt(ms), y = B - (B - T) * v / r.max;
      if (first) { c2.moveTo(x, y); first = false; } else c2.lineTo(x, y);
    }
    c2.strokeStyle = col.blue; c2.lineWidth = 2.2; c2.stroke();
    // natural full marker
    var nf = r.naturalFull.getTime();
    if (nf <= now.getTime() + span) {
      var xn = L + (R - L) * (nf - now.getTime()) / span, yn = T;
      c2.fillStyle = col.green; c2.beginPath(); c2.arc(xn, yn, 4, 0, Math.PI * 2); c2.fill();
      c2.font = '10px "Microsoft YaHei UI",sans-serif'; c2.textAlign = 'center'; c2.fillText('自然回满 ' + fmtLocal(r.naturalFull).slice(11), Math.max(L + 55, Math.min(R - 55, xn)), yn + 16); c2.textAlign = 'left';
    }
    // deadline marker
    var du = r.deadline.utc;
    if (du && du.getTime() > now.getTime() && du.getTime() <= now.getTime() + span) {
      var xd = L + (R - L) * (du.getTime() - now.getTime()) / span;
      c2.strokeStyle = '#7c3aed'; c2.lineWidth = 1.5; c2.beginPath(); c2.moveTo(xd, T); c2.lineTo(xd, B); c2.stroke();
      c2.fillStyle = '#7c3aed'; c2.font = '700 10px "Microsoft YaHei UI",sans-serif'; c2.textAlign = 'right'; c2.fillText('活动截止', Math.min(R - 4, xd - 4), B - 8); c2.textAlign = 'left';
    }
    if (r.resetOn) {
      // after reset curve flat at max: already valueAt handles; show fill
      var ya = B - (B - T);
    }
    c2.fillStyle = col.sub; c2.font = '10px "Microsoft YaHei UI",sans-serif';
    c2.fillText('体力值（点）', 8, 14);
  }
  function setNow() { $n('stNow').value = toInput(new Date()); }
  function setDemo() {
    var now = new Date(); now.setSeconds(0, 0);
    $n('stNow').value = toInput(now);
    var dl = new Date(now.getTime() + 26 * 3600000); dl.setMinutes(0, 0, 0);
    $n('stDl').value = toInput(dl);
    $n('stTz').value = 'Asia/Shanghai';
    Object.keys(DEFAULT).forEach(function (k) { $n(k).value = DEFAULT[k]; });
    $n('stResetOn').value = '1';
    run(); GK.toast('已恢复示例（当前 30/120，26 小时后的活动截止）');
  }
  $n('stTz').innerHTML = TZS.map(function (z) { return '<option value="' + z.id + '">' + z.name + '</option>'; }).join('');
  $n('stUseNow').addEventListener('click', function () { setNow(); run(); GK.toast('已填入当前时间'); });
  $n('stDemo').addEventListener('click', setDemo);
  ['stMax', 'stCur', 'stRate', 'stCost', 'stStep', 'stReset', 'stNow', 'stDl'].forEach(function (id) { $n(id).addEventListener('input', GK.debounce(run, 200)); });
  $n('stResetOn').addEventListener('change', run);
  $n('stTz').addEventListener('change', run);
  $n('stCopy').addEventListener('click', function () {
    var r = compute(), dl = r.deadline;
    var lines = ['体力 / 冷却恢复摘要', '当前 ' + r.cur + '/' + r.max + '，每 ' + r.rate + ' 分钟回 1 点，每次玩法消耗 ' + r.cost + ' 点',
      '自然回满：' + fmtLocal(r.naturalFull) + '（' + fmtDur(Math.max(0, r.naturalFull.getTime() - r.now.getTime())) + '）',
      '下次 ' + r.resetH + ' 点刷新：' + fmtLocal(r.nextReset) + (r.resetNeeded ? '（会在此前被刷新补满）' : ''),
      '首次回满：' + fmtLocal(r.actualFull) + '，' + fmtDur(r.fullMs) + ' 后'];
    if (dl.utc) lines.push('活动截止（' + dl.tz + '）：' + fmtInTz(dl.utc, dl.tz) + '；截止时体力 ' + dl.stamina + ' 点，可打 ' + dl.runs + ' 次');
    GK.copy(lines.join('\n'));
  });
  ctx.registerState({
    full: true,
    get: function () { return { fields: ['stMax', 'stCur', 'stRate', 'stCost', 'stStep', 'stReset', 'stNow', 'stDl', 'stTz', 'stResetOn'].map(function (k) { return [k, $n(k).value]; }) }; },
    set: function (v) { if (!v || !Array.isArray(v.fields)) return; v.fields.forEach(function (kv) { if ($n(kv[0])) $n(kv[0]).value = kv[1]; }); run(); }
  });
  setDemo();
  ctx.onTheme(function () { run(); });
  root.__st = { compute: compute };
});