/* 怪物 AI / BOSS 状态机编辑器：节点图 + 转移条件 + 参数 + 校验 + JSON / C# / GDScript 导出 */
GK.registerTool('ai-state', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var $all = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var TYPES = ['idle', 'patrol', 'chase', 'attack', 'hurt', 'dead', 'custom'];
  var TYPE_COLOR = { idle: '#64748b', patrol: '#2a6fd0', chase: '#b45309', attack: '#c0392b', hurt: '#a34670', dead: '#475569', custom: '#0e8c8c' };
  var DEFAULT = {
    monster: '暗渊狼',
    initialState: 'idle',
    params: { moveSpeed: 80, aggroRange: 220, attackRange: 46, loseRange: 340, attackCooldown: 2.0, hurtTime: 0.35, maxHp: 120 },
    nodes: [
      { id: 'idle', name: '待机', type: 'idle', x: 46, y: 46 },
      { id: 'patrol', name: '巡逻', type: 'patrol', x: 246, y: 46 },
      { id: 'chase', name: '追击', type: 'chase', x: 246, y: 156 },
      { id: 'attack', name: '攻击', type: 'attack', x: 446, y: 156 },
      { id: 'hurt', name: '受击', type: 'hurt', x: 46, y: 266 },
      { id: 'dead', name: '死亡', type: 'dead', x: 246, y: 276 }
    ],
    transitions: [
      { from: 'idle', to: 'patrol', cond: 'timer > 2' },
      { from: 'patrol', to: 'idle', cond: 'timer > 4' },
      { from: 'patrol', to: 'chase', cond: 'dist <= aggroRange' },
      { from: 'idle', to: 'chase', cond: 'dist <= aggroRange' },
      { from: 'chase', to: 'attack', cond: 'dist <= attackRange && cooldown <= 0' },
      { from: 'chase', to: 'patrol', cond: 'dist > loseRange' },
      { from: 'attack', to: 'chase', cond: 'dist > attackRange' },
      { from: 'hurt', to: 'chase', cond: 'timer > hurtTime && hp > 0' },
      { from: 'hurt', to: 'dead', cond: 'hp <= 0' },
      { from: 'idle', to: 'hurt', cond: 'hit && hp > 0' },
      { from: 'patrol', to: 'hurt', cond: 'hit && hp > 0' },
      { from: 'chase', to: 'hurt', cond: 'hit && hp > 0' },
      { from: 'attack', to: 'hurt', cond: 'hit && hp > 0' },
      { from: 'idle', to: 'dead', cond: 'hp <= 0' },
      { from: 'chase', to: 'dead', cond: 'hp <= 0' },
      { from: 'attack', to: 'dead', cond: 'hp <= 0' }
    ]
  };
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">状态节点图 <small>STATE GRAPH · 拖动节点 · 点击编辑</small>
          <span class="ph-r"><span class="pill" id="asPill">—</span><button class="btn xs ghost" id="asAddNode">＋ 状态</button><button class="btn xs ghost" id="asLayout">自动排布</button><button class="btn xs ghost" id="asDemo">载入示例</button></span>
        </div>
        <div class="tpanel-b">
          <div class="canvas-box"><canvas id="asCanvas" width="760" height="520" style="cursor:grab;touch-action:none"></canvas></div>
          <div class="hint" style="margin-top:6px">节点颜色表示状态类型；连线上的文字是转移条件。拖动节点调整位置，右侧可修改节点属性与全部转移。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">状态机校验 <small>VALIDATION</small><span class="ph-r"><button class="btn xs ghost" id="asValidate">重新校验</button></span></div>
        <div class="tpanel-b"><div id="asIssues" class="hint" style="line-height:1.85"></div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">怪物与参数 <small>PARAMETERS</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>怪物 / BOSS 名称</span><input type="text" id="asName" value=""></label>
            <label class="f"><span>初始状态</span><select id="asInit"></select></label>
          </div>
          <label class="f" style="margin-top:8px"><span>行为参数 <em>每行 name = 数值，导出为变量</em></span><textarea id="asParams" class="code" rows="5" spellcheck="false"></textarea></label>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">当前选中节点 <small>NODE</small><span class="ph-r"><button class="btn xs danger" id="asDelNode">删除节点</button></span></div>
        <div class="tpanel-b" id="asNodeBox">
          <div class="g2">
            <label class="f"><span>状态 ID <em>英文，唯一</em></span><input type="text" id="asSelId" class="mono"></label>
            <label class="f"><span>显示名称</span><input type="text" id="asSelName"></label>
          </div>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>状态类型</span><select id="asSelType"></select></label>
            <label class="f"><span>入场动作 <em>可选</em></span><input type="text" id="asSelEnter" placeholder="如 anim:run / sfx:roar"></label>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">状态转移 <small>TRANSITIONS</small><span class="ph-r"><button class="btn xs" id="asAddTrans">＋ 添加转移</button></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>从</th><th>到</th><th>条件表达式</th><th style="width:30px"></th></tr></thead><tbody id="asTransBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出 <small>EXPORT</small></div>
        <div class="tpanel-b"><div class="btn-group">
          <button class="btn sm primary" id="asDlJson">导出 JSON</button>
          <button class="btn sm" id="asDlCs">导出 C#</button>
          <button class="btn sm" id="asDlGd">导出 GDScript</button>
          <button class="btn sm ghost" id="asCopyJson">复制 JSON</button>
        </div><div class="hint" style="margin-top:7px">导出结果是纯逻辑状态机：每帧调用 Tick(dt, 参数) 更新状态并按转移条件切换，动画 / 寻路 / 伤害由你的游戏脚本接入。</div></div>
      </div>
    </div>
  </div>`;
  var $n = function (id) { return root.querySelector('#' + id); };
  var st = JSON.parse(JSON.stringify(DEFAULT));
  var selId = 'idle';
  var drag = null;
  function nodes() { return st.nodes; }
  function byId(id) { return st.nodes.find(function (n) { return n.id === id; }) || null; }
  function paramsObj() {
    var o = {};
    String(st.params || '').split(/[\n,;]+/).forEach(function (line) {
      var m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(-?[\d.]+)\s*$/);
      if (m) o[m[1]] = parseFloat(m[2]);
    });
    return o;
  }
  function paramsText(o) { return Object.keys(o).map(function (k) { return k + ' = ' + o[k]; }).join('\n'); }
  function syncDom() {
    $n('asName').value = st.monster;
    $n('asParams').value = st.params;
    var init = $n('asInit'); init.innerHTML = st.nodes.map(function (n) { return '<option value="' + GK.esc(n.id) + '">' + GK.esc(n.name + ' (' + n.id + ')') + '</option>'; }).join('');
    init.value = st.initialState;
    if (!selId || !byId(selId)) selId = st.nodes.length ? st.nodes[0].id : null;
    fillNodeEditor();
    fillInitSelect();
    renderTrans();
    renderAll();
  }
  function fillInitSelect() {
    if (st.initialState && !byId(st.initialState)) st.initialState = st.nodes.length ? st.nodes[0].id : '';
    $n('asInit').value = st.initialState;
  }
  function fillNodeEditor() {
    var n = byId(selId);
    var box = $n('asNodeBox');
    if (!n) { box.querySelectorAll('input,select').forEach(function (e) { e.value = ''; }); return; }
    $n('asSelId').value = n.id; $n('asSelName').value = n.name;
    $n('asSelType').innerHTML = TYPES.map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('');
    $n('asSelType').value = TYPES.indexOf(n.type) >= 0 ? n.type : 'custom';
    $n('asSelEnter').value = n.enter || '';
  }
  function renderTrans() {
    var h = '';
    st.transitions.forEach(function (tr, i) {
      h += '<tr data-ti="' + i + '"><td><select data-tf="from">' + st.nodes.map(function (n) { return '<option value="' + GK.esc(n.id) + '"' + (n.id === tr.from ? ' selected' : '') + '>' + GK.esc(n.id) + '</option>'; }).join('') + '</select></td>' +
        '<td><select data-tf="to">' + st.nodes.map(function (n) { return '<option value="' + GK.esc(n.id) + '"' + (n.id === tr.to ? ' selected' : '') + '>' + GK.esc(n.id) + '</option>'; }).join('') + '</select></td>' +
        '<td><input type="text" data-tf="cond" value="' + GK.esc(tr.cond || '') + '" class="mono" placeholder="如 hp &lt;= 0"></td>' +
        '<td><button class="grp-del" data-deltrans="' + i + '" title="删除转移">×</button></td></tr>';
    });
    $n('asTransBody').innerHTML = h || '<tr><td colspan="4" style="color:var(--dim)">还没有转移，点右上角添加。</td></tr>';
  }
  function renderAll() {
    $n('asPill').textContent = st.nodes.length + ' 个状态 · ' + st.transitions.length + ' 条转移';
    draw(); validate();
    if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false });
  }
  function colors() {
    var cs = getComputedStyle(document.documentElement);
    return { line: cs.getPropertyValue('--line2').trim() || '#94a3b8', text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', card: cs.getPropertyValue('--card').trim() || '#fff', font: '12px "Microsoft YaHei UI",sans-serif', mono: '10.5px Consolas,monospace' };
  }
  function boxOf(n) { return { x: n.x, y: n.y, w: 142, h: 54 }; }
  function anchor(a, b) {
    var ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    var dx = cb.x - ca.x, dy = cb.y - ca.y;
    if (Math.abs(dx) > Math.abs(dy)) return { x1: dx > 0 ? a.x + a.w : a.x, y1: ca.y, x2: dx > 0 ? b.x : b.x + b.w, y2: cb.y };
    return { x1: ca.x, y1: dy > 0 ? a.y + a.h : a.y, x2: cb.x, y2: dy > 0 ? b.y : b.y + b.h };
  }
  function draw() {
    var cv = $n('asCanvas'), c2 = cv.getContext('2d'), C = colors();
    c2.clearRect(0, 0, cv.width, cv.height);
    c2.fillStyle = C.card; c2.fillRect(0, 0, cv.width, cv.height);
    // grid
    c2.strokeStyle = 'rgba(128,140,160,.12)'; c2.lineWidth = 1;
    for (var gx = 0; gx < cv.width; gx += 24) { c2.beginPath(); c2.moveTo(gx + .5, 0); c2.lineTo(gx + .5, cv.height); c2.stroke(); }
    for (var gy = 0; gy < cv.height; gy += 24) { c2.beginPath(); c2.moveTo(0, gy + .5); c2.lineTo(cv.width, gy + .5); c2.stroke(); }
    // transitions
    st.transitions.forEach(function (tr) {
      var a = byId(tr.from), b = byId(tr.to); if (!a || !b) return;
      if (a === b) {
        c2.strokeStyle = C.line; c2.lineWidth = 1.4; c2.beginPath();
        c2.arc(a.x + 120, a.y + 10, 16, 0, Math.PI * 2); c2.stroke();
        if (tr.cond) { c2.fillStyle = C.sub; c2.font = C.mono; c2.fillText(tr.cond.slice(0, 22), a.x + 118, a.y - 8); }
        return;
      }
      var p = anchor(boxOf(a), boxOf(b));
      var mx = (p.x1 + p.x2) / 2, my = (p.y1 + p.y2) / 2;
      var horizontal = Math.abs(p.x2 - p.x1) > Math.abs(p.y2 - p.y1);
      var cx = horizontal ? mx : p.x1, cy = horizontal ? p.y1 : my;
      c2.strokeStyle = tr.from === selId || tr.to === selId ? C.accent : C.line;
      c2.fillStyle = c2.strokeStyle; c2.lineWidth = tr.from === selId || tr.to === selId ? 1.8 : 1.3;
      c2.beginPath(); c2.moveTo(p.x1, p.y1); c2.quadraticCurveTo(cx, cy, p.x2, p.y2); c2.stroke();
      var ang = Math.atan2(p.y2 - cy, p.x2 - cx);
      c2.beginPath(); c2.moveTo(p.x2, p.y2); c2.lineTo(p.x2 - 8 * Math.cos(ang - .4), p.y2 - 8 * Math.sin(ang - .4)); c2.lineTo(p.x2 - 8 * Math.cos(ang + .4), p.y2 - 8 * Math.sin(ang + .4)); c2.closePath(); c2.fill();
      if (tr.cond) {
        c2.font = C.mono; c2.fillStyle = C.sub;
        var tx = horizontal ? mx : p.x1 + 8, ty = (p.y1 + p.y2) / 2 - 5;
        var label = tr.cond.length > 26 ? tr.cond.slice(0, 26) + '…' : tr.cond;
        var tw = c2.measureText(label).width;
        c2.fillStyle = C.card; c2.fillRect(tx - tw / 2 - 3, ty - 11, tw + 6, 14);
        c2.fillStyle = tr.from === selId || tr.to === selId ? C.accent : C.sub;
        c2.fillText(label, tx - tw / 2, ty);
      }
    });
    // nodes
    st.nodes.forEach(function (n) {
      var b = boxOf(n), col = TYPE_COLOR[n.type] || TYPE_COLOR.custom, on = n.id === selId;
      c2.save();
      c2.shadowColor = 'rgba(0,0,0,.12)'; c2.shadowBlur = 6; c2.shadowOffsetY = 2;
      c2.fillStyle = C.card; roundRect(c2, b.x, b.y, b.w, b.h, 7); c2.fill();
      c2.restore();
      c2.fillStyle = col; roundRect(c2, b.x, b.y, 6, b.h, 3); c2.fill();
      c2.strokeStyle = on ? C.accent : C.line; c2.lineWidth = on ? 2.2 : 1.2;
      roundRect(c2, b.x, b.y, b.w, b.h, 7); c2.stroke();
      c2.fillStyle = C.text; c2.font = '700 13px "Microsoft YaHei UI",sans-serif';
      c2.fillText(n.name || n.id, b.x + 15, b.y + 22);
      c2.fillStyle = C.sub; c2.font = C.mono;
      c2.fillText(n.id + ' · ' + n.type, b.x + 15, b.y + 39);
      if (st.initialState === n.id) { c2.fillStyle = C.accent; c2.font = '700 9px Consolas,monospace'; c2.fillText('START', b.x + b.w - 37, b.y + 12); }
    });
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function validate() {
    var errs = [], warns = [], ids = {}, dup = {};
    st.nodes.forEach(function (n) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n.id)) errs.push('状态 ID「' + n.id + '」不合法：只能用字母、数字、下划线，且不能以数字开头。');
      if (ids[n.id]) dup[n.id] = 1; ids[n.id] = 1;
    });
    Object.keys(dup).forEach(function (id) { errs.push('状态 ID 重复：' + id); });
    if (!byId(st.initialState)) errs.push('初始状态不存在：' + st.initialState);
    var adj = {};
    st.transitions.forEach(function (tr, i) {
      if (!byId(tr.from) || !byId(tr.to)) { errs.push('第 ' + (i + 1) + ' 条转移指向了不存在的状态。'); return; }
      (adj[tr.from] = adj[tr.from] || []).push(tr.to);
      if (!String(tr.cond || '').trim()) warns.push('转移 ' + tr.from + ' → ' + tr.to + ' 没有填写条件，将视为无条件转移。');
    });
    // reachability from initial
    var seen = {}, q = [st.initialState]; if (byId(st.initialState)) seen[st.initialState] = 1;
    while (q.length) { var cur = q.shift(); (adj[cur] || []).forEach(function (nx) { if (!seen[nx]) { seen[nx] = 1; q.push(nx); } }); }
    st.nodes.forEach(function (n) { if (!seen[n.id]) warns.push('状态「' + n.id + '」从初始状态不可达，确认是否漏了转移。'); });
    var dead = st.nodes.find(function (n) { return n.type === 'dead'; });
    if (dead && (adj[dead.id] || []).length) warns.push('死亡状态还有出口转移（' + adj[dead.id].join('、') + '），通常死亡后不应再切回其他状态。');
    var haveHurt = st.nodes.some(function (n) { return n.type === 'hurt'; });
    if (!haveHurt) warns.push('没有受击（hurt）状态：怪物受击时不会打断当前动作。');
    // condition identifiers
    var pnames = Object.keys(paramsObj());
    st.transitions.forEach(function (tr) {
      var idsInCond = String(tr.cond || '').match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
      var builtin = { hp: 1, dist: 1, hit: 1, timer: 1, cooldown: 1, dt: 1 };
      idsInCond.forEach(function (w) { if (!builtin[w] && pnames.indexOf(w) < 0) warns.push('条件「' + tr.cond + '」用到了未定义变量 ' + w + '（请在上方行为参数里补充）。'); });
    });
    var h = '';
    if (!errs.length && !warns.length) h = '<div class="tnote ok"><b>通过：</b>所有状态可达、ID 合法，转移条件使用的变量都已定义。</div>';
    else {
      if (errs.length) h += '<div class="tnote err"><b>错误 ' + errs.length + ' 项：</b><ul style="margin:4px 0 0;padding-left:18px">' + errs.map(function (e) { return '<li>' + GK.esc(e) + '</li>'; }).join('') + '</ul></div>';
      if (warns.length) h += '<div class="tnote" style="margin-top:' + (errs.length ? '8px' : '0') + '"><b>提醒 ' + warns.length + ' 项：</b><ul style="margin:4px 0 0;padding-left:18px">' + dedupe(warns).map(function (e) { return '<li>' + GK.esc(e) + '</li>'; }).join('') + '</ul></div>';
    }
    $n('asIssues').innerHTML = h;
    return { errs: errs, warns: dedupe(warns) };
  }
  function dedupe(a) { var o = {}, r = []; a.forEach(function (x) { if (!o[x]) { o[x] = 1; r.push(x); } }); return r; }
  function monoId(base) { base = String(base || 'state').replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1') || 'state'; var id = base, i = 2; while (byId(id)) id = base + '_' + (i++); return id; }
  function selectNode(id) { selId = id; fillNodeEditor(); draw(); }
  function addNode() {
    var n = st.nodes.length;
    var id = monoId('state_' + (n + 1));
    var node = { id: id, name: '新状态 ' + (n + 1), type: 'custom', x: 48 + (n % 5) * 30, y: 340 + (n % 3) * 18, enter: '' };
    st.nodes.push(node); selectNode(id); syncDom();
  }
  function addTransition() {
    if (!st.nodes.length) return;
    var from = selId || st.nodes[0].id, to = st.nodes[Math.min(st.nodes.length - 1, 1)] ? st.nodes[Math.min(st.nodes.length - 1, 1)].id : from;
    st.transitions.push({ from: from, to: to, cond: 'timer > 1' });
    syncDom();
  }
  function delNode() {
    if (!selId) return;
    if (st.nodes.length <= 1) { GK.toast('至少保留一个状态', 'err'); return; }
    if (!window.confirm('删除状态 ' + selId + ' 以及和它相关的转移？')) return;
    st.nodes = st.nodes.filter(function (n) { return n.id !== selId; });
    st.transitions = st.transitions.filter(function (tr) { return tr.from !== selId && tr.to !== selId; });
    selId = st.nodes[0].id; if (!byId(st.initialState)) st.initialState = selId;
    syncDom();
  }
  function autoLayout() {
    var order = ['idle', 'patrol', 'chase', 'attack', 'hurt', 'dead'];
    var sorted = st.nodes.slice().sort(function (a, b) {
      var ia = order.indexOf(a.type), ib = order.indexOf(b.type);
      if (ia < 0) ia = 99; if (ib < 0) ib = 99; return ia - ib || a.id.localeCompare(b.id);
    });
    sorted.forEach(function (n, i) {
      n.x = 46 + (i % 3) * 200; n.y = 46 + Math.floor(i / 3) * 118;
    });
    syncDom();
  }
  function exportObj() {
    return { format: 'dev-toolbox.ai-state', version: 1, monster: st.monster, initialState: st.initialState, params: paramsObj(), states: st.nodes.map(function (n) { return { id: n.id, name: n.name, type: n.type, enter: n.enter || '' }; }), transitions: st.transitions.map(function (tr) { return { from: tr.from, to: tr.to, cond: tr.cond || '' }; }) };
  }
  function condToCs(cond) {
    return String(cond || 'true').replace(/\btrue\b/gi, 'true').replace(/\bfalse\b/gi, 'false').replace(/&&/g, '&&').replace(/\bdist\b/g, 'dist').replace(/\bhit\b/g, 'hit').replace(/\btimer\b/g, 'timer').replace(/\bcooldown\b/g, 'cooldown');
  }
  function exportCSharp() {
    var o = exportObj(), cls = 'AI_' + (o.monster.replace(/[^A-Za-z0-9]/g, '_') || 'Monster');
    var lines = ['// 由 Dev Toolbox · 怪物 AI 状态机导出', 'using System;', 'using System.Collections.Generic;', '', 'public class ' + cls + ' {', '    public string State { get; private set; } = "' + (o.initialState || '') + '";', '    public bool hit;'];
    Object.keys(o.params).forEach(function (k) { lines.push('    public float ' + k + ' = ' + o.params[k] + 'f;'); });
    lines.push('    public float hp = ' + (o.params.maxHp || 100) + 'f;', '    public float dist, timer, cooldown;', '    public Action<string> OnEnterState;', '');
    o.states.forEach(function (s) { lines.push('    void Enter_' + s.id + '() { timer = 0; if (OnEnterState != null) OnEnterState("' + s.id + '");' + (s.enter ? ' /* ' + s.enter.replace(/\*\//g, '') + ' */' : '') + ' }'); });
    lines.push('', '    public void Tick(float dt, float distToPlayer, bool isHit) {', '        timer += dt; dist = distToPlayer; hit = isHit; if (cooldown > 0) cooldown -= dt;', '        switch (State) {');
    o.states.forEach(function (s) {
      lines.push('            case "' + s.id + '":');
      var trs = o.transitions.filter(function (tr) { return tr.from === s.id; });
      if (!trs.length) lines.push('                break;');
      trs.forEach(function (tr) { lines.push('                if (' + condToCs(tr.cond) + ') { State = "' + tr.to + '"; Enter_' + tr.to + '(); }'); });
      lines.push('                break;');
    });
    lines.push('        }', '    }', '}');
    return lines.join('\n');
  }
  function exportGDScript() {
    var o = exportObj();
    var lines = ['# 由 Dev Toolbox · 怪物 AI 状态机导出', 'extends Node', '', 'enum State { ' + o.states.map(function (s) { return s.id.toUpperCase(); }).join(', ') + ' }', 'var state: int = State.' + String(o.initialState || o.states[0].id).toUpperCase(), 'var hit := false', 'var dist := 0.0', 'var timer := 0.0', 'var cooldown := 0.0', 'var hp := ' + (o.params.maxHp || 100) + '.0'];
    Object.keys(o.params).forEach(function (k) { lines.push('var ' + k + ' := ' + o.params[k] + '.0'); });
    lines.push('', 'func enter_state(s: int) -> void:', '    state = s', '    timer = 0.0', '    match s:');
    o.states.forEach(function (s) { lines.push('        State.' + s.id.toUpperCase() + ': pass # ' + (s.enter || s.name)); });
    lines.push('', 'func tick(dt: float, dist_to_player: float, is_hit: bool) -> void:', '    timer += dt', '    dist = dist_to_player', '    hit = is_hit', '    if cooldown > 0.0: cooldown -= dt', '    match state:');
    o.states.forEach(function (s) {
      lines.push('        State.' + s.id.toUpperCase() + ':');
      var trs = o.transitions.filter(function (tr) { return tr.from === s.id; });
      if (!trs.length) lines.push('            pass');
      trs.forEach(function (tr) { lines.push('            if ' + String(tr.cond || 'true').replace(/\bhp\b/g, 'hp').replace(/\bdist\b/g, 'dist').replace(/\btimer\b/g, 'timer').replace(/\bcooldown\b/g, 'cooldown') + ':', '                enter_state(State.' + tr.to.toUpperCase() + ')'); });
    });
    return lines.join('\n');
  }
  // events
  $n('asName').addEventListener('input', function () { st.monster = this.value; renderAll(); });
  $n('asInit').addEventListener('change', function () { st.initialState = this.value; renderAll(); });
  $n('asParams').addEventListener('input', function () { st.params = this.value; renderAll(); });
  $n('asSelId').addEventListener('change', function () {
    var n = byId(selId); if (!n) return;
    var nid = monoId(this.value.trim()), old = n.id;
    if (nid === old) { this.value = old; return; }
    n.id = nid;
    st.transitions.forEach(function (tr) { if (tr.from === old) tr.from = nid; if (tr.to === old) tr.to = nid; });
    if (st.initialState === old) st.initialState = nid;
    selId = nid; syncDom();
  });
  $n('asSelName').addEventListener('input', function () { var n = byId(selId); if (n) { n.name = this.value; renderAll(); } });
  $n('asSelType').addEventListener('change', function () { var n = byId(selId); if (n) { n.type = this.value; renderAll(); } });
  $n('asSelEnter').addEventListener('input', function () { var n = byId(selId); if (n) { n.enter = this.value; renderAll(); } });
  $n('asDelNode').addEventListener('click', delNode);
  $n('asAddNode').addEventListener('click', addNode);
  $n('asAddTrans').addEventListener('click', addTransition);
  $n('asValidate').addEventListener('click', function () { var v = validate(); GK.toast(v.errs.length ? '校验发现 ' + v.errs.length + ' 个错误' : '校验通过' + (v.warns.length ? '，有 ' + v.warns.length + ' 条提醒' : ''), v.errs.length ? 'err' : ''); });
  $n('asLayout').addEventListener('click', autoLayout);
  $n('asDemo').addEventListener('click', function () {
    st = JSON.parse(JSON.stringify(DEFAULT)); st.params = paramsText(st.params); selId = 'idle'; syncDom(); GK.toast('已载入暗渊狼示例');
  });
  $n('asTransBody').addEventListener('change', function (e) {
    var f = e.target.getAttribute('data-tf'); if (!f) return;
    var trEl = e.target.closest('tr'), i = Number(trEl.dataset.ti), tr = st.transitions[i]; if (!tr) return;
    tr[f] = e.target.value; renderAll();
  });
  $n('asTransBody').addEventListener('input', function (e) {
    if (e.target.getAttribute('data-tf') !== 'cond') return;
    var trEl = e.target.closest('tr'), i = Number(trEl.dataset.ti); if (st.transitions[i]) { st.transitions[i].cond = e.target.value; draw(); }
  });
  $n('asTransBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-deltrans]'); if (!b) return;
    st.transitions.splice(Number(b.getAttribute('data-deltrans')), 1); syncDom();
  });
  // canvas interactions
  var cv = $n('asCanvas');
  function canvasPos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) }; }
  cv.addEventListener('pointerdown', function (e) {
    var p = canvasPos(e), hit = null;
    for (var i = st.nodes.length - 1; i >= 0; i--) { var b = boxOf(st.nodes[i]); if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { hit = st.nodes[i]; break; } }
    if (hit) {
      if (selId !== hit.id) selectNode(hit.id);
      drag = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y, moved: false };
      cv.style.cursor = 'grabbing';
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var p = canvasPos(e), n = byId(drag.id); if (!n) return;
    n.x = Math.max(6, Math.min(cv.width - 148, p.x - drag.dx)); n.y = Math.max(6, Math.min(cv.height - 60, p.y - drag.dy));
    drag.moved = true; draw();
  });
  function endDrag() { if (drag && drag.moved && typeof ctx.touchState === 'function') ctx.touchState(); drag = null; cv.style.cursor = 'grab'; }
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('click', function (e) { var p = canvasPos(e); if (!drag && !st.nodes.some(function (n) { var b = boxOf(n); return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; })) { /* keep selection */ } });
  // exports
  $n('asCopyJson').addEventListener('click', function () { GK.copy(JSON.stringify(exportObj(), null, 2)); });
  $n('asDlJson').addEventListener('click', function () {
    if (validate().errs.length && !window.confirm('校验还有错误，仍要导出吗？')) return;
    GK.download((st.monster || 'monster') + '-ai-state.json', JSON.stringify(exportObj(), null, 2), 'application/json;charset=utf-8');
  });
  $n('asDlCs').addEventListener('click', function () { GK.download((st.monster || 'monster') + '-ai.cs', exportCSharp(), 'text/plain;charset=utf-8'); });
  $n('asDlGd').addEventListener('click', function () { GK.download((st.monster || 'monster') + '-ai.gd', exportGDScript(), 'text/plain;charset=utf-8'); });
  // state
  ctx.registerState({
    full: true,
    get: function () { return { st: JSON.parse(JSON.stringify(st)), selId: selId }; },
    set: function (v) {
      if (!v || !v.st || !Array.isArray(v.st.nodes)) return;
      st = JSON.parse(JSON.stringify(v.st)); selId = v.selId || (st.nodes[0] && st.nodes[0].id) || null;
      if (typeof st.params !== 'string') st.params = paramsText(st.params || {});
      syncDom();
    }
  });
  // init
  st = JSON.parse(JSON.stringify(DEFAULT));
  st.params = paramsText(st.params);
  selId = 'idle';
  syncDom();
  ctx.onTheme(function () { draw(); });
});