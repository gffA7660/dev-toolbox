/* 任务 / 成就 / 解锁条件表：前置成环、奖励对照、引用资源 ID 校验、依赖图与导出 */
GK.registerTool('quest-table', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var TYPES = ['主线', '支线', '成就', '解锁', '日常'];
  var DEMO_ROWS = [
    { id: 'Q1', name: '初到村子', type: '主线', prereq: '', rewards: '星原币x100', refs: 'dlg:elder_start' },
    { id: 'Q2', name: '村口暗影狼', type: '主线', prereq: 'Q1', rewards: '星原币x200, 丝线x2', refs: 'dlg:wolf_intro, drop:wolf_common' },
    { id: 'Q3', name: '暮铁矿脉', type: '支线', prereq: 'Q2', rewards: '星原币x300, 暮铁x5', refs: 'dlg:mine_talk, item:pickaxe' },
    { id: 'A1', name: '首次回家', type: '成就', prereq: 'Q2', rewards: '钥匙x1, 星原币x50', refs: 'item:key_home' },
    { id: 'Q4', name: '暗紫之门', type: '解锁', prereq: 'Q5', rewards: '暗紫法杖蓝图', refs: 'dlg:gate_talk, item:dark_crystal' },
    { id: 'Q5', name: '暗紫核心', type: '主线', prereq: 'Q4', rewards: '暮铁x15', refs: 'drop:boss_dark' },
    { id: 'Q6', name: '失落的信', type: '支线', prereq: 'Q1', rewards: '星原币x80', refs: 'dlg:lost_letter, item:wood' }
  ];
  var DEMO_EXT = '对话: elder_start, wolf_intro, mine_talk, gate_talk\n掉落: wolf_common, boss_dark\n物品: key_home, dark_crystal, pickaxe, wood, silk';
  var rows = JSON.parse(JSON.stringify(DEMO_ROWS));
  var extText = DEMO_EXT;
  root.innerHTML = `
  <style>
    #qtTable input, #qtTable select { width:100%; border:1px solid var(--line); border-radius:4px; background:var(--bg); color:var(--text); padding:3px 5px; font-size:11.5px; height:26px; }
    #qtTable td { padding:4px 5px; vertical-align:middle; }
  </style>
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">任务 / 成就条件表 <small>QUEST TABLE</small><span class="ph-r"><span class="pill" id="qtPill">—</span><button class="btn xs" id="qtAdd">＋ 添加一行</button><button class="btn xs ghost" id="qtDemo">载入示例</button></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" id="qtTable" style="max-height:360px;border:none;border-radius:0">
            <table class="tbl"><thead><tr><th style="width:58px">ID</th><th style="min-width:112px">名称</th><th style="width:78px">类型</th><th style="min-width:88px">前置 ID</th><th style="min-width:136px">奖励</th><th style="min-width:170px">引用资源 <em style="font-weight:400">dlg: / drop: / item:</em></th><th style="width:30px"></th></tr></thead><tbody id="qtBody"></tbody></table>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">前置依赖图 <small>PREREQUISITE GRAPH</small></div>
        <div class="tpanel-b"><div class="canvas-box"><canvas id="qtCanvas" width="760" height="340"></canvas></div>
          <div class="hint" style="margin-top:6px">箭头从前置指向后续任务；红框与红色连线表示成环的分支，灰色节点表示因为成环而永远无法解锁。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">奖励对照 <small>REWARD SUMMARY</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:220px;border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>奖励</th><th class="num">总数量</th><th>发放任务</th></tr></thead><tbody id="qtRewardBody"></tbody></table>
        </div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">校验结果 <small>VALIDATION</small><span class="ph-r"><button class="btn xs" id="qtRun">重新校验</button></span></div>
        <div class="tpanel-b"><div id="qtStats" class="stat-row" style="margin-bottom:8px"></div><div id="qtIssues"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">外部资源 ID 清单 <small>RESOURCE IDS</small></div>
        <div class="tpanel-b">
          <label class="f"><span>每行一类 <em>对话: a, b / 掉落: x, y / 物品: m, n</em></span><textarea id="qtExt" class="code" rows="6" spellcheck="false"></textarea></label>
          <div class="hint" style="margin-top:6px">表格里写 <code>dlg:elder_start</code> 会检查「对话」清单里有没有 <code>elder_start</code>；写成 <code>drop:xxx</code> 查掉落，<code>item:xxx</code> 查物品。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出 <small>EXPORT</small></div>
        <div class="tpanel-b"><div class="btn-group">
          <button class="btn sm primary" id="qtJson">导出 JSON</button>
          <button class="btn sm" id="qtCsv">导出 CSV</button>
          <button class="btn sm ghost" id="qtCopy">复制校验摘要</button>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">规则说明 <small>RULES</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">把任务表当成可检查的数据，而不是散落在文档里的备注</p>
          <ul>
            <li><b>前置成环：</b>Q4 需要 Q5、Q5 又需要 Q4，两个任务永远无法解锁，会被标红。</li>
            <li><b>奖励对照：</b>按奖励名称聚合，看同一种货币 / 材料总共发多少、由哪些任务发。</li>
            <li><b>引用检查：</b>任务里引用的对话、掉落、物品 ID 必须在右侧清单中存在，拼错会报出来。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  var lastResult = null;
  function splitList(s) { return String(s || '').split(/[,，、;；\s]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function parseExternal(text) {
    var map = { '对话': {}, '掉落': {}, '物品': {} }, alias = { dlg: '对话', drop: '掉落', item: '物品', '对话': '对话', '掉落': '掉落', '物品': '物品' };
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var m = line.match(/^\s*([^:：]+)[:：]\s*(.*)$/); if (!m) return;
      var key = alias[m[1].trim()]; if (!key) return;
      splitList(m[2]).forEach(function (x) { map[key][x] = 1; });
    });
    return map;
  }
  function parseRewards(s) {
    return String(s || '').split(/[,，;；、]+/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) {
      var m = t.match(/^(.+?)\s*[xX×*]\s*(\d+(?:\.\d+)?)$/) || t.match(/^(\d+(?:\.\d+)?)\s*[xX×*]?\s*(.+)$/);
      if (m) { if (/^\d/.test(m[1])) return { name: m[2].trim(), qty: parseFloat(m[1]) }; return { name: m[1].trim(), qty: parseFloat(m[2]) }; }
      return { name: t, qty: 1 };
    });
  }
  function renderTable() {
    var h = '';
    rows.forEach(function (r, i) {
      h += '<tr data-ri="' + i + '">' +
        '<td><input type="text" data-qk="id" value="' + GK.esc(r.id) + '" class="mono" placeholder="Q1"></td>' +
        '<td><input type="text" data-qk="name" value="' + GK.esc(r.name) + '" placeholder="任务名"></td>' +
        '<td><select data-qk="type">' + TYPES.map(function (t) { return '<option' + (t === r.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></td>' +
        '<td><input type="text" data-qk="prereq" value="' + GK.esc(r.prereq) + '" class="mono" placeholder="Q1, Q2"></td>' +
        '<td><input type="text" data-qk="rewards" value="' + GK.esc(r.rewards) + '" placeholder="星原币x100, 暮铁x5"></td>' +
        '<td><input type="text" data-qk="refs" value="' + GK.esc(r.refs) + '" class="mono" placeholder="dlg:intro, drop:wolf"></td>' +
        '<td><button class="grp-del" data-delrow="' + i + '" title="删除这一行">×</button></td></tr>';
    });
    $n('qtBody').innerHTML = h || '<tr><td colspan="7" style="color:var(--dim);padding:12px">没有任务，点右上角添加一行。</td></tr>';
  }
  function analyze() {
    var errs = [], warns = [], idMap = {}, dup = [], len = rows.length;
    rows.forEach(function (r) {
      var id = String(r.id || '').trim();
      if (!id) { errs.push('第 ' + (rows.indexOf(r) + 1) + ' 行任务 ID 为空。'); return; }
      if (idMap[id] !== undefined) dup.push(id); idMap[id] = r;
    });
    dup.forEach(function (id) { errs.push('任务 ID 重复：' + id + '，前置引用会指向不明确。'); });
    // prereq graph
    var adj = {}, radj = {};
    rows.forEach(function (r) {
      var id = String(r.id || '').trim(); if (!id) return;
      adj[id] = adj[id] || []; radj[id] = radj[id] || [];
      splitList(r.prereq).forEach(function (p) {
        if (!idMap[p]) { errs.push('任务 ' + id + ' 的前置 ID「' + p + '」不存在。'); return; }
        adj[p] = adj[p] || []; adj[p].push(id); (radj[id] = radj[id] || []).push(p);
      });
    });
    // cycle DFS (gray stack)
    var color = {}, stack = [], cycles = [], seenCycle = {};
    function dfs(n) {
      color[n] = 1; stack.push(n);
      (adj[n] || []).forEach(function (nx) {
        if (!color[nx]) dfs(nx);
        else if (color[nx] === 1) {
          var idx = stack.indexOf(nx); if (idx < 0) return;
          var cyc = stack.slice(idx), variants = [];
          for (var i = 0; i < cyc.length; i++) variants.push(cyc.slice(i).concat(cyc.slice(0, i)).join('>')); 
          var key = variants.slice().sort()[0];
          if (!seenCycle[key]) { seenCycle[key] = 1; cycles.push(cyc); }
        }
      });
      stack.pop(); color[n] = 2;
    }
    Object.keys(adj).forEach(function (n) { if (!color[n]) dfs(n); });
    var cycleSet = {}; cycles.forEach(function (c) { c.forEach(function (x) { cycleSet[x] = 1; }); });
    // reachable: start from zero-prereq tasks, repeatedly unlock tasks whose all prereqs are reached
    var reached = {}, changed = true;
    Object.keys(idMap).forEach(function (id) { if ((radj[id] || []).length === 0) reached[id] = 1; });
    while (changed) {
      changed = false;
      Object.keys(idMap).forEach(function (id) {
        if (reached[id] || cycleSet[id]) return;
        var ps = radj[id] || [];
        if (ps.length && ps.every(function (p) { return reached[p]; })) { reached[id] = 1; changed = true; }
      });
    }
    var blocked = Object.keys(idMap).filter(function (id) { return !reached[id]; });
    // references
    var ext = parseExternal($n('qtExt').value), missing = [], refCount = 0;
    var prefixMap = { dlg: '对话', drop: '掉落', item: '物品', '对话': '对话', '掉落': '掉落', '物品': '物品' };
    rows.forEach(function (r) {
      String(r.refs || '').split(/[,，;；\s]+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (tok) {
        refCount++;
        var m = tok.match(/^([^:：]+)[:：](.+)$/);
        if (!m) { warns.push('任务 ' + r.id + ' 的引用「' + tok + '」没有类型前缀（应为 dlg: / drop: / item:）。'); return; }
        var kind = prefixMap[m[1].trim()];
        if (!kind) { warns.push('任务 ' + r.id + ' 的引用类型「' + m[1] + '」不认识，请用 dlg: / drop: / item:。'); return; }
        if (!ext[kind][m[2].trim()]) missing.push({ task: r.id, kind: kind, id: m[2].trim(), token: tok });
      });
    });
    missing.forEach(function (m) { errs.push('任务 ' + m.task + ' 引用的' + m.kind + ' ID 不存在：' + m.id + '（' + m.token + '）'); });
    cycles.forEach(function (c) { errs.push('前置成环：' + c.concat(c[0]).join(' → ') + '，环上的任务永远无法解锁。'); });
    blocked.filter(function (id) { return !cycleSet[id]; }).forEach(function (id) { warns.push('任务 ' + id + ' 依赖了成环的任务，同样永远无法解锁。'); });
    // reward summary
    var rewards = {}, rewardOrder = [];
    rows.forEach(function (r) {
      parseRewards(r.rewards).forEach(function (rw) {
        if (!rewards[rw.name]) { rewards[rw.name] = { qty: 0, tasks: [] }; rewardOrder.push(rw.name); }
        rewards[rw.name].qty = Math.round((rewards[rw.name].qty + rw.qty) * 1000) / 1000;
        if (rewards[rw.name].tasks.indexOf(r.id) < 0) rewards[rw.name].tasks.push(r.id);
      });
    });
    var rewardRows = rewardOrder.map(function (k) { return { name: k, qty: rewards[k].qty, tasks: rewards[k].tasks }; }).sort(function (a, b) { return b.qty - a.qty; });
    return { errs: errs, warns: warns, cycles: cycles, cycleSet: cycleSet, blocked: blocked, reached: reached, missing: missing, refCount: refCount, rewardRows: rewardRows, adj: adj, radj: radj, idMap: idMap, rowCount: rows.length };
  }
  function run() {
    var r = analyze(); lastResult = r;
    $n('qtPill').textContent = r.rowCount + ' 条任务 · ' + (r.errs.length ? r.errs.length + ' 个问题' : '通过');
    $n('qtStats').innerHTML =
      '<div class="stat"><b>' + r.rowCount + '</b><span>任务 / 成就</span></div>' +
      '<div class="stat' + (r.cycles.length ? ' bad' : '') + '"><b>' + r.cycles.length + '</b><span>前置环</span></div>' +
      '<div class="stat' + (r.blocked.length ? ' warn' : '') + '"><b>' + r.blocked.length + '</b><span>无法解锁</span></div>' +
      '<div class="stat' + (r.missing.length ? ' bad' : '') + '"><b>' + r.missing.length + '</b><span>引用缺失</span></div>';
    var h = '';
    if (!r.errs.length && !r.warns.length) h = '<div class="tnote ok"><b>检查通过：</b>' + r.rowCount + ' 条任务前置无环、全部可解锁，' + r.refCount + ' 处资源引用全部存在。</div>';
    else {
      if (r.errs.length) h += '<div class="tnote err"><b>错误 ' + r.errs.length + ' 项：</b><ul style="margin:5px 0 0;padding-left:18px">' + r.errs.map(function (e) { return '<li>' + GK.esc(e) + '</li>'; }).join('') + '</ul></div>';
      if (r.warns.length) h += '<div class="tnote" style="margin-top:8px"><b>提醒 ' + r.warns.length + ' 项：</b><ul style="margin:5px 0 0;padding-left:18px">' + r.warns.map(function (e) { return '<li>' + GK.esc(e) + '</li>'; }).join('') + '</ul></div>';
    }
    $n('qtIssues').innerHTML = h;
    if (!r.rewardRows.length) $n('qtRewardBody').innerHTML = '<tr><td colspan="3" style="color:var(--dim)">还没有奖励数据</td></tr>';
    else $n('qtRewardBody').innerHTML = r.rewardRows.map(function (rw) {
      return '<tr><td><b>' + GK.esc(rw.name) + '</b></td><td class="num mono"><b>' + (Math.round(rw.qty * 1000) / 1000) + '</b></td><td style="font-size:11.5px;color:var(--sub)">' + rw.tasks.map(GK.esc).join('、') + '</td></tr>';
    }).join('');
    draw(r);
  }
  function draw(r) {
    var cv = $n('qtCanvas'), c2 = cv.getContext('2d');
    var cs = getComputedStyle(document.documentElement);
    var col = { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', line: cs.getPropertyValue('--line2').trim() || '#94a3b8', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', red: '#c0392b', dim: '#94a3b8', green: cs.getPropertyValue('--cat-text').trim() || '#248e47', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0' };
    var ids = rows.map(function (x) { return String(x.id || '').trim(); }).filter(Boolean);
    var W = 760;
    // assign layer: BFS from roots along adj; if no roots, start from first
    var depth = {}, queue = [];
    ids.forEach(function (id) { if (!(r.radj[id] || []).length) { depth[id] = 0; queue.push(id); } });
    if (!queue.length && ids.length) { depth[ids[0]] = 0; queue.push(ids[0]); }
    var guard = 0;
    while (queue.length && guard++ < 2000) {
      var cur = queue.shift();
      (r.adj[cur] || []).forEach(function (nx) {
        var nd = Math.min(4, depth[cur] + 1);
        if (depth[nx] === undefined || nd > depth[nx]) { depth[nx] = Math.min(4, nd); queue.push(nx); }
      });
    }
    ids.forEach(function (id) { if (depth[id] === undefined) depth[id] = 4; });
    var cols = [[], [], [], [], []];
    ids.forEach(function (id) { cols[depth[id]].push(id); });
    var boxW = 126, boxH = 38, gapY = 18, padX = 22, padY = 24, colGap = 28;
    var maxRows = Math.max.apply(null, cols.map(function (c) { return c.length; }).concat([1]));
    cv.width = W;
    cv.height = Math.max(220, padY * 2 + maxRows * (boxH + gapY));
    c2.clearRect(0, 0, cv.width, cv.height); c2.fillStyle = col.card; c2.fillRect(0, 0, cv.width, cv.height);
    var activeCols = cols.filter(function (c) { return c.length; }).length || 1;
    var totalW = activeCols * boxW + (activeCols - 1) * colGap;
    var startX = Math.max(14, (W - totalW) / 2);
    var pos = {};
    cols.forEach(function (c, ci) {
      var x = startX + ci * (boxW + colGap), totalH = c.length * boxH + (c.length - 1) * gapY, y0 = Math.max(padY, (cv.height - totalH) / 2 - 8);
      c.forEach(function (id, i) { pos[id] = { x: x, y: y0 + i * (boxH + gapY), w: boxW, h: boxH, id: id }; });
    });
    // edges
    ids.forEach(function (id) {
      (r.radj[id] || []).forEach(function (p) {
        var a = pos[p], b = pos[id]; if (!a || !b) return;
        var cyc = r.cycleSet[p] && r.cycleSet[id];
        c2.strokeStyle = cyc ? col.red : col.line; c2.lineWidth = cyc ? 1.8 : 1.1; c2.setLineDash(cyc ? [4, 3] : []);
        var x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2;
        if (b.x <= a.x) { // back edge: curve around top/bottom
          x1 = a.x + a.w / 2; y1 = a.y; x2 = b.x + b.w / 2; y2 = b.y;
          var bend = 28 + ((a.x === b.x) ? 22 : 0);
          c2.beginPath(); c2.moveTo(x1, y1); c2.bezierCurveTo(x1 + bend, y1 - bend - 14, x2 + bend, y2 - bend - 14, x2, y2); c2.stroke();
        } else {
          var mx = (x1 + x2) / 2;
          c2.beginPath(); c2.moveTo(x1, y1); c2.bezierCurveTo(mx, y1, mx, y2, x2, y2); c2.stroke();
        }
        c2.setLineDash([]);
      });
    });
    // nodes
    ids.forEach(function (id) {
      var b = pos[id]; if (!b) return;
      var bad = r.cycleSet[id], dead = !r.reached[id] && !bad, on = bad || dead;
      c2.fillStyle = col.card; c2.strokeStyle = bad ? col.red : dead ? col.dim : col.blue; c2.lineWidth = bad ? 2 : 1.2;
      round(c2, b.x, b.y, b.w, b.h, 6); c2.fill(); c2.stroke();
      var row = rows.find(function (x) { return String(x.id || '').trim() === id; }) || {};
      c2.fillStyle = on ? (bad ? col.red : col.sub) : col.text; c2.font = '700 11.5px "Microsoft YaHei UI",sans-serif';
      var title = (id + ' ' + (row.name || ''));
      c2.save(); c2.beginPath(); c2.rect(b.x + 6, b.y, b.w - 10, b.h - 12); c2.clip();
      c2.fillText(title, b.x + 7, b.y + 16); c2.restore();
      c2.fillStyle = col.sub; c2.font = '9.5px "Microsoft YaHei UI",sans-serif';
      c2.fillText((row.type || '任务') + (bad ? ' · 成环' : dead ? ' · 无法解锁' : ''), b.x + 7, b.y + 30);
    });
    // legend
    c2.font = '10px "Microsoft YaHei UI",sans-serif'; c2.fillStyle = col.sub;
    c2.fillText('蓝框 可解锁   红框 成环   灰框 被成环阻塞   列 = 前置深度', 14, cv.height - 8);
    function round(c, x, y, w, h, rr) { c.beginPath(); c.moveTo(x + rr, y); c.arcTo(x + w, y, x + w, y + h, rr); c.arcTo(x + w, y + h, x, y + h, rr); c.arcTo(x, y + h, x, y, rr); c.arcTo(x, y, x + w, y, rr); c.closePath(); }
  }
  // events
  var deb = GK.debounce(function () { run(); ctx.touchState(); }, 320);
  $n('qtBody').addEventListener('input', function (e) {
    var tr = e.target.closest('tr'); if (!tr) return;
    var i = Number(tr.dataset.ri), k = e.target.getAttribute('data-qk'); if (!rows[i] || !k) return;
    rows[i][k] = e.target.value; run(); ctx.touchState();
  });
  $n('qtBody').addEventListener('change', function (e) {
    var tr = e.target.closest('tr'); if (!tr) return;
    var i = Number(tr.dataset.ri), k = e.target.getAttribute('data-qk'); if (!rows[i] || !k) return;
    rows[i][k] = e.target.value; run(); ctx.touchState();
  });
  $n('qtBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-delrow]'); if (!b) return;
    rows.splice(Number(b.getAttribute('data-delrow')), 1); renderTable(); run(); ctx.touchState();
  });
  $n('qtAdd').addEventListener('click', function () {
    var n = rows.length + 1, id = 'Q' + n, k = 2;
    while (rows.some(function (r) { return r.id === id; })) id = 'Q' + (n + k++);
    rows.push({ id: id, name: '新任务', type: '支线', prereq: '', rewards: '', refs: '' });
    renderTable(); run(); ctx.touchState();
    var last = $n('qtBody').querySelector('tr:last-child input[data-qk="name"]'); if (last) last.select();
  });
  $n('qtDemo').addEventListener('click', function () {
    rows = JSON.parse(JSON.stringify(DEMO_ROWS)); $n('qtExt').value = DEMO_EXT; extText = DEMO_EXT; renderTable(); run(); ctx.touchState(); GK.toast('已载入示例（含 1 处成环、1 处缺失引用）');
  });
  $n('qtRun').addEventListener('click', function () { run(); var r = lastResult; GK.toast(r.errs.length ? '校验发现 ' + r.errs.length + ' 个错误' : (r.warns.length ? '校验通过，有 ' + r.warns.length + ' 条提醒' : '全部通过'), r.errs.length ? 'err' : ''); });
  $n('qtExt').addEventListener('input', function () { extText = this.value; var d = GK.debounce(function () { run(); ctx.touchState(); }, 300); d(); });
  $n('qtJson').addEventListener('click', function () {
    var r = analyze(), ext = parseExternal($n('qtExt').value);
    GK.download('quest-table.json', JSON.stringify({ format: 'dev-toolbox.quest-table', generatedAt: new Date().toISOString(), quests: rows, externalIds: ext, report: { errors: r.errs, warnings: r.warns, cycles: r.cycles, unreachable: r.blocked, missingReferences: r.missing } }, null, 2), 'application/json;charset=utf-8');
  });
  $n('qtCsv').addEventListener('click', function () {
    var out = [['ID', '名称', '类型', '前置', '奖励', '引用资源']];
    rows.forEach(function (r) { out.push([r.id, r.name, r.type, r.prereq, r.rewards, r.refs]); });
    GK.download('quest-table.csv', '\uFEFF' + GK.csvEncode(out), 'text/csv;charset=utf-8');
  });
  $n('qtCopy').addEventListener('click', function () {
    var r = analyze();
    var lines = ['任务表校验摘要', '任务数：' + r.rowCount, '前置环：' + r.cycles.length, '无法解锁：' + r.blocked.length, '引用缺失：' + r.missing.length];
    if (r.errs.length) lines.push('', '错误：', r.errs.map(function (e) { return '- ' + e; }).join('\n'));
    if (r.warns.length) lines.push('', '提醒：', r.warns.map(function (e) { return '- ' + e; }).join('\n'));
    GK.copy(lines.join('\n'));
  });
  ctx.registerState({
    full: true,
    get: function () { return { rows: JSON.parse(JSON.stringify(rows)), ext: $n('qtExt').value }; },
    set: function (v) { if (!v) return; rows = Array.isArray(v.rows) ? v.rows : rows; $n('qtExt').value = typeof v.ext === 'string' ? v.ext : extText; renderTable(); run(); }
  });
  $n('qtExt').value = extText;
  renderTable(); run();
  ctx.onTheme(function () { run(); });
  root.__qt = { getResult: function () { return lastResult; } };
});