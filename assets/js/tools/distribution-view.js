/* 概率分布查看器 v2：连续 + 离散 + 自定义权重 + 随机种子 + CDF 查询 + 导出 + 图表悬停读数 */
GK.registerTool('distribution-view', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">分布与参数 <small>DISTRIBUTION</small><span class="ph-r"><span class="pill" id="pMeta">—</span></span></div>
    <div class="tpanel-b">
      <div class="f"><span>分布类型</span>
        <div class="seg" id="typeSeg" style="flex-wrap:wrap">
          <button data-t="uniform" class="on">均匀</button><button data-t="normal">正态</button><button data-t="triangle">三角</button><button data-t="exponential">指数</button>
          <button data-t="intuniform">整数均匀（骰子）</button><button data-t="binomial">二项</button><button data-t="geometric">几何</button><button data-t="poisson">泊松</button><button data-t="custom">自定义权重</button>
        </div>
      </div>
      <div class="rowf" style="align-items:flex-end;gap:12px;margin-top:8px">
        <div id="gUniform" class="rowf" style="flex:1;min-width:220px;gap:10px;align-items:flex-end">
          <label class="f" style="margin:0;flex:1"><span>下限 a</span><input type="number" id="ua" value="80" step="any"></label>
          <label class="f" style="margin:0;flex:1"><span>上限 b</span><input type="number" id="ub" value="120" step="any"></label>
        </div>
        <div id="gNormal" class="rowf" style="flex:1;min-width:220px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>均值 μ</span><input type="number" id="nmu" value="100" step="any"></label>
          <label class="f" style="margin:0;flex:1"><span>标准差 σ</span><input type="number" id="nsd" value="10" min="0.0001" step="any"></label>
        </div>
        <div id="gTri" class="rowf" style="flex:1;min-width:300px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>下限 a</span><input type="number" id="ta" value="80" step="any"></label>
          <label class="f" style="margin:0;flex:1"><span>众数 c</span><input type="number" id="tc" value="100" step="any"></label>
          <label class="f" style="margin:0;flex:1"><span>上限 b</span><input type="number" id="tb" value="125" step="any"></label>
        </div>
        <div id="gExp" class="rowf" style="flex:1;min-width:260px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>输入方式</span><select id="expMode"><option value="lam">按速率 λ 输入</option><option value="mean">按均值 μ 输入</option></select></label>
          <label class="f" style="margin:0;flex:1"><span>速率 λ 或 均值 μ</span><input type="number" id="elam" value="0.1" min="0.000001" step="any"></label>
        </div>
        <div id="gInt" class="rowf" style="flex:1;min-width:220px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>整数下限 a</span><input type="number" id="ia" value="1" step="1"></label>
          <label class="f" style="margin:0;flex:1"><span>整数上限 b <em>相当于骰子面数</em></span><input type="number" id="ib" value="6" step="1"></label>
        </div>
        <div id="gBinom" class="rowf" style="flex:1;min-width:220px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>试验次数 n</span><input type="number" id="bn" value="10" min="1" step="1"></label>
          <label class="f" style="margin:0;flex:1"><span>单次成功概率 p <em>0~1</em></span><input type="number" id="bp" value="0.3" min="0" max="1" step="any"></label>
        </div>
        <div id="gGeo" class="rowf" style="flex:1;min-width:220px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>单次成功概率 p <em>抽到即停，次数从 1 计</em></span><input type="number" id="gp" value="0.1" min="0.000001" max="1" step="any"></label>
        </div>
        <div id="gPois" class="rowf" style="flex:1;min-width:220px;gap:10px;align-items:flex-end;display:none">
          <label class="f" style="margin:0;flex:1"><span>平均发生次数 λ <em>均值 = 方差 = λ</em></span><input type="number" id="pl" value="4" min="0.000001" step="any"></label>
        </div>
        <div id="gCust" class="f" style="flex:1;min-width:240px;margin:0;display:none">
          <span>自定义权重（每行：值,权重，值可为小数）</span>
          <textarea id="custW" class="code" rows="3" spellcheck="false">1, 50
2, 30
5, 15
10, 5</textarea>
        </div>
      </div>
      <div class="rowf" style="align-items:flex-end;gap:12px;margin-top:8px">
        <label class="f" style="flex:none;width:136px;margin:0"><span>样本数 <em>100 ~ 200,000</em></span><input type="number" id="nsamp" min="100" max="200000" step="500" value="5000"></label>
        <label class="f" style="flex:none;width:104px;margin:0"><span>分箱数 <em>5 ~ 200</em></span><input type="number" id="bins" min="5" max="200" step="1" value="40"></label>
        <label class="f" style="flex:none;width:180px;margin:0"><span>随机种子 <em>同种子结果一致</em></span><input type="text" id="seed" class="mono" value="20261227" spellcheck="false"></label>
        <button class="btn primary" id="resample" style="flex:none">重新抽样</button>
        <button class="btn sm ghost" id="newSeed" style="flex:none">换种子</button>
        <button class="btn sm ghost" id="dlSamples" style="flex:none">导出样本 CSV</button>
        <button class="btn sm ghost" id="dlQuant" style="flex:none">导出分位数表</button>
      </div>
      <div class="tnote" id="errNote" style="margin-top:10px;display:none"></div>
      <div class="hint" style="margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;align-items:center">
        <span>快捷样本</span>
        <span style="display:inline-flex;gap:5px;flex-wrap:wrap" id="nsPresets"><button class="chipbtn" data-ns="1000">1 千</button><button class="chipbtn" data-ns="5000">5 千</button><button class="chipbtn" data-ns="20000">2 万</button><button class="chipbtn" data-ns="50000">5 万</button><button class="chipbtn" data-ns="100000">10 万</button></span>
        <span style="margin-left:4px">快捷分箱</span>
        <span style="display:inline-flex;gap:5px;flex-wrap:wrap" id="binsPresets"><button class="chipbtn" data-bins="20">20</button><button class="chipbtn" data-bins="40">40</button><button class="chipbtn" data-bins="60">60</button><button class="chipbtn" data-bins="80">80</button><button class="chipbtn" data-bins="100">100</button></span>
      </div>
      <div class="hint" style="margin-top:8px">连续分布：均匀 / 正态 / 三角 / 指数；离散分布：整数均匀（骰子）、二项（暴击次数）、几何（抽卡次数）、泊松、自定义权重。图表支持鼠标悬停查看读数；样本数、分箱数、随机种子都可以自己填。</div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">抽样直方图 + 理论密度曲线 <small>SAMPLING HISTOGRAM vs THEORY</small><span class="ph-r"><span class="pill" id="chartPill">—</span></span></div>
      <div class="tpanel-b">
        <div id="cvWrap" style="position:relative"><canvas id="cv" style="display:block;border-radius:6px"></canvas><div id="cvTip" style="display:none;position:absolute;pointer-events:none;padding:4px 8px;font-size:11px;line-height:1.55;background:var(--card);border:1px solid var(--line2);border-radius:5px;box-shadow:0 4px 12px -6px rgba(0,0,0,.4);white-space:nowrap;z-index:5"></div></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">主要统计量 <small>SUMMARY</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="sMean">—</b><span>样本均值（理论 <span id="tMean">—</span>）</span></div>
            <div class="stat"><b id="sSd">—</b><span>样本标准差（理论 <span id="tSd">—</span>）</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="sMin">—</b><span>样本最小值</span></div>
            <div class="stat"><b id="sMax">—</b><span>样本最大值</span></div>
            <div class="stat acc"><b id="sRange">—</b><span>P5 ~ P95 区间（90%）</span></div>
          </div>
          <div class="hint" id="rangeHint" style="margin-top:8px"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">CDF 概率查询 <small>P(X ≤ x) / P(X ≥ x)</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>查询值 x</span><input type="number" id="cdfX" value="100" step="any"></label>
            <div class="f"><span>样本中比例（经验）</span><div class="out" id="cdfEmp" style="padding:7px 9px">—</div></div>
          </div>
          <div class="out" id="cdfOut" style="margin-top:8px"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">分位数 <small>QUANTILES</small><span class="ph-r"><button class="btn xs ghost" id="cpQ">复制</button></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:none;border:none;border-radius:0;background:transparent"><table class="tbl" id="qTbl"></table></div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var cv = $('#cv'), wrap = $('#cvWrap'), g = cv.getContext('2d');
  var type = 'uniform', samples = [], cur = null, bins = 40, rng = Math.random;
  var DISCRETE = { intuniform: 1, binomial: 1, geometric: 1, poisson: 1, custom: 1 };

  function nv(id, def) { var v = parseFloat($(id).value); return isFinite(v) ? v : def; }
  function syncGroups() {
    var map = { uniform: 'gUniform', normal: 'gNormal', triangle: 'gTri', exponential: 'gExp', intuniform: 'gInt', binomial: 'gBinom', geometric: 'gGeo', poisson: 'gPois', custom: 'gCust' };
    Object.keys(map).forEach(function (k) { $('#' + map[k]).style.display = type === k ? '' : 'none'; });
    Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x.dataset.t === type); });
  }
  function parseCust() {
    var arr = [];
    String($('#custW').value || '').split(/\n/).forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var m = ln.split(/[,，:：\t]+/), v = parseFloat(m[0]), w = m.length > 1 ? parseFloat(m[1]) : 1;
      if (isFinite(v) && isFinite(w) && w > 0) arr.push({ v: v, w: w });
    });
    return arr;
  }
  function params() {
    if (type === 'uniform') return { a: nv('#ua', 80), b: nv('#ub', 120) };
    if (type === 'normal') return { mu: nv('#nmu', 100), sd: nv('#nsd', 10) };
    if (type === 'exponential') {
      var raw = nv('#elam', 0.1), byMean = $('#expMode').value === 'mean';
      return { lam: byMean ? (raw > 0 ? 1 / raw : NaN) : raw, raw: raw, byMean: byMean };
    }
    if (type === 'intuniform') return { a: Math.round(nv('#ia', 1)), b: Math.round(nv('#ib', 6)) };
    if (type === 'binomial') return { n: Math.round(nv('#bn', 10)), p: nv('#bp', 0.3) };
    if (type === 'geometric') return { p: nv('#gp', 0.1) };
    if (type === 'poisson') return { lam: nv('#pl', 4) };
    if (type === 'custom') return { list: parseCust() };
    return { a: nv('#ta', 80), c: nv('#tc', 100), b: nv('#tb', 125) };
  }
  function validate(p) {
    if (type === 'uniform') return p.b > p.a ? '' : '均匀分布需要 上限 b > 下限 a。';
    if (type === 'normal') return p.sd > 0 ? '' : '正态分布需要 标准差 σ > 0。';
    if (type === 'exponential') return p.lam > 0 && isFinite(p.lam) ? '' : '指数分布需要 速率 λ > 0（或均值 > 0）。';
    if (type === 'intuniform') return p.b >= p.a ? '' : '整数均匀需要 上限 b ≥ 下限 a。';
    if (type === 'binomial') return (p.n >= 1 && p.p >= 0 && p.p <= 1) ? '' : '二项分布需要 n ≥ 1 且 0 ≤ p ≤ 1。';
    if (type === 'geometric') return (p.p > 0 && p.p <= 1) ? '' : '几何分布需要 0 < p ≤ 1。';
    if (type === 'poisson') return p.lam > 0 ? '' : '泊松分布需要 λ > 0。';
    if (type === 'custom') return p.list.length ? '' : '自定义权重至少需要一行有效数据（值,权重）。';
    if (!(p.b > p.a)) return '三角分布需要 上限 b > 下限 a。';
    if (p.c < p.a || p.c > p.b) return '三角分布需要满足 a ≤ 众数 c ≤ b。';
    return '';
  }
  function lnFact(n) { var s = 0; for (var i = 2; i <= n; i++) s += Math.log(i); return s; }
  function theory(p) {
    if (type === 'uniform') return { mean: (p.a + p.b) / 2, sd: (p.b - p.a) / Math.sqrt(12), lo: p.a, hi: p.b, pdf: function (x) { return x >= p.a && x <= p.b ? 1 / (p.b - p.a) : 0; } };
    if (type === 'normal') return { mean: p.mu, sd: p.sd, lo: p.mu - 5 * p.sd, hi: p.mu + 5 * p.sd, pdf: function (x) { var z = (x - p.mu) / p.sd; return Math.exp(-z * z / 2) / (p.sd * Math.sqrt(2 * Math.PI)); } };
    if (type === 'exponential') { var m = 1 / p.lam; return { mean: m, sd: m, lo: 0, hi: m * 8, pdf: function (x) { return x >= 0 ? p.lam * Math.exp(-p.lam * x) : 0; } }; }
    if (type === 'intuniform') {
      var cnt = p.b - p.a + 1, pm = 1 / cnt;
      return { discrete: true, mean: (p.a + p.b) / 2, sd: Math.sqrt((cnt * cnt - 1) / 12), lo: p.a - 0.5, hi: p.b + 0.5,
        pmf: function (k) { return k >= p.a && k <= p.b ? pm : 0; }, pdf: function (x) { return this.pmf(Math.round(x)); } };
    }
    if (type === 'binomial') {
      var meanB = p.n * p.p, sdB = Math.sqrt(p.n * p.p * (1 - p.p));
      return { discrete: true, mean: meanB, sd: sdB, lo: -0.5, hi: p.n + 0.5,
        pmf: function (k) { if (k < 0 || k > p.n) return 0; if (p.p === 0) return k === 0 ? 1 : 0; if (p.p === 1) return k === p.n ? 1 : 0; return Math.exp(lnFact(p.n) - lnFact(k) - lnFact(p.n - k) + k * Math.log(p.p) + (p.n - k) * Math.log(1 - p.p)); },
        pdf: function (x) { return this.pmf(Math.round(x)); } };
    }
    if (type === 'geometric') {
      var meanG = 1 / p.p, sdG = Math.sqrt(1 - p.p) / p.p;
      var hiG = Math.max(1, Math.ceil(Math.log(0.0001) / Math.log(1 - p.p)));
      return { discrete: true, mean: meanG, sd: sdG, lo: 0.5, hi: hiG + 0.5,
        pmf: function (k) { return k >= 1 ? p.p * Math.pow(1 - p.p, k - 1) : 0; }, pdf: function (x) { return this.pmf(Math.round(x)); } };
    }
    if (type === 'poisson') {
      return { discrete: true, mean: p.lam, sd: Math.sqrt(p.lam), lo: -0.5, hi: Math.max(5, Math.ceil(p.lam + 6 * Math.sqrt(p.lam) + 3)),
        pmf: function (k) { return k >= 0 ? Math.exp(-p.lam + k * Math.log(p.lam) - lnFact(k)) : 0; }, pdf: function (x) { return this.pmf(Math.round(x)); } };
    }
    if (type === 'custom') {
      var tot = p.list.reduce(function (s, o) { return s + o.w; }, 0);
      var mean = 0; p.list.forEach(function (o) { mean += o.v * o.w / tot; });
      var v = 0; p.list.forEach(function (o) { v += Math.pow(o.v - mean, 2) * o.w / tot; });
      var minV = Math.min.apply(null, p.list.map(function (o) { return o.v; })), maxV = Math.max.apply(null, p.list.map(function (o) { return o.v; }));
      var mp = {}; p.list.forEach(function (o) { mp[o.v] = (mp[o.v] || 0) + o.w / tot; });
      return { discrete: true, mean: mean, sd: Math.sqrt(v), lo: minV - 0.5, hi: maxV + 0.5,
        pmf: function (k) { return mp[k] || 0; }, pdf: function (x) { return mp[x] || mp[Math.round(x)] || 0; }, list: p.list, total: tot };
    }
    var mt = (p.a + p.b + p.c) / 3;
    var sdt = Math.sqrt((p.a * p.a + p.b * p.b + p.c * p.c - p.a * p.b - p.a * p.c - p.b * p.c) / 18);
    return { mean: mt, sd: sdt, lo: p.a, hi: p.b, pdf: function (x) {
      if (x < p.a || x > p.b) return 0;
      if (p.c === p.a) return 2 * (p.b - x) / ((p.b - p.a) * (p.b - p.c));
      if (p.c === p.b) return 2 * (x - p.a) / ((p.b - p.a) * (p.c - p.a));
      return x <= p.c ? 2 * (x - p.a) / ((p.b - p.a) * (p.c - p.a)) : 2 * (p.b - x) / ((p.b - p.a) * (p.b - p.c));
    } };
  }
  function normRand() { var u = 0, v = 0; while (u === 0) u = rng(); while (v === 0) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function genSample(p, th) {
    var r;
    if (type === 'uniform') return p.a + rng() * (p.b - p.a);
    if (type === 'normal') return p.mu + p.sd * normRand();
    if (type === 'exponential') return -Math.log(1 - rng()) / p.lam;
    if (type === 'intuniform') return p.a + Math.floor(rng() * (p.b - p.a + 1));
    if (type === 'geometric') { var pp = Math.min(p.p, 0.999999999); return Math.max(1, Math.ceil(Math.log(1 - rng()) / Math.log(1 - pp))); }
    if (type === 'binomial') {
      if (p.n <= 1000) { var s = 0; for (var i = 0; i < p.n; i++) if (rng() < p.p) s++; return s; }
      return Math.max(0, Math.min(p.n, Math.round(th.mean + th.sd * normRand())));
    }
    if (type === 'poisson') {
      if (p.lam <= 30) { var L = Math.exp(-p.lam), k = 0, prod = 1; do { k++; prod *= rng(); } while (prod > L); return k - 1; }
      return Math.max(0, Math.round(p.lam + Math.sqrt(p.lam) * normRand()));
    }
    if (type === 'custom') {
      var r2 = rng() * th.total, acc = 0; for (var j = 0; j < p.list.length; j++) { acc += p.list[j].w; if (r2 < acc) return p.list[j].v; } return p.list[p.list.length - 1].v;
    }
    var u2 = rng(), fc = (p.c - p.a) / (p.b - p.a);
    if (u2 < fc) return p.a + Math.sqrt(u2 * (p.b - p.a) * (p.c - p.a));
    return p.b - Math.sqrt((1 - u2) * (p.b - p.a) * (p.b - p.c));
  }
  function quantile(sorted, q) { if (!sorted.length) return NaN; var pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base; return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base]; }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }
  function fmt(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function getInt(id, def, lo, hi) { var v = Math.floor(parseFloat($(id).value)); if (!isFinite(v)) v = def; return Math.max(lo, Math.min(hi, v)); }
  function hashSeed(str) { str = String(str == null ? '' : str); if (/^\d+$/.test(str)) return (parseInt(str, 10) >>> 0) || 1; var h = 2166136261 >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h || 1) >>> 0; }
  function syncPresets() {
    var n = getInt('#nsamp', 5000, 100, 200000), b = getInt('#bins', 40, 5, 200);
    Array.prototype.forEach.call(root.querySelectorAll('#nsPresets .chipbtn'), function (x) { x.classList.toggle('on', +x.dataset.ns === n); });
    Array.prototype.forEach.call(root.querySelectorAll('#binsPresets .chipbtn'), function (x) { x.classList.toggle('on', +x.dataset.bins === b); });
  }

  function theoreticalCdf(th, x) {
    if (th.discrete) {
      var lo = Math.ceil(th.lo), hi = Math.floor(x), sum = 0;
      if (th.pmf && hi - lo <= 200000) { for (var k = lo; k <= hi; k++) sum += th.pmf(k); return Math.min(1, Math.max(0, sum)); }
    }
    // 数值积分 PDF（梯形法）
    var a = th.lo, b = Math.min(th.hi, x);
    if (b <= a) return 0;
    var n = 2000, h = (b - a) / n, s = 0;
    for (var i = 0; i <= n; i++) { var w = (i === 0 || i === n) ? 0.5 : 1; s += w * th.pdf(a + i * h); }
    return Math.min(1, Math.max(0, s * h));
  }
  function updateCdfQuery() {
    if (!cur) return;
    var x = nv('#cdfX', cur.th.mean);
    var th = cur.th;
    var le = theoreticalCdf(th, x);
    var emp = cur.sorted.filter(function (v) { return v <= x + 1e-12; }).length / cur.n;
    cur.cdfX = x; cur.cdfLe = le; cur.cdfEmp = emp;
    $('#cdfEmp').textContent = GK.round(emp * 100, 3) + '%（' + Math.round(emp * cur.n).toLocaleString() + ' / ' + cur.n.toLocaleString() + '）';
    $('#cdfOut').textContent = '[CDF 查询 · x = ' + fmt(x) + ']\n  P(X ≤ ' + fmt(x) + ') = ' + GK.round(le * 100, 4) + '%（理论）\n  P(X ≥ ' + fmt(x) + ') = ' + GK.round((1 - theoreticalCdf(th, x - (th.discrete ? 1 : 0))) * 100, 4) + '%（理论，含等于）\n  P(X > ' + fmt(x) + ') = ' + GK.round((1 - le) * 100, 4) + '%（理论）\n  样本经验：≤ x 占 ' + GK.round(emp * 100, 3) + '% ，≥ x 占 ' + GK.round((cur.sorted.filter(function (v) { return v >= x - 1e-12; }).length / cur.n) * 100, 3) + '%';
  }

  function sampleAndCalc() {
    var p = params(), err = validate(p);
    if (err) { $('#errNote').style.display = ''; $('#errNote').className = 'tnote err'; $('#errNote').textContent = '参数错误：' + err; return; }
    $('#errNote').style.display = 'none';
    var th = theory(p);
    var n = getInt('#nsamp', 5000, 100, 200000);
    bins = getInt('#bins', 40, 5, 200);
    syncPresets();
    var seedStr = $('#seed').value.trim();
    rng = seedStr ? GK.mulberry32(hashSeed(seedStr)) : Math.random;
    samples = new Array(n);
    for (var i = 0; i < n; i++) samples[i] = genSample(p, th);
    var sorted = samples.slice().sort(function (a, b) { return a - b; });
    var sum = 0; for (var j = 0; j < n; j++) sum += samples[j];
    var mean = sum / n, ss = 0;
    for (var k = 0; k < n; k++) ss += (samples[k] - mean) * (samples[k] - mean);
    var sd = Math.sqrt(ss / Math.max(1, n - 1));
    // 直方图范围：包含理论范围 + 全部样本，避免尾部被硬塞进首尾箱
    var lo = Math.min(th.lo, sorted[0]), hi = Math.max(th.hi, sorted[n - 1]);
    if (hi - lo < 1e-9) hi = lo + 1;
    if (th.discrete) {
      var span = Math.max(1, Math.ceil(hi - lo));
      bins = Math.min(200, Math.max(5, Math.min(bins, span)));
    }
    var bw = (hi - lo) / bins;
    var counts = new Array(bins).fill(0);
    samples.forEach(function (v) { var bi = Math.floor((v - lo) / bw); if (bi >= bins) bi = bins - 1; if (bi < 0) bi = 0; counts[bi]++; });
    var maxDensity = 0, maxPdf = 0;
    var dens = counts.map(function (c, i) { var d = c / (n * bw); maxDensity = Math.max(maxDensity, d); return d; });
    for (var b = 0; b <= 240; b++) maxPdf = Math.max(maxPdf, th.pdf(lo + (hi - lo) * b / 240));
    cur = { type: type, p: p, th: th, n: n, bw: bw, lo: lo, hi: hi, counts: counts, dens: dens, yMax: Math.max(maxDensity, maxPdf) * 1.12, q5: quantile(sorted, 0.05), q50: quantile(sorted, 0.5), q95: quantile(sorted, 0.95), mean: mean, sd: sd, min: sorted[0], max: sorted[n - 1], sorted: sorted };

    $('#tMean').textContent = fmt(th.mean);
    $('#tSd').textContent = fmt(th.sd);
    $('#sMean').textContent = fmt(mean);
    $('#sSd').textContent = fmt(sd);
    $('#sMin').textContent = fmt(cur.min);
    $('#sMax').textContent = fmt(cur.max);
    $('#sRange').textContent = fmt(cur.q5) + ' ~ ' + fmt(cur.q95);
    $('#rangeHint').textContent = '90% 的抽样结果落在 ' + fmt(cur.q5) + ' ~ ' + fmt(cur.q95) + ' 之间（中位数 ' + fmt(cur.q50) + '）；可把这两个值当作伤害浮动的下限 / 上限。';
    $('#pMeta').textContent = n.toLocaleString() + ' 样本 · ' + bins + ' 箱 · ' + (seedStr ? '种子 ' + seedStr : '随机');
    $('#chartPill').textContent = '理论均值 ' + fmt(th.mean) + ' · 理论 σ ' + fmt(th.sd);

    var rows = [[0.01, 'P1'], [0.05, 'P5'], [0.1, 'P10'], [0.25, 'P25 / Q1'], [0.5, 'P50 / 中位数'], [0.75, 'P75 / Q3'], [0.9, 'P90'], [0.95, 'P95'], [0.99, 'P99']];
    var qh = '<thead><tr><th>分位数</th><th class="num">样本值</th><th class="num">理论值</th><th>含义</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var star = r[0] === 0.05 || r[0] === 0.95;
      qh += '<tr' + (star ? ' class="selrow"' : '') + '><td><b>' + r[1] + '</b></td><td class="num"><b>' + fmt(quantile(sorted, r[0])) + '</b></td><td class="num">' + fmt(theoryQuantile(th, r[0])) + '</td><td class="muted">' + (r[0] <= 0.05 ? '只有 ' + Math.round(r[0] * 100) + '% 的结果低于此值' : r[0] >= 0.95 ? '只有 ' + Math.round((1 - r[0]) * 100) + '% 的结果高于此值' : Math.round(r[0] * 100) + '% 的结果低于此值') + '</td></tr>';
    });
    qh += '</tbody>';
    $('#qTbl').innerHTML = qh;
    updateCdfQuery();
    draw();
  }
  function theoryQuantile(th, q) {
    if (th.discrete && th.pmf) {
      var lo = Math.ceil(th.lo), acc = 0, lastLv = lo;
      for (var k = lo; k <= Math.ceil(th.hi) + 200 && k - lo < 50000; k++) { acc += th.pmf(k); lastLv = k; if (acc >= q) return lastLv; }
      return lastLv;
    }
    // 连续分布二分法
    var a = th.lo, b = th.hi;
    for (var i = 0; i < 50; i++) { var m = (a + b) / 2; if (theoreticalCdf(th, m) >= q) b = m; else a = m; }
    return (a + b) / 2;
  }

  function draw() {
    var W = Math.max(320, wrap.clientWidth || 560), H = 350;
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = cssVar('--panel2'), line = cssVar('--line'), dim = cssVar('--dim'), sub = cssVar('--sub'), accent = cssVar('--accent');
    g.clearRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = line; g.lineWidth = 1; g.globalAlpha = .5;
    for (var gx = 40; gx < W; gx += 40) { g.beginPath(); g.moveTo(gx + .5, 0); g.lineTo(gx + .5, H); g.stroke(); }
    for (var gy = 33; gy < H; gy += 33) { g.beginPath(); g.moveTo(0, gy + .5); g.lineTo(W, gy + .5); g.stroke(); }
    g.globalAlpha = 1;
    if (!cur) return;
    var mL = 46, mR = 18, mT = 20, mB = 34, pw = W - mL - mR, ph = H - mT - mB;
    var X = function (v) { return mL + (v - cur.lo) / (cur.hi - cur.lo) * pw; };
    var Y = function (d) { return mT + ph - (d / cur.yMax) * ph; };
    cur._geom = { mL: mL, mR: mR, mT: mT, mB: mB, pw: pw, ph: ph, W: W, H: H, X: X, Y: Y };
    for (var i = 0; i < bins; i++) {
      var x0 = mL + i / bins * pw, x1 = mL + (i + 1) / bins * pw, y = Y(cur.dens[i]);
      g.fillStyle = 'rgba(124,134,152,.42)'; g.fillRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), mT + ph - y);
      g.strokeStyle = 'rgba(124,134,152,.55)'; g.strokeRect(x0 + 0.5, y + .5, Math.max(1, x1 - x0 - 1), Math.max(0, mT + ph - y - 1));
    }
    var refs = [{ v: cur.q5, l: 'P5' }, { v: cur.q95, l: 'P95' }];
    refs.forEach(function (r) {
      var rx = Math.round(X(r.v)) + .5;
      g.strokeStyle = cssVar('--green'); g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, mT); g.lineTo(rx, mT + ph); g.stroke(); g.setLineDash([]);
      g.fillStyle = cssVar('--green'); g.font = '10px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(r.l, rx, mT - 14);
    });
    g.strokeStyle = accent; g.lineWidth = 2.2; g.beginPath();
    var steps = 240;
    for (var s = 0; s <= steps; s++) { var xv = cur.lo + (cur.hi - cur.lo) * s / steps, d = cur.th.pdf(xv), px = mL + pw * s / steps, py = Y(d); if (s === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.stroke();
    if (cur.th.discrete && cur.th.pmf) {
      // 离散分布：在整数点标出理论概率柱
      var k0 = Math.ceil(cur.lo), k1 = Math.floor(cur.hi);
      if (k1 - k0 <= 250) for (var k = k0; k <= k1; k++) {
        var pm = cur.th.pmf(k); if (pm <= 0) continue;
        var cx = X(k), cy = Y(pm / cur.bw);
        g.strokeStyle = accent; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, mT + ph); g.lineTo(cx, cy); g.stroke();
        g.fillStyle = accent; g.beginPath(); g.arc(cx, cy, 2.4, 0, Math.PI * 2); g.fill();
      }
    }
    g.strokeStyle = cssVar('--line2'); g.lineWidth = 1;
    g.beginPath(); g.moveTo(mL + .5, mT); g.lineTo(mL + .5, mT + ph + .5); g.lineTo(mL + pw, mT + ph + .5); g.stroke();
    g.fillStyle = sub; g.font = '10.5px ui-monospace,monospace'; g.textBaseline = 'top'; g.textAlign = 'center';
    for (var t = 0; t <= 5; t++) {
      var vv = cur.lo + (cur.hi - cur.lo) * t / 5, tx = mL + pw * t / 5;
      g.strokeStyle = cssVar('--line2'); g.beginPath(); g.moveTo(tx, mT + ph); g.lineTo(tx, mT + ph + 4); g.stroke();
      g.fillText(fmt(vv), Math.max(mL + 8, Math.min(mL + pw - 8, tx)), mT + ph + 8);
    }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (var ty = 0; ty <= 4; ty++) {
      var dv = cur.yMax * ty / 4, py2 = Y(dv);
      g.strokeStyle = cssVar('--line2'); g.beginPath(); g.moveTo(mL - 4, py2); g.lineTo(mL, py2); g.stroke();
      g.fillStyle = dim; g.fillText(dv >= 0.01 ? dv.toFixed(2) : dv.toExponential(1), mL - 8, py2);
    }
    g.save(); g.translate(12, mT + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = dim; g.fillText('概率密度 / 概率质量', 0, 0); g.restore();
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(124,134,152,.7)'; g.fillRect(mL + 6, mT + 8, 12, 10); g.fillStyle = sub; g.fillText('抽样频率（密度）', mL + 24, mT + 13);
    g.strokeStyle = accent; g.lineWidth = 2.2; g.beginPath(); g.moveTo(mL + 128, mT + 13); g.lineTo(mL + 148, mT + 13); g.stroke();
    g.fillStyle = sub; g.fillText('理论分布', mL + 154, mT + 13);
  }

  // 画布悬停读数
  cv.addEventListener('mousemove', function (e) {
    var tip = $('#cvTip');
    if (!cur || !cur._geom) { tip.style.display = 'none'; return; }
    var r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, gm = cur._geom;
    if (mx < gm.mL || mx > gm.mL + gm.pw || my < gm.mT || my > gm.mT + gm.ph) { tip.style.display = 'none'; return; }
    var val = cur.lo + (mx - gm.mL) / gm.pw * (cur.hi - cur.lo);
    var bi = Math.max(0, Math.min(bins - 1, Math.floor((val - cur.lo) / cur.bw)));
    var x0 = cur.lo + bi * cur.bw, x1 = x0 + cur.bw;
    var pdf = cur.th.pdf((x0 + x1) / 2), pmf = cur.th.pmf ? cur.th.pmf(Math.round(val)) : null;
    tip.innerHTML = '<b>x ≈ ' + fmt(val) + '</b><br>箱 [' + fmt(x0) + ', ' + fmt(x1) + ']<br>样本密度 ' + GK.round(cur.dens[bi], 4) + ' · 次数 ' + cur.counts[bi].toLocaleString() +
      '<br>理论密度 ' + GK.round(pdf, 4) + (pmf != null ? ' · pmf ' + GK.round(pmf, 4) : '');
    tip.style.display = '';
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.max(4, Math.min(gm.W - tw - 4, mx + 12)) + 'px';
    tip.style.top = Math.max(4, my - th - 10) + 'px';
  });
  cv.addEventListener('mouseleave', function () { $('#cvTip').style.display = 'none'; });

  $('#typeSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-t]'); if (!b) return;
    type = b.dataset.t; syncGroups(); sampleAndCalc();
    $('#typeSeg').dispatchEvent(new Event('change', { bubbles: true }));
  });
  root.addEventListener('input', function (e) {
    if (e.target.id === 'resample' || e.target.id === 'cdfX') return;
    if (['ua', 'ub', 'nmu', 'nsd', 'ta', 'tc', 'tb', 'elam', 'ia', 'ib', 'bn', 'bp', 'gp', 'pl', 'expMode', 'custW', 'seed'].indexOf(e.target.id) >= 0) {
      GK.debounce(function () { sampleAndCalc(); }, 200)();
    }
  });
  $('#cdfX').addEventListener('input', updateCdfQuery);
  $('#nsamp').addEventListener('change', function () { var v = getInt('#nsamp', 5000, 100, 200000); $('#nsamp').value = String(v); sampleAndCalc(); });
  $('#bins').addEventListener('change', function () { var v = getInt('#bins', 40, 5, 200); $('#bins').value = String(v); sampleAndCalc(); });
  $('#nsPresets').addEventListener('click', function (e) { var b = e.target.closest('[data-ns]'); if (!b) return; $('#nsamp').value = b.dataset.ns; sampleAndCalc(); });
  $('#binsPresets').addEventListener('click', function (e) { var b = e.target.closest('[data-bins]'); if (!b) return; $('#bins').value = b.dataset.bins; sampleAndCalc(); });
  $('#newSeed').onclick = function () { $('#seed').value = 'seed-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 9999); sampleAndCalc(); };
  $('#resample').onclick = function () { sampleAndCalc(); if (cur) GK.toast('已重新抽样 ' + cur.n.toLocaleString() + ' 个样本'); };
  $('#cpQ').onclick = function () {
    if (!cur) return;
    var qs = [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95];
    GK.copy(qs.map(function (q) { return 'P' + Math.round(q * 100) + ': ' + GK.round(quantile(cur.sorted, q), 4); }).join('\n'));
  };
  $('#dlQuant').onclick = function () {
    if (!cur) return;
    var qs = [0.01, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99], lines = ['quantile,sample,theory'];
    qs.forEach(function (q) { lines.push('P' + Math.round(q * 100) + ',' + quantile(cur.sorted, q).toFixed(6) + ',' + theoryQuantile(cur.th, q).toFixed(6)); });
    GK.download('distribution-quantiles.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
  };
  $('#dlSamples').onclick = function () {
    if (!cur) return;
    var lines = ['index,value'], n = cur.sorted.length;
    for (var i = 0; i < n; i++) lines.push((i + 1) + ',' + cur.sorted[i]);
    GK.download('distribution-samples.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
  };
  ctx.onTheme(draw);
  ctx.registerState({
    get: function () { return { type: type, cdfX: $('#cdfX').value }; },
    set: function (s) { if (!s) return; if (s.type) { type = s.type; syncGroups(); } if (s.cdfX != null) $('#cdfX').value = s.cdfX; sampleAndCalc(); }
  });
  syncGroups();
  sampleAndCalc();
});