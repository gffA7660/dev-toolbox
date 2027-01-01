/* 字符统计 v2：权重规则、标点/空格/富文本标签不计、每行字数×行数分页检查、敏感词检查、多语言长度对照、导出统计 */
GK.registerTool('char-count', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid l">
    <div class="tpanel">
      <div class="tpanel-h">文案输入 <small>INPUT</small><span class="ph-r"><button class="btn sm ghost" id="sample">载入示例</button><button class="btn sm ghost" id="clear">清空</button><button class="btn sm ghost" id="cp">复制</button></span></div>
      <div class="tpanel-b">
        <textarea id="text" style="min-height:300px" spellcheck="false" placeholder="粘贴或输入需要统计的文案…"></textarea>
        <div class="tpanel" style="margin-top:12px;box-shadow:none">
          <div class="tpanel-b tight" style="display:flex;flex-direction:column;gap:10px">
            <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
              <label class="f" style="margin:0;flex:1.4;min-width:200px"><span>字数计算规则</span>
                <select id="weightMode">
                  <option value="cn1">游戏文案有效字数：中文 1，英文/数字 0.5，标点 1，空格 0.5</option>
                  <option value="char">所有字符都算 1（含标点空格，按字符数）</option>
                  <option value="byte">按 UTF-8 字节数（中文 3 字节，英文 1 字节）</option>
                  <option value="custom">自定义权重（在下方填写每类字符的权重）</option>
                </select></label>
              <label class="f" style="max-width:170px;margin:0"><span>对话字数上限</span><input type="number" id="limit" value="40" min="1" step="1"></label>
              <label class="f" style="max-width:150px;margin:0"><span>每行最多字数 <em>0 不限</em></span><input type="number" id="charsPerLine" value="0" min="0" step="1"></label>
              <label class="f" style="max-width:150px;margin:0"><span>每页最多行数 <em>0 不限</em></span><input type="number" id="maxLines" value="0" min="0" step="1"></label>
            </div>
            <div id="customWeights" style="display:none" class="rowf">
              <label class="f" style="margin:0"><span>中文权重</span><input type="number" id="wCn" value="1" step="0.1" min="0"></label>
              <label class="f" style="margin:0"><span>英文权重</span><input type="number" id="wEn" value="0.5" step="0.1" min="0"></label>
              <label class="f" style="margin:0"><span>数字权重</span><input type="number" id="wNum" value="0.5" step="0.1" min="0"></label>
              <label class="f" style="margin:0"><span>标点权重</span><input type="number" id="wPunc" value="1" step="0.1" min="0"></label>
              <label class="f" style="margin:0"><span>空格权重</span><input type="number" id="wSpace" value="0.5" step="0.1" min="0"></label>
            </div>
            <div class="rowf" style="gap:14px">
              <label class="chk"><input type="checkbox" id="exPunc"> 标点符号不计入</label>
              <label class="chk"><input type="checkbox" id="exSpace"> 空格 / Tab 不计入</label>
              <label class="chk"><input type="checkbox" id="stripTags" checked> 忽略富文本标签 <span style="font-weight:400;color:var(--dim)">如 [color=red]…[/color]</span></label>
              <label class="chk"><input type="checkbox" id="exNewline" checked> 换行不计入</label>
            </div>
          </div>
        </div>
        <div class="rowf" style="margin-top:10px;align-items:center">
          <div class="f" style="flex:1;margin:0"><span>上限使用情况</span>
            <div style="height:8px;border-radius:99px;background:var(--field2);border:1px solid var(--line);overflow:hidden"><div id="bar" style="height:100%;width:0;background:var(--green);transition:width .15s"></div></div>
          </div>
        </div>
        <div class="hint" id="limitHint" style="margin-top:6px"></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">统计结果 <small>STATISTICS</small><span class="ph-r"><span class="pill" id="readPill">预计朗读 —</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="sValid">0</b><span>有效字数（按当前规则）</span></div>
            <div class="stat"><b id="sAll">0</b><span>总字符数（含换行）</span></div>
            <div class="stat"><b id="sCn">0</b><span>中文汉字</span></div>
            <div class="stat"><b id="sEn">0</b><span>英文字母</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="sNum">0</b><span>数字</span></div>
            <div class="stat"><b id="sPunc">0</b><span>标点符号</span></div>
            <div class="stat"><b id="sSpace">0</b><span>空格 / Tab</span></div>
            <div class="stat"><b id="sLines">0</b><span>行数</span></div>
            <div class="stat"><b id="sBytes">0 B</b><span>UTF-8 字节</span></div>
          </div>
          <div class="tnote" id="statusNote" style="margin-top:10px"></div>
          <div id="pageInfo" class="hint" style="margin-top:8px"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">禁用词 / 敏感词检查 <small>FORBIDDEN WORDS</small><span class="ph-r"><span class="pill" id="sensitivePill">未设置</span></span></div>
        <div class="tpanel-b">
          <textarea id="badWords" class="code" style="min-height:54px" spellcheck="false" placeholder="每行一个禁用词（也可用逗号分隔），例如：&#10;最&#10;第一&#10;绝对"></textarea>
          <div id="sensitiveBox" style="margin-top:8px;font-size:12px;line-height:1.8"></div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">每行统计 <small>PER LINE</small><span class="ph-r"><button class="btn xs ghost" id="expCsv">导出 CSV</button><button class="btn xs ghost" id="expTxt">导出 TXT</button><button class="btn xs ghost" id="expJson">导出 JSON</button><span class="pill" id="lineMeta">0 行</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:260px;border:none;border-radius:0"><table class="tbl" id="lineTbl"></table></div></div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">多语言长度对照 <small>LOCALIZATION LENGTH</small><span class="ph-r"><span class="pill">按常见本地化膨胀系数估算</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:230px;border:none;border-radius:0"><table class="tbl" id="langTbl"></table></div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = '欢迎来到星原大陆，冒险者！\n前方的森林里藏着暗影狼，夜晚它们会变得更危险。\n记得先找村长领取【新手木剑】，再出发也不迟。\nTips: 按 F 键可以快速打开背包。';
  var SAMPLE_TAG = '系统：[color=red]背包已满！[/color] 请先清理物品。\n获得 [color=#FFD166]星原币 ×100[/color]，[b]装备强化成功[/b]！';
  var RE_CN = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/, RE_EN = /[A-Za-z]/, RE_NUM = /[0-9０-９]/;
  var TAG_RE = /\[\/?[A-Za-z][^\]\r\n]*\]|<\/?[A-Za-z][^>\r\n]*>|\{\/?[A-Za-z_][^{}\r\n]*\}/g;
  function isPunc(ch) { try { return /\p{P}/u.test(ch); } catch (e) { return /[!-\/:-@\[-`{-~，。！？、；：“”‘’（）《》【】…—·]/.test(ch); } }
  function weights() {
    var m = $('#weightMode').value;
    if (m === 'cn1') return { cn: 1, en: 0.5, num: 0.5, punc: 1, space: 0.5, mode: 'cn1' };
    if (m === 'char') return { cn: 1, en: 1, num: 1, punc: 1, space: 1, mode: 'char' };
    if (m === 'byte') return { cn: 1, en: 1, num: 1, punc: 1, space: 1, mode: 'byte' };
    var f = function (id, d) { var v = parseFloat($(id).value); return isFinite(v) && v >= 0 ? v : d; };
    return { cn: f('#wCn', 1), en: f('#wEn', 0.5), num: f('#wNum', 0.5), punc: f('#wPunc', 1), space: f('#wSpace', 0.5), mode: 'custom' };
  }
  function stripTags(text) {
    if (!$('#stripTags').checked) return { text: text, removed: 0, tags: [] };
    var tags = [];
    var out = text.replace(TAG_RE, function (m) { tags.push(m); return ''; });
    return { text: out, removed: tags.length, tags: tags };
  }
  function classify(ch) {
    if (ch === '\n' || ch === '\r') return 'nl';
    if (/\s/.test(ch)) return 'space';
    if (RE_CN.test(ch)) return 'cn';
    if (RE_EN.test(ch)) return 'en';
    if (RE_NUM.test(ch)) return 'num';
    if (isPunc(ch)) return 'punc';
    return 'punc';
  }
  function countLine(str, w, opts) {
    var arr = Array.from(str), cn = 0, en = 0, num = 0, punc = 0, space = 0, nl = 0, valid = 0;
    arr.forEach(function (ch) {
      var k = classify(ch);
      if (k === 'nl') { nl++; return; }
      if (k === 'cn') cn++; else if (k === 'en') en++; else if (k === 'num') num++; else if (k === 'space') space++; else punc++;
      if (k === 'space' && opts.exSpace) return;
      if (k === 'punc' && opts.exPunc) return;
      if (w.mode === 'byte') { valid += new TextEncoder().encode(ch).length; return; }
      if (w.mode === 'char') { valid += 1; return; }
      valid += w[k];
    });
    return { all: arr.length, nl: nl, cn: cn, en: en, num: num, punc: punc, space: space, valid: valid };
  }
  function fmtW(v) { return Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(1); }
  function round2(v) { return Math.round(v * 100) / 100; }

  var lastSummary = null, lastLines = [], lastHits = [];
  function calc() {
    var raw = $('#text').value;
    var stripped = stripTags(raw);
    var text = stripped.text;
    var w = weights(), opts = { exPunc: $('#exPunc').checked, exSpace: $('#exSpace').checked };
    var limit = Math.max(1, Math.floor(parseFloat($('#limit').value) || 40));
    var perLine = Math.max(0, Math.floor(parseFloat($('#charsPerLine').value) || 0));
    var maxLines = Math.max(0, Math.floor(parseFloat($('#maxLines').value) || 0));
    var lines = text === '' ? [] : text.split(/\r?\n/);
    var rawLines = raw === '' ? [] : raw.split(/\r?\n/);
    // 总计
    var total = countLine(text, w, opts);
    var valid = opts ? total.valid : total.valid;
    if (!$('#exNewline').checked) valid += total.nl; // 换行默认不计；取消勾选时按 1 计
    // 富文本标签本身不计入（已剥离）；标签数单独显示
    $('#sValid').textContent = fmtW(round2(valid)); $('#sAll').textContent = Array.from(raw).length;
    $('#sCn').textContent = total.cn; $('#sEn').textContent = total.en; $('#sNum').textContent = total.num; $('#sPunc').textContent = total.punc;
    $('#sSpace').textContent = total.space; $('#sLines').textContent = lines.length; $('#sBytes').textContent = GK.bytes(new TextEncoder().encode(raw).length);
    var pct = Math.min(100, valid / limit * 100);
    var bar = $('#bar'); bar.style.width = pct + '%';
    var over = valid > limit + 1e-9, remain = limit - valid;
    bar.style.background = over ? 'var(--red)' : (valid / limit > 0.85 ? 'var(--accent)' : 'var(--green)');
    // 每行统计
    lastLines = lines.map(function (line, i) {
      var lc = countLine(line, w, opts);
      var lv = lc.valid + (lc.nl && !$('#exNewline').checked ? lc.nl : 0);
      return { no: i + 1, raw: rawLines[i] !== undefined ? rawLines[i] : line, text: line, len: lv, cn: lc.cn, en: lc.en, num: lc.num, punc: lc.punc, space: lc.space, all: lc.all };
    });
    var lineOver = perLine > 0 ? lastLines.filter(function (l) { return l.len > perLine + 1e-9; }) : [];
    var pages = 0;
    if (maxLines > 0 && lastLines.length) pages = Math.ceil(lastLines.length / maxLines);
    // 状态
    var issues = [];
    if (over) issues.push('超出对话字数上限 ' + fmtW(round2(valid - limit)) + ' 字');
    if (lineOver.length) issues.push('有 ' + lineOver.length + ' 行超过每行 ' + perLine + ' 字（第 ' + lineOver.slice(0, 6).map(function (l) { return l.no; }).join('、') + (lineOver.length > 6 ? '…' : '') + ' 行）');
    if (stripped.removed) { }
    var note = $('#statusNote');
    if (issues.length) {
      note.className = 'tnote err';
      note.innerHTML = '<b>检查未通过：</b>' + issues.join('；') + '。' +
        (over ? '当前有效字数 ' + fmtW(round2(valid)) + ' / ' + limit + '。' : '') +
        (lineOver.length ? '最长一行 ' + fmtW(Math.max.apply(null, lastLines.map(function (l) { return l.len; }))) + ' 字。' : '');
    } else {
      note.className = 'tnote ok';
      note.innerHTML = '<b>检查通过：</b>有效字数 ' + fmtW(round2(valid)) + ' / ' + limit + '，余量 ' + fmtW(round2(remain)) + ' 字' +
        (perLine > 0 ? '；每行均不超过 ' + perLine + ' 字' : '') + '。';
    }
    $('#limitHint').innerHTML = over
      ? '已超出上限 <b style="color:var(--red)">' + fmtW(round2(valid - limit)) + '</b> 字，建议删减或拆分为多段对话。'
      : '当前有效字数 <b>' + fmtW(round2(valid)) + '</b> / ' + limit + '，还可写 <b>' + fmtW(round2(remain)) + '</b> 字。' +
      (stripped.removed ? '（已忽略 ' + stripped.removed + ' 个富文本标签）' : '');
    var pageBits = [];
    if (perLine > 0) pageBits.push('每行上限 ' + perLine + ' 字：' + (lineOver.length ? '<span style="color:var(--red)">' + lineOver.length + ' 行超限</span>' : '<span style="color:var(--green)">全部通过</span>'));
    if (maxLines > 0) pageBits.push('每页 ' + maxLines + ' 行：共 <b>' + pages + '</b> 页' + (perLine > 0 && lineOver.length ? '（有超宽行需先处理）' : '') + '（' + lastLines.length + ' 行）');
    if (perLine > 0 && maxLines > 0) pageBits.push('每页容量约 ' + fmtW(perLine * maxLines) + ' 字');
    if (stripped.removed) pageBits.push('已忽略富文本标签 ' + stripped.removed + ' 个（' + stripped.tags.slice(0, 4).map(function (t) { return GK.esc(t); }).join(' ') + (stripped.removed > 4 ? ' …' : '') + '）');
    $('#pageInfo').innerHTML = pageBits.join(' · ');
    // 朗读预估（按当前规则：中文每小时约 240 字、英文按词）
    var sec = Math.round(total.cn / 4 + total.en / 12 + total.num / 5);
    $('#readPill').textContent = '预计朗读 ' + (sec < 60 ? sec + ' 秒' : Math.floor(sec / 60) + ' 分 ' + (sec % 60) + ' 秒');
    // 每行表格
    var h = '<thead><tr><th>行</th><th class="num">有效字数</th><th class="num">字符数</th><th class="num">中文</th><th class="num">英文</th><th class="num">数字</th><th>内容预览</th></tr></thead><tbody>';
    if (!lastLines.length) h += '<tr><td colspan="7" class="muted" style="padding:14px">还没有输入文本</td></tr>';
    else lastLines.forEach(function (l) {
      var isOver = l.len > limit + 1e-9, rowOver = perLine > 0 && l.len > perLine + 1e-9;
      var preview = l.text.length > 30 ? l.text.slice(0, 30) + '…' : l.text;
      h += '<tr' + ((isOver || rowOver) ? ' style="background:var(--red-s)"' : '') + '><td class="num">' + l.no + '</td><td class="num">' + fmtW(round2(l.len)) +
        (rowOver ? ' <span class="pill bad">超每行 ' + perLine + '</span>' : (isOver ? ' <span class="pill bad">超限</span>' : '')) + '</td><td class="num">' + l.all + '</td><td class="num">' + l.cn + '</td><td class="num">' + l.en + '</td><td class="num">' + l.num + '</td><td>' + (preview ? GK.esc(preview) : '<span class="muted">（空行）</span>') + '</td></tr>';
    });
    h += '</tbody>';
    $('#lineTbl').innerHTML = h;
    $('#lineMeta').textContent = lastLines.length + ' 行';
    // 禁用词
    var badRaw = $('#badWords').value.trim();
    var bads = badRaw ? badRaw.split(/[\r\n,，;；]+/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
    lastHits = [];
    if (bads.length) {
      bads.forEach(function (word) {
        var lw = word.toLowerCase(), tl = text.toLowerCase(), from = 0, idx, hits = [], cnt = 0;
        while ((idx = tl.indexOf(lw, from)) !== -1) {
          cnt++; if (hits.length < 20) hits.push(idx);
          from = idx + Math.max(1, lw.length);
        }
        if (cnt) {
          // 所在行
          var lineNos = {}; hits.forEach(function (pos) { var ln = text.slice(0, pos).split('\n').length; lineNos[ln] = 1; });
          lastHits.push({ word: word, count: cnt, lines: Object.keys(lineNos).map(Number) });
        }
      });
    }
    var sp = $('#sensitivePill'), sb = $('#sensitiveBox');
    if (!bads.length) { sp.className = 'pill'; sp.textContent = '未设置'; sb.innerHTML = '<span class="muted" style="font-size:12px">在上方填写禁用词后会自动检查出现次数和所在行。</span>'; }
    else if (!lastHits.length) { sp.className = 'pill good'; sp.textContent = '未发现禁用词'; sb.innerHTML = '<span style="color:var(--green);font-size:12px">检查了 ' + bads.length + ' 个禁用词，未在文案中发现。</span>'; }
    else {
      sp.className = 'pill bad'; sp.textContent = '发现 ' + lastHits.length + ' 个禁用词 · 共 ' + lastHits.reduce(function (a, x) { return a + x.count; }, 0) + ' 处';
      sb.innerHTML = lastHits.map(function (x) {
        return '<div style="display:flex;gap:8px;align-items:center;padding:3px 0;border-bottom:1px dashed var(--line)"><span class="pill bad">' + GK.esc(x.word) + '</span><span>出现 <b>' + x.count + '</b> 次</span><span class="muted">第 ' + x.lines.join('、') + ' 行</span></div>';
      }).join('');
    }
    // 多语言对照（基于中文字符与英文词数估算）
    var cn = total.cn, en = total.en, num = total.num;
    var enWords = (text.match(/[A-Za-z]+/g) || []).length;
    var baseZh = cn + Math.ceil(en / 2) + Math.ceil(num / 2);
    var langs = [
      { name: '简体中文', code: 'zh-CN', est: Math.round(valid), note: '当前文案本身（按当前字数规则）' },
      { name: '繁体中文', code: 'zh-TW', est: Math.round(cn + en * 0.55 + num * 0.6), note: '字数与简体基本一致，字形变宽约 0~5%' },
      { name: 'English', code: 'en-US', est: Math.round(baseZh * 1.85 + enWords * 1.2), note: '常见膨胀系数 ≈ 中文的 1.7 ~ 2.0 倍（按字符）' },
      { name: '日本語', code: 'ja-JP', est: Math.round(baseZh * 1.15 + 2), note: '汉字 + 假名混排，通常比中文长 10% ~ 20%' },
      { name: '한국어', code: 'ko-KR', est: Math.round(baseZh * 0.95 + 2), note: '韩文音节字宽度与中文接近，约 0.9 ~ 1.1 倍' },
      { name: 'Deutsch / Français / Español', code: 'de/fr/es', est: Math.round(baseZh * 1.55), note: '欧洲语言通常膨胀 1.4 ~ 1.7 倍' },
      { name: 'Русский / العربية（参考）', code: 'ru/ar', est: Math.round(baseZh * 1.3), note: '西里尔/阿拉伯文约 1.2 ~ 1.4 倍' }
    ];
    var lh = '<thead><tr><th>语言</th><th class="num">预计有效字数</th><th class="num">对比当前规则</th><th>是否超限（上限 ' + limit + '）</th><th>说明</th></tr></thead><tbody>';
    langs.forEach(function (l) {
      var ov = l.est > limit;
      lh += '<tr' + (ov ? ' style="background:var(--red-s)"' : '') + '><td><b>' + l.name + '</b> <span class="muted" style="font-size:10.5px">' + l.code + '</span></td><td class="num">' + l.est + '</td><td class="num">' + (l.est / limit * 100).toFixed(0) + '%</td><td>' + (ov ? '<span class="pill bad">预计超限</span>' : '<span class="pill good">可容纳</span>') + '</td><td class="muted" style="font-size:11.5px">' + l.note + '</td></tr>';
    });
    lh += '</tbody>';
    $('#langTbl').innerHTML = lh;

    lastSummary = {
      rawLength: Array.from(raw).length, bytes: new TextEncoder().encode(raw).length,
      weightRule: w.mode, weights: w, excludePunctuation: opts.exPunc, excludeSpace: opts.exSpace,
      tagsRemoved: stripped.removed, valid: round2(valid), total, limit, charsPerLine: perLine, maxLines, pages,
      overLimit: over, overBy: over ? round2(valid - limit) : 0, lineOver: lineOver.map(function (l) { return l.no; }),
      forbidden: lastHits, languages: langs
    };
  }
  root.addEventListener('input', function (e) { if (['text', 'limit', 'charsPerLine', 'maxLines', 'badWords', 'wCn', 'wEn', 'wNum', 'wPunc', 'wSpace', 'weightMode'].indexOf(e.target.id) >= 0) { if (e.target.id === 'weightMode') $('#customWeights').style.display = e.target.value === 'custom' ? 'flex' : 'none'; calc(); } });
  root.addEventListener('change', function (e) { if (e.target.type === 'checkbox' || e.target.id === 'weightMode') { if (e.target.id === 'weightMode') $('#customWeights').style.display = e.target.value === 'custom' ? 'flex' : 'none'; calc(); } });
  $('#sample').onclick = function () { $('#text').value = SAMPLE; calc(); };
  $('#clear').onclick = function () { $('#text').value = ''; calc(); };
  $('#cp').onclick = function () { if (!$('#text').value) { GK.toast('没有可复制的文本', 'err'); return; } GK.copy($('#text').value); };
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  $('#expCsv').onclick = function () {
    if (!lastLines.length) { GK.toast('没有可导出的统计', 'err'); return; }
    var rows = [['line', 'valid', 'chars', 'chinese', 'english', 'number', 'punctuation', 'space', 'over_limit', 'text']];
    lastLines.forEach(function (l) { rows.push([l.no, round2(l.len), l.all, l.cn, l.en, l.num, l.punc, l.space, l.len > lastSummary.limit ? 1 : 0, l.raw]); });
    GK.download('char-stats.csv', '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
  };
  $('#expJson').onclick = function () {
    if (!lastSummary) { GK.toast('没有可导出的统计', 'err'); return; }
    var data = Object.assign({}, lastSummary, { lines: lastLines, generatedAt: new Date().toISOString() });
    GK.download('char-stats.json', JSON.stringify(data, null, 2), 'application/json');
  };
  $('#expTxt').onclick = function () {
    if (!lastSummary) { GK.toast('没有可导出的统计', 'err'); return; }
    var s = lastSummary, lines = [];
    lines.push('Dev Toolbox 字符统计报告');
    lines.push('生成时间：' + new Date().toLocaleString());
    lines.push('字数规则：' + s.weightRule + '；有效字数：' + s.valid + ' / 上限 ' + s.limit + (s.overLimit ? '（超出 ' + s.overBy + '）' : '（余量 ' + round2(s.limit - s.valid) + '）'));
    lines.push('总字符数：' + s.rawLength + '；UTF-8 字节：' + s.bytes + '；中文 ' + s.total.cn + '；英文 ' + s.total.en + '；数字 ' + s.total.num + '；标点 ' + s.total.punc + '；空格 ' + s.total.space + '；行数 ' + lastLines.length);
    if (s.tagsRemoved) lines.push('已忽略富文本标签：' + s.tagsRemoved + ' 个');
    if (s.charsPerLine) lines.push('每行字数上限：' + s.charsPerLine + (s.lineOver.length ? '，超限行：' + s.lineOver.join(',') : '，全部通过'));
    if (s.maxLines) lines.push('每页行数：' + s.maxLines + '，共 ' + s.pages + ' 页');
    if (s.forbidden.length) lines.push('禁用词：' + s.forbidden.map(function (x) { return x.word + ' ×' + x.count + '（第 ' + x.lines.join('、') + ' 行）'; }).join('；'));
    lines.push('');
    lines.push('每行统计：');
    lastLines.forEach(function (l) { lines.push('#' + l.no + ' 有效 ' + round2(l.len) + ' 字符 ' + l.all + ' 中文 ' + l.cn + ' 英文 ' + l.en + ' | ' + l.text); });
    lines.push('');
    lines.push('多语言长度对照（估算）：');
    s.languages.forEach(function (l) { lines.push(l.name + '：约 ' + l.est + ' 字' + (l.est > s.limit ? '（预计超限）' : '')); });
    GK.download('char-stats.txt', lines.join('\r\n') + '\r\n', 'text/plain;charset=utf-8');
  };
  $('#text').value = '';
  calc();
});