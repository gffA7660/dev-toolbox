/* 帧预算分配：目标 FPS、各模块耗时、帧预算进度条、可支撑帧率 */
GK.registerTool('frame-budget', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var mods = [
    { name: '渲染', ms: 0 }, { name: '物理', ms: 0 }, { name: 'AI', ms: 0 },
    { name: '网络', ms: 0 }, { name: '动画', ms: 0 }, { name: 'UI', ms: 0 }
  ];
  var REF = { '渲染': 4, '物理': 1.5, 'AI': 1, '网络': 0.6, '动画': 1.2, 'UI': 0.8, '脚本逻辑': 0.7, '音频': 0.3 };
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">目标帧率 <small>FRAME BUDGET PLANNER</small><span class="ph-r"><span class="pill acc" id="fbPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:130px;margin:0"><span>目标 FPS</span><select id="fbFps"><option value="30">30</option><option value="60" selected>60</option><option value="120">120</option><option value="144">144</option><option value="custom">自定义…</option></select></label>
        <label class="f" style="width:120px;margin:0;display:none" id="fbCustomWrap"><span>自定义 FPS</span><input type="number" id="fbCustom" min="1" max="1000" step="1" value="90"></label>
        <button class="btn sm" id="fbAdd">添加模块</button>
        <button class="btn sm ghost" id="fbRef">填入常见参考耗时</button>
        <button class="btn sm ghost" id="fbZero">全部归零</button>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="fbCsv">导出 CSV</button>
      </div>
      <div class="hint" style="margin-top:8px">帧预算 = 1000 / 目标 FPS（毫秒）。例如 60 FPS 每帧只有 16.67 ms，是所有模块耗时之和的天花板。模块名和耗时都可以改，行数不限。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">模块耗时分配 <small>MODULES</small><span class="ph-r"><span class="pill" id="fbModCount">6 项</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0"><table class="tbl"><thead><tr><th>模块</th><th class="num" style="width:140px">耗时 ms</th><th class="num">占帧预算</th><th class="num">占已用</th><th style="width:42px"></th></tr></thead><tbody id="fbRows"></tbody></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">预算占用图 <small>BUDGET BREAKDOWN</small><span class="ph-r"><span class="pill" id="fbBudgetPill">—</span></span></div>
        <div class="tpanel-b">
          <div id="fbStack" style="height:30px;border-radius:5px;overflow:hidden;display:flex;border:1px solid var(--line);background:var(--field)"></div>
          <div style="position:relative;height:16px;margin-top:2px"><span id="fbMark" style="position:absolute;top:0;font-size:10px;color:var(--sub);transform:translateX(-50%);white-space:nowrap">预算线</span></div>
          <div id="fbBars" style="display:flex;flex-direction:column;gap:6px;margin-top:6px"></div>
          <div class="hint" id="fbChartHint" style="margin-top:8px">彩色条叠加显示每个模块占用的帧时间，右侧虚线位置是 100% 帧预算；总耗时超过预算时整条变红。</div>
        </div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">预算结论 <small>RESULTS</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="fbBudget">—</b><span>单帧预算 ms</span></div>
            <div class="stat"><b id="fbTotal">—</b><span>模块总耗时 ms</span></div>
            <div class="stat"><b id="fbRemain">—</b><span>剩余 / 超出 ms</span></div>
            <div class="stat"><b id="fbMaxFps">—</b><span>可支撑 FPS</span></div>
          </div>
          <div class="out" id="fbOut" style="margin-top:10px;font-size:12px;line-height:1.8">在左侧填写每个模块的耗时后实时计算。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">优化优先级 <small>WHO IS EATING THE FRAME</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:330px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>#</th><th>模块</th><th class="num">耗时 ms</th><th class="num">已用占比</th><th class="num">若砍半可省</th></tr></thead><tbody id="fbRank"><tr><td colspan="5" style="color:var(--dim)">填写耗时后显示</td></tr></tbody></table></div></div>
      </div>
    </div>
  </div>`;

  var COLORS = ['#4fa3d8', '#e0a04d', '#4fb58a', '#9b7be0', '#e07b9b', '#c4a35a', '#5ac8c8', '#d86e6e', '#7d8fa8', '#b78fd6'];
  function targetFps() {
    var m = $('#fbFps').value;
    if (m === 'custom') { var c = parseFloat($('#fbCustom').value); return (c > 0 && c <= 1000) ? c : 60; }
    return parseFloat(m) || 60;
  }
  function renderRows() {
    $('#fbRows').innerHTML = mods.map(function (m, i) {
      return '<tr data-i="' + i + '"><td><input type="text" class="fb-name" data-i="' + i + '" value="' + GK.esc(m.name) + '" placeholder="模块名" style="height:26px;width:100%"></td><td class="num"><input type="number" class="fb-ms" data-i="' + i + '" min="0" max="10000" step="0.1" value="' + (m.ms || 0) + '" style="height:26px;width:100px;text-align:right"></td><td class="num fb-pct">—</td><td class="num fb-used">—</td><td><button class="btn sm ghost fb-del" data-i="' + i + '" title="删除模块">×</button></td></tr>';
    }).join('');
    $('#fbModCount').textContent = mods.length + ' 项';
  }
  function recalc(light) {
    var fps = targetFps(), budget = 1000 / fps;
    var total = mods.reduce(function (s, m) { return s + (m.ms || 0); }, 0);
    var remain = budget - total, over = remain < -1e-9;
    $('#fbPill').textContent = fps + ' FPS · 预算 ' + budget.toFixed(2) + ' ms';
    $('#fbBudget').textContent = budget.toFixed(2) + ' ms'; $('#fbTotal').textContent = total.toFixed(2) + ' ms';
    $('#fbRemain').textContent = over ? '超出 ' + Math.abs(remain).toFixed(2) + ' ms' : '剩余 ' + remain.toFixed(2) + ' ms';
    $('#fbRemain').style.color = over ? '#e05d5d' : '';
    $('#fbMaxFps').textContent = total > 0 ? Math.floor(1000 / total) + ' FPS' : '—';
    // 行内占比
    var rows = $('#fbRows').querySelectorAll('tr');
    mods.forEach(function (m, i) {
      var tr = rows[i]; if (!tr) return;
      var bp = budget > 0 ? m.ms / budget * 100 : 0, up = total > 0 ? m.ms / total * 100 : 0;
      var c1 = tr.querySelector('.fb-pct'), c2 = tr.querySelector('.fb-used');
      if (c1) { c1.textContent = bp.toFixed(1) + '%'; c1.style.color = bp > 100 ? '#e05d5d' : ''; }
      if (c2) c2.textContent = up.toFixed(1) + '%';
    });
    // 叠加条
    var norm = Math.max(budget, total) || 1;
    function stackHtml() {
      return mods.filter(function (m) { return m.ms > 0; }).map(function (m) {
        var idx = mods.indexOf(m), w = m.ms / norm * 100;
        return '<div title="' + GK.esc(m.name) + ' ' + m.ms.toFixed(2) + ' ms" style="width:' + w.toFixed(3) + '%;height:100%;background:' + COLORS[idx % COLORS.length] + ';flex:0 0 auto"></div>';
      }).join('') + (total <= budget ? '<div style="flex:1;background:var(--field)"></div>' : '');
    }
    $('#fbStack').innerHTML = stackHtml();
    $('#fbStack').style.outline = over ? '1px solid #e05d5d' : 'none';
    var markLeft = Math.min(100, budget / norm * 100);
    $('#fbMark').style.left = markLeft + '%';
    $('#fbMark').textContent = over ? '预算线 ' + budget.toFixed(1) + ' ms（已超出）' : '预算线 ' + budget.toFixed(1) + ' ms';
    $('#fbMark').style.color = over ? '#e05d5d' : 'var(--sub)';
    var maxM = Math.max.apply(null, mods.map(function (m) { return m.ms || 0; }).concat([budget])) || 1;
    $('#fbBars').innerHTML = mods.length ? mods.map(function (m, i) {
      var bw = Math.max(0, Math.min(100, m.ms / maxM * 100)), bl = budget / maxM * 100;
      return '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px"><span style="width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + GK.esc(m.name || '模块 ' + (i + 1)) + '</span><div style="flex:1;position:relative;height:12px;background:var(--field);border:1px solid var(--line);border-radius:3px"><div style="height:100%;width:' + bw.toFixed(2) + '%;background:' + COLORS[i % COLORS.length] + ';border-radius:2px"></div><div style="position:absolute;top:-1px;bottom:-1px;left:' + Math.min(100, bl).toFixed(2) + '%;width:1px;background:#e0a04d"></div></div><span class="mono" style="width:62px;text-align:right">' + (m.ms || 0).toFixed(2) + ' ms</span></div>';
    }).join('') : '<div class="hint" style="margin:0">还没有模块，点上方“添加模块”。</div>';
    $('#fbBudgetPill').textContent = '已用 ' + (total / budget * 100).toFixed(1) + '%';
    $('#fbBudgetPill').style.color = over ? '#e05d5d' : '';
    var head = over ? '<b style="color:#e05d5d">超出预算 ' + Math.abs(remain).toFixed(2) + ' ms。</b>在 ' + fps + ' FPS 下每帧只给你 ' + budget.toFixed(2) + ' ms，需要至少把某些模块合计压缩 ' + Math.abs(remain).toFixed(2) + ' ms，或把目标帧率降到 ' + Math.floor(1000 / Math.max(total, 0.001)) + ' FPS。' : '<b>预算内，还剩 ' + remain.toFixed(2) + ' ms 余量</b>（' + (remain / budget * 100).toFixed(1) + '%）。建议至少留出 15% ~ 20% 的余量给 GC、加载尖峰和低端机波动。';
    if (!over && remain / budget < 0.15) head += '<br><b style="color:#e0a04d">余量偏紧：</b>低于 15%，低端机可能掉帧。';
    if (fps !== 60) head += '<br>换算成 60 FPS：当前总耗时 ' + total.toFixed(2) + ' ms，' + (total <= 16.6667 ? '还能跑 60 FPS（余量 ' + (16.6667 - total).toFixed(2) + ' ms）' : '已经跑不稳 60 FPS（超出 ' + (total - 16.6667).toFixed(2) + ' ms）') + '。';
    $('#fbOut').innerHTML = head;
    // 排名
    var ranked = mods.map(function (m, i) { return { name: m.name || ('模块 ' + (i + 1)), ms: m.ms || 0, color: COLORS[i % COLORS.length] }; }).filter(function (m) { return m.ms > 0; }).sort(function (a, b) { return b.ms - a.ms; });
    $('#fbRank').innerHTML = ranked.length ? ranked.map(function (m, i) {
      return '<tr><td>' + (i + 1) + '</td><td><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + m.color + ';margin-right:5px"></i>' + GK.esc(m.name) + '</td><td class="num mono">' + m.ms.toFixed(2) + '</td><td class="num">' + (total ? (m.ms / total * 100).toFixed(1) : '0.0') + '%</td><td class="num">' + (m.ms / 2).toFixed(2) + ' ms</td></tr>';
    }).join('') : '<tr><td colspan="5" style="color:var(--dim)">填写耗时后显示</td></tr>';
  }
  function touch(save) { if (save && typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }
  // 事件委托：行内输入与删除
  $('#fbRows').addEventListener('input', function (e) {
    var t = e.target, i = parseInt(t.dataset.i, 10); if (isNaN(i) || !mods[i]) return;
    if (t.classList.contains('fb-name')) mods[i].name = t.value;
    else if (t.classList.contains('fb-ms')) { var v = parseFloat(t.value); mods[i].ms = (isFinite(v) && v >= 0) ? v : 0; }
    recalc(true); touch(true);
  });
  $('#fbRows').addEventListener('click', function (e) {
    var b = e.target.closest('.fb-del'); if (!b) return;
    var i = parseInt(b.dataset.i, 10); if (isNaN(i)) return;
    mods.splice(i, 1); renderRows(); recalc(); if (typeof ctx.touchState === 'function') ctx.touchState();
  });
  $('#fbAdd').onclick = function () { mods.push({ name: '新模块', ms: 0 }); renderRows(); recalc(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#fbRef').onclick = function () {
    var hit = 0;
    mods.forEach(function (m) { if (REF.hasOwnProperty(m.name) && !(m.ms > 0)) { m.ms = REF[m.name]; hit++; } });
    if (!hit) mods.forEach(function (m) { if (m.ms <= 0) { m.ms = 0.5; hit++; } });
    renderRows(); recalc(); if (typeof ctx.touchState === 'function') ctx.touchState();
    GK.toast(hit ? '已填入 ' + hit + ' 个模块的参考耗时（可继续微调）' : '当前所有模块都已有耗时，没有覆盖');
  };
  $('#fbZero').onclick = function () { mods.forEach(function (m) { m.ms = 0; }); renderRows(); recalc(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#fbFps').onchange = function () { $('#fbCustomWrap').style.display = this.value === 'custom' ? '' : 'none'; recalc(); touch(true); };
  $('#fbCustom').addEventListener('input', function () { recalc(); touch(true); });
  $('#fbCsv').onclick = function () {
    var fps = targetFps(), budget = 1000 / fps, total = mods.reduce(function (s, m) { return s + m.ms; }, 0);
    var rows = [['模块', '耗时ms', '占帧预算%', '占已用%']];
    mods.forEach(function (m) { rows.push([m.name || '未命名', m.ms.toFixed(2), (m.ms / budget * 100).toFixed(2), total > 0 ? (m.ms / total * 100).toFixed(2) : '0']); });
    rows.push([]); rows.push(['目标FPS', fps, '单帧预算ms', budget.toFixed(2), '总耗时ms', total.toFixed(2), '剩余ms', (budget - total).toFixed(2), '可支撑FPS', total > 0 ? Math.floor(1000 / total) : '']);
    GK.download('frame-budget-' + fps + 'fps.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  };
  var persist = GK.debounce(function () { touch(true); }, 350);
  $('#fbCustom').addEventListener('input', persist);
  // 状态持久化（动态模块，整表保存）
  ctx.registerState({
    full: true,
    get: function () { return { fpsMode: $('#fbFps').value, custom: $('#fbCustom').value, mods: mods.map(function (m) { return { name: m.name, ms: m.ms }; }) }; },
    set: function (st) {
      if (!st) return;
      if (st.fpsMode) $('#fbFps').value = st.fpsMode;
      if (st.custom !== undefined) $('#fbCustom').value = st.custom;
      $('#fbCustomWrap').style.display = $('#fbFps').value === 'custom' ? '' : 'none';
      if (Array.isArray(st.mods)) mods = st.mods.map(function (m) { return { name: String(m && m.name != null ? m.name : ''), ms: Math.max(0, parseFloat(m && m.ms) || 0) }; });
      renderRows(); recalc();
    }
  });
  renderRows(); recalc();
});