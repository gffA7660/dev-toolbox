/* 出包体积清单：拖入文件夹 / 多文件，按类型统计、Top 20、目标体积提醒 */
GK.registerTool('build-size', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var files = [], lastSort = 'size';
  var CATS = [
    { key: 'image', name: '图片', color: '#4fa3d8', re: /\.(png|jpe?g|webp|gif|bmp|tga|psd|svg|ico)$/i },
    { key: 'audio', name: '音频', color: '#9b7be0', re: /\.(mp3|ogg|wav|m4a|flac|aac|opus)$/i },
    { key: 'video', name: '视频', color: '#e07b9b', re: /\.(mp4|webm|mov|avi|mkv)$/i },
    { key: 'font', name: '字体', color: '#e0a04d', re: /\.(ttf|otf|woff2?|eot)$/i },
    { key: 'code', name: '代码 / 配置', color: '#4fb58a', re: /\.(js|mjs|ts|json|css|html?|lua|xml|ya?ml|toml|ini|cfg|txt|md|csv)$/i },
    { key: 'archive', name: '压缩包', color: '#8a94a6', re: /\.(zip|rar|7z|gz|tar|apk|aab|ipa)$/i },
    { key: 'model', name: '模型 / 其他资源', color: '#c4a35a', re: /\.(obj|fbx|gltf|glb|bin|spine|atlas)$/i }
  ];
  root.innerHTML = `
  <style>
    #bsFilesTbl { table-layout: fixed; width: 100%; }
    #bsFilesTbl th:nth-child(1), #bsFilesTbl td:nth-child(1) { width: 34px; }
    #bsFilesTbl th:nth-child(2), #bsFilesTbl td:nth-child(2) { width: auto; }
    #bsFilesTbl th:nth-child(3), #bsFilesTbl td:nth-child(3) { width: 104px; }
    #bsFilesTbl th:nth-child(4), #bsFilesTbl td:nth-child(4) { width: 82px; }
    #bsFilesTbl th:nth-child(5), #bsFilesTbl td:nth-child(5) { width: 64px; padding-right: 12px; }
    #bsFilesTbl td { padding-top: 5px; padding-bottom: 5px; vertical-align: middle; }
    #bsFilesTbl td:nth-child(2) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bs-type { display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600; white-space: nowrap; border: 1px solid; line-height: 1.55; }
    .bs-meta { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-top: 8px; font-size: 11px; color: var(--dim); }
    .bs-meta b { font-family: var(--mono); font-size: 11.5px; color: var(--sub); font-weight: 600; }
    .bs-meta .sep { color: var(--line2); }
  </style>
  <div class="tpanel">
    <div class="tpanel-h">资源文件夹 <small>BUILD SIZE INSPECTOR · LOCAL ONLY</small><span class="ph-r"><span class="pill" id="bsPill">等待导入</span></span></div>
    <div class="tpanel-b">
      <div id="bsDrop" style="border:1.5px dashed var(--line2);border-radius:8px;padding:26px 16px;text-align:center;background:var(--field);transition:.15s;cursor:pointer">
        <div style="font-size:14px;font-weight:700;margin-bottom:5px">把资源文件夹拖到这里</div>
        <div class="hint" style="margin:0">或者使用下面的按钮选择文件夹 / 多个文件；会递归读取子目录，只在浏览器本机统计，不会上传。</div>
      </div>
      <div class="rowf" style="margin-top:10px;align-items:flex-end;flex-wrap:wrap">
        <label class="btn sm ghost" style="height:28px">选择文件夹<input type="file" id="bsDir" webkitdirectory directory multiple hidden></label>
        <label class="btn sm ghost" style="height:28px">选择多个文件<input type="file" id="bsFiles" multiple hidden></label>
        <label class="f" style="width:150px;margin:0"><span>目标包体 <em>MB</em></span><input type="number" id="bsTarget" min="1" max="2048" step="1" value="30"></label>
        <button class="btn sm ghost" id="bsClear">清空</button>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="bsDlCsv">导出 CSV</button>
        <button class="btn sm primary" id="bsDlJson">导出 JSON</button>
      </div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">统计总览 <small>SUMMARY</small><span class="ph-r"><span class="pill" id="bsOverPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="bsTotal">0 B</b><span>当前总大小</span></div>
            <div class="stat"><b id="bsDiff">—</b><span>距目标余量 / 超出</span></div>
          </div>
          <div class="bs-meta">目标包体上限 <b id="bsTargetShow">30 MB</b><span class="sep">·</span>文件数量 <b id="bsCount">0</b><span style="margin-left:4px">（目标上限不是已用体积，可在上方修改）</span></div>
          <div style="height:14px;border-radius:7px;background:var(--field);border:1px solid var(--line);overflow:hidden;margin-top:10px"><div id="bsBar" style="height:100%;width:0;background:var(--accent);transition:width .2s"></div></div>
          <div class="hint" id="bsBarHint" style="margin-top:6px">导入文件夹后显示已用体积占目标包体的比例。</div>
          <div id="bsCats" style="display:flex;flex-direction:column;gap:7px;margin-top:12px"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">全部文件 <small>FILES · 按大小排序</small><span class="ph-r"><input type="text" id="bsFilter" placeholder="筛选扩展名 / 路径…" style="height:26px;width:170px"><span class="pill" id="bsShown">—</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:430px;border:none;border-radius:0"><table class="tbl" id="bsFilesTbl"><thead><tr><th>#</th><th>文件路径</th><th>类型</th><th class="num">大小</th><th class="num">占比</th></tr></thead><tbody id="bsBody"><tr><td colspan="5" style="color:var(--dim)">还没有导入文件</td></tr></tbody></table></div></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">Top 20 大文件 <small>LARGEST FILES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:420px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>#</th><th>文件</th><th class="num">大小</th></tr></thead><tbody id="bsTop"><tr><td colspan="3" style="color:var(--dim)">等待导入</td></tr></tbody></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">优化建议 <small>SUGGESTIONS</small></div>
        <div class="tpanel-b"><div class="out" id="bsAdvice" style="min-height:70px;font-size:12px">导入后根据体积与目标的差距给出分级建议。</div></div>
      </div>
    </div>
  </div>`;

  function catOf(ext) {
    var c = CATS.find(function (q) { return q.re.test('x.' + ext); });
    return c || { key: 'other', name: '其他', color: '#9aa4b2' };
  }
  function addFiles(list) {
    Array.prototype.forEach.call(list || [], function (f) {
      var rel = f.webkitRelativePath || f.relPath || f.name;
      var ext = (rel.match(/\.([^.\/\\]+)$/) || [, ''])[1].toLowerCase();
      files.push({ path: rel, name: f.name, ext: ext, size: f.size || 0, cat: catOf(ext) });
    });
    render(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false });
  }
  function readEntry(entry, prefix, out) {
    return new Promise(function (res) {
      if (!entry) return res();
      if (entry.isFile) entry.file(function (f) { out.push({ file: f, rel: (prefix ? prefix + '/' : '') + f.name }); res(); }, function () { res(); });
      else if (entry.isDirectory) {
        var reader = entry.createReader(), all = [];
        function read() {
          reader.readEntries(function (ents) {
            if (!ents.length) {
              Promise.all(all.map(function (en) { return readEntry(en, (prefix ? prefix + '/' : '') + entry.name, out); })).then(function () { res(); });
            } else { all = all.concat(Array.prototype.slice.call(ents)); read(); }
          }, function () { res(); });
        }
        read();
      } else res();
    });
  }
  function handleDrop(e) {
    e.preventDefault(); $('#bsDrop').style.borderColor = 'var(--line2)';
    var items = e.dataTransfer.items, out = [], hasEntry = false;
    if (items && items.length) {
      var proms = [];
      for (var i = 0; i < items.length; i++) { var en = items[i].webkitGetAsEntry && items[i].webkitGetAsEntry(); if (en) { hasEntry = true; proms.push(readEntry(en, '', out)); } }
      if (hasEntry) { Promise.all(proms).then(function () { addFiles(out.map(function (x) { var f = x.file; try { f.relPath = x.rel; } catch (e2) {} return f; })); }); return; }
    }
    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
  }
  function render() {
    var targetMb = Math.max(1, parseFloat($('#bsTarget').value) || 30), target = targetMb * 1024 * 1024;
    var total = files.reduce(function (s, f) { return s + f.size; }, 0);
    var catMap = {}; files.forEach(function (f) { var k = f.cat.key; (catMap[k] = catMap[k] || { cat: f.cat, size: 0, n: 0 }); catMap[k].size += f.size; catMap[k].n++; });
    var cats = Object.keys(catMap).map(function (k) { return catMap[k]; }).sort(function (a, b) { return b.size - a.size; });
    var sorted = files.slice().sort(function (a, b) { return lastSort === 'name' ? a.path.localeCompare(b.path) : b.size - a.size; });
    $('#bsPill').textContent = files.length ? files.length + ' 个文件 · ' + GK.bytes(total) : '等待导入';
    $('#bsTotal').textContent = GK.bytes(total); $('#bsCount').textContent = files.length; $('#bsTargetShow').textContent = GK.fmt(targetMb, 1) + ' MB';
    var diff = target - total, over = diff < 0;
    $('#bsDiff').textContent = files.length ? (over ? '超出 ' + GK.bytes(-diff) : '剩余 ' + GK.bytes(diff)) : '—';
    $('#bsOverPill').textContent = !files.length ? '—' : over ? '超出目标 ' + (total / target * 100).toFixed(0) + '%' : '在目标内';
    $('#bsOverPill').style.color = over ? '#e05d5d' : '';
    var pct = Math.min(100, total / target * 100);
    $('#bsBar').style.width = (files.length ? Math.max(0.5, pct) : 0) + '%'; $('#bsBar').style.background = over ? '#e05d5d' : 'var(--accent)';
    $('#bsBarHint').textContent = files.length ? '已用 ' + GK.bytes(total) + ' / 目标 ' + GK.fmt(targetMb, 1) + ' MB（' + pct.toFixed(1) + '%）' + (over ? '，超出 ' + GK.bytes(-diff) : '，还可放 ' + GK.bytes(diff)) : '导入文件夹后显示已用体积占目标包体的比例。';
    $('#bsCats').innerHTML = cats.length ? cats.map(function (c) {
      var p = total ? c.size / total * 100 : 0;
      return '<div><div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + c.cat.color + ';margin-right:5px"></i>' + c.cat.name + ' · ' + c.n + ' 个</span><span class="mono">' + GK.bytes(c.size) + ' · ' + p.toFixed(1) + '%</span></div><div style="height:7px;background:var(--field);border:1px solid var(--line);border-radius:4px;overflow:hidden"><div style="height:100%;width:' + p.toFixed(1) + '%;background:' + c.cat.color + '"></div></div></div>';
    }).join('') : '<div class="hint" style="margin:0">按类型统计会显示在这里。</div>';
    var top = files.slice().sort(function (a, b) { return b.size - a.size; }).slice(0, 20);
    $('#bsTop').innerHTML = top.length ? top.map(function (f, i) { return '<tr><td>' + (i + 1) + '</td><td style="max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + GK.esc(f.path) + '">' + GK.esc(f.name) + '</td><td class="num mono">' + GK.bytes(f.size) + '</td></tr>'; }).join('') : '<tr><td colspan="3" style="color:var(--dim)">等待导入</td></tr>';
    renderTable(sorted, total);
    // 建议：按当前体积与目标的差距分级，远低于目标时只报体积健康
    if (!files.length) $('#bsAdvice').textContent = '导入后根据体积与目标的差距给出分级建议。';
    else {
      var adv = [];
      var ratio = total / target;
      var pctText = (ratio * 100).toFixed(2);
      if (ratio < 0.01) {
        adv.push('体积健康：当前 ' + GK.bytes(total) + '，仅占目标 ' + GK.fmt(targetMb, 1) + ' MB 的 ' + pctText + '%，远低于目标，无需为包体做压缩。');
      } else if (ratio < 0.25) {
        adv.push('体积健康：当前占目标 ' + pctText + '%，距离目标还有 ' + GK.bytes(diff) + ' 余量，暂时不需要压缩。');
        if (cats[0]) adv.push('最大类别是「' + cats[0].cat.name + '」（' + GK.bytes(cats[0].size) + '），规模很小，可以继续按内容迭代。');
      } else {
        if (over) adv.push('已经超出目标 ' + GK.bytes(-diff) + '：需要至少减少这么多体积，或把目标上调后重新评估。');
        else if (ratio >= 0.8) adv.push('已接近目标：已用 ' + pctText + '%，还剩 ' + GK.bytes(diff) + ' 余量，注意控制后续新增资源。');
        else adv.push('当前在目标 ' + GK.fmt(targetMb, 1) + ' MB 以内，已用 ' + pctText + '%，还剩 ' + GK.bytes(diff) + ' 余量。');
        if (cats[0]) {
          var catLine = '最大类别是「' + cats[0].cat.name + '」，占 ' + (cats[0].size / Math.max(1, total) * 100).toFixed(0) + '%（' + GK.bytes(cats[0].size) + '）';
          adv.push(catLine + ((over || ratio >= 0.8) ? '，优先压缩这一类。' : '。'));
        }
        var big = top[0]; if (big && big.size > target * 0.15) adv.push('单个文件 ' + big.name + ' 就占目标包体的 ' + (big.size / target * 100).toFixed(0) + '%，建议切片 / 降采样或放进首包外资源。');
        var img = cats.find(function (c) { return c.cat.key === 'image'; }); if (img && img.size / total > 0.35 && img.size > target * 0.05) adv.push('图片类占比高：检查 PNG 是否可转 WebP / 压缩，序列帧图集是否裁掉透明边。');
        var aud = cats.find(function (c) { return c.cat.key === 'audio'; }); if (aud && aud.size / total > 0.25 && aud.size > target * 0.05) adv.push('音频类占比高：可以统一转 OGG 并检查是否有多余静音。');
        var code = cats.find(function (c) { return c.cat.key === 'code'; }); if (code && code.size > 1024 * 1024) adv.push('代码 / 配置超过 1 MB：发布前可移除注释、未用资源和测试数据。');
      }
      $('#bsAdvice').innerHTML = adv.map(function (t) { return '<div style="margin-bottom:5px">' + GK.esc(t) + '</div>'; }).join('');
    }
  }
  function renderTable(sorted, total) {
    var f = ($('#bsFilter').value || '').trim().toLowerCase();
    var list = sorted.filter(function (x) { return !f || x.path.toLowerCase().indexOf(f) >= 0 || x.ext === f.replace(/^\./, ''); });
    $('#bsShown').textContent = list.length + ' / ' + files.length;
    var show = list.slice(0, 400);
    $('#bsBody').innerHTML = show.length ? show.map(function (x, i) {
      return '<tr><td>' + (i + 1) + '</td><td class="mono" title="' + GK.esc(x.path) + '">' + GK.esc(x.path) + '</td><td><span class="bs-type" style="color:' + x.cat.color + ';border-color:' + x.cat.color + '55;background:' + x.cat.color + '16">' + x.cat.name + '</span></td><td class="num mono">' + GK.bytes(x.size) + '</td><td class="num mono">' + (total ? (x.size / total * 100).toFixed(2) : '0') + '%</td></tr>';
    }).join('') : '<tr><td colspan="5" style="color:var(--dim)">' + (files.length ? '筛选后没有匹配文件' : '还没有导入文件') + '</td></tr>';
    if (list.length > 400) $('#bsBody').insertAdjacentHTML('beforeend', '<tr><td colspan="5" style="color:var(--dim)">仅显示前 400 条，共 ' + list.length + ' 条；导出 CSV / JSON 可获得完整清单。</td></tr>');
  }
  // 事件
  var drop = $('#bsDrop');
  drop.onclick = function () { $('#bsDir').click(); };
  drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.style.borderColor = 'var(--accent)'; drop.style.background = 'var(--accent-s)'; });
  drop.addEventListener('dragleave', function () { drop.style.borderColor = 'var(--line2)'; drop.style.background = 'var(--field)'; });
  drop.addEventListener('drop', function (e) { drop.style.borderColor = 'var(--line2)'; drop.style.background = 'var(--field)'; handleDrop(e); });
  window.addEventListener('dragover', function (e) { e.preventDefault(); }); window.addEventListener('drop', function (e) { e.preventDefault(); });
  $('#bsDir').onchange = function () { addFiles(this.files); this.value = ''; };
  $('#bsFiles').onchange = function () { addFiles(this.files); this.value = ''; };
  $('#bsTarget').addEventListener('input', function () { render(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); });
  $('#bsFilter').addEventListener('input', function () { render(); });
  $('#bsClear').onclick = function () { files = []; render(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#bsDlCsv').onclick = function () {
    if (!files.length) { GK.toast('还没有导入文件', 'err'); return; }
    var rows = [['path', 'ext', 'category', 'bytes']]; files.slice().sort(function (a, b) { return b.size - a.size; }).forEach(function (f) { rows.push([f.path, f.ext, f.cat.name, f.size]); });
    GK.download('build-size.csv', '\uFEFF' + GK.csvEncode(rows), 'text/csv;charset=utf-8');
  };
  $('#bsDlJson').onclick = function () {
    if (!files.length) { GK.toast('还没有导入文件', 'err'); return; }
    var total = files.reduce(function (s, f) { return s + f.size; }, 0);
    GK.download('build-size.json', JSON.stringify({ targetBytes: (parseFloat($('#bsTarget').value) || 30) * 1024 * 1024, totalBytes: total, fileCount: files.length, files: files.slice().sort(function (a, b) { return b.size - a.size; }).map(function (f) { return { path: f.path, ext: f.ext, category: f.cat.name, bytes: f.size }; }) }, null, 2), 'application/json;charset=utf-8');
  };
  render();
});