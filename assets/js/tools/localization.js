/* 本地化多语言词条管理：CSV/TSV 解析、缺失/多余 key、宽度溢出、膨胀比例、导出 */
GK.registerTool('localization', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var last = { rows: [], header: [], issues: [], overflow: 0, widths: {} };
  root.innerHTML = `
  <div class="tgrid r" style="align-items:start">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">词条输入 <small>LOCALIZATION CSV / TSV</small></div>
        <div class="tpanel-b">
          <label class="f"><span>多语言表 <em>首列表头必须是 key，其后每列一种语言；支持逗号 / Tab / 分号 / 竖线分隔</em></span>
            <textarea id="locText" class="mono" rows="12" placeholder="key,zh,en,ja&#10;npc_chief_hello,村长好,Hello chief,村長こんにちは&#10;item_wood,木头,Wood,木材" spellcheck="false"></textarea></label>
          <div class="rowf" style="margin-top:8px">
            <button class="btn sm ghost" id="locSample">载入示例</button>
            <button class="btn sm ghost" id="locTpl">填入模板表头</button>
            <button class="btn sm ghost" id="locClear">清空</button>
            <span style="flex:1"></span>
            <button class="btn sm ghost" id="locCopyIssues">复制问题清单</button>
            <button class="btn sm" id="locDlCsv">导出规范 CSV</button>
            <button class="btn sm primary" id="locDlJson">导出 JSON</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">预期 key / 配置表 ID 对照 <small>EXPECTED KEYS</small></div>
        <div class="tpanel-b">
          <label class="f"><span>每行一个预期 key（可从配置表复制 ID 列，也会自动取逗号 / Tab 分隔的第一列）</span>
            <textarea id="locExpected" class="mono" rows="6" placeholder="npc_chief_hello&#10;item_wood&#10;item_stone" spellcheck="false"></textarea></label>
          <div class="rowf" style="margin-top:8px"><button class="btn sm ghost" id="expSample">载入示例</button><button class="btn sm ghost" id="expClear">清空</button></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">宽度检查参数 <small>WIDTH CHECK</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>字体大小 <em>px</em></span><input type="number" id="locFontSize" min="8" max="72" step="1" value="16"></label>
            <label class="f"><span>单条最大宽度 <em>px</em></span><input type="number" id="locMaxW" min="40" max="4000" step="10" value="320"></label>
          </div>
          <div class="hint" style="margin-top:8px">宽度用 Canvas 按系统无衬线字体实际测量；超过最大宽度的单元格会标出。膨胀比例 = 该语言平均像素宽 / 中文平均像素宽。</div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">检查结果 <small>SUMMARY</small><span class="ph-r"><span class="pill acc" id="locPill">等待输入</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="locStatKeys">0</b><span>词条数</span></div>
            <div class="stat"><b id="locStatLangs">0</b><span>语言数</span></div>
            <div class="stat"><b id="locStatMissing">0</b><span>缺失 key</span></div>
            <div class="stat"><b id="locStatExtra">0</b><span>多余 key</span></div>
            <div class="stat"><b id="locStatOver">0</b><span>宽度溢出</span></div>
          </div>
          <div id="locInflate" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"></div>
          <div id="locIssues" style="margin-top:10px;font-size:12px;line-height:1.7;color:var(--sub)">粘贴多语言 CSV，或在左侧点“载入示例”。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">词条表预览 <small>KEY TABLE · PIXEL WIDTH</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:560px;border:none;border-radius:0"><table class="tbl" id="locTbl"><thead></thead><tbody></tbody></table></div></div>
      </div>
    </div>
  </div>`;

  var cv = document.createElement('canvas'), g = cv.getContext('2d');
  function measure(txt, fs) { g.font = fs + 'px "Microsoft YaHei","PingFang SC",sans-serif'; return g.measureText(String(txt || '')).width; }
  function parseInput() {
    var txt = $('#locText').value;
    var rows = GK.csvParse(txt);
    if (!rows.length) return { header: [], data: [] };
    var header = rows[0].map(function (x) { return x.trim(); });
    if (!/^key$/i.test(header[0] || '')) header[0] = 'key';
    var data = rows.slice(1).map(function (r) { while (r.length < header.length) r.push(''); return r; });
    return { header: header, data: data };
  }
  function run() {
    var fs = Math.max(8, parseInt($('#locFontSize').value, 10) || 16);
    var maxW = Math.max(40, parseInt($('#locMaxW').value, 10) || 320);
    var p = parseInput(), header = p.header, data = p.data;
    var langs = header.slice(1).filter(function (x) { return x !== ''; });
    var issues = [], seen = {}, dup = 0, emptyCells = 0, overCells = 0;
    var widths = {}; langs.forEach(function (l) { widths[l] = []; });
    var keyCol = [];
    data.forEach(function (r, ri) {
      var k = (r[0] || '').trim();
      if (!k) return;
      if (seen[k]) { issues.push({ kind: 'dup', text: '第 ' + (ri + 2) + ' 行 key 重复：' + k }); dup++; } seen[k] = 1;
      keyCol.push({ key: k, row: r, ri: ri + 2 });
    });
    var cols = header.map(function (l, i) { return { name: l, idx: i }; }).slice(1);
    var tableRows = '';
    keyCol.forEach(function (item) {
      tableRows += '<tr><td class="mono"><b>' + GK.esc(item.key) + '</b></td>';
      cols.forEach(function (c) {
        var v = item.row[c.idx] || '', w = measure(v, fs);
        widths[c.name].push(w);
        var bad = w > maxW, empty = !v.trim();
        if (bad) overCells++; if (empty) emptyCells++;
        tableRows += '<td style="' + (bad ? 'background:rgba(224,93,93,.14)' : '') + '"><div style="font-size:' + fs + 'px;line-height:1.45;white-space:pre-wrap">' + (empty ? '<span style="color:var(--dim)">（空）</span>' : GK.esc(v)) + '</div><div class="mono" style="font-size:10px;color:' + (bad ? 'var(--danger,#e05d5d)' : 'var(--dim)') + '">' + w.toFixed(0) + 'px · ' + [...v].length + ' 字' + (bad ? ' · 超出 ' + (w - maxW).toFixed(0) + 'px' : '') + '</div></td>';
      });
      tableRows += '</tr>';
    });
    var thead = '<tr><th>key（' + keyCol.length + '）</th>' + cols.map(function (c) { return '<th>' + GK.esc(c.name || '（未命名）') + '<br><small style="font-weight:400;color:var(--dim)">宽度上限 ' + maxW + 'px</small></th>'; }).join('') + '</tr>';
    $('#locTbl').querySelector('thead').innerHTML = thead;
    $('#locTbl').querySelector('tbody').innerHTML = tableRows || '<tr><td colspan="' + (cols.length + 1) + '" style="color:var(--dim)">' + (p.header.length ? '没有词条行' : '还没有输入多语言表') + '</td></tr>';
    // 预期 key 对照
    var expected = [];
    $('#locExpected').value.split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var k = line.split(/[,\t;|]/)[0].trim().replace(/^["']|["']$/g, ''); if (k) expected.push(k);
    });
    var missing = [], extra = [];
    if (expected.length) {
      expected.forEach(function (k) { if (!seen[k]) missing.push(k); });
      var expSet = {}; expected.forEach(function (k) { expSet[k] = 1; });
      Object.keys(seen).forEach(function (k) { if (!expSet[k]) extra.push(k); });
    }
    // 语言膨胀
    var zhName = langs.find(function (l) { return /^(zh|中文|简体|cn)/i.test(l); }) || langs[0];
    var zhAvg = 0; if (zhName && widths[zhName].length) zhAvg = widths[zhName].reduce(function (a, b) { return a + b; }, 0) / widths[zhName].length;
    $('#locInflate').innerHTML = langs.map(function (l) {
      var arr = widths[l], avg = arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : 0, mx = arr.length ? Math.max.apply(null, arr) : 0;
      var ratio = zhAvg > 0 ? avg / zhAvg : 0;
      return '<span class="pill">' + GK.esc(l) + '：均宽 ' + avg.toFixed(0) + 'px · 最大 ' + mx.toFixed(0) + 'px' + (l !== zhName && ratio ? ' · 相对 ' + GK.esc(zhName) + ' ×' + ratio.toFixed(2) : '') + '</span>';
    }).join('');
    // 空值提示
    var emptyList = [];
    keyCol.forEach(function (item) { cols.forEach(function (c) { if (!(item.row[c.idx] || '').trim()) emptyList.push(item.key + ' [' + c.name + ']'); }); });
    var html = '';
    function addIssue(title, arr, color, limit) {
      if (!arr.length) return;
      html += '<div style="margin-top:6px"><b style="color:' + color + '">' + title + '（' + arr.length + '）</b><div>' + arr.slice(0, limit || 12).map(GK.esc).join('、') + (arr.length > (limit || 12) ? ' … 等 ' + arr.length + ' 项' : '') + '</div></div>';
    }
    if (!p.header.length) html = '粘贴多语言 CSV，或在左侧点“载入示例”。';
    else {
      if (!keyCol.length) html += '<div>表格还没有数据行。</div>';
      if (!expected.length) html += '<div>还没有填预期 key：填上后会自动检查缺失与多余词条。</div>';
      addIssue('缺失翻译（预期 key 不在表里）', missing, 'var(--danger,#e05d5d)');
      addIssue('多余词条（表里有、预期列表没有）', extra, 'var(--info,#5ec8f2)');
      addIssue('空翻译单元格', emptyList, '#e0a04d');
      addIssue('重复 key', issues.filter(function (i) { return i.kind === 'dup'; }).map(function (i) { return i.text; }), '#e05d5d');
      addIssue('宽度溢出单元格', overCells ? ['共 ' + overCells + ' 个单元格超过 ' + maxW + 'px（表格中已标红）'] : [], '#e05d5d');
      if (!keyCol.length || (expected.length && !missing.length && !extra.length && !emptyList.length && !dup && !overCells)) html += '<div style="color:var(--ok,#3cb371)">检查全部通过：词条完整、无多余 key、无宽度溢出。</div>';
    }
    $('#locIssues').innerHTML = html;
    $('#locStatKeys').textContent = keyCol.length; $('#locStatLangs').textContent = cols.length;
    $('#locStatMissing').textContent = missing.length; $('#locStatExtra').textContent = extra.length; $('#locStatOver').textContent = overCells;
    $('#locPill').textContent = !p.header.length ? '等待输入' : (missing.length + extra.length + dup + overCells + emptyList.length) ? '有 ' + (missing.length + extra.length + dup + overCells + emptyList.length) + ' 项待处理' : '通过';
    last = { header: header, rows: p.data, keyCol: keyCol, cols: cols, missing: missing, extra: extra, langs: langs, issues: issues, overflow: overCells };
  }
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); run(); }, 180);
  $('#locText').addEventListener('input', deb); $('#locExpected').addEventListener('input', deb);
  $('#locFontSize').addEventListener('input', deb); $('#locMaxW').addEventListener('input', deb);
  $('#locSample').onclick = function () {
    $('#locText').value = 'key,zh,en,ja\nnpc_chief_hello,村长好，今晚的星原有点不太平。,Good evening, chief. Xingyuan is restless tonight.,村長、こんばんは。今夜の星原は少し騒がしいですね。\nitem_wood,木头,Wood,木材\nitem_stone,石头,Stone,石\nitem_twilight_iron,暮铁,Twilight Iron,黄昏鉄\nshop_buy,购买,Buy,購入\nui_inventory,背包,Inventory,バッグ\nquest_wolf_start,去村子北边赶走暗渊狼,Drive the abyss wolves away from the north of the village.,村の北へ行き、深淵狼を追い払ってください。\nquest_wolf_done,暗渊狼暂时不会再靠近村子了。,The abyss wolves will not come near the village for now.,深淵狼はしばらく村に近づきません。';
    $('#locExpected').value = 'npc_chief_hello\nitem_wood\nitem_stone\nitem_twilight_iron\nshop_buy\nui_inventory\nquest_wolf_start\nquest_wolf_done\nitem_shadow_crystal';
    run(); if (typeof ctx.touchState === 'function') ctx.touchState();
  };
  $('#expSample').onclick = function () { $('#locExpected').value = 'npc_chief_hello\nitem_wood\nitem_stone\nitem_twilight_iron\nshop_buy\nui_inventory\nquest_wolf_start\nquest_wolf_done\nitem_shadow_crystal'; run(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#locTpl').onclick = function () { $('#locText').value = 'key,zh,en,ja\n'; $('#locText').focus(); run(); };
  $('#locClear').onclick = function () { $('#locText').value = ''; run(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#expClear').onclick = function () { $('#locExpected').value = ''; run(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#locCopyIssues').onclick = function () {
    var lines = [];
    last.missing.forEach(function (k) { lines.push('缺失,' + k); }); last.extra.forEach(function (k) { lines.push('多余,' + k); });
    last.issues.forEach(function (i) { lines.push('重复,' + i.text); });
    if (!lines.length) { GK.toast('没有可复制的问题'); return; } GK.copy(lines.join('\n'));
  };
  $('#locDlCsv').onclick = function () {
    if (!last.header.length) { GK.toast('没有可导出的数据', 'err'); return; }
    GK.download('localization.csv', '\uFEFF' + GK.csvEncode([last.header].concat(last.rows)), 'text/csv;charset=utf-8');
  };
  $('#locDlJson').onclick = function () {
    if (!last.keyCol.length) { GK.toast('没有可导出的词条', 'err'); return; }
    var out = {};
    last.keyCol.forEach(function (it) { var o = {}; last.cols.forEach(function (c) { o[c.name] = it.row[c.idx] || ''; }); out[it.key] = o; });
    GK.download('localization.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  };
  run();
});