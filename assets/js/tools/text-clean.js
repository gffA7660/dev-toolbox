/* 文本清理 v2：零宽/BOM、全半角、繁简、大小写、行首编号（半角括号/列表符）、按列去重、关键词保留/排除、长度过滤、按分隔符取列、多组可保存替换规则（不改写输入框） */
GK.registerTool('text-clean', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid c2">
    <div class="tpanel">
      <div class="tpanel-h">清理规则 <small>LINE RULES</small></div>
      <div class="tpanel-b">
        <div class="chk-wrap" style="gap:8px 16px">
          <label class="chk"><input type="checkbox" id="rZero" checked> 移除零宽空格 / BOM / 不可见控制符</label>
          <label class="chk"><input type="checkbox" id="rTrim" checked> 去除每行首尾空格</label>
          <label class="chk"><input type="checkbox" id="rEmpty" checked> 去除空行（含仅空白行）</label>
          <label class="chk"><input type="checkbox" id="rSpace"> 合并连续空格 / Tab</label>
          <label class="chk"><input type="checkbox" id="rNum" checked> 去除行首编号（1. / (1) / - 列表 / ①）</label>
          <label class="chk"><input type="checkbox" id="rUniq" checked> 去除重复行</label>
          <label class="chk"><input type="checkbox" id="rIgnoreCase"> 去重时忽略大小写</label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px">
          <label class="f" style="margin:0"><span>全角 / 半角转换</span><select id="widthMode"><option value="none">不转换</option><option value="toHalf">全角 → 半角</option><option value="toFull">半角 → 全角</option></select></label>
          <label class="f" style="margin:0"><span>繁简转换 <em>常用字表</em></span><select id="zhMode"><option value="none">不转换</option><option value="t2s">繁体 → 简体</option><option value="s2t">简体 → 繁体</option></select></label>
          <label class="f" style="margin:0"><span>英文大小写</span><select id="caseMode"><option value="none">不转换</option><option value="lower">全部小写</option><option value="upper">全部大写</option><option value="title">单词首字母大写</option><option value="sentence">句首大写</option></select></label>
        </div>
        <div class="rowf" style="margin-top:8px;align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="margin:0;width:120px"><span>去重保留</span><select id="uniqMode"><option value="first">首次出现</option><option value="last">最后一次</option></select></label>
          <label class="f" style="margin:0;width:130px"><span>按行排序</span><select id="sortMode"><option value="none">不排序</option><option value="asc">升序 A → Z</option><option value="desc">降序 Z → A</option></select></label>
          <label class="chk" style="margin:0 0 6px"><input type="checkbox" id="uniqByCol"> 按某一列去重 / 保留</label>
          <label class="f" style="margin:0;width:90px"><span>列分隔符 <em>可输 \\t</em></span><input type="text" id="colDelim" value="\t" maxlength="4" class="mono"></label>
          <label class="f" style="margin:0;width:90px"><span>取第几列 <em>1 起，负数倒数</em></span><input type="number" id="colIdx" value="1" step="1"></label>
          <label class="chk" style="margin:0 0 6px"><input type="checkbox" id="colOnly"> 只保留该列内容</label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-top:8px">
          <label class="f" style="margin:0"><span>保留包含关键词 <em>每行一个，留空=不过滤</em></span><textarea id="keepWords" class="code" style="min-height:48px" spellcheck="false"></textarea></label>
          <label class="f" style="margin:0"><span>排除包含关键词 <em>每行一个</em></span><textarea id="excludeWords" class="code" style="min-height:48px" spellcheck="false"></textarea></label>
          <label class="f" style="margin:0"><span>行长度过滤 <em>0 = 不限</em></span><div style="display:flex;gap:5px"><input type="number" id="minLen" value="0" min="0" step="1" title="最小长度"><input type="number" id="maxLen" value="0" min="0" step="1" title="最大长度"></div></label>
          <div class="f" style="margin:0"><span>关键词选项</span><label class="chk" style="height:26px"><input type="checkbox" id="wordRe"> 关键词按正则解析</label><button class="btn primary sm" id="runClean" style="margin-top:2px">执行清理</button></div>
        </div>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">批量替换（多组规则） <small>FIND &amp; REPLACE · 不改写输入框</small></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:center;flex-wrap:wrap">
          <label class="chk"><input type="checkbox" id="caseSens" checked> 区分大小写</label>
          <label class="chk"><input type="checkbox" id="replInClean" checked> 清理时一并应用以下替换规则</label>
          <span style="flex:1"></span>
          <input type="text" id="ruleSetName" placeholder="规则组名称" style="width:120px;height:26px;font-size:12px">
          <button class="btn sm ghost" id="saveRuleSet">保存规则组</button>
          <select id="ruleSetSel" style="height:26px;padding:2px 6px;font-size:12px;width:auto"><option value="">载入规则组</option></select>
          <button class="btn sm ghost" id="delRuleSet">删除</button>
        </div>
        <div class="rowf" style="margin-top:8px">
          <label class="f"><span>快速添加：查找</span><input type="text" id="find" placeholder="要查找的文本，例如 剑士"></label>
          <label class="f"><span>替换为</span><input type="text" id="repl" placeholder="留空表示删除"></label>
          <button class="btn sm" id="addRule" style="align-self:flex-end;margin-bottom:2px">添加规则</button>
          <button class="btn sm ghost" id="runRepl" style="align-self:flex-end;margin-bottom:2px">仅执行替换到结果</button>
        </div>
        <div class="rowf" style="margin-top:6px;align-items:center"><label class="chk"><input type="checkbox" id="addRuleRe"> 新添加的规则按正则解析（可用 $1 引用分组）</label></div>
        <div class="tbl-wrap" style="margin-top:8px;max-height:150px"><table class="tbl" id="ruleTbl"><thead><tr><th style="width:30px">启用</th><th style="width:34px">正则</th><th>查找</th><th>替换为</th><th style="width:34px"></th></tr></thead><tbody id="ruleBody"></tbody></table></div>
        <div class="hint" style="margin-top:6px">替换只作用于输出结果，不会直接改写输入框，保留浏览器撤销栈；需要继续处理可点下方「结果放回输入」。</div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">输入文本 <small>INPUT</small><span class="ph-r"><span class="pill" id="inMeta">0 行 · 0 字符</span><button class="btn sm ghost" id="sample">载入示例</button><button class="btn sm ghost" id="clear">清空</button></span></div>
      <div class="tpanel-b"><textarea id="in" class="code" style="min-height:250px" spellcheck="false" placeholder="粘贴需要整理的多行文本…"></textarea></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">清理结果 <small>OUTPUT</small><span class="ph-r"><span class="pill" id="outMeta">0 行 · 0 字符</span><button class="btn sm ghost" id="cp">复制</button><button class="btn sm ghost" id="dl">下载</button></span></div>
      <div class="tpanel-b"><textarea id="out" class="code" style="min-height:250px" spellcheck="false" placeholder="点击“执行清理”后，结果会显示在这里…"></textarea></div>
    </div>
  </div>

  <div class="tnote" id="report" style="margin-top:12px">勾选清理规则后点击“执行清理”；批量替换只生成结果，不会改写输入框。</div>
  <div class="btn-group" style="margin-top:10px"><button class="btn" id="backToIn">把结果放回输入（继续处理）</button><button class="btn ghost" id="resetSample">载入示例</button></div>`;

  var $ = function (s) { return root.querySelector(s); };
  var SAMPLE = '  1. 剑士·阿岩\n  2. 法师·小蓝\n  (3) 剑士·阿岩\n- 4. 游侠·风铃  \n  5. 剑士·阿岩\n  （6）法师·小蓝  \n  7. 牧师·白露';
  var reportItems = [];
  var T2S_PAIRS = '萬万與与專专業业叢丛東东絲丝兩两嚴严喪丧個个豐丰臨临為为麗丽舉举麼么義义烏乌樂乐喬乔習习鄉乡書书買买亂乱爭争於于虧亏雲云亞亚產产畝亩親亲億亿僅仅從从倉仓儀仪們们價价眾众優优夥伙會会傘伞偉伟傳传傷伤倫伦偽伪體体餘余傭佣俠侠侶侣偵侦側侧僑侨倆俩儉俭債债傾倾償偿儲储兒儿兌兑黨党蘭兰關关興兴茲兹養养獸兽內内岡冈冊册寫写軍军農农馮冯沖冲決决況况凍冻淨净涼凉減减湊凑凜凛幾几鳳凤憑凭凱凯擊击劃划劉刘則则剛刚創创刪删別别劑剂劍剑劇剧勸劝辦办務务動动勵励勁劲勞劳勢势勳勋匯汇區区醫医華华協协單单賣卖盧卢臥卧衛卫卻却廠厂廳厅曆历歷历厲厉壓压厭厌廁厕廂厢廈厦廚厨縣县參参雙双發发變变敘叙疊叠葉叶號号嘆叹嘰叽後后嚇吓嗎吗噸吨聽听啟启吳吴嘔呕員员嗆呛嗚呜響响啞哑喚唤嘩哗喲哟嘮唠囑嘱國国圖图團团圓圆場场報报塊块塗涂塵尘墊垫墳坟墜坠墮堕牆墙壇坛壩坝壟垄壘垒壞坏壯壮聲声殼壳壺壶處处備备復复夠够頭头誇夸夾夹奪夺奮奋獎奖奧奥妝妆婦妇媽妈娛娱婁娄嬌娇嬰婴嬸婶孫孙學学寧宁寶宝實实寵宠審审憲宪宮宫寬宽賓宾對对尋寻導导將将爾尔嘗尝層层屬属屢屡歲岁豈岂嶇岖崗岗峽峡崢峥崑昆嵐岚嶺岭嶼屿嶽岳鞏巩幣币帥帅師师帳帐帶带幀帧幫帮幹干廣广莊庄慶庆廬庐庫库應应廟庙龐庞廢废開开異异棄弃張张彌弥彎弯彈弹強强歸归當当錄录彙汇彥彦徹彻徑径憶忆懷怀懸悬戀恋戰战戲戏戶户拋抛執执擴扩掃扫揚扬換换揮挥損损搖摇撐撑撥拨撫抚撲扑擔担據据擠挤擬拟擰拧擱搁擲掷擺摆擾扰數数斂敛斃毙斕斓斬斩斷断無无舊旧時时曠旷朧胧術术機机殺杀雜杂權权條条來来楊杨傑杰極极構构槍枪樞枢樣样樁桩橋桥檔档檢检櫻樱欄栏樹树橫横歡欢歐欧殘残殞殒殤殇殲歼毀毁畢毕氈毡氣气氫氢氬氩漢汉湯汤溝沟沒没瀝沥淪沦滄沧滬沪濘泞淚泪瀧泷瀘泸瀉泻潑泼澤泽涇泾潔洁灑洒窪洼浹浃淺浅漿浆澆浇濁浊測测濟济瀏浏渾浑滸浒濃浓潯浔濤涛澇涝淶涞漣涟潿涠渦涡渙涣滌涤潤润澗涧漲涨澀涩澱淀淵渊漬渍瀆渎漸渐澠渑漁渔瀟潇瀲潋瀾澜瀨濑灘滩灣湾濕湿潰溃濺溅滯滞滲渗滷卤滾滚滿满濾滤濫滥灤滦災灾煉炼煩烦煒炜煙烟煥焕營营燦灿燭烛燴烩燼烬燾焘爍烁爐炉爛烂爺爷牆墙牘牍牽牵犧牺犢犊狀状猶犹狽狈猙狰狹狭獅狮猻狲獃呆獄狱獺獭獵猎獻献獼猕瑪玛環环現现璽玺瓊琼瓏珑瓔璎瓚瓒甕瓮畫画異异疇畴痙痉瘋疯瘍疡瘓痪瘡疮瘧疟療疗癆痨癇痫癘疠癟瘪癡痴癢痒癥症癩癞癬癣癲癫癱瘫皚皑皰疱皺皱蓋盖盤盘睜睁瞼睑矇蒙矯矫磯矶礬矾礦矿碼码磚砖硨砗硯砚礪砺礱砻礫砾礎础碩硕確确鹼碱礙碍禮礼禰祢禱祷禍祸祿禄稟禀禪禅離离禿秃稈秆種种積积稱称穢秽穩稳穫获穀谷窮穷窯窑窺窥竄窜竅窍竇窦豎竖競竞筆笔筍笋箋笺箏筝節节範范築筑篤笃篩筛篋箧籃篮籤签籬篱類类蘿萝螢萤螞蚂螻蝼蟈蝈蟎螨蟄蛰蟬蝉蟯蛲蟲虫蟻蚁蠅蝇蠍蝎蠐蛴蠑蝾蠔蚝蠟蜡蠣蛎蠱蛊蠶蚕蠻蛮衊蔑衝冲補补裝装裡里製制複复褲裤褳裢褸褛襖袄襪袜襯衬襲袭見见觀观規规覓觅視视覽览覺觉覬觊覡觋覿觌覦觎覯觏覲觐覷觑觸触訂订訃讣計计訊讯訌讧討讨訐讦訓训訕讪訖讫託托記记訛讹訝讶訟讼訣诀訥讷訪访設设許许訴诉訶诃診诊註注証证詁诂詆诋詎讵詐诈詒诒詔诏評评詛诅詞词詠咏詢询詣诣試试詩诗詫诧詬诟詭诡詮诠詰诘話话該该詳详詼诙誄诔誅诛誆诓誌志認认誑诳誕诞誘诱誚诮語语誠诚誡诫誣诬誤误誥诰誦诵誨诲說说誰谁課课誹诽誼谊調调諂谄諄谆談谈請请諉诿諍诤諏诹諑诼諒谅論论諗谂諛谀諜谍諝谞諞谝諢诨諤谔諦谛諧谐諫谏諭谕諮咨諱讳諳谙諶谌諷讽諸诸諺谚諾诺謀谋謁谒謂谓謄誊謅诌謊谎謎谜謐谧謔谑謖谡謗谤謙谦謚谥講讲謝谢謠谣謨谟謫谪謬谬謳讴謹谨謾谩譎谲譏讥譖谮識识譙谯譚谭譜谱譫谵譯译議议譴谴護护譽誉讀读讒谗讓让讕谰讖谶讚赞豬猪貓猫貝贝貞贞負负財财貢贡貧贫貨货販贩貪贪貫贯責责貯贮貳贰貴贵貶贬貸贷費费貼贴貽贻貿贸賀贺賁贲賂赂賃赁賄贿資资賈贾賊贼賑赈賒赊賓宾賕赇賙周賚赉賜赐賞赏賠赔賡赓賢贤賤贱賦赋質质賬账賭赌賴赖賺赚購购賽赛賾赜贄贽贅赘贈赠贊赞贋赝贍赡贏赢贓赃贖赎贗赝贛赣趙赵趕赶趨趋跡迹踐践蹌跄蹕跸蹣蹒蹤踪蹺跷躉趸躊筹躋跻躍跃躑踯躓踬躕蹰躚跹躡蹑躥蹿躦躜躪躏軀躯車车軋轧軌轨軒轩軔轫轉转軛轭輪轮軟软轟轰軲轱軹轵軺轺軻轲軼轶軾轼較较輅辂載载輊轾輒辄輔辅輕轻輛辆輜辎輝辉輟辍輥辊輦辇輩辈輯辑輳凑輸输輻辐輾辗輿舆轂毂轄辖轅辕轆辘轍辙轎轿轔辚辭辞辮辫辯辩農农邊边遼辽達达遷迁過过邁迈運运還还這这進进遠远違违連连遲迟邇迩逕径遞递邏逻遺遗遙遥鄧邓鄺邝鄲郸鄭郑鄰邻鄶郐鄴邺鄹邹鄔邬鄖郧';
  var toS = {}, toT = {};
  for (var ti = 0; ti + 1 < T2S_PAIRS.length; ti += 2) { toS[T2S_PAIRS[ti]] = T2S_PAIRS[ti + 1]; if (!toT[T2S_PAIRS[ti + 1]]) toT[T2S_PAIRS[ti + 1]] = T2S_PAIRS[ti]; }
  function convertZh(s, mode) { if (mode === 'none') return s; var map = mode === 't2s' ? toS : toT, out = ''; for (var i = 0; i < s.length; i++) { var ch = s[i]; out += map[ch] || ch; } return out; }
  function toHalfW(s) {
    return s.replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/\u3000/g, ' ').replace(/[，。！？：；（）【】“”‘’]/g, function (c) { return ({ '，': ',', '。': '.', '！': '!', '？': '?', '：': ':', '；': ';', '（': '(', '）': ')', '【': '[', '】': ']', '“': '"', '”': '"', '‘': "'", '’': "'" })[c] || c; });
  }
  function toFullW(s) {
    return s.replace(/[\u0021-\u007E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0xFEE0); }).replace(/ /g, '\u3000');
  }
  function unescapeDelim(s) { s = String(s == null ? '' : s); if (s === '\\t') return '\t'; if (s === '\\n') return '\n'; return s; }

  var rules = ctx.store.get('rules', []) || [{ find: '剑士', repl: '战士', re: false, on: true }];
  var ruleSets = ctx.store.get('ruleSets', []) || [];
  function renderRules() {
    var tb = $('#ruleBody');
    if (!rules.length) { tb.innerHTML = '<tr><td colspan="5" class="muted" style="padding:10px">还没有替换规则；在上方填写查找/替换后点「添加规则」。</td></tr>'; }
    else tb.innerHTML = rules.map(function (r, i) {
      return '<tr data-ri="' + i + '"><td><input type="checkbox" data-rf="on"' + (r.on ? ' checked' : '') + '></td><td><input type="checkbox" data-rf="re"' + (r.re ? ' checked' : '') + '></td><td><input type="text" data-rf="find" class="mono" value="' + GK.esc(r.find || '') + '" spellcheck="false"></td><td><input type="text" data-rf="repl" value="' + GK.esc(r.repl || '') + '" spellcheck="false"></td><td><button class="btn xs ghost" data-rdel="1" title="删除该规则">×</button></td></tr>';
    }).join('');
  }
  function syncRuleInputs() { ctx.store.set('rules', rules); }
  function applyRule(text, r, caseSens) {
    if (!r.on || !r.find) return { text: text, count: 0 };
    try {
      var re;
      if (r.re) { re = new RegExp(r.find, 'g' + (caseSens ? '' : 'i')); }
      else { re = new RegExp(r.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g' + (caseSens ? '' : 'i')); }
      var count = 0;
      var out = text.replace(re, function () {
        count++; var args = arguments, m = args[0], rep = r.repl || '';
        if (!r.re) return rep;
        return rep.replace(/\$(\d+)|\$&|\$\$/g, function (all, g) { if (all === '$&') return m; if (all === '$$') return '$'; var v = args[+g]; return v == null ? '' : v; });
      });
      return { text: out, count: count };
    } catch (e) { return { text: text, count: 0, error: e.message }; }
  }
  function renderRuleSets() {
    $('#ruleSetSel').innerHTML = '<option value="">载入规则组</option>' + ruleSets.map(function (r, i) { return '<option value="' + i + '">' + GK.esc(r.name) + '（' + r.rules.length + ' 条）</option>'; }).join('');
  }

  function stats(text) { var lines = text === '' ? [] : text.split(/\r?\n/); return { lines: lines.length, chars: text.length }; }
  function updateMeta() { var a = stats($('#in').value), b = stats($('#out').value); $('#inMeta').textContent = a.lines + ' 行 · ' + a.chars + ' 字符'; $('#outMeta').textContent = b.lines + ' 行 · ' + b.chars + ' 字符'; }
  function setReport(html, type) { var el = $('#report'); el.className = 'tnote' + (type ? ' ' + type : ''); el.innerHTML = html; }

  function cleanCore(raw, doReplace) {
    reportItems = [];
    var lines = raw.split(/\r?\n/);
    if ($('#rZero').checked) { var z0 = lines.length; var zw = /[\u200B-\u200D\u2060\uFEFF\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g; lines = lines.map(function (l) { return l.replace(zw, ''); }); reportItems.push('移除不可见字符'); }
    var wm = $('#widthMode').value; if (wm !== 'none') { lines = lines.map(function (l) { return wm === 'toHalf' ? toHalfW(l) : toFullW(l); }); reportItems.push(wm === 'toHalf' ? '全角转半角' : '半角转全角'); }
    var zm = $('#zhMode').value; if (zm !== 'none') { lines = lines.map(function (l) { return convertZh(l, zm); }); reportItems.push(zm === 't2s' ? '繁体转简体' : '简体转繁体'); }
    var cm = $('#caseMode').value;
    if (cm !== 'none') {
      lines = lines.map(function (l) {
        if (cm === 'lower') return l.toLowerCase(); if (cm === 'upper') return l.toUpperCase();
        if (cm === 'title') return l.replace(/(^|[\s\-_/(])([A-Za-z])/g, function (_, a, b) { return a + b.toUpperCase(); });
        return l.replace(/(^\s*[^A-Za-z0-9]*[A-Za-z]|[.!?。！？]\s*[A-Za-z])([A-Za-z]*)/g, function (m, a, b) { var idx = m.length - b.length; return m.slice(0, idx) + b.toUpperCase(); });
      });
      reportItems.push({ lower: '英文转小写', upper: '英文转大写', title: '单词首字母大写', sentence: '句首大写' }[cm]);
    }
    if ($('#rTrim').checked) { lines = lines.map(function (l) { return l.replace(/^[\s\u3000]+|[\s\u3000]+$/g, ''); }); reportItems.push('去除首尾空格'); }
    if ($('#rNum').checked) {
      var n0 = 0;
      lines = lines.map(function (l) { var r = l.replace(/^\s*(?:[-*•·]\s+|[（(]\d+[)）]\s*|\d+[\.、\)．]\s*|[①②③④⑤⑥⑦⑧⑨⑩]\s*)/, ''); if (r !== l) n0++; return r; });
      reportItems.push('去除行首编号 ' + n0 + ' 行');
    }
    if (doReplace !== false && $('#replInClean').checked && rules.length) {
      var cs = $('#caseSens').checked, total = 0, errs = [];
      lines = lines.map(function (l) { rules.forEach(function (r) { var res = applyRule(l, r, cs); l = res.text; total += res.count; if (res.error) errs.push(res.error); }); return l; });
      reportItems.push('应用替换规则 ' + total + ' 处');
      if (errs.length) reportItems.push('正则错误：' + errs[0]);
    }
    if ($('#rSpace').checked) { lines = lines.map(function (l) { return l.replace(/[ \t\u3000]{2,}/g, ' '); }); reportItems.push('合并连续空白'); }
    // 关键词保留 / 排除
    var kwMode = $('#wordRe').checked;
    function compileWords(id) {
      return String($(id).value || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
        if (!kwMode) return { test: function (l) { return l.indexOf(s) >= 0; } };
        try { var re = new RegExp(s); return { test: function (l) { return re.test(l); } }; } catch (e) { return { test: function (l) { return l.indexOf(s) >= 0; } }; }
      });
    }
    var keepW = compileWords('#keepWords');
    if (keepW.length) { var k0 = lines.length; lines = lines.filter(function (l) { return keepW.some(function (w) { return w.test(l); }); }); reportItems.push('保留关键词行：' + k0 + ' → ' + lines.length); }
    var excW = compileWords('#excludeWords');
    if (excW.length) { var e0 = lines.length; lines = lines.filter(function (l) { return !excW.some(function (w) { return w.test(l); }); }); reportItems.push('排除关键词：删 ' + (e0 - lines.length) + ' 行'); }
    var minL = Math.max(0, parseInt($('#minLen').value, 10) || 0), maxL = Math.max(0, parseInt($('#maxLen').value, 10) || 0);
    if (minL || maxL) { var l0 = lines.length; lines = lines.filter(function (l) { var n = l.length; return (!minL || n >= minL) && (!maxL || n <= maxL); }); reportItems.push('长度过滤：删 ' + (l0 - lines.length) + ' 行'); }
    // 取列 / 按列去重
    var delim = unescapeDelim($('#colDelim').value) || '\t', ci = parseInt($('#colIdx').value, 10) || 1;
    var byCol = $('#uniqByCol').checked, colOnly = $('#colOnly').checked;
    function cellOf(line) { var parts = line.split(delim), idx = ci < 0 ? parts.length + ci : ci - 1; return idx >= 0 && idx < parts.length ? parts[idx] : ''; }
    if (byCol && colOnly) { lines = lines.map(cellOf); reportItems.push('只保留第 ' + ci + ' 列'); }
    if ($('#rEmpty').checked) { var n1 = lines.length; lines = lines.filter(function (l) { return l.trim() !== ''; }); reportItems.push('删除空行 ' + (n1 - lines.length) + ' 行'); }
    if ($('#rUniq').checked) {
      var ic = $('#rIgnoreCase').checked, mode = $('#uniqMode').value, n2 = lines.length;
      var keyOf = function (l) { var k = byCol ? cellOf(l) : l; return ic ? k.toLowerCase() : k; };
      if (mode === 'first') { var seen = new Set(); lines = lines.filter(function (l) { var k = keyOf(l); if (seen.has(k)) return false; seen.add(k); return true; }); }
      else { var seen2 = new Set(); lines = lines.slice().reverse().filter(function (l) { var k = keyOf(l); if (seen2.has(k)) return false; seen2.add(k); return true; }).reverse(); }
      reportItems.push((byCol ? '按第 ' + ci + ' 列' : '按整行') + '去重，删除 ' + (n2 - lines.length) + ' 行');
    }
    var sm = $('#sortMode').value;
    if (sm === 'asc') { lines.sort(function (a, b) { return a.localeCompare(b, 'zh-CN'); }); reportItems.push('按升序排列'); }
    else if (sm === 'desc') { lines.sort(function (a, b) { return b.localeCompare(a, 'zh-CN'); }); reportItems.push('按降序排列'); }
    return lines.join('\n');
  }
  function runClean() {
    var raw = $('#in').value; if (!raw) { setReport('输入为空，请先粘贴文本。', 'err'); return; }
    var before = stats(raw);
    var out = cleanCore(raw, true);
    $('#out').value = out; updateMeta();
    var after = stats(out);
    setReport('<b>清理完成</b>　' + reportItems.join(' · ') + '<br>行数：' + before.lines + ' → ' + after.lines + '　字符数：' + before.chars + ' → ' + after.chars, 'ok');
  }
  function runReplaceOnly() {
    var raw = $('#in').value; if (!raw) { setReport('输入为空，请先粘贴文本。', 'err'); return; }
    if (!rules.length) { setReport('还没有替换规则，请先添加。', 'err'); return; }
    var cs = $('#caseSens').checked, total = 0, errs = [], out = raw;
    rules.forEach(function (r) { var res = applyRule(out, r, cs); out = res.text; total += res.count; if (res.error) errs.push(res.error); });
    $('#out').value = out; updateMeta();
    setReport('<b>替换完成</b>：共 ' + total + ' 处' + (errs.length ? '；正则错误：' + GK.esc(errs[0]) : '') + '。输入框未被改写，可在结果区继续复制或点「结果放回输入」。', total || errs.length ? 'ok' : '');
  }

  $('#runClean').onclick = runClean;
  $('#runRepl').onclick = runReplaceOnly;
  $('#addRule').onclick = function () {
    var f = $('#find').value; if (!f) { GK.toast('请先填写查找内容', 'err'); return; }
    var r = { find: f, repl: $('#repl').value, re: $('#addRuleRe').checked, on: true };
    if (r.re) { try { new RegExp(f); } catch (e) { GK.toast('正则语法错误：' + e.message, 'err'); return; } }
    rules.unshift(r); syncRuleInputs(); renderRules(); $('#find').value = ''; $('#repl').value = ''; runReplaceOnly();
  };
  $('#ruleBody').addEventListener('input', function (e) {
    var f = e.target.dataset.rf, tr = e.target.closest('tr[data-ri]'); if (!f || !tr) return;
    var r = rules[+tr.dataset.ri]; if (!r) return;
    if (e.target.type === 'checkbox') r[f] = e.target.checked; else r[f] = e.target.value;
    syncRuleInputs();
  });
  $('#ruleBody').addEventListener('click', function (e) { var b = e.target.closest('[data-rdel]'); if (!b) return; var tr = b.closest('tr[data-ri]'); rules.splice(+tr.dataset.ri, 1); syncRuleInputs(); renderRules(); });
  $('#saveRuleSet').onclick = function () {
    var name = ($('#ruleSetName').value || '').trim() || ctx.prompt('规则组名称', '规则组 ' + (ruleSets.length + 1)); if (!name) return;
    var item = { name: name, rules: JSON.parse(JSON.stringify(rules)) }, idx = -1;
    ruleSets.forEach(function (r, i) { if (r.name === name) idx = i; });
    if (idx >= 0) ruleSets[idx] = item; else ruleSets.push(item);
    ctx.store.set('ruleSets', ruleSets); renderRuleSets(); GK.toast('已保存规则组：' + name);
  };
  $('#ruleSetSel').addEventListener('change', function () {
    var v = this.value; if (v === '') return; var rs = ruleSets[+v]; if (!rs) return;
    rules = JSON.parse(JSON.stringify(rs.rules || [])); syncRuleInputs(); renderRules(); $('#ruleSetName').value = rs.name; GK.toast('已载入规则组：' + rs.name);
  });
  $('#delRuleSet').onclick = function () {
    var v = $('#ruleSetSel').value; if (v === '') { GK.toast('请先选择规则组', 'err'); return; }
    var rs = ruleSets[+v]; if (!rs || !window.confirm('删除规则组“' + rs.name + '”？')) return;
    ruleSets.splice(+v, 1); ctx.store.set('ruleSets', ruleSets); renderRuleSets(); GK.toast('已删除');
  };

  $('#sample').onclick = function () { $('#in').value = SAMPLE; updateMeta(); runClean(); };
  $('#resetSample').onclick = function () { $('#in').value = SAMPLE; $('#out').value = ''; updateMeta(); setReport('已恢复示例文本，点击“执行清理”查看效果。'); };
  $('#clear').onclick = function () { $('#in').value = ''; $('#out').value = ''; updateMeta(); setReport('已清空输入与输出。'); };
  $('#backToIn').onclick = function () { if ($('#out').value === '') { GK.toast('没有可放回的结果', 'err'); return; } $('#in').value = $('#out').value; updateMeta(); GK.toast('已放回输入'); };
  $('#cp').onclick = function () { if (!$('#out').value) { GK.toast('还没有结果可复制', 'err'); return; } GK.copy($('#out').value); };
  $('#dl').onclick = function () { if (!$('#out').value) { GK.toast('还没有结果可下载', 'err'); return; } GK.download('cleaned.txt', $('#out').value); };
  $('#in').addEventListener('input', updateMeta);

  renderRules(); renderRuleSets();
  $('#in').value = '';
  updateMeta();
  runClean();
});