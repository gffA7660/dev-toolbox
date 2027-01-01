/* 强化 / 合成 / 制作成功率模拟：掉级 / 重置 / 碎装 / 材料消耗 / 祝福值保底 / 分位数 */
GK.registerTool('enhance-sim', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var lastRes = null;
  var DEFAULT_TABLE = '0,80,keep,0,1,0\n1,75,keep,0,1,0\n2,70,drop1,1,1,0\n3,65,drop1,1,2,0\n4,60,drop1,1,2,0\n5,55,drop1,1,3,0\n6,50,drop1,1,3,5\n7,45,drop1,1,4,8\n8,40,reset,0,5,12\n9,35,destroy,0,6,20';
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">强化规则 <small>ENHANCE / CRAFT SIMULATOR</small><span class="ph-r"><span class="pill acc" id="enPill">等待模拟</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="width:110px;margin:0"><span>目标等级 <em>从 +0 到 +N</em></span><input type="number" id="enTarget" min="1" max="30" step="1" value="10"></label>
        <label class="f" style="width:120px;margin:0"><span>模拟次数 <em>100 ~ 200000</em></span><input type="number" id="enTrials" min="100" max="200000" step="100" value="20000"></label>
        <label class="f" style="width:120px;margin:0"><span>祝福值满阈值 <em>0 = 关闭</em></span><input type="number" id="enBless" min="0" max="100000" step="1" value="100"></label>
        <label class="f" style="width:120px;margin:0"><span>碎装重做基础消耗 <em>套</em></span><input type="number" id="enBase" min="0" max="10000" step="1" value="5"></label>
        <label class="f" style="width:120px;margin:0"><span>单次尝试上限 <em>防死循环</em></span><input type="number" id="enMax" min="100" max="100000" step="100" value="5000"></label>
        <label class="f" style="width:140px;margin:0"><span>随机种子 <em>可复现</em></span><input type="text" id="enSeed" class="mono" value="12345"></label>
        <button class="btn sm primary" id="enRun">开始模拟</button>
        <button class="btn sm ghost" id="enReset">恢复默认表</button>
      </div>
      <div class="tgrid c2" style="margin-top:12px">
        <label class="f"><span>等级配置表 <em>每行：当前等级,成功率%,失败策略,下降级数,材料消耗(套),失败祝福值增加</em></span>
          <textarea id="enTable" class="mono" rows="11" spellcheck="false">${DEFAULT_TABLE}</textarea></label>
        <div class="f"><span>说明与失败策略</span>
          <div class="out" style="font-size:12px;line-height:1.9;min-height:170px">
            <b>keep</b>：失败保持当前等级，只消耗材料。<br>
            <b>drop1</b>：失败下降“下降级数”级（最低 +0）；策略写 drop 也等同 drop1。<br>
            <b>reset</b>：失败归零，重新从 +0 开始。<br>
            <b>destroy</b>：碎装，等级归零，并额外消耗“碎装重做基础消耗”套材料重新做一件。<br>
            祝福值：失败时按该等级配置增加；达到阈值后下一次强化必定成功并清空祝福值（成功也会清空祝福值）。<br>
            材料消耗单位是“套”，每行可写不同等级所需的套数。随机种子相同、参数相同，结果完全一致。
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">模拟结果 <small>RESULTS</small></div>
      <div class="tpanel-b">
        <div class="stat-row">
          <div class="stat acc"><b id="enMean">—</b><span>平均材料消耗（套）</span></div>
          <div class="stat"><b id="enP50">—</b><span>P50（中位数）</span></div>
          <div class="stat"><b id="enP90">—</b><span>P90</span></div>
          <div class="stat"><b id="enP99">—</b><span>P99</span></div>
        </div>
        <div class="stat-row" style="margin-top:8px">
          <div class="stat"><b id="enWorst">—</b><span>最坏样本（非酋上限）</span></div>
          <div class="stat"><b id="enAttempts">—</b><span>平均尝试次数</span></div>
          <div class="stat"><b id="enDone">—</b><span>成功达成次数</span></div>
          <div class="stat"><b id="enSwing">—</b><span>期望材料 / 每次</span></div>
        </div>
        <div class="hint" id="enHint" style="margin-top:10px">点“开始模拟”生成结果。模拟次数越多，分位数越稳定。</div>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">材料消耗分布 <small>DISTRIBUTION</small><span class="ph-r"><span class="pill" id="enHistPill">—</span></span></div>
      <div class="tpanel-b"><div id="enHist" style="display:flex;align-items:flex-end;gap:4px;height:150px;padding-top:6px">${'<div style="flex:1;background:var(--line);border-radius:3px 3px 0 0;height:2%"></div>'.repeat(24)}</div><div class="hint" id="enHistHint" style="margin-top:6px">柱高表示材料消耗落在该区间的样本比例（横轴按分位区间等宽展示）。</div></div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">逐级统计 <small>PER LEVEL</small></div>
    <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:360px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>当前等级</th><th class="num">配置成功率</th><th class="num">尝试次数</th><th class="num">失败次数</th><th class="num">实测成功率</th><th class="num">材料消耗</th><th>失败策略</th></tr></thead><tbody id="enBody"><tr><td colspan="7" style="color:var(--dim)">运行后显示各等级统计</td></tr></tbody></table></div></div>
  </div>`;

  function parseTable() {
    var rows = [], lines = $('#enTable').value.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
      var p = line.split(/[,\t]/).map(function (x) { return x.trim(); });
      if (p.length < 6) throw new Error('第 ' + (i + 1) + ' 行需要 6 列：等级,成功率%,策略,下降级数,消耗,祝福值');
      var lv = parseInt(p[0], 10), rate = parseFloat(p[1]), mode = p[2].toLowerCase(), drop = parseInt(p[3], 10) || 0, cost = parseFloat(p[4]), bless = parseFloat(p[5]) || 0;
      if (!isFinite(lv) || lv < 0) throw new Error('第 ' + (i + 1) + ' 行等级无效');
      if (!isFinite(rate) || rate < 0 || rate > 100) throw new Error('第 ' + (i + 1) + ' 行成功率需在 0 ~ 100');
      if (['keep', 'drop1', 'drop', 'reset', 'destroy'].indexOf(mode) < 0) throw new Error('第 ' + (i + 1) + ' 行失败策略只能是 keep / drop1 / reset / destroy');
      if (mode === 'drop' || mode === 'drop1') { mode = 'drop1'; if (!drop) drop = 1; }
      if (!isFinite(cost) || cost < 0) throw new Error('第 ' + (i + 1) + ' 行材料消耗无效');
      rows.push({ lv: lv, rate: rate, mode: mode, drop: drop, cost: cost, bless: bless });
    }
    rows.sort(function (a, b) { return a.lv - b.lv; });
    if (!rows.length) throw new Error('配置表为空');
    return rows;
  }
  function pct(sorted, p) { if (!sorted.length) return NaN; var i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p / 100 * sorted.length) - 1)); return sorted[i]; }
  function run() {
    var target, trials, threshold, baseCost, maxAtt, table, seed;
    try {
      target = Math.max(1, Math.min(30, parseInt($('#enTarget').value, 10) || 10));
      trials = Math.max(100, Math.min(200000, parseInt($('#enTrials').value, 10) || 20000));
      threshold = Math.max(0, parseFloat($('#enBless').value) || 0); baseCost = Math.max(0, parseFloat($('#enBase').value) || 0);
      maxAtt = Math.max(100, parseInt($('#enMax').value, 10) || 5000); table = parseTable();
    } catch (e) { GK.toast(e.message, 'err'); return; }
    var map = {}; table.forEach(function (r) { map[r.lv] = r; });
    for (var lv = 0; lv < target; lv++) if (!map[lv]) { GK.toast('配置表缺少等级 ' + lv + ' 的行', 'err'); return; }
    seed = GK.strHash($('#enSeed').value || '12345'); var rng = GK.mulberry32(seed);
    var rnd = function () { return rng(); };
    var matsArr = [], attArr = [], done = 0, levelStat = {};
    for (var i = 0; i < target; i++) levelStat[i] = { att: 0, fail: 0, mats: 0, row: map[i] };
    for (var t = 0; t < trials; t++) {
      var lv2 = 0, bless = 0, mats = 0, att = 0;
      while (lv2 < target && att < maxAtt) {
        var row = map[lv2]; var forced = threshold > 0 && bless >= threshold;
        att++; mats += row.cost; levelStat[lv2].att++; levelStat[lv2].mats += row.cost;
        var ok = forced || rnd() < row.rate / 100;
        if (ok) { lv2++; bless = 0; }
        else {
          levelStat[lv2].fail++; bless += row.bless;
          if (row.mode === 'drop1') lv2 = Math.max(0, lv2 - row.drop);
          else if (row.mode === 'reset') lv2 = 0;
          else if (row.mode === 'destroy') { lv2 = 0; mats += baseCost; }
        }
      }
      attArr.push(att); if (lv2 >= target) { done++; matsArr.push(mats); }
    }
    var sorted = matsArr.slice().sort(function (a, b) { return a - b; });
    var mean = sorted.length ? sorted.reduce(function (a, b) { return a + b; }, 0) / sorted.length : NaN;
    var attMean = attArr.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, attArr.length);
    lastRes = { target: target, trials: trials, done: done, mean: mean, p50: pct(sorted, 50), p90: pct(sorted, 90), p99: pct(sorted, 99), worst: sorted.length ? sorted[sorted.length - 1] : NaN, attMean: attMean, mats: matsArr };
    function show(id, v, d) { $(id).textContent = isFinite(v) ? GK.fmt(v, d == null ? 2 : d) : '—'; }
    show('#enMean', mean, 2); show('#enP50', lastRes.p50, 0); show('#enP90', lastRes.p90, 0); show('#enP99', lastRes.p99, 0);
    show('#enWorst', lastRes.worst, 0); show('#enAttempts', attMean, 1);
    $('#enDone').textContent = GK.fmt(done, 0) + ' / ' + GK.fmt(trials, 0);
    $('#enSwing').textContent = isFinite(mean) && attMean > 0 ? (mean / attMean).toFixed(2) + ' 套' : '—';
    $('#enPill').textContent = '完成 ' + GK.fmt(trials, 0) + ' 次';
    var failRate = (1 - done / trials) * 100;
    $('#enHint').textContent = '从 +0 到 +' + target + '：' + (failRate > 0 ? '有 ' + failRate.toFixed(2) + '% 的样本在 ' + maxAtt + ' 次尝试内没有达成，未计入材料分位数；' : '全部样本都达成目标；') + 'P90 / P99 表示 90% / 99% 的达成样本消耗不超过该材料套数，最坏样本是本次 ' + GK.fmt(trials, 0) + ' 次里消耗最高的一次（非酋上限）。';
    // 直方图 24 桶，从 0 到 P99（超出放到最后一桶）
    var hist = new Array(24).fill(0), hi = Math.max(1, lastRes.p99 || lastRes.worst || 1);
    sorted.forEach(function (v) { var bi = Math.min(23, Math.floor(v / hi * 24)); if (v > hi) bi = 23; hist[bi]++; });
    var hmax = Math.max.apply(null, hist) || 1;
    $('#enHist').innerHTML = hist.map(function (n, bi) {
      var p = n / hmax * 100, val = (bi / 24 * hi).toFixed(0);
      return '<div title="' + val + '~' + ((bi + 1) / 24 * hi).toFixed(0) + ' 套：' + n + ' 次（' + (n / Math.max(1, sorted.length) * 100).toFixed(1) + '%）" style="flex:1;height:' + Math.max(2, p) + '%;background:var(--accent);opacity:' + (0.45 + 0.55 * (p / 100)) + ';border-radius:3px 3px 0 0;min-width:4px"></div>';
    }).join('');
    $('#enHistPill').textContent = '0 ~ ' + GK.fmt(hi, 0) + ' 套+';
    $('#enHistHint').textContent = '横轴 0 ~ ' + GK.fmt(hi, 0) + ' 套（P99 截断，超过 P99 的样本归入最后一柱）；最高柱 ' + hmax + ' 次。悬停柱子看区间与次数。';
    // 逐级表
    var rows = '';
    for (var lv3 = 0; lv3 < target; lv3++) {
      var s = levelStat[lv3], st = s.att ? (s.att - s.fail) / s.att * 100 : 0;
      rows += '<tr><td class="mono">+' + lv3 + ' → +' + (lv3 + 1) + '</td><td class="num">' + s.row.rate + '%</td><td class="num">' + GK.fmt(s.att, 0) + '</td><td class="num">' + GK.fmt(s.fail, 0) + '</td><td class="num">' + st.toFixed(2) + '%</td><td class="num">' + GK.fmt(s.mats, 0) + '</td><td>' + s.row.mode + (s.row.mode === 'drop1' ? '（-' + s.row.drop + '）' : '') + '</td></tr>';
    }
    $('#enBody').innerHTML = rows;
  }
  $('#enRun').onclick = run;
  $('#enReset').onclick = function () { $('#enTable').value = DEFAULT_TABLE; $('#enTarget').value = 10; $('#enTrials').value = 20000; $('#enBless').value = 100; $('#enBase').value = 5; if (typeof ctx.touchState === 'function') ctx.touchState(); };
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 300);
  ['#enTarget', '#enTrials', '#enBless', '#enBase', '#enMax', '#enSeed', '#enTable'].forEach(function (s) { $(s).addEventListener('input', deb); });
});