/* 帧率 ↔ 时间（毫秒/秒）换算 v2 */
GK.registerTool('fps-time', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">帧率设置 <small>FRAME RATE</small></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:14px;flex-wrap:wrap">
        <label class="f" style="max-width:170px"><span>帧率 FPS <em>frames / second</em></span><input type="number" id="fps" value="60" min="0.001" step="any"></label>
        <div class="f" style="flex:none"><span>常用帧率</span><div class="seg" id="fpsPresets" style="flex-wrap:wrap">
          <button data-f="8">8</button><button data-f="12">12</button><button data-f="24">24</button><button data-f="25">25</button><button data-f="30">30</button><button data-f="50">50</button><button data-f="60" class="on">60</button><button data-f="90">90</button><button data-f="120">120</button><button data-f="144">144</button><button data-f="240">240</button>
        </div></div>
        <div class="stat-row" style="flex:1;min-width:260px">
          <div class="stat"><b id="sFrameMs">16.667 ms</b><span>单帧时长</span></div>
          <div class="stat"><b id="sFrameS">0.0167 s</b><span>单帧（秒）</span></div>
          <div class="stat"><b id="sDesc">60 帧 / 秒</b><span>1 秒包含帧数</span></div>
        </div>
      </div>
      <div class="rowf" style="margin-top:10px;align-items:flex-end;gap:14px;flex-wrap:wrap">
        <label class="f" style="max-width:200px"><span>单帧毫秒 → 反推 FPS</span><input type="number" id="frameMsIn" value="16.667" min="0.0001" step="any"></label>
        <div class="stat" style="flex:1;max-width:220px"><b id="sFpsBack">60 FPS</b><span>由单帧毫秒反推帧率</span></div>
        <button class="btn sm" id="useFpsBack">采用此帧率</button>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">① 帧数 → 时间 <small>FRAMES → TIME</small></div>
      <div class="tpanel-b">
        <div class="g3">
          <label class="f"><span>帧数（frames）</span><input type="number" id="frames" value="12" min="0" step="any"></label>
          <label class="f"><span>循环次数</span><input type="number" id="loops" value="1" min="1" step="1"></label>
          <label class="f"><span>每轮间隔（ms）</span><input type="number" id="gapMs" value="0" min="0" step="any"></label>
        </div>
        <div class="stat-row" style="margin-top:10px">
          <div class="stat"><b id="oMs">200 ms</b><span>总时长（毫秒）</span></div>
          <div class="stat"><b id="oS">0.2 s</b><span>总时长（秒）</span></div>
          <div class="stat"><b id="oCode">00:00.200</b><span>时间码</span></div>
        </div>
        <div class="out" id="outA" style="margin-top:10px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpA">复制结果</button></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">② 时间 → 帧数 <small>TIME → FRAMES</small></div>
      <div class="tpanel-b">
        <div class="rowf">
          <label class="f"><span>时长（毫秒 ms）</span><input type="number" id="msIn" value="500" min="0" step="any"></label>
          <label class="f"><span>或 时长（秒 s）</span><input type="number" id="sIn" value="0.5" min="0" step="any"></label>
        </div>
        <div class="stat-row" style="margin-top:10px">
          <div class="stat acc"><b id="fCeil">30 帧</b><span>向上取整（推荐）</span></div>
          <div class="stat"><b id="fFloor">30 帧</b><span>向下取整</span></div>
          <div class="stat"><b id="fExact">30</b><span>精确帧数</span></div>
        </div>
        <div class="out" id="outB" style="margin-top:10px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpB">复制结果</button><button class="btn sm ghost" id="syncMs">用毫秒同步秒</button></div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">③ 时间码 ⇄ 帧号 <small>TIMECODE → FRAME</small></div>
      <div class="tpanel-b">
        <div class="rowf">
          <label class="f"><span>时间码 <em>HH:MM:SS.mmm / 秒 / 毫秒</em></span><input type="text" id="tcIn" class="mono" value="00:00:12.500" spellcheck="false"></label>
          <label class="f" style="max-width:150px"><span>帧号（从 0 开始）</span><input type="number" id="frameIdx" value="180" min="0" step="1"></label>
        </div>
        <div class="out" id="outC" style="margin-top:10px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpC">复制结果</button></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">④ 渲染帧 / 逻辑 Tick 换算 <small>TICK RATES</small></div>
      <div class="tpanel-b">
        <div class="g3">
          <label class="f"><span>渲染 FPS</span><input type="number" id="tickRender" value="60" min="0.001" step="any"></label>
          <label class="f"><span>服务端 Tick（Hz）</span><input type="number" id="tickServer" value="20" min="0.001" step="any"></label>
          <label class="f"><span>物理 Tick（Hz）</span><input type="number" id="tickPhysics" value="50" min="0.001" step="any"></label>
        </div>
        <div class="rowf">
          <label class="f"><span>换算时长（秒）</span><input type="number" id="tickSec" value="10" min="0" step="any"></label>
          <label class="f"><span>服务端 Tick → 渲染帧 / 物理 Tick</span><input type="text" id="tickCounts" class="mono" value="1" placeholder="如 1, 3, 20"></label>
        </div>
        <div class="out" id="outTick" style="margin-top:10px"></div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">⑤ 多段时长相加 <small>DURATION SUM</small></div>
      <div class="tpanel-b">
        <label class="f"><span>每段一行或逗号分隔，支持 1.5s / 250ms / 00:00:03.250 / 纯数字=秒</span>
          <textarea id="durList" class="code" rows="3" spellcheck="false">1.5s
250ms
00:00:03.250
2</textarea></label>
        <div class="out" id="outSum" style="margin-top:10px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpSum">复制结果</button></div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">帧率速查表（可自定义档位） <small>CHEATSHEET</small><span class="ph-r"><button class="btn xs" id="dlTable">导出 CSV</button></span></div>
      <div class="tpanel-b">
        <div class="g2">
          <label class="f"><span>帧率档位（逗号分隔）</span><input type="text" id="tblFps" class="mono" value="8,12,24,25,30,50,60,120,144" spellcheck="false"></label>
          <label class="f"><span>帧数档位（逗号分隔）</span><input type="text" id="tblFrames" class="mono" value="1,2,3,5,10,15,24,30,60" spellcheck="false"></label>
        </div>
        <div class="tbl-wrap" style="max-height:250px;margin-top:8px"><table class="tbl" id="quick"></table></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function nv(el, def) { var v = parseFloat(el.value); return isFinite(v) ? v : def; }
  function fmt(v, d) { return String(GK.round(v, d)); }

  function parseTime(t) {
    t = String(t || '').trim();
    if (!t) return NaN;
    var m = t.match(/^(\d+):(\d+(?:\.\d+)?)(?::(\d+(?:\.\d+)?))?$/);
    if (m) {
      if (m[3] != null) return (+m[1]) * 3600000 + (+m[2]) * 60000 + parseFloat(m[3]) * 1000;
      return (+m[1]) * 60000 + parseFloat(m[2]) * 1000;
    }
    if (/ms$/i.test(t)) return parseFloat(t);
    if (/s$/i.test(t)) return parseFloat(t) * 1000;
    return parseFloat(t) * 1000;
  }
  function parseList(str, def) {
    var arr = String(str || '').split(/[,，\s]+/).map(parseFloat).filter(function (x) { return isFinite(x) && x > 0; });
    return arr.length ? arr : def;
  }

  function renderQuick() {
    var cur = nv($('#fps'), 60);
    var cols = parseList($('#tblFps').value, [24, 30, 60, 120]);
    if (cur > 0 && cols.indexOf(cur) < 0) cols.push(cur);
    cols.sort(function (a, b) { return a - b; });
    var frames = parseList($('#tblFrames').value, [1, 2, 3, 5, 10, 15, 24, 30, 60]);
    var h = '<thead><tr><th>帧数</th>' + cols.map(function (c) { return '<th class="num">' + c + ' FPS</th>'; }).join('') + '</tr></thead><tbody>';
    frames.forEach(function (n) {
      h += '<tr><td class="num">' + n + ' 帧</td>' + cols.map(function (c) {
        var ms = n / c * 1000;
        return '<td class="num">' + fmt(ms, 2) + ' ms<br><span class="muted">' + fmt(ms / 1000, 4) + ' s</span></td>';
      }).join('') + '</tr>';
    });
    h += '</tbody>';
    $('#quick').innerHTML = h;
    root._tbl = { cols: cols, frames: frames };
  }

  function calc(src) {
    var fps = nv($('#fps'), 60);
    if (fps <= 0) { fps = 60; $('#fps').value = 60; }
    $('#sFrameMs').textContent = fmt(1000 / fps, 3) + ' ms';
    $('#sFrameS').textContent = fmt(1 / fps, 4) + ' s';
    $('#sDesc').textContent = fmt(fps, 3) + ' 帧 / 秒';
    // 单帧毫秒 → FPS
    if (src === 'fps') $('#frameMsIn').value = GK.round(1000 / fps, 4);
    var fms = nv($('#frameMsIn'), 1000 / fps);
    if (fms <= 0) fms = 1000 / fps;
    $('#sFpsBack').textContent = fmt(1000 / fms, 3) + ' FPS';
    // ① 帧数 → 时间
    var frames = Math.max(0, nv($('#frames'), 0)), loops = Math.max(1, Math.floor(nv($('#loops'), 1))), gap = Math.max(0, nv($('#gapMs'), 0));
    var totalFrames = frames * loops;
    var playMs = totalFrames / fps * 1000, gapMs = gap * (loops - 1), ms = playMs + gapMs, s = ms / 1000;
    $('#oMs').textContent = GK.fmt(ms, 3) + ' ms';
    $('#oS').textContent = GK.round(s, 4) + ' s';
    $('#oCode').textContent = GK.hhmmss(ms);
    var a = '[帧数 → 时间]\n  帧率 = ' + fmt(fps, 3) + ' FPS\n  帧数 = ' + fmt(frames, 2) + ' 帧 × ' + loops + ' 次循环 = ' + fmt(totalFrames, 2) + ' 帧\n  每轮间隔 = ' + fmt(gap, 2) + ' ms × ' + (loops - 1) + ' 次 = ' + fmt(gapMs, 2) + ' ms\n  总时长 = ' + fmt(ms, 3) + ' ms = ' + fmt(s, 4) + ' s\n  时间码 = ' + GK.hhmmss(ms);
    $('#outA').textContent = a;
    // ② 时间 → 帧数
    if (src === 'ms') { $('#sIn').value = GK.round(nv($('#msIn'), 0) / 1000, 6); }
    else if (src === 's') { $('#msIn').value = GK.round(nv($('#sIn'), 0) * 1000, 4); }
    var ms2 = Math.max(0, nv($('#msIn'), 0));
    var exact = ms2 / 1000 * fps;
    $('#fExact').textContent = fmt(exact, 3) + ' 帧';
    $('#fFloor').textContent = Math.floor(exact + 1e-9) + ' 帧';
    $('#fCeil').textContent = Math.ceil(exact - 1e-9) + ' 帧';
    var b = '[时间 → 帧数]\n  时长 = ' + fmt(ms2, 3) + ' ms = ' + fmt(ms2 / 1000, 4) + ' s\n  帧率 = ' + fmt(fps, 3) + ' FPS\n  精确帧数 = ' + fmt(exact, 3) + ' 帧\n  向上取整 = ' + Math.ceil(exact - 1e-9) + ' 帧\n  向下取整 = ' + Math.floor(exact + 1e-9) + ' 帧\n  向上取整后实际时长 = ' + fmt(Math.ceil(exact - 1e-9) / fps * 1000, 3) + ' ms';
    $('#outB').textContent = b;
    // ③ 时间码 ⇄ 帧号
    var tcMs = parseTime($('#tcIn').value);
    var tcOk = isFinite(tcMs) && tcMs >= 0;
    var frIdx = Math.max(0, Math.floor(nv($('#frameIdx'), 0)));
    var fi = frIdx / fps * 1000;
    var c = '[时间码 → 帧号]\n  ' + (tcOk ? '时间码 ' + $('#tcIn').value.trim() + ' = ' + fmt(tcMs, 3) + ' ms\n  精确帧号 = ' + fmt(tcMs / 1000 * fps, 3) + '（从 0 计）\n  所在帧 = 第 ' + Math.floor(tcMs / 1000 * fps + 1e-9) + ' 帧（从 0 计）\n  向上取整帧 = ' + Math.ceil(tcMs / 1000 * fps - 1e-9) + ' 帧' : '时间码格式无法识别') +
      '\n[帧号 → 毫秒 / 时间码]\n  第 ' + frIdx + ' 帧（从 0 计，即第 ' + (frIdx + 1) + ' 帧显示时刻）\n  起始毫秒 = ' + fmt(fi, 3) + ' ms\n  结束毫秒 = ' + fmt(fi + 1000 / fps, 3) + ' ms\n  时间码 = ' + GK.hhmmss(fi) + '\n  帧率倒数 = ' + fmt(1000 / fps, 3) + ' ms/帧';
    $('#outC').textContent = c;
    // ④ Tick 换算
    var rHz = Math.max(0.001, nv($('#tickRender'), 60));
    if (src === 'fps') $('#tickRender').value = GK.round(fps, 4);
    var sHz = Math.max(0.001, nv($('#tickServer'), 20)), pHz = Math.max(0.001, nv($('#tickPhysics'), 50));
    var sec = Math.max(0, nv($('#tickSec'), 0));
    if (src === 'fps') rHz = fps;
    var counts = String($('#tickCounts').value || '1').split(/[,，\s]+/).map(parseFloat).filter(function (x) { return isFinite(x) && x >= 0; });
    if (!counts.length) counts = [1];
    var tick = '[Tick / 渲染帧换算]\n  ' + fmt(sec, 3) + ' 秒内：渲染 ' + fmt(sec * rHz, 2) + ' 帧 · 服务端 ' + fmt(sec * sHz, 2) + ' tick · 物理 ' + fmt(sec * pHz, 2) + ' tick\n  1 秒 = 渲染 ' + fmt(rHz, 3) + ' 帧 = 服务端 ' + fmt(sHz, 3) + ' tick = 物理 ' + fmt(pHz, 3) + ' tick\n  服务端 1 tick = ' + fmt(1000 / sHz, 3) + ' ms ，物理 1 tick = ' + fmt(1000 / pHz, 3) + ' ms\n  换算：1 服务端 tick ≈ ' + fmt(rHz / sHz, 3) + ' 渲染帧 ≈ ' + fmt(pHz / sHz, 3) + ' 物理 tick';
    counts.forEach(function (n) {
      tick += '\n  ' + n + ' 个服务端 tick = ' + fmt(n / sHz * 1000, 2) + ' ms = ' + fmt(n * rHz / sHz, 3) + ' 渲染帧 = ' + fmt(n * pHz / sHz, 3) + ' 物理 tick';
    });
    $('#outTick').textContent = tick;
    // ⑤ 多段相加
    var parts = $('#durList').value.split(/[\n,，]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var sum = 0, okAll = true, rows = [];
    parts.forEach(function (p) { var v = parseTime(p); if (!isFinite(v) || v < 0) okAll = false; else { sum += v; rows.push(p + ' = ' + fmt(v, 2) + ' ms'); } });
    var sumOut = '[多段时长相加]\n' + (rows.length ? rows.join('\n') : '（没有可识别的时间段）') + '\n  合计 = ' + fmt(sum, 3) + ' ms = ' + fmt(sum / 1000, 4) + ' s = ' + GK.hhmmss(sum) + '\n  折合帧数（' + fmt(fps, 2) + ' FPS）= ' + fmt(sum / 1000 * fps, 3) + ' 帧 → 向上取整 ' + Math.ceil(sum / 1000 * fps - 1e-9) + ' 帧' + (okAll ? '' : '\n  注意：有无法识别的片段被忽略');
    $('#outSum').textContent = sumOut;
    renderQuick();
    root._last = { a: a, b: b, c: c, tick: tick, sum: sumOut };
  }

  root.addEventListener('input', function (e) {
    if (e.target.id === 'msIn') calc('ms');
    else if (e.target.id === 'sIn') calc('s');
    else if (e.target.id === 'frameMsIn') calc('frameMs');
    else if (e.target.id === 'fps') {
      Array.prototype.forEach.call(root.querySelectorAll('#fpsPresets button'), function (b) { b.classList.toggle('on', parseFloat(b.dataset.f) === nv($('#fps'), 60)); });
      calc('fps');
    } else calc();
  });
  $('#fpsPresets').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]'); if (!b) return;
    $('#fps').value = b.dataset.f;
    Array.prototype.forEach.call(root.querySelectorAll('#fpsPresets button'), function (x) { x.classList.toggle('on', x === b); });
    calc('fps');
  });
  $('#useFpsBack').onclick = function () { var v = nv($('#frameMsIn'), 0); if (v > 0) { $('#fps').value = GK.round(1000 / v, 4); calc('fps'); GK.toast('已采用反推帧率'); } };
  $('#syncMs').onclick = function () { $('#sIn').value = GK.round(nv($('#msIn'), 0) / 1000, 6); calc(); };
  $('#cpA').onclick = function () { GK.copy(root._last.a); };
  $('#cpB').onclick = function () { GK.copy(root._last.b); };
  $('#cpC').onclick = function () { GK.copy(root._last.c); };
  $('#cpSum').onclick = function () { GK.copy(root._last.sum); };
  $('#dlTable').onclick = function () {
    var t = root._tbl, lines = ['frames,' + t.cols.map(function (c) { return c + 'fps_ms'; }).join(',')];
    t.frames.forEach(function (n) { lines.push(n + ',' + t.cols.map(function (c) { return GK.round(n / c * 1000, 3); }).join(',')); });
    GK.download('fps-time-table.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
  };
  ctx.onTheme(calc);
  calc();
});