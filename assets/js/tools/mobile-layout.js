/* 手机安全区 + 触屏按键布局：横屏画布拖拽虚拟键、安全区 / 拇指热区 / 44px 触控检查、多分辨率导出 */
GK.registerTool('mobile-layout', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var W = 1280, H = 720, safe = { top: 20, bottom: 20, left: 44, right: 44 }, notch = '左', controls = [], selId = null, nextId = 1, drag = null;
  var RES = [{ name: '1280x720', w: 1280, h: 720 }, { name: '1920x1080', w: 1920, h: 1080 }, { name: '2340x1080', w: 2340, h: 1080 }, { name: '2532x1170', w: 2532, h: 1170 }, { name: '2400x1080', w: 2400, h: 1080 }, { name: '2560x1440', w: 2560, h: 1440 }];
  var TYPES = ['摇杆', '攻击', '跳跃', '技能', '交互', '背包', '自定义'];
  var TYPE_COLORS = { '摇杆': '#4fb58a', '攻击': '#e07b5a', '跳跃': '#4fa3d8', '技能': '#9b7be0', '交互': '#c4a35a', '背包': '#7d8fa8', '自定义': '#5ac8c8' };
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">屏幕与安全区 <small>MOBILE SAFE AREA · TOUCH LAYOUT · 横屏</small><span class="ph-r"><span class="pill acc" id="mlPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:140px;margin:0"><span>屏幕比例</span><select id="mlAspect"><option value="16:9">16:9（1280×720）</option><option value="19.5:9">19.5:9（1560×720）</option><option value="20:9">20:9（1600×720）</option><option value="4:3">4:3（960×720）</option><option value="custom">自定义</option></select></label>
        <label class="f" style="width:100px;margin:0"><span>宽 <em>px</em></span><input type="number" id="mlW" min="320" max="4000" step="1" value="1280"></label>
        <label class="f" style="width:100px;margin:0"><span>高 <em>px</em></span><input type="number" id="mlH" min="240" max="3000" step="1" value="720"></label>
        <label class="f" style="width:120px;margin:0"><span>刘海位置</span><select id="mlNotch"><option value="左">左侧（横屏）</option><option value="右">右侧（横屏）</option><option value="顶">顶部</option><option value="无">无刘海</option></select></label>
        <span style="width:1px;height:28px;background:var(--line);margin:0 2px"></span>
        <label class="f" style="width:86px;margin:0"><span>安全区上 <em>px</em></span><input type="number" id="mlSafeT" min="0" max="400" step="1" value="20"></label>
        <label class="f" style="width:86px;margin:0"><span>安全区下</span><input type="number" id="mlSafeB" min="0" max="400" step="1" value="20"></label>
        <label class="f" style="width:86px;margin:0"><span>安全区左</span><input type="number" id="mlSafeL" min="0" max="400" step="1" value="44"></label>
        <label class="f" style="width:86px;margin:0"><span>安全区右</span><input type="number" id="mlSafeR" min="0" max="400" step="1" value="44"></label>
        <button class="btn sm primary" id="mlStd">应用标准横屏布局</button>
        <button class="btn sm ghost" id="mlAdd">新增按键</button>
      </div>
      <div class="hint" style="margin-top:8px">在画布上直接拖动按键调整位置，点击选中后可改数值。安全区是刘海、圆角、底部手势条以内的可用区域；基准 720 高时最小触控尺寸建议 44 px，分辨率按高度等比换算。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">布局预览 <small>DRAG TO MOVE</small><span class="ph-r"><span class="pill" id="mlAspectPill">—</span></span></div>
        <div class="tpanel-b"><div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--field)"><canvas id="mlCanvas" style="display:block;width:100%;touch-action:none;cursor:default"></canvas></div><div class="hint" id="mlCanvasHint" style="margin-top:6px">橙色虚线是安全区；左 / 右下角的淡色区域是拇指热区；红色描边表示越出安全区或尺寸过小。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">检查结果 <small>SAFE AREA · THUMB ZONE · 44PX</small><span class="ph-r"><span class="pill" id="mlValidPill">—</span></span></div>
        <div class="tpanel-b"><div class="out" id="mlOut" style="min-height:76px;font-size:12px;line-height:1.8">—</div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">按键列表 <small>CONTROLS</small><span class="ph-r"><span class="pill" id="mlCnt">0 项</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:350px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>名称</th><th style="width:78px">类型</th><th class="num" style="width:66px">X</th><th class="num" style="width:66px">Y</th><th class="num" style="width:64px">直径</th><th style="width:32px"></th></tr></thead><tbody id="mlBody"></tbody></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">多分辨率坐标导出 <small>RESOLUTION PRESETS</small></div>
        <div class="tpanel-b">
          <div class="rowf"><button class="btn sm primary" id="mlCsv">导出 CSV</button><button class="btn sm" id="mlJson">导出 JSON</button><span class="hint" style="margin:0;flex:1">按归一化坐标换算到 6 种常见横屏分辨率。</span></div>
          <div class="hint" style="margin-top:8px;line-height:1.8">导出分辨率：1280×720、1920×1080、2340×1080、2532×1170、2400×1080、2560×1440。每项按键中心按 (X / 基准宽, Y / 基准高) 等比映射，直径按高度比例缩放。</div>
        </div>
      </div>
    </div>
  </div>`;

  function safeRect() { return { l: safe.left, t: safe.top, r: W - safe.right, b: H - safe.bottom }; }
  function minTouch() { return 44 * (H / 720); }
  function standardControls() {
    var arr = [
      { name: '移动摇杆', type: '摇杆', x: 130, y: H - 132, d: 112 },
      { name: '攻击', type: '攻击', x: W - 112, y: H - 106, d: 80 },
      { name: '跳跃', type: '跳跃', x: W - 206, y: H - 176, d: 68 },
      { name: '技能一', type: '技能', x: W - 112, y: H - 222, d: 64 },
      { name: '技能二', type: '技能', x: W - 210, y: H - 282, d: 60 },
      { name: '交互', type: '交互', x: W - 300, y: H - 132, d: 60 },
      { name: '背包', type: '背包', x: W - 86, y: 86, d: 56 }
    ];
    arr.forEach(function (c) { c.id = 'c' + (nextId++); });
    return arr;
  }
  function setDims(w, h) {
    W = Math.max(320, Math.min(4000, Math.round(w) || 1280)); H = Math.max(240, Math.min(3000, Math.round(h) || 720));
    $('#mlW').value = W; $('#mlH').value = H;
  }
  function applyAspect(val, keepControls) {
    var oldW = W, oldH = H;
    if (val === '16:9') setDims(1280, 720); else if (val === '19.5:9') setDims(1560, 720); else if (val === '20:9') setDims(1600, 720); else if (val === '4:3') setDims(960, 720); else { setDims(parseFloat($('#mlW').value) || 1280, parseFloat($('#mlH').value) || 720); }
    // 非自定义时锁定宽高输入
    var dis = val !== 'custom'; $('#mlW').disabled = dis; $('#mlH').disabled = dis;
    if (keepControls) {
      // 把左侧摇杆留在左边，其余按新旧宽度差平移保持靠右
      var dx = W - oldW; controls.forEach(function (c) { if (c.type === '摇杆' || c.x < oldW * 0.5) { /* 左侧元素不动 */ } else c.x += dx; clampControl(c); });
    }
    $('#mlAspectPill').textContent = W + ' × ' + H + ' · ' + (W / H).toFixed(3);
    fitCanvas(); renderAll();
  }
  function clampControl(c) { var r = c.d / 2; c.x = Math.max(r, Math.min(W - r, c.x)); c.y = Math.max(r, Math.min(H - r, c.y)); }
  function fitCanvas() {
    var cv = $('#mlCanvas'); var cw = Math.max(200, cv.parentElement.clientWidth || 600); var ch = Math.round(cw * H / W);
    cv.style.height = ch + 'px'; cv.style.aspectRatio = String(W) + ' / ' + String(H);
  }
  function issuesOf(c) {
    var list = [], r = c.d / 2, sr = safeRect(), mt = minTouch();
    if (Math.abs(c.d - mt) < 0.01) { /* ok */ }
    if (c.d + 0.01 < mt) list.push('直径 ' + c.d.toFixed(0) + ' px < 建议 ' + mt.toFixed(1) + ' px');
    if (c.x - r < sr.l - 0.5 || c.x + r > sr.r + 0.5 || c.y - r < sr.t - 0.5 || c.y + r > sr.b + 0.5) list.push('超出安全区');
    var inLeft = c.x < W * 0.45 && c.y > H * 0.4, inRight = c.x > W * 0.55 && c.y > H * 0.4;
    if (c.type === '摇杆' && !inLeft) list.push('摇杆建议放在左下拇指热区');
    if ((c.type === '攻击' || c.type === '跳跃' || c.type === '技能' || c.type === '交互') && !inRight) list.push('操作键建议放在右下拇指热区');
    return list;
  }
  function renderChecks() {
    var mt = minTouch(), bad = 0; var rows = '';
    controls.forEach(function (c) {
      var is = issuesOf(c); if (is.length) bad++;
      rows += '<div style="margin-bottom:4px"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + (TYPE_COLORS[c.type] || '#888') + ';margin-right:5px"></i><b>' + GK.esc(c.name || '未命名') + '</b>（' + c.type + '，' + c.x.toFixed(0) + ',' + c.y.toFixed(0) + '）：' + (is.length ? '<span style="color:#e05d5d">' + is.map(GK.esc).join('；') + '</span>' : '<span style="color:#4fb58a">通过</span>') + '</div>';
    });
    $('#mlOut').innerHTML = controls.length ? rows : '还没有按键，点上方“新增按键”或“应用标准横屏布局”。';
    var badge = !controls.length ? '—' : bad ? bad + ' 项需调整' : '全部通过';
    $('#mlValidPill').textContent = badge; $('#mlValidPill').style.color = !controls.length ? '' : (bad ? '#e0a04d' : '#4fb58a');
    $('#mlPill').textContent = W + '×' + H + ' · ' + controls.length + ' 个按键 · 最小触控 ' + mt.toFixed(1) + 'px';
  }
  function renderRows() {
    $('#mlBody').innerHTML = controls.length ? controls.map(function (c) {
      return '<tr data-id="' + c.id + '" class="' + (c.id === selId ? 'on' : '') + '" style="cursor:pointer;' + (c.id === selId ? 'background:var(--accent-s)' : '') + '"><td><input type="text" data-k="name" value="' + GK.esc(c.name) + '" style="height:24px;width:100%;min-width:70px"></td><td><select data-k="type" style="height:24px;width:72px">' + TYPES.map(function (t) { return '<option value="' + t + '"' + (t === c.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></td><td><input type="number" data-k="x" value="' + Math.round(c.x) + '" step="1" style="height:24px;width:58px"></td><td><input type="number" data-k="y" value="' + Math.round(c.y) + '" step="1" style="height:24px;width:58px"></td><td><input type="number" data-k="d" min="16" value="' + Math.round(c.d) + '" step="1" style="height:24px;width:54px"></td><td><button class="btn sm ghost ml-del" data-id="' + c.id + '" title="删除">×</button></td></tr>';
    }).join('') : '<tr><td colspan="6" style="color:var(--dim)">还没有按键</td></tr>';
    $('#mlCnt').textContent = controls.length + ' 项';
  }
  function syncRowValues(c) {
    var tr = $('#mlBody').querySelector('tr[data-id="' + c.id + '"]'); if (!tr) return;
    ['x', 'y', 'd'].forEach(function (k) { var el = tr.querySelector('[data-k="' + k + '"]'); if (el && document.activeElement !== el) el.value = Math.round(c[k]); });
  }
  function select(id) {
    selId = id;
    $('#mlBody').querySelectorAll('tr[data-id]').forEach(function (tr) { tr.classList.toggle('on', tr.dataset.id === id); tr.style.background = tr.dataset.id === id ? 'var(--accent-s)' : ''; });
    draw();
  }
  function renderAll() { renderRows(); renderChecks(); draw(); }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888'; }
  function draw() {
    var cv = $('#mlCanvas'); if (!cv.clientWidth) return;
    var cw = cv.clientWidth, ch = Math.round(cw * H / W), dpr = window.devicePixelRatio || 1;
    cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr * cw / W, 0, 0, dpr * cw / W, 0, 0);
    var card = css('--card'), line = css('--line'), line2 = css('--line2'), text = css('--text'), sub = css('--sub'), accent = css('--accent') || '#4fa3d8';
    g.fillStyle = card; g.fillRect(0, 0, W, H);
    // 背景网格 80px
    g.strokeStyle = line; g.lineWidth = 1; for (var gx = 80; gx < W; gx += 80) { g.beginPath(); g.moveTo(gx + .5, 0); g.lineTo(gx + .5, H); g.stroke(); } for (var gy = 80; gy < H; gy += 80) { g.beginPath(); g.moveTo(0, gy + .5); g.lineTo(W, gy + .5); g.stroke(); }
    // 刘海
    if (notch !== '无') {
      g.fillStyle = line2;
      if (notch === '左') { var nh = 42; g.beginPath(); g.roundRect ? g.roundRect(0, H / 2 - nh, 30, nh * 2, [0, 14, 14, 0]) : g.rect(0, H / 2 - nh, 30, nh * 2); g.fill(); }
      else if (notch === '右') { var nh2 = 42; g.beginPath(); g.roundRect ? g.roundRect(W - 30, H / 2 - nh2, 30, nh2 * 2, [14, 0, 0, 14]) : g.rect(W - 30, H / 2 - nh2, 30, nh2 * 2); g.fill(); }
      else { g.beginPath(); g.roundRect ? g.roundRect(W / 2 - 75, 0, 150, 22, [0, 0, 14, 14]) : g.rect(W / 2 - 75, 0, 150, 22); g.fill(); }
    }
    // 拇指热区
    g.fillStyle = 'rgba(79,163,216,0.07)';
    g.fillRect(0, H * 0.4, W * 0.45, H * 0.6); g.fillRect(W * 0.55, H * 0.4, W * 0.45, H * 0.6);
    g.fillStyle = sub; g.font = '13px sans-serif'; g.fillText('左拇指热区', 20, Math.min(H - 16, H * 0.4 + 24)); g.fillText('右拇指热区', W - 108, Math.min(H - 16, H * 0.4 + 24));
    // 安全区
    var sr = safeRect();
    g.save(); g.setLineDash([10, 6]); g.strokeStyle = '#e0a04d'; g.lineWidth = 2.5; g.strokeRect(sr.l, sr.t, sr.r - sr.l, sr.b - sr.t); g.restore();
    g.fillStyle = '#e0a04d'; g.font = '13px sans-serif'; g.fillText('安全区', sr.l + 8, sr.t + 20);
    // 按键
    controls.forEach(function (c) {
      var r = c.d / 2, col = TYPE_COLORS[c.type] || '#4fa3d8', is = issuesOf(c), bad = is.length > 0;
      g.fillStyle = col; g.globalAlpha = c.id === selId ? 1 : 0.86;
      g.beginPath(); g.arc(c.x, c.y, r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      // 外圈
      g.lineWidth = c.id === selId ? 4 : 2; g.strokeStyle = c.id === selId ? '#ffffff' : (bad ? '#e05d5d' : 'rgba(0,0,0,0.25)');
      g.beginPath(); g.arc(c.x, c.y, r, 0, Math.PI * 2); g.stroke();
      if (bad) { g.save(); g.setLineDash([5, 4]); g.strokeStyle = '#e05d5d'; g.lineWidth = 3; g.beginPath(); g.arc(c.x, c.y, r + 6, 0, Math.PI * 2); g.stroke(); g.restore(); }
      if (c.type === '摇杆') { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, r * 0.62, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(c.x, c.y, r * 0.3, 0, Math.PI * 2); g.fill(); }
      // 名称
      g.fillStyle = '#ffffff'; g.font = 'bold ' + Math.max(12, Math.min(22, r * 0.55)) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var label = c.name || c.type; if (label.length > 6) label = label.slice(0, 6);
      g.fillText(label, c.x, c.y + (c.type === '摇杆' ? 0 : 0));
      // 中心十字
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(c.x - 5, c.y); g.lineTo(c.x + 5, c.y); g.moveTo(c.x, c.y - 5); g.lineTo(c.x, c.y + 5); g.stroke();
    });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    // 角标
    g.fillStyle = sub; g.font = '12px monospace'; g.fillText(W + '×' + H + '  1格=80px', 10, H - 10);
    g.fillText('最小触控 ' + minTouch().toFixed(1) + 'px', W - 165, H - 10);
  }
  function evPos(e) { var cv = $('#mlCanvas'), rect = cv.getBoundingClientRect(); return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H }; }
  function hit(x, y) { for (var i = controls.length - 1; i >= 0; i--) { var c = controls[i], dx = x - c.x, dy = y - c.y; if (dx * dx + dy * dy <= (c.d / 2) * (c.d / 2)) return c; } return null; }
  $('#mlCanvas').addEventListener('pointerdown', function (e) {
    var p = evPos(e), c = hit(p.x, p.y);
    if (!c) { select(null); return; }
    select(c.id); drag = { id: c.id, dx: p.x - c.x, dy: p.y - c.y }; try { this.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  $('#mlCanvas').addEventListener('pointermove', function (e) {
    var p = evPos(e);
    if (!drag) { this.style.cursor = hit(p.x, p.y) ? 'grab' : 'default'; return; }
    var c = controls.find(function (x) { return x.id === drag.id; }); if (!c) return;
    c.x = p.x - drag.dx; c.y = p.y - drag.dy; clampControl(c); syncRowValues(c); renderChecks(); draw(); this.style.cursor = 'grabbing';
  });
  function endDrag() { if (!drag) return; drag = null; $('#mlCanvas').style.cursor = 'grab'; if (typeof ctx.touchState === 'function') ctx.touchState(); }
  $('#mlCanvas').addEventListener('pointerup', endDrag);
  $('#mlCanvas').addEventListener('pointercancel', endDrag);
  $('#mlBody').addEventListener('click', function (e) {
    var del = e.target.closest('.ml-del');
    if (del) { controls = controls.filter(function (c) { return c.id !== del.dataset.id; }); if (selId === del.dataset.id) selId = null; renderAll(); save(); return; }
    var tr = e.target.closest('tr[data-id]'); if (tr && !e.target.closest('input,select')) select(tr.dataset.id);
  });
  $('#mlBody').addEventListener('focusin', function (e) { var tr = e.target.closest('tr[data-id]'); if (tr) select(tr.dataset.id); });
  $('#mlBody').addEventListener('input', function (e) {
    var t = e.target, k = t.dataset.k; if (!k) return;
    var tr = t.closest('tr[data-id]'), c = tr && controls.find(function (x) { return x.id === tr.dataset.id; }); if (!c) return;
    if (k === 'name') c.name = t.value;
    else if (k === 'type') { c.type = t.value; selId = c.id; }
    else if (k === 'x' || k === 'y') { var v = parseFloat(t.value); if (isFinite(v)) { c[k] = v; clampControl(c); } }
    else if (k === 'd') { var d = parseFloat(t.value); if (isFinite(d) && d >= 16) { c.d = Math.min(400, d); clampControl(c); } }
    renderChecks(); draw(); save(true);
  });
  $('#mlBody').addEventListener('change', function (e) {
    var k = e.target.dataset.k; if (k === 'type') save();
    if (k === 'x' || k === 'y' || k === 'd') { var tr = e.target.closest('tr[data-id]'), c = tr && controls.find(function (x) { return x.id === tr.dataset.id; }); if (c) syncRowValues(c); }
  });
  function save(silent) { if (typeof ctx.touchState === 'function') ctx.touchState(silent ? { undo: false } : undefined); }
  $('#mlAdd').onclick = function () {
    var sr = safeRect(); var n = controls.filter(function (c) { return c.type === '自定义'; }).length + 1;
    var c = { id: 'c' + (nextId++), name: '按钮' + n, type: '自定义', x: Math.round((sr.l + sr.r) / 2), y: Math.round((sr.t + sr.b) / 2), d: Math.round(Math.max(minTouch(), 64)) };
    controls.push(c); selId = c.id; renderAll(); save();
  };
  $('#mlStd').onclick = function () {
    controls = standardControls(); selId = null; renderAll(); save(); GK.toast('已应用标准横屏布局（' + W + '×' + H + '）');
  };
  $('#mlAspect').onchange = function () { applyAspect(this.value, true); save(); };
  $('#mlNotch').onchange = function () { notch = this.value; draw(); save(true); };
  function readSafe() {
    safe.top = Math.max(0, Math.min(400, parseFloat($('#mlSafeT').value) || 0)); safe.bottom = Math.max(0, Math.min(400, parseFloat($('#mlSafeB').value) || 0));
    safe.left = Math.max(0, Math.min(400, parseFloat($('#mlSafeL').value) || 0)); safe.right = Math.max(0, Math.min(400, parseFloat($('#mlSafeR').value) || 0));
  }
  ['#mlSafeT', '#mlSafeB', '#mlSafeL', '#mlSafeR'].forEach(function (s) {
    $(s).addEventListener('input', function () { readSafe(); renderChecks(); draw(); save(true); });
    $(s).addEventListener('change', function () { save(); });
  });
  ['#mlW', '#mlH'].forEach(function (s) {
    $(s).addEventListener('input', function () {
      if ($('#mlAspect').value !== 'custom') return;
      var w = parseFloat($('#mlW').value), h = parseFloat($('#mlH').value);
      if (isFinite(w) && w >= 320) W = Math.min(4000, Math.round(w));
      if (isFinite(h) && h >= 240) H = Math.min(3000, Math.round(h));
      controls.forEach(clampControl); $('#mlAspectPill').textContent = W + ' × ' + H + ' · ' + (W / H).toFixed(3); fitCanvas(); renderChecks(); renderRows(); draw(); save(true);
    });
    $(s).addEventListener('change', function () { save(); });
  });
  function exportRows() {
    var rows = [['名称', '类型', '基准X', '基准Y', '基准直径', '归一化X%', '归一化Y%']];
    RES.forEach(function (r) { rows[0].push(r.name + ' X', r.name + ' Y', r.name + ' 直径'); });
    controls.forEach(function (c) {
      var line = [c.name, c.type, Math.round(c.x), Math.round(c.y), Math.round(c.d), (c.x / W * 100).toFixed(3), (c.y / H * 100).toFixed(3)];
      RES.forEach(function (r) { var sx = r.w / W, sy = r.h / H; line.push(Math.round(c.x * sx), Math.round(c.y * sy), Math.round(c.d * sy)); });
      rows.push(line);
    });
    return rows;
  }
  $('#mlCsv').onclick = function () { GK.download('mobile-layout-' + W + 'x' + H + '.csv', '\uFEFF' + GK.csvEncode(exportRows()), 'text/csv;charset=utf-8'); };
  $('#mlJson').onclick = function () {
    var out = { design: { width: W, height: H, aspect: W + ':' + H, notchLayout: notch, safeArea: { top: safe.top, bottom: safe.bottom, left: safe.left, right: safe.right }, minTouchPx: minTouch() }, controls: controls.map(function (c) { var o = { name: c.name, type: c.type, x: Math.round(c.x), y: Math.round(c.y), diameter: Math.round(c.d), normalized: { x: +(c.x / W).toFixed(5), y: +(c.y / H).toFixed(5), diameterByHeight: +(c.d / H).toFixed(5) }, resolutions: {} }; RES.forEach(function (r) { o.resolutions[r.name] = { x: Math.round(c.x * r.w / W), y: Math.round(c.y * r.h / H), diameter: Math.round(c.d * r.h / H) }; }); return o; }) };
    GK.download('mobile-layout-' + W + 'x' + H + '.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  };
  // 状态恢复
  ctx.registerState({
    full: true,
    get: function () { return { aspect: $('#mlAspect').value, w: W, h: H, notch: notch, safe: safe, controls: controls.map(function (c) { return { id: c.id, name: c.name, type: c.type, x: c.x, y: c.y, d: c.d }; }), selId: selId, nextId: nextId }; },
    set: function (st) {
      if (!st) return;
      if (st.w && st.h) setDims(st.w, st.h);
      if (st.aspect) { $('#mlAspect').value = st.aspect; $('#mlW').disabled = st.aspect !== 'custom'; $('#mlH').disabled = st.aspect !== 'custom'; }
      notch = st.notch || '左'; $('#mlNotch').value = notch;
      if (st.safe) { safe = { top: +st.safe.top || 0, bottom: +st.safe.bottom || 0, left: +st.safe.left || 0, right: +st.safe.right || 0 }; $('#mlSafeT').value = safe.top; $('#mlSafeB').value = safe.bottom; $('#mlSafeL').value = safe.left; $('#mlSafeR').value = safe.right; }
      if (Array.isArray(st.controls)) controls = st.controls.map(function (c) { return { id: String(c.id || ('c' + (nextId++))), name: String(c.name || ''), type: TYPES.indexOf(c.type) >= 0 ? c.type : '自定义', x: +c.x || 0, y: +c.y || 0, d: Math.max(16, +c.d || 64) }; });
      selId = st.selId || null; nextId = st.nextId || (nextId + controls.length + 1);
      $('#mlAspectPill').textContent = W + ' × ' + H + ' · ' + (W / H).toFixed(3);
      fitCanvas(); renderAll();
    }
  });
  // 初始化
  setDims(1280, 720); controls = standardControls();
  $('#mlAspectPill').textContent = W + ' × ' + H + ' · ' + (W / H).toFixed(3);
  fitCanvas(); renderAll();
  window.addEventListener('resize', GK.debounce(function () { fitCanvas(); draw(); }, 160));
});