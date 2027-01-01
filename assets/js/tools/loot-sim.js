/* 权重随机掉落模拟器 v2（分组独立抽取 · 空掉落 · 多件抽取 · 品质 / 数量 / 软硬保底 / 十连保底 / P50-P99 / 置信区间 / 导入导出） */
GK.registerTool('loot-sim', function (root, ctx) {
  root.innerHTML = `
  <div class="tstack">
    <div class="tpanel">
      <div class="tpanel-h">物品权重表与保底 <small>WEIGHT TABLE & PITY</small>
        <span class="ph-r" style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
          <span class="pill" id="tblPill">—</span>
          <span class="pill muted-pill" id="itemRefPill" title="导入物品表后，按物品ID自动带出名称、品质、基础价值，并标红查不到的ID">未挂物品表</span>
          <button class="btn sm primary" id="runBtn" title="按当前权重表与设置运行模拟">开始模拟</button>
          <button class="btn xs ghost" id="impItemsBtn" title="导入物品表 CSV/JSON，或读取物品表工具里已保存的数据">导入物品表</button>
          <button class="btn xs ghost" id="pasteToggle">粘贴导入</button>
          <button class="btn xs ghost" id="copyCfg">复制配置</button>
          <button class="btn xs ghost" id="resetDemo">载入示例</button>
          <button class="btn xs" id="addItem">＋ 添加物品</button>
        </span>
      </div>
      <div class="tpanel-b" id="pasteBox" style="display:none;border-bottom:1px solid var(--line);background:var(--panel2)">
        <div class="hint" style="margin-bottom:6px">每行一条物品，用 Tab 或逗号分隔：分组, 物品ID, 名称, 品质, 权重, 数量min, 数量max, 硬保底, 软保底起始, 软保底每抽+%, 十连保底(0/1), 首抽保底(0/1)，最后可再跟一列「基础价值」。标题行可省略。</div>
        <textarea id="pasteArea" class="code" rows="5" spellcheck="false" placeholder="普通掉落, GOLD, 金币袋, 普通, 50, 1, 3, 0, 0, 0, 0, 0"></textarea>
        <div class="btn-group" style="margin-top:6px"><button class="btn sm primary" id="pasteApply">解析并替换表格</button><button class="btn sm ghost" id="pasteCancel">收起</button></div>
      </div>
      <div class="tpanel-b" id="itemBox" style="display:none;border-bottom:1px solid var(--line);background:var(--panel2)">
        <div class="rowf" style="align-items:center;gap:8px;flex-wrap:wrap">
          <b style="font-size:12px">物品表参照</b>
          <label class="f" style="margin:0;display:flex;align-items:center;gap:4px;flex:none"><span style="margin:0;white-space:nowrap">权重处理</span><select id="itemWeightMode" style="height:28px;font-size:11.5px;max-width:168px" title="挂入物品表时如何处理权重"><option value="item">采用物品表权重</option><option value="rarity">按品质映射（50/30/15/6/2）</option><option value="keep">保留原有权重</option></select></label>
          <span style="flex:1"></span>
          <label class="btn sm ghost" style="margin:0">选择物品表文件<input type="file" id="itemFile" accept=".csv,.json,text/csv,application/json" style="display:none"></label>
          <button class="btn sm ghost" id="itemFromTool">读取「物品表」工具数据</button>
          <button class="btn sm ghost" id="itemApply">应用粘贴物品表</button>
          <button class="btn sm ghost" id="itemClose">收起</button>
        </div>
        <div class="hint" style="margin-top:6px">按「物品ID」匹配名称 / 品质 / 基础价值 / 权重；空表按物品表的掉落分组与权重生成。物品表里找不到的 ID 会在权重表标红。</div>
        <textarea id="itemArea" class="code" rows="3" spellcheck="false" placeholder="或直接粘贴物品表 CSV：物品ID,名称,类型,品质,基础价值,权重,掉落分组…（支持中英文表头；JSON 数组也可）" style="margin-top:7px"></textarea>
        <div class="hint" id="itemMsg" style="margin-top:6px">挂入后同步名称 / 品质 / 基础价值；权重按上方「权重处理」执行，空表按物品表掉落分组生成行；找不到的 ID 会标红。</div>
      </div>
      <div class="tpanel-b" style="border-bottom:1px solid var(--line);padding:8px 12px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <span class="mini-label" style="flex:none">分组设置</span>
          <div id="grpBar" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"></div>
          <button class="btn xs" id="addGroup" style="flex:none">＋ 新建分组</button>
        </div>
        <div class="hint" style="margin-top:6px">每个分组可单独设置：<b>空掉率 %</b>（这一次什么都不掉）、<b>每次抽取件数 min ~ max</b>。分组名可直接改写；删除分组需要点两次确认。</div>
      </div>
      <div class="tpanel-b" style="border-bottom:1px solid var(--line)">
        <div class="rule-box">
          <p class="rule-lead">先看这 5 条会改变结果的规则</p>
          <ul>
            <li><b>空掉落时机：</b>默认「保底前」——先判空，空掉会占掉这次保底机会；改成「保底后」则保底触发时不会被空掉吞掉。</li>
            <li><b>保底优先级：</b>默认「首抽 &gt; 十连 &gt; 硬保底 &gt; 软保底」，可在右侧模拟设置中切换。</li>
            <li><b>硬保底 / 软保底：</b>硬保底为连续 N 次未出后必出；软保底从第 N 次未出起每多一次概率 +step%；默认空掉落也计入未出次数。</li>
            <li><b>十连 / 首抽：</b>十连为每 10 次抽取（或每 10 轮）至少出 1 件；首抽为模拟开始后该分组第 1 次抽取必出。</li>
            <li><b>抽取与发放：</b>每个分组独立抽取 min ~ max 件；先判空，再按权重选物品，并发放该物品 min ~ max 数量；表头带箭头的列可点击排序。</li>
          </ul>
        </div>
      </div>
      <div class="tpanel-b" style="border-bottom:1px solid var(--line)">
        <div id="idWarn" class="wt-warn" style="display:none"></div>
        <div class="tbl-wrap" style="max-height:360px;border:1px solid var(--line);border-radius:6px">
          <table class="tbl" id="wtbl">
            <thead><tr>
              <th style="width:100px">分组</th><th style="width:108px">物品ID</th>
              <th style="min-width:120px" data-sort="name">物品名称</th>
              <th style="width:78px">品质</th>
              <th class="num" style="width:62px" title="从物品表带出的基础价值，不参与抽卡权重计算">价值</th>
              <th class="num" style="width:64px" data-sort="weight">权重</th>
              <th style="width:98px">数量 min~max</th>
              <th style="width:76px">硬保底 <span class="muted">(次)</span></th>
              <th style="width:112px">软保底 起始/+%</th>
              <th style="width:50px" title="每 10 次该分组抽取至少出 1 个">十连</th>
              <th style="width:50px" title="模拟开始时该分组第一抽必出">首抽</th>
              <th class="num" style="width:76px" data-sort="theo">组内理论</th>
              <th class="num" style="width:78px" data-sort="cnt">实际次数</th>
              <th class="num" style="width:78px" data-sort="act">实际掉率</th>
              <th class="num" style="width:76px" data-sort="dev">偏差</th>
              <th style="width:34px"></th>
            </tr></thead>
            <tbody id="wtBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="tgrid rl">
      <div class="tpanel">
        <div class="tpanel-h">掉率对比柱状图 <small>THEORETICAL vs ACTUAL</small><span class="ph-r"><span class="pill" id="chartPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="chart-empty" id="chartEmpty" hidden>
            <b>还没有模拟结果</b>
            <p>先确认上方的权重表里至少有一件物品，再点橙色「开始模拟」；也可以点右上角「载入示例」直接看完整结果。</p>
          </div>
          <div id="cvWrap" style="overflow-x:auto"><canvas id="cv" style="display:block;border-radius:6px"></canvas></div>
          <div class="hint" id="chartLegend" style="margin-top:8px;display:flex;gap:16px;flex-wrap:wrap"><span><i style="display:inline-block;width:10px;height:10px;background:#9AA3B2;margin-right:5px;vertical-align:-1px;border-radius:1px"></i>理论掉率（不含保底）</span><span><i style="display:inline-block;width:10px;height:10px;background:var(--accent);margin-right:5px;vertical-align:-1px;border-radius:1px"></i>实际掉率（含保底）</span></div>
          <div class="hint" id="chartNote" style="margin-top:4px"></div>
        </div>
      </div>

      <div class="tstack">
        <div class="tpanel">
          <div class="tpanel-h">模拟设置 <small>SIMULATION</small></div>
          <div class="tpanel-b">
            <div class="rowf" style="align-items:flex-end">
              <label class="f" style="flex:1;margin:0;min-width:150px"><span>模拟次数 <em>100 ~ 2,000,000，可自己填</em></span>
                <input type="number" id="trials" min="100" max="2000000" step="1000" value="50000">
              </label>
              <label class="f" style="flex:1;margin:0;min-width:150px"><span>随机种子 <em>同种子结果可复现</em></span>
                <div style="display:flex;gap:5px"><input type="text" id="seed" value="20261227" style="font-family:var(--mono)"><button class="btn sm ghost" id="randSeed" title="随机换一个种子" style="flex:none;padding:0 8px">${GK.icon('reset', 13)}</button></div>
              </label>
            </div>
            <div class="g2" style="margin-top:8px">
              <label class="f"><span>单抽成本（用于期望货币消耗）</span><input type="number" id="costPer" value="100" min="0" step="any"></label>
              <label class="f"><span>累计概率曲线查看物品</span><select id="cdfItem"></select></label>
            </div>
            <div class="g2" style="margin-top:8px">
              <label class="f"><span>首次获得模拟上限 <em>单玩家最多抽数</em></span><input type="number" id="maxPull" value="300" min="1" max="100000" step="10"></label>
              <label class="f"><span>首次获得模拟玩家数 M <em>100 ~ 200000</em></span><input type="number" id="mcPlayers" value="10000" min="100" max="200000" step="1000"></label>
            </div>
            <div style="margin-top:8px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px">
              <label class="f"><span>空掉落判定时机</span><select id="emptyOrder"><option value="before">保底前：先判空（空掉吞保底）</option><option value="after">保底后：保底触发不被空掉吞</option></select></label>
              <label class="f"><span>十连计数方式</span><select id="tenMode"><option value="draw">按抽取次数（每 10 抽）</option><option value="round">按轮次（每 10 轮）</option></select></label>
            </div>
            <div style="margin-top:8px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px">
              <label class="f"><span>保底优先级</span><select id="pityPriority"><option value="first_ten_hard_soft">首抽 &gt; 十连 &gt; 硬保底 &gt; 软保底</option><option value="hard_soft_ten_first">硬保底 &gt; 软保底 &gt; 十连 &gt; 首抽</option></select></label>
              <label class="chk" style="padding:0"><input type="checkbox" id="emptyCountsPity" checked> 空掉落计入保底未出计数</label>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px" id="trPresets">
              <button class="chipbtn" data-tr="10000">1 万</button><button class="chipbtn" data-tr="50000">5 万</button><button class="chipbtn" data-tr="100000">10 万</button><button class="chipbtn" data-tr="500000">50 万</button><button class="chipbtn" data-tr="1000000">100 万</button><button class="chipbtn" data-tr="2000000">200 万</button>
            </div>
            <div class="hint" style="margin-top:10px">改完下方任意设置后点顶部橙色「开始模拟」生效；也可点上面的次数快捷按钮直接重跑。</div>
            <div class="stat-row" style="margin-top:12px">
              <div class="stat acc"><b id="sTime">—</b><span>本次耗时（毫秒）</span></div>
              <div class="stat"><b id="sDraws">—</b><span>总抽取次数</span></div>
            </div>
            <div class="stat-row" style="margin-top:8px">
              <div class="stat"><b id="sPity">—</b><span>保底触发次数</span></div>
              <div class="stat"><b id="sPityRate">—</b><span>保底占总抽取</span></div>
            </div>
            <div class="stat-row" style="margin-top:8px">
              <div class="stat"><b id="sEmpty">—</b><span>空掉落占比</span></div>
              <div class="stat"><b id="sQty">—</b><span>总发放数量</span></div>
            </div>
            <div class="rowf" style="margin-top:12px">
              <button class="btn sm" id="cpCsv">复制报表 CSV</button>
              <button class="btn sm ghost" id="dlCsv">下载 report.csv</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">获取所需抽数与误差 <small>PULLS TO OBTAIN · P50 / P90 / P99 · 95% CI（独立首次获得模拟）</small></div>
      <div class="tpanel-b flush">
        <div class="tbl-wrap" style="max-height:280px">
          <table class="tbl" id="statTbl"><thead><tr><th>分组</th><th>物品</th><th class="num">实际掉率/抽</th><th class="num">标准误</th><th class="num">95% 置信区间</th><th class="num">上限内获得率</th><th class="num">期望首抽次数（抽，截尾 ≥）</th><th class="num">P50</th><th class="num">P90</th><th class="num">P99</th><th class="num" id="thCost">期望成本（币，= 抽数 × 单抽成本）</th></tr></thead><tbody id="statBody"></tbody></table>
        </div>
      </div>
    </div>

    <div class="tpanel" style="margin-top:14px">
      <div class="tpanel-h">累计概率曲线 <small>P(至少获得 1 个) · 经验首次获得曲线</small><span class="ph-r"><span class="pill" id="cdfPill">—</span></span></div>
      <div class="tpanel-b">
        <div class="canvas-box"><canvas id="cvCdf" width="700" height="240"></canvas></div>
        <div class="hint" style="margin-top:6px">横轴为单个玩家在该分组的抽数（1 抽 = 1 次抽取判定，0 ~ 上限），纵轴为「至少获得 1 个该物品」的玩家比例；由独立的首次获得模拟对每个玩家逐抽统计，分母为玩家数 M，未在上限内获得的玩家按上限截尾，曲线终点即上限内获得率。</div>
      </div>
    </div>

    <div class="tpanel" style="margin-top:14px">
      <div class="tpanel-h">结果怎么读 <small>NOTES</small></div>
      <div class="tpanel-b">
        <div class="rule-box plain">
          <ul>
            <li><b>组内理论：</b>权重 ÷ 同组权重之和 × (1 − 空掉率)，不含保底。</li>
            <li><b>实际掉率/抽：</b>抽中该物品的次数 ÷ 该分组总抽取次数（单抽，不是按模拟轮次）。</li>
            <li><b>标准误与 95% 置信区间：</b>标准误 = √(p(1−p)/该组总抽取次数)，区间 = 实际掉率 ± 1.96 × 标准误，截断在 0% ~ 100%；次数越大区间越窄。</li>
            <li><b>首次获得模拟：</b>每个分组独立模拟 M 名玩家，每名玩家从零开始按该组规则逐抽，直到所有物品首次命中或达到「首次获得模拟上限」。</li>
            <li><b>期望首抽次数（抽，截尾 ≥）：</b>每个分组独立模拟 M 名玩家，每名玩家从零开始按该组规则逐抽，直到所有物品首次命中或达到「首次获得模拟上限」；未在上限内获得的玩家按上限截尾计入均值，所以真实期望若超过上限时显示为「≥ 上限」；上限内获得率 = 上限内至少获得 1 个的玩家 ÷ M。</li>
            <li><b>期望成本（币）：</b>期望首抽次数 × 单抽成本（在右侧模拟设置里填，默认 100 币/抽），表头会写出当前使用的单抽成本；它不是独立模拟出来的另一个量，抽数越大成本越高。</li>
            <li><b>P50 / P90 / P99：</b>经验分位数，表示有 50% / 90% / 99% 的玩家在该抽数内首次获得；上限内不足该比例时显示「&gt; 上限」。</li>
          </ul>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var DEMO = [
    { group: '普通掉落', id: 'GOLD', name: '金币袋', rarity: '普通', weight: 50, qtyMin: 1, qtyMax: 3, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 },
    { group: '普通掉落', id: 'POTION', name: '回复药水', rarity: '普通', weight: 30, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 },
    { group: '普通掉落', id: 'IRON_SWORD', name: '铁剑', rarity: '精良', weight: 15, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 },
    { group: '普通掉落', id: 'RARE_MAT', name: '稀有材料', rarity: '稀有', weight: 5, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 15, softStep: 2, ten: 1, first: 0 },
    { group: 'Boss 宝箱', id: 'DUSK_ORE', name: '暮铁矿', rarity: '精良', weight: 50, qtyMin: 1, qtyMax: 2, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 },
    { group: 'Boss 宝箱', id: 'SHADOW_CRY', name: '暗影水晶', rarity: '稀有', weight: 40, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 },
    { group: 'Boss 宝箱', id: 'DARK_PURPLE', name: '暗紫晶体', rarity: '史诗', weight: 8, qtyMin: 1, qtyMax: 1, pity: 25, softStart: 0, softStep: 0, ten: 0, first: 0 },
    { group: 'Boss 宝箱', id: 'DARK_STAFF', name: '暗紫法杖', rarity: '传说', weight: 2, qtyMin: 1, qtyMax: 1, pity: 80, softStart: 0, softStep: 0, ten: 0, first: 0 }
  ];
  var items = [], groupCfg = {}, lastRes = null, sortState = { key: '', dir: 1 }, itemRef = {};
  var MAX_ITEMS = 200, MAX_TRIALS = 2000000, MIN_TRIALS = 100, CHART_MAX = 200;
  var delGuard = null;
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function esc(s) { return GK.esc(s); }
  function hashSeed(str) {
    str = String(str == null ? '' : str);
    if (/^\d+$/.test(str)) return (parseInt(str, 10) >>> 0) || 1;
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return (h || 1) >>> 0;
  }
  function numOr(v, def) { var x = parseFloat(v); return isFinite(x) ? x : def; }
  function randIntR(rng, lo, hi) { lo = Math.floor(lo); hi = Math.floor(hi); if (hi <= lo) return lo; return lo + Math.floor(rng() * (hi - lo + 1)); }

  /* ---------- 物品表参照：按物品ID带出名称 / 品质 / 基础价值，并检查缺失ID ---------- */
  function normColKey(k) { return String(k == null ? '' : k).replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_\-()（）]/g, ''); }
  function hasItemRef() { return Object.keys(itemRef).length > 0; }
  function lookupItemRef(id) { return itemRef[String(id == null ? '' : id).trim()] || null; }
  function parseItemRefText(text) {
    text = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim();
    if (!text) return [];
    var out = [], seen = {};
    function pushRow(o) {
      if (!o || typeof o !== 'object') return;
      var map = {};
      Object.keys(o).forEach(function (k) { map[normColKey(k)] = o[k]; });
      function pick(keys) { for (var i = 0; i < keys.length; i++) { var v = map[keys[i]]; if (v != null && String(v).trim() !== '') return String(v).trim(); } return ''; }
      var id = pick(['物品id', 'id', 'itemid', '编号']);
      if (!id || seen[id]) return;
      seen[id] = 1;
      var val = pick(['基础价值', '价值', '价格', 'value', 'price']);
      var wv = pick(['权重', 'weight']);
      out.push({ id: id, name: pick(['名称', '物品名称', 'name']), type: pick(['类型', 'type', '分类']), rarity: pick(['品质', '稀有度', 'rarity', 'quality']), value: val === '' ? '' : numOr(val, val), weight: wv === '' ? '' : numOr(wv, 10), dropGroup: pick(['掉落分组', '掉落组', '分组', 'dropgroup', 'group']) });
    }
    var js = null;
    try { js = JSON.parse(text); } catch (e) { js = null; }
    if (js) {
      var arr = Array.isArray(js) ? js : (Array.isArray(js.items) ? js.items : (js.state && js.state.items ? js.state.items : null));
      if (Array.isArray(arr)) arr.forEach(pushRow);
      return out;
    }
    var grid = GK.csvParse(text);
    if (!grid || grid.length < 2) return [];
    var heads = (grid[0] || []).map(normColKey);
    function col(aliases) { for (var i = 0; i < heads.length; i++) if (aliases.indexOf(heads[i]) >= 0) return i; return -1; }
    var ci = { id: col(['物品id', 'id', 'itemid', '编号']), name: col(['名称', '物品名称', 'name']), type: col(['类型', 'type', '分类']), rarity: col(['品质', '稀有度', 'rarity', 'quality']), value: col(['基础价值', '价值', '价格', 'value', 'price']), weight: col(['权重', 'weight']), dropGroup: col(['掉落分组', '掉落组', '分组', 'dropgroup', 'group']) };
    if (ci.id < 0) return [];
    for (var r = 1; r < grid.length; r++) {
      var row = grid[r] || []; if (!String(row[ci.id] == null ? '' : row[ci.id]).trim()) continue;
      pushRow({ id: row[ci.id], name: ci.name >= 0 ? row[ci.name] : '', type: ci.type >= 0 ? row[ci.type] : '', rarity: ci.rarity >= 0 ? row[ci.rarity] : '', value: ci.value >= 0 ? row[ci.value] : '', weight: ci.weight >= 0 ? row[ci.weight] : '', dropGroup: ci.dropGroup >= 0 ? row[ci.dropGroup] : '' });
    }
    return out;
  }
  function rarityWeight(r) {
    var map = { '普通': 50, '精良': 30, '稀有': 15, '史诗': 6, '传说': 2 };
    return map[String(r == null ? '' : r).trim()] || 10;
  }
  function itemWeightOf(x, mode) {
    if (mode === 'rarity') return rarityWeight(x && x.rarity);
    var w = numOr(x && x.weight, 10);
    return w > 0 ? w : 10;
  }
  function applyItemRef(list, source, quiet, mode) {
    if (!list || !list.length) { if (!quiet) GK.toast('没有解析到有效物品行：需要表头包含「物品ID / id」', 'err'); return false; }
    var wmode = mode || (($('#itemWeightMode') && $('#itemWeightMode').value) || 'item');
    var map = {};
    list.forEach(function (x) { if (x && x.id) map[String(x.id).trim()] = x; });
    itemRef = map;
    var autoRows = 0;
    if (!items.length) {
      list.forEach(function (x) {
        if (!x || !String(x.id || '').trim()) return;
        var g = String(x.dropGroup || x.group || '普通掉落').trim() || '普通掉落';
        var w = itemWeightOf(x, wmode);
        items.push({ group: g, id: String(x.id).trim(), name: x.name || '', rarity: x.rarity || '普通', weight: w, value: x.value === '' || x.value == null ? '' : x.value, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 });
        autoRows++;
      });
      if (autoRows) source = (source ? source + '，' : '') + '空表按物品表生成 ' + autoRows + ' 行（' + (wmode === 'rarity' ? '权重按品质映射' : '权重采用物品表权重') + '）';
    }
    var matched = 0, filled = 0;
    items.forEach(function (it) {
      var ref = it.id ? lookupItemRef(it.id) : null;
      if (!ref) return;
      matched++;
      var changed = false;
      if (ref.name && it.name !== ref.name) { it.name = ref.name; changed = true; }
      if (ref.rarity && it.rarity !== ref.rarity) { it.rarity = ref.rarity; changed = true; }
      if (ref.value !== '' && ref.value != null) { var nv = numOr(ref.value, it.value); if (it.value !== nv) { it.value = nv; changed = true; } }
      if (wmode !== 'keep') {
        var rw = itemWeightOf(ref, wmode);
        if (it.weight !== rw) { it.weight = rw; changed = true; }
      }
      if (changed) filled++;
    });
    var missIds = [];
    items.forEach(function (it) { if (it.id && !lookupItemRef(it.id) && missIds.indexOf(it.id) < 0) missIds.push(it.id); });
    renderTable();
    var msg = '当前物品表 ' + Object.keys(itemRef).length + ' 件' + (source ? '（' + source + '）' : '') + '，匹配 ' + matched + ' 件' + (missIds.length ? '，' + missIds.length + ' 个ID找不到（已标红）' : '，全部命中') + '，权重：' + (wmode === 'rarity' ? '按品质映射' : (wmode === 'keep' ? '保留原有权重' : '采用物品表权重')) + '。';
    if ($('#itemMsg')) $('#itemMsg').textContent = msg;
    if (!quiet) GK.toast('已挂入物品表：' + msg, missIds.length ? 'err' : '');
    if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false });
    return true;
  }
  function toolItemRows() {
    var saved = GK.toolStore('item-table').get('state', null), arr = null;
    if (saved) {
      if (Array.isArray(saved.items)) arr = saved.items;
      else if (saved.p && saved.p[0] && Array.isArray(saved.p[0].items)) arr = saved.p[0].items;
      else if (saved.state && saved.state.p && saved.state.p[0] && Array.isArray(saved.state.p[0].items)) arr = saved.state.p[0].items;
    }
    return arr && arr.length ? arr : null;
  }
  function readItemRefFromTool(notify) {
    var arr = toolItemRows();
    if (!arr) { if (notify) GK.toast('物品表工具里还没有保存的数据：先打开「物品表 / 道具表」载入示例或添加物品，它会自动保存', 'err'); return false; }
    var lines = [['物品ID', '名称', '类型', '品质', '基础价值', '权重', '掉落分组']].concat(arr.map(function (x) { return [x.id, x.name, x.type, x.rarity, x.value == null ? '' : x.value, x.weight == null ? 10 : x.weight, x.dropGroup || '']; }));
    if ($('#itemArea')) $('#itemArea').value = GK.csvEncode(lines);
    return applyItemRef(arr, '物品表工具', !notify);
  }

  function getGroups() {
    var groups = [];
    items.forEach(function (it) {
      var g = String(it.group == null ? '' : it.group).trim() || '未分组';
      it.group = g;
      if (groups.indexOf(g) < 0) groups.push(g);
      ensureCfg(g);
    });
    return groups;
  }
  function ensureCfg(g) {
    if (!groupCfg[g]) groupCfg[g] = { emptyPct: 0, drawsMin: 1, drawsMax: 1 };
    return groupCfg[g];
  }
  function uniqueGroupName(base) {
    var groups = getGroups(), n = 1, name = base;
    while (groups.indexOf(name) >= 0) { n++; name = base + ' ' + n; }
    return name;
  }
  function getTrials() { return Math.max(MIN_TRIALS, Math.min(MAX_TRIALS, Math.floor(numOr($('#trials').value, 50000)))); }
  function syncTrialsUI() {
    var v = getTrials();
    Array.prototype.forEach.call(root.querySelectorAll('#trPresets .chipbtn'), function (b) { b.classList.toggle('on', +b.dataset.tr === v); });
  }

  function renderGroupBar() {
    var groups = getGroups(), h = '';
    groups.forEach(function (g) {
      var n = items.filter(function (it) { return it.group === g; }).length;
      var c = ensureCfg(g);
      h += '<span class="grp-item">' +
        '<input class="grp-name" data-g="' + esc(g) + '" value="' + esc(g) + '" style="width:' + Math.max(52, g.length * 14 + 14) + 'px" title="直接修改分组名">' +
        '<span class="grp-count" title="组内物品数">' + n + ' 件</span>' +
        '<span class="grp-field gf-empty"><span class="grp-unit">空掉</span><input type="number" class="grp-empty" data-g="' + esc(g) + '" min="0" max="100" step="any" value="' + c.emptyPct + '" title="该分组每次抽取什么都不掉的概率 %"><span class="grp-unit">%</span></span>' +
        '<span class="grp-field gf-qty"><span class="grp-unit">每次</span><input type="number" class="grp-dmin" data-g="' + esc(g) + '" min="1" step="1" value="' + c.drawsMin + '" title="每次最少抽几件"><span class="grp-unit">~</span><input type="number" class="grp-dmax" data-g="' + esc(g) + '" min="1" step="1" value="' + c.drawsMax + '" title="每次最多抽几件"><span class="grp-unit">件</span></span>' +
        '<button class="grp-del" data-gdel="' + esc(g) + '" title="删除该分组及其中 ' + n + ' 件物品（需再点一次确认）">×</button></span>';
    });
    $('#grpBar').innerHTML = h || '<span class="muted" style="font-size:12px">还没有分组</span>';
  }

  function renderTable() {
    var groups = getGroups();
    var order = items.map(function (_, i) { return i; });
    if (sortState.key) {
      order.sort(function (a, b) {
        var A = items[a], B = items[b], ka = sortState.key, va, vb;
        if (ka === 'name') { va = A.name || ''; vb = B.name || ''; return sortState.dir * va.localeCompare(vb, 'zh-CN'); }
        if (ka === 'weight') { va = A.weight || 0; vb = B.weight || 0; return sortState.dir * (va - vb); }
        if (ka === 'theo') { va = A._theo || 0; vb = B._theo || 0; return sortState.dir * (va - vb); }
        if (ka === 'cnt') { va = lastRes ? lastRes.counts[a] || 0 : 0; vb = lastRes ? lastRes.counts[b] || 0 : 0; return sortState.dir * (va - vb); }
        if (ka === 'act') { va = itemActualRate(a); vb = itemActualRate(b); return sortState.dir * (va - vb); }
        if (ka === 'dev') { va = itemActualRate(a) - (A._theo || 0); vb = itemActualRate(b) - (B._theo || 0); return sortState.dir * (va - vb); }
        return a - b;
      });
    }
    var h = '', hasRef = hasItemRef(), missIds = [], missSeen = {};
    order.forEach(function (i) {
      var it = items[i];
      var muted = (it.weight <= 0);
      var ref = hasRef && it.id ? lookupItemRef(it.id) : null;
      var missing = !!(hasRef && it.id && !ref);
      if (missing && !missSeen[it.id]) { missSeen[it.id] = 1; missIds.push(it.id); }
      var idTitle = missing ? '物品表中找不到该物品ID' : (ref ? '物品表：' + ref.name + ' · ' + (ref.rarity || '—') + ' · 基础价值 ' + (ref.value === '' || ref.value == null ? '—' : ref.value) : '');
      var opts = groups.map(function (g) { return '<option value="' + esc(g) + '"' + (g === it.group ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '<option value="__new__">＋ 新建分组…</option>';
      h += '<tr data-i="' + i + '"' + (muted ? ' style="opacity:.55"' : '') + (missing ? ' class="row-miss"' : '') + '>' +
        '<td><select data-k="group" title="给这个物品换分组，或新建一个分组" style="height:26px;padding:1px 4px;font-size:12px;width:100%">' + opts + '</select></td>' +
        '<td><input type="text" data-k="id" value="' + esc(it.id || '') + '" placeholder="ID" class="' + (missing ? 'id-missing' : '') + '" title="' + esc(idTitle) + '" style="height:26px;padding:2px 5px;font-size:11.5px;width:100%;font-family:var(--mono)"></td>' +
        '<td><input type="text" data-k="name" value="' + esc(it.name) + '" title="' + esc(ref ? '物品表带出：' + ref.name : '') + '" style="height:26px;padding:2px 6px;font-size:12px;width:100%"></td>' +
        '<td><input type="text" data-k="rarity" value="' + esc(it.rarity || '') + '" placeholder="品质" style="height:26px;padding:2px 5px;font-size:11.5px;width:100%"></td>' +
        '<td><input type="number" data-k="value" min="0" step="any" value="' + (it.value === '' || it.value == null ? '' : it.value) + '" placeholder="—" title="基础价值：从物品表带出，仅供参考，不参与掉率/保底计算" style="height:26px;padding:2px 5px;font-size:12px;width:100%"></td>' +
        '<td><input type="number" data-k="weight" min="0" step="any" value="' + it.weight + '" style="height:26px;padding:2px 6px;font-size:12px;width:100%"></td>' +
        '<td><div style="display:flex;gap:2px;align-items:center"><input type="number" data-k="qtyMin" min="1" step="1" value="' + (it.qtyMin || 1) + '" style="height:26px;padding:1px 3px;font-size:11px;width:42px"><span class="muted">~</span><input type="number" data-k="qtyMax" min="1" step="1" value="' + (it.qtyMax || 1) + '" style="height:26px;padding:1px 3px;font-size:11px;width:42px"></div></td>' +
        '<td><input type="number" data-k="pity" min="0" step="1" value="' + (it.pity || 0) + '" title="连续 N 次未出后必出；0 = 无硬保底" style="height:26px;padding:2px 6px;font-size:12px;width:100%"></td>' +
        '<td><div style="display:flex;gap:2px;align-items:center"><input type="number" data-k="softStart" min="0" step="1" value="' + (it.softStart || 0) + '" title="第 N 次未出起开始提升概率；0 = 关闭" style="height:26px;padding:1px 3px;font-size:11px;width:46px"><span class="muted">/</span><input type="number" data-k="softStep" min="0" step="any" value="' + (it.softStep || 0) + '" title="每多一次未出，概率 +X%" style="height:26px;padding:1px 3px;font-size:11px;width:46px"></div></td>' +
        '<td style="text-align:center"><input type="checkbox" data-k="ten" ' + (it.ten ? 'checked' : '') + ' title="每 10 次该分组抽取至少出 1 个"></td>' +
        '<td style="text-align:center"><input type="checkbox" data-k="first" ' + (it.first ? 'checked' : '') + ' title="模拟开始的第一次该分组抽取必出"></td>' +
        '<td class="num" data-c="theo">—</td><td class="num" data-c="cnt">—</td><td class="num" data-c="act">—</td><td class="num" data-c="dev">—</td>' +
        '<td><button class="btn xs ghost" data-k="del" title="删除此物品">×</button></td></tr>';
    });
    $('#wtBody').innerHTML = h || '<tr><td colspan="16" class="muted" style="padding:14px">还没有物品，点击右上角“添加物品”或上方“新建分组”。</td></tr>';
    renderGroupBar();
    var warn = $('#idWarn');
    if (hasRef && missIds.length) {
      warn.style.display = ''; warn.className = 'wt-warn';
      warn.innerHTML = '<b>物品表校验：</b>有 ' + missIds.length + ' 个物品ID在物品表中找不到，已在表中标红：<span class="mono">' + esc(missIds.slice(0, 8).join('、')) + (missIds.length > 8 ? ' 等' : '') + '</span>';
    } else if (hasRef) {
      warn.style.display = ''; warn.className = 'wt-warn ok';
      warn.textContent = '物品表校验通过：当前 ' + items.length + ' 件物品的 ID 都能在物品表（' + Object.keys(itemRef).length + ' 件）里找到。';
    } else { warn.style.display = 'none'; }
    var ip = $('#itemRefPill');
    if (ip) {
      var rc = Object.keys(itemRef).length;
      ip.textContent = hasRef ? ('物品表 ' + rc + ' 件' + (missIds.length ? ' · 缺 ' + missIds.length : ' · 匹配')) : '未挂物品表';
      ip.className = 'pill' + (!hasRef ? ' muted-pill' : (missIds.length ? ' acc' : ''));
    }
    // 表头排序标记
    Array.prototype.forEach.call(root.querySelectorAll('#wtbl th[data-sort]'), function (th) {
      var k = th.dataset.sort, base = th.textContent.replace(/[▲▼]\s*$/, '').trim();
      th.style.cursor = 'pointer';
      th.textContent = base + (sortState.key === k ? (sortState.dir > 0 ? ' ▲' : ' ▼') : ' ⇅');
    });
    $('#tblPill').textContent = items.length + ' 件 · ' + groups.length + ' 组';
    // 累计概率曲线下拉：没有物品时给出明确的暂无数据占位，而不是空白下拉
    var sel = $('#cdfItem'), prev = sel.value;
    if (!items.length) {
      sel.innerHTML = '<option value="">暂无数据</option>';
      sel.value = '';
      sel.disabled = true;
      sel.title = '先在上方添加物品，或点「载入示例」后再选择要查看的物品';
    } else {
      sel.disabled = false;
      sel.title = '';
      sel.innerHTML = items.map(function (it, i) { return '<option value="' + i + '">' + esc((it.group || '') + ' / ' + (it.name || ('物品' + (i + 1)))) + '</option>'; }).join('');
      if (prev && items[+prev]) sel.value = prev;
    }
  }

function readSimOptions() {
    var priority = $('#pityPriority').value === 'hard_soft_ten_first' ? ['hard', 'soft', 'ten', 'first'] : ['first', 'ten', 'hard', 'soft'];
    return {
      emptyOrder: $('#emptyOrder').value === 'after' ? 'after' : 'before',
      emptyCountsPity: $('#emptyCountsPity').checked,
      tenMode: $('#tenMode').value === 'round' ? 'round' : 'draw',
      priority: priority,
      maxPull: Math.max(1, Math.min(100000, Math.floor(numOr($('#maxPull').value, 300)))),
      M: Math.max(100, Math.min(200000, Math.floor(numOr($('#mcPlayers').value, 10000))))
    };
  }
  function makeGroupState(gr) { return { tenSeq: 0, tenHas: false, drawNo: 0, miss: new Float64Array(gr.items.length) }; }
  function advanceTen(st) { st.tenSeq++; if (st.tenSeq > 10) { st.tenSeq = 1; st.tenHas = false; } }
  function pickBestWeight(gr, pred) {
    var best = -1, bestW = -1;
    for (var k = 0; k < gr.items.length; k++) { var node = gr.items[k]; if (pred(node, k) && node.weight > bestW) { bestW = node.weight; best = k; } }
    return best;
  }
  function chooseItem(gr, st, rng, priority) {
    for (var pi = 0; pi < priority.length; pi++) {
      var level = priority[pi], pick = -1;
      if (level === 'first') { if (st.drawNo === 1) pick = pickBestWeight(gr, function (node) { return node.first; }); }
      else if (level === 'ten') { if (st.tenSeq === 10 && !st.tenHas) pick = pickBestWeight(gr, function (node) { return node.ten; }); }
      else if (level === 'hard') { pick = pickBestWeight(gr, function (node, k) { return node.pity > 0 && st.miss[k] >= node.pity; }); }
      else if (level === 'soft') {
        var bestW = -1;
        for (var k = 0; k < gr.items.length; k++) {
          var node = gr.items[k];
          if (node.sStart > 0 && node.sStep > 0 && st.miss[k] >= node.sStart) {
            var prob = Math.min(0.98, (st.miss[k] - node.sStart + 1) * node.sStep / 100);
            if (rng() < prob && node.weight > bestW) { bestW = node.weight; pick = k; }
          }
        }
      }
      if (pick >= 0) return { local: pick, node: gr.items[pick], reason: level };
    }
    var r = rng() * gr.total, acc = 0, chosen = gr.items[gr.items.length - 1], li = gr.items.length - 1;
    for (var j = 0; j < gr.items.length; j++) { acc += gr.items[j].weight; if (r < acc) { chosen = gr.items[j]; li = j; break; } }
    return { local: li, node: chosen, reason: 'normal' };
  }
  function drawOne(gr, st, rng, cfg) {
    st.drawNo++;
    function rollEmpty() { return rng() * 100 < gr.emptyPct; }
    function applyEmpty() { if (cfg.emptyCountsPity) for (var k = 0; k < gr.items.length; k++) st.miss[k]++; }
    if (cfg.emptyOrder === 'before' && rollEmpty()) { applyEmpty(); return null; }
    var res = chooseItem(gr, st, rng, cfg.priority);
    if (cfg.emptyOrder === 'after' && res.reason === 'normal' && rollEmpty()) { applyEmpty(); return null; }
    if (res.node.ten) st.tenHas = true;
    for (var k = 0; k < gr.items.length; k++) { if (k === res.local) st.miss[k] = 0; else st.miss[k]++; }
    return res;
  }
  function finalizeFirstStats(fs) {
    var M = fs.M, maxPull = fs.maxPull, run = 0, sum = 0, k;
    for (k = 1; k <= maxPull; k++) { run += fs.hist[k]; fs.cum[k] = run; sum += k * fs.hist[k]; }
    fs.cum[0] = 0; fs.got = run; fs.notGot = fs.hist[0]; fs.gotRate = M > 0 ? fs.got / M : 0;
    fs.censored = fs.notGot > 0;
    fs.mean = M > 0 ? (sum + maxPull * fs.notGot) / M : 0;
    fs.quantile = function (prob) {
      var need = Math.ceil(prob * M);
      if (need <= 0) return 1;
      if (run < need) return null;
      var lo = 1, hi = maxPull;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (fs.cum[mid] >= need) hi = mid; else lo = mid + 1; }
      return lo;
    };
    fs.p50 = fs.quantile(0.5); fs.p90 = fs.quantile(0.9); fs.p99 = fs.quantile(0.99);
  }
  function runSim() {
    getGroups();
    if (!items.length) { lastRes = null; updateChartEmpty(); $('#statBody').innerHTML = '<tr><td colspan="11" class="muted">没有物品，先载入示例或添加物品</td></tr>'; $('#cdfPill').textContent = '—'; showError('请至少添加 1 个物品（可点右上角「载入示例」试用示例配置）。'); return; }
    var cfgOpt = readSimOptions();
    var groupMap = {}, groupOrder = [];
    items.forEach(function (it, itemIdx) {
      it._w = Math.max(0, numOr(it.weight, 0));
      it._p = Math.max(0, Math.floor(numOr(it.pity, 0)));
      it._sStart = Math.max(0, Math.floor(numOr(it.softStart, 0)));
      it._sStep = Math.max(0, numOr(it.softStep, 0));
      it._qMin = Math.max(1, Math.floor(numOr(it.qtyMin, 1)));
      it._qMax = Math.max(it._qMin, Math.floor(numOr(it.qtyMax, it._qMin)));
      it._theo = 0;
      if (it._w <= 0) return;
      var gname = (it.group || '未分组').trim() || '未分组';
      if (!groupMap[gname]) { groupMap[gname] = { name: gname, items: [], total: 0, totalDraws: 0 }; groupOrder.push(gname); }
      var g = groupMap[gname];
      var node = { idx: itemIdx, weight: it._w, pity: it._p, sStart: it._sStart, sStep: it._sStep, ten: !!it.ten, first: !!it.first, name: it.name, qMin: it._qMin, qMax: it._qMax };
      g.items.push(node); g.total += node.weight;
    });
    if (!groupOrder.length) { showError('所有物品权重都为 0，无法抽取，请至少给一个物品设置正权重。'); return; }
    var groups = groupOrder.map(function (k) { return groupMap[k]; });
    var groupOf = new Array(items.length);
    items.forEach(function (it, i) {
      var gn = (it.group || '未分组').trim() || '未分组';
      if (groupMap[gn]) groupOf[i] = groupMap[gn];
    });
    groups.forEach(function (gr) {
      var c = groupCfg[gr.name] || {};
      gr.emptyPct = Math.max(0, Math.min(100, numOr(c.emptyPct, 0)));
      gr.drawsMin = Math.max(1, Math.floor(numOr(c.drawsMin, 1)));
      gr.drawsMax = Math.max(gr.drawsMin, Math.floor(numOr(c.drawsMax, gr.drawsMin)));
      gr.totalDraws = 0;
      gr.items.forEach(function (node) { node.theo = node.weight / gr.total * (1 - gr.emptyPct / 100); items[node.idx]._theo = node.theo; });
    });
    var N = getTrials();
    var seedVal = hashSeed($('#seed').value);
    var rng = GK.mulberry32(seedVal);
    var counts = new Float64Array(items.length);
    var qtySum = new Float64Array(items.length);
    var t0 = performance.now();
    var pityHits = 0, totalDraws = 0, emptyHits = 0;
    for (var t = 0; t < N; t++) {
      for (var gi = 0; gi < groups.length; gi++) {
        var gr = groups[gi];
        if (!gr.state) gr.state = makeGroupState(gr);
        var draws = randIntR(rng, gr.drawsMin, gr.drawsMax);
        if (cfgOpt.tenMode === 'round') advanceTen(gr.state);
        for (var d = 0; d < draws; d++) {
          if (cfgOpt.tenMode === 'draw') advanceTen(gr.state);
          totalDraws++; gr.totalDraws++;
          var res = drawOne(gr, gr.state, rng, cfgOpt);
          if (!res) { emptyHits++; continue; }
          if (res.reason !== 'normal') pityHits++;
          counts[res.node.idx]++;
          qtySum[res.node.idx] += randIntR(rng, res.node.qMin, res.node.qMax);
        }
      }
    }
    // 独立首次获得模拟：每个分组从零开始模拟 M 名玩家逐抽，直到组内物品全部首次命中或达到上限
    var M = cfgOpt.M, maxPull = cfgOpt.maxPull;
    var firstStats = {};
    groups.forEach(function (gr) {
      gr.items.forEach(function (node) { firstStats[node.idx] = { hist: new Float64Array(maxPull + 1), cum: new Float64Array(maxPull + 1), M: M, maxPull: maxPull }; });
    });
    groups.forEach(function (gr, gi) {
      var klen = gr.items.length;
      var rng2 = GK.mulberry32((((seedVal ^ 0x9e3779b9) + Math.imul(gi + 1, 2654435761)) >>> 0) || 1);
      var hists = gr.items.map(function (node) { return firstStats[node.idx].hist; });
      var firstP = new Int32Array(klen);
      for (var p = 0; p < M; p++) {
        firstP.fill(0);
        var st = makeGroupState(gr);
        var gotCount = 0, pulls = 0;
        while (pulls < maxPull && gotCount < klen) {
          var draws2 = randIntR(rng2, gr.drawsMin, gr.drawsMax);
          if (cfgOpt.tenMode === 'round') advanceTen(st);
          for (var d2 = 0; d2 < draws2 && pulls < maxPull && gotCount < klen; d2++) {
            if (cfgOpt.tenMode === 'draw') advanceTen(st);
            var res2 = drawOne(gr, st, rng2, cfgOpt);
            pulls++;
            if (res2) { if (!firstP[res2.local]) { firstP[res2.local] = pulls; gotCount++; } }
          }
        }
        for (var kk = 0; kk < klen; kk++) hists[kk][firstP[kk] > 0 ? firstP[kk] : 0]++;
      }
      gr.items.forEach(function (node) { finalizeFirstStats(firstStats[node.idx]); });
    });
    var elapsed = performance.now() - t0;
    lastRes = { N: N, counts: counts, qtySum: qtySum, groups: groups, groupOf: groupOf, firstStats: firstStats, cfg: cfgOpt, M: M, maxPull: maxPull, elapsed: elapsed, pityHits: pityHits, totalDraws: totalDraws, emptyHits: emptyHits, seed: $('#seed').value };
    showError(null);
    Array.prototype.forEach.call(root.querySelectorAll('#wtBody tr[data-i]'), function (tr) {
      var i = +tr.dataset.i, it = items[i];
      var g = groupOf[i];
      var theo = (g && it._w > 0) ? it._w / g.total * (1 - g.emptyPct / 100) : 0;
      var cnt = counts[i], act = g && g.totalDraws > 0 ? cnt / g.totalDraws : 0;
      var dev = (act - theo) * 100;
      var cellT = tr.querySelector('[data-c="theo"]'), cellC = tr.querySelector('[data-c="cnt"]'), cellA = tr.querySelector('[data-c="act"]'), cellD = tr.querySelector('[data-c="dev"]');
      cellT.innerHTML = '<b>' + GK.round(theo * 100, 3) + '%</b>';
      cellC.textContent = cnt.toLocaleString();
      cellA.innerHTML = '<b>' + GK.round(act * 100, 3) + '%</b>';
      var cls = Math.abs(dev) < 0.15 ? 'muted' : dev > 0 ? 'delta-up' : 'delta-down';
      cellD.innerHTML = '<span class="' + cls + '">' + (dev >= 0 ? '+' : '') + GK.round(dev, 3) + ' pp</span>';
      if (it._w <= 0) { cellT.textContent = '—'; cellA.textContent = '—'; cellD.textContent = '—'; }
    });
    $('#sTime').textContent = GK.fmt(elapsed, 1) + ' ms';
    $('#sDraws').textContent = totalDraws.toLocaleString();
    $('#sPity').textContent = pityHits.toLocaleString();
    $('#sPityRate').textContent = GK.round(pityHits / Math.max(1, totalDraws) * 100, 3) + '%';
    $('#sEmpty').textContent = GK.round(emptyHits / Math.max(1, totalDraws) * 100, 2) + '%';
    $('#sQty').textContent = Math.round(Array.prototype.reduce.call(qtySum, function (a, b) { return a + b; }, 0)).toLocaleString();
    $('#chartPill').textContent = N.toLocaleString() + ' 次模拟 · 种子 ' + $('#seed').value;
    syncTrialsUI();
    renderStatTable();
    drawChart();
    drawCdf();
  }
  function showError(msg) {
    var el = root.querySelector('#simErr');
    if (!msg) { if (el) { el.style.display = 'none'; el.textContent = ''; } return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'simErr'; el.className = 'tnote err'; el.style.marginTop = '10px';
      var presets = $('#trPresets');
      presets.parentNode.insertBefore(el, presets.nextSibling);
    }
    el.style.display = '';
    el.textContent = '注意：' + msg;
  }
  function itemActualRate(i) {
    if (!lastRes || !lastRes.groupOf || !lastRes.groupOf[i]) return 0;
    var gr = lastRes.groupOf[i];
    return gr.totalDraws > 0 ? (lastRes.counts[i] || 0) / gr.totalDraws : 0;
  }
  function itemStats(i) {
    if (!lastRes || !lastRes.groupOf || !lastRes.groupOf[i]) return null;
    var gr = lastRes.groupOf[i], draws = Math.max(0, gr.totalDraws || 0), cnt = lastRes.counts[i] || 0;
    var p = draws > 0 ? cnt / draws : 0;
    var se = Math.sqrt(Math.max(0, p * (1 - p)) / Math.max(1, draws));
    var lo = Math.max(0, p - 1.96 * se), hi = Math.min(1, p + 1.96 * se);
    var fs = lastRes.firstStats ? lastRes.firstStats[i] : null;
    return { gr: gr, draws: draws, cnt: cnt, p: p, se: se, lo: lo, hi: hi, fs: fs, gotRate: fs && fs.M > 0 ? fs.got / fs.M : 0 };
  }
  function renderStatTable() {
    if (!lastRes) return;
    var cost = Math.max(0, numOr($('#costPer').value, 100));
    var h = '';
    lastRes.groups.forEach(function (gr) {
      gr.items.forEach(function (node) {
        var i = node.idx, it = items[i], st = itemStats(i), fs = st.fs;
        var gotTxt = fs ? GK.round(st.gotRate * 100, 2) + '%' : '—';
        var meanTxt = fs ? ((fs.censored ? '≥ ' : '') + GK.fmt(fs.mean, 1) + ' 抽') : '—';
        var qTxt = function (q) { if (!fs) return '—'; return q == null ? '&gt; ' + fs.maxPull : q + ' 抽'; };
        var costTxt = fs ? ((fs.censored ? '≥ ' : '') + GK.fmt(fs.mean * cost, 0) + ' 币') : '—';
        h += '<tr><td>' + esc(gr.name) + '</td><td>' + esc(it.name || ('物品' + (i + 1))) + (it.rarity ? ' <span class="pill">' + esc(it.rarity) + '</span>' : '') + '</td>' +
          '<td class="num">' + GK.round(st.p * 100, 3) + '%</td><td class="num">' + GK.round(st.se * 100, 4) + ' pp</td>' +
          '<td class="num">[' + GK.round(st.lo * 100, 2) + '%, ' + GK.round(st.hi * 100, 2) + '%]</td>' +
          '<td class="num">' + gotTxt + '</td>' +
          '<td class="num">' + meanTxt + '</td>' +
          '<td class="num">' + qTxt(fs ? fs.p50 : null) + '</td>' +
          '<td class="num">' + qTxt(fs ? fs.p90 : null) + '</td>' +
          '<td class="num">' + qTxt(fs ? fs.p99 : null) + '</td>' +
          '<td class="num">' + costTxt + '</td></tr>';
      });
    });
    $('#statBody').innerHTML = h || '<tr><td colspan="11" class="muted">没有可统计的物品</td></tr>';
    var thc = $('#thCost'); if (thc) thc.textContent = '期望成本（币，= 期望首抽次数 × 单抽成本 ' + GK.fmt(cost, 0) + '）';
  }
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; }
  function updateChartEmpty() {
    var em = $('#chartEmpty'), wrap = $('#cvWrap');
    var has = !!lastRes;
    if (em) em.hidden = has;
    if (wrap) { wrap.style.display = has ? '' : 'none'; wrap.classList.toggle('cv-empty', !has); }
    var cp = $('#chartPill'); if (cp) cp.textContent = has ? '已计算' : '等待模拟';
    var legend = $('#chartLegend'); if (legend) legend.style.display = has ? 'flex' : 'none';
    var note = $('#chartNote'); if (note && !has) note.textContent = '';
  }
  function drawChart() {
    updateChartEmpty();
    if (!lastRes) return;
    var wrap = $('#cvWrap'), cv = $('#cv'), g = cv.getContext('2d');
    var data = [];
    lastRes.groups.forEach(function (gr) {
      gr.items.forEach(function (node) {
        data.push({ name: (items[node.idx].name || ('物品' + (node.idx + 1))), group: gr.name, theo: node.weight / gr.total * 100 * (1 - (gr.emptyPct || 0) / 100), act: itemActualRate(node.idx) * 100 });
      });
    });
    var totalBars = data.length, truncated = false;
    if (data.length > CHART_MAX) { data = data.slice(0, CHART_MAX); truncated = true; }
    var noteEl = $('#chartNote');
    if (noteEl) noteEl.textContent = truncated ? ('本次参与抽取的物品共 ' + totalBars + ' 件，柱状图只画前 ' + CHART_MAX + ' 件；完整数据请看表格或导出 CSV 报表。') : (data.length > 32 ? '柱状图已完整显示全部 ' + data.length + ' 件物品（可左右滚动）。' : '');
    var W = Math.max(420, data.length * 30 + 70), H = 300;
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = cssVar('--panel2'), line = cssVar('--line'), line2 = cssVar('--line2'), dim = cssVar('--dim'), sub = cssVar('--sub'), accent = cssVar('--accent');
    g.clearRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (!data.length) return;
    var mL = 46, mR = 14, mT = 18, mB = 58;
    var pw = W - mL - mR, ph = H - mT - mB;
    var maxV = 0; data.forEach(function (d) { maxV = Math.max(maxV, d.theo, d.act); });
    maxV = Math.max(1, maxV * 1.15);
    g.font = '10px ui-monospace,monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (var t = 0; t <= 4; t++) {
      var v = maxV * t / 4, y = mT + ph - ph * t / 4;
      g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.moveTo(mL, Math.round(y) + .5); g.lineTo(mL + pw, Math.round(y) + .5); g.stroke();
      g.fillStyle = dim; g.fillText(v >= 10 ? v.toFixed(0) + '%' : v.toFixed(1) + '%', mL - 6, y);
    }
    var slot = data.length ? pw / data.length : pw;
    var bw = Math.max(3, Math.min(16, slot * 0.32));
    data.forEach(function (d, i) {
      var cx = mL + slot * (i + 0.5);
      var hT = ph * d.theo / maxV, hA = ph * d.act / maxV;
      g.fillStyle = 'rgba(154,163,178,.85)'; g.fillRect(cx - bw - 1, mT + ph - hT, bw, hT);
      g.fillStyle = accent; g.fillRect(cx + 1, mT + ph - hA, bw, hA);
      g.save(); g.translate(cx, mT + ph + 8); g.rotate(data.length > 6 ? -Math.PI / 5 : 0);
      g.fillStyle = sub; g.font = '11px "Microsoft YaHei", sans-serif'; g.textAlign = data.length > 6 ? 'right' : 'center'; g.textBaseline = 'top';
      var nm = d.name.length > 7 ? d.name.slice(0, 6) + '…' : d.name;
      g.fillText(nm, 0, 0); g.restore();
    });
    g.strokeStyle = line2; g.lineWidth = 1; g.beginPath(); g.moveTo(mL + .5, mT); g.lineTo(mL + .5, mT + ph + .5); g.lineTo(mL + pw, mT + ph + .5); g.stroke();
    if (lastRes.groups.length > 1) {
      g.fillStyle = dim; g.font = '10px ui-monospace,monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText('分组：' + lastRes.groups.map(function (gr) { return gr.name + (gr.emptyPct > 0 ? '(空' + gr.emptyPct + '%)' : ''); }).join(' / '), mL, 2);
    }
  }
function drawCdf() {
    if (!lastRes) return;
    var idx = +$('#cdfItem').value;
    var cv = $('#cvCdf'); var W = cv.clientWidth || 700, H = 240, dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = cssVar('--panel2'), line = cssVar('--line'), line2 = cssVar('--line2'), dim = cssVar('--dim'), sub = cssVar('--sub'), accent = cssVar('--accent');
    g.clearRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var it = items[idx], fs = lastRes.firstStats ? lastRes.firstStats[idx] : null;
    if (!it || !fs || !lastRes.groupOf || !lastRes.groupOf[idx]) {
      $('#cdfPill').textContent = it ? '该物品权重为 0，未参与抽取' : '—';
      g.fillStyle = sub; g.font = '12px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('选择有正权重的物品后显示经验首次获得曲线', W / 2, H / 2);
      return;
    }
    var maxX = fs.maxPull, M = fs.M;
    var mL = 52, mR = 20, mT = 18, mB = 34, pw = W - mL - mR, ph = H - mT - mB;
    g.font = '10px ui-monospace,monospace'; g.textBaseline = 'middle';
    for (var t = 0; t <= 4; t++) {
      var y = mT + ph - ph * t / 4;
      g.strokeStyle = line; g.beginPath(); g.moveTo(mL, Math.round(y) + .5); g.lineTo(mL + pw, Math.round(y) + .5); g.stroke();
      g.fillStyle = dim; g.textAlign = 'right'; g.fillText((t * 25) + '%', mL - 6, y);
    }
    // 经验累计曲线：cum[n] / M（玩家至少获得 1 个的比例）
    var NSTEP = Math.min(maxX, Math.max(60, Math.floor(pw / 3)));
    g.strokeStyle = accent; g.lineWidth = 1.8; g.beginPath();
    for (var s = 0; s <= NSTEP; s++) {
      var n = Math.round(maxX * s / NSTEP), val = n > 0 ? fs.cum[Math.min(maxX, n)] / M : 0;
      var x = mL + pw * s / NSTEP, yy = mT + ph - ph * Math.min(1, Math.max(0, val));
      if (s === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
    // 终点标记与 P50 参考线
    var endY = mT + ph - ph * Math.min(1, fs.gotRate);
    g.fillStyle = accent; g.beginPath(); g.arc(mL + pw, endY, 3.5, 0, Math.PI * 2); g.fill();
    if (fs.p50 != null) {
      var x50 = mL + pw * Math.min(1, fs.p50 / maxX);
      g.save(); g.strokeStyle = line2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x50, mT); g.lineTo(x50, mT + ph); g.stroke(); g.restore();
      g.fillStyle = dim; g.font = '10px ui-monospace,monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText('P50 = ' + fs.p50 + ' 抽', Math.min(x50 + 5, mL + pw - 78), mT + 2);
    }
    g.strokeStyle = line2; g.lineWidth = 1; g.beginPath(); g.moveTo(mL + .5, mT); g.lineTo(mL + .5, mT + ph + .5); g.lineTo(mL + pw, mT + ph + .5); g.stroke();
    g.fillStyle = sub; g.textAlign = 'center'; g.textBaseline = 'top';
    for (var k = 0; k <= 5; k++) g.fillText(GK.fmt(maxX * k / 5, 0), mL + pw * k / 5, mT + ph + 8);
    g.textAlign = 'left'; g.fillStyle = dim; g.fillText('单个玩家抽数（上限 ' + maxX + ' 抽）→', mL, mT + ph + 20);
    $('#cdfPill').textContent = (it.name || ('物品' + (idx + 1))) + ' · 获得率 ' + GK.round(fs.gotRate * 100, 2) + '% · M=' + M.toLocaleString() + ' · 上限 ' + maxX + ' 抽';
  }
  // 排序
  root.querySelector('#wtbl thead').addEventListener('click', function (e) {
    var th = e.target.closest('th[data-sort]'); if (!th) return;
    var k = th.dataset.sort;
    if (sortState.key === k) sortState.dir *= -1; else { sortState.key = k; sortState.dir = 1; }
    renderTable(); runSim();
  });

  // 输入监听
  var auto = GK.debounce(function () { runSim(); }, 300);
  $('#wtBody').addEventListener('input', function (e) {
    var tr = e.target.closest('tr[data-i]'); if (!tr) return;
    var it = items[+tr.dataset.i], k = e.target.dataset.k; if (!it || !k) return;
    if (k === 'name') it.name = e.target.value;
    else if (k === 'id') it.id = e.target.value;
    else if (k === 'rarity') it.rarity = e.target.value;
    else if (k === 'value') it.value = e.target.value === '' ? '' : Math.max(0, numOr(e.target.value, 0));
    else if (k === 'weight') { it.weight = Math.max(0, numOr(e.target.value, 0)); tr.style.opacity = it.weight <= 0 ? '.55' : ''; }
    else if (k === 'qtyMin') it.qtyMin = Math.max(1, Math.floor(numOr(e.target.value, 1)));
    else if (k === 'qtyMax') it.qtyMax = Math.max(1, Math.floor(numOr(e.target.value, 1)));
    else if (k === 'pity') it.pity = Math.max(0, Math.floor(numOr(e.target.value, 0)));
    else if (k === 'softStart') it.softStart = Math.max(0, Math.floor(numOr(e.target.value, 0)));
    else if (k === 'softStep') it.softStep = Math.max(0, numOr(e.target.value, 0));
    else if (k === 'ten') it.ten = e.target.checked ? 1 : 0;
    else if (k === 'first') it.first = e.target.checked ? 1 : 0;
    else return;
    auto();
  });
  $('#wtBody').addEventListener('change', function (e) {
    var tr0 = e.target.closest('tr[data-i]');
    if (e.target.dataset.k === 'id' && tr0) {
      var it0 = items[+tr0.dataset.i]; if (!it0) return;
      var nid = String(e.target.value || '').trim(); it0.id = nid;
      if (nid && hasItemRef()) {
        var ref = lookupItemRef(nid);
        if (ref) {
          if (ref.name) it0.name = ref.name;
          if (ref.rarity) it0.rarity = ref.rarity;
          if (ref.value !== '' && ref.value != null) it0.value = numOr(ref.value, it0.value);
        } else GK.toast('物品表中找不到 ID「' + nid + '」，已标红', 'err');
      }
      renderTable(); runSim();
      return;
    }
    if (e.target.dataset.k !== 'group') return;
    var tr = e.target.closest('tr[data-i]'); if (!tr) return;
    var it = items[+tr.dataset.i]; if (!it) return;
    if (e.target.value === '__new__') {
      var gg = uniqueGroupName('新分组'); it.group = gg; renderTable(); runSim();
      var inp = root.querySelector('.grp-name[data-g="' + gg.replace(/"/g, '\\"') + '"]');
      if (inp) { inp.focus(); inp.select(); }
      return;
    }
    it.group = e.target.value; renderTable(); runSim();
  });
  // 分组条：改名 / 空掉率 / 件数 / 删除
  $('#grpBar').addEventListener('change', function (e) {
    var t = e.target;
    if (t.classList.contains('grp-name')) {
      var oldName = t.dataset.g, nv = t.value.trim();
      if (!nv || nv === oldName) { t.value = oldName; return; }
      var merged = items.some(function (it) { return it.group === nv; });
      items.forEach(function (it) { if (it.group === oldName) it.group = nv; });
      if (groupCfg[oldName]) { if (!groupCfg[nv]) groupCfg[nv] = groupCfg[oldName]; delete groupCfg[oldName]; }
      renderTable(); runSim();
      GK.toast(merged ? '分组「' + oldName + '」已合并到「' + nv + '」' : '分组已改名为「' + nv + '」');
    } else if (t.classList.contains('grp-empty')) {
      var g = t.dataset.g; ensureCfg(g).emptyPct = Math.max(0, Math.min(100, numOr(t.value, 0))); t.value = ensureCfg(g).emptyPct; runSim();
    } else if (t.classList.contains('grp-dmin') || t.classList.contains('grp-dmax')) {
      var g2 = t.dataset.g, c = ensureCfg(g2);
      c.drawsMin = Math.max(1, Math.floor(numOr(c.drawsMin, 1))); c.drawsMax = Math.max(1, Math.floor(numOr(c.drawsMax, 1)));
      if (t.classList.contains('grp-dmin')) c.drawsMin = Math.max(1, Math.floor(numOr(t.value, 1)));
      else c.drawsMax = Math.max(1, Math.floor(numOr(t.value, 1)));
      if (c.drawsMax < c.drawsMin) c.drawsMax = c.drawsMin;
      renderGroupBar(); runSim();
    }
  });
  $('#grpBar').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('grp-name')) e.target.blur(); });
  $('#grpBar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-gdel]'); if (!b) return;
    var g = b.dataset.gdel, n = items.filter(function (it) { return it.group === g; }).length;
    if (!delGuard || delGuard.g !== g || Date.now() - delGuard.t > 3500) {
      delGuard = { g: g, t: Date.now() };
      b.textContent = '确认删 ' + n + '?'; b.style.width = 'auto'; b.style.padding = '0 5px';
      GK.toast('再点一次确认删除分组「' + g + '」及其 ' + n + ' 件物品');
      return;
    }
    delGuard = null;
    items = items.filter(function (it) { return it.group !== g; });
    delete groupCfg[g];
    renderTable(); runSim();
    GK.toast('已删除分组「' + g + '」及其中 ' + n + ' 件物品（可用左上角「撤销」恢复）');
  });
  function focusGroupInput(name) { var inp = root.querySelector('.grp-name[data-g="' + name.replace(/"/g, '\\"') + '"]'); if (inp) { inp.focus(); inp.select(); } }
  function addGroupAndItem() {
    if (items.length >= MAX_ITEMS) { GK.toast('最多 ' + MAX_ITEMS + ' 个物品', 'err'); return; }
    var gg = uniqueGroupName('分组');
    items.push({ group: gg, id: '', name: '新物品 ' + (items.length + 1), rarity: '普通', weight: 10, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 });
    ensureCfg(gg); renderTable(); runSim(); focusGroupInput(gg);
  }
  $('#addGroup').onclick = addGroupAndItem;
  $('#wtBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k="del"]'); if (!b) return;
    var tr = b.closest('tr[data-i]'), i = +tr.dataset.i;
    items.splice(i, 1); renderTable(); runSim();
  });
  $('#addItem').onclick = function () {
    if (items.length >= MAX_ITEMS) { GK.toast('最多 ' + MAX_ITEMS + ' 个物品', 'err'); return; }
    var lastGroup = items.length ? items[items.length - 1].group : (getGroups()[0] || '普通掉落');
    items.push({ group: lastGroup, id: '', name: '新物品 ' + (items.length + 1), rarity: '普通', weight: 10, qtyMin: 1, qtyMax: 1, pity: 0, softStart: 0, softStep: 0, ten: 0, first: 0 });
    ensureCfg(lastGroup); renderTable(); runSim();
    var lastTr = root.querySelector('#wtBody tr:last-child'); if (lastTr) { var inp = lastTr.querySelector('[data-k="name"]'); if (inp) { inp.focus(); inp.select(); } }
  };
  $('#resetDemo').onclick = function () { items = clone(DEMO); groupCfg = {}; lastRes = null; renderTable(); runSim(); GK.toast('已恢复示例配置'); };

  // 导入物品表：文件 / 工具已保存数据 / 粘贴
  $('#impItemsBtn').onclick = function () {
    var b = $('#itemBox'); b.style.display = b.style.display === 'none' ? '' : 'none';
    if (b.style.display === '') { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); $('#itemMsg').textContent = hasItemRef() ? '当前已挂物品表 ' + Object.keys(itemRef).length + ' 件；可重新选择文件、读取物品表工具数据或粘贴覆盖。' : '选择物品表 CSV/JSON，或粘贴 CSV；表头需包含 物品ID / id。'; }
  };
  $('#itemClose').onclick = function () { $('#itemBox').style.display = 'none'; };
  $('#itemFromTool').onclick = function () { readItemRefFromTool(true); };
  $('#itemApply').onclick = function () {
    var txt = $('#itemArea').value.trim();
    if (!txt) { GK.toast('请先粘贴物品表 CSV 或 JSON', 'err'); return; }
    applyItemRef(parseItemRefText(txt), '粘贴文本', false);
  };
  $('#itemFile').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    GK.readFile(f).then(function (txt) {
      $('#itemArea').value = String(txt || '').slice(0, 16000);
      applyItemRef(parseItemRefText(txt), f.name, false);
    }).catch(function () { GK.toast('读取物品表文件失败', 'err'); });
    e.target.value = '';
  });

  // 粘贴导入 / 复制配置
  function cfgTSV() {
    var lines = ['分组,物品ID,名称,品质,权重,数量min,数量max,硬保底,软保底起始,软保底每抽+%,十连,首抽,基础价值'];
    items.forEach(function (it) {
      lines.push([it.group, it.id || '', it.name, it.rarity || '', it.weight, it.qtyMin || 1, it.qtyMax || 1, it.pity || 0, it.softStart || 0, it.softStep || 0, it.ten ? 1 : 0, it.first ? 1 : 0, it.value === '' || it.value == null ? '' : it.value].map(function (c) { return /[",\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(','));
    });
    return lines.join('\n');
  }
  $('#copyCfg').onclick = function () { GK.copy(cfgTSV()); };
  $('#pasteToggle').onclick = function () { var b = $('#pasteBox'); b.style.display = b.style.display === 'none' ? '' : 'none'; if (b.style.display === '') { $('#pasteArea').value = cfgTSV(); $('#pasteArea').focus(); } };
  $('#pasteCancel').onclick = function () { $('#pasteBox').style.display = 'none'; };
  $('#pasteApply').onclick = function () {
    var src = $('#pasteArea').value.trim();
    if (!src) { GK.toast('请先粘贴配置内容', 'err'); return; }
    var lines = src.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var out = [];
    function splitLine(ln) {
      if (ln.indexOf('\t') >= 0) return ln.split('\t');
      var res = [], cur = '', q = false;
      for (var i = 0; i < ln.length; i++) { var ch = ln[i]; if (ch === '"') { if (q && ln[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (ch === ',' && !q) { res.push(cur.trim()); cur = ''; } else cur += ch; }
      res.push(cur.trim()); return res;
    }
    var start = /分组|group/i.test(lines[0]) && /名称|name/i.test(lines[0]) ? 1 : 0;
    for (var i = start; i < lines.length && out.length < MAX_ITEMS; i++) {
      var p = splitLine(lines[i]); if (p.length < 3) continue;
      out.push({ group: p[0] || '未分组', id: p[1] || '', name: p[2] || ('物品' + (out.length + 1)), rarity: p[3] || '', value: p[12] === '' || p[12] == null ? '' : Math.max(0, numOr(p[12], 0)), weight: Math.max(0, numOr(p[4], 10)), qtyMin: Math.max(1, Math.floor(numOr(p[5], 1))), qtyMax: Math.max(1, Math.floor(numOr(p[6], 1))), pity: Math.max(0, Math.floor(numOr(p[7], 0))), softStart: Math.max(0, Math.floor(numOr(p[8], 0))), softStep: Math.max(0, numOr(p[9], 0)), ten: numOr(p[10], 0) ? 1 : 0, first: numOr(p[11], 0) ? 1 : 0 });
    }
    if (!out.length) { GK.toast('没有解析出有效的物品行', 'err'); return; }
    items = out; groupCfg = {}; getGroups(); renderTable(); runSim();
    $('#pasteBox').style.display = 'none';
    GK.toast('已导入 ' + out.length + ' 件物品');
  };

  $('#trials').addEventListener('change', function () { $('#trials').value = getTrials(); runSim(); });
  $('#trials').addEventListener('input', GK.debounce(function () {
    var inp = $('#trials'), v = inp.value;
    if (v === '' || !isFinite(parseFloat(v))) return;
    if (parseFloat(v) > MAX_TRIALS) { inp.value = String(MAX_TRIALS); GK.toast('模拟次数上限 ' + MAX_TRIALS.toLocaleString() + ' 次', 'err'); }
    runSim();
  }, 450));
  $('#trials').addEventListener('blur', function () { var v = getTrials(); if (String(v) !== $('#trials').value) $('#trials').value = String(v); syncTrialsUI(); });
  $('#trPresets').addEventListener('click', function (e) { var b = e.target.closest('[data-tr]'); if (!b) return; $('#trials').value = b.dataset.tr; runSim(); });
  $('#seed').addEventListener('input', GK.debounce(function () { runSim(); }, 300));
  $('#randSeed').onclick = function () { $('#seed').value = String(Math.floor(Math.random() * 90000000) + 10000000); runSim(); };
  $('#costPer').addEventListener('input', function () { renderStatTable(); });
  $('#cdfItem').addEventListener('change', drawCdf);
  ['emptyOrder', 'tenMode', 'pityPriority', 'emptyCountsPity'].forEach(function (id) { $('#' + id).addEventListener('change', function () { runSim(); }); });
  ['maxPull', 'mcPlayers'].forEach(function (id) {
    $('#' + id).addEventListener('change', function () {
      var o = readSimOptions();
      this.value = id === 'maxPull' ? o.maxPull : o.M;
      runSim();
    });
  });
  $('#runBtn').onclick = function () { runSim(); if (lastRes) GK.toast('模拟完成：' + lastRes.N.toLocaleString() + ' 次，用时 ' + GK.fmt(lastRes.elapsed, 1) + ' ms'); };

  function reportCsv() {
    if (!lastRes) return '';
    var cost = Math.max(0, numOr($('#costPer').value, 100));
    var lines = ['分组,物品ID,物品名称,品质,基础价值,权重,数量min,数量max,硬保底次数,软保底起始,软保底步长%,组内理论掉率,实际次数,该组总抽取次数,实际掉率_每抽,偏差_百分点,标准误_百分点,95CI下限%,95CI上限%,上限内获得率%,期望首抽次数_抽_截尾,P50,P90,P99,期望成本_币,单抽成本_币_每抽,首次模拟上限抽数,首次模拟玩家数M'];
    lastRes.groups.forEach(function (gr) {
      gr.items.forEach(function (node) {
        var it = items[node.idx], st = itemStats(node.idx), fs = st.fs;
        var theo = node.weight / gr.total * (1 - gr.emptyPct / 100);
        var qTxt = function (q) { return fs ? (q == null ? '>' + fs.maxPull : q) : ''; };
        var meanTxt = fs ? (fs.censored ? '≥' : '') + fs.mean.toFixed(2) : '';
        var costTxt = fs ? (fs.censored ? '≥' : '') + (fs.mean * cost).toFixed(1) : '';
        lines.push([gr.name, it.id || '', it.name || ('物品' + (node.idx + 1)), it.rarity || '', it.value === '' || it.value == null ? '' : it.value, node.weight, it._qMin, it._qMax, node.pity, node.sStart, node.sStep, (theo * 100).toFixed(4) + '%', st.cnt, st.draws, (st.p * 100).toFixed(4) + '%', ((st.p - theo) * 100).toFixed(4), (st.se * 100).toFixed(4), (st.lo * 100).toFixed(4), (st.hi * 100).toFixed(4), fs ? (st.gotRate * 100).toFixed(4) + '%' : '', meanTxt, qTxt(fs ? fs.p50 : null), qTxt(fs ? fs.p90 : null), qTxt(fs ? fs.p99 : null), costTxt, cost, lastRes.maxPull, lastRes.M].map(function (c) { return /[",\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(','));
      });
    });
    return lines.join('\r\n');
  }
  $('#cpCsv').onclick = function () { if (!lastRes) return; GK.copy(reportCsv()); };
  $('#dlCsv').onclick = function () { if (!lastRes) return; GK.download('loot_sim_report.csv', '\uFEFF' + reportCsv() + '\r\n', 'text/csv;charset=utf-8'); };
  ctx.onTheme(function () { drawChart(); drawCdf(); });

  ctx.registerState({
    full: true,
    labels: {
      items: '权重物品表', groupCfg: '分组设置', trials: '模拟次数', seed: '随机种子', costPer: '单抽成本（币）',
      maxPull: '首次模拟上限（抽）', mcPlayers: '首次模拟玩家数', emptyOrder: '空掉落判定时机',
      tenMode: '十连计数方式', pityPriority: '保底优先级', emptyCountsPity: '空掉落计入保底'
    },
    hidden: ['sortKey', 'sortDir'],
    get: function () {
      return {
        items: clone(items), groupCfg: clone(groupCfg), trials: $('#trials').value, seed: $('#seed').value, costPer: $('#costPer').value, sortKey: sortState.key, sortDir: sortState.dir,
        maxPull: $('#maxPull').value, mcPlayers: $('#mcPlayers').value, emptyOrder: $('#emptyOrder').value, tenMode: $('#tenMode').value, pityPriority: $('#pityPriority').value, emptyCountsPity: $('#emptyCountsPity').checked ? 1 : 0,
        itemRef: clone(itemRef)
      };
    },
    set: function (s) {
      if (!s) return;
      if (Array.isArray(s.items)) items = clone(s.items);
      groupCfg = s.groupCfg ? clone(s.groupCfg) : {};
      if (s.itemRef && typeof s.itemRef === 'object' && Object.keys(s.itemRef).length) itemRef = clone(s.itemRef);
      if (s.trials != null) $('#trials').value = s.trials;
      if (s.seed != null) $('#seed').value = s.seed;
      if (s.costPer != null) $('#costPer').value = s.costPer;
      if (s.maxPull != null) $('#maxPull').value = s.maxPull;
      if (s.mcPlayers != null) $('#mcPlayers').value = s.mcPlayers;
      if (s.emptyOrder) $('#emptyOrder').value = s.emptyOrder;
      if (s.tenMode) $('#tenMode').value = s.tenMode;
      if (s.pityPriority) $('#pityPriority').value = s.pityPriority;
      if (s.emptyCountsPity != null) $('#emptyCountsPity').checked = !!s.emptyCountsPity;
      sortState.key = s.sortKey || ''; sortState.dir = s.sortDir || 1;
      renderTable(); runSim();
    }
  });

  // 首次打开时，如果物品表工具里存过数据，自动挂上作为参照
  try { if (!hasItemRef()) readItemRefFromTool(false); } catch (e) {}
  renderTable();
  updateChartEmpty();
  if (items.length) runSim(); else showError('当前还没有物品：点击右上角「载入示例」载入 8 件示例物品，或点「＋ 添加物品 / ＋ 新建分组」从空白开始。');
});
