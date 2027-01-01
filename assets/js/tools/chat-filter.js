/* 敏感词 / 聊天过滤测试器：繁简 / 全半角 / 分隔符 / 拼音首字母变体、白名单、词库导出、耗时测试 */
GK.registerTool('chat-filter', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var hits = [], lastMs = 0;
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">词库 <small>WORD LIST · 每行“词|别名1,别名2”</small><span class="ph-r"><label class="btn sm ghost" style="height:25px">导入词库<input type="file" id="cfImport" accept=".txt,.csv,.json" hidden></label></span></div>
        <div class="tpanel-b">
          <textarea id="cfWords" class="mono" rows="9" placeholder="傻逼|sb,sha bi&#10;滚蛋|gd&#10;骗子" spellcheck="false"></textarea>
          <div class="rowf" style="margin-top:8px">
            <label class="chk" style="margin:0"><input type="checkbox" id="cfStrip" checked> 识别全角 / 繁简 / 空格符号变体</label>
            <label class="chk" style="margin:0"><input type="checkbox" id="cfPinyin" checked> 识别拼音首字母变体</label>
            <span style="flex:1"></span>
            <button class="btn sm ghost" id="cfWordsSample">载入示例</button>
            <button class="btn sm ghost" id="cfClear">清空</button>
          </div>
          <div class="hint" id="cfStats" style="margin-top:8px">词库为空。点“载入示例”看完整效果。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">白名单（避免误杀） <small>WHITELIST · 每行一个或逗号分隔</small></div>
        <div class="tpanel-b"><textarea id="cfWhite" class="mono" rows="4" placeholder="上班&#10;鼠标&#10;删除" spellcheck="false"></textarea>
          <div class="hint" style="margin-top:6px">白名单词在原文中会整段遮盖，不参与原词与拼音首字母命中判断。例如“上班”可避免被首字母 sb 误伤。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出与耗时 <small>EXPORT · BENCHMARK</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end">
            <button class="btn sm primary" id="cfExport">导出程序用词库 JSON</button>
            <label class="f" style="max-width:120px"><span>测速次数</span><input type="number" id="cfBenchN" min="1" max="5000" step="10" value="200"></label>
            <button class="btn sm" id="cfBench">测试匹配耗时</button>
          </div>
          <div class="out" id="cfBenchOut" style="margin-top:8px;min-height:42px">导出 JSON 包含原词、别名、归一化形式与拼音首字母；耗时测试在当前文本上重复运行 N 次。</div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">测试聊天文本 <small>CHAT TEXT</small><span class="ph-r"><span class="pill acc" id="cfPill">等待输入</span><button class="btn sm primary" id="cfRun">测试</button></span></div>
        <div class="tpanel-b">
          <textarea id="cfText" rows="6" placeholder="粘贴一段聊天内容，实时检测命中与变体…" spellcheck="false"></textarea>
          <div class="hint" style="margin-top:6px">绿色 / 红色高亮表示命中片段；右侧表格列出位置、原文、命中词和变体类型。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">命中高亮 <small>HIGHLIGHT</small><span class="ph-r"><span class="pill" id="cfCount">未命中</span></span></div>
        <div class="tpanel-b"><div id="cfHighlight" style="font-size:13px;line-height:1.85;white-space:pre-wrap;word-break:break-word;min-height:54px"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">命中列表 <small>MATCHES</small></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:260px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>#</th><th>行:列</th><th>原文片段</th><th>命中词</th><th>类型</th></tr></thead><tbody id="cfHitsBody"><tr><td colspan="5" style="color:var(--dim)">还没有测试</td></tr></tbody></table></div></div>
      </div>
    </div>
  </div>`;
  var TRAD = {};
  (function () {
    var pairs = '萬万與与專業东東絲丝丟丢兩两嚴严喪丧個个豐丰臨临為为麗丽舉举麼么義义烏乌樂乐喬乔習习鄉乡書书買买亂乱爭争於于虧亏雲云亞亚產产親亲億亿僅仅從从倉仓儀仪們们價价眾众優优會会偉伟傳传傷伤倫伦偽伪體体餘余傭佣俠侠侶侣偵侦側侧僑侨倆俩儉俭債债傾倾償偿兒儿兌兑黨党蘭兰關关興兴茲兹養养獸兽內内岡冈冊册寫写軍军農农馮冯沖冲決决況况凍冻淨净涼凉減减湊凑幾几鳳凤憑凭凱凯擊击劃划劉刘則则剛刚創创刪删別别劍剑剝剥劇剧勸劝辦办務务動动勵励勁劲勞劳勢势勳勋匯汇區区醫医華华協协單单賣卖盧卢衛卫卻却廠厂廳厅歷历厲厉壓压厭厌廂厢廈厦廚厨縣县參参雙双發发變变敘叙疊叠葉叶號号嘆叹嚇吓後后嗎吗噸吨聽听啟启吳吴嘔呕員员喚唤嘆叹嘰叽囂嚣團团園园圍围圖图圓圆聖圣場场塊块堅坚壞坏墳坟墜坠壩坝墊垫墮堕牆墙壯壮壽寿夥伙夠够夢梦頭头夾夹奪夺奮奋獎奖奧奥婦妇媽妈娛娱婁娄婦妇孫孙學学寧宁寶宝實实審审寫写寬宽寵宠將将專专尋寻對对導导層层歲岁島岛嶺岭嶽岳巒峦巔巅幣币帥帅師师帳帐帶带幫帮幹干幾几廣广莊庄慶庆廬庐庫库應应廟庙廢废開开異异棄弃張张強强歸归當当錄录彥彦徹彻徑径從从復复徵征德德憶忆懷怀態态憐怜總总惡恶惱恼悅悦懸悬懼惧慘惨懲惩懶懒戲戏戰战戶户拋抛擇择擔担據据擬拟擴扩擺摆擾扰攜携攝摄斂敛斃毙斕斓時时晉晋晝昼暈晕暉晖暢畅暫暂曉晓曆历書书會会東东條条來来楊杨極极構构槍枪標标樣样樹树橋桥機机橫横檔档檢检權权歡欢歐欧歲岁殘残殺杀殼壳毀毁畢毕氣气漢汉湯汤溝沟滅灭滾滚漲涨滄沧澤泽潔洁灑洒濁浊濃浓濕湿燈灯燒烧營营爺爷爾尔牆墙牘牍牽牵犧牺狀状猶犹獨独獄狱獎奖獵猎獸兽獻献現现環环電电畫画暢畅當当療疗發发盡尽監监盤盘盧卢積积穩稳窮穷竊窃競竞筆笔築筑節节範范簽签簡简籃篮籌筹類类紅红約约級级紀纪純纯紙纸納纳紛纷組组細细終终給给絕绝絡络統统絲丝綁绑經经綜综維维綱纲網网緊紧線线練练組组編编緩缓縮缩總总績绩織织繳缴繼继續续蘭兰聲声職职聯联聽听肅肃腸肠膚肤腫肿膽胆臉脸臨临與与舉举艙舱藝艺節节華华萬万葉叶蓋盖藍蓝藥药處处號号蟲虫衝冲補补裝装裡里製制複复褲裤襲袭見见規规視视覽览覺觉親亲觀观計计訂订認认討讨讓让訓训議议訊讯記记講讲訪访許许證证評评識识詞词譯译試试詩诗誠诚話话誕诞該该詳详語语誤误說说請请諸诸諾诺讀读課课調调談谈謀谋謝谢謹谨譜谱警警護护譽誉變变貝贝貞贞負负財财貢贡貧贫貨货販贩貪贪貫贯責责貴贵買买貸贷費费貼贴貿贸賀贺資资賈贾賓宾賜赐賞赏賠赔賢贤賣卖質质賬账賭赌賴赖購购賽赛贊赞贈赠贏赢趙赵趕赶趨趋跡迹踐践蹤踪車车軌轨軍军軟软較较載载輔辅輕轻輛辆輝辉輩辈輪轮輸输轉转轟轰農农邊边遼辽達达遷迁過过邁迈還还這这進进遠远違违連连遲迟適适選选遺遗郵邮鄉乡鄰邻鄭郑釋释裡里醬酱門门閃闪閉闭問问閒闲間间閣阁閱阅闆板闡阐隊队陽阳陰阴陣阵階阶際际險险隨随隱隐難难雜杂雞鸡離离電电霧雾靈灵靜静響响頁页頂顶項项順顺須须預预頑顽頓顿頗颇領领頭头頰颊頸颈頻频顆颗題题額额顏颜願愿類类顧顾顯显風风颯飒飄飘飛飞飢饥飯饭飲饮飾饰飽饱養养餐餐餘余館馆饅馒馬马馳驰驅驱駁驳駐驻駕驾駛驶駝驼罵骂駱骆騎骑騙骗騷骚驅驱驕骄驗验驚惊體体高高兴兴髮发鬥斗鬧闹魚鱼魯鲁鮮鲜鳥鸟鳴鸣鴨鸭鵝鹅鷹鹰鹽盐麥麦黃黄點点齊齐齒齿龍龙龜龟';
    for (var i = 0; i + 1 < pairs.length; i += 2) TRAD[pairs[i]] = pairs[i + 1];
  })();
  var BOUNDS = [['阿', 'a'], ['八', 'b'], ['擦', 'c'], ['搭', 'd'], ['蛾', 'e'], ['发', 'f'], ['噶', 'g'], ['哈', 'h'], ['击', 'j'], ['喀', 'k'], ['垃', 'l'], ['妈', 'm'], ['拿', 'n'], ['哦', 'o'], ['啪', 'p'], ['期', 'q'], ['然', 'r'], ['撒', 's'], ['他', 't'], ['挖', 'w'], ['昔', 'x'], ['压', 'y'], ['匝', 'z']];
  var coll = null;
  try { coll = new Intl.Collator('zh-CN-u-co-pinyin'); } catch (e) {}
  if (coll) BOUNDS.sort(function (a, b) { return coll.compare(a[0], b[0]); });
  function pinyinInitial(ch) {
    if (/[a-zA-Z0-9]/.test(ch)) return ch.toLowerCase();
    if (!/[\u3400-\u9fff]/.test(ch) || !coll) return '';
    var k = '';
    for (var i = 0; i < BOUNDS.length; i++) { if (coll.compare(ch, BOUNDS[i][0]) >= 0) k = BOUNDS[i][1]; else break; }
    return k;
  }
  function isStripChar(c) { return /[\s\u3000~`!@#$%^&*()\-_=+\[\]{}\\|;:'",.<>/?·…—，。！？、；：“”‘’（）【】《》〈〉「」『』～￥]/.test(c); }
  function normChar(c) {
    var code = c.charCodeAt(0);
    if (code >= 0xFF01 && code <= 0xFF5E) c = String.fromCharCode(code - 0xFEE0);
    else if (code === 0x3000) c = ' ';
    if (TRAD[c]) c = TRAD[c];
    return c.toLowerCase();
  }
  function normalizeMap(text, strip) {
    var out = '', map = [], src = String(text || '');
    for (var i = 0; i < src.length; i++) {
      var c = src[i], n = normChar(c);
      if (strip && isStripChar(n)) continue;
      out += n; map.push(i);
    }
    return { s: out, map: map };
  }
  function initialMap(text, strip) {
    var out = '', map = [], src = String(text || '');
    for (var i = 0; i < src.length; i++) {
      var c = src[i], n = normChar(c);
      if (strip && isStripChar(n)) continue;
      var ini = pinyinInitial(n);
      if (ini) { out += ini; map.push(i); }
      else if (!strip) { out += n; map.push(i); }
    }
    return { s: out, map: map };
  }
  function mask(s, masks) {
    if (!masks.length) return s;
    var arr = s.split('');
    masks.forEach(function (m) { if (!m) return; var idx = 0; while ((idx = s.indexOf(m, idx)) >= 0) { for (var k = idx; k < idx + m.length; k++) arr[k] = '\u0000'; idx += 1; } });
    return arr.join('');
  }
  function parseWordlist(txt) {
    var out = [];
    String(txt || '').split(/\r?\n/).forEach(function (line, li) {
      line = line.trim(); if (!line || line.charAt(0) === '#') return;
      var parts = line.indexOf('|') >= 0 ? line.split('|') : line.split(/[,\t]/);
      var word = (parts[0] || '').trim(); if (!word) return;
      var aliases = [];
      for (var i = 1; i < parts.length; i++) (parts[i] || '').split(/[，,、;；]/).forEach(function (a) { a = a.trim(); if (a) aliases.push(a); });
      var nw = normalizeMap(word, true).s, ini = initialMap(word, true).s;
      out.push({ word: word, aliases: aliases, norm: nw, initials: ini.length >= 2 && /[\u3400-\u9fff]/.test(word) ? ini : '', line: li + 1 });
    });
    return out;
  }
  function parseWhitelist(txt) { return String(txt || '').split(/[\r\n,，、;；]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function findHits(text, entries, whitelist, opts) {
    var res = [];
    var wlNorm = whitelist.map(function (w) { return normalizeMap(w, opts.strip).s; }).filter(Boolean);
    var norm = normalizeMap(text, opts.strip), maskedNorm = mask(norm.s, wlNorm);
    // 记录白名单在归一化原文中的区间，供拼音首字母命中排除误杀
    var wlSpans = [];
    wlNorm.forEach(function (w) {
      var idx = 0; while ((idx = norm.s.indexOf(w, idx)) >= 0) { wlSpans.push([norm.map[idx], norm.map[idx + w.length - 1] + 1]); idx += Math.max(1, w.length); }
    });
    function inWl(st, en) { for (var i = 0; i < wlSpans.length; i++) if (st < wlSpans[i][1] && en > wlSpans[i][0]) return true; return false; }
    var lines = String(text).split('\n'), lineStarts = [0]; for (var li = 0; li < lines.length; li++) lineStarts.push(lineStarts[li] + lines[li].length + 1);
    function addHit(nidx, len, entry, variantType) {
      var s = norm.map[nidx], e = norm.map[nidx + len - 1] + 1;
      var lineNo = 1; for (var k = 1; k < lineStarts.length; k++) { if (lineStarts[k] <= s) lineNo = k + 1; else break; }
      res.push({ start: s, end: e, text: String(text).slice(s, e), word: entry.word, type: variantType, line: lineNo, col: s - lineStarts[lineNo - 1] + 1 });
    }
    function scan(hay, needle, kind) {
      if (!needle) return;
      var idx = 0;
      while ((idx = hay.indexOf(needle, idx)) >= 0) {
        // 检查该段是否被白名单遮罩
        var ok = true; for (var k = idx; k < idx + needle.length; k++) if (hay[k] === '\u0000') { ok = false; break; }
        if (ok) addHit(idx, needle.length, curEntry, kind);
        idx += Math.max(1, needle.length);
      }
    }
    var curEntry = null;
    entries.forEach(function (entry) {
      if (!entry.norm) return; curEntry = entry;
      var variants = [{ s: entry.norm, kind: '原词' }];
      entry.aliases.forEach(function (a) { var n = normalizeMap(a, opts.strip).s; if (n && n !== entry.norm) variants.push({ s: n, kind: '别名' }); });
      variants.forEach(function (v) {
        // 判定变体类型：比较原文片段
        var idx = 0;
        while ((idx = maskedNorm.indexOf(v.s, idx)) >= 0) {
          var ok = true; for (var k = idx; k < idx + v.s.length; k++) if (maskedNorm[k] === '\u0000') { ok = false; break; }
          if (ok) {
            var st = norm.map[idx], en = norm.map[idx + v.s.length - 1] + 1, orig = String(text).slice(st, en);
            var type = v.kind;
            if (type === '原词') {
              var halfTrad = normalizeMap(orig, false).s;
              if (orig === entry.word) type = '原词';
              else if (halfTrad === entry.norm) type = '全角/繁简';
              else type = '分隔符/空格';
            }
            res.push({ start: st, end: en, text: orig, word: entry.word, type: type, line: 0, col: 0 });
          }
          idx += Math.max(1, v.s.length);
        }
      });
    });
    if (opts.pinyin) {
      var ini = initialMap(text, opts.strip), maskedIni = ini.s;
      var iniHits = [];
      entries.forEach(function (entry) {
        if (!entry.initials) return;
        var idx = 0;
        while ((idx = maskedIni.indexOf(entry.initials, idx)) >= 0) {
          var st = ini.map[idx], en = ini.map[idx + entry.initials.length - 1] + 1;
          if (!inWl(st, en)) {
            iniHits.push({ start: st, end: en, text: String(text).slice(st, en), word: entry.word, type: '拼音首字母', line: 0, col: 0 });
          }
          idx += entry.initials.length;
        }
      });
      res = res.concat(iniHits);
    }
    // 补行号列号并去重
    var seen = {}, out = [];
    res.forEach(function (h) {
      var ln = 1; for (var k = 1; k < lineStarts.length; k++) { if (lineStarts[k] <= h.start) ln = k + 1; else break; }
      h.line = ln; h.col = h.start - lineStarts[ln - 1] + 1;
      var key = h.start + '|' + h.end + '|' + h.word + '|' + h.type; if (seen[key]) return; seen[key] = 1; out.push(h);
    });
    out.sort(function (a, b) { return a.start - b.start || b.end - a.end; });
    return out;
  }
  function currentOptions() {
    return { strip: $('#cfStrip').checked, pinyin: $('#cfPinyin').checked };
  }
  function buildHighlight(text, hs) {
    var sorted = hs.slice().sort(function (a, b) { return a.start - b.start || b.end - a.end; });
    var html = '', pos = 0;
    sorted.forEach(function (h) {
      if (h.start < pos) return;
      html += GK.esc(text.slice(pos, h.start));
      html += '<mark style="background:rgba(224,93,93,.3);color:inherit;border-bottom:2px solid #e05d5d;padding:0 1px">' + GK.esc(text.slice(h.start, h.end)) + '</mark>';
      pos = h.end;
    });
    return html + GK.esc(text.slice(pos));
  }
  function run(showToast) {
    var entries = parseWordlist($('#cfWords').value), wl = parseWhitelist($('#cfWhite').value), txt = $('#cfText').value, opts = currentOptions();
    hits = findHits(txt, entries, wl, opts);
    renderHits(txt, entries, hits);
    if (showToast) GK.toast(hits.length ? '命中 ' + hits.length + ' 处' : '没有命中');
  }
  function renderHits(txt, entries, hs) {
    var lines = [], lh = hs.length ? hs[0].line : 1;
    $('#cfCount').textContent = hs.length ? hs.length + ' 处命中' : '未命中';
    $('#cfPill').textContent = hs.length ? '命中 ' + hs.length + ' 处' : '通过';
    $('#cfHighlight').innerHTML = txt ? (hs.length ? buildHighlight(txt, hs) : '<span style="color:var(--dim)">' + GK.esc(txt) + '</span>') : '<span style="color:var(--dim)">输入聊天文本后在这里高亮显示命中结果</span>';
    $('#cfHitsBody').innerHTML = hs.length ? hs.map(function (h, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + h.line + ':' + h.col + '</td><td class="mono">' + GK.esc(h.text) + '</td><td>' + GK.esc(h.word) + '</td><td>' + GK.esc(h.type) + '</td></tr>';
    }).join('') : '<tr><td colspan="5" style="color:var(--dim)">' + (txt ? (entries.length ? '没有命中，文本可通过' : '词库为空') : '还没有输入聊天文本') + '</td></tr>';
    // 词库统计
    var words = entries.length, aliases = entries.reduce(function (s, e) { return s + e.aliases.length; }, 0);
    $('#cfStats').innerHTML = '词条 <b>' + words + '</b> 个 · 别名 <b>' + aliases + '</b> 个 · 白名单 <b>' + parseWhitelist($('#cfWhite').value).length + '</b> 个 · 支持变体：' + (currentOptions().strip ? '全角/繁简/去分隔符' : '全角/繁简') + (currentOptions().pinyin ? ' + 拼音首字母' : '');
  }
  var deb = GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); run(); }, 200);
  $('#cfWords').addEventListener('input', deb); $('#cfWhite').addEventListener('input', deb); $('#cfText').addEventListener('input', deb);
  $('#cfRun').onclick = function () { run(true); };
  $('#cfStrip').addEventListener('change', function () { run(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); });
  $('#cfPinyin').addEventListener('change', function () { run(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); });
  $('#cfWordsSample').onclick = function () {
    $('#cfWords').value = '傻逼|sb,sha bi\n妈的|md\n滚蛋|gd\n废物|feiwu\n脑残|nc\n去死|qs\n垃圾|lj\n骗子|pianzi\n杂种|zz';
    $('#cfWhite').value = '上班\n鼠标\n伤疤\n随便\n删除\n伞兵'; $('#cfText').value = '你他妈就是个傻逼！\n傻 逼 快 滚 蛋，别在这里骂人。\n妈的，誰是騙子？有病吧。\n我今天上班有点累，用鼠标点了删除。\n那个卖号的骗子真辣鸡。\nＳＢ你自己去死吧。'; run(); if (typeof ctx.touchState === 'function') ctx.touchState();
  };
  $('#cfImport').onchange = function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    GK.readFile(f).then(function (text) {
      if (/\.json$/i.test(f.name)) {
        try {
          var j = JSON.parse(text), arr = Array.isArray(j) ? j : (j.words || []);
          $('#cfWords').value = arr.map(function (x) { if (typeof x === 'string') return x; return (x.word || '') + ((x.aliases && x.aliases.length) ? '|' + x.aliases.join(',') : ''); }).join('\n');
          if (j.whitelist && j.whitelist.length) $('#cfWhite').value = j.whitelist.join('\n');
        } catch (e) { GK.toast('JSON 词库解析失败：' + e.message, 'err'); return; }
      } else {
        var rows = GK.csvParse(text);
        if (rows.length && /^(word|词|词条|敏感词)$/i.test((rows[0][0] || '').trim()) && rows[0].length > 1 && !/^[^]+$/.test('')) {
          var h = rows[0].map(function (x) { return x.trim().toLowerCase(); }), wi = h.indexOf('word') >= 0 ? h.indexOf('word') : 0;
          $('#cfWords').value = rows.slice(1).filter(function (r) { return (r[wi] || '').trim(); }).map(function (r) {
            var al = []; h.forEach(function (hh, ci) { if (ci > wi && /^alias|别名|变体/.test(hh) && (r[ci] || '').trim()) al.push(r[ci].trim()); });
            return r[wi].trim() + (al.length ? '|' + al.join(',') : '');
          }).join('\n');
        } else $('#cfWords').value = text.trim();
      }
      run(); if (typeof ctx.touchState === 'function') ctx.touchState();
    });
  };
  $('#cfExport').onclick = function () {
    var entries = parseWordlist($('#cfWords').value), opts = currentOptions();
    var out = { version: 1, generatedAt: new Date().toISOString(), options: opts, whitelist: parseWhitelist($('#cfWhite').value), words: entries.map(function (e) { return { word: e.word, aliases: e.aliases, normalized: e.norm, pinyinInitials: e.initials || undefined }; }) };
    GK.download('chat-filter-words.json', JSON.stringify(out, null, 2), 'application/json;charset=utf-8');
  };
  $('#cfBench').onclick = function () {
    var entries = parseWordlist($('#cfWords').value), wl = parseWhitelist($('#cfWhite').value), txt = $('#cfText').value, opts = currentOptions();
    if (!entries.length || !txt) { $('#cfBenchOut').textContent = '词库和测试文本都不能为空。'; return; }
    var n = Math.max(1, Math.min(5000, parseInt($('#cfBenchN').value, 10) || 200));
    findHits(txt, entries, wl, opts);
    var t0 = performance.now(); for (var i = 0; i < n; i++) findHits(txt, entries, wl, opts); var dt = performance.now() - t0;
    lastMs = dt / n;
    $('#cfBenchOut').innerHTML = '读取 <b>' + txt.length + '</b> 字文本 × <b>' + entries.length + '</b> 词条 × ' + n + ' 次：总耗时 <b>' + dt.toFixed(2) + ' ms</b>，单次平均 <b>' + lastMs.toFixed(3) + ' ms</b>（约 ' + (lastMs > 0 ? Math.round(1000 / lastMs).toLocaleString() : '—') + ' 次/秒，纯前端浏览器实测）。';
  };
  $('#cfClear').onclick = function () { $('#cfWords').value = ''; $('#cfWhite').value = ''; $('#cfText').value = ''; run(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  run();
});