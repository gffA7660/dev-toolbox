/* 配方 / 合成依赖图 + 基础材料汇总 + 共享中间件 + 循环配方检测 */
GK.registerTool('recipe-tree', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var DEMO = '暗紫法杖 = 10 暗紫核心 + 5 暗紫石\n暗紫核心 = 10 暗紫晶体 + 15 暮铁\n暗紫铠甲 = 10 暗紫晶体 + 15 暮铁\n星铁箭 = 3 木头 + 1 星铁';
  var CYCLE = '暗紫核心 = 10 暗紫晶体 + 15 暮铁\n暗紫法杖 = 10 暗紫核心 + 5 暗紫石\n暗紫石 = 2 暗紫法杖 + 1 暮铁';
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">合成依赖图 <small>RECIPE GRAPH</small><span class="ph-r"><span class="pill" id="rtPill">—</span><button class="btn xs ghost" id="rtDemo">载入示例</button><button class="btn xs ghost" id="rtCycleDemo">载入循环示例</button></span></div>
        <div class="tpanel-b">
          <div class="canvas-box"><canvas id="rtCanvas" width="760" height="420"></canvas></div>
          <div class="hint" style="margin-top:6px">箭头方向是「产物 → 所需材料」；红框表示循环依赖里的配方。点击“导出 JSON”可把展开后的完整依赖树一起带走。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">基础材料总需求 <small>BASE MATERIALS</small><span class="ph-r"><span class="hint" id="rtQtyHint"></span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>基础材料</th><th class="num">总需求</th><th class="num">占比</th></tr></thead><tbody id="rtBaseBody"></tbody></table>
        </div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">共享中间件 <small>SHARED INTERMEDIATES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0">
          <table class="tbl"><thead><tr><th>中间件</th><th class="num">合计需要</th><th>被哪些产物用到</th></tr></thead><tbody id="rtMidBody"></tbody></table>
        </div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">配方输入 <small>RECIPES</small></div>
        <div class="tpanel-b">
          <label class="f"><span>每行一条配方 <em>产物 = 数量 材料 + 数量 材料</em></span><textarea id="rtInput" class="code" rows="8" spellcheck="false"></textarea></label>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>目标产物</span><select id="rtTarget"></select></label>
            <label class="f"><span>制作份数</span><input type="number" id="rtQty" value="1" min="0.01" step="1"></label>
          </div>
          <div class="hint" style="margin-top:6px">支持写法：<code>10 暗紫核心</code>、<code>暗紫核心*10</code>、<code>暗紫核心 × 10</code>；没有数量时按 1 个算。未出现在等号左边的名称会被当作基础材料。</div>
          <div class="btn-group" style="margin-top:9px">
            <button class="btn sm primary" id="rtParse">解析并展开</button>
            <button class="btn sm" id="rtCsv">导出材料 CSV</button>
            <button class="btn sm" id="rtJson">导出 JSON</button>
            <button class="btn sm ghost" id="rtCopy">复制汇总</button>
          </div>
          <div id="rtErrors" style="margin-top:8px"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">循环配方检测 <small>CYCLES</small></div>
        <div class="tpanel-b"><div id="rtCycle"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">计算说明 <small>NOTES</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">一次算清多级合成要多少基础材料</p>
          <ul>
            <li>递归展开每一份配方，把同一基础材料在不同分支的需求相加。</li>
            <li>中间件单独汇总：能看出共享的中间件一共要做多少、分别供哪些最终产物使用。</li>
            <li>如果 A 需要 B、B 又需要 A，会标出循环路径并停止继续展开，避免死循环。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  var recipes = {}, errors = [], target = '', mult = 1, analysis = null;
  function fmtQty(n) { if (!isFinite(n)) return String(n); var r = Math.round(n * 1000) / 1000; return Math.abs(r - Math.round(r)) < 1e-9 ? String(Math.round(r)) : String(r); }
  function trimNum(n) { return Math.round(n * 1000) / 1000; }
  function parseRecipes(text) {
    var map = {}, errs = [], order = [];
    String(text || '').split(/\r?\n/).forEach(function (raw, i) {
      var line = raw.replace(/[#;].*$/, '').trim();
      if (!line) return;
      var m = line.match(/^(.+?)\s*[=＝]\s*(.+)$/);
      if (!m) { errs.push('第 ' + (i + 1) + ' 行缺少等号：' + line); return; }
      var prod = m[1].trim(), expr = m[2].trim(), ings = [];
      if (!prod) { errs.push('第 ' + (i + 1) + ' 行产物名为空'); return; }
      expr.split(/\s*[+＋]\s*/).forEach(function (term) {
        term = term.trim(); if (!term) return;
        var qty = 1, name = term;
        var m1 = term.match(/^(\d+(?:\.\d+)?)\s*[*xX×]?\s*(.+)$/);
        var m2 = term.match(/^(.+?)\s*[*xX×]\s*(\d+(?:\.\d+)?)$/);
        if (m2) { name = m2[1].trim(); qty = parseFloat(m2[2]); }
        else if (m1 && /^\d/.test(term)) { qty = parseFloat(m1[1]); name = m1[2].trim(); }
        if (!name) { errs.push('第 ' + (i + 1) + ' 行有一个材料为空'); return; }
        if (!(qty > 0)) { errs.push('第 ' + (i + 1) + ' 行「' + name + '」数量必须大于 0'); return; }
        ings.push({ name: name, qty: qty });
      });
      if (!ings.length) { errs.push('第 ' + (i + 1) + ' 行没有写材料'); return; }
      if (map[prod]) errs.push('配方重复定义：' + prod + '（后面的会覆盖前面的）');
      map[prod] = ings;
      if (order.indexOf(prod) < 0) order.push(prod);
    });
    return { map: map, errors: errs, order: order };
  }
  function detectCycles(map) {
    var cycles = [], state = {}, stack = [], seenKey = {};
    function dfs(n) {
      state[n] = 1; stack.push(n);
      (map[n] || []).forEach(function (ing) {
        if (!map[ing.name]) return;
        if (!state[ing.name]) dfs(ing.name);
        else if (state[ing.name] === 1) {
          var idx = stack.indexOf(ing.name);
          if (idx >= 0) {
            var cyc = stack.slice(idx);
            var keys = [];
            for (var i = 0; i < cyc.length; i++) keys.push(cyc.slice(i).concat(cyc.slice(0, i)).join('→'));
            var k = keys.slice().sort()[0];
            if (!seenKey[k]) { seenKey[k] = 1; cycles.push(cyc); }
          }
        }
      });
      stack.pop(); state[n] = 2;
    }
    Object.keys(map).forEach(function (n) { if (!state[n]) dfs(n); });
    return cycles;
  }
  function analyze(map, tgt, n, cycles) {
    var cycleNodes = {};
    cycles.forEach(function (c) { c.forEach(function (x) { cycleNodes[x] = 1; }); });
    var base = {}, baseOrder = [], mids = {}, midOrder = [], edges = [], visitedPath = [];
    var tree = null;
    function walk(name, qty, parent, isRoot) {
      var rec = map[name];
      if (!rec) {
        if (!(name in base)) { base[name] = 0; baseOrder.push(name); }
        base[name] = trimNum(base[name] + qty);
        return { name: name, qty: qty, base: true, children: [] };
      }
      if (parent && !isRoot) {
        if (!(name in mids)) { mids[name] = { qty: 0, parents: {} }; midOrder.push(name); }
        mids[name].qty = trimNum(mids[name].qty + qty);
        mids[name].parents[parent] = trimNum((mids[name].parents[parent] || 0) + qty);
      }
      if (visitedPath.indexOf(name) >= 0) {
        return { name: name, qty: qty, cycle: true, children: [] };
      }
      visitedPath.push(name);
      var children = rec.map(function (ing) {
        edges.push({ from: name, to: ing.name, qty: trimNum(qty * ing.qty), cycle: cycleNodes[name] && cycleNodes[ing.name] });
        return walk(ing.name, trimQty(qty * ing.qty), name, false);
      });
      visitedPath.pop();
      return { name: name, qty: qty, children: children };
    }
    function trimQty(x) { return trimNum(x); }
    if (!map[tgt]) {
      if (!(tgt in base)) { base[tgt] = 0; baseOrder.push(tgt); }
      base[tgt] = trimNum(n);
      tree = { name: tgt, qty: n, base: true, children: [] };
    } else {
      tree = walk(tgt, n, null, true);
    }
    var baseRows = baseOrder.map(function (k) { return { name: k, qty: base[k] }; });
    var totalBase = baseRows.reduce(function (s, r) { return s + r.qty; }, 0);
    baseRows.sort(function (a, b) { return b.qty - a.qty; });
    var midRows = midOrder.map(function (k) { return { name: k, qty: mids[k].qty, parents: mids[k].parents }; });
    midRows.sort(function (a, b) { return b.qty - a.qty; });
    return { target: tgt, mult: n, baseRows: baseRows, totalBase: trimNum(totalBase), midRows: midRows, cycles: cycles, cycleNodes: cycleNodes, tree: tree, edges: edges, reachable: true };
  }
  function parseAndRun(keepTarget) {
    var p = parseRecipes($n('rtInput').value);
    recipes = p.map; errors = p.errors;
    var sel = $n('rtTarget'), prev = keepTarget ? (target || sel.value) : (target || sel.value);
    var opts = p.order.slice();
    if (!opts.length) opts = [];
    sel.innerHTML = opts.map(function (o) { return '<option value="' + GK.esc(o) + '">' + GK.esc(o) + '</option>'; }).join('') || '<option value="">（没有配方）</option>';
    if (prev && opts.indexOf(prev) >= 0) target = prev; else target = opts[0] || '';
    sel.value = target;
    mult = Math.max(0.01, parseFloat($n('rtQty').value) || 1);
    run();
  }
  function run() {
    mult = Math.max(0.01, parseFloat($n('rtQty').value) || 1);
    var p = parseRecipes($n('rtInput').value);
    recipes = p.map; errors = p.errors;
    var cycles = detectCycles(recipes);
    if (!target || !(target in recipes)) {
      if (!target && Object.keys(recipes).length) target = Object.keys(recipes)[0];
    }
    analysis = analyze(recipes, target, mult, cycles);
    render();
  }
  function renderErrors() {
    var h = '';
    if (errors.length) h += '<div class="tnote err"><b>格式问题：</b><ul style="margin:4px 0 0;padding-left:18px">' + errors.map(function (e) { return '<li>' + GK.esc(e) + '</li>'; }).join('') + '</ul></div>';
    if (!Object.keys(recipes).length) h += '<div class="tnote" style="margin-top:' + (h ? '6px' : '0') + '">还没有解析到配方，照格式写一行，例如：<code>暗紫法杖 = 10 暗紫核心 + 5 暗紫石</code></div>';
    $n('rtErrors').innerHTML = h;
  }
  function render() {
    var a = analysis;
    renderErrors();
    $n('rtPill').textContent = a.baseRows.length + ' 种基础 · ' + a.midRows.length + ' 种中间件' + (a.cycles.length ? ' · 有循环' : '');
    var stock = window.__rtStock || {};
    var maxQ = a.baseRows.length ? a.baseRows[0].qty : 1;
    if (!a.baseRows.length) $n('rtBaseBody').innerHTML = '<tr><td colspan="3" style="color:var(--dim)">没有基础材料</td></tr>';
    else $n('rtBaseBody').innerHTML = a.baseRows.map(function (r) {
      var pct = a.totalBase ? (r.qty / a.totalBase * 100) : 0;
      return '<tr><td><b>' + GK.esc(r.name) + '</b></td><td class="num mono"><b>' + fmtQty(r.qty) + '</b></td><td class="num"><div style="display:flex;align-items:center;justify-content:flex-end;gap:6px"><span class="mono" style="font-size:11px;color:var(--sub)">' + pct.toFixed(1) + '%</span><span style="display:inline-block;height:5px;border-radius:2px;background:var(--accent);opacity:.75;width:' + Math.max(4, Math.round(r.qty / maxQ * 46)) + 'px"></span></div></td></tr>';
    }).join('');
    $n('rtQtyHint').textContent = '目标 ' + a.target + ' × ' + fmtQty(a.mult) + ' · 基础材料合计 ' + fmtQty(a.totalBase) + ' 个';
    if (!a.midRows.length) $n('rtMidBody').innerHTML = '<tr><td colspan="3" style="color:var(--dim)">这份配方没有多级合成的中间件。</td></tr>';
    else $n('rtMidBody').innerHTML = a.midRows.map(function (r) {
      var ps = Object.keys(r.parents).map(function (p) { return GK.esc(p) + ' × ' + fmtQty(r.parents[p]); }).join('、');
      return '<tr><td><b>' + GK.esc(r.name) + '</b></td><td class="num mono"><b>' + fmtQty(r.qty) + '</b></td><td style="font-size:11.5px;color:var(--sub)">' + ps + '</td></tr>';
    }).join('');
    if (a.cycles.length) {
      $n('rtCycle').innerHTML = '<div class="tnote err"><b>发现 ' + a.cycles.length + ' 个循环依赖：</b><ul style="margin:5px 0 0;padding-left:18px">' + a.cycles.map(function (c) { return '<li><code>' + c.concat(c[0]).map(GK.esc).join(' → ') + '</code></li>'; }).join('') + '</ul><div style="margin-top:6px;color:var(--sub)">循环上的配方无法用基础材料直接造出来，请打断其中一条线，或把它改成掉落 / 商店获取。</div></div>';
    } else {
      $n('rtCycle').innerHTML = '<div class="tnote ok"><b>未发现循环依赖。</b>所有配方都能一路展开到基础材料。</div>';
    }
    draw();
  }
  function draw() {
    var cv = $n('rtCanvas'), c2 = cv.getContext('2d'), a = analysis;
    var cs = getComputedStyle(document.documentElement);
    var col = { text: cs.getPropertyValue('--text').trim() || '#1d2430', sub: cs.getPropertyValue('--sub').trim() || '#56616f', line: cs.getPropertyValue('--line2').trim() || '#94a3b8', card: cs.getPropertyValue('--card').trim() || '#fff', accent: cs.getPropertyValue('--accent').trim() || '#f2611a', blue: cs.getPropertyValue('--cat-calc').trim() || '#2a6fd0', red: '#c0392b', green: cs.getPropertyValue('--cat-text').trim() || '#248e47' };
    cv.width = 760;
    var layers = [], ids = {}, nodes = [];
    function addLayer(n, depth, parent) {
      var key = n.name + '@' + depth;
      if (!ids[key]) {
        var node = { name: n.name, qty: n.qty, depth: depth, base: !!n.base, cycle: !!n.cycle, parents: [] };
        if (depth >= layers.length) layers.push([]);
        layers[depth].push(node); ids[key] = node; nodes.push(node);
        if (parent) parent.children.push(node);
      } else if (parent && parent.children.indexOf(ids[key]) < 0) parent.children.push(ids[key]);
      if (n.children && n.children.length && depth < 5) {
        // share the same node across branches at the same depth: render once per occurrence path
        n.children.forEach(function (ch) { addLayer(ch, depth + 1, ids[key]); });
      }
    }
    var root = { name: a.target, qty: a.mult, children: [] };
    if (layers.length === 0) { layers.push([{ name: a.target, qty: a.mult, depth: 0, base: !recipes[a.target], cycle: false, parents: [], children: [] }]); }
    // build simpler layered graph with unique nodes per (name,depth)
    var depthMap = {}, unique = [], edges = [];
    function walk(n, d) {
      var key = n.name + '@' + Math.min(d, 5);
      if (!depthMap[key]) { depthMap[key] = { key: key, name: n.name, qty: n.qty, depth: Math.min(d, 5), base: !!n.base, cycle: !!n.cycle, kids: [] }; unique.push(depthMap[key]); }
      if (d > 5) return key;
      (n.children || []).forEach(function (ch) {
        var ck = walk(ch, d + 1);
        depthMap[key].kids.push({ key: ck, qty: ch.qty, name: ch.name });
        edges.push({ from: depthMap[key], to: depthMap[ck], qty: ch.qty, cycle: !!ch.cycle });
      });
      return key;
    }
    walk(a.tree, 0);
    var maxD = 0; unique.forEach(function (u) { if (u.depth > maxD) maxD = u.depth; });
    var byD = []; for (var d = 0; d <= maxD; d++) byD.push([]);
    unique.forEach(function (u) { byD[u.depth].push(u); });
    var rowH = 78, padY = 30, W = 760;
    cv.height = Math.max(220, padY * 2 + (maxD + 1) * rowH);
    c2.clearRect(0, 0, W, cv.height);
    c2.fillStyle = col.card; c2.fillRect(0, 0, W, cv.height);
    var pos = {};
    byD.forEach(function (row, di) {
      var gap = 16, maxW = 132, total = row.length ? row.length * maxW + (row.length - 1) * gap : 0;
      var startX = Math.max(12, (W - total) / 2);
      row.forEach(function (u, i) { u.x = startX + i * (maxW + gap); u.y = padY + di * rowH; u.w = maxW; u.h = 40; pos[u.key] = u; });
    });
    // edges
    edges.forEach(function (e) {
      var a1 = e.from, b1 = e.to;
      c2.strokeStyle = e.cycle ? col.red : col.line; c2.lineWidth = e.cycle ? 1.5 : 1.2;
      if (e.cycle) c2.setLineDash([4, 3]); else c2.setLineDash([]);
      var x1 = a1.x + a1.w / 2, y1 = a1.y + a1.h, x2 = b1.x + b1.w / 2, y2 = b1.y;
      c2.beginPath(); c2.moveTo(x1, y1); c2.bezierCurveTo(x1, y1 + 20, x2, y2 - 20, x2, y2); c2.stroke();
      c2.setLineDash([]);
      c2.fillStyle = e.cycle ? col.red : col.sub; c2.font = '10px Consolas,monospace';
      var lbl = '×' + fmtQty(e.qty), tx = (x1 + x2) / 2;
      var tw = c2.measureText(lbl).width;
      c2.fillStyle = col.card; c2.fillRect(tx - tw / 2 - 3, (y1 + y2) / 2 - 6, tw + 6, 13);
      c2.fillStyle = e.cycle ? col.red : col.sub; c2.fillText(lbl, tx - tw / 2, (y1 + y2) / 2 + 4);
    });
    // nodes
    unique.forEach(function (u) {
      var isRoot = u === unique[0], edge = u.cycle ? col.red : u.base ? col.green : col.blue;
      c2.fillStyle = col.card; c2.strokeStyle = edge; c2.lineWidth = isRoot ? 2 : (u.cycle ? 1.8 : 1.2);
      round(c2, u.x, u.y, u.w, u.h, 6); c2.fill(); c2.stroke();
      if (isRoot) { c2.fillStyle = edge; round(c2, u.x, u.y, u.w, 4, 2); c2.fill(); }
      c2.fillStyle = col.text; c2.font = '700 12px "Microsoft YaHei UI",sans-serif';
      var nm = u.name.length > 9 ? u.name.slice(0, 8) + '…' : u.name;
      c2.fillText(nm, u.x + 8, u.y + 18);
      c2.fillStyle = col.sub; c2.font = '10px Consolas,monospace';
      c2.fillText((u.base ? '基础材料 · 需 ' : u.cycle ? '循环 · ' : '中间件 · 需 ') + fmtQty(u.qty), u.x + 8, u.y + 32);
    });
    // legend
    c2.font = '10px "Microsoft YaHei UI",sans-serif'; c2.fillStyle = col.sub;
    c2.fillText('蓝框 中间件   绿框 基础材料   红框 循环依赖   顶部粗线 = 目标产物', 14, cv.height - 10);
    function round(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function summaryText() {
    var a = analysis;
    var out = ['# ' + a.target + ' × ' + fmtQty(a.mult) + ' 材料汇总', '', '## 基础材料'];
    a.baseRows.forEach(function (r) { out.push('- ' + r.name + '：' + fmtQty(r.qty)); });
    out.push('', '基础材料合计：' + fmtQty(a.totalBase), '', '## 中间件');
    if (!a.midRows.length) out.push('- 无');
    a.midRows.forEach(function (r) { out.push('- ' + r.name + '：' + fmtQty(r.qty) + '（' + Object.keys(r.parents).map(function (p) { return p + ' × ' + fmtQty(r.parents[p]); }).join('、') + '）'); });
    if (a.cycles.length) { out.push('', '## 循环依赖'); a.cycles.forEach(function (c) { out.push('- ' + c.concat(c[0]).join(' → ')); }); }
    return out.join('\n');
  }
  function exportCsv() {
    var rows = [['类型', '名称', '数量', '备注']];
    analysis.baseRows.forEach(function (r) { rows.push(['基础材料', r.name, fmtQty(r.qty), '']); });
    analysis.midRows.forEach(function (r) { rows.push(['中间件', r.name, fmtQty(r.qty), Object.keys(r.parents).map(function (p) { return p + '×' + fmtQty(r.parents[p]); }).join('；')]); });
    GK.download(target + '-材料清单.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  }
  var deb = GK.debounce(function () { parseAndRun(true); }, 350);
  $n('rtInput').addEventListener('input', deb);
  $n('rtTarget').addEventListener('change', function () { target = this.value; run(); });
  $n('rtQty').addEventListener('input', function () { run(); });
  $n('rtParse').addEventListener('click', function () { parseAndRun(true); GK.toast(errors.length ? '已解析，但有 ' + errors.length + ' 处格式问题' : '已展开 ' + target + ' × ' + fmtQty(mult), errors.length ? 'err' : ''); });
  $n('rtDemo').addEventListener('click', function () { $n('rtInput').value = DEMO; target = '暗紫法杖'; $n('rtQty').value = '1'; parseAndRun(false); $n('rtTarget').value = '暗紫法杖'; target = '暗紫法杖'; run(); ctx.touchState(); });
  $n('rtCycleDemo').addEventListener('click', function () { $n('rtInput').value = CYCLE; target = '暗紫法杖'; $n('rtQty').value = '1'; parseAndRun(false); $n('rtTarget').value = '暗紫法杖'; target = '暗紫法杖'; run(); ctx.touchState(); });
  $n('rtCsv').addEventListener('click', exportCsv);
  $n('rtJson').addEventListener('click', function () {
    var out = { format: 'dev-toolbox.recipe-tree', generatedAt: new Date().toISOString(), target: analysis.target, quantity: analysis.mult, totalBase: analysis.totalBase, baseMaterials: analysis.baseRows, intermediates: analysis.midRows, cycles: analysis.cycles, tree: analysis.tree };
    GK.download(target + '-配方依赖.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  });
  $n('rtCopy').addEventListener('click', function () { GK.copy(summaryText()); });
  ctx.registerState({
    full: true,
    get: function () { return { input: $n('rtInput').value, target: $n('rtTarget').value, qty: $n('rtQty').value }; },
    set: function (v) {
      if (!v) return;
      if (typeof v.input === 'string') $n('rtInput').value = v.input;
      if (v.qty) $n('rtQty').value = v.qty;
      if (v.target) target = v.target;
      parseAndRun(true);
    }
  });
  $n('rtInput').value = DEMO; target = '暗紫法杖'; $n('rtQty').value = '1';
  parseAndRun(true);
  ctx.onTheme(function () { draw(); });
  root.__rt = { getAnalysis: function () { return analysis; } };
});