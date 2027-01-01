/* 联机带宽 / 延迟估算：tick 率、包大小、玩家数、月流量、RTT / 丢包 / 预测缓冲 */
GK.registerTool('net-estimate', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">带宽与月流量 <small>BANDWIDTH</small><span class="ph-r"><span class="pill" id="nePill">实时估算</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row" id="neStats"></div>
          <div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>项目</th><th class="num">单玩家</th><th class="num">全部玩家合计</th><th class="num">换算</th></tr></thead><tbody id="neFlowBody"></tbody></table></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">操作延迟拆解 <small>LATENCY BREAKDOWN</small><span class="ph-r"><span class="pill" id="neLatPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="canvas-box"><canvas id="neCanvas" width="760" height="220"></canvas></div>
          <div class="hint" style="margin-top:6px">延迟是估算值：RTT + 抖动均值 + 丢包重传期望 + 预测缓冲帧 × 帧间隔 + 输入缓冲。实际值会受路由、NAT、服务器调度影响。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">带宽能力对照 <small>CAPACITY CHECK</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>线路 / 上限</th><th class="num">可用上行</th><th class="num">估算可带玩家</th><th>结论</th></tr></thead><tbody id="neCapBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">调优建议 <small>SUGGESTIONS</small></div>
        <div class="tpanel-b"><div id="neNotes"></div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">网络与同步参数 <small>NETWORK</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>服务器 tick 率 <em>Hz，每秒同步几次</em></span><input type="number" id="neTick" value="20" min="1" max="120" step="1"></label>
            <label class="f"><span>目标同时在线玩家</span><input type="number" id="nePlayers" value="16" min="1" step="1"></label>
            <label class="f"><span>服务器 → 玩家 每 tick 包大小 <em>字节，含实体快照</em></span><input type="number" id="neDown" value="120" min="1" step="1"></label>
            <label class="f"><span>玩家 → 服务器 每 tick 输入包 <em>字节</em></span><input type="number" id="neUp" value="32" min="0" step="1"></label>
            <label class="f"><span>协议 / 事件额外开销 <em>%</em></span><input type="number" id="neOver" value="15" min="0" max="300" step="1"></label>
            <label class="f"><span>服务器最大玩家数 <em>用于满员估算</em></span><input type="number" id="neMaxPlayers" value="32" min="1" step="1"></label>
            <label class="f"><span>每月开服天数</span><input type="number" id="neDays" value="30" min="1" max="31" step="1"></label>
            <label class="f"><span>每天开服小时 <em>24 = 全天</em></span><input type="number" id="neHours" value="24" min="1" max="24" step="1"></label>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">延迟参数 <small>LATENCY</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>往返延迟 RTT <em>毫秒</em></span><input type="number" id="neRtt" value="80" min="0" step="5"></label>
            <label class="f"><span>抖动 Jitter <em>毫秒</em></span><input type="number" id="neJitter" value="15" min="0" step="1"></label>
            <label class="f"><span>丢包率 <em>%</em></span><input type="number" id="neLoss" value="1" min="0" max="100" step="0.1"></label>
            <label class="f"><span>预测 / 缓冲帧数 <em>帧，按 tick 折算</em></span><input type="number" id="neBuf" value="3" min="0" max="30" step="1"></label>
            <label class="f"><span>额外输入缓冲 <em>毫秒</em></span><input type="number" id="neInput" value="40" min="0" step="5"></label>
            <label class="f"><span>判定档位参考 <em>动作 / 射击游戏 &lt; 100ms</em></span><input type="text" value="估算工具，不含服务器帧计算耗时" disabled></label>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">线路上限对照 <small>LIMITS</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>家用宽带上行 <em>Mbps</em></span><input type="number" id="neHomeUp" value="30" min="0.1" step="1"></label>
            <label class="f"><span>云服务器 / 转发上限 <em>Mbps，下行或套餐上限</em></span><input type="number" id="neCloud" value="5" min="0.1" step="0.5"></label>
          </div>
          <div class="btn-group" style="margin-top:10px">
            <button class="btn sm" id="neJson">导出 JSON</button>
            <button class="btn sm" id="neCsv">导出流量表 CSV</button>
            <button class="btn sm ghost" id="neCopy">复制估算摘要</button>
            <button class="btn sm ghost" id="neDemo">恢复示例</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">计算口径 <small>FORMULA</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">先算清每个 tick 要发多少字节，再乘人数与开服时长</p>
          <ul>
            <li>服务器上行 = 服务器→玩家包大小 × tick 率 × 玩家数 ×（1 + 开销%）；下行同理用输入包大小。</li>
            <li>月流量 = 每秒字节 × 开服秒数（天数 × 每天小时 × 3600），按 1 GB = 10^9 字节换算。</li>
            <li>丢包重传期望按 (p / (1−p)) ×（1.5 × RTT + 1 个 tick）估算，p 为丢包率。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  var DEFAULTS = { neTick: 20, nePlayers: 16, neDown: 120, neUp: 32, neOver: 15, neMaxPlayers: 32, neDays: 30, neHours: 24, neRtt: 80, neJitter: 15, neLoss: 1, neBuf: 3, neInput: 40, neHomeUp: 30, neCloud: 5 };
  function val(id, min) { var v = parseFloat($n(id).value); if (!isFinite(v)) v = DEFAULTS[id]; if (min !== undefined) v = Math.max(min, v); return v; }
  function fmt(n, d) { if (!isFinite(n)) return '—'; return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function compute() {
    var p = {}; Object.keys(DEFAULTS).forEach(function (k) { p[k] = val(k, k === 'neUp' || k === 'neOver' || k === 'neRtt' || k === 'neJitter' || k === 'neLoss' || k === 'neBuf' || k === 'neInput' ? 0 : (k === 'nePlayers' || k === 'neMaxPlayers' ? 1 : 0.01)); });
    p.neLoss = Math.min(100, p.neLoss); p.neHours = Math.min(24, p.neHours);
    var tick = Math.max(1, p.neTick), over = 1 + p.neOver / 100;
    var downPsPer = p.neDown * tick * over;          // server -> one client, bytes/sec
    var upPsPer = p.neUp * tick * over;              // one client -> server, bytes/sec
    var srvUpPer = downPsPer;                        // server upload per player
    var srvDownPer = upPsPer;                        // server download per player
    var srvUp = srvUpPer * p.nePlayers, srvDown = srvDownPer * p.nePlayers;
    var srvUpMax = srvUpPer * p.neMaxPlayers, srvDownMax = srvDownPer * p.neMaxPlayers;
    var activeSec = p.neDays * p.neHours * 3600;
    var upMbps = srvUp * 8 / 1e6, downMbps = srvDown * 8 / 1e6;
    var upMbpsMax = srvUpMax * 8 / 1e6, downMbpsMax = srvDownMax * 8 / 1e6;
    var upGB = srvUp * activeSec / 1e9, downGB = srvDown * activeSec / 1e9;
    var tickMs = 1000 / tick;
    var retrans = p.neLoss >= 100 ? Infinity : (p.neLoss / (100 - p.neLoss)) * (p.neRtt * 1.5 + tickMs);
    var jitterTerm = p.neJitter * 0.5;
    var bufTerm = p.neBuf * tickMs;
    var inputTerm = p.neInput;
    var total = p.neRtt + jitterTerm + retrans + bufTerm + inputTerm;
    var capPlayers = function (mbps) { return Math.floor(mbps * 1e6 / 8 / Math.max(1e-9, srvUpPer)); };
    var homePlayers = capPlayers(p.neHomeUp), cloudPlayers = capPlayers(p.neCloud);
    return { p: p, tickMs: tickMs, srvUpPer: srvUpPer, srvDownPer: srvDownPer, srvUp: srvUp, srvDown: srvDown, srvUpMax: srvUpMax, srvDownMax: srvDownMax, perPlayerUpMbps: srvUpPer * 8 / 1e6, perPlayerDownMbps: srvDownPer * 8 / 1e6, upMbps: upMbps, downMbps: downMbps, upMbpsMax: upMbpsMax, downMbpsMax: downMbpsMax, upGB: upGB, downGB: downGB, totalGB: upGB + downGB, activeSec: activeSec, retrans: retrans, jitterTerm: jitterTerm, bufTerm: bufTerm, inputTerm: inputTerm, totalLat: total, homePlayers: homePlayers, cloudPlayers: cloudPlayers };
  }
  function latencyLabel(ms) { if (!isFinite(ms)) return ['网络不可用', 'bad']; if (ms < 100) return ['流畅', 'ok']; if (ms < 180) return ['可接受', 'warn']; if (ms < 320) return ['明显卡顿', 'bad']; return ['不适合实时联机', 'bad']; }
  function run() {
    var r = compute(), p = r.p;
    $n('neStats').innerHTML =
      '<div class="stat"><b>' + fmt(r.upMbps, r.upMbps < 10 ? 2 : 1) + '</b><span>服务器上行 Mbps（' + p.nePlayers + ' 人）</span></div>' +
      '<div class="stat"><b>' + fmt(r.downMbps, r.downMbps < 10 ? 2 : 1) + '</b><span>服务器下行 Mbps（' + p.nePlayers + ' 人）</span></div>' +
      '<div class="stat"><b>' + fmt(r.upGB, 1) + '</b><span>月上行流量 GB</span></div>' +
      '<div class="stat"><b>' + fmt(r.totalGB, 1) + '</b><span>月总流量 GB（上下行）</span></div>';
    $n('neFlowBody').innerHTML =
      '<tr><td>服务器 → 玩家（服务器上行 / 玩家下行）</td><td class="num mono">' + fmt(r.perPlayerDownMbps, 3) + ' Mbps<br><small style="color:var(--sub)">' + fmt(r.srvUpPer / 1024, 2) + ' KB/s</small></td><td class="num mono"><b>' + fmt(r.upMbps, 2) + ' Mbps</b><br><small style="color:var(--sub)">' + fmt(r.srvUpPer * p.nePlayers / 1024, 1) + ' KB/s</small></td><td class="num mono">' + fmt(r.upGB, 2) + ' GB / 月</td></tr>' +
      '<tr><td>玩家 → 服务器（玩家上行 / 服务器下行）</td><td class="num mono">' + fmt(r.perPlayerUpMbps, 3) + ' Mbps<br><small style="color:var(--sub)">' + fmt(r.srvDownPer / 1024, 2) + ' KB/s</small></td><td class="num mono"><b>' + fmt(r.downMbps, 2) + ' Mbps</b><br><small style="color:var(--sub)">' + fmt(r.srvDownPer * p.nePlayers / 1024, 1) + ' KB/s</small></td><td class="num mono">' + fmt(r.downGB, 2) + ' GB / 月</td></tr>' +
      '<tr><td>满员 ' + fmt(p.neMaxPlayers, 0) + ' 人时（服务器上行 / 下行）</td><td class="num mono">—</td><td class="num mono">' + fmt(r.upMbpsMax, 2) + ' / ' + fmt(r.downMbpsMax, 2) + ' Mbps</td><td class="num mono">' + fmt(r.upGB * p.neMaxPlayers / p.nePlayers, 1) + ' GB / 月上行</td></tr>';
    var lbl = latencyLabel(r.totalLat);
    $n('neLatPill').textContent = isFinite(r.totalLat) ? ('总操作延迟约 ' + fmt(r.totalLat, 0) + ' ms · ' + lbl[0]) : '丢包 100%：网络不可用';
    $n('neLatPill').className = 'pill ' + (lbl[1] === 'ok' ? 'ok' : lbl[1] === 'bad' ? 'bad' : '');
    // capacity
    var rows = '';
    function capRow(name, mbps, players) {
      var status, cls;
      if (p.nePlayers <= players) { status = '满足当前 ' + p.nePlayers + ' 人，余量 ' + (players - p.nePlayers) + ' 人'; cls = 'ok'; }
      else if (p.nePlayers <= players * 1.25) { status = '略超当前人数（差 ' + (p.nePlayers - players) + ' 人），需降 tick / 包体或升级带宽'; cls = 'warn'; }
      else { status = '不够：只够约 ' + players + ' 人，需升级带宽或压缩同步包'; cls = 'bad'; }
      if (p.neMaxPlayers > players && p.nePlayers <= players) status += '；满员 ' + p.neMaxPlayers + ' 人不够';
      return '<tr><td><b>' + name + '</b></td><td class="num mono">' + fmt(mbps, 2) + ' Mbps</td><td class="num mono"><b>' + players + ' 人</b></td><td><span class="pill ' + (cls === 'ok' ? 'ok' : cls === 'bad' ? 'bad' : '') + '">' + status + '</span></td></tr>';
    }
    $n('neCapBody').innerHTML = capRow('家用宽带上行', p.neHomeUp, r.homePlayers) + capRow('云服务器 / 转发上限', p.neCloud, r.cloudPlayers) +
      '<tr><td>当前配置需求（服务器上行）</td><td class="num mono">—</td><td class="num mono">' + fmt(p.nePlayers, 0) + ' 人</td><td class="mono">' + fmt(r.upMbps, 2) + ' Mbps</td></tr>';
    // notes
    var notes = [];
    if (r.upMbps > p.neCloud) notes.push({ t: 'bad', s: '服务器上行 ' + fmt(r.upMbps, 2) + ' Mbps 已超过云上限 ' + p.neCloud + ' Mbps，需降低包大小 / tick 率，或换更高带宽的线路。' });
    if (r.upMbps > p.neHomeUp) notes.push({ t: 'bad', s: '家用宽带上行 ' + p.neHomeUp + ' Mbps 不够用，当前需 ' + fmt(r.upMbps, 2) + ' Mbps；可把同步包压到约 ' + fmt(p.neDown * p.neHomeUp / Math.max(r.upMbps, 1e-6), 0) + ' 字节以内，或减少人数。' });
    if (isFinite(r.retrans) && p.neLoss >= 3) notes.push({ t: 'bad', s: '丢包率 ' + p.neLoss + '% 偏高，仅重传就会增加约 ' + fmt(r.retrans, 0) + ' ms；建议服务器用 UDP 承载位置同步，关键事件走可靠通道。' });
    if (r.totalLat > 180 && r.totalLat <= 320) notes.push({ t: 'warn', s: '操作延迟约 ' + fmt(r.totalLat, 0) + ' ms，动作类玩法会感觉略慢；把缓冲帧从 ' + p.neBuf + ' 降到 ' + Math.max(0, p.neBuf - 1) + ' 可省约 ' + fmt(r.tickMs, 0) + ' ms，但抗抖动变差。' });
    if (r.totalLat >= 320) notes.push({ t: 'bad', s: '操作延迟约 ' + fmt(r.totalLat, 0) + ' ms，不适合实时动作 / 射击玩法；优先减 RTT、降丢包和输入缓冲。' });
    if (r.totalLat < 100) notes.push({ t: 'ok', s: '操作延迟约 ' + fmt(r.totalLat, 0) + ' ms，体验流畅；当前主要约束是带宽，不是延迟。' });
    if (p.neHours * p.neDays < 24 * 30) notes.push({ t: 'info', s: '月流量按每天 ' + p.neHours + ' 小时、' + p.neDays + ' 天计算；若全天开服，月流量约 ' + fmt(r.upMbps * 1e6 / 8 * 30 * 24 * 3600 / 1e9, 1) + ' GB 上行。' });
    if (!notes.length) notes.push({ t: 'ok', s: '当前配置在带宽和延迟上都没有明显风险。' });
    $n('neNotes').innerHTML = notes.map(function (n) { return '<div class="tnote ' + (n.t === 'ok' ? 'ok' : n.t === 'bad' ? 'err' : '') + '" style="margin-bottom:' + (n.t === 'bad' ? '6px' : '0') + '">' + GK.esc(n.s) + '</div>'; }).join('');
    draw(r);
    ctx.touchState({ undo: false });
  }
  function draw(r) {
    var cv = $n('neCanvas'), c2 = cv.getContext('2d'), cs = getComputedStyle(document.documentElement);
    var col = { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', line: cs.getPropertyValue('--line2').trim() || '#94a3b8', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0', red: '#c0392b' };
    cv.width = 760; cv.height = 220; c2.clearRect(0, 0, 760, 220); c2.fillStyle = col.card; c2.fillRect(0, 0, 760, 220);
    var items = [
      { n: 'RTT 往返延迟', v: r.p.neRtt, c: col.blue },
      { n: '抖动均值（Jitter ÷ 2）', v: r.jitterTerm, c: '#2a9d8f' },
      { n: '丢包重传期望', v: isFinite(r.retrans) ? r.retrans : 9999, c: col.red },
      { n: '预测缓冲（' + r.p.neBuf + ' 帧 × ' + r.tickMs.toFixed(1) + 'ms）', v: r.bufTerm, c: '#b45309' },
      { n: '输入缓冲', v: r.inputTerm, c: '#7c3aed' }
    ];
    var labelW = 236, barX = labelW + 8, barMax = 760 - barX - 76, maxV = Math.max.apply(null, items.map(function (x) { return isFinite(x.v) ? x.v : 0; }).concat([100]));
    c2.font = '11.5px "Microsoft YaHei UI",sans-serif';
    items.forEach(function (it, i) {
      var y = 20 + i * 34;
      c2.fillStyle = col.sub; c2.fillText(it.n, 14, y + 13);
      c2.fillStyle = 'rgba(128,140,160,.18)'; c2.fillRect(barX, y + 2, barMax, 15);
      var w = isFinite(it.v) ? Math.max(2, it.v / maxV * barMax) : barMax;
      c2.fillStyle = it.c; c2.fillRect(barX, y + 2, w, 15);
      c2.fillStyle = col.text; c2.font = '700 11px Consolas,monospace';
      c2.fillText(isFinite(it.v) ? it.v.toFixed(0) + ' ms' : '不可用', barX + Math.min(w + 6, barMax + 6), y + 13);
      c2.font = '11.5px "Microsoft YaHei UI",sans-serif';
    });
    // total line
    c2.strokeStyle = col.line; c2.lineWidth = 1; c2.beginPath(); c2.moveTo(14, 194); c2.lineTo(746, 194); c2.stroke();
    c2.fillStyle = col.text; c2.font = '700 12px "Microsoft YaHei UI",sans-serif';
    c2.fillText('估算总操作延迟', 14, 211);
    var lbl = latencyLabel(r.totalLat);
    c2.fillStyle = lbl[1] === 'ok' ? '#248e47' : lbl[1] === 'warn' ? '#b45309' : col.red; c2.font = '700 13px Consolas,monospace';
    c2.fillText(isFinite(r.totalLat) ? '≈ ' + r.totalLat.toFixed(0) + ' ms（' + lbl[0] + '）' : '不可用', 140, 211);
  }
  function stable() { return Object.keys(DEFAULTS).every(function (k) { return Math.abs(val(k) - DEFAULTS[k]) < 1e-9; }); }
  Object.keys(DEFAULTS).forEach(function (id) { $n(id).addEventListener('input', GK.debounce(run, 180)); });
  $n('neDemo').addEventListener('click', function () { Object.keys(DEFAULTS).forEach(function (k) { $n(k).value = DEFAULTS[k]; }); run(); GK.toast('已恢复默认示例参数'); });
  function summary() {
    var r = compute(), p = r.p;
    return ['联机带宽 / 延迟估算', 'tick=' + p.neTick + 'Hz 玩家=' + p.nePlayers + ' 服务器上行=' + p.neDown + 'B/tick 输入=' + p.neUp + 'B/tick 开销=' + p.neOver + '%',
      '服务器上行 ' + r.upMbps.toFixed(2) + ' Mbps，下行 ' + r.downMbps.toFixed(2) + ' Mbps；月上行 ' + r.upGB.toFixed(1) + ' GB，月下行 ' + r.downGB.toFixed(1) + ' GB',
      '家宽上行可带约 ' + r.homePlayers + ' 人，云上限可带约 ' + r.cloudPlayers + ' 人',
      'RTT ' + p.neRtt + 'ms + 抖动 ' + r.jitterTerm.toFixed(1) + 'ms + 丢包重传 ' + (isFinite(r.retrans) ? r.retrans.toFixed(1) + 'ms' : '不可用') + ' + 缓冲 ' + r.bufTerm.toFixed(1) + 'ms + 输入 ' + r.inputTerm.toFixed(1) + 'ms = ' + (isFinite(r.totalLat) ? r.totalLat.toFixed(0) + 'ms (' + latencyLabel(r.totalLat)[0] + ')' : '不可用')].join('\n');
  }
  $n('neCopy').addEventListener('click', function () { GK.copy(summary()); });
  $n('neJson').addEventListener('click', function () {
    var r = compute();
    GK.download('net-estimate.json', JSON.stringify({ format: 'dev-toolbox.net-estimate', generatedAt: new Date().toISOString(), input: r.p, result: { serverUpMbps: r.upMbps, serverDownMbps: r.downMbps, monthlyUpGB: r.upGB, monthlyDownGB: r.downGB, latency: { rtt: r.p.neRtt, jitterMean: r.jitterTerm, retrans: r.retrans, buffer: r.bufTerm, inputBuffer: r.inputTerm, totalMs: r.totalLat }, capacity: { homePlayers: r.homePlayers, cloudPlayers: r.cloudPlayers } } }, null, 2), 'application/json;charset=utf-8');
  });
  $n('neCsv').addEventListener('click', function () {
    var r = compute(), p = r.p;
    var rows = [['项目', '每tick包(字节)', 'tick率', '开销%', '每玩家KB每秒', '全部KB每秒', '全部Mbps', '月GB'],
      ['服务器→玩家', p.neDown, p.neTick, p.neOver, (r.srvUpPer / 1024).toFixed(3), (r.srvUpPer * p.nePlayers / 1024).toFixed(2), r.upMbps.toFixed(3), r.upGB.toFixed(2)],
      ['玩家→服务器', p.neUp, p.neTick, p.neOver, (r.srvDownPer / 1024).toFixed(3), (r.srvDownPer * p.nePlayers / 1024).toFixed(2), r.downMbps.toFixed(3), r.downGB.toFixed(2)]];
    GK.download('net-estimate.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  });
  ctx.registerState({
    full: true,
    get: function () { return { fields: Object.keys(DEFAULTS).map(function (k) { return [k, $n(k).value]; }) }; },
    set: function (v) { if (!v || !Array.isArray(v.fields)) return; v.fields.forEach(function (kv) { if ($n(kv[0])) $n(kv[0]).value = kv[1]; }); run(); }
  });
  run();
  ctx.onTheme(function () { run(); });
  root.__ne = { compute: compute };
});