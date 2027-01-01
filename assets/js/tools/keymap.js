/* 键位 / 手柄映射表：多端绑定、冲突检测、空缺提醒、CSV / JSON 导入导出 */
GK.registerTool('keymap', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var rows = [
    { action: '移动', keyboard: 'WASD', touch: '左摇杆', gamepad: '左摇杆', note: '含上/下/左/右四向' },
    { action: '攻击 / 挖掘', keyboard: '鼠标左键', touch: '右下攻击键', gamepad: 'X', note: '长按可连续' },
    { action: '跳跃', keyboard: '空格', touch: '跳跃键', gamepad: 'A', note: '' },
    { action: '交互 / 拾取', keyboard: 'E', touch: '交互键', gamepad: 'Y', note: '' },
    { action: '背包', keyboard: 'B / Tab', touch: '背包键', gamepad: 'LB', note: '' },
    { action: '暂停', keyboard: 'Esc', touch: '右上角暂停', gamepad: 'Start', note: '' }
  ];
  var COLS = [{ k: 'keyboard', name: '键鼠' }, { k: 'touch', name: '触屏' }, { k: 'gamepad', name: '手柄' }];
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">操作映射表 <small>KEYBOARD · TOUCH · GAMEPAD MAP</small><span class="ph-r"><span class="pill acc" id="kmPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:center;flex-wrap:wrap">
        <button class="btn sm primary" id="kmAdd">新增动作</button>
        <button class="btn sm ghost" id="kmReset">恢复默认映射</button>
        <span class="hint" style="margin:0;flex:1">同一个单元格里多个键位用 <b>/</b> 分隔，例如 <span class="mono">Enter / 空格</span>。留空表示该端没有绑定，会被标为“空缺”。</span>
      </div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">动作与绑定 <small>ACTIONS</small><span class="ph-r"><span class="pill" id="kmCount">0 项</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="border:none;border-radius:0"><table class="tbl"><thead><tr><th style="width:110px">动作</th><th>键鼠</th><th>触屏</th><th>手柄</th><th>备注</th><th style="width:64px">检查</th><th style="width:36px"></th></tr></thead><tbody id="kmBody"></tbody></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">冲突与空缺 <small>VALIDATION</small><span class="ph-r"><span class="pill" id="kmValidPill">—</span></span></div>
        <div class="tpanel-b"><div class="out" id="kmOut" style="min-height:80px;font-size:12px;line-height:1.8">—</div></div>
      </div>
    </div>
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">导出 <small>EXPORT</small></div>
        <div class="tpanel-b">
          <div class="rowf">
            <button class="btn sm primary" id="kmDlJson">下载 JSON</button>
            <button class="btn sm" id="kmDlCsv">下载 CSV</button>
            <button class="btn sm ghost" id="kmCopyJson">复制 JSON 文本</button>
          </div>
          <label class="f" style="margin-top:10px"><span>导出预览 <em>JSON 结构：{ 动作: { keyboard, touch, gamepad, note } }</em></span>
            <textarea id="kmPreview" class="mono" readonly rows="12" style="font-size:11px"></textarea></label>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导入 <small>IMPORT · JSON / CSV</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:center">
            <label class="btn sm ghost" style="height:28px">选择 JSON / CSV 文件<input type="file" id="kmFile" accept=".json,.csv,.txt,application/json,text/csv,text/plain" hidden></label>
            <span class="hint" style="margin:0">支持上面的 JSON 结构，或 5 列 CSV（动作,键鼠,触屏,手柄,备注）</span>
          </div>
          <label class="f" style="margin-top:8px"><span>或粘贴内容 <em>会覆盖当前映射表</em></span>
            <textarea id="kmImport" class="mono" rows="8" placeholder='{"跳跃":{"keyboard":"空格","touch":"跳跃键","gamepad":"A","note":""}}' spellcheck="false"></textarea></label>
          <div class="rowf" style="margin-top:8px"><button class="btn sm primary" id="kmImportBtn">解析并覆盖</button><span class="hint" id="kmImportMsg" style="margin:0"></span></div>
        </div>
      </div>
    </div>
  </div>`;

  function splitTokens(v) {
    return String(v || '').split(/[\/／,，、;；|]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function analyze() {
    var res = { conflicts: [], missing: [], rowFlags: [] };
    COLS.forEach(function (col) {
      var map = {};
      rows.forEach(function (r, i) {
        var toks = splitTokens(r[col.k]);
        if (!toks.length) res.missing.push({ col: col.name, action: r.action || ('第 ' + (i + 1) + ' 行') });
        toks.forEach(function (tok) {
          var key = tok.toLowerCase();
          if (!map[key]) map[key] = { label: tok, list: [] };
          if (map[key].list.indexOf(i) < 0) map[key].list.push(i);
        });
      });
      Object.keys(map).forEach(function (k) {
        if (map[k].list.length > 1) res.conflicts.push({ col: col.name, key: map[k].label, list: map[k].list.map(function (i) { return rows[i].action || ('第 ' + (i + 1) + ' 行'); }) });
      });
    });
    rows.forEach(function (r, i) {
      var flags = [];
      COLS.forEach(function (col) { if (!splitTokens(r[col.k]).length) flags.push(col.name + '空缺'); });
      res.conflicts.forEach(function (c) { if (c.list.indexOf(i) >= 0 && flags.indexOf('冲突') < 0) flags.push('冲突'); });
      res.rowFlags.push(flags);
    });
    return res;
  }
  function exportObj() {
    var o = {};
    rows.forEach(function (r, i) {
      var name = (r.action || '').trim() || ('动作_' + (i + 1)), base = name, n = 2;
      while (o[base]) base = name + '_' + (n++);
      o[base] = { keyboard: r.keyboard || '', touch: r.touch || '', gamepad: r.gamepad || '', note: r.note || '' };
    });
    return o;
  }
  function csvRows() { return [['动作', '键鼠', '触屏', '手柄', '备注']].concat(rows.map(function (r) { return [r.action || '', r.keyboard || '', r.touch || '', r.gamepad || '', r.note || '']; })); }
  function render() {
    var st = analyze();
    $('#kmCount').textContent = rows.length + ' 项';
    $('#kmPill').textContent = rows.length + ' 个动作 · ' + st.conflicts.length + ' 处冲突 · ' + st.missing.length + ' 处空缺';
    $('#kmBody').innerHTML = rows.length ? rows.map(function (r, i) {
      var flags = st.rowFlags[i], badge;
      if (flags.indexOf('冲突') >= 0) badge = '<span class="pill" style="color:#e05d5d;border-color:#e05d5d66" title="' + GK.esc(flags.join(' / ')) + '">冲突</span>';
      else if (flags.length) badge = '<span class="pill" style="color:#e0a04d;border-color:#e0a04d66" title="' + GK.esc(flags.join(' / ')) + '">' + flags.length + ' 空缺</span>';
      else badge = '<span class="pill" style="color:#4fb58a;border-color:#4fb58a66">通过</span>';
      return '<tr data-i="' + i + '"><td><input type="text" data-k="action" data-i="' + i + '" value="' + GK.esc(r.action) + '" placeholder="动作名" style="height:26px;width:100%"></td>' +
        COLS.map(function (col) { return '<td><input type="text" data-k="' + col.k + '" data-i="' + i + '" value="' + GK.esc(r[col.k]) + '" placeholder="' + col.name + '" style="height:26px;width:100%;min-width:74px"></td>'; }).join('') +
        '<td><input type="text" data-k="note" data-i="' + i + '" value="' + GK.esc(r.note) + '" placeholder="备注" style="height:26px;width:100%;min-width:80px"></td><td>' + badge + '</td><td><button class="btn sm ghost km-del" data-i="' + i + '" title="删除">×</button></td></tr>';
    }).join('') : '<tr><td colspan="7" style="color:var(--dim)">没有动作，点上方“新增动作”或导入映射文件。</td></tr>';
    // 校验输出
    var out = '';
    if (!rows.length) out = '还没有动作。';
    else if (!st.conflicts.length && !st.missing.length) out = '<span style="color:#4fb58a">全部通过：三个平台的绑定都没有重复，也没有空缺。</span>';
    else {
      if (st.conflicts.length) out += '<b style="color:#e05d5d">冲突（同一端多个动作绑定了同一个键）：</b><br>' + st.conflicts.map(function (c) { return '· ' + GK.esc(c.col) + ' <span class="mono">' + GK.esc(c.key) + '</span> → ' + c.list.map(GK.esc).join(' / '); }).join('<br>') + '<br>';
      if (st.missing.length) out += '<b style="color:#e0a04d">空缺（该端尚未绑定）：</b><br>' + st.missing.map(function (m) { return '· ' + GK.esc(m.col) + '：' + GK.esc(m.action); }).join('<br>');
      if (!st.conflicts.length && !st.missing.length) out = '没有冲突或空缺。';
    }
    $('#kmOut').innerHTML = out;
    $('#kmValidPill').textContent = st.conflicts.length ? st.conflicts.length + ' 处冲突' : (st.missing.length ? st.missing.length + ' 处空缺' : '通过');
    $('#kmValidPill').style.color = st.conflicts.length ? '#e05d5d' : (st.missing.length ? '#e0a04d' : '#4fb58a');
    $('#kmPreview').value = JSON.stringify(exportObj(), null, 2);
  }
  function save(silent) { if (typeof ctx.touchState === 'function') ctx.touchState(silent ? { undo: false } : undefined); }
  function parseImport(text) {
    text = String(text || '').trim(); if (!text) throw new Error('内容为空');
    var out = [], i;
    if (text.charAt(0) === '{') {
      var r = GK.parseJsonSafe(text); if (!r.ok) throw new Error('JSON 无效：' + r.error);
      var obj = r.value; if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('JSON 顶层必须是 { 动作名: { keyboard, touch, gamepad, note } }');
      Object.keys(obj).forEach(function (k) {
        var v = obj[k]; if (v == null) { out.push({ action: k, keyboard: '', touch: '', gamepad: '', note: '' }); return; }
        if (typeof v === 'string') { out.push({ action: k, keyboard: v, touch: '', gamepad: '', note: '' }); return; }
        if (typeof v !== 'object' || Array.isArray(v)) throw new Error('动作「' + k + '」的值必须是对象');
        out.push({ action: k, keyboard: String(v.keyboard != null ? v.keyboard : (v.kb != null ? v.kb : '')), touch: String(v.touch != null ? v.touch : ''), gamepad: String(v.gamepad != null ? v.gamepad : ''), note: String(v.note != null ? v.note : '') });
      });
    } else {
      var table = GK.csvParse(text);
      if (!table.length) throw new Error('CSV 没有数据行');
      var start = 0;
      if (/^(动作|action|name)$/i.test(String(table[0][0] || '').trim())) start = 1;
      for (i = start; i < table.length; i++) {
        var line = table[i]; if (!line || line.every(function (c) { return String(c == null ? '' : c).trim() === ''; })) continue;
        out.push({ action: String(line[0] == null ? '' : line[0]).trim() || ('动作_' + (out.length + 1)), keyboard: String(line[1] == null ? '' : line[1]).trim(), touch: String(line[2] == null ? '' : line[2]).trim(), gamepad: String(line[3] == null ? '' : line[3]).trim(), note: String(line[4] == null ? '' : line[4]).trim() });
      }
    }
    if (!out.length) throw new Error('没有解析出任何动作');
    return out;
  }
  function doImport(text, src) {
    try {
      var list = parseImport(text);
      rows = list; render(); save();
      $('#kmImportMsg').innerHTML = '<span style="color:#4fb58a">已从' + GK.esc(src) + '导入 ' + list.length + ' 个动作</span>';
      $('#kmImport').value = '';
      GK.toast('已导入 ' + list.length + ' 个动作');
    } catch (e) {
      $('#kmImportMsg').innerHTML = '<span style="color:#e05d5d">导入失败：' + GK.esc(e.message) + '</span>';
      GK.toast('导入失败：' + e.message, 'err');
    }
  }
  // 事件
  $('#kmBody').addEventListener('input', function (e) {
    var t = e.target, k = t.dataset.k, i = parseInt(t.dataset.i, 10);
    if (!k || isNaN(i) || !rows[i]) return;
    rows[i][k] = t.value;
    var st = analyze(), tr = t.closest('tr');
    // 只更新当前行检查徽标，避免重绘输入框失焦
    var flags = st.rowFlags[i], td = tr.children[5];
    if (td) {
      if (flags.indexOf('冲突') >= 0) td.innerHTML = '<span class="pill" style="color:#e05d5d;border-color:#e05d5d66">冲突</span>';
      else if (flags.length) td.innerHTML = '<span class="pill" style="color:#e0a04d;border-color:#e0a04d66">' + flags.length + ' 空缺</span>';
      else td.innerHTML = '<span class="pill" style="color:#4fb58a;border-color:#4fb58a66">通过</span>';
    }
    // 其他行的冲突状态可能变化：更新所有徽标但不重建输入框
    var trs = $('#kmBody').querySelectorAll('tr[data-i]');
    trs.forEach(function (row) {
      var idx = parseInt(row.dataset.i, 10); if (idx === i || !st.rowFlags[idx]) return;
      var fl = st.rowFlags[idx], cell = row.children[5];
      if (fl.indexOf('冲突') >= 0) cell.innerHTML = '<span class="pill" style="color:#e05d5d;border-color:#e05d5d66">冲突</span>';
      else if (fl.length) cell.innerHTML = '<span class="pill" style="color:#e0a04d;border-color:#e0a04d66">' + fl.length + ' 空缺</span>';
      else cell.innerHTML = '<span class="pill" style="color:#4fb58a;border-color:#4fb58a66">通过</span>';
    });
    $('#kmPill').textContent = rows.length + ' 个动作 · ' + st.conflicts.length + ' 处冲突 · ' + st.missing.length + ' 处空缺';
    // 同步更新校验面板和预览
    var out = '';
    if (!st.conflicts.length && !st.missing.length) out = '<span style="color:#4fb58a">全部通过：三个平台的绑定都没有重复，也没有空缺。</span>';
    else {
      if (st.conflicts.length) out += '<b style="color:#e05d5d">冲突（同一端多个动作绑定了同一个键）：</b><br>' + st.conflicts.map(function (c) { return '· ' + GK.esc(c.col) + ' <span class="mono">' + GK.esc(c.key) + '</span> → ' + c.list.map(GK.esc).join(' / '); }).join('<br>') + '<br>';
      if (st.missing.length) out += '<b style="color:#e0a04d">空缺（该端尚未绑定）：</b><br>' + st.missing.map(function (m) { return '· ' + GK.esc(m.col) + '：' + GK.esc(m.action); }).join('<br>');
    }
    $('#kmOut').innerHTML = out;
    $('#kmValidPill').textContent = st.conflicts.length ? st.conflicts.length + ' 处冲突' : (st.missing.length ? st.missing.length + ' 处空缺' : '通过');
    $('#kmValidPill').style.color = st.conflicts.length ? '#e05d5d' : (st.missing.length ? '#e0a04d' : '#4fb58a');
    $('#kmPreview').value = JSON.stringify(exportObj(), null, 2);
    save(true);
  });
  $('#kmBody').addEventListener('click', function (e) {
    var b = e.target.closest('.km-del'); if (!b) return;
    var i = parseInt(b.dataset.i, 10); if (isNaN(i)) return;
    rows.splice(i, 1); render(); save();
  });
  $('#kmAdd').onclick = function () { rows.push({ action: '新动作', keyboard: '', touch: '', gamepad: '', note: '' }); render(); save(); };
  $('#kmReset').onclick = function () {
    rows = [
      { action: '移动', keyboard: 'WASD', touch: '左摇杆', gamepad: '左摇杆', note: '含上/下/左/右四向' },
      { action: '攻击 / 挖掘', keyboard: '鼠标左键', touch: '右下攻击键', gamepad: 'X', note: '长按可连续' },
      { action: '跳跃', keyboard: '空格', touch: '跳跃键', gamepad: 'A', note: '' },
      { action: '交互 / 拾取', keyboard: 'E', touch: '交互键', gamepad: 'Y', note: '' },
      { action: '背包', keyboard: 'B / Tab', touch: '背包键', gamepad: 'LB', note: '' },
      { action: '暂停', keyboard: 'Esc', touch: '右上角暂停', gamepad: 'Start', note: '' }
    ];
    render(); save();
  };
  $('#kmDlJson').onclick = function () { GK.download('keymap.json', JSON.stringify(exportObj(), null, 2), 'application/json;charset=utf-8'); };
  $('#kmDlCsv').onclick = function () { GK.download('keymap.csv', '\uFEFF' + GK.csvEncode(csvRows()), 'text/csv;charset=utf-8'); };
  $('#kmCopyJson').onclick = function () { GK.copy(JSON.stringify(exportObj(), null, 2)); };
  $('#kmImportBtn').onclick = function () { doImport($('#kmImport').value, '粘贴文本'); };
  $('#kmFile').onchange = function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    GK.readFile(f).then(function (txt) { doImport(txt, '文件 ' + f.name); }, function () { GK.toast('读取文件失败', 'err'); });
  };
  ctx.registerState({
    full: true,
    get: function () { return { rows: rows.map(function (r) { return { action: r.action, keyboard: r.keyboard, touch: r.touch, gamepad: r.gamepad, note: r.note }; }) }; },
    set: function (st) {
      if (!st || !Array.isArray(st.rows)) return;
      rows = st.rows.map(function (r) { return { action: String(r.action != null ? r.action : ''), keyboard: String(r.keyboard != null ? r.keyboard : ''), touch: String(r.touch != null ? r.touch : ''), gamepad: String(r.gamepad != null ? r.gamepad : ''), note: String(r.note != null ? r.note : '') }; });
      render();
    }
  });
  render();
});