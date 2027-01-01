/* 经验 / 成长曲线可视化编辑器（PCHIP 单调插值） */
GK.registerTool('growth-curve', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">成长曲线 <small>EXP CURVE</small>
          <span class="ph-r"><span class="pill">拖动圆点编辑 · 双击空白新增</span></span>
        </div>
        <div class="tpanel-b">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
            <span class="hint" style="margin:0">按住控制点拖动可同时改等级与经验；双击空白按点击位置新增控制点；选中后可删除。</span>
            <span style="display:flex;gap:6px;align-items:center;flex:none">
              <div class="seg" id="viewSeg">
                <button data-v="step" class="on">单级经验</button>
                <button data-v="cum">累计经验</button>
              </div>
              <button class="btn xs ghost" id="autoFit">重置视图</button>
            </span>
          </div>
          <div id="cvWrap"><canvas id="cv" style="display:block;border-radius:6px"></canvas></div>
          <div class="hint" id="cvHint" style="margin-top:8px">单级经验模式：按住控制点拖动可同时改等级与经验；双击空白处按点击位置新增控制点；点击控制点后在右侧可删除。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">等级数值表 <small>LEVEL TABLE</small><span class="ph-r"><span class="pill" id="tblPill">—</span></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:360px;border:none;border-radius:0">
            <table class="tbl" id="lvTbl" style="min-width:1080px"><thead><tr><th style="width:54px">等级</th><th class="num">单级所需经验</th><th class="num">累计经验</th><th class="num">较上一级</th><th style="min-width:110px">占满级进度</th><th class="num">需击杀</th><th class="num">预计耗时</th><th class="num">累计占比</th><th class="num">HP</th><th class="num">ATK</th><th class="num">DEF</th><th style="min-width:130px">解锁</th></tr></thead><tbody id="lvBody"></tbody></table>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">基础设置 <small>SETTINGS</small></div>
        <div class="tpanel-b">
          <div class="rowf">
            <label class="f" style="flex:1;margin:0"><span>总等级 <em>2 ~ 999，可自己填</em></span><input type="number" id="maxLv" value="50" min="2" max="999" step="1"></label>
            <label class="f" style="flex:1;margin:0"><span>单级经验取整 <em>整数</em></span><input type="number" id="roundStep" value="1" min="1" step="1"></label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:center">
            <span class="mini-label" style="margin:0">曲线预设</span>
            <button class="btn xs ghost" data-pre="linear">线性</button>
            <button class="btn xs ghost" data-pre="gentle">平缓成长</button>
            <button class="btn xs ghost" data-pre="rpg">经典 RPG</button>
            <button class="btn xs ghost" data-pre="steep">指数爆发</button>
          </div>
          <div class="f" style="margin-top:10px"><span>生成方式</span>
            <div class="seg" id="genSeg"><button data-g="points" class="on">控制点插值</button><button data-g="formula">公式生成</button></div>
          </div>
          <div id="formulaWrap" style="display:none;margin-top:8px">
            <label class="f"><span>公式 <em>用 Lv 表示等级，可写 100*Lv^1.5，也支持三元分段 Lv&lt;=10?100*Lv:100*Lv^1.5</em></span>
              <textarea id="formula" class="code" rows="2" spellcheck="false">100 * Lv ^ 1.5</textarea></label>
            <div class="hint" id="formulaHint">支持 + - * / ^、括号、三元 ?: 与 sqrt / pow / log / exp / min / max / floor / ceil / round / abs。公式模式下控制点不参与计算，但会保留。</div>
          </div>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>每级至少比上一级多 X% <em>0 = 关闭</em></span><input type="number" id="minGrowth" value="0" min="0" step="any"></label>
            <label class="f"><span>单级经验封顶 <em>0 = 不封顶</em></span><input type="number" id="capExp" value="0" min="0" step="any"></label>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">每级属性与解锁 <small>LEVEL ATTRS</small></div>
        <div class="tpanel-b">
          <div class="hint" style="margin:0 0 8px">每级属性用公式填写，<b>Lv</b> 表示等级；支持 + - * / ^、括号与 sqrt / pow / log / min / max 等函数。</div>
          <div class="g3">
            <label class="f"><span>HP 公式</span><input type="text" id="hpFormula" class="mono" value="48 + 12 * Lv" spellcheck="false"></label>
            <label class="f"><span>攻击 ATK</span><input type="text" id="atkFormula" class="mono" value="4 + 2 * Lv" spellcheck="false"></label>
            <label class="f"><span>防御 DEF</span><input type="text" id="defFormula" class="mono" value="1 * Lv" spellcheck="false"></label>
          </div>
          <label class="f" style="margin-top:8px"><span>每级解锁内容 <em>每行一条：等级=内容，可留空</em></span><textarea id="unlockRules" class="code" rows="3" spellcheck="false" placeholder="5=解锁技能：重击&#10;10=解锁新区域：暗紫星">2=解锁技能槽
5=解锁锻造铺
10=解锁暗紫星</textarea></label>
          <div class="hint" id="attrHint" style="margin-top:6px">HP / ATK / DEF 和解锁内容会写进等级数值表，并随经验、击杀数、expPerKill 和公式一起导出 CSV / JSON。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">控制点 <small>CONTROL POINTS</small><span class="ph-r"><button class="btn xs" id="addPt">＋ 添加点</button></span></div>
        <div class="tpanel-b">
          <div id="ptList" style="max-height:230px;overflow:auto"></div>
          <div class="rowf" style="margin-top:8px">
            <button class="btn sm ghost" id="delPt" disabled>删除选中控制点</button>
            <span class="hint" id="ptHint">至少保留 2 个控制点</span>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">成长摘要与导出 <small>SUMMARY & EXPORT</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="sTotal">—</b><span>满级累计经验</span></div>
            <div class="stat"><b id="sAvg">—</b><span>平均每级经验</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="sMax">—</b><span>最高单级（等级）</span></div>
            <div class="stat"><b id="sGrowth">—</b><span>Lv1 → 满级 增长倍数</span></div>
          </div>
          <div class="g2" style="margin-top:10px">
            <label class="f"><span>单次击杀经验</span><input type="number" id="expPerKill" value="50" min="0.01" step="any"></label>
            <label class="f"><span>单次击杀耗时（秒）</span><input type="number" id="secPerKill" value="8" min="0.01" step="any"></label>
          </div>
          <div class="rowf" style="margin-top:12px">
            <button class="btn sm" id="cpCsv">复制 CSV</button>
            <button class="btn sm ghost" id="dlCsv">下载 .csv</button>
            <button class="btn sm ghost" id="cpJson">复制 JSON</button>
            <button class="btn sm ghost" id="dlJson">下载 .json</button>
            <button class="btn sm ghost" id="impJson">导入 JSON</button>
            <input type="file" id="impFile" accept=".json,application/json" hidden>
          </div>
          <div class="hint" id="monoNote" style="margin-top:10px"></div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var cv = $('#cv'), wrap = $('#cvWrap'), g = cv.getContext('2d');
  var PRESETS = {
    linear: { maxLv: 50, pts: [[1, 100], [50, 5000]] },
    gentle: { maxLv: 50, pts: [[1, 100], [10, 220], [25, 680], [40, 1600], [50, 2600]] },
    rpg: { maxLv: 50, pts: [[1, 100], [10, 350], [20, 1200], [35, 5200], [50, 20000]] },
    steep: { maxLv: 60, pts: [[1, 100], [10, 260], [25, 1100], [40, 5200], [60, 42000]] }
  };
  var pts = [], maxLv = 50, view = 'step', curve = [], cum = [], selected = null, G = null, drag = null;
  var genMode = 'points', formulaFn = null, formulaErr = '', tablePending = false;

  function compileFormula() {
    var src = $('#formula').value.trim();
    formulaFn = null; formulaErr = '';
    if (!src) { formulaErr = '公式为空'; return; }
    try {
      var js = src.replace(/\^/g, '**').replace(/\blv\b/gi, 'Lv');
      var fn = new Function('Lv', 'with (Math) { return (' + js + '); }');
      var test = fn(10);
      if (!isFinite(test)) { formulaErr = '公式在 Lv=10 时结果不是有效数字'; return; }
      formulaFn = function (x) { try { var v = fn(x); return isFinite(v) ? Math.max(0, v) : 0; } catch (e) { return 0; } };
    } catch (e) { formulaErr = '公式语法错误：' + (e.message || e); }
  }
  function activeSorted() { return pts.filter(function (p) { return p.level <= maxLv; }).sort(function (a, b) { return a.level - b.level; }); }
  function growthPct() { return Math.max(0, parseFloat($('#minGrowth').value) || 0); }
  function capExp() { return Math.max(0, parseFloat($('#capExp').value) || 0); }
  function pacing() {
    return { perKill: Math.max(0.01, parseFloat($('#expPerKill').value) || 50), sec: Math.max(0.01, parseFloat($('#secPerKill').value) || 8) };
  }
  function attrFns() {
    function one(id, def) {
      var src = String(($(id) && $(id).value) || '').trim();
      if (!src) return { fn: function () { return 0; }, err: '公式为空' };
      try {
        var js = src.replace(/\^/g, '**').replace(/\blv\b/gi, 'Lv');
        var fn = new Function('Lv', 'with (Math) { return (' + js + '); }');
        var t = fn(10); if (!isFinite(t)) return { fn: function () { return 0; }, err: 'Lv=10 时结果不是有效数字' };
        return { fn: function (x) { try { var v = fn(x); return isFinite(v) ? Math.max(0, v) : 0; } catch (e) { return 0; } }, err: '' };
      } catch (e) { return { fn: function () { return 0; }, err: e.message || String(e) }; }
    }
    return { hp: one('#hpFormula'), atk: one('#atkFormula'), def: one('#defFormula') };
  }
  function parseUnlock() {
    var map = {};
    String(($('#unlockRules') && $('#unlockRules').value) || '').split(/\r?\n/).forEach(function (ln) {
      var m = /^\s*(\d+)\s*[=:：\-—,，\s]+\s*(.+?)\s*$/.exec(ln);
      if (m) map[+m[1]] = m[2];
    });
    return map;
  }
  function fmtAttr(v) { var r = Math.round((+v || 0) * 100) / 100; return String(r); }
  function attrAt(fns, lv) { return { hp: fmtAttr(fns.hp.fn(lv)), atk: fmtAttr(fns.atk.fn(lv)), def: fmtAttr(fns.def.fn(lv)) }; }
  function curveFormulaLabel() { return genMode === 'formula' ? ($('#formula').value.trim().replace(/[\r\n]+/g, ' ') || '（空公式）') : 'PCHIP 控制点插值'; }

  function setGenMode(m) {
    genMode = m === 'formula' ? 'formula' : 'points';
    Array.prototype.forEach.call(root.querySelectorAll('#genSeg button'), function (x) { x.classList.toggle('on', x.dataset.g === genMode); });
    $('#formulaWrap').style.display = genMode === 'formula' ? '' : 'none';
    if (genMode === 'formula') compileFormula();
  }
  function loadPreset(name) {
    var p = PRESETS[name];
    maxLv = p.maxLv; $('#maxLv').value = maxLv;
    pts = p.pts.map(function (a) { return { level: a[0], exp: a[1] }; });
    selected = null; setGenMode('points'); renderAll();
  }
  function sorted() { return pts.slice().sort(function (a, b) { return a.level - b.level; }); }
  function roundStep() { return Math.max(1, Math.round(parseFloat($('#roundStep').value) || 1)); }
  function snap(v) { var rs = roundStep(); return Math.max(0, Math.round(v / rs) * rs); }
  function clampLevel(l) { l = Math.round(l); return Math.max(1, Math.min(maxLv, l)); }

  // ---- PCHIP 单调三次插值 ----
  function buildSlopes(s) {
    var n = s.length, h = [], d = [], m = new Array(n).fill(0);
    for (var i = 0; i < n - 1; i++) { h[i] = s[i + 1].level - s[i].level; d[i] = (s[i + 1].exp - s[i].exp) / h[i]; }
    if (n === 2) { m[0] = d[0]; m[1] = d[0]; return { h: h, d: d, m: m }; }
    for (var k = 1; k < n - 1; k++) {
      if (d[k - 1] * d[k] <= 0) m[k] = 0;
      else { var w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1]; m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k]); }
    }
    function endSlope(h0, h1, d0, d1) {
      var t = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
      if (t * d0 <= 0) return 0;
      if (d0 * d1 <= 0 && Math.abs(t) > 3 * Math.abs(d0)) return 3 * d0;
      return t;
    }
    m[0] = endSlope(h[0], h[1], d[0], d[1]);
    m[n - 1] = endSlope(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
    return { h: h, d: d, m: m };
  }
  function evalCurve(x) {
    if (genMode === 'formula') { return formulaFn ? Math.max(0, formulaFn(x)) : 0; }
    var s = activeSorted(); if (!s.length) return 0;
    if (s.length === 1) return Math.max(0, s[0].exp);
    if (x <= s[0].level) return Math.max(0, s[0].exp);
    if (x >= s[s.length - 1].level) return Math.max(0, s[s.length - 1].exp);
    var sl = curve._slopes || (curve._slopes = buildSlopes(s));
    for (var i = 0; i < s.length - 1; i++) {
      if (x >= s[i].level && x <= s[i + 1].level) {
        var h = sl.h[i], t = (x - s[i].level) / h;
        var t2 = t * t, t3 = t2 * t;
        var v = (2 * t3 - 3 * t2 + 1) * s[i].exp + (t3 - 2 * t2 + t) * h * sl.m[i] + (-2 * t3 + 3 * t2) * s[i + 1].exp + (t3 - t2) * h * sl.m[i + 1];
        return Math.max(0, v);
      }
    }
    return Math.max(0, s[s.length - 1].exp);
  }

  function computeCurve() {
    curve = []; cum = [];
    curve._slopes = null;
    if (genMode === 'formula') compileFormula();
    var acc = 0, s = activeSorted();
    var sl = null;
    if (genMode !== 'formula' && s.length >= 2) sl = buildSlopes(s);
    curve._slopes = sl;
    var gp = growthPct() / 100, cap = capExp(), prev = 0;
    for (var lv = 1; lv <= maxLv; lv++) {
      var v = snap(evalCurve(lv));
      if (cap > 0 && v > cap) v = snap(cap);
      if (lv > 1 && gp > 0) { var minV = prev * (1 + gp); if (v + 1e-9 < minV) v = Math.max(v, Math.ceil(minV / roundStep()) * roundStep()); }
      curve.push(v); acc += v; prev = v; cum.push(acc);
    }
    return { s: s, total: acc };
  }

  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }
  function fmtShort(v) {
    if (v >= 1e8) return (Math.round(v / 1e6) / 100).toFixed(2) + '亿';
    if (v >= 1e4) return (Math.round(v / 100) / 100).toFixed(2) + '万';
    if (v >= 1000) return (Math.round(v / 10) / 10).toFixed(1) + 'k';
    return String(Math.round(v * 100) / 100);
  }
  function fmtInt(v) { return Math.round(v).toLocaleString('en-US'); }

  function chartGeom() {
    var W = Math.max(320, wrap.clientWidth || 560), H = 370;
    return { W: W, H: H, mL: 58, mR: 20, mT: 22, mB: 36 };
  }
  function pointPos(pt, yMax) {
    var x = G.mL + (pt.level - 1) / Math.max(1, maxLv - 1) * G.pw;
    var val = view === 'cum' ? (cum[Math.min(maxLv, Math.max(1, Math.round(pt.level))) - 1] || 0) : pt.exp;
    var y = G.mT + G.ph - val / yMax * G.ph;
    return { x: x, y: y, val: val };
  }

  function renderAll() {
    var info = computeCurve();
    renderCanvas();
    renderPoints();
    renderTable();
    renderSummary(info);
  }
  function renderViz() {
    var info = computeCurve();
    renderCanvas();
    renderTable();
    renderSummary(info);
    $('#delPt').disabled = !selected || pts.length <= 2;
  }

  function renderCanvas() {
    var gm = chartGeom(), W = gm.W, H = gm.H;
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    G = { mL: gm.mL, mT: gm.mT, pw: W - gm.mL - gm.mR, ph: H - gm.mT - gm.mB, W: W, H: H };
    var bg = cssVar('--panel2'), line = cssVar('--line'), line2 = cssVar('--line2'), dim = cssVar('--dim'), sub = cssVar('--sub'), accent = cssVar('--accent'), accentD = cssVar('--accent-d'), accentS = cssVar('--accent-s'), text = cssVar('--text');
    g.clearRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var vals = view === 'cum' ? cum : curve;
    var yMax = Math.max(1, (vals[vals.length - 1] || 1) * (view === 'cum' ? 1.06 : 1.14));
    if (drag && drag.yMax) yMax = drag.yMax;
    G.yMax = yMax;
    // 横向网格
    g.font = '10px ui-monospace,monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (var t = 0; t <= 5; t++) {
      var vv = yMax * t / 5, yy = G.mT + G.ph - G.ph * t / 5;
      g.strokeStyle = t === 0 ? line2 : line; g.lineWidth = 1;
      g.beginPath(); g.moveTo(G.mL, Math.round(yy) + .5); g.lineTo(G.mL + G.pw, Math.round(yy) + .5); g.stroke();
      g.fillStyle = dim; g.fillText(t === 0 ? '0' : fmtShort(vv), G.mL - 7, yy);
    }
    // 纵向网格 & x 轴刻度
    var xticks = [], xStep = Math.max(1, Math.round((maxLv - 1) / 5));
    for (var q = 1; q <= maxLv; q += xStep) xticks.push(q);
    if (xticks[xticks.length - 1] !== maxLv) {
      if (maxLv - xticks[xticks.length - 1] < xStep * 0.45 && xticks.length > 1) xticks.pop();
      xticks.push(maxLv);
    }
    g.textAlign = 'center'; g.textBaseline = 'top';
    xticks.forEach(function (lv) {
      var xx = G.mL + (lv - 1) / Math.max(1, maxLv - 1) * G.pw;
      g.strokeStyle = line; g.beginPath(); g.moveTo(Math.round(xx) + .5, G.mT); g.lineTo(Math.round(xx) + .5, G.mT + G.ph); g.stroke();
      g.fillStyle = dim; g.fillText('Lv' + lv, xx, G.mT + G.ph + 8);
    });
    // 曲线（用平滑采样，每级 4 个采样点）
    var N = Math.max(2, maxLv * 4), first = true, accAt = [];
    // 累计数组按小数等级近似：直接从逐级累计数组取整数点即可；为了平滑用逐级值绘制
    g.beginPath();
    if (view === 'cum') {
      for (var lv = 1; lv <= maxLv; lv++) {
        var px = G.mL + (lv - 1) / Math.max(1, maxLv - 1) * G.pw, py = G.mT + G.ph - cum[lv - 1] / yMax * G.ph;
        if (lv === 1) g.moveTo(px, py); else g.lineTo(px, py);
      }
    } else {
      for (var i2 = 0; i2 <= N; i2++) {
        var lvF = 1 + (maxLv - 1) * i2 / N, v2 = snap(evalCurve(lvF));
        var px2 = G.mL + (lvF - 1) / Math.max(1, maxLv - 1) * G.pw, py2 = G.mT + G.ph - v2 / yMax * G.ph;
        if (i2 === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
      }
    }
    // 面积填充
    var lastX = G.mL + G.pw, baseY = G.mT + G.ph;
    g.lineTo(lastX, baseY); g.lineTo(G.mL, baseY); g.closePath();
    var grad = g.createLinearGradient(0, G.mT, 0, baseY);
    grad.addColorStop(0, 'rgba(242,97,26,.20)'); grad.addColorStop(1, 'rgba(242,97,26,.01)');
    g.fillStyle = grad; g.fill();
    // 曲线描边
    g.beginPath();
    if (view === 'cum') {
      for (var l3 = 1; l3 <= maxLv; l3++) { var x3 = G.mL + (l3 - 1) / Math.max(1, maxLv - 1) * G.pw, y3 = G.mT + G.ph - cum[l3 - 1] / yMax * G.ph; l3 === 1 ? g.moveTo(x3, y3) : g.lineTo(x3, y3); }
    } else {
      for (var i3 = 0; i3 <= N; i3++) { var lf = 1 + (maxLv - 1) * i3 / N, v3 = snap(evalCurve(lf)); var x4 = G.mL + (lf - 1) / Math.max(1, maxLv - 1) * G.pw, y4 = G.mT + G.ph - v3 / yMax * G.ph; i3 === 0 ? g.moveTo(x4, y4) : g.lineTo(x4, y4); }
    }
    g.strokeStyle = accent; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke();
    // 控制点
    var sp = genMode === 'formula' ? [] : activeSorted();
    if (view === 'step') {
      sp.forEach(function (pt) {
        var pp = pointPos(pt, yMax);
        g.beginPath(); g.arc(pp.x, pp.y, selected === pt ? 7 : 5.5, 0, Math.PI * 2);
        g.fillStyle = selected === pt ? accent : cssVar('--card'); g.fill();
        g.strokeStyle = accent; g.lineWidth = 2.4; g.stroke();
        // 标值
        g.font = '10px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'bottom';
        var lbl = 'Lv' + pt.level + ' · ' + fmtShort(pt.exp);
        var tw = g.measureText(lbl).width + 8;
        var lx = Math.max(G.mL + tw / 2, Math.min(G.mL + G.pw - tw / 2, pp.x));
        var ly = pp.y - 10 < G.mT + 12 ? pp.y + 26 : pp.y - 10;
        g.fillStyle = selected === pt ? accentD : sub;
        g.fillText(lbl, lx, ly + (selected === pt ? -2 : 0));
      });
    } else {
      // 累计模式：仅显示标记点
      sp.forEach(function (pt) {
        var pp = pointPos(pt, yMax);
        g.beginPath(); g.arc(pp.x, pp.y, 4.5, 0, Math.PI * 2);
        g.fillStyle = cssVar('--card'); g.fill(); g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
      });
    }
    // 光标提示
    if (drag && drag.mode === 'new') {
      // 无
    }
  }

  function renderPoints() {
    var sp = sorted();
    var h = '';
    sp.forEach(function (pt) {
      var out = pt.level > maxLv;
      h += '<div class="gc-pt' + (selected === pt ? ' sel' : '') + '" data-idx="' + pts.indexOf(pt) + '"' + (out ? ' style="opacity:.55"' : '') + '>' +
        '<label>Lv</label><input type="number" data-k="level" min="1" max="999" step="1" value="' + pt.level + '" style="width:58px">' +
        '<label>经验</label><input type="number" data-k="exp" min="0" step="' + roundStep() + '" value="' + pt.exp + '" style="flex:1">' +
        (out ? '<span class="pill" style="font-size:9px" title="超过总等级上限，不参与计算；调高总等级会自动恢复">超出上限</span>' : '') +
        '<button class="btn xs ghost" data-k="del" title="删除此控制点">×</button></div>';
    });
    if (genMode === 'formula') h = '<div class="hint" style="padding:6px 2px">当前为公式生成模式，控制点仅保留备用；切回「控制点插值」后继续编辑。</div>' + h;
    $('#ptList').innerHTML = h;
    var delBtn = $('#delPt'); delBtn.disabled = !selected || pts.length <= 2;
  }

  function renderTable() {
    var h = '', total = cum[cum.length - 1] || 1, pac = pacing(), fns = attrFns(), unlock = parseUnlock();
    var activeSet = {};
    if (genMode !== 'formula') activeSorted().forEach(function (p) { activeSet[p.level] = 1; });
    for (var lv = 1; lv <= maxLv; lv++) {
      var v = curve[lv - 1], c = cum[lv - 1];
      var prev = lv > 1 ? curve[lv - 2] : 0;
      var ratio = prev > 0 ? (v - prev) / prev * 100 : 0;
      var pct = c / total * 100;
      var isCp = !!activeSet[lv];
      var kills = Math.ceil(v / pac.perKill);
      var mins = kills * pac.sec / 60;
      var timeTxt = mins >= 60 ? GK.round(mins / 60, 2) + ' h' : (mins < 1 ? GK.round(kills * pac.sec, 1) + ' s' : GK.round(mins, 1) + ' min');
      var at = attrAt(fns, lv), ul = unlock[lv] || '—';
      h += '<tr' + (isCp ? ' class="selrow"' : '') + '><td><b>Lv ' + lv + '</b>' + (isCp ? ' <span class="pill acc" style="font-size:9px;padding:0 4px">控</span>' : '') + '</td>' +
        '<td class="num"><b>' + fmtInt(v) + '</b></td><td class="num">' + fmtInt(c) + '</td>' +
        '<td class="num">' + (lv === 1 ? '—' : '<span class="' + (ratio > 0 ? 'delta-up' : ratio < 0 ? 'delta-down' : 'muted') + '">' + (ratio >= 0 ? '+' : '') + GK.round(ratio, 1) + '%</span>') + '</td>' +
        '<td><div style="display:flex;align-items:center;gap:6px"><div style="flex:1;height:6px;border-radius:3px;background:var(--panel2);border:1px solid var(--line);overflow:hidden"><div style="height:100%;width:' + pct.toFixed(2) + '%;background:var(--accent);opacity:.85"></div></div><span class="hint" style="font-family:var(--mono);font-size:10px;width:38px;text-align:right">' + pct.toFixed(1) + '%</span></div></td>' +
        '<td class="num">' + kills.toLocaleString() + '</td><td class="num">' + timeTxt + '</td><td class="num">' + pct.toFixed(1) + '%</td>' +
        '<td class="num">' + at.hp + '</td><td class="num">' + at.atk + '</td><td class="num">' + at.def + '</td>' +
        '<td style="white-space:normal;max-width:170px;font-size:11.5px" title="' + escHtml(unlock[lv] || '') + '">' + escHtml(ul) + '</td></tr>';
    }
    $('#lvBody').innerHTML = h;
    $('#tblPill').textContent = maxLv + ' 级 · 取整步长 ' + roundStep() + (genMode === 'formula' ? ' · 公式' : '');
    var ah = $('#attrHint'); if (ah) {
      var errs = [];
      if (fns.hp.err) errs.push('HP：' + fns.hp.err); if (fns.atk.err) errs.push('ATK：' + fns.atk.err); if (fns.def.err) errs.push('DEF：' + fns.def.err);
      if (errs.length) { ah.innerHTML = '<span style="color:var(--red)">属性公式有误（按 0 计算）：' + escHtml(errs.join('；')) + '</span>'; }
      else ah.textContent = '已生成 HP / ATK / DEF 列；HP = ' + $('#hpFormula').value.trim() + '，ATK = ' + $('#atkFormula').value.trim() + '，DEF = ' + $('#defFormula').value.trim() + '；解锁 ' + Object.keys(unlock).length + ' 条。';
    }
  }

  function renderSummary(info) {
    var total = info.total, avg = total / maxLv;
    var mi = 0; for (var i = 1; i < maxLv; i++) if (curve[i] > curve[mi]) mi = i;
    $('#sTotal').textContent = fmtInt(total);
    $('#sAvg').textContent = fmtInt(avg);
    $('#sMax').textContent = fmtInt(curve[mi]) + '（Lv' + (mi + 1) + '）';
    $('#sGrowth').textContent = curve[0] > 0 ? GK.round(curve[maxLv - 1] / curve[0], 2) + '×' : '—';
    // 单调性检查
    var bad = 0; for (var k = 1; k < maxLv; k++) if (curve[k] < curve[k - 1] - 1e-9) bad++;
    var anyCpNotInt = pts.some(function (p) { return p.exp % roundStep() !== 0; });
    var notes = [];
    if (genMode === 'formula') {
      if (formulaErr) notes.push('<span style="color:var(--red)">公式错误：' + escHtml(formulaErr) + '（当前按 0 计算）</span>');
      else notes.push('生成方式：公式 ' + escHtml($('#formula').value.trim()) + '（每条曲线按 Lv 代入后取整）。');
    }
    notes.push(bad ? '<span style="color:var(--red)">注意：有 ' + bad + ' 处后一级经验低于前一级（控制点设置非递增所致），已用单调三次插值尽量减少回落，建议调整控制点。</span>' : '曲线单调：每一级所需经验都不低于上一级。');
    if (anyCpNotInt && genMode !== 'formula') notes.push('部分控制点经验不是取整步长的整数倍，曲线数值会按步长 ' + roundStep() + ' 取整。');
    if (growthPct() > 0) notes.push('已启用约束：每级至少比上一级多 ' + GK.round(growthPct(), 2) + '%。');
    if (capExp() > 0) notes.push('单级经验封顶 ' + fmtInt(capExp()) + '。');
    notes.push('成长曲线公式列：' + escHtml(curveFormulaLabel()) + '；单次击杀经验 expPerKill = ' + pacing().perKill + '。');
    notes.push(genMode === 'formula' ? '公式模式不会改动控制点；切回「控制点插值」即可继续拖动编辑。' : '插值方式：PCHIP 保形分段三次 Hermite，不会在控制点之间产生过冲。');
    var outCnt = pts.filter(function (p) { return p.level > maxLv; }).length;
    if (outCnt) notes.push('<span style="color:var(--amber,#c98a1b)">有 ' + outCnt + ' 个控制点超出当前总等级 ' + maxLv + '，已原样保留但不参与计算；调高总等级会自动恢复。</span>');
    $('#monoNote').innerHTML = notes.join('<br>');
    $('#cvHint').textContent = genMode === 'formula' ? '当前为公式生成模式（只读预览）：切回「控制点插值」后可拖动圆点。' : (view === 'cum' ? '当前为“累计经验”视图（只读）：切回“单级经验”即可拖动控制点。' : '单级经验模式：按住控制点拖动可同时改等级与经验；双击空白处按点击位置新增控制点；点击控制点后在右侧可删除。');
    $('#delPt').disabled = !selected || pts.length <= 2;
  }
  function escHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  // ---- 画布交互 ----
  function evPos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hitPoint(mx, my) {
    var yMax = G.yMax, best = null, bestD = 14;
    sorted().forEach(function (pt) {
      var pp = pointPos(pt, yMax), d = Math.hypot(pp.x - mx, pp.y - my);
      if (d < bestD) { bestD = d; best = pt; }
    });
    return best;
  }
  cv.addEventListener('pointerdown', function (e) {
    if (genMode === 'formula') { GK.toast('公式生成模式下为只读预览，请先切回「控制点插值」', 'err'); return; }
    if (view !== 'step') { GK.toast('累计视图为只读，请切回“单级经验”后再拖动', 'err'); return; }
    var m = evPos(e), hit = hitPoint(m.x, m.y);
    if (hit) {
      selected = hit;
      drag = { pt: hit, yMax: G.yMax, ox: m.x, oy: m.y, moved: false };
      if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { } }
      renderCanvas(); renderPoints();
    } else {
      selected = null; renderCanvas(); renderPoints();
    }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || !drag.pt) return;
    var m = evPos(e), pt = drag.pt;
    if (ctx.touchState) { if (!drag.touched) { drag.touched = true; ctx.touchState(); } else ctx.touchState(true); }
    drag.moved = true;
    // 新等级（只能落在相邻控制点之间）
    var nlv = clampLevel(1 + (m.x - G.mL) / G.pw * (maxLv - 1));
    var sp = activeSorted(), idx = sp.indexOf(pt), lo = 1, hi = maxLv;
    if (idx > 0) lo = sp[idx - 1].level + 1;
    if (idx < sp.length - 1) hi = sp[idx + 1].level - 1;
    if (lo <= hi) pt.level = Math.max(lo, Math.min(hi, nlv));
    // 新经验
    var v = (G.mT + G.ph - m.y) / G.ph * drag.yMax;
    pt.exp = snap(Math.max(0, v));
    // 拖动过程中只重绘画布 / 控制点 / 摘要，表格按帧节流，避免高等级卡顿
    var info = computeCurve();
    renderCanvas(); renderPoints(); renderSummary(info);
    if (!tablePending) { tablePending = true; requestAnimationFrame(function () { tablePending = false; renderTable(); }); }
  });
  function endDrag() {
    if (drag && drag.moved) { if (ctx.touchState) ctx.touchState(true); renderAll(); }
    drag = null;
  }
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('dblclick', function (e) {
    if (genMode === 'formula') { GK.toast('公式生成模式下请先切回「控制点插值」', 'err'); return; }
    if (view !== 'step') { GK.toast('累计视图为只读，请先切回“单级经验”', 'err'); return; }
    var m = evPos(e);
    if (m.x < G.mL || m.x > G.mL + G.pw || m.y < G.mT - 8 || m.y > G.mT + G.ph) return;
    var lv = clampLevel(1 + (m.x - G.mL) / G.pw * (maxLv - 1));
    if (pts.some(function (p) { return p.level === lv; })) { GK.toast('等级 Lv' + lv + ' 已有控制点，直接拖动它即可', 'err'); return; }
    if (pts.length >= 200) { GK.toast('控制点最多 200 个', 'err'); return; }
    var ex = snap(Math.max(0, (G.mT + G.ph - m.y) / G.ph * G.yMax));
    var np = { level: lv, exp: ex };
    if (ctx.touchState) ctx.touchState();
    pts.push(np); selected = np;
    renderAll();
  });

  root.addEventListener('input', function (e) {
    if (e.target.id === 'maxLv') {
      var v = Math.max(2, Math.min(999, Math.round(parseFloat(e.target.value) || 50)));
      if (v === maxLv) return;
      maxLv = v;
      // 超范围控制点原样保留（不静默截断 / 合并），只是暂不参与计算
      var act = activeSorted();
      if (act.length < 2) {
        var base = act[0] || { exp: 100 };
        if (!act.length) pts.push({ level: 1, exp: 100 });
        if (!pts.some(function (p) { return p.level === maxLv; })) pts.push({ level: maxLv, exp: Math.max(base.exp, 100) });
      }
      var out = pts.filter(function (p) { return p.level > maxLv; }).length;
      if (out) GK.toast('有 ' + out + ' 个控制点超过新上限，已保留但不参与计算（调高上限会恢复）');
      renderAll(); return;
    }
    if (e.target.id === 'roundStep' || e.target.id === 'formula' || e.target.id === 'minGrowth' || e.target.id === 'capExp' || e.target.id === 'hpFormula' || e.target.id === 'atkFormula' || e.target.id === 'defFormula') { renderAll(); return; }
    if (e.target.id === 'expPerKill' || e.target.id === 'secPerKill' || e.target.id === 'unlockRules') { renderTable(); return; }
    if (e.target.closest('#ptList')) {
      var row = e.target.closest('.gc-pt'); if (!row) return;
      var pt = pts[+row.dataset.idx]; if (!pt) return;
      var k = e.target.dataset.k;
      if (k === 'level') {
        var nl = clampLevel(parseFloat(e.target.value) || pt.level);
        if (pts.some(function (p) { return p !== pt && p.level === nl; })) { GK.toast('等级 Lv' + nl + ' 已存在控制点', 'err'); e.target.value = pt.level; return; }
        pt.level = nl;
      } else if (k === 'exp') {
        pt.exp = Math.max(0, Math.round(parseFloat(e.target.value) || 0));
      }
      renderViz();
    }
  });
  $('#ptList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k="del"]'); if (b) { deletePoint(pts[+b.closest('.gc-pt').dataset.idx]); return; }
    var row = e.target.closest('.gc-pt');
    if (row) { selected = pts[+row.dataset.idx]; renderAll(); }
  });
  function deletePoint(pt) {
    if (!pt) return;
    if (pts.length <= 2) { GK.toast('至少保留 2 个控制点', 'err'); return; }
    if (ctx.touchState) ctx.touchState();
    pts = pts.filter(function (p) { return p !== pt; });
    if (selected === pt) selected = null;
    renderAll();
  }
  $('#delPt').onclick = function () { deletePoint(selected); };
  $('#addPt').onclick = function () {
    if (pts.length >= 200) { GK.toast('控制点最多 200 个', 'err'); return; }
    var sp = sorted(), bestGap = 0, bestLv = 0;
    for (var i = 0; i < sp.length - 1; i++) {
      var gap = sp[i + 1].level - sp[i].level;
      if (gap > bestGap) { bestGap = gap; bestLv = sp[i].level + Math.floor(gap / 2); }
    }
    if (bestGap < 2) { GK.toast('控制点之间的等级间隔已没有空位', 'err'); return; }
    var np = { level: bestLv, exp: snap(evalCurve(bestLv)) };
    if (ctx.touchState) ctx.touchState();
    pts.push(np); selected = np; renderAll();
    GK.toast('已在 Lv' + bestLv + ' 新增控制点（位于当前曲线上）');
  };
  $('#viewSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-v]'); if (!b) return;
    if (view !== b.dataset.v && ctx.touchState) ctx.touchState();
    view = b.dataset.v;
    Array.prototype.forEach.call(root.querySelectorAll('#viewSeg button'), function (x) { x.classList.toggle('on', x === b); });
    selected = null; drag = null; renderAll();
  });
  $('#autoFit').onclick = function () { renderCanvas(); };
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pre]'); if (!b) return;
    if (ctx.touchState) ctx.touchState();
    loadPreset(b.dataset.pre); GK.toast('已载入预设：' + b.textContent);
  });

  $('#genSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-g]'); if (!b) return;
    if (genMode !== b.dataset.g && ctx.touchState) ctx.touchState();
    setGenMode(b.dataset.g); renderAll();
    if (genMode === 'formula' && formulaErr) GK.toast(formulaErr, 'err');
  });
  $('#impJson').onclick = function () { $('#impFile').click(); };
  $('#impFile').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    GK.readFile(f, 'text').then(function (txt) {
      try {
        var o = JSON.parse(txt);
        var cp = o.controlPoints || o.points || o.pts || [];
        if (!Array.isArray(cp) || cp.length < 1) throw new Error('缺少 controlPoints 控制点数组');
        if (ctx.touchState) ctx.touchState();
        pts = cp.map(function (p) {
          if (Array.isArray(p)) return { level: Math.max(1, Math.round(p[0])), exp: Math.max(0, +p[1] || 0) };
          return { level: Math.max(1, Math.round(+p.level || 1)), exp: Math.max(0, +p.exp || 0) };
        });
        maxLv = Math.max(2, Math.min(999, Math.round(+o.maxLevel || +o.maxLv || 50)));
        $('#maxLv').value = maxLv;
        if (o.roundStep) $('#roundStep').value = o.roundStep;
        if (o.formula) $('#formula').value = o.formula;
        if (o.minGrowth != null) $('#minGrowth').value = o.minGrowth;
        if (o.capExp != null) $('#capExp').value = o.capExp;
        if (o.expPerKill != null) $('#expPerKill').value = o.expPerKill;
        if (o.secPerKill != null) $('#secPerKill').value = o.secPerKill;
        var attrs = o.attributes || o.attrs || {};
        if (attrs.hp || o.hpFormula) $('#hpFormula').value = attrs.hp || o.hpFormula;
        if (attrs.atk || o.atkFormula) $('#atkFormula').value = attrs.atk || o.atkFormula;
        if (attrs.def || o.defFormula) $('#defFormula').value = attrs.def || o.defFormula;
        if (o.unlockByLevel && typeof o.unlockByLevel === 'object') {
          $('#unlockRules').value = Object.keys(o.unlockByLevel).sort(function (a, b) { return +a - +b; }).map(function (k) { return k + '=' + o.unlockByLevel[k]; }).join('\n');
        } else if (typeof o.unlockRules === 'string') $('#unlockRules').value = o.unlockRules;
        setGenMode(o.mode === 'formula' ? 'formula' : 'points');
        selected = null; renderAll();
        GK.toast('已导入 JSON 配置：' + pts.length + ' 个控制点 · ' + maxLv + ' 级');
      } catch (err) { GK.toast('导入失败：' + (err.message || err), 'err'); }
    });
    e.target.value = '';
  });
  function csvStr() {
    var pac = pacing(), fns = attrFns(), unlock = parseUnlock(), formula = curveFormulaLabel();
    var rows = [['level', 'exp_step', 'exp_total', 'kills', 'seconds', 'cum_share_pct', 'expPerKill', 'formula', 'hp', 'atk', 'def', 'unlock']];
    for (var lv = 1; lv <= maxLv; lv++) {
      var kills = Math.ceil(curve[lv - 1] / pac.perKill), at = attrAt(fns, lv);
      rows.push([lv, curve[lv - 1], cum[lv - 1], kills, (kills * pac.sec).toFixed(1), (cum[lv - 1] / Math.max(1, cum[cum.length - 1]) * 100).toFixed(2), pac.perKill, formula, at.hp, at.atk, at.def, unlock[lv] || '']);
    }
    return GK.csvEncode(rows);
  }
  function jsonStr() {
    var table = [], pac = pacing(), fns = attrFns(), unlock = parseUnlock();
    for (var lv = 1; lv <= maxLv; lv++) {
      var kills = Math.ceil(curve[lv - 1] / pac.perKill), at = attrAt(fns, lv);
      table.push({ level: lv, exp: curve[lv - 1], total: cum[lv - 1], kills: kills, seconds: Math.round(kills * pac.sec * 10) / 10, hp: +at.hp, atk: +at.atk, def: +at.def, unlock: unlock[lv] || '' });
    }
    return JSON.stringify({
      maxLevel: maxLv, roundStep: roundStep(), mode: genMode, formula: $('#formula').value, curveFormula: curveFormulaLabel(),
      minGrowth: growthPct(), capExp: capExp(), expPerKill: pac.perKill, secPerKill: pac.sec,
      attributes: { hp: $('#hpFormula').value.trim(), atk: $('#atkFormula').value.trim(), def: $('#defFormula').value.trim() },
      unlockByLevel: unlock, unlockRules: $('#unlockRules').value,
      interpolate: 'pchip', controlPoints: sorted().map(function (p) { return { level: p.level, exp: p.exp }; }), levels: table
    }, null, 2);
  }
  $('#cpCsv').onclick = function () { GK.copy(csvStr()); };
  $('#dlCsv').onclick = function () { GK.download('growth_curve.csv', '\uFEFF' + csvStr() + '\n', 'text/csv;charset=utf-8'); };
  $('#cpJson').onclick = function () { GK.copy(jsonStr()); };
  $('#dlJson').onclick = function () { GK.download('growth_curve.json', jsonStr(), 'application/json'); };
  ctx.onTheme(function () { renderCanvas(); });

  ctx.registerState({
    get: function () {
      return {
        pts: pts.map(function (p) { return { level: p.level, exp: p.exp }; }),
        maxLv: maxLv,
        view: view,
        genMode: genMode
      };
    },
    set: function (st) {
      if (!st || typeof st !== 'object') return;
      if (Array.isArray(st.pts) && st.pts.length >= 2) {
        pts = st.pts.map(function (p) {
          if (Array.isArray(p)) return { level: Math.max(1, Math.round(+p[0] || 1)), exp: Math.max(0, +p[1] || 0) };
          return { level: Math.max(1, Math.round(+p.level || 1)), exp: Math.max(0, +p.exp || 0) };
        });
      }
      if (st.maxLv != null) { maxLv = Math.max(2, Math.min(999, Math.round(+st.maxLv || 50))); $('#maxLv').value = maxLv; }
      if (st.view === 'cum' || st.view === 'step') {
        view = st.view;
        Array.prototype.forEach.call(root.querySelectorAll('#viewSeg button'), function (x) { x.classList.toggle('on', x.dataset.v === view); });
      }
      setGenMode(st.genMode === 'formula' ? 'formula' : 'points');
      selected = null; drag = null; renderAll();
    }
  });

  loadPreset('rpg');
});