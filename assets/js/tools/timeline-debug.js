/* 时序动画帧调试器 v2：事件持久化/CSV·JSON 导入、截断提示撤销、拖拽色条/拉边缘、秒/毫秒编辑、同轨道多段、事件参数、
   缩放横向滚动、循环段、判定框预览与洋葱皮、←/→/空格快捷键、复制粘贴多选、JSON/引擎格式导出 */
GK.registerTool('timeline-debug', function (root, ctx) {
  root.innerHTML = `
  <div class="tstack">
    <div class="tpanel">
      <div class="tpanel-b tight">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <label class="f" style="margin:0;width:92px"><span style="font-size:10.5px">总帧数</span><input type="number" id="total" value="30" min="1" max="10000" step="1" style="height:30px;padding:3px 8px"></label>
          <label class="f" style="margin:0;width:92px"><span style="font-size:10.5px">帧率 FPS</span><input type="number" id="fps" value="24" min="0.1" max="240" step="1" style="height:30px;padding:3px 8px"></label>
          <label class="f" style="margin:0;width:100px"><span style="font-size:10.5px">播放速度 <em>0.05 ~ 8×</em></span>
            <input type="number" id="speed" min="0.05" max="8" step="0.05" value="1" list="speedList" style="height:30px;padding:3px 8px">
            <datalist id="speedList"><option value="0.25"></option><option value="0.5"></option><option value="1"></option><option value="1.5"></option><option value="2"></option><option value="4"></option></datalist>
          </label>
          <label class="f" style="margin:0;width:104px"><span style="font-size:10.5px">编辑单位</span>
            <select id="editUnit" style="height:30px;padding:3px 8px"><option value="frame">帧（整数）</option><option value="sec">秒（小数）</option><option value="ms">毫秒</option></select>
          </label>
          <span style="width:1px;height:26px;background:var(--line);margin:0 2px"></span>
          <button class="btn sm ghost" id="toStart" title="回到第 0 帧" style="padding:0 8px">${GK.icon('skipStart', 12)}</button>
          <button class="btn sm ghost" id="prevF" title="上一帧（←）" style="padding:0 8px">${GK.icon('chevLeft', 13)}</button>
          <button class="btn sm primary" id="playBtn" style="min-width:76px"><span id="playIco" style="display:inline-flex;align-items:center">${GK.icon('play', 12)}</span><span id="playTxt">播放</span></button>
          <button class="btn sm ghost" id="nextF" title="下一帧（→）" style="padding:0 8px">${GK.icon('chevRight', 13)}</button>
          <span style="width:1px;height:26px;background:var(--line);margin:0 2px"></span>
          <button class="btn sm" id="addEv">＋ 添加事件</button>
          <button class="btn sm ghost" id="resetEv">载入示例</button>
          <button class="btn sm ghost" id="clearEv">清空事件</button>
          <span style="flex:1"></span>
          <span class="pill acc" id="framePill" style="font-size:12px;padding:3px 10px">第 0 / 29 帧</span>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px">
          <label class="chk"><input type="checkbox" id="loopOn"> 循环段</label>
          <label class="f" style="margin:0;display:flex;align-items:center;gap:5px;flex-direction:row"><span style="margin:0;font-size:11px">起</span><input type="number" id="loopStart" value="0" min="0" step="1" style="width:70px;height:26px"></label>
          <label class="f" style="margin:0;display:flex;align-items:center;gap:5px;flex-direction:row"><span style="margin:0;font-size:11px">止</span><input type="number" id="loopEnd" value="14" min="0" step="1" style="width:70px;height:26px"></label>
          <span style="width:1px;height:22px;background:var(--line);margin:0 2px"></span>
          <button class="btn xs ghost" id="copySel" title="Ctrl+C">复制所选</button>
          <button class="btn xs ghost" id="pasteSel" title="Ctrl+V 粘贴到当前帧">粘贴到当前帧</button>
          <button class="btn xs ghost" id="delSel" title="Delete">删除所选</button>
          <span class="pill" id="selPill">未选中事件</span>
          <span style="flex:1"></span>
          <button class="btn xs ghost" id="importBtn">导入 CSV / JSON</button>
          <input type="file" id="importFile" accept=".csv,.json,.txt" style="display:none">
          <span class="hint">快捷键：← → 逐帧 · 空格 播放/暂停 · Ctrl+C / Ctrl+V 复制粘贴事件</span>
        </div>
      </div>
    </div>

    <div id="truncWarn" class="tnote err" style="display:none">
      <span id="truncMsg"></span>
      <button class="btn xs ghost" id="truncUndo" style="margin-left:8px">撤销</button>
      <button class="btn xs ghost" id="truncOk">知道了</button>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">时间轴 <small>TIMELINE · 拖色条移动、拖左右边缘改起止、拖标尺移动播放头、Ctrl/Shift 点选多个事件</small>
        <span class="ph-r"><button class="btn xs ghost" id="zoomOut" title="缩小">－</button><span class="pill" id="zoomPill">适应</span><button class="btn xs ghost" id="zoomIn" title="放大">＋</button><button class="btn xs ghost" id="zoomFit" title="恢复适应窗口宽度">适应</button></span></div>
      <div class="tpanel-b">
        <div id="cvWrap" style="overflow:auto;max-height:480px"><canvas id="cv" style="display:block;border-radius:6px;cursor:pointer"></canvas></div>
        <div class="rowf" style="margin-top:10px;align-items:center;gap:10px">
          <span class="mini-label" style="margin:0">逐帧拖动</span>
          <input type="range" id="frameRange" min="0" max="29" value="0" step="1" style="flex:1;accent-color:var(--accent)">
          <span class="hint" id="timeHint" style="font-family:var(--mono);font-size:11px;min-width:150px;text-align:right">0.000 s · 0.0 ms</span>
        </div>
      </div>
    </div>

    <div class="tgrid rl">
      <div class="tpanel">
        <div class="tpanel-h">事件轨道 <small>EVENT TRACKS</small><span class="ph-r"><span class="pill" id="evPill">—</span></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:390px;border:none;border-radius:0;overflow:auto">
            <table class="tbl" id="evTbl">
              <thead><tr>
                <th style="width:26px"></th>
                <th style="width:112px">类型</th><th style="min-width:96px">事件名称</th><th style="width:86px">轨道 <em>同轨道可多段</em></th>
                <th style="width:78px" id="thStart">起始帧</th><th style="width:78px" id="thDur">持续帧</th>
                <th class="num" style="width:64px">结束帧</th><th class="num" style="width:66px">时长 ms</th><th style="width:120px">参数 <em>box=x,y,w,h</em></th><th style="width:30px"></th>
              </tr></thead>
              <tbody id="evBody"></tbody>
            </table>
          </div>
        </div>
        <div class="tpanel-b" style="border-top:1px solid var(--line);padding:8px 12px">
          <div class="hint">起始帧从 0 开始编号；持续帧包含起始帧本身（持续 4 帧 = 第 8、9、10、11 帧触发）。结束帧 = 起始帧 + 持续帧 − 1。轨道相同的多个事件会排在同一行轨道里自动分层，适合多段判定框 / 多段音效；参数可写 <span style="font-family:var(--mono)">box=x,y,w,h;damage=120</span> 或 JSON，预览里会画出 box 判定框。</div>
        </div>
      </div>

      <div class="tstack">
        <div class="tpanel">
          <div class="tpanel-h">判定框 / 动画预览 <small>STAGE PREVIEW</small><span class="ph-r">
            <label class="chk" style="font-size:11px"><input type="checkbox" id="onion"> 洋葱皮</label>
            <input type="number" id="onionN" value="2" min="1" max="6" step="1" style="width:44px;height:24px" title="洋葱皮显示前几帧">
            <label class="f" style="margin:0;display:flex;align-items:center;gap:3px;flex-direction:row"><span style="margin:0;font-size:11px">舞台</span><input type="number" id="stageW" value="320" min="80" max="1920" step="10" style="width:58px;height:24px"><span style="margin:0;font-size:11px">×</span><input type="number" id="stageH" value="180" min="60" max="1080" step="10" style="width:58px;height:24px"></label>
          </span></div>
          <div class="tpanel-b">
            <div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--field)"><canvas id="stageCv" style="display:block;width:100%;height:auto"></canvas></div>
            <div class="hint" id="stageHint" style="margin-top:6px">在事件「参数」里填写 box=x,y,w,h（舞台像素坐标）即可在这里看到判定框；开启洋葱皮可看到前几帧的残影。</div>
          </div>
        </div>
        <div class="tpanel">
          <div class="tpanel-h">当前帧触发 <small>FRAME INSPECT</small></div>
          <div class="tpanel-b">
            <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px">
              <span style="font-family:var(--mono);font-size:34px;font-weight:800;line-height:1;color:var(--accent-d)" id="curFrameBig">0</span>
              <span class="hint" id="curFrameMeta">—</span>
            </div>
            <div id="curEvents"></div>
          </div>
        </div>
        <div class="tpanel">
          <div class="tpanel-h">图例与导出 <small>LEGEND & EXPORT</small><span class="ph-r"><button class="btn xs" id="addType">＋ 自定义类型</button></span></div>
          <div class="tpanel-b">
            <div id="legend" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"></div>
            <div id="typeEditor" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"></div>
            <div class="rowf" style="gap:6px">
              <button class="btn sm" id="cpEvCsv">复制事件表</button>
              <button class="btn sm ghost" id="dlEvCsv">事件表 .csv</button>
            </div>
            <div class="rowf" style="gap:6px;margin-top:6px">
              <button class="btn sm" id="cpFrameCsv">复制逐帧表</button>
              <button class="btn sm ghost" id="dlFrameCsv">逐帧表 .csv</button>
            </div>
            <div class="rowf" style="gap:6px;margin-top:6px">
              <button class="btn sm ghost" id="cpEvJson">复制事件 JSON</button>
              <button class="btn sm ghost" id="dlEvJson">导出事件 .json</button>
              <button class="btn sm ghost" id="dlEngine">导出引擎事件格式 .json</button>
            </div>
            <div class="hint" style="margin-top:10px">逐帧表输出每一帧触发的全部事件，可直接给程序核对判定帧与音效帧；导入支持本工具导出的 CSV / JSON，编辑结果会自动保存在本机。</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var TYPES = {
    action: { name: '动作', color: '#3B82F6' },
    hit: { name: '判定', color: '#E5484D' },
    sfx: { name: '音效', color: '#8B5CF6' },
    fx: { name: '特效', color: '#D97706' },
    move: { name: '位移', color: '#0EA5A4' }
  };
  var CUSTOM_COLORS = ['#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16', '#E11D48', '#0EA5E9', '#A855F7'];
  var customTypes = (ctx.store.get('tlTypes', []) || []).filter(function (c) { return c && c.key && typeof c.name === 'string' && c.color; });
  var ctSeq = 0;
  customTypes.forEach(function (c) { var m = /^ct(\d+)$/.exec(c.key); if (m) ctSeq = Math.max(ctSeq, +m[1]); });
  function saveTypes() { ctx.store.set('tlTypes', customTypes); }
  function typeOf(k) {
    if (TYPES[k]) return TYPES[k];
    for (var i = 0; i < customTypes.length; i++) if (customTypes[i].key === k) return customTypes[i];
    return TYPES.action;
  }
  function typeList() {
    var list = Object.keys(TYPES).map(function (k) { return { key: k, name: TYPES[k].name, color: TYPES[k].color }; });
    return list.concat(customTypes.map(function (c) { return { key: c.key, name: c.name, color: c.color }; }));
  }
  var DEMO = [
    { type: 'action', name: '前摇', start: 0, duration: 6, track: '主体', params: '' },
    { type: 'move', name: '前冲位移', start: 5, duration: 5, track: '位移', params: '' },
    { type: 'hit', name: '挥砍判定', start: 8, duration: 4, track: '判定', params: 'box=120,40,90,100;damage=120' },
    { type: 'sfx', name: '挥砍音效', start: 8, duration: 1, track: '音效', params: 'volume=0.8' },
    { type: 'fx', name: '命中特效', start: 9, duration: 7, track: '特效', params: 'box=150,50,60,60' },
    { type: 'action', name: '后摇', start: 16, duration: 8, track: '主体', params: '' }
  ];
  var events = [], uid = 1, total = 30, fps = 24, frame = 0, speed = 1;
  var selectedIds = {}, lastClickedId = null, clipboard = [];
  var playing = false, rafId = null, lastTs = 0, acc = 0;
  var zoom = 0; // 0 = 适应窗口
  var pendingTrunc = null;
  var G = { labelW: 118, rulerH: 30, rowH: 34, padB: 12, cellW: 10, W: 0, H: 0, hits: [], tracks: [], pw: 0 };

  function newEv(e) {
    return { id: uid++, type: e.type || 'action', name: e.name || '未命名', start: Math.round(e.start) || 0, duration: Math.max(1, Math.round(e.duration) || 1), track: e.track || '默认', params: e.params || '' };
  }
  function deepEvents() { return events.map(function (e) { return { id: e.id, type: e.type, name: e.name, start: e.start, duration: e.duration, track: e.track, params: e.params }; }); }
  function touch() { if (ctx.touchState) ctx.touchState(); }
  function loadDemo() {
    events = DEMO.map(newEv); selectedIds = {}; lastClickedId = null; frame = 0; pendingTrunc = null; $('#truncWarn').style.display = 'none'; stopPlay(); renderAll();
  }
  function clearEvents() {
    events = []; selectedIds = {}; lastClickedId = null; pendingTrunc = null; $('#truncWarn').style.display = 'none'; stopPlay(); renderAll();
  }
  function clampEv(ev) {
    ev.start = Math.max(0, Math.min(total - 1, Math.round(ev.start || 0)));
    ev.duration = Math.max(1, Math.min(total - ev.start, Math.round(ev.duration || 1)));
  }
  function clampAll() {
    total = Math.max(1, Math.min(10000, Math.round(total)));
    var truncated = 0, shortened = 0;
    events.forEach(function (ev) {
      ev.start = Math.round(ev.start || 0); ev.duration = Math.max(1, Math.round(ev.duration || 1));
      if (ev.start >= total) { truncated++; ev.start = total - 1; ev.duration = 1; }
      if (ev.start + ev.duration > total) { shortened++; ev.duration = Math.max(1, total - ev.start); }
    });
    if (frame >= total) frame = total - 1; if (frame < 0) frame = 0;
    return { truncated: truncated, shortened: shortened };
  }
  function activeAt(ev, f) { return f >= ev.start && f < ev.start + ev.duration; }
  function selEvents() { return events.filter(function (e) { return selectedIds[e.id]; }); }
  function selCount() { var n = 0; for (var k in selectedIds) if (selectedIds[k]) n++; return n; }
  function saveState() {
    ctx.store.set('tlState', { events: deepEvents(), total: total, fps: fps, loopOn: $('#loopOn').checked, loopStart: parseInt($('#loopStart').value, 10) || 0, loopEnd: parseInt($('#loopEnd').value, 10) || 0 });
  }
  var saveStateDebounced = GK.debounce(saveState, 300);
  function loadSaved() {
    var st = ctx.store.get('tlState', null);
    if (!st || !Array.isArray(st.events)) return false;
    events = [];
    st.events.forEach(function (e) {
      var ev = newEv(e); if (ev.id >= uid) uid = ev.id + 1; events.push(ev);
    });
    total = Math.max(1, Math.min(10000, Math.round(st.total || 30)));
    fps = Math.max(0.1, Math.min(240, parseFloat(st.fps) || 24));
    $('#total').value = total; $('#fps').value = fps;
    $('#loopOn').checked = !!st.loopOn;
    $('#loopStart').value = st.loopStart || 0; $('#loopEnd').value = st.loopEnd !== undefined ? st.loopEnd : Math.min(total - 1, 14);
    clampAll(); selectedIds = {}; frame = Math.min(frame, total - 1);
    return true;
  }

  // ---------- 渲染 ----------
  function renderLegend() {
    var h = '';
    typeList().forEach(function (t) { h += '<span class="pill" style="border-color:' + t.color + '55;background:' + t.color + '18;color:var(--text)"><i style="width:8px;height:8px;border-radius:2px;background:' + t.color + ';display:inline-block"></i>' + GK.esc(t.name) + '</span>'; });
    $('#legend').innerHTML = h;
  }
  function renderTypeEditor() {
    var h = '';
    customTypes.forEach(function (c) {
      h += '<span class="grp-item"><i style="width:8px;height:16px;border-radius:2px;background:' + c.color + ';flex:none;display:inline-block"></i>' +
        '<input class="ct-name" data-ct="' + c.key + '" value="' + GK.esc(c.name) + '" title="自定义类型名称" style="width:84px">' +
        '<input class="ct-color" data-ct="' + c.key + '" type="color" value="' + c.color + '" title="自定义类型颜色" style="width:26px;height:22px;padding:0;border:none;background:none;cursor:pointer">' +
        '<button class="grp-del" data-ctdel="' + c.key + '" title="删除这个类型（用到它的事件会改回“动作”）">×</button></span>';
    });
    $('#typeEditor').innerHTML = h || '<span class="hint" style="margin:0">还没有自定义类型，点击右上角「＋ 自定义类型」可新增自己的事件类型（比如受击框、镜头、无敌帧），名称和颜色都能改。</span>';
  }
  function frameToUnit(fr) {
    var u = $('#editUnit').value;
    if (u === 'sec') return { val: GK.fmt(fr / fps, 3), step: 0.001 };
    if (u === 'ms') return { val: GK.fmt(fr / fps * 1000, 1), step: 1 };
    return { val: fr, step: 1 };
  }
  function unitToFrame(val) {
    var u = $('#editUnit').value;
    if (u === 'sec') return Math.round(val * fps);
    if (u === 'ms') return Math.round(val / 1000 * fps);
    return Math.round(val);
  }
  function renderTable() {
    var u = $('#editUnit').value;
    var unitLabel = u === 'sec' ? '秒' : (u === 'ms' ? '毫秒' : '帧');
    $('#thStart').textContent = '起始' + unitLabel;
    $('#thDur').textContent = '持续' + unitLabel;
    var h = '';
    var TL = typeList();
    events.forEach(function (ev) {
      var t = typeOf(ev.type);
      var opts = TL.map(function (t2) { return '<option value="' + t2.key + '"' + (t2.key === ev.type ? ' selected' : '') + '>' + GK.esc(t2.name) + '</option>'; }).join('');
      var endF = ev.start + ev.duration - 1, ms = ev.duration / fps * 1000;
      var sv = frameToUnit(ev.start), dv = frameToUnit(ev.duration);
      var isSel = !!selectedIds[ev.id];
      h += '<tr data-id="' + ev.id + '"' + (isSel ? ' class="selrow"' : '') + ' style="cursor:pointer">' +
        '<td><input type="checkbox" data-k="sel"' + (isSel ? ' checked' : '') + ' style="width:14px;height:14px"></td>' +
        '<td><div style="display:flex;align-items:center;gap:5px"><i style="width:8px;height:18px;border-radius:2px;background:' + t.color + ';flex:none;display:inline-block"></i><select data-k="type" style="height:26px;padding:1px 4px;font-size:11.5px;width:100%;min-width:0">' + opts + '</select></div></td>' +
        '<td><input type="text" data-k="name" value="' + GK.esc(ev.name) + '" style="height:26px;padding:2px 6px;font-size:12px;width:100%"></td>' +
        '<td><input type="text" data-k="track" value="' + GK.esc(ev.track || '默认') + '" title="轨道名称：相同轨道的事件共用同一行并自动分层" style="height:26px;padding:2px 5px;font-size:11.5px;width:100%"></td>' +
        '<td><input type="number" data-k="start" min="0" step="' + sv.step + '" value="' + sv.val + '" title="当前单位：' + unitLabel + '" style="height:26px;padding:2px 4px;font-size:11.5px;width:100%"></td>' +
        '<td><input type="number" data-k="duration" min="' + dv.step + '" step="' + dv.step + '" value="' + dv.val + '" title="当前单位：' + unitLabel + '" style="height:26px;padding:2px 4px;font-size:11.5px;width:100%"></td>' +
        '<td class="num" data-c="end">' + endF + '</td><td class="num" data-c="ms">' + GK.fmt(ms, 1) + '</td>' +
        '<td><input type="text" data-k="params" class="mono" value="' + GK.esc(ev.params || '') + '" placeholder="box=x,y,w,h" title="参数：key=value;key2=value 或 JSON" style="height:26px;padding:2px 5px;font-size:11px;width:100%"></td>' +
        '<td><button class="btn xs ghost" data-k="del" title="删除事件">×</button></td></tr>';
    });
    $('#evBody').innerHTML = h || '<tr><td colspan="10" class="muted" style="padding:14px">还没有事件：点击「＋ 添加事件」开始，或点上方「载入示例」查看 30 帧挥砍动作。</td></tr>';
    $('#evPill').textContent = events.length + ' 条事件 · 共 ' + total + ' 帧 · ' + (selCount() ? '已选 ' + selCount() : '未选中');
    $('#selPill').textContent = selCount() ? '已选 ' + selCount() + ' 个事件' : '未选中事件';
  }
  function renderCurrent() {
    $('#framePill').textContent = '第 ' + frame + ' / ' + (total - 1) + ' 帧';
    $('#curFrameBig').textContent = String(frame);
    var s = frame / fps;
    $('#curFrameMeta').textContent = '时间 ' + GK.round(s, 4) + ' s · ' + GK.fmt(s * 1000, 2) + ' ms · ' + fps + ' FPS';
    $('#timeHint').textContent = GK.round(s, 4) + ' s · ' + GK.fmt(s * 1000, 1) + ' ms';
    var fr = $('#frameRange'); fr.max = total - 1;
    if (+fr.value !== frame) fr.value = frame;
    var act = events.filter(function (ev) { return activeAt(ev, frame); }).sort(function (a, b) { return a.start - b.start || a.id - b.id; });
    if (!act.length) { $('#curEvents').innerHTML = '<div class="hint" style="padding:10px 0">当前帧没有事件触发，可以拖动播放头到色条覆盖的帧。</div>'; }
    else {
      var h = '';
      act.forEach(function (ev) {
        var t = typeOf(ev.type), offset = frame - ev.start + 1;
        h += '<div style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--line);border-left:3px solid ' + t.color + ';border-radius:5px;margin-bottom:6px;background:var(--field2)">' +
          '<div style="flex:1;min-width:0"><div style="font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + GK.esc(ev.name || '未命名') + (ev.track ? ' <span class="pill" style="font-size:10px;padding:1px 5px;margin-left:4px">' + GK.esc(ev.track) + '</span>' : '') + '</div>' +
          '<div class="hint" style="font-size:11px;margin-top:1px">' + t.name + ' · 第 ' + ev.start + '–' + (ev.start + ev.duration - 1) + ' 帧 · 当前第 ' + offset + ' / ' + ev.duration + ' 帧' + (ev.params ? ' · <span class="mono">' + GK.esc(ev.params) + '</span>' : '') + '</div></div>' +
          '<span class="pill" style="color:' + t.color + ';border-color:' + t.color + '66;background:' + t.color + '14">' + GK.round(offset / ev.duration * 100, 0) + '%</span></div>';
      });
      $('#curEvents').innerHTML = h;
    }
    drawStage();
  }
  function computeTracks() {
    var order = [], map = {};
    events.forEach(function (ev) {
      var tn = (ev.track || '默认').trim() || '默认';
      if (!map[tn]) { map[tn] = { name: tn, evs: [] }; order.push(map[tn]); }
      map[tn].evs.push(ev);
    });
    order.forEach(function (tr) {
      tr.evs.sort(function (a, b) { return a.start - b.start || a.duration - b.duration || a.id - b.id; });
      var laneEnds = [];
      tr.evs.forEach(function (ev) {
        var lane = -1;
        for (var i = 0; i < laneEnds.length; i++) { if (laneEnds[i] <= ev.start) { lane = i; break; } }
        if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
        laneEnds[lane] = ev.start + ev.duration;
        ev._lane = lane;
      });
      tr.laneCount = Math.max(1, laneEnds.length);
      tr.height = tr.laneCount * G.rowH;
    });
    return order;
  }
  function frameX(f) { return G.labelW + f * G.cellW; }
  function drawCanvas() {
    var wrap = $('#cvWrap'), cv = $('#cv'), g = cv.getContext('2d');
    var fitW = Math.max(320, wrap.clientWidth - 2 || 800);
    var tracks = computeTracks(); G.tracks = tracks;
    var cw;
    if (zoom > 0) cw = Math.max(2, Math.min(80, zoom));
    else cw = Math.max(3, (fitW - G.labelW - 12) / total);
    G.cellW = cw; G.pw = total * cw;
    var W = zoom > 0 ? Math.max(fitW, G.labelW + G.pw + 12) : fitW;
    var totalTracksH = 0; tracks.forEach(function (tr) { totalTracksH += tr.height; });
    var H = G.rulerH + Math.max(G.rowH, totalTracksH) + G.padB + 4;
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    G.W = W; G.H = H;
    var labelW = G.labelW, rulerH = G.rulerH, rowH = G.rowH;
    var v = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; };
    var panel2 = v('--panel2'), field = v('--field'), line = v('--line'), line2 = v('--line2'), dim = v('--dim'), sub = v('--sub'), accent = v('--accent'), ink = v('--ink');
    g.clearRect(0, 0, W, H);
    g.fillStyle = panel2; g.fillRect(0, 0, W, H);
    // 循环段底色
    if ($('#loopOn').checked) {
      var l0 = Math.max(0, Math.min(total - 1, parseInt($('#loopStart').value, 10) || 0)), l1 = Math.max(l0, Math.min(total - 1, parseInt($('#loopEnd').value, 10) || 0));
      g.fillStyle = accent + '14'; g.fillRect(labelW + l0 * cw, 0, (l1 - l0 + 1) * cw, H);
      g.strokeStyle = accent + '88'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(labelW + l0 * cw + .5, 0); g.lineTo(labelW + l0 * cw + .5, H); g.moveTo(labelW + (l1 + 1) * cw - .5, 0); g.lineTo(labelW + (l1 + 1) * cw - .5, H); g.stroke(); g.setLineDash([]);
    }
    // 标尺背景
    g.fillStyle = field; g.fillRect(0, 0, W, rulerH);
    g.strokeStyle = line2; g.beginPath(); g.moveTo(0, rulerH + .5); g.lineTo(W, rulerH + .5); g.stroke();
    var step = Math.max(1, Math.ceil(40 / cw));
    if (total <= 60 && cw >= 14) step = 1; else if (cw >= 8 && total <= 120) step = Math.max(1, step);
    g.font = '10px ui-monospace,monospace'; g.textBaseline = 'top'; g.textAlign = 'left';
    for (var f = 0; f < total; f++) {
      if (!(f % step === 0 || f === total - 1)) continue;
      var x = labelW + f * cw;
      g.strokeStyle = line2; g.beginPath(); g.moveTo(Math.round(x) + .5, rulerH - 8); g.lineTo(Math.round(x) + .5, rulerH); g.stroke();
      g.fillStyle = sub; g.fillText(String(f), Math.round(x) + 2, 6);
    }
    // 轨道行与事件条
    G.hits = [];
    var y = rulerH;
    tracks.forEach(function (tr, ti) {
      g.fillStyle = ti % 2 === 1 ? 'rgba(128,128,128,.05)' : 'rgba(128,128,128,.015)';
      g.fillRect(0, y, W, tr.height);
      g.strokeStyle = line; g.beginPath(); g.moveTo(0, y + tr.height + .5); g.lineTo(W, y + tr.height + .5); g.stroke();
      // 轨道标签
      g.fillStyle = ink; g.font = '12px "Microsoft YaHei", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      var tn = tr.name; if (tn.length > 9) tn = tn.slice(0, 8) + '…';
      g.fillText(tn, 12, y + Math.min(tr.height / 2, 20));
      g.fillStyle = dim; g.font = '10px ui-monospace,monospace';
      g.fillText(tr.evs.length + ' 段' + (tr.laneCount > 1 ? ' · ' + tr.laneCount + ' 层' : ''), 12, y + Math.min(tr.height / 2, 20) + 15);
      tr.evs.forEach(function (ev) {
        var t = typeOf(ev.type);
        var lane = ev._lane || 0;
        var bx = labelW + ev.start * cw, bw = Math.max(3, ev.duration * cw);
        var by = y + lane * rowH + 6, bh = rowH - 12;
        var isSel = !!selectedIds[ev.id];
        g.globalAlpha = isSel ? 1 : 0.86;
        g.fillStyle = t.color;
        if (g.roundRect) { g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.fill(); } else g.fillRect(bx, by, bw, bh);
        if (activeAt(ev, frame)) {
          var ax = labelW + frame * cw;
          g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(Math.max(bx, ax), by, Math.min(cw, bx + bw - ax), bh);
        }
        g.globalAlpha = 1;
        if (isSel) {
          g.strokeStyle = accent; g.lineWidth = 2;
          if (g.roundRect) { g.beginPath(); g.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 4); g.stroke(); } else g.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
          // 左右拖动把手
          if (bw > 14) { g.fillStyle = accent; g.fillRect(bx + 1, by + 3, 2, bh - 6); g.fillRect(bx + bw - 3, by + 3, 2, bh - 6); }
        }
        if (bw > 34) {
          g.fillStyle = '#fff'; g.font = '10px ui-monospace,monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
          var txt = (ev.name || '') + ' ' + ev.duration + 'f';
          var maxCh = Math.floor((bw - 8) / 6.2);
          if (txt.length > maxCh) txt = txt.slice(0, Math.max(1, maxCh - 1)) + '…';
          g.save(); g.beginPath(); g.rect(bx + 2, by, bw - 4, bh); g.clip(); g.fillText(txt, bx + 6, by + bh / 2); g.restore();
        }
        G.hits.push({ ev: ev, x0: bx, x1: bx + bw, y0: by, y1: by + bh });
      });
      y += tr.height;
    });
    if (!events.length) { g.fillStyle = dim; g.font = '12px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('暂无事件轨道，点击“＋ 添加事件”开始编排', W / 2, rulerH + 40); }
    // 标签列分隔线
    g.strokeStyle = line2; g.beginPath(); g.moveTo(labelW - .5, 0); g.lineTo(labelW - .5, H); g.stroke();
    // 播放头
    var px = labelW + frame * cw + cw / 2;
    g.strokeStyle = accent; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Math.round(px) + .5, 0); g.lineTo(Math.round(px) + .5, H); g.stroke();
    g.fillStyle = accent;
    var bx2 = Math.max(labelW + 2, Math.min(W - 46, px - 17));
    if (g.roundRect) { g.beginPath(); g.roundRect(bx2, 3, 34, 16, 4); g.fill(); } else g.fillRect(bx2, 3, 34, 16);
    g.fillStyle = '#fff'; g.font = 'bold 10px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(frame), bx2 + 17, 11.5);
    $('#zoomPill').textContent = zoom > 0 ? GK.fmt(cw, 1) + ' px/帧' : '适应 · ' + GK.fmt(cw, 1) + ' px/帧';
  }
  function renderAll() { clampAll(); renderTable(); renderCurrent(); drawCanvas(); saveStateDebounced(); }

  // ---------- 舞台预览（判定框 + 洋葱皮） ----------
  function parseParams(str) {
    var out = {};
    if (!str) return out;
    var s = String(str).trim();
    if (s[0] === '{') { try { var o = JSON.parse(s); if (o && typeof o === 'object') return o; } catch (e) { } }
    s.split(/[;\n]+/).forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 0) return;
      var k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim();
      if (!k) return;
      var m = /^-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){1,7}$/.test(v);
      out[k] = m ? v.split(',').map(Number) : (v === 'true' ? true : v === 'false' ? false : (!isNaN(v) && v !== '' ? parseFloat(v) : v));
    });
    return out;
  }
  function boxOf(p) {
    var b = p.box || p.rect || p.hitbox || p.aabb;
    if (typeof b === 'string') b = b.split(',').map(Number);
    if (Array.isArray(b) && b.length >= 4 && b.every(function (n) { return isFinite(n); })) return b;
    if (b && typeof b === 'object' && isFinite(b.x) && isFinite(b.y) && isFinite(b.w) && isFinite(b.h)) return [b.x, b.y, b.w, b.h];
    return null;
  }
  function drawStage() {
    var cv = $('#stageCv'); if (!cv) return;
    var SW = Math.max(80, Math.min(1920, parseFloat($('#stageW').value) || 320)), SH = Math.max(60, Math.min(1080, parseFloat($('#stageH').value) || 180));
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(SW * dpr); cv.height = Math.round(SH * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var v = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; };
    g.fillStyle = v('--field'); g.fillRect(0, 0, SW, SH);
    // 网格
    g.strokeStyle = v('--line'); g.lineWidth = 1; g.beginPath();
    for (var gx = 0; gx <= SW; gx += Math.max(20, Math.round(SW / 16))) { g.moveTo(gx + .5, 0); g.lineTo(gx + .5, SH); }
    for (var gy = 0; gy <= SH; gy += Math.max(20, Math.round(SH / 9))) { g.moveTo(0, gy + .5); g.lineTo(SW, gy + .5); }
    g.stroke();
    var onion = $('#onion').checked, on = Math.max(1, Math.min(6, parseInt($('#onionN').value, 10) || 2));
    if (onion) {
      for (var k = on; k >= 1; k--) {
        var of = frame - k; if (of < 0) continue;
        events.forEach(function (ev) {
          if (!activeAt(ev, of)) return;
          var bx = boxOf(parseParams(ev.params)); if (!bx) return;
          var t = typeOf(ev.type);
          g.globalAlpha = 0.22 * (1 - (k - 1) / (on + 1));
          g.strokeStyle = t.color; g.lineWidth = 1; g.setLineDash([3, 3]);
          g.strokeRect(bx[0], bx[1], bx[2], bx[3]); g.setLineDash([]);
        });
      }
      g.globalAlpha = 1;
    }
    var act = events.filter(function (ev) { return activeAt(ev, frame); });
    var withBox = 0;
    act.forEach(function (ev) {
      var p = parseParams(ev.params), bx = boxOf(p); if (!bx) return;
      var t = typeOf(ev.type); withBox++;
      g.fillStyle = t.color + '38'; g.strokeStyle = t.color; g.lineWidth = 1.5;
      g.fillRect(bx[0], bx[1], bx[2], bx[3]); g.strokeRect(bx[0], bx[1], bx[2], bx[3]);
      g.fillStyle = t.color; g.font = '10px ui-monospace,monospace'; g.textAlign = 'left'; g.textBaseline = 'bottom';
      g.fillText((ev.name || '事件') + '  @' + bx[0] + ',' + bx[1], bx[0] + 2, Math.max(11, bx[1] - 2));
    });
    g.fillStyle = v('--dim'); g.font = '11px ui-monospace,monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('FRAME ' + frame + '  ·  ' + SW + '×' + SH + '  ·  ' + act.length + ' 个事件' + (withBox ? ' · ' + withBox + ' 个判定框' : ''), 8, 6);
    if (act.length && !withBox) {
      g.fillStyle = v('--sub'); g.font = '11px "Microsoft YaHei", sans-serif'; g.textBaseline = 'bottom';
      g.fillText('当前帧事件：' + act.slice(0, 4).map(function (e) { return e.name; }).join('、') + '（在参数里填 box=x,y,w,h 可画出判定框）', 8, SH - 8);
    }
  }

  // ---------- 播放 ----------
  function setPlayUI(on) {
    var ico = $('#playIco'), txt = $('#playTxt'), b = $('#playBtn');
    if (ico) ico.innerHTML = GK.icon(on ? 'pause' : 'play', 12);
    if (txt) txt.textContent = on ? '暂停' : '播放';
    if (b) b.classList.toggle('primary', !on);
  }
  function stopPlay() { playing = false; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } setPlayUI(false); }
  function loopRange() {
    var l0 = Math.max(0, Math.min(total - 1, Math.round(parseFloat($('#loopStart').value) || 0)));
    var l1 = Math.max(0, Math.min(total - 1, Math.round(parseFloat($('#loopEnd').value) || 0)));
    if (l1 < l0) l1 = l0;
    return { l0: l0, l1: l1 };
  }
  function startPlay() {
    if (playing) return;
    playing = true; lastTs = 0; acc = 0;
    setPlayUI(true);
    rafId = requestAnimationFrame(function tick(ts) {
      if (!playing) return;
      if (!lastTs) lastTs = ts;
      var dt = (ts - lastTs) / 1000; lastTs = ts;
      acc += dt * fps * speed;
      if (acc >= 1) {
        var st = Math.floor(acc); acc -= st;
        if ($('#loopOn').checked) {
          var lr = loopRange(), span = lr.l1 - lr.l0 + 1;
          if (frame < lr.l0 || frame > lr.l1) frame = lr.l0;
          else frame = lr.l0 + ((frame - lr.l0 + st) % span);
        } else frame = (frame + st) % total;
        renderCurrent(); drawCanvas(); autoScrollPlayhead();
      }
      rafId = requestAnimationFrame(tick);
    });
  }
  function autoScrollPlayhead() {
    var wrap = $('#cvWrap'); if (!zoom) return;
    var px = frameX(frame), left = wrap.scrollLeft, w = wrap.clientWidth;
    if (px < left + G.labelW || px > left + w - 30) wrap.scrollLeft = Math.max(0, px - w / 2);
  }
  function setFrame(f) { stopPlay(); frame = Math.max(0, Math.min(total - 1, Math.round(f))); renderCurrent(); drawCanvas(); }
  $('#playBtn').onclick = function () { if (playing) stopPlay(); else startPlay(); };
  $('#toStart').onclick = function () { setFrame(0); };
  $('#prevF').onclick = function () { setFrame(frame - 1); };
  $('#nextF').onclick = function () { setFrame(frame + 1); };
  $('#loopStart').addEventListener('change', function () {
    var v = Math.max(0, Math.min(total - 1, Math.round(parseFloat(this.value) || 0))); this.value = v;
    var e = parseInt($('#loopEnd').value, 10) || 0; if (e < v) { $('#loopEnd').value = Math.min(total - 1, v + 4); }
    drawCanvas(); saveStateDebounced();
  });
  $('#loopEnd').addEventListener('change', function () {
    var v = Math.max(0, Math.min(total - 1, Math.round(parseFloat(this.value) || 0))); this.value = v;
    var s0 = parseInt($('#loopStart').value, 10) || 0; if (s0 > v) { $('#loopStart').value = v; }
    drawCanvas(); saveStateDebounced();
  });
  $('#loopOn').addEventListener('change', function () { drawCanvas(); saveStateDebounced(); });

  // ---------- 画布交互：选择 / 拖动 / 拉边缘 ----------
  function evPos(e) { var cv = $('#cv'), r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  var scrubbing = false, drag = null;
  function frameFromX(x) { var cw = G.cellW; return Math.max(0, Math.min(total - 1, Math.floor((x - G.labelW) / cw))); }
  function hitTest(x, y) {
    for (var i = G.hits.length - 1; i >= 0; i--) {
      var h = G.hits[i];
      if (x >= h.x0 - 3 && x <= h.x1 + 3 && y >= h.y0 - 2 && y <= h.y1 + 2) return h;
    }
    return null;
  }
  function applyDrag(d, m) {
    var df = Math.round((m.x - d.startX) / G.cellW);
    if (d.mode === 'move') {
      Object.keys(d.snap).forEach(function (id) {
        var ev = events.find(function (x) { return x.id === +id; }); if (!ev) return;
        var sn = d.snap[id];
        ev.start = Math.max(0, Math.min(total - ev.duration, sn.start + df));
      });
    } else if (d.mode === 'left') {
      var ev2 = d.ev, sn2 = d.snap[ev2.id];
      var end = sn2.start + sn2.duration - 1;
      var ns = Math.max(0, Math.min(end, sn2.start + df));
      ev2.start = ns; ev2.duration = end - ns + 1;
    } else if (d.mode === 'right') {
      var ev3 = d.ev, sn3 = d.snap[ev3.id];
      ev3.duration = Math.max(1, Math.min(total - ev3.start, sn3.duration + df));
    }
  }
  $('#cv').addEventListener('pointerdown', function (e) {
    var m = evPos(e);
    if (e.button !== 0) return;
    if (m.y <= G.rulerH) {
      stopPlay(); scrubbing = true; frame = frameFromX(m.x);
      try { $('#cv').setPointerCapture(e.pointerId); } catch (er) { }
      renderCurrent(); drawCanvas(); e.preventDefault(); return;
    }
    var hit = hitTest(m.x, m.y);
    if (!hit) {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) { selectedIds = {}; lastClickedId = null; renderTable(); renderCurrent(); drawCanvas(); }
      return;
    }
    var ev = hit.ev;
    var multi = e.ctrlKey || e.metaKey || e.shiftKey;
    if (multi) {
      if (selectedIds[ev.id]) delete selectedIds[ev.id]; else selectedIds[ev.id] = 1;
      lastClickedId = ev.id;
    } else if (!selectedIds[ev.id]) {
      selectedIds = {}; selectedIds[ev.id] = 1; lastClickedId = ev.id;
    } else {
      lastClickedId = ev.id;
    }
    // 拖动模式：左右边缘 6px 改时长，中间移动
    var edge = hit.x1 - hit.x0 > 14 && (m.x - hit.x0 <= 6) ? 'left' : (hit.x1 - hit.x0 > 14 && (hit.x1 - m.x <= 6) ? 'right' : 'move');
    var snap = {};
    selEvents().forEach(function (x) { snap[x.id] = { start: x.start, duration: x.duration }; });
    drag = { ev: ev, mode: (Object.keys(snap).length > 1 && edge !== 'move') ? 'move' : edge, startX: m.x, startY: m.y, moved: false, snap: snap };
    try { $('#cv').setPointerCapture(e.pointerId); } catch (er) { }
    renderTable(); renderCurrent(); drawCanvas(); e.preventDefault();
  });
  $('#cv').addEventListener('pointermove', function (e) {
    var m = evPos(e);
    if (drag) {
      if (Math.abs(m.x - drag.startX) > 2 || Math.abs(m.y - drag.startY) > 2) drag.moved = true;
      if (drag.moved) {
        if (!drag.touched) { drag.touched = true; touch(); } else if (ctx.touchState) ctx.touchState(true);
        applyDrag(drag, m);
        renderCurrent(); drawCanvas();
        // 不整表重绘（保持焦点/性能），拖完再重绘
      }
      return;
    }
    if (scrubbing) { frame = frameFromX(m.x); renderCurrent(); drawCanvas(); return; }
    var h = hitTest(m.x, m.y), cv = $('#cv');
    if (!h) cv.style.cursor = m.y <= G.rulerH ? 'ew-resize' : 'default';
    else if ((h.x1 - h.x0 > 14) && (m.x - h.x0 <= 6 || h.x1 - m.x <= 6)) cv.style.cursor = 'ew-resize';
    else cv.style.cursor = 'grab';
  });
  function endPointer() {
    if (drag) {
      var moved = drag.moved; drag = null;
      if (moved) { if (ctx.touchState) ctx.touchState(true); renderTable(); renderCurrent(); drawCanvas(); saveState(); }
    }
    scrubbing = false;
  }
  $('#cv').addEventListener('pointerup', endPointer);
  $('#cv').addEventListener('pointercancel', endPointer);
  $('#frameRange').addEventListener('input', function () { stopPlay(); frame = Math.max(0, Math.min(total - 1, parseInt(this.value, 10) || 0)); renderCurrent(); drawCanvas(); });
  $('#zoomIn').onclick = function () { var base = zoom > 0 ? zoom : (G.cellW || 10); zoom = Math.min(80, Math.max(4, base * 1.35)); drawCanvas(); };
  $('#zoomOut').onclick = function () { var base = zoom > 0 ? zoom : (G.cellW || 10); zoom = Math.max(2, base / 1.35); if (zoom <= 2.2) zoom = 0; drawCanvas(); };
  $('#zoomFit').onclick = function () { zoom = 0; drawCanvas(); };
  $('#cvWrap').addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    var base = zoom > 0 ? zoom : (G.cellW || 10);
    zoom = Math.max(2, Math.min(80, base * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    drawCanvas();
  }, { passive: false });

  // ---------- 参数与表格 ----------
  function showTruncWarn(info, snapshot) {
    if (!info.truncated && !info.shortened) { $('#truncWarn').style.display = 'none'; pendingTrunc = null; return; }
    pendingTrunc = snapshot;
    var parts = [];
    if (info.truncated) parts.push(info.truncated + ' 条事件被裁掉');
    if (info.shortened) parts.push(info.shortened + ' 条事件被缩短');
    $('#truncMsg').innerHTML = '<b>总帧数缩小后：</b>' + parts.join('、') + '（原总帧数 ' + snapshot.total + '）。可以点「撤销」恢复修改前的事件与总帧数。';
    $('#truncWarn').style.display = '';
  }
  $('#truncUndo').onclick = function () {
    if (!pendingTrunc) return;
    touch();
    total = pendingTrunc.total; events = pendingTrunc.events.map(function (e) { var ev = newEv(e); if (ev.id >= uid) uid = ev.id + 1; return ev; });
    $('#total').value = total; pendingTrunc = null; $('#truncWarn').style.display = 'none';
    zoom = 0; renderAll(); GK.toast('已撤销总帧数修改');
  };
  $('#truncOk').onclick = function () { pendingTrunc = null; $('#truncWarn').style.display = 'none'; };

  root.addEventListener('input', function (e) {
    if (e.target.id === 'total') {
      var v = parseInt(e.target.value, 10); if (!isFinite(v)) return;
      var newTotal = Math.max(1, Math.min(10000, v));
      if (newTotal === total) return;
      var snapshot = { total: total, events: deepEvents() };
      total = newTotal;
      var info = clampAll();
      if (info.truncated || info.shortened) showTruncWarn(info, snapshot); else { $('#truncWarn').style.display = 'none'; pendingTrunc = null; }
      renderAll(); return;
    }
    if (e.target.id === 'fps') {
      var f2 = parseFloat(e.target.value); if (!isFinite(f2) || f2 <= 0) return;
      fps = Math.max(0.1, Math.min(240, f2)); renderTable(); renderCurrent(); drawStage(); saveStateDebounced(); return;
    }
    if (e.target.id === 'speed') {
      var sp = parseFloat(e.target.value); if (!isFinite(sp)) return;
      speed = Math.max(0.05, Math.min(8, sp)); return;
    }
    var tr = e.target.closest('#evBody tr[data-id]'); if (!tr) return;
    var ev = events.find(function (x) { return x.id === +tr.dataset.id; }); if (!ev) return;
    var k = e.target.dataset.k;
    if (k === 'name') { ev.name = e.target.value; renderCurrent(); drawCanvas(); saveStateDebounced(); return; }
    if (k === 'params') { ev.params = e.target.value; renderCurrent(); drawStage(); saveStateDebounced(); return; }
    if (k === 'track') { ev.track = e.target.value.trim() || '默认'; renderCurrent(); drawCanvas(); saveStateDebounced(); return; }
    if (k === 'type') {
      ev.type = e.target.value;
      tr.querySelector('td i').style.background = (typeOf(ev.type)).color;
      renderCurrent(); drawCanvas(); saveStateDebounced(); return;
    }
    if (k === 'start' || k === 'duration') {
      var val = parseFloat(e.target.value); if (!isFinite(val)) return;
      var frVal = unitToFrame(val);
      if (k === 'start') ev.start = Math.max(0, Math.min(total - 1, frVal));
      else ev.duration = Math.max(1, frVal);
      clampEv(ev);
      tr.querySelector('[data-c="end"]').textContent = ev.start + ev.duration - 1;
      tr.querySelector('[data-c="ms"]').textContent = GK.fmt(ev.duration / fps * 1000, 1);
      renderCurrent(); drawCanvas(); saveStateDebounced(); return;
    }
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'speed') {
      var sp = parseFloat(e.target.value); if (!isFinite(sp)) sp = 1;
      speed = Math.max(0.05, Math.min(8, sp));
      $('#speed').value = String(speed); return;
    }
    if (e.target.id === 'editUnit') { renderTable(); return; }
    if (e.target.id === 'onion' || e.target.id === 'onionN') { drawStage(); return; }
    if (e.target.closest('#evBody') && e.target.dataset.k === 'sel') { return; }
    var tr = e.target.closest('#evBody tr[data-id]'); if (!tr) return;
    var ev = events.find(function (x) { return x.id === +tr.dataset.id; });
    if (ev) { clampEv(ev); renderTable(); renderCurrent(); drawCanvas(); saveState(); }
  });
  root.addEventListener('input', function (e) {
    if (e.target.id === 'stageW' || e.target.id === 'stageH' || e.target.id === 'onionN') { drawStage(); }
    var tr = e.target.closest('#evBody tr[data-id]');
    if (tr && e.target.dataset.k === 'sel') {
      var id = +tr.dataset.id;
      if (e.target.checked) selectedIds[id] = 1; else delete selectedIds[id];
      lastClickedId = id; renderTable(); renderCurrent(); drawCanvas();
    }
  });
  $('#evBody').addEventListener('click', function (e) {
    if (e.target.closest('[data-k="del"]')) {
      var tr = e.target.closest('tr'), id = +tr.dataset.id;
      touch();
      events = events.filter(function (x) { return x.id !== id; });
      delete selectedIds[id];
      renderAll(); return;
    }
    if (e.target.closest('input,select,button')) return;
    var row = e.target.closest('tr[data-id]'); if (!row) return;
    var id = +row.dataset.id;
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      if (selectedIds[id]) delete selectedIds[id]; else selectedIds[id] = 1;
    } else selectedIds = (function () { var o = {}; o[id] = 1; return o; })();
    lastClickedId = id;
    renderTable(); renderCurrent(); drawCanvas();
  });
  $('#addEv').onclick = function () {
    if (events.length >= 500) { GK.toast('最多 500 条事件', 'err'); return; }
    var st = Math.min(frame, total - 1);
    var ev = newEv({ type: 'action', name: '新事件 ' + (events.length + 1), start: st, duration: Math.min(4, total - st), track: '默认', params: '' });
    touch();
    events.push(ev); selectedIds = {}; selectedIds[ev.id] = 1; lastClickedId = ev.id; renderAll();
    var lastTr = root.querySelector('#evBody tr:last-child'); if (lastTr) { var inp = lastTr.querySelector('[data-k="name"]'); if (inp) { inp.focus(); inp.select(); } }
  };
  $('#resetEv').onclick = function () { touch(); loadDemo(); saveState(); GK.toast('已载入示例：30 帧挥砍动作'); };
  $('#clearEv').onclick = function () { if (!events.length) { GK.toast('当前没有事件'); return; } touch(); clearEvents(); saveState(); GK.toast('已清空全部事件'); };

  // ---------- 复制 / 粘贴 / 删除多选 ----------
  function copySel() {
    var s = selEvents(); if (!s.length) { GK.toast('请先选中事件（Ctrl/Shift 可多选）', 'err'); return; }
    clipboard = s.map(function (e) { return { type: e.type, name: e.name, start: e.start, duration: e.duration, track: e.track, params: e.params }; });
    GK.toast('已复制 ' + clipboard.length + ' 个事件，可点「粘贴到当前帧」或按 Ctrl+V');
  }
  function pasteSel() {
    if (!clipboard.length) { GK.toast('剪贴板为空，先复制所选事件', 'err'); return; }
    if (events.length + clipboard.length > 500) { GK.toast('最多 500 条事件，粘贴后会超出上限', 'err'); return; }
    touch();
    var minStart = Math.min.apply(null, clipboard.map(function (e) { return e.start; }));
    var created = [];
    clipboard.forEach(function (c) {
      var st = Math.max(0, Math.min(total - 1, frame + (c.start - minStart)));
      var ev = newEv({ type: c.type, name: c.name, start: st, duration: Math.min(c.duration, total - st), track: c.track, params: c.params });
      clampEv(ev); events.push(ev); created.push(ev);
    });
    selectedIds = {}; created.forEach(function (e) { selectedIds[e.id] = 1; });
    renderAll(); GK.toast('已粘贴 ' + created.length + ' 个事件到第 ' + frame + ' 帧附近');
  }
  function delSelected() {
    var n = selCount(); if (!n) { GK.toast('没有选中的事件', 'err'); return; }
    touch();
    events = events.filter(function (e) { return !selectedIds[e.id]; });
    selectedIds = {}; renderAll(); GK.toast('已删除 ' + n + ' 个事件');
  }
  $('#copySel').onclick = copySel;
  $('#pasteSel').onclick = pasteSel;
  $('#delSel').onclick = delSelected;

  // ---------- 键盘快捷键 ----------
  function onKey(e) {
    if (!root.isConnected) return; // 非激活标签页不拦截键盘
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); setFrame(frame - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setFrame(frame + 1); }
    else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (playing) stopPlay(); else startPlay(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { if (selCount()) { e.preventDefault(); copySel(); } }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') { if (clipboard.length) { e.preventDefault(); pasteSel(); } }
    else if (e.key === 'Delete' || e.key === 'Backspace') { if (selCount()) { e.preventDefault(); delSelected(); } }
  }
  document.addEventListener('keydown', onKey);

  // ---------- 自定义事件类型 ----------
  $('#addType').onclick = function () {
    var names = typeList().map(function (t) { return t.name; });
    var n = 1, nm = '自定义 ' + n; while (names.indexOf(nm) >= 0) { n++; nm = '自定义 ' + n; }
    var used = typeList().map(function (t) { return String(t.color).toUpperCase(); });
    var col = CUSTOM_COLORS.filter(function (c) { return used.indexOf(c.toUpperCase()) < 0; })[0] || CUSTOM_COLORS[customTypes.length % CUSTOM_COLORS.length];
    var key = 'ct' + (++ctSeq);
    touch();
    customTypes.push({ key: key, name: nm, color: col });
    saveTypes(); renderLegend(); renderTypeEditor(); renderTable(); renderCurrent(); drawCanvas();
    var inp = root.querySelector('.ct-name[data-ct="' + key + '"]'); if (inp) { inp.focus(); inp.select(); }
    GK.toast('已新建类型「' + nm + '」，可直接改名字和颜色');
  };
  $('#typeEditor').addEventListener('input', function (e) {
    var key = e.target.dataset.ct; if (!key) return;
    var c = null; customTypes.forEach(function (x) { if (x.key === key) c = x; }); if (!c) return;
    if (e.target.classList.contains('ct-name')) {
      c.name = e.target.value.trim() || '自定义';
      Array.prototype.forEach.call(root.querySelectorAll('#evBody select[data-k="type"] option'), function (o) { if (o.value === key) o.textContent = c.name; });
      renderLegend(); renderCurrent(); drawCanvas(); saveTypes();
    } else if (e.target.classList.contains('ct-color')) {
      c.color = e.target.value;
      renderLegend(); renderTable(); renderCurrent(); drawCanvas(); saveTypes();
    }
  });
  $('#typeEditor').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ctdel]'); if (!b) return;
    var key = b.dataset.ctdel;
    touch();
    customTypes = customTypes.filter(function (x) { return x.key !== key; });
    events.forEach(function (ev) { if (ev.type === key) ev.type = 'action'; });
    saveTypes(); renderLegend(); renderTypeEditor(); renderAll();
    GK.toast('已删除该自定义类型');
  });

  // ---------- 导出 / 导入 ----------
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function eventCsv() {
    var lines = ['事件名称,类型,起始帧,持续帧,结束帧,起始时间_ms,结束时间_ms,持续时长_ms,轨道,参数'];
    events.slice().sort(function (a, b) { return a.start - b.start || a.id - b.id; }).forEach(function (ev) {
      var t = typeOf(ev.type);
      var sMs = ev.start / fps * 1000, eMs = (ev.start + ev.duration - 1) / fps * 1000;
      lines.push([ev.name || '未命名', t.name, ev.start, ev.duration, ev.start + ev.duration - 1, GK.round(sMs, 2), GK.round(eMs, 2), GK.round(ev.duration / fps * 1000, 2), ev.track || '默认', ev.params || ''].map(csvCell).join(','));
    });
    return lines.join('\r\n');
  }
  function frameCsv() {
    var lines = ['帧,时间_ms,触发事件,触发类型,轨道,参数'];
    for (var f = 0; f < total; f++) {
      var act = events.filter(function (ev) { return activeAt(ev, f); }).sort(function (a, b) { return a.start - b.start; });
      lines.push([f, GK.round(f / fps * 1000, 2), act.map(function (ev) { return ev.name || '未命名'; }).join(' | '), act.map(function (ev) { return typeOf(ev.type).name; }).join(' | '), act.map(function (ev) { return ev.track || '默认'; }).join(' | '), act.map(function (ev) { return ev.params || ''; }).join(' | ')].map(csvCell).join(','));
    }
    return lines.join('\r\n');
  }
  function engineJson() {
    var lr = loopRange();
    return {
      generator: 'Dev Toolbox', version: 2, totalFrames: total, fps: fps, durationMs: GK.round(total / fps * 1000, 2),
      loop: $('#loopOn').checked ? { startFrame: lr.l0, endFrame: lr.l1 } : null,
      events: events.slice().sort(function (a, b) { return a.start - b.start || a.id - b.id; }).map(function (ev) {
        var t = typeOf(ev.type);
        return {
          id: ev.id, name: ev.name || '未命名', type: ev.type, typeName: t.name, track: ev.track || '默认',
          startFrame: ev.start, endFrame: ev.start + ev.duration - 1, durationFrames: ev.duration,
          startMs: GK.round(ev.start / fps * 1000, 2), endMs: GK.round((ev.start + ev.duration) / fps * 1000, 2), durationMs: GK.round(ev.duration / fps * 1000, 2),
          params: parseParams(ev.params), paramsRaw: ev.params || ''
        };
      })
    };
  }
  $('#cpEvCsv').onclick = function () { GK.copy(eventCsv()); };
  $('#dlEvCsv').onclick = function () { GK.download('timeline_events.csv', '\uFEFF' + eventCsv() + '\r\n', 'text/csv;charset=utf-8'); };
  $('#cpFrameCsv').onclick = function () { GK.copy(frameCsv()); };
  $('#dlFrameCsv').onclick = function () { GK.download('timeline_frames.csv', '\uFEFF' + frameCsv() + '\r\n', 'text/csv;charset=utf-8'); };
  $('#cpEvJson').onclick = function () { GK.copy(JSON.stringify(engineJson(), null, 2)); GK.toast('已复制事件 JSON'); };
  $('#dlEvJson').onclick = function () { GK.download('timeline_events.json', JSON.stringify(engineJson(), null, 2), 'application/json'); };
  $('#dlEngine').onclick = function () { GK.download('timeline_engine_events.json', JSON.stringify(engineJson(), null, 2), 'application/json'); };

  // CSV 解析（支持引号内逗号/换行/双引号转义）
  function parseCsv(text) {
    text = text.replace(/^\uFEFF/, '');
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
        else cur += c;
      } else {
        if (c === '"') inQ = true;
        else if (c === ',') { row.push(cur); cur = ''; }
        else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
        else if (c === '\r') { /* skip */ }
        else cur += c;
      }
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ''; }); });
  }
  function typeKeyFromName(v) {
    v = String(v || '').trim(); if (!v) return 'action';
    if (TYPES[v]) return v;
    var list = typeList();
    for (var i = 0; i < list.length; i++) if (list[i].key === v || list[i].name === v) return list[i].key;
    // 未知类型：自动建自定义类型
    var key = 'ct' + (++ctSeq);
    customTypes.push({ key: key, name: v, color: CUSTOM_COLORS[customTypes.length % CUSTOM_COLORS.length] });
    saveTypes(); return key;
  }
  function importText(text, filename) {
    var base = (filename || '').toLowerCase();
    var trimmed = text.trim();
    if (base.endsWith('.json') || trimmed[0] === '{' || trimmed[0] === '[') {
      var data;
      try { data = JSON.parse(trimmed.replace(/^\uFEFF/, '')); } catch (e) { GK.toast('JSON 解析失败：' + e.message, 'err'); return; }
      var arr = Array.isArray(data) ? data : (Array.isArray(data.events) ? data.events : null);
      if (!arr) { GK.toast('JSON 中没有 events 数组', 'err'); return; }
      touch();
      if (data.totalFrames) { total = Math.max(1, Math.min(10000, Math.round(data.totalFrames))); $('#total').value = total; }
      if (data.fps) { fps = Math.max(0.1, Math.min(240, parseFloat(data.fps) || 24)); $('#fps').value = fps; }
      var newEvs = [];
      arr.forEach(function (o) {
        var start = o.startFrame !== undefined ? o.startFrame : (o.start !== undefined ? o.start : 0);
        var dur = o.durationFrames !== undefined ? o.durationFrames : (o.duration !== undefined ? o.duration : ((o.endFrame !== undefined ? o.endFrame - start + 1 : 1)));
        var params = o.paramsRaw !== undefined ? o.paramsRaw : (o.params && typeof o.params === 'object' ? JSON.stringify(o.params) : (o.params || ''));
        newEvs.push(newEv({ type: typeKeyFromName(o.type || o.typeName), name: o.name || '未命名', start: start, duration: dur, track: o.track || '默认', params: params }));
      });
      events = newEvs; selectedIds = {}; renderLegend(); renderTypeEditor();
      clampAll(); renderAll(); GK.toast('已导入 ' + events.length + ' 条事件'); return;
    }
    // CSV
    var rows = parseCsv(text);
    if (rows.length < 2) { GK.toast('CSV 内容不足，至少需要表头和一行事件', 'err'); return; }
    var head = rows[0].map(function (h) { return h.trim().replace(/^\uFEFF/, ''); });
    function col() {
      for (var a = 0; a < arguments.length; a++) { var i = head.indexOf(arguments[a]); if (i >= 0) return i; }
      return -1;
    }
    var cName = col('事件名称', 'name'), cType = col('类型', 'type'), cStart = col('起始帧', 'start', 'startFrame'), cDur = col('持续帧', 'duration', 'durationFrames'), cEnd = col('结束帧', 'endFrame'), cTrack = col('轨道', 'track'), cParams = col('参数', 'params', 'paramsRaw');
    if (cStart < 0 || (cDur < 0 && cEnd < 0)) { GK.toast('CSV 缺少必需列：至少需要「起始帧」和「持续帧 / 结束帧」', 'err'); return; }
    touch();
    var importTotal = -1, out = [];
    rows.slice(1).forEach(function (r) {
      var st = parseFloat(r[cStart]); if (!isFinite(st)) return;
      var du = (cDur >= 0 && isFinite(parseFloat(r[cDur]))) ? parseFloat(r[cDur]) : (isFinite(parseFloat(r[cEnd])) ? parseFloat(r[cEnd]) - st + 1 : 1);
      if (st + du > importTotal) importTotal = st + du;
      out.push(newEv({ type: typeKeyFromName(cType >= 0 ? r[cType] : 'action'), name: cName >= 0 ? r[cName] : '事件', start: st, duration: Math.max(1, du), track: cTrack >= 0 ? r[cTrack] : '默认', params: cParams >= 0 ? r[cParams] : '' }));
    });
    if (!out.length) { GK.toast('CSV 中没有可导入的有效事件', 'err'); return; }
    if (importTotal > total) { total = Math.min(10000, Math.ceil(importTotal)); $('#total').value = total; }
    events = out; selectedIds = {}; renderLegend(); renderTypeEditor(); clampAll(); renderAll();
    GK.toast('已导入 ' + events.length + ' 条事件（可继续在时间轴拖动编辑）');
  }
  $('#importBtn').onclick = function () { $('#importFile').click(); };
  $('#importFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var self = this;
    GK.readFile(f, 'text').then(function (txt) { importText(txt, f.name); }).catch(function (e) { GK.toast('读取失败：' + e.message, 'err'); });
    this.value = '';
  });

  ctx.onTheme(function () { drawCanvas(); drawStage(); });
  ctx.onCleanup(function () { stopPlay(); scrubbing = false; drag = null; document.removeEventListener('keydown', onKey); });
  ctx.registerState({
    full: true,
    get: function () {
      return {
        events: deepEvents(),
        total: total, fps: fps, speed: speed,
        editUnit: $('#editUnit').value,
        loopOn: $('#loopOn').checked,
        loopStart: parseInt($('#loopStart').value, 10) || 0,
        loopEnd: parseInt($('#loopEnd').value, 10) || 0,
        stageW: $('#stageW').value, stageH: $('#stageH').value,
        onion: $('#onion').checked, onionN: $('#onionN').value,
        customTypes: customTypes.map(function (c) { return { key: c.key, name: c.name, color: c.color }; })
      };
    },
    set: function (st) {
      if (!st || typeof st !== 'object') return;
      stopPlay();
      if (Array.isArray(st.customTypes)) {
        customTypes = st.customTypes.filter(function (c) { return c && c.key && typeof c.name === 'string' && c.color; }).map(function (c) { return { key: c.key, name: c.name, color: c.color }; });
        customTypes.forEach(function (c) { var m = /^ct(\d+)$/.exec(c.key); if (m) ctSeq = Math.max(ctSeq, +m[1]); });
      }
      if (Array.isArray(st.events)) {
        events = [];
        st.events.forEach(function (e) { var ev = newEv(e); if (ev.id >= uid) uid = ev.id + 1; events.push(ev); });
      }
      if (st.total != null) { total = Math.max(1, Math.min(10000, Math.round(+st.total || 30))); $('#total').value = total; }
      if (st.fps != null) { fps = Math.max(0.1, Math.min(240, parseFloat(st.fps) || 24)); $('#fps').value = fps; }
      if (st.speed != null) { speed = Math.max(0.05, Math.min(8, parseFloat(st.speed) || 1)); $('#speed').value = String(speed); }
      if (st.editUnit === 'frame' || st.editUnit === 'sec' || st.editUnit === 'ms') $('#editUnit').value = st.editUnit;
      $('#loopOn').checked = !!st.loopOn;
      if (st.loopStart != null) $('#loopStart').value = st.loopStart;
      if (st.loopEnd != null) $('#loopEnd').value = st.loopEnd;
      if (st.stageW != null) $('#stageW').value = st.stageW;
      if (st.stageH != null) $('#stageH').value = st.stageH;
      $('#onion').checked = !!st.onion;
      if (st.onionN != null) $('#onionN').value = st.onionN;
      clampAll(); selectedIds = {}; lastClickedId = null; frame = Math.min(frame, total - 1);
      pendingTrunc = null; $('#truncWarn').style.display = 'none';
      renderLegend(); renderTypeEditor(); renderAll();
    }
  });
  renderLegend();
  renderTypeEditor();
  if (!loadSaved()) { $('#total').value = total; $('#fps').value = fps; events = []; frame = 0; }
  $('#loopStart').value = Math.max(0, Math.min(total - 1, parseInt($('#loopStart').value, 10) || 0));
  $('#loopEnd').value = Math.max(0, Math.min(total - 1, parseInt($('#loopEnd').value, 10) || 0));
  renderAll();
});