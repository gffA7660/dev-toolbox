/* 物品 / 道具表编辑器：增删行 + 类型/品质枚举提示 + 重复ID与字段校验 + 权重/掉落分组 + CSV / JSON 导入导出 */
GK.registerTool('item-table', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var TYPES = ['装备', '消耗品', '材料', '任务道具', '货币', '其他'];
  var RARITIES = ['普通', '精良', '稀有', '史诗', '传说'];
  var FIELDS = ['id', 'name', 'type', 'rarity', 'atk', 'def', 'heal', 'value', 'weight', 'dropGroup', 'note'];
  var NUM_FIELDS = { atk: 1, def: 1, heal: 1, value: 1, weight: 1 };
  var NUM_LABEL = { atk: '攻击', def: '防御', heal: '回复', value: '基础价值', weight: '权重' };
  var SAMPLE = [
    { id: 'GOLD', name: '金币袋', type: '货币', rarity: '普通', atk: 0, def: 0, heal: 0, value: 1, weight: 50, dropGroup: '普通掉落', note: '基础货币' },
    { id: 'POTION', name: '回复药水', type: '消耗品', rarity: '普通', atk: 0, def: 0, heal: 20, value: 12, weight: 50, dropGroup: '普通掉落', note: '使用后回复 20 点生命' },
    { id: 'IRON_SWORD', name: '铁剑', type: '装备', rarity: '精良', atk: 8, def: 0, heal: 0, value: 45, weight: 30, dropGroup: '普通掉落', note: '前期过渡武器' },
    { id: 'RARE_MAT', name: '稀有材料', type: '材料', rarity: '稀有', atk: 0, def: 0, heal: 0, value: 80, weight: 15, dropGroup: '普通掉落', note: '锻造与交易用' },
    { id: 'DUSK_ORE', name: '暮铁矿', type: '材料', rarity: '精良', atk: 0, def: 0, heal: 0, value: 35, weight: 30, dropGroup: 'Boss 宝箱', note: '暮铁武器的核心材料' },
    { id: 'SHADOW_CRY', name: '暗影水晶', type: '材料', rarity: '稀有', atk: 0, def: 0, heal: 0, value: 60, weight: 15, dropGroup: 'Boss 宝箱', note: '飞船燃料材料' },
    { id: 'DARK_PURPLE', name: '暗紫晶体', type: '材料', rarity: '史诗', atk: 0, def: 0, heal: 0, value: 180, weight: 6, dropGroup: 'Boss 宝箱', note: '暗紫装备的核心材料' },
    { id: 'DARK_STAFF', name: '暗紫法杖', type: '装备', rarity: '传说', atk: 32, def: 3, heal: 0, value: 680, weight: 2, dropGroup: 'Boss 宝箱', note: '无限子弹，每次使用冷却 10 秒' },
    { id: 'TWILIGHT_SWORD', name: '暮铁剑', type: '装备', rarity: '稀有', atk: 14, def: 2, heal: 0, value: 160, weight: 15, dropGroup: '普通掉落', note: '暮铁锻造武器' },
    { id: 'DARK_PURPLE_ARMOR', name: '暗紫铠甲', type: '装备', rarity: '史诗', atk: 0, def: 18, heal: 0, value: 380, weight: 6, dropGroup: 'Boss 宝箱', note: '高防御护甲' },
    { id: 'DARK_PURPLE_CORE', name: '暗紫核心', type: '材料', rarity: '史诗', atk: 0, def: 0, heal: 0, value: 220, weight: 6, dropGroup: 'Boss 宝箱', note: '制作暗紫法杖的材料' },
    { id: 'WOOD', name: '木头', type: '材料', rarity: '普通', atk: 0, def: 0, heal: 0, value: 2, weight: 50, dropGroup: '普通掉落', note: '基础建设材料' }
  ];
  var items = clone(SAMPLE);
  var showAttrs = !!GK.store.get('ui.itemTable.showAttrs', false);

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function esc(s) { return GK.esc(s); }
  function numOr(v, def) { var n = parseFloat(v); return isFinite(n) ? n : def; }
  function normItem(o) {
    var x = {};
    FIELDS.forEach(function (k) {
      if (NUM_FIELDS[k]) {
        var raw = o && o[k];
        if (k === 'weight' && (raw == null || String(raw).trim() === '')) x[k] = 10;
        else x[k] = numOr(raw, k === 'weight' ? 10 : 0);
      } else x[k] = String(o && o[k] != null ? o[k] : '').trim();
    });
    return x;
  }
  function normKey(k) { return String(k == null ? '' : k).replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_\-()（）]/g, ''); }
  function pick(o, keys) {
    var map = {};
    Object.keys(o || {}).forEach(function (k) { map[normKey(k)] = o[k]; });
    for (var i = 0; i < keys.length; i++) { var v = map[keys[i]]; if (v != null && String(v).trim() !== '') return v; }
    return '';
  }
  function fromRow(o) {
    return normItem({
      id: pick(o, ['物品id', 'id', 'itemid', '编号']),
      name: pick(o, ['名称', '物品名称', 'name', '名字']),
      type: pick(o, ['类型', 'type', '分类']),
      rarity: pick(o, ['品质', '稀有度', 'rarity', 'quality']),
      atk: pick(o, ['攻击', '攻击力', 'atk']),
      def: pick(o, ['防御', '防御力', 'def']),
      heal: pick(o, ['回复', '治疗', '回复量', 'heal']),
      value: pick(o, ['基础价值', '价值', '价格', 'value', 'price']),
      weight: pick(o, ['权重', 'weight']),
      dropGroup: pick(o, ['掉落分组', '掉落组', 'dropgroup', 'group', '分组']),
      note: pick(o, ['备注', '说明', 'note', 'remark'])
    });
  }

  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">物品 / 道具表 <small>ITEM TABLE · CSV / JSON</small>
      <span class="ph-r" style="flex-wrap:wrap">
        <span class="pill" id="itPill">—</span>
        <button class="btn sm primary" id="itAdd">＋ 添加物品</button>
        <button class="btn sm ghost" id="itDemo">载入示例</button>
        <button class="btn xs ghost" id="itClear">清空</button>
      </span>
    </div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:center;gap:8px;flex-wrap:wrap">
        <input type="search" id="itSearch" placeholder="搜索 ID / 名称 / 备注…" style="width:124px;height:28px">
        <label class="f" style="margin:0;width:88px"><span>类型筛选</span><select id="itFilterType"></select></label>
        <label class="f" style="margin:0;width:82px"><span>品质筛选</span><select id="itFilterRarity"></select></label>
        <button class="btn sm ghost" id="itAttrToggle" title="默认隐藏攻击 / 防御 / 回复三列，让 1440 宽屏也能直接看到权重、掉落分组和备注；需要编辑三围时再展开">显示攻/防/回</button>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="itImpBtn" title="导入 CSV / JSON">导入</button>
        <input type="file" id="itImpFile" accept=".csv,.json,text/csv,application/json" hidden>
        <button class="btn sm ghost" id="itCpCsv">复制 CSV</button>
        <button class="btn sm" id="itDlCsv">下载 items.csv</button>
        <button class="btn sm ghost" id="itDlJson">下载 items.json</button>
      </div>
      <div class="hint" id="itExpHint" style="margin-top:7px">导出格式：<b>CSV 用中文表头</b>（供表格编辑 / config-validate 校验）；<b>JSON 用英文字段</b>（供程序 / 游戏数据包）。</div>
      <div class="hint" style="margin-top:5px">字段枚举提示（可直接输入自定义值）：<b>类型</b> = ${TYPES.join(' / ')}；<b>品质</b> = ${RARITIES.join(' / ')}；攻击 / 防御 / 回复 / 基础价值 / 权重为非负数字；<b>权重</b> 会被 loot-sim 挂表时采用（没填默认 10）。</div>
      <div id="itImpBox" style="display:none;margin-top:9px;padding:9px 10px;border:1px dashed var(--line2);border-radius:6px;background:var(--panel2)">
        <div class="hint" style="margin:0 0 6px">粘贴 CSV（表头：物品ID,名称,类型,品质,攻击,防御,回复,基础价值,权重,掉落分组,备注）或 JSON 数组 / { items: [...] }；解析后会替换当前表格。</div>
        <textarea id="itImpArea" class="code" rows="4" spellcheck="false"></textarea>
        <div class="rowf" style="margin-top:6px"><button class="btn sm primary" id="itImpApply">解析并替换</button><button class="btn sm ghost" id="itImpCancel">收起</button></div>
      </div>
      <div id="itIssues" class="wt-warn" style="display:none;margin-top:10px"></div>
      <div class="tbl-wrap" style="max-height:430px;border:1px solid var(--line);border-radius:6px;margin-top:10px">
        <table class="tbl" id="itTbl">
          <thead><tr>
            <th style="width:152px">物品ID</th><th style="min-width:108px">名称</th><th style="width:80px">类型</th><th style="width:66px">品质</th>
            <th class="it-col-attr num" style="width:64px">攻击</th><th class="it-col-attr num" style="width:64px">防御</th><th class="it-col-attr num" style="width:64px">回复</th>
            <th class="num" style="width:74px">基础价值</th><th class="num" style="width:64px">权重</th>
            <th style="min-width:88px">掉落分组</th><th style="min-width:96px">备注</th><th style="width:30px"></th>
          </tr></thead>
          <tbody id="itBody"></tbody>
        </table>
      </div>
      <datalist id="itTypeList">${TYPES.map(function (t) { return '<option value="' + esc(t) + '"></option>'; }).join('')}</datalist>
      <datalist id="itRarityList">${RARITIES.map(function (t) { return '<option value="' + esc(t) + '"></option>'; }).join('')}</datalist>
      <div class="stat-row" style="margin-top:10px">
        <div class="stat"><b id="itCount">0</b><span>物品总数</span></div>
        <div class="stat"><b id="itTotalVal">0</b><span>基础价值合计</span></div>
        <div class="stat"><b id="itGroupCount">0</b><span>掉落分组数</span></div>
      </div>
      <div class="hint" style="margin-top:8px">数据会自动保存在本机；loot-sim 的「导入物品表 → 读取物品表工具数据」会同步名称 / 品质 / 基础价值，并按权重选项采用这里的权重与掉落分组；项目工作区数据包也会用它检查掉落表 ID 和对话 item 引用是否存在。</div>
    </div>
  </div>`;

  function syncAttrView() {
    var tbl = $('#itTbl'), btn = $('#itAttrToggle');
    if (tbl) tbl.classList.toggle('show-attrs', showAttrs);
    if (btn) {
      btn.textContent = showAttrs ? '隐藏攻/防/回' : '显示攻/防/回';
      btn.classList.toggle('on', showAttrs);
      btn.setAttribute('aria-pressed', showAttrs ? 'true' : 'false');
    }
  }
  function validate() {
    var issues = [], bad = {}, cnt = {}, i;
    items.forEach(function (it) { var id = String(it.id || '').trim(); if (id) cnt[id] = (cnt[id] || 0) + 1; });
    items.forEach(function (it, i) {
      var rowNo = i + 1, id = String(it.id || '').trim(), name = String(it.name || '').trim(), b = false;
      if (!id) { issues.push({ kind: 'err', text: '第 ' + rowNo + ' 行：缺少 物品ID' }); b = true; }
      else if (cnt[id] > 1) { issues.push({ kind: 'err', text: '第 ' + rowNo + ' 行：物品ID「' + id + '」重复（共 ' + cnt[id] + ' 行）' }); b = true; }
      if (!name) { issues.push({ kind: 'err', text: '第 ' + rowNo + ' 行' + (id ? '（' + id + '）' : '') + '：缺少名称' }); b = true; }
      ['atk', 'def', 'heal', 'value', 'weight'].forEach(function (k) { if (numOr(it[k], 0) < 0) { issues.push({ kind: 'err', text: '第 ' + rowNo + ' 行：' + NUM_LABEL[k] + ' 不能为负数' }); b = true; } });
      if (it.type && TYPES.indexOf(it.type) < 0) issues.push({ kind: 'warn', text: '第 ' + rowNo + ' 行：类型「' + it.type + '」是自定义值（不在常用枚举中，允许）' });
      if (it.rarity && RARITIES.indexOf(it.rarity) < 0) issues.push({ kind: 'warn', text: '第 ' + rowNo + ' 行：品质「' + it.rarity + '」是自定义值（不在常用枚举中，允许）' });
      if (b) bad[i] = true;
    });
    return { issues: issues, bad: bad, dupIds: cnt, errs: issues.filter(function (x) { return x.kind === 'err'; }).length, warns: issues.filter(function (x) { return x.kind === 'warn'; }).length };
  }
  function getFiltered() {
    var q = String($('#itSearch').value || '').trim().toLowerCase(), ft = $('#itFilterType').value || '', fr = $('#itFilterRarity').value || '', out = [];
    items.forEach(function (it, i) {
      if (ft && it.type !== ft) return;
      if (fr && it.rarity !== fr) return;
      if (q && [it.id, it.name, it.type, it.rarity, it.dropGroup, it.note].join(' ').toLowerCase().indexOf(q) < 0) return;
      out.push(i);
    });
    return out;
  }
  function updateFilterOptions() {
    var ts = TYPES.slice(), rs = RARITIES.slice();
    items.forEach(function (it) { if (it.type && ts.indexOf(it.type) < 0) ts.push(it.type); if (it.rarity && rs.indexOf(it.rarity) < 0) rs.push(it.rarity); });
    var curT = $('#itFilterType').value, curR = $('#itFilterRarity').value;
    $('#itFilterType').innerHTML = '<option value="">全部类型</option>' + ts.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('');
    $('#itFilterRarity').innerHTML = '<option value="">全部品质</option>' + rs.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('');
    if (ts.indexOf(curT) >= 0) $('#itFilterType').value = curT;
    if (rs.indexOf(curR) >= 0) $('#itFilterRarity').value = curR;
  }
  function syncExportDisabled() {
    var empty = !items.length;
    ['itCpCsv', 'itDlCsv', 'itDlJson'].forEach(function (id) {
      var b = $('#' + id); if (!b) return;
      b.disabled = empty;
      b.title = empty ? '空表没有可导出的内容：先添加物品或载入示例' : '';
    });
  }
  function renderIssues() {
    var v = validate(), box = $('#itIssues');
    var errs = v.issues.filter(function (x) { return x.kind === 'err'; }), warns = v.issues.filter(function (x) { return x.kind === 'warn'; });
    if (!items.length) {
      box.style.display = ''; box.className = 'wt-warn ok';
      box.textContent = '物品表为空：点右上角「＋ 添加物品」或「载入示例」开始；空表时复制 / 导出已禁用。';
    } else if (!v.issues.length) {
      box.style.display = ''; box.className = 'wt-warn ok';
      box.textContent = '校验通过：' + items.length + ' 件物品，物品ID 唯一，必填字段完整。';
    } else {
      box.style.display = ''; box.className = 'wt-warn' + (errs.length ? '' : ' ok');
      var h = '';
      if (errs.length) h += '<b>发现 ' + errs.length + ' 个错误：</b>' + errs.slice(0, 6).map(function (x) { return '<span>' + esc(x.text) + '</span>'; }).join('；') + (errs.length > 6 ? ' …' : '');
      if (warns.length) h += (h ? '<br>' : '') + '<span>另有 ' + warns.length + ' 条枚举提醒：' + esc(warns.slice(0, 4).map(function (x) { return x.text; }).join('；')) + (warns.length > 4 ? ' …' : '') + '</span>';
      box.innerHTML = h;
    }
    var pill = $('#itPill');
    if (!items.length) { pill.textContent = '0 件 · 空表'; pill.className = 'pill warn'; }
    else { pill.textContent = items.length + ' 件' + (v.errs ? ' · ' + v.errs + ' 错误' : (v.warns ? ' · ' + v.warns + ' 提醒' : ' · 校验通过')); pill.className = 'pill' + (v.errs ? ' acc' : ''); }
    syncExportDisabled();
    return v;
  }
  function renderStats() {
    var totalVal = 0, gs = {};
    items.forEach(function (it) { totalVal += numOr(it.value, 0); if (it.dropGroup) gs[it.dropGroup] = 1; });
    $('#itCount').textContent = items.length;
    $('#itTotalVal').textContent = GK.fmt(totalVal, 2);
    $('#itGroupCount').textContent = Object.keys(gs).length;
  }
  function renderTable() {
    var idxs = getFiltered(), v = validate(), h = '';
    idxs.forEach(function (i) {
      var it = items[i], bad = !!v.bad[i];
      function inp(k, cls, extra) {
        var key = String(it[k] == null ? '' : it[k]).trim();
        var red = (k === 'id' && (!key || (v.dupIds && v.dupIds[key] > 1))) || (k === 'name' && !key) || (NUM_FIELDS[k] && numOr(it[k], 0) < 0);
        return '<input type="text" data-k="' + k + '" class="' + (cls || '') + (red ? ' id-missing' : '') + '" value="' + esc(it[k] == null ? '' : it[k]) + '"' + (extra || '') + '>';
      }
      function num(k) {
        return '<input type="number" data-k="' + k + '" class="it-num" min="0" step="any" value="' + (it[k] == null ? (k === 'weight' ? 10 : 0) : it[k]) + '" title="' + NUM_LABEL[k] + '（非负数字）">';
      }
      h += '<tr data-i="' + i + '"' + (bad ? ' class="row-miss"' : '') + '>' +
        '<td>' + inp('id', 'it-id', ' placeholder="如 ITEM_001" title="唯一物品ID；loot-sim 与数据包用这个ID关联" style="font-family:var(--mono)"') + '</td>' +
        '<td>' + inp('name', 'it-name', ' placeholder="物品名称"') + '</td>' +
        '<td>' + inp('type', 'it-type', ' list="itTypeList" placeholder="如 材料" title="常用：' + esc(TYPES.join(' / ')) + '；可自定义"') + '</td>' +
        '<td>' + inp('rarity', 'it-rarity', ' list="itRarityList" placeholder="如 稀有" title="常用：' + esc(RARITIES.join(' / ')) + '；可自定义"') + '</td>' +
        '<td class="it-col-attr">' + num('atk') + '</td><td class="it-col-attr">' + num('def') + '</td><td class="it-col-attr">' + num('heal') + '</td>' +
        '<td>' + num('value') + '</td><td>' + num('weight') + '</td>' +
        '<td>' + inp('dropGroup', '', ' placeholder="如 普通掉落" title="掉落分组，对应 loot-sim 的分组名"') + '</td>' +
        '<td>' + inp('note', '', ' placeholder="备注 / 用途"') + '</td>' +
        '<td><button class="btn xs ghost" data-del="' + i + '" title="删除此物品行">×</button></td></tr>';
    });
    if (!h) h = '<tr><td colspan="12" class="muted" style="padding:16px">' + (items.length ? '没有符合当前筛选条件的物品。' : '还没有物品：点右上角「＋ 添加物品」，或点「载入示例」快速开始。') + '</td></tr>';
    $('#itBody').innerHTML = h;
    renderStats(); renderIssues();
  }
  function renderAll() { updateFilterOptions(); syncAttrView(); renderTable(); }
  function touch() { if (ctx && typeof ctx.touchState === 'function') ctx.touchState(); }
  function nextId() {
    var n = 1, id;
    do { id = 'ITEM_' + String(n).padStart(3, '0'); n++; } while (items.some(function (x) { return x.id === id; }));
    return id;
  }
  function addItem() {
    var it = { id: nextId(), name: '新物品 ' + (items.length + 1), type: '材料', rarity: '普通', atk: 0, def: 0, heal: 0, value: 0, weight: 10, dropGroup: items.length ? (items[items.length - 1].dropGroup || '') : '', note: '' };
    if (ctx.touchState) ctx.touchState();
    items.push(it);
    $('#itSearch').value = ''; $('#itFilterType').value = ''; $('#itFilterRarity').value = '';
    renderAll();
    var tr = root.querySelector('#itBody tr[data-i="' + (items.length - 1) + '"]');
    if (tr) { var inp = tr.querySelector('[data-k="name"]'); if (inp) { inp.focus(); inp.select(); } }
  }
  function parseImport(text) {
    text = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim();
    if (!text) return [];
    var js = null;
    try { js = JSON.parse(text); } catch (e) { js = null; }
    if (js) {
      var arr = Array.isArray(js) ? js : (Array.isArray(js.items) ? js.items : null);
      if (!arr) return [];
      return arr.map(fromRow).filter(function (x) { return x.id || x.name; });
    }
    var grid = GK.csvParse(text);
    if (!grid || grid.length < 2) return [];
    var heads = (grid[0] || []).map(function (h) { return String(h || '').replace(/^\uFEFF/, '').trim(); });
    var out = [];
    for (var r = 1; r < grid.length; r++) {
      var row = grid[r] || []; if (!row.some(function (c) { return String(c == null ? '' : c).trim() !== ''; })) continue;
      var o = {};
      heads.forEach(function (h, i) { if (h) o[h] = row[i]; });
      var it = fromRow(o);
      if (it.id || it.name) out.push(it);
    }
    return out;
  }
  function csvStr() {
    var rows = [['物品ID', '名称', '类型', '品质', '攻击', '防御', '回复', '基础价值', '权重', '掉落分组', '备注']];
    items.forEach(function (it) { rows.push([it.id, it.name, it.type, it.rarity, it.atk, it.def, it.heal, it.value, it.weight, it.dropGroup, it.note]); });
    return GK.csvEncode(rows);
  }
  function jsonStr() {
    return JSON.stringify({ app: 'Dev Toolbox', schema: 1, tool: 'item-table', exportedAt: new Date().toISOString(), enums: { type: TYPES, rarity: RARITIES }, items: items }, null, 2);
  }
  function replaceItems(list, msg) {
    if (!list || !list.length) { GK.toast('没有解析出有效物品：CSV 需要表头含「物品ID / id」，JSON 需要数组或 items 数组', 'err'); return false; }
    if (ctx.touchState) ctx.touchState();
    items = list.map(normItem);
    $('#itSearch').value = ''; $('#itFilterType').value = ''; $('#itFilterRarity').value = '';
    renderAll();
    GK.toast(msg || ('已导入 ' + items.length + ' 件物品'));
    return true;
  }

  $('#itAdd').onclick = addItem;
  $('#itAttrToggle').onclick = function () {
    showAttrs = !showAttrs;
    GK.store.set('ui.itemTable.showAttrs', showAttrs);
    syncAttrView();
  };
  $('#itDemo').onclick = function () {
    if (ctx.touchState) ctx.touchState();
    items = clone(SAMPLE);
    $('#itSearch').value = ''; $('#itFilterType').value = ''; $('#itFilterRarity').value = '';
    renderAll(); GK.toast('已载入示例：' + items.length + ' 件物品');
  };
  $('#itClear').onclick = function () {
    if (!items.length) { GK.toast('物品表已经是空的'); return; }
    if (!window.confirm('清空全部 ' + items.length + ' 件物品？（可用撤销恢复）')) return;
    if (ctx.touchState) ctx.touchState();
    items = []; renderAll(); GK.toast('已清空物品表');
  };
  $('#itSearch').addEventListener('input', renderTable);
  $('#itFilterType').addEventListener('change', renderTable);
  $('#itFilterRarity').addEventListener('change', renderTable);
  $('#itBody').addEventListener('input', function (e) {
    var tr = e.target.closest('tr[data-i]'); if (!tr) return;
    var it = items[+tr.dataset.i], k = e.target.dataset.k; if (!it || FIELDS.indexOf(k) < 0) return;
    if (NUM_FIELDS[k]) { var nv = parseFloat(e.target.value); it[k] = isFinite(nv) ? nv : (k === 'weight' ? 10 : 0); } else it[k] = e.target.value;
    renderStats(); renderIssues();
    var v = validate();
    root.querySelectorAll('#itBody tr[data-i]').forEach(function (rowEl) {
      var idx = +rowEl.dataset.i, row = items[idx]; if (!row) return;
      var rowBad = !!v.bad[idx], idv = String(row.id || '').trim();
      rowEl.classList.toggle('row-miss', rowBad);
      var idEl = rowEl.querySelector('[data-k="id"]'), nmEl = rowEl.querySelector('[data-k="name"]');
      if (idEl) idEl.classList.toggle('id-missing', !idv || (v.dupIds[idv] || 0) > 1);
      if (nmEl) nmEl.classList.toggle('id-missing', !String(row.name || '').trim());
      rowEl.querySelectorAll('input.it-num').forEach(function (numEl) { numEl.classList.toggle('id-missing', numOr(row[numEl.dataset.k], 0) < 0); });
    });
  });
  $('#itBody').addEventListener('change', function (e) {
    if (e.target.dataset.k === 'type' || e.target.dataset.k === 'rarity') { updateFilterOptions(); renderIssues(); }
  });
  $('#itBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b) return;
    var i = +b.dataset.del; if (!items[i]) return;
    if (ctx.touchState) ctx.touchState();
    items.splice(i, 1); renderAll();
  });
  $('#itImpBtn').onclick = function () { var b = $('#itImpBox'); b.style.display = b.style.display === 'none' ? '' : 'none'; if (b.style.display === '') $('#itImpArea').focus(); };
  $('#itImpCancel').onclick = function () { $('#itImpBox').style.display = 'none'; };
  $('#itImpApply').onclick = function () { if (replaceItems(parseImport($('#itImpArea').value), null)) $('#itImpBox').style.display = 'none'; };
  $('#itImpFile').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    GK.readFile(f).then(function (txt) {
      $('#itImpArea').value = String(txt || '').slice(0, 16000);
      if (replaceItems(parseImport(txt), '已从 ' + f.name + ' 导入物品表')) $('#itImpBox').style.display = 'none';
    }).catch(function () { GK.toast('读取文件失败', 'err'); });
    e.target.value = '';
  });
  $('#itCpCsv').onclick = function () { if (!items.length) { GK.toast('空表没有可复制的内容', 'err'); return; } GK.copy(csvStr()); GK.toast('已复制 ' + items.length + ' 件物品的 CSV'); };
  $('#itDlCsv').onclick = function () { if (!items.length) { GK.toast('空表没有可导出的内容：先添加物品或载入示例', 'err'); return; } GK.download('items.csv', '\uFEFF' + csvStr() + '\r\n', 'text/csv;charset=utf-8'); GK.toast('已导出 items.csv'); };
  $('#itDlJson').onclick = function () { if (!items.length) { GK.toast('空表没有可导出的内容：先添加物品或载入示例', 'err'); return; } GK.download('items.json', jsonStr(), 'application/json;charset=utf-8'); GK.toast('已导出 items.json'); };
  ctx.onTheme(function () { updateFilterOptions(); syncAttrView(); renderTable(); });
  ctx.registerState({
    full: true,
    labels: { items: '物品表' },
    hidden: ['search', 'filterType', 'filterRarity'],
    get: function () { return { items: clone(items), search: $('#itSearch').value, filterType: $('#itFilterType').value, filterRarity: $('#itFilterRarity').value }; },
    set: function (st) {
      if (!st || typeof st !== 'object') return;
      if (Array.isArray(st.items)) items = st.items.map(normItem);
      $('#itSearch').value = st.search || '';
      renderAll();
      if (st.filterType && Array.prototype.some.call($('#itFilterType').options, function (o) { return o.value === st.filterType; })) $('#itFilterType').value = st.filterType;
      if (st.filterRarity && Array.prototype.some.call($('#itFilterRarity').options, function (o) { return o.value === st.filterRarity; })) $('#itFilterRarity').value = st.filterRarity;
      renderTable();
    }
  });

  renderAll();
  if (ctx.touchState) ctx.touchState({ undo: false });
});
