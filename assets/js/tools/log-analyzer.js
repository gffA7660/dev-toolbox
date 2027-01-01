/* 服务器日志解析与统计：正则模板、Top 错误、掉线原因、在线人数曲线、时段分布 */
GK.registerTool('log-analyzer', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var DEFAULT_REGEX = '^(?<time>\\d{4}-\\d{2}-\\d{2}[ T]\\d{2}:\\d{2}:\\d{2})\\s+\\[(?<level>[A-Z]+)\\]\\s+(?<event>[^:]+):\\s*(?<msg>.*)$';
  var PRESETS = {
    generic: { re: DEFAULT_REGEX, label: '通用：时间 [级别] 事件: 详情' },
    xy: { re: '^\\[(?<time>[^\\]]+)\\]\\s+\\[(?<level>[^\\]]+)\\]\\s+(?<event>[^:]+):\\s*(?<msg>.*)$', label: '星原联机：[时间] [级别] 事件: 详情' },
    nginx: { re: '^(?<ip>\\S+) \\S+ \\S+ \\[(?<time>[^\\]]+)\\] "(?<method>\\S+) (?<path>[^ ]+) [^"]*" (?<status>\\d{3}) (?<bytes>\\S+) "(?<msg>[^"]*)"', label: 'Nginx 访问日志：状态码转级别' },
    custom: { re: '', label: '自定义正则（自己修改下面的表达式）' }
  };
  function buildDemo() {
    var lines = [], online = 4, reasons = ['timeout', 'client_close', 'packet_loss', 'afk', 'timeout', 'client_close'];
    for (var h = 8; h <= 22; h++) {
      var hh = (h < 10 ? '0' : '') + h, base = '2026-12-27 ' + hh;
      online += 2;
      lines.push(base + ':00:05 [INFO] login: player=p' + (h % 7 + 1) + ' online=' + online);
      lines.push(base + ':01:20 [WARN] tick_warn: tick took ' + (36 + h) + 'ms entities=' + (60 + h * 3));
      if (h % 2 === 0) lines.push(base + ':05:12 [ERROR] db_timeout: save player=' + (h % 9 + 1) + ' retry=1');
      if (h % 3 === 0) lines.push(base + ':10:40 [ERROR] ai_exception: dark_wolf state=chase err=null_target');
      if (h === 12) lines.push(base + ':44:10 [ERROR] save_failed: player=p3 code=EACCES');
      if (h > 9) lines.push(base + ':15:00 [WARN] disconnect: player=p' + (h % 8 + 1) + ' reason=' + reasons[h % reasons.length] + ' ping=' + (h * 15));
      if (h % 4 === 0) { online = Math.max(1, online - 3); lines.push(base + ':30:00 [INFO] logout: player=p' + (h % 5 + 1) + ' online=' + online); }
      if (h === 11 || h === 17) lines.push(base + ':22:05 [INFO] pay: player=p2 order=' + (100 + h) + ' amount=6');
    }
    lines.push('2026-12-28 00:05:00 [INFO] login: player=p9 online=12');
    lines.push('2026-12-28 00:20:10 [WARN] kick: player=p4 reason=afk');
    lines.push('2026-12-28 01:02:11 [ERROR] db_timeout: save player=3 retry=2');
    return lines.join('\n');
  }
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">统计概览 <small>OVERVIEW</small><span class="ph-r"><span class="pill" id="laPill">—</span></span></div>
        <div class="tpanel-b"><div class="stat-row" id="laStats"></div><div id="laIssues" style="margin-top:8px"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">在线人数曲线 <small>ONLINE PLAYERS</small></div>
        <div class="tpanel-b"><div class="canvas-box"><canvas id="laOnlineCanvas" width="760" height="230"></canvas></div>
          <div class="hint" style="margin-top:6px">优先读取消息里的 <code>online=数字</code>；如果全文都没有这个字段，则按 login 加 1、logout / disconnect / kick 减 1 推算。没有时间的行不会进入曲线和时段统计。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">时段分布 <small>EVENTS BY HOUR</small></div>
        <div class="tpanel-b"><div class="canvas-box"><canvas id="laHourCanvas" width="760" height="190"></canvas></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">未匹配的行 <small>UNPARSED</small></div>
        <div class="tpanel-b"><div id="laUnparsed" class="hint">无</div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">日志输入 <small>LOG INPUT</small><span class="ph-r"><button class="btn xs ghost" id="laDemo">载入示例日志</button><label class="btn xs ghost" style="cursor:pointer;margin:0">打开文件<input type="file" id="laFile" accept=".log,.txt,text/*" style="display:none"></label></span></div>
        <div class="tpanel-b">
          <label class="f"><span>日志内容 <em>每行一条，可整段粘贴</em></span><textarea id="laInput" class="code" rows="9" spellcheck="false"></textarea></label>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>解析模板</span><select id="laPreset"></select></label>
            <label class="f"><span>操作</span><button class="btn sm primary" id="laRun" style="width:100%">解析并统计</button></label>
          </div>
          <label class="f" style="margin-top:8px"><span>正则表达式 <em>需要命名分组 time / level / event / msg</em></span><input type="text" id="laRegex" class="mono" spellcheck="false" style="font-size:11px"></label>
          <div class="hint" style="margin-top:6px">支持模板：通用、星原联机、Nginx 访问日志；也可以切到自定义改正则。Nginx 模板会根据状态码自动换算级别（5xx=ERROR，4xx=WARN）。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">Top 错误 <small>TOP ERRORS</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:220px;border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>错误事件</th><th class="num">次数</th><th>示例信息</th></tr></thead><tbody id="laErrBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">掉线 / 踢出原因分布 <small>DISCONNECT REASONS</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:200px;border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>原因</th><th class="num">次数</th><th class="num">占比</th></tr></thead><tbody id="laReasonBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出 <small>EXPORT</small></div>
        <div class="tpanel-b"><div class="btn-group">
          <button class="btn sm" id="laCsv">导出统计 CSV</button>
          <button class="btn sm" id="laJson">导出 JSON</button>
          <button class="btn sm ghost" id="laCopy">复制统计摘要</button>
        </div></div>
      </div>
    </div>
  </div>`;
  var last = null;
  function parseTime(s) {
    if (!s) return null;
    s = String(s).trim();
    var d = null;
    if (/^\d{4}[-/]\d{2}[-/]\d{2}[ T]\d{2}:\d{2}/.test(s)) d = new Date(s.replace(/\//g, '-').replace(' ', 'T'));
    else if (/^\d{2}\/\w{3}\/\d{4}:\d{2}:\d{2}:\d{2}/.test(s)) d = new Date(s.replace(':', ' '));
    else d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmmss(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function fullTime(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + hhmmss(d); }
  function normalizeLevel(g, groups) {
    if (groups.level) return String(groups.level).trim().toUpperCase();
    if (groups.status) { var st = parseInt(groups.status, 10); return st >= 500 ? 'ERROR' : st >= 400 ? 'WARN' : 'INFO'; }
    if (groups.severity) return String(groups.severity).trim().toUpperCase();
    return 'INFO';
  }
  function parseAll() {
    var text = $n('laInput').value, rxText = $n('laRegex').value.trim();
    var res = { rows: [], unparsed: [], total: 0, regexError: '', rxText: rxText, text: text };
    var lines = text.split(/\r?\n/); res.total = lines.filter(function (l) { return l.trim(); }).length;
    var rx;
    try { rx = new RegExp(rxText); } catch (e) { res.regexError = '正则语法错误：' + e.message; return res; }
    lines.forEach(function (raw, i) {
      if (!raw.trim()) return;
      var m = rx.exec(raw);
      if (!m) { res.unparsed.push({ line: i + 1, raw: raw }); return; }
      var g = m.groups || {}, msg = g.msg != null ? g.msg : (g.message != null ? g.message : '');
      if (g.status && g.path) msg = (g.method || '') + ' ' + g.path + ' → ' + g.status + (g.bytes && g.bytes !== '-' ? ' (' + g.bytes + 'B)' : '') + (msg ? ' · ' + msg : '');
      var ev = g.event != null ? String(g.event).trim() : (g.status ? 'http_' + g.status : 'line');
      var row = { line: i + 1, raw: raw, timeText: g.time || '', time: parseTime(g.time), level: normalizeLevel(g, g), event: ev, msg: String(msg || ''), online: null, hour: null };
      var om = row.msg.match(/(?:online|在线|alive)=(\d+)/i);
      if (om) row.online = parseInt(om[1], 10);
      if (row.time) row.hour = row.time.getHours();
      res.rows.push(row);
    });
    return res;
  }
  function analyze() {
    var p = parseAll();
    if (p.regexError) {
      $n('laPill').textContent = '正则错误'; $n('laIssues').innerHTML = '<div class="tnote err"><b>' + GK.esc(p.regexError) + '</b></div>';
      $n('laStats').innerHTML = ''; $n('laErrBody').innerHTML = '<tr><td colspan="3" style="color:var(--dim)">正则需要修复</td></tr>'; $n('laReasonBody').innerHTML = '<tr><td colspan="3" style="color:var(--dim)">—</td></tr>';
      $n('laUnparsed').textContent = '正则需要修复，暂时无法统计。'; last = p; return;
    }
    var rows = p.rows;
    // errors
    var errMap = {}, errOrder = [];
    rows.forEach(function (r) {
      if (!/^(ERROR|FATAL|CRIT|CRITICAL)$/.test(r.level) && !/\b(error|exception|failed|fatal)\b/i.test(r.msg)) return;
      var key = r.event || '(无事件名)';
      if (!errMap[key]) { errMap[key] = { event: key, count: 0, sample: r.msg, level: r.level }; errOrder.push(key); }
      errMap[key].count++; if (errMap[key].sample.length < r.msg.length) errMap[key].sample = r.msg;
    });
    var errors = errOrder.map(function (k) { return errMap[k]; }).sort(function (a, b) { return b.count - a.count; });
    var errorTotal = errors.reduce(function (s, e) { return s + e.count; }, 0);
    // disconnect reasons
    var reasonMap = {}, reasonOrder = [], discTotal = 0;
    rows.forEach(function (r) {
      var isDisc = /disconnect|kick|drop|lost|timeout|掉线|断开|连接关闭/i.test(r.event + ' ' + r.msg);
      if (!isDisc) return;
      // ERROR timeout like db_timeout shouldn't count as disconnect unless event hints player connection
      if (/db_timeout|save_failed/i.test(r.event) || /^db_/i.test(r.event)) return;
      discTotal++;
      var rm = r.msg.match(/(?:reason|原因)\s*[=:]\s*([^\s,;]+)/i);
      var reason = rm ? rm[1] : '';
      if (!reason) {
        if (/timeout|超时/i.test(r.msg + r.event)) reason = 'timeout';
        else if (/packet_loss|丢包/i.test(r.msg)) reason = 'packet_loss';
        else if (/afk|挂机/i.test(r.msg + r.event)) reason = 'afk';
        else if (/client_close|客户端/i.test(r.msg)) reason = 'client_close';
        else if (/kick|踢/i.test(r.event + r.msg)) reason = 'kicked';
        else reason = 'unknown';
      }
      reason = reason.toLowerCase();
      if (!reasonMap[reason]) { reasonMap[reason] = 0; reasonOrder.push(reason); }
      reasonMap[reason]++;
    });
    var reasons = reasonOrder.map(function (k) { return { reason: k, count: reasonMap[k] }; }).sort(function (a, b) { return b.count - a.count; });
    // online curve
    var onlinePts = [], onlineSource = 'online 字段';
    rows.forEach(function (r) { if (r.time && r.online !== null) onlinePts.push({ t: r.time, y: r.online, label: hhmmss(r.time) }); });
    if (!onlinePts.length) {
      onlineSource = '事件推算';
      var cur = 0, hasEv = false;
      rows.forEach(function (r) {
        if (!r.time) return;
        var ev = (r.event + ' ' + r.msg).toLowerCase();
        if (/login|join|登录|上线/.test(ev) && !/logout|下线/.test(ev)) { cur++; hasEv = true; }
        else if (/logout|disconnect|kick|drop|quit|下线|掉线|踢/.test(ev)) { cur = Math.max(0, cur - 1); hasEv = true; }
        if (hasEv) onlinePts.push({ t: r.time, y: cur, label: hhmmss(r.time) });
      });
    }
    onlinePts.sort(function (a, b) { return a.t - b.t; });
    var onlineSeries = [], lastY = 0;
    onlinePts.forEach(function (pt) { onlineSeries.push({ label: fullTime(pt.t), y: pt.y, ms: pt.t.getTime() }); lastY = pt.y; });
    // hourly distribution
    var hourCounts = new Array(24).fill(0), hourErrors = new Array(24).fill(0), timed = 0;
    rows.forEach(function (r) { if (r.hour === null) return; timed++; hourCounts[r.hour]++; if (/^(ERROR|FATAL)/.test(r.level)) hourErrors[r.hour]++; });
    var maxOnline = onlineSeries.reduce(function (m, x) { return Math.max(m, x.y); }, 0);
    var minOnline = onlineSeries.reduce(function (m, x) { return Math.min(m, x.y); }, onlineSeries.length ? onlineSeries[0].y : 0);
    last = { total: p.total, parsed: rows.length, unparsed: p.unparsed, regexError: '', errors: errors, errorTotal: errorTotal, reasons: reasons, discTotal: discTotal, onlineSeries: onlineSeries, onlineSource: onlineSource, hourCounts: hourCounts, hourErrors: hourErrors, timed: timed, maxOnline: maxOnline, minOnline: minOnline };
    // render stats
    $n('laPill').textContent = rows.length + ' / ' + p.total + ' 行已解析';
    $n('laStats').innerHTML =
      '<div class="stat"><b>' + p.total + '</b><span>日志行数</span></div>' +
      '<div class="stat' + (p.unparsed.length ? ' warn' : '') + '"><b>' + rows.length + '</b><span>解析成功</span></div>' +
      '<div class="stat' + (errorTotal ? ' bad' : '') + '"><b>' + errorTotal + '</b><span>错误日志</span></div>' +
      '<div class="stat' + (discTotal ? ' warn' : '') + '"><b>' + discTotal + '</b><span>掉线 / 踢出</span></div>';
    $n('laIssues').innerHTML = (p.unparsed.length ? '<div class="tnote"><b>' + p.unparsed.length + ' 行没有匹配正则</b>，可换模板或修改正则；这些行不会进入错误、掉线与曲线统计。</div>' : '<div class="tnote ok">全部非空行都已匹配当前正则。</div>');
    $n('laErrBody').innerHTML = errors.length ? errors.map(function (e) {
      return '<tr><td><b class="mono">' + GK.esc(e.event) + '</b><br><span class="pill bad" style="font-size:9.5px">' + GK.esc(e.level) + '</span></td><td class="num mono"><b>' + e.count + '</b></td><td style="font-size:11px;color:var(--sub);max-width:210px;word-break:break-all">' + GK.esc(e.sample.slice(0, 80)) + '</td></tr>';
    }).join('') : '<tr><td colspan="3" style="color:var(--dim)">没有 ERROR / FATAL 级别的日志。</td></tr>';
    $n('laReasonBody').innerHTML = reasons.length ? reasons.map(function (r) {
      var pct = discTotal ? r.count / discTotal * 100 : 0;
      return '<tr><td><b class="mono">' + GK.esc(r.reason) + '</b></td><td class="num mono"><b>' + r.count + '</b></td><td class="num mono">' + pct.toFixed(1) + '%</td></tr>';
    }).join('') : '<tr><td colspan="3" style="color:var(--dim)">没有识别到掉线 / 踢出记录。</td></tr>';
    $n('laUnparsed').innerHTML = p.unparsed.length ? '<ul style="margin:0;padding-left:18px;line-height:1.7">' + p.unparsed.slice(0, 8).map(function (u) { return '<li>第 ' + u.line + ' 行：<code>' + GK.esc(u.raw.slice(0, 110)) + '</code></li>'; }).join('') + '</ul>' + (p.unparsed.length > 8 ? '<div style="margin-top:4px">还有 ' + (p.unparsed.length - 8) + ' 行未显示。</div>' : '') : '<span style="color:var(--sub)">无</span>';
    drawOnline(last); drawHour(last);
    ctx.touchState({ undo: false });
  }
  function themeCols() {
    var cs = getComputedStyle(document.documentElement);
    return { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', line: cs.getPropertyValue('--line2').trim() || '#94a3b8', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0', red: '#c0392b', green: '#248e47' };
  }
  function drawOnline(d) {
    var cv = $n('laOnlineCanvas'), c2 = cv.getContext('2d'), C = themeCols(), W = 760, H = 230;
    cv.width = W; cv.height = H; c2.clearRect(0, 0, W, H); c2.fillStyle = C.card; c2.fillRect(0, 0, W, H);
    c2.font = '11px "Microsoft YaHei UI",sans-serif'; c2.fillStyle = C.sub;
    c2.fillText('数据来源：' + d.onlineSource + ' · 共 ' + d.onlineSeries.length + ' 个采样点', 14, 18);
    if (!d.onlineSeries.length) { c2.fillStyle = C.sub; c2.font = '12px "Microsoft YaHei UI",sans-serif'; c2.fillText('没有可用的在线人数数据（需要时间列 + online 字段，或 login / logout 事件）。', 14, 110); return; }
    var L = 44, R = W - 18, T = 34, B = H - 36, maxY = Math.max(4, d.maxOnline, 1), minY = 0;
    // grid + y labels
    for (var g = 0; g <= 4; g++) {
      var yy = B - (B - T) * g / 4;
      c2.strokeStyle = 'rgba(128,140,160,.2)'; c2.lineWidth = 1; c2.beginPath(); c2.moveTo(L, yy + .5); c2.lineTo(R, yy + .5); c2.stroke();
      c2.fillStyle = C.sub; c2.font = '10px Consolas,monospace'; c2.textAlign = 'right'; c2.fillText(String(Math.round(maxY * g / 4)), L - 6, yy + 3); c2.textAlign = 'left';
    }
    var n = d.onlineSeries.length, xOf = function (i) { return n === 1 ? (L + R) / 2 : L + (R - L) * i / (n - 1); }, yOf = function (v) { return B - (B - T) * (v - minY) / (maxY - minY || 1); };
    // area fill
    c2.beginPath(); c2.moveTo(xOf(0), B); d.onlineSeries.forEach(function (pt, i) { c2.lineTo(xOf(i), yOf(pt.y)); }); c2.lineTo(xOf(n - 1), B); c2.closePath(); c2.fillStyle = 'rgba(42,111,208,.13)'; c2.fill();
    c2.strokeStyle = C.blue; c2.lineWidth = 2; c2.beginPath(); d.onlineSeries.forEach(function (pt, i) { var x = xOf(i), y = yOf(pt.y); if (i === 0) c2.moveTo(x, y); else c2.lineTo(x, y); }); c2.stroke();
    // points + labels
    var step = Math.max(1, Math.ceil(n / 14));
    d.onlineSeries.forEach(function (pt, i) {
      var x = xOf(i), y = yOf(pt.y);
      if (i === 0 || i === n - 1 || i % step === 0) {
        c2.fillStyle = C.card; c2.strokeStyle = C.blue; c2.lineWidth = 1.6; c2.beginPath(); c2.arc(x, y, 3.2, 0, Math.PI * 2); c2.fill(); c2.stroke();
        var lb = pt.label.slice(11, 16) || pt.label;
        c2.fillStyle = C.sub; c2.font = '9.5px Consolas,monospace'; c2.textAlign = 'center'; c2.fillText(lb, Math.max(L + 16, Math.min(R - 16, x)), B + 15); c2.textAlign = 'left';
      }
    });
    // peak label
    var peakI = 0; d.onlineSeries.forEach(function (pt, i) { if (pt.y >= d.onlineSeries[peakI].y) peakI = i; });
    var px = xOf(peakI), py = yOf(d.onlineSeries[peakI].y);
    c2.fillStyle = C.accent; c2.font = '700 11px Consolas,monospace'; c2.textAlign = 'center';
    c2.fillText('峰值 ' + d.onlineSeries[peakI].y + ' 人', Math.max(L + 44, Math.min(R - 44, px)), Math.max(30, py - 8)); c2.textAlign = 'left';
    // x markers dates at ends
    c2.fillStyle = C.sub; c2.font = '9.5px Consolas,monospace'; c2.textAlign = 'center';
    c2.fillText(d.onlineSeries[0].label.slice(5, 10), L + 16, B + 27); c2.fillText(d.onlineSeries[n - 1].label.slice(5, 10), R - 16, B + 27); c2.textAlign = 'left';
  }
  function drawHour(d) {
    var cv = $n('laHourCanvas'), c2 = cv.getContext('2d'), C = themeCols(), W = 760, H = 190;
    cv.width = W; cv.height = H; c2.clearRect(0, 0, W, H); c2.fillStyle = C.card; c2.fillRect(0, 0, W, H);
    c2.font = '11px "Microsoft YaHei UI",sans-serif'; c2.fillStyle = C.sub;
    if (!d.timed) { c2.fillText('没有可解析的时间列，无法做时段分布。', 14, 100); return; }
    c2.fillText('按小时统计全部已解析日志（蓝色 = 全部，红色叠加 = ERROR / FATAL）', 14, 18);
    var L = 30, R = W - 16, T = 32, B = H - 28, maxV = Math.max.apply(null, d.hourCounts.concat([1]));
    for (var g = 0; g <= 3; g++) { var yy = B - (B - T) * g / 3; c2.strokeStyle = 'rgba(128,140,160,.2)'; c2.beginPath(); c2.moveTo(L, yy + .5); c2.lineTo(R, yy + .5); c2.stroke(); c2.fillStyle = C.sub; c2.font = '10px Consolas,monospace'; c2.textAlign = 'right'; c2.fillText(String(Math.round(maxV * g / 3)), L - 4, yy + 3); c2.textAlign = 'left'; }
    var bw = (R - L) / 24;
    for (var h = 0; h < 24; h++) {
      var x = L + h * bw, v = d.hourCounts[h], e = d.hourErrors[h], bh = (B - T) * v / maxV;
      c2.fillStyle = 'rgba(42,111,208,.55)'; c2.fillRect(x + 2, B - bh, bw - 4, bh);
      if (e) { var eh = (B - T) * e / maxV; c2.fillStyle = C.red; c2.fillRect(x + 2, B - eh, bw - 4, eh); }
      if (h % 2 === 0) { c2.fillStyle = C.sub; c2.font = '9.5px Consolas,monospace'; c2.textAlign = 'center'; c2.fillText((h < 10 ? '0' : '') + h, x + bw / 2, B + 14); c2.textAlign = 'left'; }
    }
  }
  var presetSel = $n('laPreset');
  presetSel.innerHTML = Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '">' + PRESETS[k].label + '</option>'; }).join('');
  presetSel.value = 'generic';
  $n('laRegex').value = DEFAULT_REGEX;
  presetSel.addEventListener('change', function () {
    var p = PRESETS[this.value];
    if (this.value !== 'custom') $n('laRegex').value = p.re;
    analyze();
  });
  $n('laRegex').addEventListener('input', function () { presetSel.value = 'custom'; });
  var deb = GK.debounce(analyze, 380);
  $n('laInput').addEventListener('input', deb);
  $n('laRegex').addEventListener('input', deb);
  $n('laRun').addEventListener('click', function () { analyze(); GK.toast(last && last.regexError ? '正则有错误' : '已统计：' + (last ? last.parsed : 0) + ' 行', last && last.regexError ? 'err' : ''); });
  $n('laDemo').addEventListener('click', function () { $n('laInput').value = buildDemo(); presetSel.value = 'generic'; $n('laRegex').value = DEFAULT_REGEX; analyze(); GK.toast('已载入示例日志'); });
  $n('laFile').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    GK.readFile(f, 'text').then(function (t) { $n('laInput').value = t; analyze(); GK.toast('已读取 ' + f.name); }).catch(function () { GK.toast('读取文件失败', 'err'); });
    this.value = '';
  });
  $n('laCopy').addEventListener('click', function () {
    if (!last) return;
    var lines = ['日志统计摘要', '非空行 ' + last.total + '，解析成功 ' + last.parsed + '，未匹配 ' + last.unparsed.length, '错误日志 ' + last.errorTotal + ' 条'];
    last.errors.forEach(function (e) { lines.push('- ' + e.event + ' × ' + e.count); });
    lines.push('掉线记录 ' + last.discTotal + ' 条：' + (last.reasons.map(function (r) { return r.reason + ' × ' + r.count; }).join('，') || '无'));
    if (last.onlineSeries.length) lines.push('在线峰值 ' + last.maxOnline + ' 人（' + last.onlineSource + '，' + last.onlineSeries.length + ' 个采样点）');
    GK.copy(lines.join('\n'));
  });
  $n('laJson').addEventListener('click', function () {
    if (!last || last.regexError) { GK.toast('先修复正则再导出', 'err'); return; }
    var out = { format: 'dev-toolbox.log-analyzer', generatedAt: new Date().toISOString(), totalLines: last.total, parsedLines: last.parsed, unparsed: last.unparsed, errors: last.errors, errorTotal: last.errorTotal, disconnectReasons: last.reasons, disconnectTotal: last.discTotal, onlineSource: last.onlineSource, onlineSeries: last.onlineSeries, hourCounts: last.hourCounts, hourErrors: last.hourErrors };
    GK.download('log-analysis.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  });
  $n('laCsv').addEventListener('click', function () {
    if (!last || last.regexError) { GK.toast('先修复正则再导出', 'err'); return; }
    var out = [['分类', '名称', '次数 / 数值', '备注']];
    last.errors.forEach(function (e) { out.push(['Top 错误', e.event, e.count, e.sample.slice(0, 60)]); });
    last.reasons.forEach(function (r) { out.push(['掉线原因', r.reason, r.count, last.discTotal ? (r.count / last.discTotal * 100).toFixed(1) + '%' : '']); });
    for (var h = 0; h < 24; h++) if (last.hourCounts[h]) out.push(['时段分布', String(h).padStart(2, '0') + ':00', last.hourCounts[h], '其中错误 ' + last.hourErrors[h]]);
    last.onlineSeries.forEach(function (pt) { out.push(['在线曲线', pt.label, pt.y, last.onlineSource]); });
    GK.download('log-stats.csv', '\uFEFF' + GK.csvEncode(out), 'text/csv;charset=utf-8');
  });
  ctx.registerState({
    full: true,
    get: function () { return { input: $n('laInput').value, regex: $n('laRegex').value, preset: presetSel.value }; },
    set: function (v) { if (!v) return; if (typeof v.input === 'string') $n('laInput').value = v.input; if (typeof v.regex === 'string') $n('laRegex').value = v.regex; if (v.preset) presetSel.value = v.preset; analyze(); }
  });
  $n('laInput').value = buildDemo();
  analyze();
  ctx.onTheme(function () { if (last && !last.regexError) { drawOnline(last); drawHour(last); } else analyze(); });
  root.__la = { stats: function () { return last; }, demo: buildDemo };
});