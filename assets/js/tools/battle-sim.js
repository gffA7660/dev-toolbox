/* 战斗公式 & 伤害模拟器 */
GK.registerTool('battle-sim', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">属性变量与伤害公式 <small>STATS & FORMULA</small><span class="ph-r"><span class="pill" id="fPill">—</span></span></div>
    <div class="tpanel-b">
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">
        <label class="f" style="margin:0"><span>攻击力 <em>atk</em></span><input type="number" id="atk" value="120" step="any"></label>
        <label class="f" style="margin:0"><span>防御力 <em>def</em></span><input type="number" id="def" value="40" step="any"></label>
        <label class="f" style="margin:0"><span>暴击率 <em>critRate %</em></span><input type="number" id="critRate" value="25" min="0" max="100" step="any"></label>
        <label class="f" style="margin:0"><span>暴击倍率 <em>critMult</em></span><input type="number" id="critMult" value="1.5" min="0" step="any"></label>
        <label class="f" style="margin:0"><span>伤害加成 <em>dmgBonus %</em></span><input type="number" id="dmgBonus" value="20" step="any"></label>
        <label class="f" style="margin:0"><span>伤害减免 <em>dmgReduce %</em></span><input type="number" id="dmgReduce" value="10" step="any"></label>
        <label class="f" style="margin:0"><span>常数项 <em>const</em></span><input type="number" id="const" value="5" step="any"></label>
        <label class="f" style="margin:0"><span>伤害浮动 <em>± variance %</em></span><input type="number" id="variance" value="10" min="0" max="100" step="any"></label>
        <label class="f" style="margin:0"><span>命中率 <em>hitRate %</em></span><input type="number" id="hitRate" value="100" min="0" max="100" step="any"></label>
        <label class="f" style="margin:0"><span>格挡率 <em>blockRate %</em></span><input type="number" id="blockRate" value="0" min="0" max="100" step="any"></label>
        <label class="f" style="margin:0"><span>格挡减伤 <em>blockReduce %</em></span><input type="number" id="blockReduce" value="50" min="0" max="100" step="any"></label>
        <label class="f" style="margin:0"><span>暴击额外加伤 <em>critAdd（加法）</em></span><input type="number" id="critAdd" value="0" step="any"></label>
        <label class="f" style="margin:0"><span>伤害取整</span><select id="roundMode"><option value="none">不取整（保留小数）</option><option value="floor">向下取整 floor</option><option value="round">四舍五入 round</option><option value="ceil">向上取整 ceil</option></select></label>
        <label class="f" style="margin:0"><span>随机种子 <em>同种子结果可复现</em></span><input type="text" id="seed" class="mono" value="20261227" spellcheck="false"></label>
        <label class="f" style="margin:0"><span>目标血量 <em>用于计算几刀打死（TTK）</em></span><input type="number" id="targetHp" value="1000" min="0.0001" step="any"></label>
      </div>
      <label class="f" style="margin-top:12px"><span>基础伤害公式 <em>可用 + - * / % ^、括号、min / max / floor / ceil / round / clamp 等函数；内置变量：atk、def、critMult、dmgBonus、dmgReduce、const，下方自定义变量也能直接写进公式</em></span>
        <input type="text" id="formula" class="mono" spellcheck="false" value="max(atk - def, const) * (1 + dmgBonus / 100) * (1 - dmgReduce / 100)">
      </label>
      <div id="varChips" style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px;align-items:center">
        <span class="hint" style="margin:0">点击插入：</span>
        <button class="chipbtn" data-ins="atk">atk</button><button class="chipbtn" data-ins="def">def</button><button class="chipbtn" data-ins="critMult">critMult</button><button class="chipbtn" data-ins="dmgBonus">dmgBonus</button><button class="chipbtn" data-ins="dmgReduce">dmgReduce</button><button class="chipbtn" data-ins="const">const</button>
        <span class="hint" style="margin:0 0 0 6px">函数：</span>
        <button class="chipbtn" data-ins="max(">max(</button><button class="chipbtn" data-ins="min(">min(</button><button class="chipbtn" data-ins="clamp(">clamp(</button><button class="chipbtn" data-ins="floor(">floor(</button><button class="chipbtn" data-ins="round(">round(</button><button class="chipbtn" data-ins="sqrt(">sqrt(</button><button class="chipbtn" data-ins="pow(">pow(</button><button class="chipbtn" data-ins="abs(">abs(</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
        <span class="mini-label" style="flex:none">自定义变量</span>
        <div id="extraVars" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"></div>
        <button class="btn xs" id="addVar" style="flex:none">＋ 添加变量</button>
        <span class="hint" style="margin:0">名字以字母或下划线开头，数值可填小数或负数；填进公式即参与计算。</span>
      </div>
      <div class="rowf" style="margin-top:12px;align-items:flex-end">
        <label class="f" style="flex:none;width:150px;margin:0"><span>模拟次数 <em>100 ~ 1,000,000</em></span>
          <input type="number" id="trials" min="100" max="1000000" step="1000" value="20000">
        </label>
        <label class="f" style="flex:none;width:104px;margin:0"><span>直方图分箱</span>
          <input type="number" id="bins" min="8" max="120" step="1" value="36">
        </label>
        <div class="f" style="flex:none;margin:0"><span>公式预设</span><div class="seg" id="preSeg">
          <button data-p="basic" class="on">普攻</button><button data-p="burst">暴击爆发</button><button data-p="tank">重甲刮痧</button><button data-p="skill">大招</button>
        </div></div>
        <span style="flex:1"></span>
        <button class="btn primary" id="runBtn" style="height:34px">开始模拟</button>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;align-items:center" id="trPresets">
        <span class="muted" style="font-size:11px;margin-right:2px">快捷次数</span>
        <button class="chipbtn" data-tr="5000">5 千</button>
        <button class="chipbtn" data-tr="20000">2 万</button>
        <button class="chipbtn" data-tr="50000">5 万</button>
        <button class="chipbtn" data-tr="100000">10 万</button>
        <button class="chipbtn" data-tr="500000">50 万</button>
        <button class="chipbtn" data-tr="1000000">100 万</button>
      </div>
      <div class="tnote err" id="errNote" style="margin-top:10px;display:none"></div>
      <div class="hint" style="margin-top:10px">公式只写<b>基础伤害</b>：模拟器会在每次抽样时自动按概率暴击（× critMult）并乘上 ±浮动 系数，伤害最低为 0。dmgBonus / dmgReduce 直接写进公式即可（默认公式已包含）。</div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">伤害分布直方图 <small>DAMAGE DISTRIBUTION</small><span class="ph-r"><span class="pill" id="chartPill">—</span></span></div>
      <div class="tpanel-b">
        <div id="cvWrap"><canvas id="cv" style="display:block;border-radius:6px"></canvas></div>
        <div class="hint" style="margin-top:8px;display:flex;gap:16px;flex-wrap:wrap">
          <span><i style="display:inline-block;width:10px;height:10px;background:var(--accent);margin-right:5px;vertical-align:-1px;border-radius:1px"></i>抽样频率</span>
          <span><i style="display:inline-block;width:16px;height:0;border-top:2px dashed var(--ink);vertical-align:3px;margin-right:5px"></i>期望值</span>
          <span><i style="display:inline-block;width:16px;height:0;border-top:2px dashed var(--green);vertical-align:3px;margin-right:5px"></i>P5 / P95</span>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">模拟结果 <small>RESULT</small></div>
        <div class="tpanel-b">
          <div class="stat-row nw">
            <div class="stat acc"><b id="sMean">—</b><span>期望伤害（模拟均值）</span></div>
            <div class="stat"><b id="sTheory">—</b><span>理论期望（未截断到 0）</span></div>
          </div>
          <div class="stat-row nw" style="margin-top:8px">
            <div class="stat"><b id="sMedian">—</b><span>中位数 P50</span></div>
            <div class="stat"><b id="sSd">—</b><span>标准差</span></div>
          </div>
          <div class="stat-row nw" style="margin-top:8px">
            <div class="stat"><b id="sRange">—</b><span>P5 ~ P95（90% 区间）</span></div>
            <div class="stat"><b id="sMinMax">—</b><span>最小 ~ 最大</span></div>
          </div>
          <div class="stat-row nw" style="margin-top:8px">
            <div class="stat"><b id="sCrit">—</b><span>实际暴击占比</span></div>
            <div class="stat"><b id="sBase">—</b><span>单次基础伤害（公式值）</span></div>
          </div>
          <div class="stat-row nw" style="margin-top:8px">
            <div class="stat acc"><b id="sTtk">—</b><span>平均击杀次数（目标血量）</span></div>
            <div class="stat"><b id="sKills">—</b><span>击杀次数 P50 / P90 / P99</span></div>
          </div>
          <div class="stat-row nw" style="margin-top:8px">
            <div class="stat"><b id="sHit">—</b><span>实际命中率</span></div>
            <div class="stat"><b id="sBlock">—</b><span>实际格挡率</span></div>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">A/B 配装对比 <small>BUILD COMPARE</small></div>
        <div class="tpanel-b">
          <div class="btn-group" style="margin-bottom:8px">
            <button class="btn sm" id="saveA">保存为方案 A</button>
            <button class="btn sm" id="saveB">保存为方案 B</button>
            <button class="btn sm primary" id="cmpAB">A/B 对比</button>
            <button class="btn sm ghost" id="loadA" disabled>载入 A</button>
            <button class="btn sm ghost" id="loadB" disabled>载入 B</button>
          </div>
          <div class="out" id="abOut" style="min-height:54px">调好第一套属性后点「保存为方案 A」，改参数再点「保存为方案 B」，然后点「A/B 对比」。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">分位数 <small>QUANTILES</small></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:none;border:none;border-radius:0;background:transparent">
            <table class="tbl" id="qTbl"></table>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var PRESETS = {
    basic: { atk: 120, def: 40, critRate: 25, critMult: 1.5, dmgBonus: 20, dmgReduce: 10, 'const': 5, variance: 10,
      formula: 'max(atk - def, const) * (1 + dmgBonus / 100) * (1 - dmgReduce / 100)' },
    burst: { atk: 220, def: 60, critRate: 55, critMult: 2.2, dmgBonus: 60, dmgReduce: 0, 'const': 10, variance: 8,
      formula: '(atk * 1.2 - def * 0.6) * (1 + dmgBonus / 100)' },
    tank: { atk: 60, def: 180, critRate: 10, critMult: 1.5, dmgBonus: 0, dmgReduce: 35, 'const': 3, variance: 15,
      formula: 'clamp(atk - def, const, 9999) * (1 - dmgReduce / 100)' },
    skill: { atk: 300, def: 80, critRate: 35, critMult: 1.8, dmgBonus: 45, dmgReduce: 15, 'const': 0, variance: 20,
      formula: 'max(atk * 2.5 - def * 1.5, const) * (1 + dmgBonus / 100) * (1 - dmgReduce / 100)' }
  };
  var cur = null, bins = 36;
  var MAX_TRIALS = 1000000, MIN_TRIALS = 100;

  function getTrials() {
    var v = Math.floor(parseFloat($('#trials').value));
    if (!isFinite(v)) v = 20000;
    return Math.max(MIN_TRIALS, Math.min(MAX_TRIALS, v));
  }
  function getBins() {
    var v = Math.floor(parseFloat($('#bins').value));
    if (!isFinite(v)) v = 36;
    return Math.max(8, Math.min(120, v));
  }
  function readVars() {
    function n(id, def) { var v = parseFloat($(id).value); return isFinite(v) ? v : def; }
    var vars = { atk: n('#atk', 100), def: n('#def', 0), critRate: Math.max(0, Math.min(100, n('#critRate', 0))), critMult: Math.max(0, n('#critMult', 1.5)), dmgBonus: n('#dmgBonus', 0), dmgReduce: n('#dmgReduce', 0), 'const': n('#const', 0), variance: Math.max(0, Math.min(100, n('#variance', 0))) };
    Array.prototype.forEach.call(root.querySelectorAll('#extraVars .var-row'), function (row) {
      var nmEl = row.querySelector('.var-name'), vvEl = row.querySelector('.var-val');
      var nm = nmEl.value.trim(), ok = /^[A-Za-z_][A-Za-z0-9_]*$/.test(nm);
      nmEl.style.borderColor = (nm && !ok) ? 'var(--red)' : '';
      if (!ok) return;
      var vv = parseFloat(vvEl.value); if (!isFinite(vv)) vv = 0;
      vars[nm] = vv;
    });
    return vars;
  }
  function syncTrialsUI() {
    var v = getTrials();
    Array.prototype.forEach.call(root.querySelectorAll('#trPresets .chipbtn'), function (b) {
      b.classList.toggle('on', +b.dataset.tr === v);
    });
  }
  function addVar(name, val, noFocus) {
    var box = $('#extraVars');
    var used = Array.prototype.map.call(box.querySelectorAll('.var-name'), function (i) { return i.value.trim(); });
    var nm = name || 'x1';
    if (!name) { var k = 1; nm = 'x' + k; while (used.indexOf(nm) >= 0) { k++; nm = 'x' + k; } }
    var row = document.createElement('span');
    row.className = 'grp-item var-row';
    row.innerHTML = '<input class="var-name" value="' + GK.esc(nm) + '" placeholder="变量名" spellcheck="false" style="width:66px;font-family:var(--mono)">' +
      '<span class="muted" style="font-size:11px">=</span>' +
      '<input class="var-val" type="number" step="any" value="' + (val == null ? 1 : val) + '" style="width:58px">' +
      '<button class="grp-del" data-vdel="1" title="删除这个变量">×</button>';
    box.appendChild(row);
    if (!noFocus) { var inp = row.querySelector('.var-name'); inp.focus(); inp.select(); }
  }
  function getVars() {
    return Array.prototype.map.call(root.querySelectorAll('#extraVars .var-row'), function (row) { return { name: row.querySelector('.var-name').value, val: row.querySelector('.var-val').value }; });
  }
  function setVars(arr) {
    $('#extraVars').innerHTML = '';
    (arr || []).forEach(function (r) { addVar(r.name, r.val, true); });
  }
  function quantile(sorted, q) {
    if (!sorted.length) return NaN;
    var pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base;
    return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  }
  function fmt(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }

  function runSim() {
    var vars = readVars();
    var base;
    try { base = GK.expr($('#formula').value, vars); }
    catch (e) {
      $('#errNote').style.display = ''; $('#errNote').textContent = '公式错误：' + e.message;
      $('#formula').style.borderColor = 'var(--red)';
      return;
    }
    if ($('#formula').value.trim() === '') { $('#errNote').style.display = ''; $('#errNote').textContent = '请填写基础伤害公式。'; $('#formula').style.borderColor = 'var(--red)'; return; }
    $('#errNote').style.display = 'none';
    $('#formula').style.borderColor = '';
    var N = getTrials();
    bins = getBins();
    syncTrialsUI();
    var p = vars.critRate / 100, cm = vars.critMult, vr = vars.variance / 100;
    var hitP = Math.max(0, Math.min(100, parseFloat($('#hitRate').value) || 0)) / 100;
    var blockP = Math.max(0, Math.min(100, parseFloat($('#blockRate').value) || 0)) / 100;
    var blockR = Math.max(0, Math.min(100, parseFloat($('#blockReduce').value) || 0)) / 100;
    var critAdd = parseFloat($('#critAdd').value) || 0, rmode = $('#roundMode').value;
    var targetHp = Math.max(0.0001, parseFloat($('#targetHp').value) || 1000);
    function hashSeed(str) {
      str = String(str == null ? '' : str);
      if (/^\d+$/.test(str)) return (parseInt(str, 10) >>> 0) || 1;
      var h = 2166136261 >>> 0;
      for (var hi = 0; hi < str.length; hi++) { h ^= str.charCodeAt(hi); h = Math.imul(h, 16777619) >>> 0; }
      return (h || 1) >>> 0;
    }
    var dmgArr = new Float64Array(N);
    var critCount = 0, hitCount = 0, blockCount = 0, sum = 0;
    var rng = GK.mulberry32(hashSeed($('#seed').value));
    for (var i = 0; i < N; i++) {
      if (rng() >= hitP) { dmgArr[i] = 0; continue; }
      hitCount++;
      var isCrit = rng() < p;
      if (isCrit) critCount++;
      var v = base * (isCrit ? cm : 1) + (isCrit ? critAdd : 0);
      v *= 1 + (rng() * 2 - 1) * vr;
      if (rng() < blockP) { blockCount++; v *= (1 - blockR); }
      if (v < 0) v = 0;
      if (rmode === 'floor') v = Math.floor(v);
      else if (rmode === 'round') v = Math.round(v);
      else if (rmode === 'ceil') v = Math.ceil(v);
      dmgArr[i] = v; sum += v;
    }
    // TTK：按样本顺序累计伤害，达到目标血量需要的次数
    var ttkList = [], accD = 0, hitsNow = 0;
    for (var ti = 0; ti < N; ti++) {
      if (dmgArr[ti] > 0) { accD += dmgArr[ti]; hitsNow++; }
      if (accD >= targetHp) { ttkList.push(hitsNow); accD = 0; hitsNow = 0; }
    }
    ttkList.sort(function (a, b) { return a - b; });
    var ttkMean = ttkList.length ? ttkList.reduce(function (a, b) { return a + b; }, 0) / ttkList.length : NaN;
    var sorted = Array.from(dmgArr).sort(function (a, b) { return a - b; });
    var mean = sum / N, ss = 0;
    for (var k = 0; k < N; k++) ss += (dmgArr[k] - mean) * (dmgArr[k] - mean);
    var sd = Math.sqrt(ss / Math.max(1, N - 1));
    var min = sorted[0], max = sorted[N - 1];
    // 直方图
    if (max - min < 1e-9) max = min + 1;
    var bw = (max - min) / bins, counts = new Array(bins).fill(0);
    for (var j = 0; j < N; j++) { var bi = Math.floor((dmgArr[j] - min) / bw); if (bi >= bins) bi = bins - 1; if (bi < 0) bi = 0; counts[bi]++; }
    var maxCount = Math.max.apply(null, counts) || 1;
    var theory = (base * (1 + p * (cm - 1)) + p * critAdd) * hitP * (1 - blockP * blockR);
    cur = { N: N, base: base, vars: vars, sorted: sorted, min: min, max: max, bw: bw, counts: counts, maxCount: maxCount, mean: mean, sd: sd, q5: quantile(sorted, 0.05), q50: quantile(sorted, 0.5), q95: quantile(sorted, 0.95), critRateAct: critCount / N, hitRateAct: hitCount / N, blockRateAct: blockCount / N, ttkMean: ttkMean, ttk50: ttkList.length ? quantile(ttkList, 0.5) : NaN, ttk90: ttkList.length ? quantile(ttkList, 0.9) : NaN, ttk99: ttkList.length ? quantile(ttkList, 0.99) : NaN, theory: theory, seed: $('#seed').value };
    $('#sMean').textContent = fmt(mean);
    $('#sTheory').textContent = fmt(cur.theory);
    $('#sMedian').textContent = fmt(cur.q50);
    $('#sSd').textContent = fmt(sd);
    $('#sRange').textContent = fmt(cur.q5) + ' ~ ' + fmt(cur.q95);
    $('#sMinMax').textContent = fmt(min) + ' ~ ' + fmt(max);
    $('#sCrit').textContent = GK.round(cur.critRateAct * 100, 2) + '%';
    $('#sBase').textContent = fmt(base);
    $('#sTtk').textContent = isFinite(ttkMean) ? GK.round(ttkMean, 2) + ' 次' : '—';
    $('#sKills').textContent = ttkList.length ? (GK.round(cur.ttk50, 0) + ' / ' + GK.round(cur.ttk90, 0) + ' / ' + GK.round(cur.ttk99, 0)) : '—';
    $('#sHit').textContent = GK.round(cur.hitRateAct * 100, 2) + '%';
    $('#sBlock').textContent = GK.round(cur.blockRateAct * 100, 2) + '%';
    $('#fPill').textContent = '基础伤害 ' + fmt(base);
    $('#chartPill').textContent = N.toLocaleString() + ' 次抽样 · ' + bins + ' 箱';
    var qs = [[0.01, 'P1'], [0.05, 'P5'], [0.1, 'P10'], [0.25, 'P25'], [0.5, 'P50 中位数'], [0.75, 'P75'], [0.9, 'P90'], [0.95, 'P95'], [0.99, 'P99']];
    var h = '<thead><tr><th>分位数</th><th class="num">伤害值</th><th>说明</th></tr></thead><tbody>';
    qs.forEach(function (q) {
      var star = q[0] === 0.05 || q[0] === 0.95;
      h += '<tr' + (star ? ' class="selrow"' : '') + '><td><b>' + q[1] + '</b></td><td class="num"><b>' + fmt(quantile(sorted, q[0])) + '</b></td><td class="muted">' + (q[0] < 0.5 ? '有 ' + Math.round(q[0] * 100) + '% 的伤害不高于此值' : q[0] === 0.5 ? '一半伤害比它高、一半比它低' : '只有 ' + Math.round((1 - q[0]) * 100) + '% 的伤害高于此值') + '</td></tr>';
    });
    h += '</tbody>';
    $('#qTbl').innerHTML = h;
    drawChart();
  }

  function drawChart() {
    if (!cur) return;
    var wrap = $('#cvWrap'), cv = $('#cv'), g = cv.getContext('2d');
    var W = Math.max(320, wrap.clientWidth || 520), H = 340;
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = cssVar('--panel2'), line = cssVar('--line'), line2 = cssVar('--line2'), dim = cssVar('--dim'), sub = cssVar('--sub'), accent = cssVar('--accent'), ink = cssVar('--ink'), green = cssVar('--green');
    g.clearRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var mL = 46, mR = 16, mT = 26, mB = 36;
    var pw = W - mL - mR, ph = H - mT - mB;
    var X = function (v) { return mL + (v - cur.min) / (cur.max - cur.min) * pw; };
    var yMax = cur.maxCount * 1.1;
    // y 轴刻度（次数）
    g.font = '10px ui-monospace,monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (var t = 0; t <= 4; t++) {
      var c = Math.round(cur.maxCount * t / 4), y = mT + ph - ph * t / 4;
      g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.moveTo(mL, Math.round(y) + .5); g.lineTo(mL + pw, Math.round(y) + .5); g.stroke();
      g.fillStyle = dim; g.fillText(String(c), mL - 6, y);
    }
    // 柱
    var slot = pw / bins;
    for (var i = 0; i < bins; i++) {
      var x0 = mL + i * slot, hgt = ph * cur.counts[i] / yMax;
      var grd = g.createLinearGradient(0, mT + ph - hgt, 0, mT + ph);
      grd.addColorStop(0, accent); grd.addColorStop(1, 'rgba(242,97,26,.45)');
      g.fillStyle = grd; g.fillRect(x0 + 1, mT + ph - hgt, Math.max(1, slot - 2), hgt);
    }
    // 参考线
    function vline(val, color, label) {
      if (val < cur.min || val > cur.max) return;
      var x = Math.round(X(val)) + .5;
      g.strokeStyle = color; g.lineWidth = 1.6; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(x, mT); g.lineTo(x, mT + ph); g.stroke(); g.setLineDash([]);
      g.fillStyle = color; g.font = '10px ui-monospace,monospace'; g.textBaseline = 'bottom'; g.textAlign = 'center';
      g.fillText(label + ' ' + fmt(val), Math.max(mL + 30, Math.min(mL + pw - 30, x)), mT - 4);
    }
    vline(cur.q5, green, 'P5'); vline(cur.q95, green, 'P95');
    vline(cur.mean, ink, '期望');
    // 坐标轴 & x 标签
    g.strokeStyle = line2; g.lineWidth = 1; g.beginPath(); g.moveTo(mL + .5, mT); g.lineTo(mL + .5, mT + ph + .5); g.lineTo(mL + pw, mT + ph + .5); g.stroke();
    g.fillStyle = sub; g.font = '10.5px ui-monospace,monospace'; g.textBaseline = 'top'; g.textAlign = 'center';
    for (var k = 0; k <= 5; k++) {
      var v = cur.min + (cur.max - cur.min) * k / 5, tx = mL + pw * k / 5;
      g.strokeStyle = line2; g.beginPath(); g.moveTo(tx, mT + ph); g.lineTo(tx, mT + ph + 4); g.stroke();
      g.fillText(fmt(v), Math.max(mL + 14, Math.min(mL + pw - 14, tx)), mT + ph + 8);
    }
    g.save(); g.translate(12, mT + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = dim; g.fillText('次数', 0, 0); g.restore();
  }

  function loadPreset(name) {
    var p = PRESETS[name];
    ['atk', 'def', 'critRate', 'critMult', 'dmgBonus', 'dmgReduce', 'variance'].forEach(function (k) { $('#' + k).value = p[k]; });
    $('#const').value = p['const']; $('#formula').value = p.formula;
    runSim();
  }
  $('#preSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    Array.prototype.forEach.call(root.querySelectorAll('#preSeg button'), function (x) { x.classList.toggle('on', x === b); });
    loadPreset(b.dataset.p);
  });
  root.addEventListener('input', function (e) {
    if (['atk', 'def', 'critRate', 'critMult', 'dmgBonus', 'dmgReduce', 'const', 'variance', 'formula'].indexOf(e.target.id) >= 0) {
      Array.prototype.forEach.call(root.querySelectorAll('#preSeg button'), function (x) { x.classList.remove('on'); });
      runSim();
    }
  });
  $('#trials').addEventListener('change', function () {
    var v = getTrials(); $('#trials').value = String(v); runSim();
  });
  $('#bins').addEventListener('change', function () {
    var v = getBins(); $('#bins').value = String(v); runSim();
  });
  $('#trPresets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tr]'); if (!b) return;
    $('#trials').value = b.dataset.tr; runSim();
  });
  var varRun = GK.debounce(function () { runSim(); }, 260);
  $('#extraVars').addEventListener('input', function (e) {
    if (e.target.classList.contains('var-name')) {
      var ok = /^[A-Za-z_][A-Za-z0-9_]*$/.test(e.target.value.trim()) || !e.target.value.trim();
      e.target.style.borderColor = ok ? '' : 'var(--red)';
    }
    varRun();
  });
  $('#extraVars').addEventListener('click', function (e) {
    var b = e.target.closest('[data-vdel]'); if (!b) return;
    var row = b.closest('.var-row'); if (row) row.remove();
    runSim();
  });
  $('#addVar').onclick = function () { addVar(); };
  // 公式变量 / 函数点击插入
  $('#varChips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ins]'); if (!b) return;
    var inp = $('#formula'), ins = b.dataset.ins, st = inp.selectionStart == null ? inp.value.length : inp.selectionStart, en = inp.selectionEnd == null ? st : inp.selectionEnd;
    inp.value = inp.value.slice(0, st) + ins + inp.value.slice(en);
    var pos = st + ins.length; inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (err) {}
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  });
  // 其他数值输入也会改变结果
  ['hitRate', 'blockRate', 'blockReduce', 'critAdd', 'roundMode', 'seed', 'targetHp'].forEach(function (id) {
    var el = $('#' + id);
    if (!el) return;
    el.addEventListener(id === 'seed' ? 'input' : 'change', GK.debounce(function () { runSim(); }, 220));
    if (id !== 'seed') el.addEventListener('input', GK.debounce(function () { runSim(); }, 260));
  });
  // A/B 配装对比
  var snapA = null, snapB = null;
  var SNAP_IDS = ['atk', 'def', 'critRate', 'critMult', 'dmgBonus', 'dmgReduce', 'const', 'variance', 'hitRate', 'blockRate', 'blockReduce', 'critAdd', 'roundMode', 'seed', 'targetHp', 'formula', 'trials', 'bins'];
  function collectSnap() {
    var o = { vars: getVars() };
    SNAP_IDS.forEach(function (id) { o[id] = $('#' + id).value; });
    return o;
  }
  function applySnap(s) {
    if (!s) return;
    SNAP_IDS.forEach(function (id) { if (s[id] != null) $('#' + id).value = s[id]; });
    setVars(s.vars || []);
  }
  function syncAB() {
    $('#loadA').disabled = !snapA; $('#loadB').disabled = !snapB;
  }
  $('#saveA').onclick = function () { snapA = collectSnap(); syncAB(); GK.toast('已保存方案 A'); };
  $('#saveB').onclick = function () { snapB = collectSnap(); syncAB(); GK.toast('已保存方案 B'); };
  $('#loadA').onclick = function () { if (snapA) { applySnap(snapA); runSim(); GK.toast('已载入方案 A'); } };
  $('#loadB').onclick = function () { if (snapB) { applySnap(snapB); runSim(); GK.toast('已载入方案 B'); } };
  $('#cmpAB').onclick = function () {
    if (!snapA || !snapB) { GK.toast('请先保存方案 A 和方案 B', 'err'); return; }
    var keep = collectSnap();
    applySnap(snapA); runSim(); var A = cur ? { mean: cur.mean, ttk: cur.ttkMean, crit: cur.critRateAct, hit: cur.hitRateAct, base: cur.base, q50: cur.q50 } : null;
    applySnap(snapB); runSim(); var B = cur ? { mean: cur.mean, ttk: cur.ttkMean, crit: cur.critRateAct, hit: cur.hitRateAct, base: cur.base, q50: cur.q50 } : null;
    applySnap(keep); runSim();
    if (!A || !B) { $('#abOut').textContent = '对比失败：请检查两套方案的公式是否正确。'; $('#abOut').classList.add('err'); return; }
    $('#abOut').classList.remove('err');
    var diff = B.mean - A.mean, pct = A.mean ? diff / A.mean * 100 : 0;
    $('#abOut').textContent = '[A / B 配装对比]\n' +
      '  方案 A：基础伤害 ' + fmt(A.base) + ' · 期望伤害 ' + fmt(A.mean) + ' · 中位 ' + fmt(A.q50) + ' · 平均击杀 ' + (isFinite(A.ttk) ? GK.round(A.ttk, 2) + ' 刀' : '—') + ' · 暴击 ' + GK.round(A.crit * 100, 1) + '% · 命中 ' + GK.round(A.hit * 100, 1) + '%\n' +
      '  方案 B：基础伤害 ' + fmt(B.base) + ' · 期望伤害 ' + fmt(B.mean) + ' · 中位 ' + fmt(B.q50) + ' · 平均击杀 ' + (isFinite(B.ttk) ? GK.round(B.ttk, 2) + ' 刀' : '—') + ' · 暴击 ' + GK.round(B.crit * 100, 1) + '% · 命中 ' + GK.round(B.hit * 100, 1) + '%\n' +
      '  差值（B − A）：期望伤害 ' + (diff >= 0 ? '+' : '') + fmt(diff) + '（' + (pct >= 0 ? '+' : '') + GK.round(pct, 2) + '%）' + (isFinite(A.ttk) && isFinite(B.ttk) ? '，击杀次数 ' + (B.ttk - A.ttk >= 0 ? '+' : '') + GK.round(B.ttk - A.ttk, 2) + ' 刀' : '') + '\n' +
      '  结论：' + (diff > 0.001 ? '方案 B 输出更高' : diff < -0.001 ? '方案 A 输出更高' : '两套方案期望输出相同');
  };
  ctx.registerState({
    get: function () { return { vars: getVars(), snapA: snapA, snapB: snapB }; },
    set: function (s) {
      if (!s) return;
      setVars(s.vars || []); snapA = s.snapA || null; snapB = s.snapB || null; syncAB();
    }
  });
  $('#runBtn').onclick = function () { runSim(); if (cur) GK.toast('已模拟 ' + cur.N.toLocaleString() + ' 次，期望伤害 ' + fmt(cur.mean)); };
  ctx.onTheme(drawChart);
  runSim();
});