/* 发布前检查清单：分组检查项、进度统计、阻塞项高亮、快照留档、Markdown / JSON 导出 */
GK.registerTool('release-check', function (root, ctx) {
  var $n = function (id) { return root.querySelector('#' + id); };
  var GROUPS = ['构建与包体', '画面与多分辨率', '音频', '数据与兼容', '联机与发布'];
  var STATUS = { todo: { label: '未开始', mark: '[ ]', cls: '' }, pass: { label: '通过', mark: '[x]', cls: 'ok' }, block: { label: '阻塞', mark: '[!]', cls: 'bad' }, na: { label: '不适用', mark: '[-]', cls: '' } };
  var ORDER = ['todo', 'pass', 'block', 'na'];
  var DEMO_ITEMS = [
    { id: 'R01', group: '构建与包体', title: '包体达标（目标 ≤ 30 MB）', owner: '程序', status: 'pass', note: '离线包 12.6 MB' },
    { id: 'R02', group: '构建与包体', title: '所有配置表校验通过（任务 / 配方 / 数值）', owner: '策划', status: 'todo', note: '' },
    { id: 'R03', group: '构建与包体', title: '版本号与构建号已更新', owner: '程序', status: 'pass', note: 'v4.0 / build 400' },
    { id: 'R04', group: '构建与包体', title: '商店素材与图标齐全（16–512 PNG / .ico / 胶囊图）', owner: '美术', status: 'block', note: '缺 512 图标与 itch 封面' },
    { id: 'R05', group: '画面与多分辨率', title: '16:9 / 21:9 / 4:3 界面无错位', owner: '美术', status: 'pass', note: '' },
    { id: 'R06', group: '画面与多分辨率', title: '手机安全区与刘海屏检查', owner: '美术', status: 'todo', note: '' },
    { id: 'R07', group: '画面与多分辨率', title: '字体缺字检查（中文全覆盖）', owner: '程序', status: 'pass', note: '' },
    { id: 'R08', group: '画面与多分辨率', title: '低亮度屏幕上的对比度可读', owner: '美术', status: 'todo', note: '' },
    { id: 'R09', group: '音频', title: 'BGM / SFX 无缺失、无爆音', owner: '音频', status: 'pass', note: '' },
    { id: 'R10', group: '音频', title: '音频循环点与音量平衡确认', owner: '音频', status: 'pass', note: '' },
    { id: 'R11', group: '数据与兼容', title: '旧存档迁移测试通过', owner: '程序', status: 'pass', note: '' },
    { id: 'R12', group: '数据与兼容', title: '新建存档读写正常', owner: '程序', status: 'todo', note: '' },
    { id: 'R13', group: '数据与兼容', title: '敏感词与聊天过滤生效', owner: '程序', status: 'pass', note: '' },
    { id: 'R14', group: '联机与发布', title: '联机回归（建房 / 加入 / 掉线重连）', owner: '程序', status: 'block', note: '重连后的提示文案未验证' },
    { id: 'R15', group: '联机与发布', title: '发布说明与已知问题清单', owner: '制作人', status: 'todo', note: '' }
  ];
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function freshItems() {
    return DEMO_ITEMS.map(function (it) { return { id: it.id, group: it.group, title: it.title, owner: it.owner, status: 'todo', note: '' }; });
  }
  var state = { version: 'v4.0', date: today(), signer: '', items: freshItems(), onlyOpen: false, isDemo: false };
  var nextId = 16;
  root.innerHTML = `
  <style>
    #rcTable input { width:100%; border:1px solid transparent; border-radius:4px; background:transparent; color:var(--text); padding:3px 5px; font-size:11.5px; height:26px; }
    #rcTable input:focus, #rcTable input:hover { border-color: var(--line); background: var(--bg); }
    #rcTable td { padding:5px 6px; vertical-align:middle; }
    .rc-grp td { background: var(--field2); font-weight:700; font-size:12px; color:var(--text); padding:6px 9px; letter-spacing:.02em; }
    .rc-status { cursor:pointer; border:1px solid var(--line); border-radius:999px; padding:2px 9px; font-size:11px; font-weight:700; background:var(--field); color:var(--sub); white-space:nowrap; }
    .rc-status.pass { color:#1c7c3d; border-color:#1c7c3d55; background:rgba(36,142,71,.12); }
    .rc-status.block { color:#c0392b; border-color:#c0392b66; background:rgba(192,57,43,.12); }
    .rc-status.na { color:var(--dim); border-style:dashed; }
    .rc-title.block { color:#c0392b; font-weight:700; }
    .rc-bar { height:9px; border-radius:5px; background:var(--field2); border:1px solid var(--line); overflow:hidden; display:flex; }
    .rc-bar i { display:block; height:100%; }
    .rc-snap { display:flex; align-items:center; gap:8px; padding:5px 0; border-bottom:1px dashed var(--line); font-size:11.5px; }
    .rc-snap:last-child { border-bottom:none; }
  </style>
  <div class="tgrid rl">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">发布前检查清单 <small>RELEASE CHECKLIST</small><span class="ph-r"><span class="pill" id="rcPill" style="white-space:nowrap">—</span><span class="pill warn" id="rcSamplePill" style="display:none;white-space:nowrap;flex:none" title="当前载入的是演示数据，不是你的实际检查结果">示例</span></span></div>
        <div class="tpanel-b">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <label class="chk" style="margin:0"><input type="checkbox" id="rcOnlyOpen">只看未通过</label>
            <button class="btn xs ghost" id="rcDemo">载入示例</button>
            <span class="hint" style="margin:0">「载入示例」只用于演示效果，会标注示例，可随时清空</span>
          </div>
          <div id="rcProgress"></div>
          <div class="tbl-wrap" id="rcTable" style="margin-top:9px;max-height:460px">
            <table class="tbl"><thead><tr><th style="width:76px">状态</th><th>检查项</th><th style="width:86px">负责人</th><th style="width:32%">备注 / 证据</th><th style="width:30px"></th></tr></thead><tbody id="rcBody"></tbody></table>
          </div>
          <div class="hint" style="margin-top:7px">点击状态标签循环切换：未开始 → 通过 → 阻塞 → 不适用。修改会自动保存为草稿；点右侧“保存留档”可保留一份带时间的快照。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">阻塞项 <small>BLOCKERS</small></div>
        <div class="tpanel-b"><div id="rcBlockers"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">留档记录 <small>SNAPSHOTS</small></div>
        <div class="tpanel-b"><div id="rcSnapList"></div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">报告信息 <small>REPORT META</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>版本号</span><input type="text" id="rcVer" value="v4.0"></label>
            <label class="f"><span>检查日期</span><input type="date" id="rcDate"></label>
            <label class="f" style="grid-column:1/-1"><span>记录人 <em>可选</em></span><input type="text" id="rcSigner" placeholder="如：制作人 / QA"></label>
            <label class="f" style="grid-column:1/-1"><span>当前状态</span><input type="text" id="rcVerdict" value="" disabled></label>
          </div>
          <div class="btn-group" style="margin-top:10px">
            <button class="btn primary" id="rcDlMd">导出 Markdown 报告</button>
            <button class="btn sm" id="rcSnapshot">保存留档</button>
            <button class="btn sm" id="rcDlJson">导出 JSON</button>
            <button class="btn sm ghost" id="rcCopy">复制报告</button>
            <button class="btn sm ghost" id="rcReset">清空全部状态</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">添加检查项 <small>NEW ITEM</small></div>
        <div class="tpanel-b">
          <label class="f"><span>检查项描述</span><input type="text" id="rcNewTitle" placeholder="例如：启动页在冷启动 3 秒内进入主界面"></label>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>所属分组</span><select id="rcNewGroup">${GROUPS.map(function (g) { return '<option>' + g + '</option>'; }).join('')}</select></label>
            <label class="f"><span>负责人</span><input type="text" id="rcNewOwner" placeholder="如：程序 / 美术 / QA"></label>
          </div>
          <button class="btn sm" id="rcAdd" style="margin-top:9px">添加到清单</button>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出内容说明 <small>REPORT FORMAT</small></div>
        <div class="tpanel-b"><div class="rule-box">
          <p class="rule-lead">Markdown 报告可直接贴进版本说明、群公告或归档文档</p>
          <ul>
            <li>开头给出通过率和“是否可发布”的明确结论；只要有 1 项阻塞，就标记为暂不可发布。</li>
            <li>按分组列出每一项：<code>[x]</code> 通过、<code>[!]</code> 阻塞、<code>[ ]</code> 未开始、<code>[-]</code> 不适用。</li>
            <li>阻塞项自动汇总到“阻塞项”小节，附负责人和备注；留档记录保存在本机浏览器。</li>
          </ul>
        </div></div>
      </div>
    </div>
  </div>`;
  function stats() {
    var s = { total: state.items.length, pass: 0, block: 0, todo: 0, na: 0 };
    state.items.forEach(function (it) { s[it.status] = (s[it.status] || 0) + 1; });
    s.applicable = s.total - s.na;
    s.rate = s.applicable ? Math.round(s.pass / s.applicable * 100) : (s.total ? 100 : 0);
    s.ready = s.total > 0 && s.block === 0 && s.todo === 0;
    return s;
  }
  function renderProgress() {
    var s = stats();
    $n('rcPill').textContent = s.pass + ' / ' + s.total + ' 通过 · ' + s.rate + '%';
    var pct = function (n) { return s.total ? (n / s.total * 100) : 0; };
    $n('rcProgress').innerHTML =
      '<div class="rc-bar" title="通过 / 阻塞 / 未开始 / 不适用"><i style="width:' + pct(s.pass) + '%;background:#248e47"></i><i style="width:' + pct(s.block) + '%;background:#c0392b"></i><i style="width:' + pct(s.todo) + '%;background:var(--line2)"></i><i style="width:' + pct(s.na) + '%;background:var(--dim);opacity:.35"></i></div>' +
      '<div class="stat-row" style="margin-top:8px">' +
      '<div class="stat"><b>' + s.rate + '%</b><span>完成率（不含不适用）</span></div>' +
      '<div class="stat ok"><b>' + s.pass + '</b><span>通过</span></div>' +
      '<div class="stat' + (s.block ? ' bad' : '') + '"><b>' + s.block + '</b><span>阻塞</span></div>' +
      '<div class="stat"><b>' + s.todo + '</b><span>未开始</span></div>' +
      '</div>';
    $n('rcVerdict').value = !s.total ? '清单为空' : s.block ? '暂不可发布：有 ' + s.block + ' 项阻塞' : s.pass === 0 && s.todo ? '尚未开始：还有 ' + s.todo + ' 项未检查' : s.todo ? '尚未完成：还有 ' + s.todo + ' 项未检查' : '可以发布：全部通过 / 不适用';
  }
  function renderTable() {
    var only = state.onlyOpen;
    var html = '', any = false;
    GROUPS.concat(state.items.map(function (i) { return i.group; }).filter(function (g, i, a) { return GROUPS.indexOf(g) < 0 && a.indexOf(g) === i; })).forEach(function (g) {
      var list = state.items.filter(function (it) { return it.group === g && (!only || (it.status !== 'pass' && it.status !== 'na')); });
      if (!list.length) return;
      any = true;
      html += '<tr class="rc-grp"><td colspan="5">' + GK.esc(g) + ' <span style="font-weight:400;color:var(--sub);font-size:11px">（' + list.length + ' 项' + (only ? '未通过' : '') + '）</span></td></tr>';
      list.forEach(function (it) {
        var idx = state.items.indexOf(it), st = STATUS[it.status] || STATUS.todo;
        html += '<tr data-rci="' + idx + '"><td><button class="rc-status ' + it.status + '" data-cyc="' + idx + '" title="点击切换状态">' + st.label + '</button></td>' +
          '<td class="rc-title ' + it.status + '" style="font-size:12px">' + GK.esc(it.title) + '<div style="font-size:10px;color:var(--dim);font-weight:400" class="mono">' + GK.esc(it.id) + '</div></td>' +
          '<td><input type="text" data-rck="owner" value="' + GK.esc(it.owner) + '" placeholder="负责人"></td>' +
          '<td><input type="text" data-rck="note" value="' + GK.esc(it.note) + '" placeholder="备注 / 证据链接"></td>' +
          '<td><button class="grp-del" data-rcdel="' + idx + '" title="删除检查项">×</button></td></tr>';
      });
    });
    $n('rcBody').innerHTML = html || '<tr><td colspan="5" style="color:var(--dim);padding:14px">' + (only ? '没有未通过项：所有检查都通过了。' : '清单为空，在右侧添加检查项。') + '</td></tr>';
    renderBlockers();
  }
  function renderBlockers() {
    var blocks = state.items.filter(function (it) { return it.status === 'block'; });
    $n('rcBlockers').innerHTML = blocks.length ? blocks.map(function (b) {
      return '<div class="tnote err" style="margin-bottom:6px"><b>' + GK.esc(b.id + ' ' + b.title) + '</b>　<span style="color:var(--sub)">负责人：' + GK.esc(b.owner || '未指定') + '</span>' + (b.note ? '<br>备注：' + GK.esc(b.note) : '') + '</div>';
    }).join('') : '<div class="tnote ok">没有阻塞项。</div>';
  }
  function renderSnaps() {
    var snaps = ctx.store.get('snapshots', []);
    if (!Array.isArray(snaps) || !snaps.length) { $n('rcSnapList').innerHTML = '<div class="hint">还没有留档。调整好进度后点右侧“保存留档”，会记录当时的版本、日期和完整清单。</div>'; return; }
    $n('rcSnapList').innerHTML = snaps.map(function (sn, i) {
      var s = sn.stats || {};
      return '<div class="rc-snap"><span class="mono" style="color:var(--sub)">' + GK.esc(sn.ts) + '</span><b>' + GK.esc(sn.version || '') + ' · ' + (s.pass || 0) + '/' + (s.total || 0) + ' 通过</b>' + ((s.block || 0) ? ' <span class="pill bad" style="font-size:10px">阻塞 ' + s.block + '</span>' : '') + '<span style="flex:1"></span><button class="btn xs ghost" data-snapload="' + i + '">载入</button><button class="btn xs ghost" data-snapdel="' + i + '">删除</button></div>';
    }).join('');
  }
  function renderMeta() {
    $n('rcVer').value = state.version; $n('rcDate').value = state.date; $n('rcSigner').value = state.signer;
  }
  function renderAll() {
    renderMeta(); renderProgress(); renderTable(); renderSnaps();
    var s = stats(); $n('rcPill').textContent = s.pass + ' / ' + s.total + ' 通过 · ' + s.rate + '%';
    $n('rcSamplePill').style.display = state.isDemo ? '' : 'none';
    ctx.touchState({ undo: false });
  }
  function buildMarkdown() {
    var s = stats();
    var lines = [];
    lines.push('# 发布前检查报告 — ' + (state.version || '未命名版本'));
    lines.push('');
    lines.push('- 版本：' + (state.version || '—'));
    lines.push('- 检查日期：' + (state.date || '—'));
    lines.push('- 记录人：' + (state.signer || '未填写'));
    if (state.isDemo) lines.push('- 数据来源：示例清单（演示数据）');
    lines.push('- 生成时间：' + new Date().toLocaleString('zh-CN'));
    lines.push('- 进度：**' + s.pass + ' / ' + s.total + ' 通过**（完成率 ' + s.rate + '%，阻塞 ' + s.block + '，未开始 ' + s.todo + '，不适用 ' + s.na + '）');
    lines.push('');
    lines.push('## 结论');
    lines.push('');
    if (!s.total) lines.push('清单为空。');
    else if (s.block) lines.push('**暂不可发布**：存在 ' + s.block + ' 项阻塞，需先处理。');
    else if (s.todo) lines.push('**尚未完成**：还有 ' + s.todo + ' 项未检查。');
    else lines.push('**可以发布**：全部检查项已通过或标记为不适用。');
    lines.push('');
    var blocks = state.items.filter(function (it) { return it.status === 'block'; });
    if (blocks.length) {
      lines.push('### 阻塞项');
      lines.push('');
      blocks.forEach(function (b) { lines.push('- **' + b.id + ' ' + b.title + '** — 负责人：' + (b.owner || '未指定') + (b.note ? '；备注：' + b.note : '')); });
      lines.push('');
    }
    var groups = GROUPS.slice();
    state.items.forEach(function (it) { if (groups.indexOf(it.group) < 0) groups.push(it.group); });
    groups.forEach(function (g) {
      var list = state.items.filter(function (it) { return it.group === g; });
      if (!list.length) return;
      lines.push('## ' + g);
      lines.push('');
      list.forEach(function (it) {
        var st = STATUS[it.status] || STATUS.todo;
        lines.push('- ' + st.mark + ' **' + it.id + '** ' + it.title + '（' + st.label + '，负责人：' + (it.owner || '未指定') + '）' + (it.note ? ' — ' + it.note : ''));
      });
      lines.push('');
    });
    lines.push('---');
    lines.push('');
    lines.push('由 Dev Toolbox · 发布前检查清单生成');
    return lines.join('\n');
  }
  function currentSnapshot() {
    return { ts: new Date().toLocaleString('zh-CN', { hour12: false }), version: state.version, date: state.date, signer: state.signer, items: JSON.parse(JSON.stringify(state.items)), stats: stats() };
  }
  function loadSnap(sn) {
    if (!sn || !Array.isArray(sn.items)) return;
    state.version = sn.version || state.version; state.date = sn.date || state.date; state.signer = typeof sn.signer === 'string' ? sn.signer : state.signer;
    state.items = JSON.parse(JSON.stringify(sn.items));
    renderAll(); GK.toast('已载入留档：' + (sn.ts || ''));
  }
  // events
  $n('rcBody').addEventListener('click', function (e) {
    var cyc = e.target.closest('[data-cyc]');
    if (cyc) {
      var i = Number(cyc.getAttribute('data-cyc')), it = state.items[i]; if (!it) return;
      it.status = ORDER[(ORDER.indexOf(it.status) + 1) % ORDER.length];
      renderAll(); return;
    }
    var del = e.target.closest('[data-rcdel]');
    if (del) {
      var j = Number(del.getAttribute('data-rcdel')); if (!state.items[j]) return;
      if (!window.confirm('删除检查项：' + state.items[j].title + '？')) return;
      state.items.splice(j, 1); renderAll();
    }
  });
  $n('rcBody').addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-rck'); if (!k) return;
    var tr = e.target.closest('tr'), i = Number(tr.dataset.rci), it = state.items[i]; if (!it) return;
    it[k] = e.target.value;
    if (k === 'note' || k === 'owner') { renderProgress(); renderBlockers(); }
    ctx.touchState({ undo: false });
  });
  $n('rcOnlyOpen').addEventListener('change', function () { state.onlyOpen = this.checked; renderTable(); });
  $n('rcVer').addEventListener('input', function () { state.version = this.value; });
  $n('rcDate').addEventListener('change', function () { state.date = this.value; });
  $n('rcSigner').addEventListener('input', function () { state.signer = this.value; });
  $n('rcAdd').addEventListener('click', function () {
    var title = $n('rcNewTitle').value.trim();
    if (!title) { GK.toast('先写检查项描述', 'err'); $n('rcNewTitle').focus(); return; }
    var id = 'R' + String(nextId++).padStart(2, '0');
    while (state.items.some(function (x) { return x.id === id; })) id = 'R' + String(nextId++).padStart(2, '0');
    state.items.push({ id: id, group: $n('rcNewGroup').value || GROUPS[0], title: title, owner: $n('rcNewOwner').value.trim(), status: 'todo', note: '' });
    $n('rcNewTitle').value = ''; $n('rcNewOwner').value = '';
    renderAll(); GK.toast('已添加 ' + id);
  });
  $n('rcNewTitle').addEventListener('keydown', function (e) { if (e.key === 'Enter') $n('rcAdd').click(); });
  $n('rcOnlyOpen').checked = state.onlyOpen;
  $n('rcDemo').addEventListener('click', function () {
    state = { version: 'v4.0', date: today(), signer: '', items: JSON.parse(JSON.stringify(DEMO_ITEMS)), onlyOpen: false, isDemo: true };
    nextId = 16; $n('rcOnlyOpen').checked = false; renderAll(); GK.toast('已载入示例清单（含 2 项阻塞；标题栏已标注「示例」）');
  });
  $n('rcReset').addEventListener('click', function () {
    if (!window.confirm('清空全部状态？所有检查项会回到“未开始”，备注也会清空。')) return;
    state.items.forEach(function (it) { it.status = 'todo'; it.note = ''; });
    state.isDemo = false;
    $n('rcOnlyOpen').checked = false; state.onlyOpen = false;
    renderAll(); GK.toast('已清空全部状态');
  });
  $n('rcSnapshot').addEventListener('click', function () {
    var snaps = ctx.store.get('snapshots', []); if (!Array.isArray(snaps)) snaps = [];
    snaps.unshift(currentSnapshot()); snaps = snaps.slice(0, 10);
    ctx.store.set('snapshots', snaps); renderSnaps(); GK.toast('已保存留档快照');
  });
  $n('rcSnapList').addEventListener('click', function (e) {
    var snaps = ctx.store.get('snapshots', []); if (!Array.isArray(snaps)) snaps = [];
    var ld = e.target.closest('[data-snapload]');
    if (ld) { loadSnap(snaps[Number(ld.getAttribute('data-snapload'))]); return; }
    var dl = e.target.closest('[data-snapdel]');
    if (dl) { var i = Number(dl.getAttribute('data-snapdel')); snaps.splice(i, 1); ctx.store.set('snapshots', snaps); renderSnaps(); }
  });
  $n('rcDlMd').addEventListener('click', function () {
    var md = buildMarkdown();
    GK.download('Dev-Toolbox-发布检查-' + (state.version || 'release') + '-' + (state.date || today()) + '.md', md, 'text/markdown;charset=utf-8');
  });
  $n('rcCopy').addEventListener('click', function () { GK.copy(buildMarkdown()); GK.toast('已复制 Markdown 报告'); });
  $n('rcDlJson').addEventListener('click', function () {
    GK.download('Dev-Toolbox-发布检查-' + (state.version || 'release') + '-' + (state.date || today()) + '.json', JSON.stringify({ format: 'dev-toolbox.release-check', generatedAt: new Date().toISOString(), version: state.version, date: state.date, signer: state.signer, sample: !!state.isDemo, stats: stats(), items: state.items }, null, 2), 'application/json;charset=utf-8');
  });
  ctx.registerState({
    full: true,
    get: function () { return { version: state.version, date: state.date, signer: state.signer, sample: !!state.isDemo, items: JSON.parse(JSON.stringify(state.items)) }; },
    set: function (v) {
      if (!v || !Array.isArray(v.items)) return;
      state.version = v.version || state.version; state.date = v.date || state.date; state.signer = v.signer || '';
      // 兼容旧版默认草稿：旧版首次打开会把示例进度自动保存且没有 sample 字段，这里识别后回到全未开始
      var legacyDemo = v.sample === undefined && v.items.length === DEMO_ITEMS.length && v.items.every(function (it, i) {
        var d = DEMO_ITEMS[i];
        return it && it.id === d.id && it.status === d.status && it.note === d.note;
      });
      state.items = legacyDemo ? freshItems() : JSON.parse(JSON.stringify(v.items));
      state.isDemo = legacyDemo ? false : !!v.sample;
      var maxId = 0; state.items.forEach(function (it) { var m = String(it.id || '').match(/^R(\d+)$/); if (m) maxId = Math.max(maxId, parseInt(m[1], 10)); });
      nextId = Math.max(nextId, maxId + 1);
      renderAll();
    }
  });
  renderAll();
  root.__rc = { stats: stats, markdown: buildMarkdown, getState: function () { return state; } };
});