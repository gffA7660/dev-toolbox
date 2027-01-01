/* 动画时长计算器 v2：单帧毫秒反推 FPS + 反向单位/取整模式 + 起始帧偏移 + 前摇/循环/收招分段总时长 + 每帧时间表 CSV + 自定义速查表档位 */
GK.registerTool('anim-duration', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">帧率设置 <small>FRAME RATE</small><span class="ph-r"><span class="pill" id="fpsMeta">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:14px;flex-wrap:wrap">
        <label class="f" style="max-width:170px;margin:0"><span>帧率 FPS <em>frames / second</em></span><input type="number" id="fps" value="24" min="0.001" step="any"></label>
        <div class="f" style="flex:none;margin:0"><span>常用帧率</span><div class="seg" id="fpsPresets">
          <button data-f="8">8 逐帧</button><button data-f="12">12 动画</button><button data-f="24" class="on">24 电影</button><button data-f="30">30 标准</button><button data-f="60">60 高刷</button><button data-f="120">120</button>
        </div></div>
        <div class="stat-row" style="flex:1;min-width:250px">
          <div class="stat"><b id="sFrameMs">41.667 ms</b><span>单帧间隔（毫秒）</span></div>
          <div class="stat"><b id="sFrameS">0.0417 s</b><span>单帧间隔（秒）</span></div>
          <div class="stat"><b id="sPerSec">24 帧</b><span>1 秒可播放帧数</span></div>
        </div>
      </div>
      <div class="rowf" style="margin-top:12px;align-items:flex-end;gap:12px;flex-wrap:wrap">
        <label class="f" style="flex:none;width:170px;margin:0"><span>单帧毫秒 → 反推 FPS <em>ms / 帧</em></span><input type="number" id="frameMsIn" value="41.667" min="0.001" step="any"></label>
        <div class="stat-row" style="flex:1;min-width:240px">
          <div class="stat acc"><b id="sFpsBack">24 FPS</b><span>反推帧率 = 1000 / 单帧毫秒</span></div>
        </div>
        <button class="btn sm" id="useFpsBack" style="margin-bottom:1px">套用为当前帧率</button>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">① 正向计算：帧数 → 时长 <small>FRAMES → DURATION</small></div>
      <div class="tpanel-b">
        <div class="g3">
          <label class="f"><span>动画帧数 <em>frames</em></span><input type="number" id="frames" value="24" min="0" step="1"></label>
          <label class="f"><span>循环次数 <em>loops</em></span><input type="number" id="loops" value="1" min="1" step="1"></label>
          <label class="f"><span>起始帧偏移 <em>从第几帧开始播放</em></span><input type="number" id="startFrame" value="0" min="0" step="1"></label>
        </div>
        <div class="stat-row" style="margin-top:6px">
          <div class="stat acc"><b id="oCode">00:01.000</b><span>时间码 mm:ss.mmm</span></div>
          <div class="stat"><b id="oS">1 s</b><span>总时长（秒）</span></div>
          <div class="stat"><b id="oMs">1000 ms</b><span>总时长（毫秒）</span></div>
        </div>
        <div class="out" id="outA" style="margin-top:12px"></div>
        <div class="rowf" style="margin-top:10px"><button class="btn sm" id="cpA">复制计算结果</button><span class="hint" id="loopHint"></span></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">② 反向推算：目标时长 → 帧数 <small>TARGET → FRAMES</small></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
          <label class="f" style="flex:1;min-width:100px"><span>目标时长 <em>支持小数 / 时间码 mm:ss.mmm</em></span><input type="text" id="target" class="mono" value="1" spellcheck="false"></label>
          <label class="f" style="flex:none;width:110px"><span>时长单位</span><select id="targetUnit"><option value="s">秒 s</option><option value="ms">毫秒 ms</option><option value="min">分钟 min</option></select></label>
          <label class="f" style="flex:none;width:120px"><span>取整方式</span><select id="roundMode"><option value="ceil">向上取整 ceil</option><option value="round">四舍五入 round</option><option value="floor">向下取整 floor</option></select></label>
        </div>
        <div class="seg" id="tgtPresets" style="margin-top:8px;flex-wrap:wrap">
          <button data-t="0.1">0.1s</button><button data-t="0.2">0.2s</button><button data-t="0.5">0.5s</button><button data-t="1">1s</button><button data-t="1.5">1.5s</button><button data-t="2">2s</button><button data-t="3">3s</button>
        </div>
        <div class="stat-row" style="margin-top:8px">
          <div class="stat acc"><b id="rFrames">24 帧</b><span id="rFramesLab">所需帧数（向上取整）</span></div>
          <div class="stat"><b id="rActual">1.000 s</b><span>实际时长</span></div>
          <div class="stat"><b id="rDiff">+0 ms</b><span>与目标的差值</span></div>
        </div>
        <div class="out" id="outB" style="margin-top:12px"></div>
        <div class="rowf" style="margin-top:10px"><button class="btn sm" id="cpB">复制推算结果</button><button class="btn sm ghost" id="useFrames">把帧数填到左侧</button></div>
      </div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">③ 分段总时长：前摇 + 循环 + 收招 <small>WIND-UP · LOOP · RECOVERY</small><span class="ph-r"><span class="pill acc" id="segPill">—</span></span></div>
    <div class="tpanel-b">
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
        <label class="f" style="margin:0"><span>前摇帧数 <em>wind-up</em></span><input type="number" id="segPre" value="4" min="0" step="1"></label>
        <label class="f" style="margin:0"><span>循环段帧数 <em>单次循环</em></span><input type="number" id="segLoop" value="8" min="0" step="1"></label>
        <label class="f" style="margin:0"><span>循环次数 <em>loops</em></span><input type="number" id="segLoops" value="3" min="0" step="1"></label>
        <label class="f" style="margin:0"><span>收招帧数 <em>recovery</em></span><input type="number" id="segPost" value="4" min="0" step="1"></label>
      </div>
      <div class="stat-row" style="margin-top:10px">
        <div class="stat acc"><b id="segTotal">1.3333 s</b><span>分段总时长（时间码 <span id="segCode">00:01.333</span>）</span></div>
        <div class="stat"><b id="segFrames">32 帧</b><span>总帧数（前摇 + 循环 × 次数 + 收招）</span></div>
        <div class="stat"><b id="segMs">1333.33 ms</b><span>总毫秒</span></div>
      </div>
      <div class="tbl-wrap" style="margin-top:10px"><table class="tbl" id="segTbl"><thead><tr><th>阶段</th><th class="num">帧数</th><th class="num">开始时间</th><th class="num">结束时间</th><th class="num">时长</th><th class="num">开始帧号</th><th class="num">结束帧号</th></tr></thead><tbody id="segBody"></tbody></table></div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">每帧时间表 <small>FRAME TIMELINE · CSV</small><span class="ph-r"><button class="btn sm ghost" id="dlCsv">导出每帧时间表 CSV</button><span class="pill" id="tlMeta">—</span></span></div>
    <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:260px;border:none;border-radius:0"><table class="tbl" id="tlTbl"></table></div></div>
    <div class="tpanel-b" style="padding-top:8px"><div class="hint">时间表按「前摇 + 循环 + 收招」生成；开始时间 = 起始帧偏移 × 单帧间隔。程序可用它做逐帧采样、判定框与事件帧挂点。</div></div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">当前帧率速查表 <small>FRAMES → DURATION CHEATSHEET</small><span class="ph-r"><span class="pill" id="tblMeta"></span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;margin-bottom:10px">
        <label class="f" style="flex:1;margin:0"><span>速查表档位 <em>帧数列表，逗号 / 空格分隔，可自己增删</em></span><input type="text" id="quickInput" class="mono" value="1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 24, 30, 36, 48, 60, 72, 90, 120" spellcheck="false"></label>
        <button class="btn sm ghost" id="resetQuick" style="flex:none">恢复默认档位</button>
      </div>
    </div>
    <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:340px;border:none;border-radius:0"><table class="tbl" id="quick"></table></div></div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function nv(el, def) { var v = parseFloat(el.value); return isFinite(v) ? v : def; }
  function fmt(v, d) { return String(GK.round(v, d)); }
  function tc(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0; var ms = Math.round(sec * 1000);
    var h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000), r = ms % 1000;
    var p = function (n, l) { return String(n).padStart(l || 2, '0'); };
    return (h ? p(h) + ':' : '') + p(m) + ':' + p(s) + '.' + p(r, 3);
  }
  function parseTargetSec() {
    var raw = String($('#target').value || '').trim(), unit = $('#targetUnit').value;
    if (raw.indexOf(':') >= 0) {
      var parts = raw.split(':').map(parseFloat); if (parts.some(isNaN)) return NaN;
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return NaN;
    }
    var v = parseFloat(raw); if (!isFinite(v)) return NaN;
    if (unit === 'ms') return v / 1000; if (unit === 'min') return v * 60; return v;
  }
  var DEFAULT_QUICK = '1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 24, 30, 36, 48, 60, 72, 90, 120';
  function quickList() {
    var arr = String($('#quickInput').value || '').split(/[,，\s;]+/).map(parseFloat).filter(function (v) { return isFinite(v) && v >= 0; });
    var seen = {}, out = []; arr.forEach(function (v) { if (!seen[v]) { seen[v] = 1; out.push(v); } });
    return out.length ? out.sort(function (a, b) { return a - b; }) : [1, 2, 4, 8, 12, 24, 30, 60];
  }
  function renderQuick(fps, curFrames) {
    $('#tblMeta').textContent = fmt(fps, 3) + ' FPS · 每帧 ' + fmt(1000 / fps, 3) + ' ms';
    var h = '<thead><tr><th>帧数</th><th class="num">时长（秒）</th><th class="num">时长（毫秒）</th><th class="num">时间码</th></tr></thead><tbody>';
    quickList().forEach(function (n) { var s = n / fps; h += '<tr' + (n === curFrames ? ' class="selrow"' : '') + '><td><b>' + n + '</b> 帧</td><td class="num">' + fmt(s, 4) + ' s</td><td class="num">' + fmt(s * 1000, 2) + ' ms</td><td class="num">' + tc(s) + '</td></tr>'; });
    h += '</tbody>'; $('#quick').innerHTML = h;
  }

  var timelineRows = [], segRows = [];
  function buildTimeline(fps, startFrame) {
    var pre = Math.max(0, Math.round(nv($('#segPre'), 0))), loop = Math.max(0, Math.round(nv($('#segLoop'), 0))), loops = Math.max(0, Math.round(nv($('#segLoops'), 0))), post = Math.max(0, Math.round(nv($('#segPost'), 0)));
    var dt = 1 / fps, rows = [], segs = [], t = 0;
    function addSeg(name, frames, loopIdx) {
      var s0 = t, f0 = startFrame + rows.length;
      for (var i = 0; i < frames; i++) rows.push({ n: rows.length + 1, phase: name, loop: loopIdx || 0, startMs: t * 1000, endMs: (t + dt) * 1000, startCode: tc(t), endCode: tc(t + dt), frameNo: startFrame + rows.length, local: i + 1 });
      t += frames * dt;
      segs.push({ name: loopIdx ? name + ' · 第 ' + loopIdx + ' 次' : name, frames: frames, start: s0, end: t, f0: f0, f1: f0 + frames - 1 });
    }
    if (pre > 0) addSeg('前摇', pre);
    for (var l = 1; l <= loops; l++) if (loop > 0) addSeg('循环', loop, loops > 1 ? l : 0);
    if (post > 0) addSeg('收招', post);
    segRows = segs; timelineRows = rows;
    var totalFrames = pre + loop * loops + post, totalSec = totalFrames / fps;
    $('#segFrames').textContent = totalFrames + ' 帧';
    $('#segTotal').textContent = GK.round(totalSec, 4) + ' s';
    $('#segCode').textContent = tc(totalSec);
    $('#segMs').textContent = GK.fmt(totalSec * 1000, 2) + ' ms';
    $('#segPill').textContent = pre + ' + ' + loop + '×' + loops + ' + ' + post + ' = ' + totalFrames + ' 帧';
    var sh = '';
    segs.forEach(function (s) { sh += '<tr><td><b>' + s.name + '</b></td><td class="num">' + s.frames + '</td><td class="num">' + tc(s.start) + '</td><td class="num">' + tc(s.end) + '</td><td class="num">' + fmt(s.end - s.start, 4) + ' s</td><td class="num">' + s.f0 + '</td><td class="num">' + s.f1 + '</td></tr>'; });
    if (!segs.length) sh = '<tr><td colspan="7" class="muted">前摇、循环、收招都为 0 帧</td></tr>';
    $('#segBody').innerHTML = sh;
    var maxShow = Math.min(rows.length, 400);
    var th = '<thead><tr><th>序号</th><th>阶段</th><th>循环</th><th>帧序号</th><th class="num">开始 ms</th><th class="num">结束 ms</th><th class="num">开始时间码</th><th class="num">结束时间码</th></tr></thead><tbody>';
    for (var r = 0; r < maxShow; r++) { var row = rows[r]; th += '<tr><td class="num">' + row.n + '</td><td>' + row.phase + '</td><td class="num">' + (row.loop || '—') + '</td><td class="num">' + row.frameNo + '</td><td class="num">' + fmt(row.startMs, 2) + '</td><td class="num">' + fmt(row.endMs, 2) + '</td><td class="num">' + row.startCode + '</td><td class="num">' + row.endCode + '</td></tr>'; }
    if (!rows.length) th += '<tr><td colspan="8" class="muted">没有帧，请填写前摇 / 循环 / 收招帧数</td></tr>';
    th += '</tbody>'; $('#tlTbl').innerHTML = th;
    $('#tlMeta').textContent = rows.length + ' 帧' + (rows.length > maxShow ? '（表内仅显示前 ' + maxShow + '，导出为全部）' : '');
  }

  function calc(src) {
    var fps = nv($('#fps'), 24);
    if (fps <= 0) { GK.toast('帧率必须大于 0', 'err'); fps = 24; $('#fps').value = 24; }
    $('#fpsMeta').textContent = fmt(fps, 3) + ' FPS';
    $('#sFrameMs').textContent = fmt(1000 / fps, 3) + ' ms'; $('#sFrameS').textContent = fmt(1 / fps, 4) + ' s'; $('#sPerSec').textContent = fmt(fps, 3) + ' 帧';
    Array.prototype.forEach.call(root.querySelectorAll('#fpsPresets button'), function (b) { b.classList.toggle('on', Math.abs(parseFloat(b.dataset.f) - fps) < 1e-9); });
    // 单帧毫秒反推 FPS
    var fms = Math.max(0.001, parseFloat($('#frameMsIn').value) || 1000 / fps);
    var fpsBack = 1000 / fms;
    $('#sFpsBack').textContent = fmt(fpsBack, 3) + ' FPS';
    $('#useFpsBack').dataset.fps = fpsBack;

    // ① 正向
    var frames = Math.max(0, Math.floor(nv($('#frames'), 0))), loops = Math.max(1, Math.floor(nv($('#loops'), 1))), startFrame = Math.max(0, Math.floor(nv($('#startFrame'), 0)));
    var total = frames * loops, sec = total / fps, ms = sec * 1000;
    $('#oCode').textContent = tc(sec); $('#oS').textContent = GK.round(sec, 4) + ' s'; $('#oMs').textContent = GK.fmt(ms, 2) + ' ms';
    var a = '[正向：帧数 → 时长]\n  帧率 = ' + fmt(fps, 3) + ' FPS\n  单帧间隔 = ' + fmt(1000 / fps, 3) + ' ms\n  起始帧偏移 = ' + startFrame + '（起始时间 ' + tc(startFrame / fps) + '）\n  帧数 = ' + frames + ' 帧 × ' + loops + ' 次循环 = ' + total + ' 帧\n  播放区间 = 帧 #' + startFrame + ' → #' + (startFrame + total) + '\n  总时长 = ' + fmt(sec, 4) + ' s（' + fmt(ms, 2) + ' ms）\n  时间码 = ' + tc(sec);
    $('#outA').textContent = a;
    $('#loopHint').textContent = (loops > 1 ? '单次 ' + fmt(frames / fps, 4) + ' s，循环 ' + loops + ' 次共 ' + fmt(sec, 4) + ' s' : '') + (startFrame ? ' · 起始偏移 ' + startFrame + ' 帧' : '');

    // ② 反向
    var rawTarget = parseTargetSec(); if (!isFinite(rawTarget)) rawTarget = 0;
    var mode = $('#roundMode').value, exact = rawTarget * fps, needF;
    if (mode === 'floor') needF = Math.floor(exact + 1e-9); else if (mode === 'round') needF = Math.round(exact); else needF = Math.ceil(exact - 1e-9);
    needF = Math.max(0, needF);
    var actual = needF / fps, diffMs = (actual - rawTarget) * 1000;
    var modeLab = mode === 'floor' ? '向下取整' : mode === 'round' ? '四舍五入' : '向上取整';
    $('#rFrames').textContent = needF + ' 帧';
    $('#rFramesLab').textContent = '所需帧数（' + modeLab + '）';
    $('#rActual').textContent = GK.round(actual, 4) + ' s';
    $('#rDiff').textContent = (diffMs >= -1e-6 ? '+' : '') + GK.fmt(diffMs, 2) + ' ms';
    $('#cpB').dataset.frames = needF;
    var b = '[反向：目标时长 → 帧数]\n  目标时长 = ' + fmt(rawTarget, 4) + ' s（' + fmt(rawTarget * 1000, 2) + ' ms）\n  帧率 = ' + fmt(fps, 3) + ' FPS\n  精确帧数 = ' + fmt(exact, 4) + ' 帧\n  ' + modeLab + ' = ' + needF + ' 帧\n  实际时长 = ' + fmt(actual, 4) + ' s（' + fmt(actual * 1000, 2) + ' ms）\n  与目标差值 = ' + (diffMs >= 0 ? '+' : '') + fmt(diffMs, 3) + ' ms';
    $('#outB').textContent = b; $('#cpB').dataset.text = b; $('#cpA').dataset.text = a;

    // ③ 分段 + 时间表
    buildTimeline(fps, startFrame);

    renderQuick(fps, frames);
  }

  root.addEventListener('input', function (e) {
    if (e.target.id === 'target' || e.target.id === 'targetUnit' || e.target.id === 'roundMode' || e.target.id === 'frameMsIn' || e.target.id === 'segPre' || e.target.id === 'segLoop' || e.target.id === 'segLoops' || e.target.id === 'segPost' || e.target.id === 'frames' || e.target.id === 'loops' || e.target.id === 'startFrame' || e.target.id === 'quickInput' || e.target.id === 'fps') calc();
  });
  $('#targetUnit').addEventListener('change', calc);
  $('#roundMode').addEventListener('change', calc);
  $('#fpsPresets').addEventListener('click', function (e) { var b = e.target.closest('button[data-f]'); if (!b) return; $('#fps').value = b.dataset.f; calc(); });
  $('#tgtPresets').addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (!b) return; $('#target').value = b.dataset.t; $('#targetUnit').value = 's'; calc(); });
  $('#useFpsBack').onclick = function () { var v = parseFloat(this.dataset.fps); if (isFinite(v) && v > 0) { $('#fps').value = Math.round(v * 1000) / 1000; calc(); GK.toast('已套用帧率 ' + fmt(v, 3) + ' FPS'); } };
  $('#resetQuick').onclick = function () { $('#quickInput').value = DEFAULT_QUICK; calc(); };
  $('#cpA').onclick = function () { GK.copy($('#cpA').dataset.text || ''); };
  $('#cpB').onclick = function () { GK.copy($('#cpB').dataset.text || ''); };
  $('#useFrames').onclick = function () { $('#frames').value = $('#cpB').dataset.frames || '0'; $('#loops').value = 1; calc(); GK.toast('已填入左侧帧数'); };
  $('#dlCsv').onclick = function () {
    if (!timelineRows.length) { GK.toast('没有可导出的帧，请填写分段帧数', 'err'); return; }
    var fps = nv($('#fps'), 24), lines = ['index,phase,loop,frame_no,local_frame,start_ms,end_ms,duration_ms,start_timecode,end_timecode,fps'];
    timelineRows.forEach(function (r) { lines.push([r.n, r.phase, r.loop || '', r.frameNo, r.local, r.startMs.toFixed(3), r.endMs.toFixed(3), (r.endMs - r.startMs).toFixed(3), r.startCode, r.endCode, fps].join(',')); });
    GK.download('anim-timeline-' + Math.round(1000 / fps) + 'fps.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
    GK.toast('已导出 ' + timelineRows.length + ' 帧时间表');
  };
  calc();
});