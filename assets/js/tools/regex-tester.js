/* 正则测试器 v2：替换预览、结果导出、自定义模板、逐段解释、Worker 超时防卡死、Lua pattern 翻译 */
GK.registerTool('regex-tester', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-b">
      <label class="f"><span>正则表达式 <em>不需要两侧的 / /</em></span><input type="text" id="pat" class="mono" spellcheck="false" placeholder="例如 ^[A-Z]+_[a-z]+_\\d{3,4}$"></label>
      <div class="rowf" style="align-items:center">
        <div class="seg" id="flags" title="匹配标志">
          <button data-f="g" class="on" title="全局匹配 global">g 全局</button>
          <button data-f="i" title="忽略大小写 ignoreCase">i 忽略大小写</button>
          <button data-f="m" class="on" title="多行模式 multiline">m 多行</button>
          <button data-f="s" title="点号匹配换行 dotAll">s 点匹配换行</button>
          <button data-f="u" title="Unicode 模式">u Unicode</button>
        </div>
        <span style="flex:1"></span>
        <span class="pill" id="status">—</span>
        <button class="btn sm ghost" id="toLua" title="把 JS 正则尽量翻译成 Lua pattern 写法">译成 Lua pattern</button>
        <button class="btn sm ghost" id="clear">清空文本</button>
        <button class="btn sm ghost" id="cpPat">复制正则</button>
      </div>
      <div id="luaBox" style="display:none;margin-top:8px">
        <div class="rowf" style="align-items:center">
          <span class="pill">Lua pattern 参考（Lua 不支持 <b>{n,m}</b> 重复、<b>|</b> 或分支、预查等，遇到会在下方提示）</span>
          <span style="flex:1"></span>
          <button class="btn xs ghost" id="cpLua">复制 Lua pattern</button>
        </div>
        <div class="mono" id="luaPat" style="margin-top:6px;padding:8px 10px;border:1px solid var(--line2);border-radius:8px;background:var(--bg2);font-size:12px;word-break:break-all;white-space:pre-wrap"></div>
        <div class="hint" id="luaNote" style="margin-top:4px"></div>
      </div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">正则模板库 <small>TEMPLATES</small><span class="ph-r"><span class="pill" id="tplCount"></span></span></div>
      <div class="tpanel-b" style="padding-bottom:6px">
        <div class="rowf" style="align-items:center;gap:6px">
          <input type="text" id="tplSearch" placeholder="搜索模板名称 / 正则 / 说明…" style="flex:1;height:30px">
          <button class="btn sm ghost" id="tplAdd" title="把上方当前正则保存为自定义模板">＋ 存为模板</button>
        </div>
      </div>
      <div class="tpanel-b flush" style="border-top:1px solid var(--line)"><div id="tplList" style="max-height:480px;overflow:auto"></div></div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">测试文本 <small>TEST STRING</small><span class="ph-r">
          <label class="f" style="margin:0;display:flex;align-items:center;gap:4px;flex-direction:row"><span style="margin:0;font-size:11px">超时</span><input type="number" id="timeout" value="1000" min="50" max="10000" step="100" style="width:68px;height:24px;font-size:11px" title="毫秒；超时自动中止，防止灾难性回溯卡死"><span style="margin:0;font-size:11px">ms</span></label>
          <span class="pill" id="textMeta">0 字符</span></span></div>
        <div class="tpanel-b">
          <textarea id="text" class="code" style="min-height:140px" spellcheck="false"></textarea>
          <div class="mini-label" style="margin-top:10px">高亮预览</div>
          <div class="hl-box" id="hl"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">匹配结果 <small>MATCHES</small><span class="ph-r">
          <button class="btn xs ghost" id="cpMatches">复制匹配值</button><button class="btn xs ghost" id="expTxt">TXT</button><button class="btn xs ghost" id="expCsv">CSV</button><button class="btn xs ghost" id="expJson">JSON</button>
          <span class="pill" id="matchMeta">0 处</span></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:240px;border:none;border-radius:0"><table class="tbl" id="mTbl"></table></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">替换预览 <small>REPLACE PREVIEW</small><span class="ph-r"><span class="pill" id="replMeta">—</span><button class="btn xs ghost" id="cpRepl">复制替换结果</button></span></div>
        <div class="tpanel-b">
          <label class="f" style="margin-top:0"><span>替换为 <em>支持 $1 $2、$&amp;（整个匹配）、$&lt;名称&gt;；留空表示删除匹配；勾选 g 时全部替换，否则只替换第一处</em></span><input type="text" id="repl" class="mono" spellcheck="false" placeholder="例如 [$1] 或 $2-$1"></label>
          <textarea id="replOut" class="code" style="min-height:84px;margin-top:8px" spellcheck="false" readonly placeholder="替换后的文本会显示在这里"></textarea>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">正则逐段解释 <small>EXPLAIN</small><span class="ph-r"><span class="pill">按从左到右的顺序拆解</span></span></div>
        <div class="tpanel-b" id="explainBox" style="max-height:180px;overflow:auto;font-size:12px;line-height:1.7"></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var TPL = [
    { name: '物品配置 ID（带分组）', tag: '配置', pat: '^([A-Z]+)_([a-z]+)_(\\d{3,4})$', flags: 'gm', sample: 'WPN_sword_0012\nMAT_iron_003\nITEM_potion_12\nWPN_Sword_0001\nCON_quest_0007\nWPN_sword_00012', desc: '大写类别_小写子类_3~4 位数字，可分别取出类型、子类与编号。' },
    { name: '中文昵称（2 ~ 12 位）', tag: '校验', pat: '^[\\u4e00-\\u9fa5A-Za-z0-9_]{2,12}$', flags: 'gm', sample: '剑士_阿岩\nPlayer123\n白露\n超长昵称超长昵称超长昵称超长\nA\tABC', desc: '只允许中文、字母、数字、下划线，长度 2 ~ 12。' },
    { name: '游戏账号 ID', tag: '校验', pat: '^[A-Za-z][A-Za-z0-9_]{3,15}$', flags: 'gm', sample: 'player_01\nA123\n1player\nxX_dark_knight_Xx\nabc', desc: '字母开头，可含数字与下划线，总长 4 ~ 16 位。' },
    { name: '资源路径（图片）', tag: '校验', pat: '^assets/[A-Za-z0-9_\\-/]+\\.(png|jpg|jpeg|webp)$', flags: 'gim', sample: 'assets/ui/button_ok.png\nassets/icon/sword.PNG\nAssets/sfx/hit.wav\nassets/map/forest_01.jpg', desc: '以 assets/ 开头，只允许 png / jpg / jpeg / webp 图片。' },
    { name: '数值范围 0 ~ 100（含小数）', tag: '校验', pat: '^(100(\\.0+)?|[1-9]?\\d(\\.\\d+)?)$', flags: 'gm', sample: '0\n50\n99.9\n100\n100.0\n100.5\n101\n-1\n0.75', desc: '校验概率、百分比、浮动系数是否落在 0 ~ 100。' },
    { name: '正整数 1 ~ 999', tag: '校验', pat: '^[1-9]\\d{0,2}$', flags: 'gm', sample: '1\n42\n999\n0\n1000\n012\n-5', desc: '不允许前导 0、负数与 0。' },
    { name: '颜色 HEX（3 / 6 / 8 位）', tag: '校验', pat: '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$', flags: 'gm', sample: '#FFF\n#F2611A\n#f2611aff\n#12345\nF2611A\n#GGGGGG', desc: '带 # 的 3、6、8 位十六进制颜色，支持透明度。' },
    { name: '版本号 v1.2 / 1.2.3', tag: '校验', pat: '^v?\\d+\\.\\d+(?:\\.\\d+)?$', flags: 'gm', sample: 'v1.0\n1.2.3\nv13.5.2\n1\nv1.2.3.4\nversion_2', desc: '可选 v 前缀，1 ~ 3 段数字。' },
    { name: '电子邮件', tag: '校验', pat: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$', flags: 'gm', sample: 'dev@studio.com\nartist.name+tag@art.io\nnot-an-email\n@qq.com', desc: '常见邮箱格式校验。' },
    { name: '手机号（中国大陆）', tag: '校验', pat: '^1[3-9]\\d{9}$', flags: 'gm', sample: '13800138000\n19912345678\n12345678901\n1380013800\n138001380000', desc: '1 开头，第二位 3 ~ 9，共 11 位。' },
    { name: '日期 YYYY-MM-DD', tag: '校验', pat: '^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$', flags: 'gm', sample: '2026-12-27\n2026-02-30\n2026-13-01\n2026-1-5\n1999-01-01', desc: '校验年月日格式（不判断闰年与大小月）。' },
    { name: '提取所有数字（含负数小数）', tag: '提取', pat: '-?\\d+(?:\\.\\d+)?', flags: 'g', sample: 'atk: 120, crit: 0.05, hp: -30, speed: 3.75, id: 1002', desc: '从一段配置或日志里把所有数字提取出来。' },
    { name: '文本占位符 {变量}', tag: '提取', pat: '\\{([A-Za-z_]\\w*)\\}', flags: 'g', sample: '你好，{player}！你还有 {count} 封未读邮件，完成 {quest_name} 后可领取奖励。', desc: '提取对话文本中的 {player}、{count} 等占位符变量名。' },
    { name: '对话标签 [color=red]', tag: '提取', pat: '\\[color=([a-zA-Z#0-9]+)\\](.*?)\\[/color\\]', flags: 'g', sample: '系统：[color=red]背包已满！[/color] 请先清理物品。\n获得 [color=#FFD166]星原币 ×100[/color]。', desc: '提取富文本颜色标签与里面的文字。' }
  ];
  var MATCH_LIMIT = 50000, HIGHLIGHT_LIMIT = 3000, TABLE_LIMIT = 500;
  var matches = [], curTpl = 0, customTpl = [], runSeq = 0, curWorker = null, lastReplaced = null, curPat = '';
  function esc(s) { return GK.esc(s); }
  function getFlags() { return Array.prototype.map.call(root.querySelectorAll('#flags button.on'), function (b) { return b.dataset.f; }).join(''); }
  function allTpl() { return customTpl.concat(TPL); }
  function loadCustom() { var a = ctx.store.get('customTpl', []); customTpl = Array.isArray(a) ? a : []; }
  function saveCustom() { ctx.store.set('customTpl', customTpl); }

  function renderTpl() {
    var q = ($('#tplSearch').value || '').trim().toLowerCase();
    var list = allTpl(), h = '', shown = 0;
    list.forEach(function (t, i) {
      if (q && (t.name + ' ' + t.pat + ' ' + t.desc + ' ' + t.tag).toLowerCase().indexOf(q) < 0) return;
      shown++;
      var isCustom = i < customTpl.length, idx = isCustom ? i : i - customTpl.length;
      h += '<div class="tpl-item ' + (!isCustom && i === curTpl ? 'on' : '') + '" data-i="' + idx + '" data-c="' + (isCustom ? 1 : 0) + '" style="position:relative;cursor:pointer">' +
        '<div style="display:flex;align-items:center;gap:6px"><b>' + esc(t.name) + '</b>' + (isCustom ? '<span class="pill acc">自定义</span>' : '') + '<span class="pill" style="margin-left:auto">' + esc(t.tag) + '</span>' + (isCustom ? '<button class="btn xs ghost tpl-del" data-i="' + idx + '" title="删除此自定义模板" style="padding:1px 5px">×</button>' : '') + '</div>' +
        '<div class="mono" style="font-family:var(--mono);font-size:10.5px;color:var(--accent-d);word-break:break-all;margin-top:2px">/' + esc(t.pat) + '/' + esc(t.flags) + '</div>' +
        '<div style="font-size:11px;color:var(--dim);margin-top:2px;line-height:1.55">' + esc(t.desc) + '</div></div>';
    });
    if (!shown) h = '<div class="muted" style="padding:16px;text-align:center;font-size:12px">没有匹配的模板，可以点「＋ 存为模板」保存自己的正则</div>';
    $('#tplList').innerHTML = h;
    $('#tplCount').textContent = allTpl().length + ' 个模板' + (q ? ' · 命中 ' + shown : '');
  }
  function useTpl(isCustom, i) {
    var t = isCustom ? customTpl[i] : TPL[i]; if (!t) return;
    if (!isCustom) curTpl = i;
    $('#pat').value = t.pat;
    if (t.sample !== undefined) $('#text').value = t.sample;
    var fl = t.flags || 'gm';
    Array.prototype.forEach.call(root.querySelectorAll('#flags button'), function (b) { b.classList.toggle('on', fl.indexOf(b.dataset.f) >= 0); });
    renderTpl(); run();
  }

  // ===== 逐段解释 =====
  function explainPattern(pat) {
    var rows = [], i = 0, lit = '', groupStack = [], groupCount = 0;
    function flushLit() { if (lit) { rows.push({ t: '字面', s: lit, d: '按原样匹配文本 “' + lit + '”' }); lit = ''; } }
    function push(t, s, d) { flushLit(); rows.push({ t: t, s: s, d: d }); }
    var classDesc = { d: '数字 0-9', D: '非数字', w: '字母、数字或下划线', W: '非字母数字下划线', s: '空白字符（空格、制表、换行等）', S: '非空白字符', n: '换行符', r: '回车符', t: '制表符', b: '单词边界（不消耗字符）', B: '非单词边界' };
    while (i < pat.length) {
      var c = pat[i];
      if ('*+?'.indexOf(c) >= 0) {
        var map = { '*': '前一项重复 0 次或多次（尽可能多）', '+': '前一项重复 1 次或多次（尽可能多）', '?': '前一项出现 0 次或 1 次（可选）' };
        var lazy = pat[i + 1] === '?';
        push('量词', c + (lazy ? '?' : ''), map[c] + (lazy ? '；后面的 ? 表示懒惰匹配（尽可能少）' : ''));
        i += lazy ? 2 : 1; continue;
      }
      if (c === '{') {
        var m = /^\{(\d+)(,(\d*)?)?\}/.exec(pat.slice(i));
        if (m) {
          var d = m[2] ? (m[3] ? '前一项重复 ' + m[1] + ' 到 ' + m[3] + ' 次' : '前一项至少重复 ' + m[1] + ' 次') : '前一项正好重复 ' + m[1] + ' 次';
          var lz = pat[i + m[0].length] === '?';
          push('量词', m[0] + (lz ? '?' : ''), d + (lz ? '；懒惰匹配（尽可能少）' : ''));
          i += m[0].length + (lz ? 1 : 0); continue;
        }
      }
      if (c === '^') { push('锚点', '^', '匹配字符串开头' + (getFlags().indexOf('m') >= 0 ? '或每一行的开头（已开 m 多行模式）' : '（未开 m 多行模式，只匹配整段文本开头）')); i++; continue; }
      if (c === '$') { push('锚点', '$', '匹配字符串结尾' + (getFlags().indexOf('m') >= 0 ? '或每一行的结尾（已开 m 多行模式）' : '（未开 m 多行模式，只匹配整段文本结尾）')); i++; continue; }
      if (c === '.') { push('通配', '.', getFlags().indexOf('s') >= 0 ? '匹配任意字符（含换行）' : '匹配任意字符（默认不含换行；开 s 可含换行）'); i++; continue; }
      if (c === '|') { push('分支', '|', '左右两边任选其一匹配'); i++; continue; }
      if (c === '\\') {
        var n = pat[i + 1]; if (n === undefined) { push('转义', '\\', '末尾单独的 \\ 语法不完整'); i++; continue; }
        if (classDesc[n]) { push('字符类', '\\' + n, classDesc[n]); i += 2; continue; }
        if (/[1-9]/.test(n)) { var num = /^\d+/.exec(pat.slice(i + 1))[0]; push('反向引用', '\\' + num, '再次匹配第 ' + num + ' 个捕获分组之前捕获到的内容'); i += 1 + num.length; continue; }
        if (n === 'u' && /^[0-9a-fA-F]{4}$/.test(pat.substr(i + 2, 4))) { var u = pat.substr(i + 2, 4); push('转义', '\\u' + u, 'Unicode 码点 U+' + u.toUpperCase() + ' 对应的字符'); i += 6; continue; }
        if (n === 'x' && /^[0-9a-fA-F]{2}$/.test(pat.substr(i + 2, 2))) { var hx = pat.substr(i + 2, 2); push('转义', '\\x' + hx, '十六进制字符 0x' + hx); i += 4; continue; }
        push('转义', '\\' + n, '匹配字面字符 “' + n + '”'); i += 2; continue;
      }
      if (c === '[') {
        var j = i + 1, neg = false; if (pat[j] === '^') { neg = true; j++; }
        var body = '';
        if (pat[j] === ']') { body += ']'; j++; }
        while (j < pat.length && pat[j] !== ']') {
          if (pat[j] === '\\' && j + 1 < pat.length) {
            var e = pat[j + 1], em = { d: '0-9', w: 'A-Za-z0-9_', s: '空白' };
            body += em[e] || pat[j + 1]; j += 2;
          } else { body += pat[j]; j++; }
        }
        if (j >= pat.length) { push('错误', pat.slice(i), '字符集 [ 没有闭合的 ]'); break; }
        push('字符集', pat.slice(i, j + 1), (neg ? '匹配不在以下集合中的任意一个字符：' : '匹配以下任意一个字符：') + body.replace(/-/g, '~'));
        i = j + 1; continue;
      }
      if (c === '(') {
        var rest = pat.slice(i);
        if (rest.indexOf('(?:') === 0) { push('分组', '(?:', '非捕获分组：只用来组合，不保存匹配结果'); groupStack.push({ type: '非捕获' }); i += 3; continue; }
        if (rest.indexOf('(?=') === 0) { push('零宽断言', '(?=', '正向先行断言：后面必须紧跟着括号里的模式，但不消耗字符'); groupStack.push({ type: '先行' }); i += 3; continue; }
        if (rest.indexOf('(?!') === 0) { push('零宽断言', '(?!', '负向先行断言：后面不能紧跟着括号里的模式'); groupStack.push({ type: '先行' }); i += 3; continue; }
        if (rest.indexOf('(?<=') === 0) { push('零宽断言', '(?<=', '正向后行断言：前面必须紧挨着括号里的模式'); groupStack.push({ type: '后行' }); i += 4; continue; }
        if (rest.indexOf('(?<!') === 0) { push('零宽断言', '(?<!', '负向后行断言：前面不能紧挨着括号里的模式'); groupStack.push({ type: '后行' }); i += 4; continue; }
        var nm = /^\(\?<([A-Za-z_]\w*)>/.exec(rest);
        if (nm) { groupCount++; push('捕获分组', nm[0], '命名捕获分组 “' + nm[1] + '”，可用 $<' + nm[1] + '> 或 $' + groupCount + ' 引用'); groupStack.push({ type: '捕获' }); i += nm[0].length; continue; }
        groupCount++; push('捕获分组', '(', '第 ' + groupCount + ' 个捕获分组，可用 $' + groupCount + ' 在替换里引用'); groupStack.push({ type: '捕获', n: groupCount }); i++; continue;
      }
      if (c === ')') { var g = groupStack.pop(); push('分组结束', ')', g ? '结束' + (g.n ? '第 ' + g.n + ' 个捕获分组' : g.type + '分组') : '多余的右括号（可能是语法错误）'); i++; continue; }
      lit += c; i++;
    }
    flushLit();
    if (groupStack.length) rows.push({ t: '错误', s: '(', d: '有 ' + groupStack.length + ' 个左括号 ( 没有闭合' });
    return rows;
  }
  function renderExplain(pat) {
    var box = $('#explainBox');
    if (!pat) { box.innerHTML = '<span class="muted">输入正则后自动解释。</span>'; return; }
    var rows = explainPattern(pat), h = '';
    rows.forEach(function (r) {
      h += '<div style="display:flex;gap:8px;align-items:baseline;padding:3px 0;border-bottom:1px dashed var(--line)">' +
        '<span class="pill" style="flex:none;min-width:58px;justify-content:center">' + esc(r.t) + '</span>' +
        '<code style="font-family:var(--mono);color:var(--accent-d);flex:none;max-width:180px;word-break:break-all">' + esc(r.s) + '</code>' +
        '<span style="color:var(--fg2)">' + esc(r.d) + '</span></div>';
    });
    box.innerHTML = h;
  }

  // ===== Lua pattern 翻译 =====
  function toLuaPattern(pat) {
    var out = '', i = 0, notes = [];
    var lut = { d: '%d', D: '%D', w: '%w', W: '%W', s: '%s', S: '%S', n: '\\n', r: '\\r', t: '\\t', b: '\\b' };
    var magic = '.^$*+?-()[]%';
    while (i < pat.length) {
      var c = pat[i];
      if (c === '\\') {
        var n = pat[i + 1] || '';
        if (lut[n]) out += lut[n];
        else if (n === 'u' || n === 'x') { notes.push('\\' + n + ' 转义在 Lua 中不受支持，请改写为实际字符'); out += '\\' + n; }
        else if (/[1-9]/.test(n)) { notes.push('反向引用 \\' + n + ' 在 Lua pattern 中不支持（需要用循环多次匹配）'); out += n; }
        else if (magic.indexOf(n) >= 0) out += '%' + n;
        else out += n;
        i += 2; continue;
      }
      if (c === '[') {
        var j = i + 1, body = '[';
        if (pat[j] === '^') { body += '^'; j++; }
        if (pat[j] === ']') { body += ']'; j++; }
        while (j < pat.length && pat[j] !== ']') {
          if (pat[j] === '\\' && j + 1 < pat.length) {
            var e = pat[j + 1];
            var mapc = { d: '0-9', w: 'A-Za-z0-9_', s: ' \t\r\n' };
            if (mapc[e]) body += mapc[e]; else if (e === ']' || e === '^' || e === '-' || e === '%') body += '%' + e; else body += e;
            j += 2;
          } else { body += pat[j]; j++; }
        }
        if (j >= pat.length) { notes.push('字符集 [ 没有闭合'); out += body; break; }
        out += body + ']'; i = j + 1; continue;
      }
      if (c === '{') {
        var m = /^\{(\d+)(?:,(\d*))?\}/.exec(pat.slice(i));
        if (m) { notes.push('Lua pattern 不支持 {n,m} 重复次数（' + m[0] + '），请用 + / * / - 近似或改写'); i += m[0].length; continue; }
      }
      if (c === '|') { notes.push('Lua pattern 不支持 | 分支，请拆成多个模式分别匹配或用 Lua 代码判断'); i++; continue; }
      if (c === '?' && pat[i - 1] !== '(') { // JS 可选/懒惰，Lua 语义不同
        if (pat[i - 1] === '*' || pat[i - 1] === '+' || pat[i - 1] === '-') { notes.push('懒惰量词（' + pat[i - 1] + '?）：Lua 中用 ' + (pat[i - 1] === '+' ? '-' : pat[i - 1]) + ' 表示最短匹配'); out = out.slice(0, -1) + (pat[i - 1] === '+' ? '-' : pat[i - 1]); i++; continue; }
      }
      if (c === '(' && pat.slice(i, i + 2) === '(?') {
        if (pat.slice(i, i + 3) === '(?:') { i += 3; continue; }
        notes.push('零宽断言 / 命名分组在 Lua pattern 中不支持，请改用 Lua 代码判断'); i = pat.indexOf(')', i) >= 0 ? pat.indexOf(')', i) + 1 : pat.length; continue;
      }
      if (c === '^' || c === '$' || c === '*' || c === '+' || c === '-' || c === '.' || c === '(' || c === ')' || c === '[' || c === ']') { out += c; i++; continue; }
      if (magic.indexOf(c) >= 0) out += '%' + c; else out += c;
      i++;
    }
    return { lua: out, notes: notes };
  }
  function renderLua() {
    var pat = $('#pat').value;
    if (!pat) { $('#luaPat').textContent = ''; $('#luaNote').textContent = '请先输入正则表达式。'; return; }
    var r = toLuaPattern(pat);
    $('#luaPat').textContent = r.lua || '（空）';
    $('#luaNote').innerHTML = r.notes.length ? '<b>注意：</b>' + r.notes.map(esc).join('；') : '未发现 Lua 不支持的语法（仅做语法翻译，建议在 Lua 中实测：string.find / string.gsub）。';
  }

  // ===== Worker 匹配（防灾难性回溯卡死） =====
  var WORKER_SRC = [
    'self.onmessage=function(ev){',
    'var d=ev.data,t0=performance.now();',
    'try{',
    'var reAll=new RegExp(d.pat,d.flags.indexOf("g")>=0?d.flags:d.flags+"g");',
    'var ms=[],m,guard=0,trunc=false;',
    'while((m=reAll.exec(d.text))!==null){',
    ' ms.push({index:m.index,end:m.index+m[0].length,value:m[0],groups:Array.prototype.slice.call(m,1),named:m.groups||null});',
    ' if(m[0]==="")reAll.lastIndex++;',
    ' if(++guard>=d.limit){trunc=true;break;}',
    '}',
    'var replaced=null,repErr=null;',
    'try{var rr=new RegExp(d.pat,d.flags);replaced=d.text.replace(rr,d.repl);}catch(e2){repErr=e2.message;}',
    'self.postMessage({ok:true,matches:ms,truncated:trunc,replaced:replaced,repErr:repErr,elapsed:performance.now()-t0});',
    '}catch(e){self.postMessage({ok:false,error:e.message||String(e)});}',
    '};'
  ].join('\n');

  function finishRender(text, data, flags, elapsed, timedOut) {
    matches = data.matches || [];
    // 高亮
    var h = '', last = 0;
    matches.slice(0, HIGHLIGHT_LIMIT).forEach(function (x, i) {
      if (x.index < last) return;
      h += esc(text.slice(last, x.index));
      h += '<mark class="re-hit" title="匹配 #' + (i + 1) + '">' + esc(x.value || '∅') + '</mark>';
      last = x.end;
    });
    h += esc(text.slice(last));
    $('#hl').innerHTML = h || '<span class="hint">（测试文本为空）</span>';
    // 表格
    var maxGroup = 0; matches.forEach(function (x) { maxGroup = Math.max(maxGroup, x.groups.length); });
    var th = '<thead><tr><th>#</th><th>位置</th><th>匹配内容</th>' + Array.from({ length: maxGroup }, function (_, i) { return '<th>分组 $' + (i + 1) + '</th>'; }).join('') + '<th>命名分组</th></tr></thead><tbody>';
    if (!matches.length) th += '<tr><td colspan="' + (4 + maxGroup) + '" class="muted" style="padding:12px">没有匹配到任何内容</td></tr>';
    matches.slice(0, TABLE_LIMIT).forEach(function (x, i) {
      var named = x.named ? Object.keys(x.named).map(function (k) { return k + '=' + (x.named[k] === undefined ? '—' : x.named[k]); }).join(', ') : '—';
      th += '<tr><td class="num">' + (i + 1) + '</td><td class="num">' + x.index + '–' + x.end + '</td><td class="mono">' + esc(x.value === '' ? '（空匹配）' : x.value) + '</td>' +
        x.groups.map(function (g) { return '<td class="mono">' + (g === undefined ? '<span class="muted">—</span>' : esc(g)) + '</td>'; }).join('') +
        '<td class="mono">' + esc(named) + '</td></tr>';
    });
    th += '</tbody>';
    $('#mTbl').innerHTML = th;
    $('#matchMeta').textContent = matches.length + ' 处' + (data.truncated ? '（已达上限 ' + MATCH_LIMIT + '，已截断）' : '') + (matches.length > TABLE_LIMIT ? '（表格仅显示前 ' + TABLE_LIMIT + ' 条，导出包含全部）' : '') + ' · /' + flags + '/ · ' + (timedOut ? '超时' : Math.round(elapsed) + ' ms');
    if (timedOut) {
      $('#status').className = 'pill bad'; $('#status').textContent = '匹配超时，已中止';
      $('#hl').innerHTML = '<span style="color:var(--red)">匹配超过 ' + $('#timeout').value + ' ms 仍未结束，已中止。可能是灾难性回溯：请减少嵌套量词（如 (a+)+）、加锚点或缩小文本范围。</span>';
      $('#mTbl').innerHTML = '';
      $('#matchMeta').textContent = '已超时 · /' + flags + '/';
    } else {
      $('#status').className = 'pill ' + (matches.length ? 'good' : '');
      $('#status').textContent = matches.length ? '匹配 ' + matches.length + ' 处' + (data.truncated ? '+' : '') : '无匹配';
    }
    // 替换预览
    if (data.replaced !== null && data.replaced !== undefined) {
      lastReplaced = data.replaced;
      $('#replOut').value = data.replaced;
      var diff = matches.length ? (flags.indexOf('g') >= 0 ? matches.length : Math.min(1, matches.length)) : 0;
      $('#replMeta').textContent = data.repErr ? '替换表达式错误：' + data.repErr : '已替换 ' + diff + ' 处 · ' + data.replaced.length + ' 字符';
    } else {
      lastReplaced = null;
      $('#replOut').value = '';
      $('#replMeta').textContent = data.repErr ? '替换表达式错误：' + data.repErr : '—';
    }
  }

  function runSync(text, pat, flags, repl) {
    var reAll = new RegExp(pat, flags.indexOf('g') >= 0 ? flags : flags + 'g');
    var ms = [], m, guard = 0, trunc = false, t0 = performance.now();
    while ((m = reAll.exec(text)) !== null) {
      ms.push({ index: m.index, end: m.index + m[0].length, value: m[0], groups: m.slice(1), named: m.groups || null });
      if (m[0] === '') reAll.lastIndex++;
      if (++guard >= MATCH_LIMIT) { trunc = true; break; }
    }
    var replaced = null, repErr = null;
    try { replaced = text.replace(new RegExp(pat, flags), repl); } catch (e) { repErr = e.message; }
    return { ok: true, matches: ms, truncated: trunc, replaced: replaced, repErr: repErr, elapsed: performance.now() - t0 };
  }

  function run() {
    var pat = $('#pat').value, text = $('#text').value, flags = getFlags(), repl = $('#repl').value;
    $('#textMeta').textContent = text.length + ' 字符';
    renderExplain(pat);
    renderLua();
    if (!pat) {
      $('#status').className = 'pill acc'; $('#status').textContent = '请输入正则';
      $('#hl').textContent = text; $('#mTbl').innerHTML = ''; $('#matchMeta').textContent = '0 处';
      $('#replOut').value = ''; $('#replMeta').textContent = '—'; matches = []; lastReplaced = null;
      return;
    }
    var reTest;
    try { reTest = new RegExp(pat, flags); } catch (e) {
      $('#status').className = 'pill bad'; $('#status').textContent = '语法错误';
      $('#hl').innerHTML = '<span style="color:var(--red)">正则语法错误：' + esc(e.message) + '</span>';
      $('#mTbl').innerHTML = ''; $('#matchMeta').textContent = '—'; matches = [];
      $('#replOut').value = ''; $('#replMeta').textContent = '语法错误';
      return;
    }
    var mySeq = ++runSeq;
    if (curWorker) { try { curWorker.terminate(); } catch (e) { } curWorker = null; }
    var timeout = Math.max(50, parseInt($('#timeout').value, 10) || 1000);
    var useWorker = typeof Worker !== 'undefined';
    if (!useWorker) {
      try { var r = runSync(text, pat, flags, repl); if (mySeq === runSeq) finishRender(text, r, flags, r.elapsed, false); }
      catch (e) { $('#status').className = 'pill bad'; $('#status').textContent = '运行错误'; $('#hl').innerHTML = '<span style="color:var(--red)">' + esc(e.message) + '</span>'; }
      return;
    }
    $('#status').className = 'pill'; $('#status').textContent = '匹配中…';
    var w, url;
    try {
      url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      w = new Worker(url);
    } catch (e) {
      try { var r2 = runSync(text, pat, flags, repl); if (mySeq === runSeq) finishRender(text, r2, flags, r2.elapsed, false); } catch (e3) { }
      return;
    }
    curWorker = w;
    var done = false;
    var timer = setTimeout(function () {
      if (done) return; done = true;
      try { w.terminate(); } catch (e) { }
      if (curWorker === w) curWorker = null;
      if (mySeq !== runSeq) return;
      finishRender(text, { matches: [], truncated: false, replaced: null, repErr: null }, flags, timeout, true);
    }, timeout);
    w.onmessage = function (ev) {
      if (done) return; done = true;
      clearTimeout(timer);
      try { w.terminate(); } catch (e) { }
      if (curWorker === w) curWorker = null;
      if (mySeq !== runSeq) return;
      var d = ev.data;
      if (!d.ok) {
        $('#status').className = 'pill bad'; $('#status').textContent = '语法错误';
        $('#hl').innerHTML = '<span style="color:var(--red)">正则语法错误：' + esc(d.error) + '</span>';
        $('#mTbl').innerHTML = ''; $('#matchMeta').textContent = '—'; matches = [];
        $('#replOut').value = ''; $('#replMeta').textContent = '—';
        return;
      }
      finishRender(text, d, flags, d.elapsed, false);
    };
    w.onerror = function () {
      if (done) return; done = true; clearTimeout(timer);
      try { w.terminate(); } catch (e) { }
      if (curWorker === w) curWorker = null;
      if (mySeq !== runSeq) return;
      try { var r3 = runSync(text, pat, flags, repl); if (mySeq === runSeq) finishRender(text, r3, flags, r3.elapsed, false); } catch (e) { }
    };
    try { w.postMessage({ pat: pat, flags: flags, text: text, repl: repl, limit: MATCH_LIMIT }); }
    catch (e) { clearTimeout(timer); done = true; try { w.terminate(); } catch (e2) { } }
  }

  function applyReplInput() { run(); }

  // 结果导出
  function exportRows() {
    var maxGroup = 0; matches.forEach(function (x) { maxGroup = Math.max(maxGroup, x.groups.length); });
    var head = ['#', 'start', 'end', 'value'];
    for (var i = 1; i <= maxGroup; i++) head.push('$' + i);
    head.push('named');
    return matches.map(function (x, i) {
      var row = [i + 1, x.index, x.end, x.value];
      for (var g = 0; g < maxGroup; g++) row.push(x.groups[g] === undefined ? '' : x.groups[g]);
      var named = x.named ? Object.keys(x.named).map(function (k) { return k + '=' + (x.named[k] === undefined ? '' : x.named[k]); }).join('; ') : '';
      row.push(named);
      return row;
    });
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  $('#cpMatches').onclick = function () {
    if (!matches.length) { GK.toast('没有匹配结果可复制', 'err'); return; }
    GK.copy(matches.map(function (x) { return x.value; }).join('\n'));
  };
  $('#expTxt').onclick = function () {
    if (!matches.length) { GK.toast('没有匹配结果可导出', 'err'); return; }
    GK.download('matches.txt', matches.map(function (x) { return x.value; }).join('\n'), 'text/plain;charset=utf-8');
  };
  $('#expCsv').onclick = function () {
    if (!matches.length) { GK.toast('没有匹配结果可导出', 'err'); return; }
    var maxGroup = 0; matches.forEach(function (x) { maxGroup = Math.max(maxGroup, x.groups.length); });
    var head = ['#', 'start', 'end', 'value'].concat(Array.from({ length: maxGroup }, function (_, i) { return '$' + (i + 1); })).concat(['named']);
    var lines = [head].concat(exportRows()).map(function (r) { return r.map(csvCell).join(','); });
    GK.download('matches.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
  };
  $('#expJson').onclick = function () {
    if (!matches.length) { GK.toast('没有匹配结果可导出', 'err'); return; }
    var maxGroup = 0; matches.forEach(function (x) { maxGroup = Math.max(maxGroup, x.groups.length); });
    var rows = matches.map(function (x, i) {
      var o = { index: i + 1, start: x.index, end: x.end, value: x.value, groups: x.groups, named: x.named || null };
      return o;
    });
    GK.download('matches.json', JSON.stringify({ pattern: $('#pat').value, flags: getFlags(), count: matches.length, matches: rows }, null, 2), 'application/json');
  };
  $('#cpRepl').onclick = function () { if (lastReplaced === null) { GK.toast('没有替换结果可复制', 'err'); return; } GK.copy(lastReplaced); };

  // 事件
  $('#tplList').addEventListener('click', function (e) {
    var del = e.target.closest('.tpl-del');
    if (del) { e.stopPropagation(); customTpl.splice(+del.dataset.i, 1); saveCustom(); renderTpl(); GK.toast('已删除自定义模板'); return; }
    var b = e.target.closest('.tpl-item'); if (b) useTpl(b.dataset.c === '1', +b.dataset.i);
  });
  $('#tplSearch').addEventListener('input', renderTpl);
  $('#tplAdd').onclick = function () {
    var pat = $('#pat').value.trim();
    if (!pat) { GK.toast('请先输入正则表达式', 'err'); return; }
    var name = prompt('模板名称（例如：物品配置 ID）', '自定义模板 ' + (customTpl.length + 1));
    if (name === null) return;
    name = name.trim() || ('自定义模板 ' + (customTpl.length + 1));
    customTpl.unshift({ name: name, tag: '自定义', pat: pat, flags: getFlags(), sample: $('#text').value, desc: '用户保存的自定义模板，点击即可载入正则与示例文本。' });
    saveCustom(); renderTpl(); GK.toast('已保存为自定义模板');
  };
  $('#flags').addEventListener('click', function (e) { var b = e.target.closest('button[data-f]'); if (!b) return; b.classList.toggle('on'); run(); });
  root.addEventListener('input', function (e) {
    if (e.target.id === 'pat' || e.target.id === 'text' || e.target.id === 'repl') run();
  });
  $('#timeout').addEventListener('change', function () { run(); });
  $('#clear').onclick = function () { $('#text').value = ''; run(); };
  $('#cpPat').onclick = function () { if (!$('#pat').value) { GK.toast('正则为空', 'err'); return; } GK.copy('/' + $('#pat').value + '/' + getFlags()); };
  $('#toLua').onclick = function () { var box = $('#luaBox'); box.style.display = box.style.display === 'none' ? 'block' : 'none'; renderLua(); };
  $('#cpLua').onclick = function () { var t = $('#luaPat').textContent; if (!t) { GK.toast('没有可复制的 Lua pattern', 'err'); return; } GK.copy(t); };
  ctx.onCleanup(function () { if (curWorker) { try { curWorker.terminate(); } catch (e) { } curWorker = null; } });

  loadCustom();
  renderTpl();
  run();
});