/* 对话 / 剧情脚本编辑器：分支节点图 + 条件 / 选项 / 变量 + JSON / Lua 导出 + 行长分页检查 */
GK.registerTool('dialogue-editor', function (root, ctx) {
  var nodes = [], startId = 'n1', selId = null, uid = 1;
  var lineW = 520, fontSize = 22, maxLines = 3, outFmt = 'json';
  var viewScale = 1;
  var $ = function (s) { return root.querySelector(s); };
  var TYPES = { say: '对白', choice: '选项', condition: '条件分支', action: '变量 / 任务', end: '结束' };

  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">对话脚本 <small>DIALOGUE SCRIPT · BRANCH GRAPH</small><span class="ph-r"><span class="pill" id="deMeta">—</span><span class="pill acc" id="deCheckPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:center;gap:8px;flex-wrap:wrap">
        <button class="btn sm primary" id="deAddSay">新增对白节点</button>
        <button class="btn sm" id="deAddChoice">新增选项节点</button>
        <button class="btn sm" id="deAddCond">新增条件分支</button>
        <button class="btn sm" id="deAddAction">新增变量 / 任务</button>
        <button class="btn sm" id="deAddEnd">新增结束</button>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="deLayout">自动布局</button>
        <button class="btn sm ghost" id="deDemo">载入示例</button>
        <button class="btn sm ghost" id="deClear">清空</button>
      </div>
      <div class="hint" style="margin-top:8px">节点间用“下一节点 / 选项跳转 / 真·假分支”连接；画布上按住节点标题可拖动位置。起始节点固定为 n1，如需更换可在右侧把节点 ID 改成 n1。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">节点列表 <small>NODES</small></div>
        <div class="tpanel-b flush"><div id="deList" style="max-height:220px;overflow:auto"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">校验 <small>VALIDATE</small><span class="ph-r"><span class="pill" id="deValPill">—</span></span></div>
        <div class="tpanel-b"><div class="out" id="deValOut" style="min-height:0;font-size:12px;padding:8px 10px">还没有节点。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">行长 / 分页检查 <small>LINE WIDTH CHECK</small></div>
        <div class="tpanel-b">
          <div class="g3">
            <label class="f"><span>对话框宽 px</span><input type="number" id="deLineW" min="80" max="2000" step="10" value="520"></label>
            <label class="f"><span>字号 px</span><input type="number" id="deFont" min="8" max="60" step="1" value="22"></label>
            <label class="f"><span>每页最多行</span><input type="number" id="deMaxLines" min="1" max="20" step="1" value="3"></label>
          </div>
          <div class="rowf" style="margin-top:8px"><button class="btn sm" id="deCheck">一键检查行长</button><button class="btn sm ghost" id="deCopyText">复制选中节点文本</button></div>
          <div id="deLineOut" style="margin-top:8px;font-size:12px;color:var(--sub)">点“一键检查行长”，按字号与对话框宽度给每个节点折行并统计页数。</div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">分支节点图 <small>GRAPH · DRAG TO ARRANGE</small><span class="ph-r">
          <button class="btn xs ghost" id="deFit" title="缩放并居中，把所有节点包进可视画布">适应画布</button>
          <span class="pill" id="deZoomPill">100%</span><span class="pill" id="deGraphPill">0 个节点</span>
        </span></div>
        <div class="tpanel-b" style="padding:0">
          <div id="deGraph" class="de-fit-wrap" style="background:radial-gradient(var(--line) 1px,transparent 1px) 0 0/18px 18px">
            <div id="deStageBox" class="de-stage-box">
              <div id="deStage" class="de-stage">
                <svg id="deSvg" width="1400" height="820" style="position:absolute;left:0;top:0;pointer-events:none"><defs><marker id="deArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="var(--sub)"/></marker></defs><g id="deEdges"></g></svg>
                <div id="deNodes"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">节点编辑 <small>EDIT NODE</small><span class="ph-r"><span class="pill" id="deSelPill">未选中</span></span></div>
      <div class="tpanel-b" id="deEdit">
        <div class="hint">在左侧节点列表或上方节点图中选择一个节点进行编辑。</div>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">导出脚本 <small>JSON / LUA</small><span class="ph-r">
        <select id="deFmt" style="height:26px;width:110px"><option value="json">JSON</option><option value="lua">Lua 表</option></select>
        <button class="btn sm ghost" id="deCopyOut">复制</button><button class="btn sm primary" id="deDlOut">下载</button>
      </span></div>
      <div class="tpanel-b"><textarea id="deOut" class="mono" readonly style="width:100%;height:300px;font-size:11px;line-height:1.5"></textarea></div>
    </div>
  </div>`;

  function newId() { var id; do { id = 'n' + (++uid); } while (nodes.some(function (n) { return n.id === id; })); return id; }
  function newNode(type, x, y) {
    var n = { id: newId(), type: type, speaker: '', text: '', cond: '', effect: '', next: '', nextFalse: '', options: [], x: x == null ? 40 : x, y: y == null ? 40 : y };
    if (type === 'choice') n.options = [{ text: '选项一', cond: '', next: '' }, { text: '选项二', cond: '', next: '' }];
    return n;
  }
  function ensureStart() { if (!nodes.some(function (n) { return n.id === 'n1'; })) { if (nodes.length) nodes[0].id = 'n1'; else startId = ''; } startId = nodes.length ? 'n1' : ''; }
  function getSel() { return nodes.find(function (n) { return n.id === selId; }) || null; }
  function addNode(type) {
    var x = 40 + (nodes.length % 4) * 230, y = 30 + Math.floor(nodes.length / 4) * 150;
    var n = newNode(type, x, y);
    if (!nodes.length) { n.id = 'n1'; uid = Math.max(uid, 1); startId = 'n1'; }
    nodes.push(n); selId = n.id; renderAll(); touch();
  }
  function touch() {
    if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false });
    renderGraph(); renderList(); renderOut(); renderValidate(); renderMeta();
  }
  function optLabel(n) { return n ? n.id + ' · ' + n.type + (n.text ? ' · ' + n.text.slice(0, 10) : '') : '（无）'; }
  function nextSelect(id, val, allowEmpty) {
    var h = '<option value="">' + (allowEmpty ? '（无 / 结束）' : '（选择节点）') + '</option>';
    nodes.forEach(function (n) { if (n.id === id) return; h += '<option value="' + n.id + '"' + (n.id === val ? ' selected' : '') + '>' + GK.esc(optLabel(n)) + '</option>'; });
    return h;
  }
  function renderList() {
    var box = $('#deList');
    if (!nodes.length) { box.innerHTML = '<div class="hint" style="padding:10px">还没有节点，点上方“新增对白节点”开始。</div>'; return; }
    box.innerHTML = nodes.map(function (n) {
      return '<div data-nid="' + n.id + '" style="display:flex;align-items:center;gap:6px;padding:6px 9px;border-bottom:1px solid var(--line);cursor:pointer;background:' + (n.id === selId ? 'var(--accent-s)' : 'transparent') + '">' +
        '<b class="mono" style="font-size:11px;color:var(--accent)">' + n.id + (n.id === 'n1' ? ' ★' : '') + '</b><span class="pill">' + TYPES[n.type] + '</span>' +
        '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">' + GK.esc(n.speaker ? n.speaker + '：' + n.text : n.text || n.cond || n.effect || '—') + '</span>' +
        '<button class="btn sm ghost" data-del="' + n.id + '" title="删除节点">×</button></div>';
    }).join('');
    box.querySelectorAll('[data-nid]').forEach(function (el) {
      el.onclick = function (e) { if (e.target.closest('[data-del]')) return; selId = el.dataset.nid; renderAll(); };
    });
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () { deleteNode(b.dataset.del); };
    });
  }
  function deleteNode(id) {
    nodes = nodes.filter(function (n) { return n.id !== id; });
    nodes.forEach(function (n) {
      if (n.next === id) n.next = ''; if (n.nextFalse === id) n.nextFalse = '';
      n.options.forEach(function (o) { if (o.next === id) o.next = ''; });
    });
    if (selId === id) selId = nodes.length ? nodes[0].id : null;
    renderAll(); touch();
  }
  function renderMeta() {
    $('#deMeta').textContent = nodes.length + ' 个节点';
    $('#deGraphPill').textContent = nodes.length + ' 个节点';
  }
  function renderGraph() {
    var wrap = $('#deNodes'), edges = $('#deEdges');
    var h = '';
    nodes.forEach(function (n) {
      var sub = n.type === 'choice' ? (n.options.length + ' 个选项') : n.type === 'end' ? '结束' : (n.speaker ? n.speaker + '：' : '') + (n.text || n.cond || n.effect || '（空）');
      h += '<div class="dgn" data-nid="' + n.id + '" style="position:absolute;left:' + n.x + 'px;top:' + n.y + 'px;width:190px;background:var(--card);border:1.5px solid ' + (n.id === selId ? 'var(--accent)' : 'var(--line2)') + ';border-left:4px solid ' + (n.id === 'n1' ? 'var(--accent)' : 'var(--line2)') + ';border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.16);user-select:none">' +
        '<div class="dgn-h" data-drag="' + n.id + '" style="padding:4px 7px;font-size:10.5px;font-weight:700;background:var(--panel2);border-bottom:1px solid var(--line);cursor:move;display:flex;justify-content:space-between;gap:4px"><span class="mono">' + n.id + (n.id === 'n1' ? ' · 起始' : '') + '</span><span>' + TYPES[n.type] + '</span></div>' +
        '<div style="padding:6px 8px;font-size:11.5px;color:var(--sub);line-height:1.45;height:54px;overflow:hidden">' + GK.esc(sub) + '</div></div>';
    });
    wrap.innerHTML = h;
    // 连线
    var eh = '';
    function edge(x1, y1, x2, y2, label) {
      var dx = Math.max(30, Math.abs(x2 - x1) * 0.45), c1 = x1 + dx, c2 = x2 - dx;
      eh += '<path d="M' + x1 + ' ' + y1 + ' C' + c1 + ' ' + y1 + ' ' + c2 + ' ' + y2 + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="var(--sub)" stroke-width="1.4" marker-end="url(#deArrow)" opacity=".7"/>';
      if (label) eh += '<text x="' + ((c1 + c2) / 2) + '" y="' + ((y1 + y2) / 2 - 4) + '" font-size="9" fill="var(--sub)" text-anchor="middle">' + GK.esc(label) + '</text>';
    }
    nodes.forEach(function (a) {
      var ax = a.x + 190, ay = a.y + 34;
      function link(tid, label) {
        var b = nodes.find(function (n) { return n.id === tid; }); if (!b) return;
        if (b.x >= a.x + 100) edge(ax, ay, b.x, b.y + 34, label);
        else edge(a.x, a.y + 54, b.x + 190, b.y + 54, label);
      }
      if (a.next) link(a.next, a.type === 'condition' ? '真' : '');
      if (a.nextFalse) link(a.nextFalse, '假');
      a.options.forEach(function (o, i) { if (o.next) link(o.next, '选项' + (i + 1)); });
    });
    edges.innerHTML = eh;
    // 拖动
    wrap.querySelectorAll('.dgn').forEach(function (el) {
      el.addEventListener('pointerdown', function (e) {
        if (!e.target.closest('.dgn-h')) return;
        var n = nodes.find(function (q) { return q.id === el.dataset.nid; }); if (!n) return;
        if (selId !== n.id) { selId = n.id; renderAll(); el = wrap.querySelector('.dgn[data-nid="' + n.id + '"]'); }
        var sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y, k = viewScale || 1;
        el.setPointerCapture && el.setPointerCapture(e.pointerId);
        function mv(ev) {
          n.x = Math.max(0, Math.min(1180, ox + (ev.clientX - sx) / k)); n.y = Math.max(0, Math.min(700, oy + (ev.clientY - sy) / k));
          el.style.left = n.x + 'px'; el.style.top = n.y + 'px';
        }
        function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); renderGraph(); touch(); }
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
      });
      el.addEventListener('click', function () { if (selId !== el.dataset.nid) { selId = el.dataset.nid; renderAll(); } });
    });
  }
  function syncPositions() {
    root.querySelectorAll('#deNodes .dgn').forEach(function (el) {
      var n = nodes.find(function (q) { return q.id === el.dataset.nid; });
      if (n) { el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; }
    });
  }
  function renderEditor() {
    var n = getSel(), box = $('#deEdit');
    $('#deSelPill').textContent = n ? n.id : '未选中';
    if (!n) { box.innerHTML = '<div class="hint">在左侧节点列表或上方节点图中选择一个节点进行编辑。</div>'; return; }
    var h = '<div class="rowf" style="align-items:flex-end;gap:8px;flex-wrap:wrap">' +
      '<label class="f" style="width:110px"><span>节点 ID</span><input type="text" id="deFId" class="mono" value="' + GK.esc(n.id) + '"' + (n.id === 'n1' ? ' disabled' : '') + '></label>' +
      '<label class="f" style="width:130px"><span>类型</span><select id="deFType">' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '"' + (k === n.type ? ' selected' : '') + '>' + TYPES[k] + '</option>'; }).join('') + '</select></label>';
    if (n.type === 'say') h += '<label class="f" style="flex:1;min-width:120px"><span>说话人</span><input type="text" id="deFSpeaker" value="' + GK.esc(n.speaker) + '" placeholder="如：村长"></label>';
    h += '</div>';
    if (n.type === 'say') h += '<label class="f" style="margin-top:8px"><span>台词文本</span><textarea id="deFText" rows="4" placeholder="输入对话内容…">' + GK.esc(n.text) + '</textarea></label>';
    if (n.type === 'choice') {
      h += '<label class="f" style="margin-top:8px"><span>选项提示 / 对话文本</span><textarea id="deFText" rows="2">' + GK.esc(n.text) + '</textarea></label>';
      h += '<div class="f" style="margin-top:8px"><span>选项（文本 / 条件 / 跳转节点）</span><div id="deOpts">';
      n.options.forEach(function (o, i) {
        h += '<div class="rowf" data-oi="' + i + '" style="margin-top:5px;align-items:center"><input type="text" class="deOptText" value="' + GK.esc(o.text) + '" placeholder="选项文本" style="flex:1.4;min-width:90px;height:28px"><input type="text" class="deOptCond mono" value="' + GK.esc(o.cond) + '" placeholder="条件，如 flag:trust>=2" style="flex:1;min-width:80px;height:28px"><select class="deOptNext" style="flex:1;min-width:90px;height:28px">' + nextSelect(n.id, o.next, true) + '</select><button class="btn sm ghost" data-odel="' + i + '">×</button></div>';
      });
      h += '</div><button class="btn sm ghost" id="deOptAdd" style="margin-top:6px">+ 添加选项</button></div>';
    }
    if (n.type === 'condition') {
      h += '<label class="f" style="margin-top:8px"><span>条件表达式 <em>可用 flag:xxx / item:id>=n / affinity:npc>=n，支持 &amp;&amp; || ! 和比较</em></span><input type="text" id="deFCond" class="mono" value="' + GK.esc(n.cond) + '" placeholder="如 flag:met_chief &amp;&amp; item:wood>=5"></label>';
      h += '<div class="g2" style="margin-top:8px"><label class="f"><span>条件为真 → 下一节点</span><select id="deFNext">' + nextSelect(n.id, n.next, true) + '</select></label><label class="f"><span>条件为假 → 下一节点</span><select id="deFNextFalse">' + nextSelect(n.id, n.nextFalse, true) + '</select></label></div>';
      h += '<label class="f" style="margin-top:8px"><span>提示文本（可选，编辑器备注）</span><input type="text" id="deFText" value="' + GK.esc(n.text) + '"></label>';
    }
    if (n.type === 'action') {
      h += '<label class="f" style="margin-top:8px"><span>效果 / 任务步骤 <em>每行一条，如 set flag:met_chief=true、item:wood+2、quest:main=1、affinity:chief+1</em></span><textarea id="deFEffect" rows="3" class="mono" placeholder="set flag:door_open=true">' + GK.esc(n.effect) + '</textarea></label>';
      h += '<label class="f" style="margin-top:8px"><span>下一节点</span><select id="deFNext">' + nextSelect(n.id, n.next, true) + '</select></label>';
    }
    if (n.type === 'end') h += '<div class="hint" style="margin-top:8px">结束节点：剧情到此结束，没有后继节点。</div>';
    if (n.type === 'say') h += '<label class="f" style="margin-top:8px"><span>下一节点</span><select id="deFNext">' + nextSelect(n.id, n.next, true) + '</select></label>';
    box.innerHTML = h;
    // 绑定
    var idEl = $('#deFId');
    if (idEl) idEl.onchange = function () {
      var nv = idEl.value.trim(); if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(nv)) { GK.toast('ID 只能用字母、数字、下划线且不能以数字开头', 'err'); idEl.value = n.id; return; }
      if (nv === n.id) return; if (nodes.some(function (q) { return q.id === nv; })) { GK.toast('节点 ID 已存在', 'err'); idEl.value = n.id; return; }
      var old = n.id; n.id = nv; nodes.forEach(function (q) { if (q.next === old) q.next = nv; if (q.nextFalse === old) q.nextFalse = nv; q.options.forEach(function (o) { if (o.next === old) o.next = nv; }); }); selId = nv; renderAll(); touch();
    };
    $('#deFType').onchange = function () {
      n.type = this.value;
      if (n.type === 'choice' && (!n.options || !n.options.length)) n.options = [{ text: '选项一', cond: '', next: '' }];
      if (n.type === 'end') { n.next = ''; n.nextFalse = ''; n.options = []; }
      renderAll(); touch();
    };
    var bind = function (sel, key, ev) { var el = $(sel); if (el) el.addEventListener(ev || 'input', function () { n[key] = el.value; if (key === 'text' || key === 'speaker' || key === 'cond' || key === 'effect') { renderGraph(); renderOut(); renderValidate(); if (key === 'speaker' || key === 'text') renderList(); } else { renderGraph(); renderOut(); renderValidate(); } touch(); }); };
    bind('#deFSpeaker', 'speaker'); bind('#deFText', 'text'); bind('#deFCond', 'cond'); bind('#deFEffect', 'effect'); bind('#deFNext', 'next', 'change'); bind('#deFNextFalse', 'nextFalse', 'change');
    var add = $('#deOptAdd'); if (add) add.onclick = function () { n.options.push({ text: '新选项', cond: '', next: '' }); renderEditor(); renderGraph(); renderOut(); touch(); };
    box.querySelectorAll('[data-odel]').forEach(function (b) { b.onclick = function () { n.options.splice(+b.dataset.odel, 1); renderEditor(); renderGraph(); renderOut(); touch(); }; });
    box.querySelectorAll('[data-oi]').forEach(function (row) {
      var i = +row.dataset.oi, o = n.options[i];
      row.querySelector('.deOptText').oninput = function () { o.text = this.value; renderGraph(); renderOut(); touch(); };
      row.querySelector('.deOptCond').oninput = function () { o.cond = this.value; renderOut(); touch(); };
      row.querySelector('.deOptNext').onchange = function () { o.next = this.value; renderGraph(); renderOut(); renderValidate(); touch(); };
    });
  }
  function renderAll() {
    if (selId && !getSel()) selId = nodes.length ? nodes[0].id : null;
    if (!selId && nodes.length) selId = nodes[0].id;
    renderList(); renderGraph(); renderEditor(); renderOut(); renderValidate(); renderMeta();
  }
  function renderValidate() {
    var issues = [];
    if (!nodes.length) { $('#deValOut').textContent = '还没有节点。'; $('#deValPill').textContent = '0 项'; $('#deCheckPill').textContent = '—'; return; }
    var ids = {}; nodes.forEach(function (n) { ids[n.id] = 1; });
    if (!ids['n1']) issues.push({ kind: 'err', text: '缺少起始节点 n1（把第一个节点 ID 设为 n1 或载入示例）' });
    var seen = {}, q = ids['n1'] ? ['n1'] : [];
    while (q.length) {
      var id = q.shift(); if (seen[id]) continue; seen[id] = 1;
      var n = nodes.find(function (x) { return x.id === id; }); if (!n) continue;
      function go(t, label) { if (!t) return; if (!ids[t]) issues.push({ kind: 'err', text: n.id + ' 的' + (label || '下一节点') + '指向不存在的节点 ' + t }); else if (!seen[t]) q.push(t); }
      if (n.type === 'choice') n.options.forEach(function (o, i) { go(o.next, '选项 ' + (i + 1)); });
      else if (n.type === 'condition') { go(n.next, '真分支'); go(n.nextFalse, '假分支'); }
      else if (n.type !== 'end') go(n.next, '下一节点');
    }
    nodes.forEach(function (n) { if (!seen[n.id]) issues.push({ kind: 'warn', text: n.id + ' 从起始节点无法到达（孤儿节点）' }); });
    nodes.forEach(function (n) {
      if (n.type === 'end') return;
      var has = n.type === 'choice' ? n.options.some(function (o) { return o.next; }) : n.type === 'condition' ? (n.next || n.nextFalse) : !!n.next;
      if (!has) issues.push({ kind: 'warn', text: n.id + ' 没有后继节点，剧情会在这里停住' });
    });
    $('#deValPill').textContent = issues.length ? issues.length + ' 项' : '通过';
    var errs = issues.filter(function (i) { return i.kind === 'err'; }).length;
    $('#deValOut').innerHTML = issues.length
      ? issues.map(function (i) { return '<div style="margin-bottom:4px;color:' + (i.kind === 'err' ? 'var(--danger,#e05d5d)' : 'var(--sub)') + '">' + (i.kind === 'err' ? '[错误] ' : '[提醒] ') + GK.esc(i.text) + '</div>'; }).join('')
      : '<span style="color:var(--ok,#3cb371)">全部通过：从起始节点可达所有节点，引用有效，没有断头节点。</span>';
  }
  function buildObj() {
    var outNodes = nodes.map(function (n) {
      var o = { id: n.id, type: n.type, speaker: n.speaker || '', text: n.text || '' };
      if (n.type === 'choice') o.options = n.options.map(function (x) { return { text: x.text, cond: x.cond || '', next: x.next || '' }; });
      if (n.type === 'condition') { o.cond = n.cond || ''; o.next = n.next || ''; o.nextFalse = n.nextFalse || ''; }
      if (n.type === 'action') { o.effect = n.effect || ''; o.next = n.next || ''; }
      if (n.type === 'say') o.next = n.next || '';
      return o;
    });
    return { version: 1, start: 'n1', nodes: outNodes };
  }
  function renderOut() {
    var obj = buildObj();
    $('#deOut').value = outFmt === 'lua' ? 'local Dialogue = ' + GK.toLua(obj) + '\n\nreturn Dialogue\n' : JSON.stringify(obj, null, 2);
  }
  function measureWrap(text, maxW, font) {
    var cv = measureWrap.cv || (measureWrap.cv = document.createElement('canvas'));
    var g = cv.getContext('2d'); g.font = font;
    var lines = [];
    String(text || '').split(/\n/).forEach(function (para) {
      var cur = '';
      for (var i = 0; i < para.length; i++) {
        var ch = para[i];
        if (cur && g.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; }
        else cur += ch;
      }
      lines.push(cur);
    });
    return lines;
  }
  function runLineCheck() {
    lineW = Math.max(80, parseInt($('#deLineW').value, 10) || 520);
    fontSize = Math.max(8, parseInt($('#deFont').value, 10) || 22);
    maxLines = Math.max(1, parseInt($('#deMaxLines').value, 10) || 3);
    if (!nodes.length) { $('#deLineOut').innerHTML = '<span style="color:var(--dim)">还没有节点。</span>'; return; }
    var font = fontSize + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    var maxL = 0, over = 0, rows = '';
    nodes.forEach(function (n) {
      var txt = n.type === 'choice' ? [n.text].concat(n.options.map(function (o, i) { return (i + 1) + '. ' + o.text; })).join('\n') : (n.text || '');
      if (!txt) return;
      var lines = measureWrap(txt, lineW, font), pages = Math.max(1, Math.ceil(lines.length / maxLines));
      if (lines.length > maxL) maxL = lines.length; if (lines.length > maxLines) over++;
      rows += '<tr data-lnid="' + n.id + '" style="cursor:pointer"><td class="mono">' + n.id + '</td><td>' + GK.esc(n.speaker || '—') + '</td><td class="num">' + lines.length + '</td><td class="num">' + pages + '</td><td>' + (lines.length > maxLines ? '<b style="color:var(--danger,#e05d5d)">超出，需 ' + pages + ' 页</b>' : '单页') + '</td></tr>';
    });
    $('#deCheckPill').textContent = over ? over + ' 节点超行' : '行长通过';
    $('#deLineOut').innerHTML = '<div class="tbl-wrap" style="max-height:190px;border:1px solid var(--line);border-radius:5px"><table class="tbl"><thead><tr><th>节点</th><th>说话人</th><th class="num">行数</th><th class="num">页数</th><th>状态</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5" style="color:var(--dim)">所有节点都没有文本</td></tr>') + '</tbody></table></div><div class="hint" style="margin-top:6px">按 ' + fontSize + 'px 字号、' + lineW + 'px 宽折行，每页 ' + maxLines + ' 行。最多 ' + maxL + ' 行' + (over ? '，' + over + ' 个节点超出。' : '。') + '</div>';
    root.querySelectorAll('#deLineOut tr[data-lnid]').forEach(function (tr) { tr.onclick = function () { selId = tr.dataset.lnid; renderAll(); }; });
  }
  function fitView() {
    var graph = $('#deGraph'), box = $('#deStageBox'), stage = $('#deStage');
    if (!graph || !box || !stage) return;
    var vw = graph.clientWidth || 720, vh = graph.clientHeight || 440;
    if (!nodes.length) {
      viewScale = 1; stage.style.transform = ''; box.style.width = ''; box.style.height = '';
      var z0 = $('#deZoomPill'); if (z0) z0.textContent = '100%';
      return;
    }
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(function (n) {
      minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + 190); maxY = Math.max(maxY, n.y + 90);
    });
    var pad = 18, bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    var s = Math.min(1, (vw - pad * 2) / bw, (vh - pad * 2) / bh);
    s = Math.max(0.28, s);
    viewScale = s;
    var tx = pad - minX * s + Math.max(0, ((vw - pad * 2) - bw * s) / 2);
    var ty = pad - minY * s + Math.max(0, ((vh - pad * 2) - bh * s) / 2);
    stage.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
    box.style.width = Math.max(vw, Math.ceil(tx + maxX * s + pad)) + 'px';
    box.style.height = Math.max(vh, Math.ceil(ty + maxY * s + pad)) + 'px';
    graph.scrollLeft = 0; graph.scrollTop = 0;
    var zp = $('#deZoomPill'); if (zp) zp.textContent = Math.round(s * 100) + '%';
  }
  function autoLayout() {
    var g = { }, q = ['n1'], col = {};
    nodes.forEach(function (n) { g[n.id] = []; });
    nodes.forEach(function (n) {
      if (n.next && g[n.id]) g[n.id].push(n.next); if (n.nextFalse && g[n.id]) g[n.id].push(n.nextFalse);
      n.options.forEach(function (o) { if (o.next && g[n.id]) g[n.id].push(o.next); });
    });
    if (nodes.some(function (n) { return n.id === 'n1'; })) {
      col['n1'] = 0; q = ['n1'];
      while (q.length) {
        var id = q.shift(), c = col[id] || 0;
        (g[id] || []).forEach(function (t) { if (col[t] == null) { col[t] = c + 1; q.push(t); } });
      }
    }
    var byCol = {}; nodes.forEach(function (n) { var c = col[n.id] || 0; (byCol[c] = byCol[c] || []).push(n); });
    Object.keys(byCol).sort(function (a, b) { return a - b; }).forEach(function (c) {
      byCol[c].sort(function (a, b) { return a.y - b.y || a.id.localeCompare(b.id); });
      byCol[c].forEach(function (n, i) { n.x = 30 + (+c) * 250; n.y = 24 + i * 128; });
    });
    renderGraph(); syncPositions(); touch();
    requestAnimationFrame(fitView);
  }
  function loadDemo() {
    uid = 11;
    nodes = [
      { id: 'n1', type: 'say', speaker: '村长', text: '星原的夜里越来越不太平了，暗渊狼已经摸到村子北边。', cond: '', effect: '', next: 'n2', nextFalse: '', options: [], x: 30, y: 30 },
      { id: 'n2', type: 'choice', speaker: '', text: '村长看着你，等你回答。', cond: '', effect: '', next: '', nextFalse: '', options: [
        { text: '我去把暗渊狼赶走。', cond: '', next: 'n3' },
        { text: '先给我点装备吧。', cond: 'affinity:chief>=2', next: 'n4' },
        { text: '我再准备一下。', cond: '', next: 'n6' }
      ], x: 290, y: 30 },
      { id: 'n3', type: 'condition', speaker: '', text: '检查是否带着暮铁剑', cond: 'item:twilight_sword>=1', effect: '', next: 'n5', nextFalse: 'n4', options: [], x: 560, y: 20 },
      { id: 'n4', type: 'action', speaker: '', text: '', cond: '', effect: 'set flag:chief_gift=true\nitem:wood+5', next: 'n5', nextFalse: '', options: [], x: 560, y: 190 },
      { id: 'n5', type: 'say', speaker: '村长', text: '拿好这些木头，路上小心。暗紫星的紫气在晚上会更重。', cond: '', effect: '', next: 'n7', nextFalse: '', options: [], x: 840, y: 100 },
      { id: 'n6', type: 'say', speaker: '村长', text: '去吧，准备好了再来找我。', cond: '', effect: '', next: 'n7', nextFalse: '', options: [], x: 560, y: 350 },
      { id: 'n7', type: 'end', speaker: '', text: '', cond: '', effect: '', next: '', nextFalse: '', options: [], x: 1100, y: 160 }
    ];
    startId = 'n1'; selId = 'n1'; renderAll(); touch();
    requestAnimationFrame(fitView);
  }
  function clearAll() { nodes = []; selId = null; uid = 1; renderAll(); touch(); }
  // 事件
  $('#deAddSay').onclick = function () { addNode('say'); }; $('#deAddChoice').onclick = function () { addNode('choice'); };
  $('#deAddCond').onclick = function () { addNode('condition'); }; $('#deAddAction').onclick = function () { addNode('action'); };
  $('#deAddEnd').onclick = function () { addNode('end'); };
  $('#deLayout').onclick = autoLayout; $('#deDemo').onclick = loadDemo; $('#deClear').onclick = function () { if (nodes.length && !window.confirm('清空全部对话节点？此操作可用撤销恢复。')) return; clearAll(); };
  $('#deFit').onclick = function () { fitView(); GK.toast('已适应画布：所有节点已缩放居中'); };
  $('#deFmt').onchange = function () { outFmt = this.value; renderOut(); touch(); };
  $('#deCopyOut').onclick = function () { GK.copy($('#deOut').value); };
  $('#deDlOut').onclick = function () { GK.download('dialogue.' + (outFmt === 'lua' ? 'lua' : 'json'), $('#deOut').value, outFmt === 'lua' ? 'text/plain' : 'application/json;charset=utf-8'); };
  ['#deLineW', '#deFont', '#deMaxLines'].forEach(function (s) { $(s).addEventListener('input', function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }); });
  $('#deCheck').onclick = runLineCheck;
  $('#deCopyText').onclick = function () { var n = getSel(); if (!n) { GK.toast('请先选择节点', 'err'); return; } if (!n.text) { GK.toast('该节点没有文本'); return; } GK.copy(n.text); };
  ctx.registerState({
    full: true,
    labels: { nodes: '对话节点', fontSize: '预览字号' },
    hidden: ['uid', 'selId', 'lineW', 'maxLines', 'outFmt'],
    get: function () { return { nodes: GK.deepClone(nodes), uid: uid, selId: selId, lineW: lineW, fontSize: fontSize, maxLines: maxLines, outFmt: outFmt }; },
    set: function (st) {
      if (!st || typeof st !== 'object') return;
      if (Array.isArray(st.nodes)) nodes = GK.deepClone(st.nodes);
      uid = st.uid || (nodes.length + 10); selId = st.selId || (nodes.length ? nodes[0].id : null);
      lineW = st.lineW || 520; fontSize = st.fontSize || 22; maxLines = st.maxLines || 3; outFmt = st.outFmt === 'lua' ? 'lua' : 'json';
      $('#deLineW').value = lineW; $('#deFont').value = fontSize; $('#deMaxLines').value = maxLines; $('#deFmt').value = outFmt;
      renderAll();
      requestAnimationFrame(fitView);
    }
  });
  renderAll();
});