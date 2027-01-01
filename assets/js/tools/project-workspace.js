/* 游戏项目工作区：资产挂载、ID 引用校验、整包导出 JSON/CSV/Lua/TS、快照 Diff */
GK.registerTool('project-workspace', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var KEY = 'projects.v1', db = { list: {}, current: '' }, selAsset = null, lastExport = '', lastExt = 'json', lastDiff = [];
  var TYPE_MAP = { 'loot-sim': '掉落表', 'growth-curve': '成长曲线', 'level-editor': '地图', 'dialogue-editor': '对话', 'localization': '词条', 'stat-table': '数值表', 'save-tool': '存档', 'config-validate': '配置校验', 'economy-sim': '经济表', 'name-gen': '词库', 'atlas-pack': '图集', 'audio-toolbox': '音频' };
  var TYPES = ['通用', '物品表', '掉落表', '成长曲线', '数值表', '地图', '对话', '词条', '经济表', '图集', '其他'];
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">项目 <small>GAME PROJECT WORKSPACE</small><span class="ph-r"><span class="pill acc" id="pwPill">未创建项目</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:8px;flex-wrap:wrap">
        <label class="f" style="width:180px"><span>当前项目</span><select id="pwSel"></select></label>
        <label class="f" style="flex:1;min-width:160px"><span>项目名 <em>新建或重命名</em></span><input type="text" id="pwName" placeholder="例如：星原"></label>
        <button class="btn sm primary" id="pwCreate">新建项目</button>
        <button class="btn sm" id="pwRename">重命名</button>
        <button class="btn sm ghost" id="pwDemo">导入示例项目</button>
        <button class="btn sm ghost" id="pwDelete">删除项目</button>
      </div>
      <div class="hint" style="margin-top:8px">项目数据只保存在当前浏览器的 localStorage（键名 gk.projects.v1）。把各个工具的参数快照挂进项目，统一做引用检查、整包导出和改前改后对比。</div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">游戏数据包 <small>GAME DATA PACK · 统一字段 / 版本 / 跨表引用</small>
      <span class="ph-r"><span class="pill" id="dpPill">0 / 8 类</span></span>
    </div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <button class="btn sm ghost" id="dpHarvest" title="读取 batch-id / growth-curve / loot-sim / item-table / level-editor / dialogue-editor / random-draw / hash-gen 最近一次导出的内容">读取最近导出</button>
        <label class="btn sm ghost" style="margin:0">挂入导出文件<input type="file" id="dpFile" accept=".csv,.json,.tsv,.txt,.tmx" multiple hidden></label>
        <select id="dpKindSel" title="自动识别不了时，可在这里指定文件类型" style="height:28px;font-size:11.5px;max-width:170px"><option value="">文件类型：自动识别</option><option value="items">物品表</option><option value="loot">掉落表</option><option value="growth">成长曲线</option><option value="dialogue">对话</option><option value="level">关卡地图</option><option value="batch">批量 ID</option><option value="draw">随机 / 赛程</option><option value="hash">承诺哈希</option></select>
        <button class="btn sm ghost" id="dpFromAssets">从项目资产生成</button>
        <button class="btn sm ghost" id="dpClear">清空数据包</button>
        <span class="hint" style="margin:0;flex:1;min-width:160px">在工具里下载一次 CSV/JSON 后点「读取最近导出」，或直接挂入导出文件；字段名会自动统一并检查跨表引用。</span>
      </div>
      <div class="rowf" style="align-items:center;gap:8px;flex-wrap:wrap">
        <label class="f" style="width:158px;flex:0 0 158px;margin:0"><span>数据版本 <em>写进 game_data.js</em></span><input type="text" id="dpVer" value="1.0.0" placeholder="1.0.0" maxlength="24"></label>
        <button class="btn xs ghost" id="dpBump" title="版本号末尾数字 +1">版本 +1</button>
        <span class="pill" id="dpSchemaPill">schema v1</span>
      </div>
      <div id="dpSlots" class="dp-slots"></div>
      <div class="tgrid c2" style="margin-top:12px">
        <div>
          <div class="rowf" style="align-items:center;justify-content:space-between;margin-bottom:5px"><span class="mini-label" style="margin:0">跨表引用检查</span><span class="pill" id="dpCheckPill">—</span></div>
          <div class="out" id="dpChecks" style="min-height:96px;max-height:190px;overflow:auto;font-size:12px;padding:9px 11px">还没有数据。</div>
        </div>
        <div>
          <div class="rowf" style="align-items:center;justify-content:space-between;margin-bottom:5px"><span class="mini-label" style="margin:0">game_data.js 预览 <span class="hint" style="margin-left:6px">globalThis.GAME_DATA（浏览器 = window）· 兼容 module.exports</span></span>
            <span style="display:flex;gap:5px"><button class="btn xs ghost" id="dpCopyJs">复制 JS</button><button class="btn sm primary" id="dpDlJs">一键导出 game_data.js</button></span>
          </div>
          <textarea id="dpJs" class="code" readonly style="width:100%;height:190px;font-size:11px;line-height:1.5"></textarea>
        </div>
      </div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">挂入数据资产 <small>ADD ASSETS</small><span class="ph-r"><span class="pill" id="pwSavedCount">—</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:center">
            <button class="btn sm" id="pwScan">扫描已保存的工具数据</button>
            <span class="hint" style="margin:0;flex:1">读取各工具的本机自动保存参数（如掉落模拟器、关卡编辑器、对话编辑器…）</span>
          </div>
          <div id="pwToolList" style="display:none;margin-top:8px;border:1px solid var(--line);border-radius:5px;max-height:160px;overflow:auto"></div>
          <div id="pwToolAct" style="display:none;margin-top:6px"><button class="btn sm primary" id="pwAddTools">挂入选中的工具数据</button> <button class="btn sm ghost" id="pwScanCancel">取消</button></div>
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">
            <div class="rowf" style="align-items:flex-end">
              <label class="f"><span>资产名</span><input type="text" id="pwAssetName" placeholder="如：items"></label>
              <label class="f" style="max-width:120px"><span>类型</span><select id="pwAssetType">${TYPES.map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('')}</select></label>
              <label class="btn sm ghost" style="height:30px;margin-bottom:0">导入 JSON 文件<input type="file" id="pwFile" accept=".json,application/json" multiple hidden></label>
            </div>
            <label class="f" style="margin-top:8px"><span>或直接粘贴 JSON <em>对象 / 数组 / 多语言 key 表都可以</em></span>
              <textarea id="pwPaste" class="mono" rows="4" placeholder='[{"id":"wood","name":"木头"},{"id":"stone","name":"石头"}]' spellcheck="false"></textarea></label>
            <div class="rowf" style="margin-top:8px"><button class="btn sm primary" id="pwAddPaste">从粘贴内容添加资产</button><span class="hint" style="margin:0">粘贴的 JSON 必须是合法的对象或数组</span></div>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">引用检查 <small>ID REFERENCES</small><span class="ph-r"><span class="pill" id="pwValPill">—</span></span></div>
        <div class="tpanel-b"><div class="out" id="pwValOut" style="min-height:76px;font-size:12px">先创建项目并挂入至少一个带 id / key 的资产。</div></div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">快照与改前 / 改后对比 <small>SNAPSHOTS · DIFF</small><span class="ph-r"><span class="pill" id="pwSnapPill">0 个快照</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end">
            <label class="f" style="flex:1"><span>本次快照说明 <em>可留空</em></span><input type="text" id="pwSnapLabel" placeholder="如：改前 / 加暮铁剑前"></label>
            <button class="btn sm" id="pwSnap">保存当前快照</button>
          </div>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>改前（A）</span><select id="pwSnapA"></select></label>
            <label class="f"><span>改后（B）</span><select id="pwSnapB"><option value="__current">当前资产</option></select></label>
          </div>
          <div class="rowf" style="margin-top:8px"><button class="btn sm primary" id="pwDiffBtn">对比快照</button><button class="btn sm ghost" id="pwSnapDel">删除选中的 A 快照</button><span class="hint" style="margin:0">先保存“改前”，修改资产后再保存“改后”，即可看字段级差异。</span></div>
          <div class="tbl-wrap" style="max-height:200px;margin-top:8px;border:1px solid var(--line);border-radius:5px"><table class="tbl"><thead><tr><th>字段路径</th><th>改前 A</th><th>改后 B</th><th>变化</th></tr></thead><tbody id="pwDiffBody"><tr><td colspan="4" style="color:var(--dim)">还没有对比</td></tr></tbody></table></div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">项目资产 <small>ASSETS</small><span class="ph-r"><span class="pill" id="pwAssetCount">0 项</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:280px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>#</th><th>资产名</th><th>类型</th><th>来源</th><th>大小</th><th>ID / 引用</th><th></th></tr></thead><tbody id="pwAssets"><tr><td colspan="7" style="color:var(--dim)">还没有项目</td></tr></tbody></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">资产预览 <small>PREVIEW</small><span class="ph-r"><button class="btn sm ghost" id="pwDelAsset">移除选中资产</button></span></div>
        <div class="tpanel-b"><textarea id="pwPreview" class="mono" readonly style="width:100%;height:150px;font-size:11px;line-height:1.5" placeholder="点击资产行查看内容"></textarea></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">整包导出 <small>BUNDLE EXPORT · JSON / CSV / LUA / TS</small><span class="ph-r">
          <select id="pwExpFmt" style="height:26px;width:100px"><option value="json">JSON</option><option value="csv">CSV</option><option value="lua">Lua</option><option value="ts">TypeScript</option></select>
          <button class="btn sm ghost" id="pwCopyExp">复制</button><button class="btn sm primary" id="pwDlExp">下载</button>
        </span></div>
        <div class="tpanel-b"><textarea id="pwExpOut" class="mono" readonly style="width:100%;height:190px;font-size:11px;line-height:1.5" placeholder="生成后显示整包导出文本"></textarea><div class="hint" id="pwExpHint" style="margin-top:6px">整包导出会把当前项目下所有资产按资产名收进一个对象；CSV 会展开成 asset,path,value 三列。</div></div>
      </div>
    </div>
  </div>`;

  function loadDb() {
    var v = GK.store.get(KEY, null);
    if (!v || typeof v !== 'object' || !v.list) v = { list: {}, current: '' };
    db = v;
    Object.keys(db.list).forEach(function (k) { ensurePack(db.list[k]); });
    if (db.current && !db.list[db.current]) db.current = (Object.keys(db.list)[0] || '');
  }
  function saveDb() { GK.store.set(KEY, db); }
  function proj() { var p = db.current ? db.list[db.current] : null; if (!p) return null; ensurePack(p); return p; }
  function ensurePack(p) {
    if (!p || typeof p !== 'object') return null;
    if (!p.dataPack || typeof p.dataPack !== 'object') p.dataPack = { version: '1.0.0', schemaVersion: 1, slots: {} };
    if (!p.dataPack.slots || typeof p.dataPack.slots !== 'object') p.dataPack.slots = {};
    if (!p.dataPack.version) p.dataPack.version = '1.0.0';
    return p.dataPack;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function sanitizeName(s) { return String(s || '').trim().replace(/[\\/:*?"<>|]/g, '_') || 'asset'; }
  function uniqueAssetName(p, name) {
    var base = sanitizeName(name), n = base, i = 2, used = {};
    (p.assets || []).forEach(function (a) { used[a.name] = 1; });
    while (used[n]) n = base + '_' + (i++);
    return n;
  }
  function touch() { saveDb(); renderAll(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }
  function isPlainObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  /* ---- ID / 引用收集 ---- */
  function collectIds(data, type) {
    var ids = {};
    function add(v) { if (v === null || v === undefined) return; if (typeof v === 'string' || typeof v === 'number') ids[String(v)] = 1; }
    if (type === '词条' && isPlainObj(data)) Object.keys(data).forEach(add);
    (function walk(v, depth) {
      if (depth > 8 || v == null || typeof v !== 'object') return;
      if (Array.isArray(v)) { v.forEach(function (x) { walk(x, depth + 1); }); return; }
      ['id', 'key', 'code'].forEach(function (k) { if (v[k] !== undefined && typeof v[k] !== 'object') add(v[k]); });
      if (isPlainObj(v.flags)) Object.keys(v.flags).forEach(add);
      Object.keys(v).forEach(function (k) { if (v[k] && typeof v[k] === 'object') walk(v[k], depth + 1); });
    })(data, 0);
    return ids;
  }
  function collectRefs(data) {
    var refs = [];
    (function walk(v, path, depth) {
      if (depth > 8 || v == null) return;
      if (typeof v === 'string') {
        var m; var re = /@([A-Za-z0-9_\u4e00-\u9fa5\-]+)/g;
        while ((m = re.exec(v))) refs.push({ path: path, ref: m[1] });
        return;
      }
      if (Array.isArray(v)) { v.forEach(function (x, i) { walk(x, path + '[' + i + ']', depth + 1); }); return; }
      if (typeof v === 'object') Object.keys(v).forEach(function (k) {
        var val = v[k], p = path ? path + '.' + k : k;
        if (/^(ref|refs|itemId|dropId|targetId|requireId|next|nextFalse)$/i.test(k)) {
          if (typeof val === 'string' && val.trim()) refs.push({ path: p, ref: val.trim().replace(/^@/, '') });
          else if (Array.isArray(val)) val.forEach(function (x, i) { if (typeof x === 'string' && x.trim()) refs.push({ path: p + '[' + i + ']', ref: x.trim().replace(/^@/, '') }); });
        }
        if (val && typeof val === 'object') walk(val, p, depth + 1);
      });
    })(data, '', 0);
    return refs;
  }
  function assetStats(a) { var ids = collectIds(a.data, a.type), refs = collectRefs(a.data); return { ids: ids, idCount: Object.keys(ids).length, refs: refs, refCount: refs.length }; }
  function allStats() {
    var p = proj(); if (!p) return { ids: {}, refs: [], per: [] };
    var ids = {}, per = [], refs = [];
    p.assets.forEach(function (a) {
      var st = assetStats(a); Object.keys(st.ids).forEach(function (k) { ids[k] = (ids[k] || 0) + 1; });
      st.refs.forEach(function (r) { refs.push({ asset: a.name, path: r.path, ref: r.ref }); });
      per.push({ asset: a.name, type: a.type, idCount: st.idCount, refCount: st.refCount, missing: st.refs.filter(function (r) { return !ids[r.ref]; }).length });
    });
    // 所有资产 ID 汇总后重新统计 missing
    per.forEach(function (q) { q.missing = refs.filter(function (r) { return r.asset === q.asset && !ids[r.ref]; }).length; });
    return { ids: ids, refs: refs, per: per };
  }
  /* ---- 渲染 ---- */
  function renderProjects() {
    var names = Object.keys(db.list);
    if (!db.current && names.length) db.current = names[0];
    $('#pwSel').innerHTML = names.length ? names.map(function (n) { return '<option value="' + GK.esc(n) + '"' + (n === db.current ? ' selected' : '') + '>' + GK.esc(n) + '</option>'; }).join('') : '<option value="">（还没有项目）</option>';
    var p = proj();
    $('#pwName').value = p ? p.name : $('#pwName').value;
    $('#pwPill').textContent = p ? p.name + ' · ' + p.assets.length + ' 个资产' : '未创建项目';
  }
  function renderAssets() {
    var p = proj(), body = $('#pwAssets');
    if (!p) { body.innerHTML = '<tr><td colspan="7" style="color:var(--dim)">先在上方新建一个项目，或导入示例项目</td></tr>'; $('#pwAssetCount').textContent = '0 项'; return; }
    $('#pwAssetCount').textContent = p.assets.length + ' 项';
    if (!p.assets.length) { body.innerHTML = '<tr><td colspan="7" style="color:var(--dim)">还没有资产。扫描已保存工具数据，或在上方粘贴 / 导入 JSON。</td></tr>'; return; }
    var stats = allStats(), map = {}; stats.per.forEach(function (q) { map[q.asset] = q; });
    body.innerHTML = p.assets.map(function (a, i) {
      var q = map[a.name] || { idCount: 0, refCount: 0, missing: 0 };
      return '<tr data-aid="' + a.id + '" style="cursor:pointer;' + (a.id === selAsset ? 'background:var(--accent-s)' : '') + '"><td>' + (i + 1) + '</td><td><b>' + GK.esc(a.name) + '</b></td><td><span class="pill">' + GK.esc(a.type) + '</span></td><td style="font-size:11px;color:var(--sub)">' + GK.esc(a.source) + '</td><td class="num">' + GK.bytes(JSON.stringify(a.data).length) + '</td><td>' + q.idCount + ' / ' + q.refCount + (q.missing ? ' <b style="color:#e05d5d">缺 ' + q.missing + '</b>' : '') + '</td><td><button class="btn sm ghost" data-adel="' + a.id + '">×</button></td></tr>';
    }).join('');
    body.querySelectorAll('[data-aid]').forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest('[data-adel]')) return; selAsset = tr.dataset.aid; renderAssets(); renderPreview(); }; });
    body.querySelectorAll('[data-adel]').forEach(function (b) { b.onclick = function () { removeAsset(b.dataset.adel); }; });
  }
  function renderPreview() {
    var p = proj(), a = p && p.assets.find(function (x) { return x.id === selAsset; });
    $('#pwPreview').value = a ? JSON.stringify(a.data, null, 2) : '';
  }
  function renderValidation() {
    var p = proj(), out = $('#pwValOut'), pill = $('#pwValPill');
    if (!p || !p.assets.length) { out.textContent = '先创建项目并挂入至少一个带 id / key 的资产。'; pill.textContent = '—'; return; }
    var st = allStats();
    var missing = st.refs.filter(function (r) { return !st.ids[r.ref]; });
    pill.textContent = missing.length ? '缺 ' + missing.length + ' 处引用' : '引用全部有效';
    var html = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><span class="pill">ID 总数 ' + Object.keys(st.ids).length + '</span><span class="pill">引用 ' + st.refs.length + ' 处</span><span class="pill" style="' + (missing.length ? 'color:#e05d5d' : '') + '">未解析 ' + missing.length + ' 处</span></div>';
    st.per.forEach(function (q) { html += '<div style="margin:3px 0">' + GK.esc(q.asset) + '（' + GK.esc(q.type) + '）：<b>' + q.idCount + '</b> 个 ID，<b>' + q.refCount + '</b> 处引用' + (q.missing ? '，<b style="color:#e05d5d">' + q.missing + ' 处找不到</b>' : '') + '</div>'; });
    if (missing.length) html += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><b style="color:#e05d5d">未解析引用：</b><div style="max-height:120px;overflow:auto;line-height:1.7">' + missing.map(function (r) { return '<div><span class="mono">' + GK.esc(r.asset + '.' + r.path) + '</span> → <b style="color:#e05d5d">' + GK.esc(r.ref) + '</b></div>'; }).join('') + '</div></div>';
    else html += '<div style="margin-top:8px;color:var(--ok,#3cb371)">所有以 @ 开头或以 ref / itemId / next / targetId 等字段声明的引用都能在项目 ID 池里找到。</div>';
    out.innerHTML = html;
  }
  function renderSnapshots() {
    var p = proj(), snaps = p ? p.snapshots : [];
    $('#pwSnapPill').textContent = snaps.length + ' 个快照';
    $('#pwSnapA').innerHTML = snaps.length ? snaps.map(function (s, i) { return '<option value="' + s.id + '">' + GK.esc(s.label) + ' · ' + s.at + '</option>'; }).join('') : '<option value="">（先保存一个快照）</option>';
    $('#pwSnapB').innerHTML = snaps.length ? snaps.map(function (s) { return '<option value="' + s.id + '">' + GK.esc(s.label) + ' · ' + s.at + '</option>'; }).join('') + '<option value="__current">当前资产</option>' : '<option value="__current">当前资产</option>';
    if (snaps.length > 1) $('#pwSnapB').value = '__current';
  }
  function renderAll() { renderProjects(); renderAssets(); renderPreview(); renderValidation(); renderSnapshots(); renderExport(); renderDataPack(); }
  /* ---- 资产操作 ---- */
  function guessType(id, name) { return TYPE_MAP[id] || (/loot|drop|掉落/i.test(name) ? '掉落表' : /dialog|dialogue|对话/i.test(name) ? '对话' : /loc|i18n|词条|语言/i.test(name) ? '词条' : /map|level|地图/i.test(name) ? '地图' : '通用'); }
  function addAsset(name, type, data, source) {
    var p = proj(); if (!p) { GK.toast('请先新建或选择一个项目', 'err'); return; }
    p.assets.push({ id: uid(), name: uniqueAssetName(p, name), type: type || '通用', data: GK.deepClone(data), source: source || '手动', at: new Date().toLocaleTimeString('zh-CN', { hour12: false }) });
    touch();
  }
  function removeAsset(id) {
    var p = proj(); if (!p) return;
    p.assets = p.assets.filter(function (a) { return a.id !== id; });
    if (selAsset === id) selAsset = null; touch();
  }
  function makeDemoProject() {
    var name = '星原示例';
    if (db.list[name] && !window.confirm('已存在“星原示例”项目，覆盖它吗？')) return;
    var items = [{ id: 'wood', name: '木头', price: 1 }, { id: 'stone', name: '石头', price: 1.5 }, { id: 'twilight_iron', name: '暮铁', price: 6 }, { id: 'shadow_crystal', name: '暗影水晶', price: 12 }, { id: 'twilight_sword', name: '暮铁剑', price: 40 }];
    var loot = [{ group: '普通掉落', itemId: 'wood', weight: 40 }, { group: '普通掉落', itemId: 'stone', weight: 35 }, { group: '稀有', itemId: 'twilight_iron', weight: 12 }, { group: '稀有', itemId: 'shadow_crystal', weight: 3 }, { group: '稀有', itemId: '@missing_rune', weight: 1 }];
    var dialog = { version: 1, start: 'n1', nodes: [{ id: 'n1', type: 'say', speaker: '村长', text: '带上暮铁剑去北边。', next: 'n2' }, { id: 'n2', type: 'action', effect: 'item:twilight_sword+1', next: 'n3' }, { id: 'n3', type: 'end' }] };
    var loc = { npc_chief_hello: { zh: '村长好', en: 'Hello chief' }, item_twilight_sword: { zh: '暮铁剑', en: 'Twilight Sword' } };
    db.list[name] = { name: name, assets: [], snapshots: [] }; db.current = name;
    addAsset('items', '物品表', items, '示例');
    addAsset('loot_table', '掉落表', loot, '示例');
    addAsset('dialogue_chief', '对话', dialog, '示例');
    addAsset('localization', '词条', loc, '示例');
    touch(); GK.toast('已导入示例项目：故意留下 1 处缺失引用 @missing_rune');
  }
  /* ---- 快照 ---- */
  function snapshotAssets() { var p = proj(); return p ? GK.deepClone(p.assets) : []; }
  function assetsToMap(assets) { var m = {}; (assets || []).forEach(function (a) { m[a.name] = a.data; }); return m; }
  function saveSnapshot() {
    var p = proj(); if (!p) { GK.toast('请先创建项目', 'err'); return; }
    var label = ($('#pwSnapLabel').value || '').trim() || ('快照 ' + (p.snapshots.length + 1));
    p.snapshots.push({ id: uid(), label: label, at: new Date().toLocaleString('zh-CN', { hour12: false }), assets: snapshotAssets() });
    if (p.snapshots.length > 12) p.snapshots.shift();
    $('#pwSnapLabel').value = ''; touch(); GK.toast('已保存快照：' + label);
  }
  function runDiff() {
    var p = proj(); if (!p) return;
    var av = $('#pwSnapA').value, bv = $('#pwSnapB').value;
    var sa = p.snapshots.find(function (s) { return s.id === av; }), sb = bv === '__current' ? { assets: snapshotAssets() } : p.snapshots.find(function (s) { return s.id === bv; });
    if (!sa || !sb) { GK.toast('请先保存至少一个快照', 'err'); return; }
    var a = assetsToMap(sa.assets), b = assetsToMap(sb.assets);
    lastDiff = GK.diffJson(a, b).filter(function (d) { return d.kind !== 'same'; });
    renderDiff();
  }
  function showVal(v) { if (v === undefined) return '—'; try { return typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v); } catch (e) { return String(v); } }
  function renderDiff() {
    var colors = { added: '#3cb371', removed: '#e05d5d', changed: '#e0a04d' }, labels = { added: '新增', removed: '删除', changed: '修改' };
    $('#pwDiffBody').innerHTML = lastDiff.length ? lastDiff.map(function (d) {
      return '<tr><td class="mono" style="word-break:break-all">' + GK.esc(d.path) + '</td><td class="mono" style="max-width:180px;word-break:break-all">' + GK.esc(showVal(d.a)) + '</td><td class="mono" style="max-width:180px;word-break:break-all">' + GK.esc(showVal(d.b)) + '</td><td><b style="color:' + colors[d.kind] + '">' + labels[d.kind] + '</b></td></tr>';
    }).join('') : '<tr><td colspan="4" style="color:var(--dim)">两个快照的资产内容完全一致</td></tr>';
  }
  /* ---- 整包导出 ---- */
  function flatten(v, path, out) {
    if (v === null || v === undefined || typeof v !== 'object') { out.push([path, typeof v === 'string' ? v : JSON.stringify(v)]); return; }
    if (Array.isArray(v)) { if (!v.length) { out.push([path, '[]']); return; } v.forEach(function (x, i) { flatten(x, path + '[' + i + ']', out); }); return; }
    var keys = Object.keys(v); if (!keys.length) { out.push([path, '{}']); return; }
    keys.forEach(function (k) { flatten(v[k], path ? path + '.' + k : k, out); });
  }
  function buildExport() {
    var p = proj(); if (!p) return '';
    var bundle = { project: p.name, format: 1, exportedAt: new Date().toISOString(), assets: assetsToMap(p.assets) };
    var fmt = $('#pwExpFmt').value; lastExt = fmt === 'ts' ? 'ts' : fmt;
    if (fmt === 'json') return JSON.stringify(bundle, null, 2);
    if (fmt === 'lua') return '-- Dev Toolbox 项目整包：' + p.name + '\nlocal Project = ' + GK.toLua(bundle) + '\n\nreturn Project\n';
    if (fmt === 'ts') return '// Dev Toolbox 项目整包：' + p.name + '\nexport const gameProject = ' + JSON.stringify(bundle, null, 2) + ' as const;\nexport type GameProject = typeof gameProject;\n';
    var rows = [['asset', 'path', 'value']], totalRows = 0;
    Object.keys(bundle.assets).forEach(function (an) {
      var flat = []; flatten(bundle.assets[an], '', flat);
      flat.forEach(function (r) { if (totalRows < 8000) { rows.push([an, r[0], r[1]]); totalRows++; } });
    });
    return '\uFEFF' + GK.csvEncode(rows) + (totalRows >= 8000 ? '\n# 仅导出前 8000 行' : '');
  }
  function renderExport() {
    lastExport = buildExport();
    $('#pwExpOut').value = lastExport;
    var p = proj();
    $('#pwExpHint').textContent = p ? '整包导出当前 ' + p.assets.length + ' 个资产：' + ($('#pwExpFmt').value === 'csv' ? 'asset,path,value 三列（最多 8000 行）' : $('#pwExpFmt').value === 'lua' ? '可直接 require 的 Lua 表（Project.assets）' : $('#pwExpFmt').value === 'ts' ? 'TypeScript as const 常量，带类型别名' : 'JSON 对象 { project, format, exportedAt, assets }') + '。' : '先创建一个项目。';
  }
  /* ---- 事件 ---- */
  $('#pwSel').onchange = function () { db.current = this.value; saveDb(); selAsset = null; renderAll(); };
  $('#pwCreate').onclick = function () {
    var name = ($('#pwName').value || '').trim(); if (!name) { GK.toast('请输入项目名', 'err'); return; }
    if (db.list[name]) { db.current = name; saveDb(); renderAll(); GK.toast('已打开项目「' + name + '」'); return; }
    db.list[name] = { name: name, assets: [], snapshots: [] }; db.current = name; touch(); GK.toast('已新建项目「' + name + '」');
  };
  $('#pwRename').onclick = function () {
    var p = proj(); if (!p) { GK.toast('没有选中的项目', 'err'); return; }
    var nn = ($('#pwName').value || '').trim(); if (!nn) { GK.toast('请输入新的项目名', 'err'); return; }
    if (nn === p.name) return; if (db.list[nn]) { GK.toast('项目名已存在', 'err'); return; }
    delete db.list[p.name]; p.name = nn; db.list[nn] = p; db.current = nn; touch();
  };
  $('#pwDelete').onclick = function () { var p = proj(); if (!p) return; if (!window.confirm('删除项目「' + p.name + '」及其全部快照？')) return; delete db.list[p.name]; db.current = Object.keys(db.list)[0] || ''; selAsset = null; touch(); };
  $('#pwDemo').onclick = makeDemoProject;
  $('#pwScan').onclick = function () {
    var rows = [], saved = 0;
    GK.TOOLS.forEach(function (t) {
      var st = GK.store.get('t.' + t.id + '.state', null); if (!st) return;
      saved++;
      rows.push('<label style="display:flex;align-items:center;gap:6px;padding:4px 8px;border-bottom:1px solid var(--line);font-size:12px"><input type="checkbox" value="' + t.id + '"><b>' + GK.esc(t.short) + '</b><span class="hint" style="margin:0">' + GK.esc(t.cat) + ' · 约 ' + GK.bytes(JSON.stringify(st).length) + '</span></label>');
    });
    $('#pwSavedCount').textContent = saved ? saved + ' 个工具已保存' : '暂无已保存工具';
    $('#pwToolList').innerHTML = rows.length ? rows.join('') : '<div class="hint" style="padding:8px">还没有任何工具的本机自动保存数据。先打开并调整一个工具，再来挂入。</div>';
    $('#pwToolList').style.display = 'block'; $('#pwToolAct').style.display = rows.length ? 'block' : 'none';
  };
  $('#pwScanCancel').onclick = function () { $('#pwToolList').style.display = 'none'; $('#pwToolAct').style.display = 'none'; };
  $('#pwAddTools').onclick = function () {
    var p = proj(); if (!p) { GK.toast('请先新建或选择项目', 'err'); return; }
    var boxes = Array.prototype.slice.call($('#pwToolList').querySelectorAll('input[type=checkbox]:checked'));
    if (!boxes.length) { GK.toast('请勾选要挂入的工具'); return; }
    boxes.forEach(function (b) {
      var t = GK.byId(b.value), st = GK.store.get('t.' + t.id + '.state', null); if (!st) return;
      addAsset(t.short, guessType(t.id, t.short), st, '工具快照 · ' + t.id);
    });
    $('#pwToolList').style.display = 'none'; $('#pwToolAct').style.display = 'none';
    GK.toast('已挂入 ' + boxes.length + ' 个工具数据');
  };
  $('#pwAddPaste').onclick = function () {
    if (!proj()) { GK.toast('请先新建或选择项目', 'err'); return; }
    var txt = $('#pwPaste').value.trim(); if (!txt) { GK.toast('请粘贴 JSON 内容', 'err'); return; }
    var r = GK.parseJsonSafe(txt); if (!r.ok) { GK.toast('JSON 无效：' + r.error, 'err'); return; }
    var name = ($('#pwAssetName').value || '').trim() || 'asset_' + (proj().assets.length + 1);
    addAsset(name, $('#pwAssetType').value, r.value, '粘贴 JSON');
    $('#pwPaste').value = ''; $('#pwAssetName').value = '';
    GK.toast('已添加资产「' + name + '」');
  };
  $('#pwFile').onchange = function () {
    var fs = Array.prototype.slice.call(this.files || []); this.value = ''; if (!fs.length) return;
    if (!proj()) { GK.toast('请先新建或选择项目', 'err'); return; }
    var ok = 0, bad = 0;
    Promise.all(fs.map(function (f) {
      return GK.readFile(f).then(function (text) {
        var r = GK.parseJsonSafe(text); if (!r.ok) { bad++; return; }
        var nm = ($('#pwAssetName').value || '').trim() || GK.baseName(f.name) || 'asset';
        addAsset(nm, $('#pwAssetType').value, r.value, '文件 · ' + f.name); ok++;
        $('#pwAssetName').value = '';
      }, function () { bad++; });
    })).then(function () { GK.toast('已导入 ' + ok + ' 个 JSON 资产' + (bad ? '，' + bad + ' 个失败' : ''), bad ? 'err' : ''); });
  };
  $('#pwDelAsset').onclick = function () { if (!selAsset) { GK.toast('请先在表格里点选资产', 'err'); return; } removeAsset(selAsset); };
  $('#pwSnap').onclick = saveSnapshot;
  $('#pwSnapDel').onclick = function () { var p = proj(); if (!p) return; var id = $('#pwSnapA').value; if (!id) { GK.toast('没有可删除的快照'); return; } p.snapshots = p.snapshots.filter(function (s) { return s.id !== id; }); touch(); };
  $('#pwDiffBtn').onclick = runDiff;
  $('#pwExpFmt').onchange = renderExport;
  $('#pwCopyExp').onclick = function () { if (!lastExport) { GK.toast('没有可导出的内容', 'err'); return; } GK.copy(lastExport); };
  $('#pwDlExp').onclick = function () {
    var p = proj(); if (!p || !lastExport) { GK.toast('没有可导出的内容', 'err'); return; }
    var base = sanitizeName(p.name) + '-bundle.' + (lastExt === 'ts' ? 'ts' : lastExt === 'lua' ? 'lua' : lastExt === 'csv' ? 'csv' : 'json');
    var mime = lastExt === 'json' ? 'application/json;charset=utf-8' : lastExt === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    GK.download(base, lastExport, mime);
  };
  /* ---- 游戏数据包：统一字段 / 版本 / 跨表引用 / game_data.js ---- */
  var DP_META = [
    { key: 'items', label: '物品表', hint: 'item-table · items.csv / items.json' },
    { key: 'loot', label: '掉落表', hint: 'loot-sim · loot_config.csv / report.csv' },
    { key: 'growth', label: '成长曲线', hint: 'growth-curve · growth_curve.csv / .json' },
    { key: 'dialogue', label: '对话', hint: 'dialogue-editor · dialogue.json' },
    { key: 'level', label: '关卡地图', hint: 'level-editor · level-map.json' },
    { key: 'batch', label: '批量 ID', hint: 'batch-id · ids.csv / ids.json / ids.txt' },
    { key: 'draw', label: '随机/赛程', hint: 'random-draw · random-draw.json / random-draw-history.csv' },
    { key: 'hash', label: '承诺哈希', hint: 'hash-gen · hash.json / hash.txt / manifest.csv' }
  ];
  var DP_HARVEST = [['item-table', 'items'], ['loot-sim', 'loot'], ['growth-curve', 'growth'], ['dialogue-editor', 'dialogue'], ['level-editor', 'level'], ['batch-id', 'batch'], ['random-draw', 'draw'], ['hash-gen', 'hash']];
  function dpClone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function dpNormKey(k) { return String(k == null ? '' : k).replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_\-()（）]/g, ''); }
  function dpText(v) { return v == null ? '' : String(v).trim(); }
  function dpNum(v, def) { var n = parseFloat(v); return isFinite(n) ? n : (def == null ? 0 : def); }
  function dpPick(o, keys) {
    var map = {};
    Object.keys(o || {}).forEach(function (k) { map[dpNormKey(k)] = o[k]; });
    for (var i = 0; i < keys.length; i++) {
      var k = dpNormKey(keys[i]), v = map[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return '';
  }
  function dpTryJson(text) { try { return JSON.parse(String(text == null ? '' : text).replace(/^\uFEFF/, '')); } catch (e) { return null; } }
  function dpCsvObjs(text) {
    var grid = GK.csvParse(String(text || '').replace(/^\uFEFF/, ''));
    if (!grid || grid.length < 2) return null;
    var heads = (grid[0] || []).map(function (h) { return String(h == null ? '' : h).replace(/^\uFEFF/, '').trim(); });
    if (!heads.some(function (h) { return h; })) return null;
    var out = [];
    for (var r = 1; r < grid.length; r++) {
      var row = grid[r] || [];
      if (!row.some(function (c) { return String(c == null ? '' : c).trim() !== ''; })) continue;
      var o = {};
      heads.forEach(function (h, i) { if (h) o[h] = row[i]; });
      out.push(o);
    }
    return out;
  }
  function dpItemsFrom(raw) {
    var arr = null, text = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '').trim() : '';
    if (text) {
      var js = dpTryJson(text);
      if (js) arr = Array.isArray(js) ? js : (Array.isArray(js.items) ? js.items : (Array.isArray(js.data) ? js.data : null));
      else arr = dpCsvObjs(text);
    } else if (Array.isArray(raw)) arr = raw;
    else if (raw && typeof raw === 'object') arr = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.data) ? raw.data : null);
    if (!arr) return null;
    var out = [];
    arr.forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var id = dpText(dpPick(o, ['物品id', 'id', 'itemid', '编号']));
      if (!id) return;
      out.push({
        id: id,
        name: dpText(dpPick(o, ['名称', '物品名称', 'name', '名字'])),
        type: dpText(dpPick(o, ['类型', 'type', '分类'])),
        rarity: dpText(dpPick(o, ['品质', '稀有度', 'rarity', 'quality'])),
        atk: dpNum(dpPick(o, ['攻击', '攻击力', 'atk']), 0),
        def: dpNum(dpPick(o, ['防御', '防御力', 'def']), 0),
        heal: dpNum(dpPick(o, ['回复', '治疗', '回复量', 'heal']), 0),
        value: dpNum(dpPick(o, ['基础价值', '价值', '价格', 'value', 'price']), 0),
        weight: dpNum(dpPick(o, ['权重', 'weight']), 10),
        dropGroup: dpText(dpPick(o, ['掉落分组', '掉落组', 'dropgroup', '分组'])),
        note: dpText(dpPick(o, ['备注', '说明', 'note', 'remark']))
      });
    });
    return out;
  }
  function dpLootFrom(raw) {
    var arr = null, text = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '').trim() : '';
    if (text) {
      var js = dpTryJson(text);
      if (js) arr = Array.isArray(js) ? js : (Array.isArray(js.items) ? js.items : (Array.isArray(js.rows) ? js.rows : (Array.isArray(js.loot) ? js.loot : null)));
      else arr = dpCsvObjs(text);
    } else if (Array.isArray(raw)) arr = raw;
    else if (raw && typeof raw === 'object') arr = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.rows) ? raw.rows : (Array.isArray(raw.loot) ? raw.loot : null));
    if (!arr) return null;
    var out = [];
    arr.forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var itemId = dpText(dpPick(o, ['物品id', 'itemid', 'id', '物品编号']));
      var group = dpText(dpPick(o, ['分组', 'group', '分组名', '掉落分组']));
      var name = dpText(dpPick(o, ['物品名称', '名称', 'name']));
      if (!itemId && !group && !name) return;
      out.push({
        group: group || '默认',
        itemId: itemId,
        name: name,
        rarity: dpText(dpPick(o, ['品质', '稀有度', 'rarity'])),
        weight: dpNum(dpPick(o, ['权重', 'weight']), 0),
        qtyMin: dpNum(dpPick(o, ['数量min', '数量最小', '数量下限', 'qtimin', 'min']), 1),
        qtyMax: dpNum(dpPick(o, ['数量max', '数量最大', '数量上限', 'qtimax', 'max']), 1),
        hardPity: dpNum(dpPick(o, ['硬保底次数', '硬保底', '保底次数', 'pity', 'hardpity']), 0),
        softStart: dpNum(dpPick(o, ['软保底起始', '软保底开始', 'softstart', 'sstart']), 0),
        softStep: dpNum(dpPick(o, ['软保底步长%', '软保底每抽+%', '软保底步长', 'softstep', 'sstep']), 0),
        ten: dpNum(dpPick(o, ['十连', '十连保底', 'ten']), 0),
        first: dpNum(dpPick(o, ['首抽', '首抽保底', 'first']), 0),
        value: dpNum(dpPick(o, ['基础价值', '价值', 'value']), 0)
      });
    });
    return out;
  }
  function dpGrowthFromJson(js) {
    var attrs = js.attributes || js.attrs || {};
    var levels = (Array.isArray(js.levels) ? js.levels : []).map(function (lv) {
      if (Array.isArray(lv)) {
        return { level: dpNum(lv[0], 0), expStep: dpNum(lv[1], 0), expTotal: dpNum(lv[2], 0), kills: dpNum(lv[3], 0), seconds: dpNum(lv[4], 0), cumSharePct: lv[5] == null || lv[5] === '' ? '' : dpNum(lv[5], 0), hp: dpNum(lv[6], 0), atk: dpNum(lv[7], 0), def: dpNum(lv[8], 0), unlock: dpText(lv[9]) };
      }
      var expStep = dpNum(dpPick(lv, ['本级经验', '单级经验', 'expstep', 'exp_step', 'exp']), 0);
      var cumRaw = dpPick(lv, ['累计占比%', '累计占比', 'cumsharepct', 'cum_share_pct']);
      var o = {
        level: dpNum(dpPick(lv, ['等级', 'level', 'lv']), 0),
        expStep: expStep,
        expTotal: dpNum(dpPick(lv, ['累计经验', '总经验', 'exptotal', 'exp_total', 'total']), 0),
        kills: dpNum(dpPick(lv, ['击杀数', '击杀', 'kills']), 0),
        seconds: dpNum(dpPick(lv, ['预计秒数', '秒数', 'seconds', 'sec']), 0),
        cumSharePct: cumRaw === '' ? '' : dpNum(cumRaw, 0),
        hp: dpNum(dpPick(lv, ['hp', '生命', '生命值']), 0),
        atk: dpNum(dpPick(lv, ['atk', '攻击', '攻击力']), 0),
        def: dpNum(dpPick(lv, ['def', '防御', '防御力']), 0),
        unlock: dpText(dpPick(lv, ['解锁', '解锁内容', 'unlock']))
      };
      var sub = lv.attrs || lv.attributes || null;
      if (sub && typeof sub === 'object') {
        if (!o.hp) o.hp = dpNum(sub.hp != null ? sub.hp : sub.HP, 0);
        if (!o.atk) o.atk = dpNum(sub.atk != null ? sub.atk : sub.ATK, 0);
        if (!o.def) o.def = dpNum(sub.def != null ? sub.def : sub.DEF, 0);
      }
      return o;
    }).filter(function (lv) { return lv.level > 0; });
    var unlockByLevel = js.unlockByLevel || {};
    var unlockRules = Array.isArray(js.unlockRules) ? js.unlockRules.map(dpText).filter(Boolean) : (typeof js.unlockRules === 'string' ? js.unlockRules.split(/\r?\n/).map(dpText).filter(Boolean) : []);
    return {
      mode: dpText(js.mode || js.genMode),
      maxLevel: dpNum(js.maxLevel, levels.length ? levels[levels.length - 1].level : 0),
      expFormula: dpText(js.expFormula),
      formula: dpText(js.curveFormula || js.formula),
      expPerKill: js.expPerKill != null && js.expPerKill !== '' ? dpNum(js.expPerKill, 1) : '',
      secPerKill: js.secPerKill != null && js.secPerKill !== '' ? dpNum(js.secPerKill, 1) : '',
      attributes: { hp: dpText(attrs.hp != null ? attrs.hp : (js.hpFormula || '')), atk: dpText(attrs.atk != null ? attrs.atk : (js.atkFormula || '')), def: dpText(attrs.def != null ? attrs.def : (js.defFormula || '')) },
      unlockByLevel: unlockByLevel,
      unlockRules: unlockRules,
      levels: levels
    };
  }
  function dpGrowthFromCsv(text) {
    var rows = dpCsvObjs(text); if (!rows || !rows.length) return null;
    var first = rows[0];
    var levels = rows.map(function (r) {
      var cumRaw = dpPick(r, ['累计占比%', '累计占比', 'cumsharepct', 'cum_share_pct']);
      return {
        level: dpNum(dpPick(r, ['等级', 'level', 'lv']), 0),
        expStep: dpNum(dpPick(r, ['本级经验', '单级经验', 'expstep', 'exp_step', 'exp']), 0),
        expTotal: dpNum(dpPick(r, ['累计经验', '总经验', 'exptotal', 'exp_total', 'total']), 0),
        kills: dpNum(dpPick(r, ['击杀数', '击杀', 'kills']), 0),
        seconds: dpNum(dpPick(r, ['预计秒数', '秒数', 'seconds', 'sec']), 0),
        cumSharePct: cumRaw === '' ? '' : dpNum(cumRaw, 0),
        hp: dpNum(dpPick(r, ['hp', '生命', '生命值']), 0),
        atk: dpNum(dpPick(r, ['atk', '攻击', '攻击力']), 0),
        def: dpNum(dpPick(r, ['def', '防御', '防御力']), 0),
        unlock: dpText(dpPick(r, ['解锁', '解锁内容', 'unlock']))
      };
    }).filter(function (lv) { return lv.level > 0; });
    if (!levels.length) return null;
    return {
      mode: '', maxLevel: levels[levels.length - 1].level, expFormula: '', formula: dpText(dpPick(first, ['公式', 'formula'])),
      expPerKill: dpNum(dpPick(first, ['每次击杀经验', 'expPerKill', 'exp_per_kill']), 1), secPerKill: '',
      attributes: { hp: dpText(dpPick(first, ['HP公式', 'hp_formula'])), atk: dpText(dpPick(first, ['ATK公式', 'atk_formula'])), def: dpText(dpPick(first, ['DEF公式', 'def_formula'])) },
      unlockByLevel: {}, unlockRules: [], levels: levels
    };
  }
  function dpGrowthFrom(raw) {
    var text = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '').trim() : '';
    if (text) {
      var js = dpTryJson(text);
      if (js && typeof js === 'object') { var g = dpGrowthFromJson(js); return g && g.levels.length ? g : null; }
      return dpGrowthFromCsv(text);
    }
    if (raw && typeof raw === 'object' && Array.isArray(raw.levels)) { var g2 = dpGrowthFromJson(raw); return g2 && g2.levels.length ? g2 : null; }
    return null;
  }
  function dpPruneObj(o) { var out = {}; Object.keys(o || {}).forEach(function (k) { var v = o[k]; if (v !== '' && v != null) out[k] = v; }); return out; }
  function dpMergeGrowth(a, b) {
    if (!a) return b; if (!b) return a;
    var out = {};
    ['mode', 'maxLevel', 'expFormula', 'formula', 'expPerKill', 'secPerKill'].forEach(function (k) {
      var av = a[k], bv = b[k], use;
      if (k === 'formula' && bv && /PCHIP/i.test(String(bv)) && av && !/PCHIP/i.test(String(av))) use = av;
      else use = (bv !== '' && bv != null) ? bv : av;
      out[k] = use;
    });
    out.attributes = Object.assign({}, dpPruneObj(a.attributes), dpPruneObj(b.attributes));
    out.unlockByLevel = Object.assign({}, a.unlockByLevel || {}, b.unlockByLevel || {});
    out.unlockRules = (b.unlockRules && b.unlockRules.length) ? b.unlockRules.slice() : (a.unlockRules || []).slice();
    var byLv = {};
    (a.levels || []).concat(b.levels || []).forEach(function (lv) {
      var k = String(+lv.level || lv.level);
      byLv[k] = Object.assign({}, byLv[k] || {}, dpPruneObj(lv));
      if (byLv[k].cumSharePct === undefined) byLv[k].cumSharePct = '';
      if (byLv[k].unlock === undefined) byLv[k].unlock = '';
    });
    out.levels = Object.keys(byLv).map(function (k) { return byLv[k]; }).sort(function (x, y) { return dpNum(x.level, 0) - dpNum(y.level, 0); });
    return out;
  }
  function dpDialogueFrom(raw) {
    var js = typeof raw === 'string' ? dpTryJson(raw) : raw;
    if (!js || typeof js !== 'object' || !Array.isArray(js.nodes)) return null;
    var nodes = js.nodes.map(function (n, i) {
      n = n || {};
      return {
        id: dpText(n.id) || ('n' + (i + 1)), type: dpText(n.type) || 'say', speaker: dpText(n.speaker),
        text: n.text == null ? '' : String(n.text), cond: dpText(n.cond), next: dpText(n.next), nextFalse: dpText(n.nextFalse), effect: dpText(n.effect),
        options: Array.isArray(n.options) ? n.options.map(function (op) { op = op || {}; return { text: op.text == null ? '' : String(op.text), cond: dpText(op.cond), next: dpText(op.next) }; }) : []
      };
    });
    if (!nodes.length) return null;
    return { version: js.version == null ? 1 : js.version, start: dpText(js.start) || nodes[0].id, nodes: nodes, variables: js.variables || null, flags: js.flags || null };
  }
  function dpLevelFrom(raw) {
    var js = typeof raw === 'string' ? (function () { var t = raw.replace(/^\uFEFF/, '').trim(); if (/^</.test(t)) return null; var j = dpTryJson(t); if (j) return j; var rows = GK.csvParse(t); if (rows && rows.length >= 2) { var w = rows[0].length; if (w > 0 && rows.every(function (r) { return r.length === w && r.every(function (v) { return /^-?\d+(\.\d+)?$/.test(String(v == null ? '' : v).trim()); }); })) return { cols: w, rows: rows.length, ground: rows.map(function (r) { return r.map(function (v) { return +v; }); }) }; } return null; })() : raw;
    if (!js || typeof js !== 'object') return null;
    var groundRaw = js.layers && js.layers.ground ? js.layers.ground : js.ground;
    var cols = dpNum(js.cols, 0), rowsN = dpNum(js.rows, 0), ground = null;
    if (Array.isArray(groundRaw)) {
      if (groundRaw.length && Array.isArray(groundRaw[0])) ground = groundRaw.map(function (r) { return r.map(function (v) { return dpNum(v, 0); }); });
      else ground = groundRaw.slice();
    }
    if (!cols || !rowsN || !ground) return null;
    if (ground.length && Array.isArray(ground[0])) { ground = ground.reduce(function (a, r) { return a.concat(r); }, []); }
    var objects = Array.isArray(js.objects) ? js.objects.map(function (o) { return dpClone(o); }) : [];
    var palette = js.palette || (js.layers && js.layers.palette) || null;
    var out = { name: dpText(js.name) || 'level', cols: cols, rows: rowsN, tileSize: dpNum(js.tileSize, 32), ground: ground, objects: objects };
    if (palette) out.palette = dpClone(palette);
    return out;
  }
  function dpBatchFrom(raw) {
    var arr = null, text = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '').trim() : '';
    if (text) {
      var js = dpTryJson(text);
      if (js) {
        if (Array.isArray(js)) arr = js;
        else if (Array.isArray(js.ids)) arr = js.ids;
        else if (Array.isArray(js.items)) arr = js.items;
        else return null;
      } else {
        var grid = GK.csvParse(text);
        if (grid && grid.length > 1 && grid[0].length > 1 && grid[0].some(function (h) { return /id|编号|序号|index/i.test(String(h || '')); })) arr = dpCsvObjs(text);
        else arr = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return { id: l.split(/[,\t]/)[0].trim() }; });
      }
    } else if (Array.isArray(raw)) arr = raw;
    else if (raw && typeof raw === 'object') arr = Array.isArray(raw.ids) ? raw.ids : (Array.isArray(raw.rows) ? raw.rows : null);
    if (!arr) return null;
    var ids = [], seen = {}, rowsOut = [];
    arr.forEach(function (o) {
      var id = '', row = null;
      if (typeof o === 'string' || typeof o === 'number') id = String(o).trim();
      else if (o && typeof o === 'object') {
        id = dpText(dpPick(o, ['物品id', 'id', '编号', 'code', 'key', 'index', '序号']));
        row = Object.assign({}, o, { id: id });
      }
      if (!id) return;
      if (!seen[id]) { seen[id] = 1; ids.push(id); }
      if (row) rowsOut.push(row);
    });
    return ids.length ? { ids: ids, rows: rowsOut } : null;
  }
  function dpDrawFrom(raw) {
    var text = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '').trim() : '', obj = null, source = '';
    if (text) {
      var js = dpTryJson(text);
      if (js && typeof js === 'object') obj = js;
      else {
        var grid = GK.csvParse(text);
        if (grid && grid.length > 1) {
          var heads = (grid[0] || []).map(function (h) { return dpNormKey(h); });
          function dcol(aliases) { for (var i = 0; i < heads.length; i++) if (aliases.indexOf(heads[i]) >= 0) return i; return -1; }
          var ci = { time: dcol(['time', '时间']), group: dcol(['group', '组']), count: dcol(['count', '数量', '人数']), names: dcol(['names', 'name', '结果', '抽中']) };
          if (ci.names >= 0) {
            var rounds = [];
            for (var r = 1; r < grid.length; r++) {
              var row = grid[r] || [], rawNames = String(row[ci.names] == null ? '' : row[ci.names]).trim();
              if (!rawNames) continue;
              var names = rawNames.split(/[、,，;；|]/).map(function (x) { return x.trim(); }).filter(Boolean);
              if (!names.length) continue;
              rounds.push({ time: ci.time >= 0 ? String(row[ci.time] || '') : '', group: ci.group >= 0 ? (parseInt(row[ci.group], 10) || 1) : 1, count: ci.count >= 0 ? (parseInt(row[ci.count], 10) || names.length) : names.length, names: names });
            }
            if (rounds.length) return { source: 'random-draw-history.csv', rounds: rounds };
          }
        }
        return null;
      }
    } else if (Array.isArray(raw)) obj = { rounds: raw };
    else if (raw && typeof raw === 'object') obj = raw;
    if (!obj) return null;
    var srcRounds = Array.isArray(obj.rounds) ? obj.rounds : (Array.isArray(obj.log) ? obj.log : null);
    if (!srcRounds) return null;
    var out = [];
    srcRounds.forEach(function (rr) {
      if (!rr) return;
      var names = Array.isArray(rr.names) ? rr.names.slice() : (Array.isArray(rr.result) ? rr.result.slice() : String(rr.names || rr.result || rr.name || '').split(/[、,，]/));
      names = names.map(function (x) { return String(x == null ? '' : x).trim(); }).filter(Boolean);
      if (!names.length) return;
      out.push({ time: String(rr.time || ''), group: parseInt(rr.group, 10) || 1, count: names.length, names: names });
    });
    if (!out.length) return null;
    var res = { source: source || 'random-draw.json', rounds: out };
    if (obj.seed != null && String(obj.seed).trim() !== '') res.seed = String(obj.seed);
    if (obj.count != null) res.count = parseInt(obj.count, 10) || 1;
    if (obj.groups != null) res.groups = parseInt(obj.groups, 10) || 1;
    if (obj.unit) res.unit = String(obj.unit);
    if (obj.options && typeof obj.options === 'object') res.options = dpClone(obj.options);
    return res;
  }
  function dpHashFrom(raw) {
    var text = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '').trim() : '', obj = null, out = null;
    if (text) {
      var js = dpTryJson(text);
      if (js && typeof js === 'object' && !Array.isArray(js)) obj = js;
      else if (Array.isArray(js)) obj = { hashes: js };
      else {
        var grid = GK.csvParse(text);
        if (grid && grid.length > 1) {
          var heads = (grid[0] || []).map(function (h) { return dpNormKey(h); });
          if (heads.indexOf('filename') >= 0 && (heads.indexOf('md5') >= 0 || heads.indexOf('sha256') >= 0)) {
            var objs = dpCsvObjs(text) || [], files = [];
            objs.forEach(function (o) {
              var name = dpText(dpPick(o, ['filename', '文件名', 'name']));
              if (!name) return;
              files.push({ name: name, size: dpNum(dpPick(o, ['size', '大小']), 0), md5: dpText(dpPick(o, ['md5'])), crc32: dpText(dpPick(o, ['crc32'])), xxhash32: dpText(dpPick(o, ['xxhash32'])), sha256: dpText(dpPick(o, ['sha256'])) });
            });
            if (files.length) out = { source: 'manifest.csv', files: files };
          }
        }
        if (!out) {
          var hashes = {}, hmac = null;
          text.split(/\r?\n/).forEach(function (line) {
            var m = /^([^:：]+)[:：]\s*(.+)$/.exec(line.trim());
            if (!m) return;
            var label = m[1].trim(), val = m[2].trim();
            if (!val || val.indexOf('未计算') >= 0) return;
            if (/^hmac/i.test(label)) hmac = { alg: label.replace(/^hmac-?/i, '') || 'SHA-256', value: val };
            else hashes[label] = val;
          });
          if (Object.keys(hashes).length || hmac) out = { source: 'hash.txt', hashes: hashes, hmac: hmac };
        }
      }
    } else if (raw && typeof raw === 'object') obj = raw;
    if (obj) {
      var hh = {};
      if (obj.hashes && typeof obj.hashes === 'object' && !Array.isArray(obj.hashes)) hh = Object.assign({}, obj.hashes);
      else if (Array.isArray(obj.hashes)) obj.hashes.forEach(function (h) { if (h && h.label) hh[h.label] = h.value != null ? h.value : h.hash; });
      var files = Array.isArray(obj.files) ? obj.files.slice() : [];
      if (!Object.keys(hh).length && !files.length) return null;
      out = { input: obj.input != null ? String(obj.input) : '', encoding: obj.encoding != null ? String(obj.encoding) : (obj.mode || 'text'), hashes: hh, hmac: obj.hmac || null };
      if (files.length) out.files = files;
    }
    return out;
  }
  function dpParseKind(kind, raw) {
    var v = null;
    if (kind === 'items') v = dpItemsFrom(raw);
    else if (kind === 'loot') v = dpLootFrom(raw);
    else if (kind === 'growth') v = dpGrowthFrom(raw);
    else if (kind === 'dialogue') v = dpDialogueFrom(raw);
    else if (kind === 'level') v = dpLevelFrom(raw);
    else if (kind === 'batch') v = dpBatchFrom(raw);
    else if (kind === 'draw') v = dpDrawFrom(raw);
    else if (kind === 'hash') v = dpHashFrom(raw);
    if (kind === 'items' || kind === 'loot') return v && v.length ? v : null;
    if (kind === 'growth') return v && v.levels && v.levels.length ? v : null;
    if (kind === 'dialogue') return v && v.nodes && v.nodes.length ? v : null;
    if (kind === 'level') return v && v.cols && v.rows && Array.isArray(v.ground) ? v : null;
    if (kind === 'batch') return v && v.ids && v.ids.length ? v : null;
    if (kind === 'draw') return v && v.rounds && v.rounds.length ? v : null;
    if (kind === 'hash') return v && ((v.hashes && Object.keys(v.hashes).length) || (v.files && v.files.length)) ? v : null;
    return null;
  }
  function dpDetectKind(name, text) {
    var t = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim(), n = String(name || '').toLowerCase();
    var js = dpTryJson(t);
    if (js && typeof js === 'object') {
      if (js.tool === 'random-draw' || Array.isArray(js.rounds)) return 'draw';
      if (js.tool === 'hash-gen' || (js.hashes && typeof js.hashes === 'object' && !Array.isArray(js.hashes))) return 'hash';
      if (js.tool === 'item-table' && Array.isArray(js.items)) return 'items';
      if (Array.isArray(js.nodes) || (js.nodes && js.start !== undefined)) return 'dialogue';
      if (js.layers || (js.ground !== undefined && js.cols !== undefined && js.rows !== undefined)) return 'level';
      if (js.levels || js.curveFormula !== undefined || (js.attributes && (js.mode || js.maxLevel !== undefined))) return 'growth';
      if (Array.isArray(js.ids) && !js.nodes) return 'batch';
      if (Array.isArray(js.items)) { var it0 = js.items[0] || {}; if (it0.group !== undefined || it0.qtyMin !== undefined || it0.qtyMax !== undefined || it0.itemId !== undefined || it0.hardPity !== undefined || (it0.权重 !== undefined && it0.物品ID !== undefined) || (it0.weight !== undefined && it0.group !== undefined)) return 'loot'; return 'items'; }
      if (Array.isArray(js)) {
        var a0 = js[0];
        if (typeof a0 === 'string' || typeof a0 === 'number') return 'batch';
        if (a0 && typeof a0 === 'object') {
          if (a0.nodes) return 'dialogue';
          if (a0.group !== undefined || a0.qtyMin !== undefined || a0.qtyMax !== undefined || a0.itemId !== undefined || a0.hardPity !== undefined || (a0.权重 !== undefined && a0.物品ID !== undefined) || (a0.weight !== undefined && a0.group !== undefined)) return 'loot';
          if ((a0.level !== undefined || a0.exp !== undefined || a0.expTotal !== undefined) && a0.id === undefined && a0.name === undefined) return 'growth';
          if (a0.id !== undefined && (a0.name !== undefined || a0.type !== undefined || a0.rarity !== undefined || a0.value !== undefined || a0.dropGroup !== undefined || a0.weight !== undefined)) return 'items';
          if (a0.id !== undefined) return 'batch';
        }
      }
    }
    if (/random.?draw|抽签|赛程/.test(n)) return 'draw';
    if (/hash|哈希|manifest/.test(n)) return 'hash';
    if (/dialog|talk|story|对话/.test(n)) return 'dialogue';
    if (/level|map|关卡|地图/.test(n)) return 'level';
    if (/growth|curve|leveling|成长/.test(n)) return 'growth';
    if (/loot|drop|report|掉落/.test(n)) return 'loot';
    if (/item|物品/.test(n)) return 'items';
    if (/batch|(^|[_\-.])ids?([_\-.]|$)|批量/.test(n)) return 'batch';
    var firstLine = (t.split(/\r?\n/)[0] || '');
    if (/^time\s*,\s*group\s*,\s*count\s*,\s*names/i.test(firstLine)) return 'draw';
    if (/^index\s*,\s*filename\s*,\s*size\s*,\s*md5/i.test(firstLine) || (/^(md5|sha-?1|sha-?256|sha-?384|sha-?512|crc32|xxhash32)\s*[:：]/im.test(t) && t.split(/\r?\n/).length <= 20)) return 'hash';
    if (/exp_total|exp_step/i.test(firstLine) || (/本级经验|累计经验/.test(firstLine) && /,|\t/.test(firstLine))) return 'growth';
    if ((/权重|weight/i.test(firstLine) && /物品ID|itemid|物品名称|分组/i.test(firstLine))) return 'loot';
    if (/物品ID/i.test(firstLine) || /基础价值/.test(firstLine)) return 'items';
    if (/^index\s*,\s*id\b/i.test(firstLine) || (/序号/.test(firstLine) && /,/.test(firstLine))) return 'batch';
    if (/^<map|^<\?xml/i.test(t)) return 'level';
    return '';
  }
  function dpKindFromAsset(a) {
    if (!a) return '';
    if (a.type === '物品表') return 'items';
    if (a.type === '掉落表') return 'loot';
    if (a.type === '成长曲线') return 'growth';
    if (a.type === '对话') return 'dialogue';
    if (a.type === '地图') return 'level';
    if (a.type === '随机/赛程' || a.type === '抽签记录') return 'draw';
    if (a.type === '承诺哈希' || a.type === '哈希') return 'hash';
    return dpDetectKind(a.name + '.json', JSON.stringify(a.data));
  }
  function dpSummary(kind, obj) {
    try {
      if (kind === 'items') return obj.length + ' 件物品';
      if (kind === 'loot') return obj.length + ' 行掉落';
      if (kind === 'growth') return obj.levels.length + ' 级' + (obj.expPerKill !== '' ? ' · 每次击杀 ' + obj.expPerKill + ' 经验' : '');
      if (kind === 'dialogue') return obj.nodes.length + ' 个节点';
      if (kind === 'level') return obj.cols + '×' + obj.rows + ' 格 · ' + (obj.objects ? obj.objects.length : 0) + ' 个对象';
      if (kind === 'batch') return obj.ids.length + ' 个 ID';
      if (kind === 'draw') { var dn = 0; obj.rounds.forEach(function (r) { dn += (r.names || []).length; }); return obj.rounds.length + ' 条记录 · 共 ' + dn + ' ' + (obj.unit || '项') + (obj.seed ? ' · 种子 ' + obj.seed : ''); }
      if (kind === 'hash') { if (obj.files && obj.files.length) return obj.files.length + ' 个文件哈希'; return Object.keys(obj.hashes || {}).length + ' 个哈希值'; }
    } catch (e) { }
    return '已挂入';
  }
  function dpStoreSlot(kind, obj, file, merge) {
    var p = proj(); if (!p) return;
    var pk = ensurePack(p), prev = pk.slots[kind];
    if (kind === 'growth' && merge && prev && prev.obj) obj = dpMergeGrowth(prev.obj, obj);
    var files = prev && prev.files ? prev.files.slice() : (prev && prev.file ? [prev.file] : []);
    if (file && files.indexOf(file) < 0) files.push(file);
    pk.slots[kind] = { file: file || (prev && prev.file) || '', files: files, at: Date.now(), obj: dpClone(obj) };
  }
  function dpCompute() {
    var p = proj(); if (!p) return null;
    var pk = ensurePack(p), slots = pk.slots || {}, data = {}, attached = 0;
    DP_META.forEach(function (m) {
      var s = slots[m.key]; if (!s || s.obj == null) return;
      attached++;
      if (m.key === 'batch') { data.batchIds = dpClone(s.obj.ids); data.batchRows = dpClone(s.obj.rows || []); }
      else data[m.key] = dpClone(s.obj);
    });
    var version = pk.version || '1.0.0';
    var out = { meta: { project: p.name, dataVersion: version, schemaVersion: 1, generator: 'Dev Toolbox v4.1', generatedAt: new Date().toISOString() } };
    Object.keys(data).forEach(function (k) { out[k] = data[k]; });
    return { p: p, pk: pk, slots: slots, data: out, attached: attached, version: version };
  }
  function dpValidate(comp) {
    var errs = [], warns = [], oks = [], slots = comp.slots || {};
    var items = slots.items && slots.items.obj ? slots.items.obj : null;
    var loot = slots.loot && slots.loot.obj ? slots.loot.obj : null;
    var dlg = slots.dialogue && slots.dialogue.obj ? slots.dialogue.obj : null;
    var lvl = slots.level && slots.level.obj ? slots.level.obj : null;
    var batch = slots.batch && slots.batch.obj ? slots.batch.obj : null;
    var itemSet = {}, i, cnt = {};
    if (items) {
      for (i = 0; i < items.length; i++) {
        var id = String(items[i].id || '').trim();
        if (!id) { errs.push('物品表第 ' + (i + 1) + ' 行缺少 物品ID'); continue; }
        cnt[id] = (cnt[id] || 0) + 1; itemSet[id] = items[i];
      }
      Object.keys(cnt).forEach(function (id) { if (cnt[id] > 1) errs.push('物品表存在重复 ID「' + id + '」（' + cnt[id] + ' 次）'); });
      var noName = items.filter(function (x) { return !String(x.name || '').trim(); }).length;
      if (noName) warns.push('物品表有 ' + noName + ' 件物品缺少名称');
    }
    if (loot && items) {
      var missing = {}, noId = 0;
      loot.forEach(function (r) {
        if (!r.itemId) { noId++; return; }
        if (!itemSet[r.itemId]) missing[r.itemId] = (missing[r.itemId] || 0) + 1;
      });
      var mkeys = Object.keys(missing);
      mkeys.forEach(function (id) { errs.push('掉落表引用了物品表里不存在的物品ID「' + id + '」（' + missing[id] + ' 行）'); });
      if (noId) errs.push('掉落表有 ' + noId + ' 行缺少 物品ID');
      if (!mkeys.length && !noId) oks.push('掉落表 → 物品表：全部 ' + loot.length + ' 行的物品ID都能在物品表中找到（' + Object.keys(itemSet).length + ' 个物品 ID）');
      var badW = loot.filter(function (r) { return !(dpNum(r.weight, 0) > 0); }).length;
      if (badW) warns.push('掉落表有 ' + badW + ' 行权重 ≤ 0，模拟时不会掉落');
    } else if (loot && !items) {
      warns.push('未挂入物品表：无法检查掉落表的物品ID是否存在（共 ' + loot.length + ' 行）');
    }
    if (dlg) {
      var nodes = dlg.nodes || [], flagsSet = {}, itemRefs = 0, itemMiss = {}, flagMiss = {}, flagRefs = 0;
      Object.keys(dlg.variables || {}).forEach(function (k) { flagsSet[k] = 1; });
      if (Array.isArray(dlg.flags)) dlg.flags.forEach(function (f) { flagsSet[String(f)] = 1; });
      else if (dlg.flags && typeof dlg.flags === 'object') Object.keys(dlg.flags).forEach(function (k) { flagsSet[k] = 1; });
      nodes.forEach(function (n) {
        var eff = String(n.effect || ''), m;
        var re1 = /\bflag\s*[:.=]\s*([A-Za-z_][\w]*)/gi; while ((m = re1.exec(eff))) flagsSet[m[1]] = 1;
        var re2 = /\bsetflag\s*[:=]\s*([A-Za-z_][\w]*)/gi; while ((m = re2.exec(eff))) flagsSet[m[1]] = 1;
        var re3 = /\bflags?\.([A-Za-z_][\w]*)\s*=/gi; while ((m = re3.exec(eff))) flagsSet[m[1]] = 1;
      });
      function scanCond(condStr, where) {
        var s = String(condStr || ''), m;
        var reI = /\bitem\s*[:.]\s*([A-Za-z0-9_\u4e00-\u9fa5\-]+)/g;
        while ((m = reI.exec(s))) {
          itemRefs++;
          if (items && !itemSet[m[1]]) { var rec = itemMiss[m[1]] || { n: 0, where: [] }; rec.n++; if (rec.where.indexOf(where) < 0) rec.where.push(where); itemMiss[m[1]] = rec; }
        }
        var reF = /\bflag\s*[:.]\s*([A-Za-z0-9_\u4e00-\u9fa5\-]+)/g;
        while ((m = reF.exec(s))) {
          flagRefs++;
          if (!flagsSet[m[1]]) { var rec2 = flagMiss[m[1]] || { n: 0, where: [] }; rec2.n++; if (rec2.where.indexOf(where) < 0) rec2.where.push(where); flagMiss[m[1]] = rec2; }
        }
      }
      nodes.forEach(function (n) {
        scanCond(n.cond, '节点 ' + n.id);
        (n.options || []).forEach(function (op, oi) { scanCond(op.cond, '节点 ' + n.id + ' 选项 ' + (oi + 1)); });
      });
      var imks = Object.keys(itemMiss);
      imks.forEach(function (id) { errs.push('对话 ' + itemMiss[id].where.join('、') + ' 引用的物品「item:' + id + '」不在物品表中'); });
      var fmks = Object.keys(flagMiss);
      fmks.forEach(function (f) { errs.push('对话 ' + flagMiss[f].where.join('、') + ' 引用的 flag「flag:' + f + '」没有在任何节点的 effect 中 set flag 定义'); });
      if (itemRefs && !items) warns.push('未挂入物品表：无法检查对话中 ' + itemRefs + ' 处 item 引用是否存在');
      if (itemRefs && items && !imks.length) oks.push('对话 → 物品表：' + itemRefs + ' 处 item 引用全部存在');
      if (flagRefs && !fmks.length) oks.push('对话 flag 检查：' + flagRefs + ' 处 flag 引用均有 set flag 定义');
      if (!itemRefs && !flagRefs) oks.push('对话：cond 中没有 item / flag 引用需要检查');
    }
    if (lvl) {
      var expect = dpNum(lvl.cols, 0) * dpNum(lvl.rows, 0);
      if (lvl.ground && lvl.ground.length !== expect) errs.push('关卡地图地面格数（' + lvl.ground.length + '）与 列×行（' + lvl.cols + '×' + lvl.rows + ' = ' + expect + '）不一致');
      (lvl.objects || []).forEach(function (o) { if (dpNum(o.x, 0) >= lvl.cols || dpNum(o.y, 0) >= lvl.rows || dpNum(o.x, -1) < 0 || dpNum(o.y, -1) < 0) warns.push('关卡对象「' + (o.name || o.kind || '未命名') + '」坐标 (' + o.x + ',' + o.y + ') 超出地图范围'); });
    }
    if (batch) {
      var seen = {}, dups = 0;
      batch.ids.forEach(function (id) { if (seen[id]) dups++; seen[id] = 1; });
      if (!dups && batch.ids.length) oks.push('批量 ID：' + batch.ids.length + ' 个 ID 无重复');
    }
    var draw = slots.draw && slots.draw.obj ? slots.draw.obj : null, hash = slots.hash && slots.hash.obj ? slots.hash.obj : null;
    if (draw && draw.rounds && draw.rounds.length) { var dn = 0; draw.rounds.forEach(function (r) { dn += (r.names || []).length; }); oks.push('随机/赛程：' + draw.rounds.length + ' 条记录，共 ' + dn + ' ' + (draw.unit || '项')); }
    if (hash) { if (hash.files && hash.files.length) oks.push('承诺哈希：' + hash.files.length + ' 个文件哈希'); else oks.push('承诺哈希：' + Object.keys(hash.hashes || {}).length + ' 个哈希值'); }
    return { errs: errs, warns: warns, oks: oks };
  }
  function dpJsText(comp) {
    var title = String(comp.p.name || '').replace(/\*\//g, '* /');
    return '/* Dev Toolbox 游戏数据包 · 项目：' + title + ' · 数据版本：' + comp.version + ' · schema v1 · 生成时间：' + comp.data.meta.generatedAt + ' */\n' +
      '(function (root) {\n' +
      '  var data = ' + JSON.stringify(comp.data, null, 2) + ';\n' +
      '  root.GAME_DATA = data;\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = data;\n' +
      '})(typeof globalThis !== \'undefined\' ? globalThis : (typeof window !== \'undefined\' ? window : this));\n';
  }
  var dpLastJs = '';
  function dpRenderPreviewOnly(comp) {
    var v = dpValidate(comp), lines = [];
    v.errs.forEach(function (t) { lines.push('<div style="color:var(--red)">错误 · ' + GK.esc(t) + '</div>'); });
    v.warns.forEach(function (t) { lines.push('<div style="color:var(--amber,#b45309)">提醒 · ' + GK.esc(t) + '</div>'); });
    v.oks.forEach(function (t) { lines.push('<div style="color:var(--green)">通过 · ' + GK.esc(t) + '</div>'); });
    if (!lines.length) lines.push('<div class="dim">还没有可检查的数据：点「读取最近导出」或在各工具下载一次 CSV / JSON，然后挂入导出文件。</div>');
    $('#dpChecks').innerHTML = lines.join('');
    var cp = $('#dpCheckPill');
    if (v.errs.length) { cp.textContent = v.errs.length + ' 个错误'; cp.className = 'pill acc'; }
    else if (v.warns.length) { cp.textContent = v.warns.length + ' 个提醒'; cp.className = 'pill'; }
    else if (v.oks.length) { cp.textContent = '全部通过'; cp.className = 'pill'; }
    else { cp.textContent = '无数据'; cp.className = 'pill'; }
    $('#dpPill').textContent = comp.attached + ' / ' + DP_META.length + ' 类 · v' + comp.version;
    $('#dpSchemaPill').textContent = 'schema v1';
    dpLastJs = dpJsText(comp);
    var jsEl = $('#dpJs'); if (jsEl) jsEl.value = dpLastJs;
  }
  function renderDataPack() {
    var comp = dpCompute();
    if (!comp) {
      $('#dpPill').textContent = '未创建项目'; $('#dpCheckPill').textContent = '—'; $('#dpCheckPill').className = 'pill';
      $('#dpSlots').innerHTML = '<div class="hint" style="margin:0;padding:6px 2px">先新建或打开一个项目，游戏数据包会保存在当前项目里。</div>';
      $('#dpChecks').innerHTML = '<div class="dim">还没有项目。</div>'; $('#dpJs').value = ''; dpLastJs = '';
      return;
    }
    var verEl = $('#dpVer'); if (verEl && document.activeElement !== verEl) verEl.value = comp.version;
    var h = DP_META.map(function (m) {
      var s = comp.slots[m.key], has = !!(s && s.obj != null), file = has ? (s.file || '') : '';
      return '<div class="dp-slot' + (has ? ' ok' : '') + '"><div style="min-width:0;flex:1"><div class="dp-k">' + m.label + '</div>' +
        '<div class="dp-v" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + GK.esc(has ? (file || m.hint) : m.hint) + '">' +
        (has ? GK.esc(dpSummary(m.key, s.obj)) + (file ? ' · ' + GK.esc(file) : '') : '未挂入 · ' + GK.esc(m.hint)) + '</div></div>' +
        (has ? '<button class="dp-x" data-dpdel="' + m.key + '" title="移除此类数据">×</button>' : '') + '</div>';
    }).join('');
    $('#dpSlots').innerHTML = h;
    dpRenderPreviewOnly(comp);
  }
  function dpBumpVersion(v) {
    var parts = String(v || '1.0.0').split('.'), last = parts.length - 1, n = parseInt(parts[last], 10);
    if (isFinite(n)) parts[last] = String(n + 1); else parts.push('1');
    return parts.join('.');
  }

  /* ---- 游戏数据包交互 ---- */
  $('#dpHarvest').onclick = function () {
    if (!proj()) { GK.toast('请先新建或选择项目', 'err'); return; }
    var got = {}, any = false, parsedCount = 0;
    DP_HARVEST.forEach(function (pair) {
      var entries = GK.store.get('exports.' + pair[0], []); if (!Array.isArray(entries)) return;
      entries.slice().reverse().forEach(function (en) {
        if (!en || typeof en.text !== 'string') return;
        var obj = dpParseKind(pair[1], en.text); if (!obj) return;
        dpStoreSlot(pair[1], obj, en.name || pair[0], pair[1] === 'growth');
        got[pair[1]] = 1; any = true; parsedCount++;
      });
    });
    if (!any) { GK.toast('还没有可读取的导出：请先在物品表 / 掉落模拟器 / 成长曲线 / 对话 / 关卡 / 批量ID / 随机抽签 / 哈希工具里下载一次 CSV 或 JSON', 'err'); return; }
    touch(); GK.toast('已读取最近导出，更新 ' + Object.keys(got).length + ' 类数据（' + parsedCount + ' 份导出）');
  };
  $('#dpFile').addEventListener('change', function () {
    if (!proj()) { GK.toast('请先新建或选择项目', 'err'); this.value = ''; return; }
    var fs = Array.prototype.slice.call(this.files || []); this.value = '';
    if (!fs.length) return;
    var fixedKind = $('#dpKindSel').value || '', ok = 0, fail = [], chain = Promise.resolve();
    fs.forEach(function (f) {
      chain = chain.then(function () {
        return GK.readFile(f).then(function (txt) {
          var kind = fixedKind || dpDetectKind(f.name, txt);
          if (!kind) { fail.push(f.name + '（无法识别类型，可在右侧选择文件类型）'); return; }
          var obj = dpParseKind(kind, txt);
          if (!obj) { fail.push(f.name + '（内容解析失败）'); return; }
          dpStoreSlot(kind, obj, f.name, kind === 'growth'); ok++;
        }, function () { fail.push(f.name + '（读取失败）'); });
      });
    });
    chain.then(function () {
      if (ok) { touch(); GK.toast('已挂入 ' + ok + ' 个文件' + (fail.length ? '，' + fail.length + ' 个未解析：' + fail.slice(0, 2).join('、') : ''), fail.length ? 'err' : ''); }
      else GK.toast('没有解析成功：' + (fail.join('；') || '文件为空'), 'err');
    });
  });
  $('#dpKindSel').onchange = function () { if (!this.value) return; GK.toast('本次挂入的文件将按「' + this.options[this.selectedIndex].text + '」解析'); };
  $('#dpFromAssets').onclick = function () {
    var p = proj(); if (!p) { GK.toast('请先新建或选择项目', 'err'); return; }
    var packs = p.dataPack && p.dataPack.slots ? Object.keys(p.dataPack.slots) : [];
    if (packs.length && !window.confirm('将用项目里能识别的资产覆盖对应的数据包槽位，继续吗？')) return;
    var ok = {}, fail = [];
    (p.assets || []).forEach(function (a) {
      var kind = dpKindFromAsset(a); if (!kind) return;
      var obj = dpParseKind(kind, dpClone(a.data));
      if (!obj) { fail.push(a.name); return; }
      dpStoreSlot(kind, obj, '项目资产 · ' + a.name, false); ok[kind] = 1;
    });
    var n = Object.keys(ok).length;
    if (!n) { GK.toast('项目资产里没有识别出可放入数据包的物品表 / 掉落表 / 成长曲线 / 对话 / 关卡地图', 'err'); return; }
    touch(); GK.toast('已从项目资产生成 ' + n + ' 类数据' + (fail.length ? '；' + fail.length + ' 个资产未识别：' + fail.slice(0, 2).join('、') : ''));
  };
  $('#dpClear').onclick = function () {
    var p = proj(); if (!p) { GK.toast('请先新建或选择项目', 'err'); return; }
    var pk = ensurePack(p), n = Object.keys(pk.slots || {}).length;
    if (!n) { GK.toast('数据包本来就是空的'); return; }
    if (!window.confirm('清空当前项目的数据包（' + n + ' 类数据）？')) return;
    pk.slots = {}; touch(); GK.toast('已清空数据包');
  };
  $('#dpVer').addEventListener('input', function () {
    var p = proj(); if (!p) return;
    var pk = ensurePack(p); pk.version = (this.value || '').trim().slice(0, 24) || '1.0.0';
    saveDb();
    var comp = dpCompute(); if (comp) dpRenderPreviewOnly(comp);
  });
  $('#dpVer').addEventListener('change', function () {
    var p = proj(); if (!p) return;
    var pk = ensurePack(p); pk.version = (this.value || '').trim().slice(0, 24) || '1.0.0';
    this.value = pk.version; saveDb();
    var comp = dpCompute(); if (comp) dpRenderPreviewOnly(comp);
  });
  $('#dpBump').onclick = function () {
    var p = proj(); if (!p) { GK.toast('请先新建或选择项目', 'err'); return; }
    var pk = ensurePack(p); pk.version = dpBumpVersion(pk.version); $('#dpVer').value = pk.version; saveDb();
    var comp = dpCompute(); if (comp) dpRenderPreviewOnly(comp);
    GK.toast('数据版本已改为 ' + pk.version);
  };
  $('#dpSlots').addEventListener('click', function (e) {
    var b = e.target.closest('[data-dpdel]'); if (!b) return;
    var p = proj(); if (!p) return;
    var kind = b.dataset.dpdel, label = kind; DP_META.forEach(function (m) { if (m.key === kind) label = m.label; });
    var pk = ensurePack(p); if (!pk.slots[kind]) return;
    delete pk.slots[kind]; touch(); GK.toast('已从数据包移除「' + label + '」');
  });
  $('#dpCopyJs').onclick = function () {
    var comp = dpCompute(); if (!comp) { GK.toast('请先新建或选择项目', 'err'); return; }
    GK.copy(dpJsText(comp)); GK.toast('已复制 game_data.js 内容');
  };
  $('#dpDlJs').onclick = function () {
    var comp = dpCompute(); if (!comp) { GK.toast('请先新建或选择项目', 'err'); return; }
    if (!comp.attached) { GK.toast('数据包还没有任何数据：先点「读取最近导出」或挂入导出文件', 'err'); return; }
    var code = dpJsText(comp);
    GK.download('game_data.js', code, 'text/javascript;charset=utf-8', { raw: true });
    GK.toast('已导出 game_data.js（数据版本 ' + comp.version + '，' + comp.attached + ' 类数据）');
  };
  if (ctx.onTheme) ctx.onTheme(function () { renderDataPack(); });
  loadDb(); renderAll();
});