/* 颜色对比度校验器 v2：alpha 解析/合成、渐变与图片背景、APCA、文字/背景双向建议、批量校验、导出报告、字号/描边/粗体预览 */
GK.registerTool('contrast-check', function (root, ctx) {
  root.innerHTML = `
  <style>
    #wcgTbl { table-layout: fixed; width: 100%; }
    #wcgTbl th:nth-child(1), #wcgTbl td:nth-child(1) { width: auto; }
    #wcgTbl th:nth-child(2), #wcgTbl td:nth-child(2) { width: 76px; white-space: nowrap; }
    #wcgTbl th:nth-child(3), #wcgTbl td:nth-child(3) { width: 66px; white-space: nowrap; }
    #wcgTbl td { padding: 5px 8px; }
    #wcgTbl .wcg-name { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
    #wcgTbl .wcg-req { font-family: var(--mono); font-size: 10.5px; color: var(--sub); white-space: nowrap; }
    #wcgTbl .wcg-desc { font-size: 10.5px; color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
    #wcgTbl .pill, #batchTbl .pill { white-space: nowrap; }
  </style>
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">颜色设置 <small>FOREGROUND / BACKGROUND</small><span class="ph-r"><button class="btn xs ghost" id="swap">⇄ 交换</button></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end;gap:12px">
            <div class="f" style="margin:0;flex:1"><span>文字色 <em>支持 #HEX、8 位 HEX、rgb()、rgba()</em></span>
              <div style="display:flex;gap:6px;align-items:center"><input type="color" id="fgPick" value="#7C8698" style="width:42px;height:34px;padding:2px;flex:none"><input type="text" id="fgHex" class="mono" value="#7C8698" style="font-family:var(--mono)" spellcheck="false"></div>
            </div>
            <div class="f" style="margin:0;flex:1"><span>背景色 <em>可带透明度，如 rgba(20,22,25,.9)</em></span>
              <div style="display:flex;gap:6px;align-items:center"><input type="color" id="bgPick" value="#1B1E23" style="width:42px;height:34px;padding:2px;flex:none"><input type="text" id="bgHex" class="mono" value="#1B1E23" style="font-family:var(--mono)" spellcheck="false"></div>
            </div>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end;gap:12px;flex-wrap:wrap">
            <label class="f" style="flex:1;min-width:150px;margin:0"><span>底层画布色 <em>半透明面板叠加在它上面</em></span><input type="text" id="canvasBg" class="mono" value="#0E1116" spellcheck="false"></label>
            <label class="chk" style="flex:none;margin-bottom:4px"><input type="checkbox" id="gradOn"> 渐变背景</label>
            <label class="f" id="grad2Wrap" style="flex:1;min-width:150px;margin:0;display:none"><span>渐变终点色</span><input type="text" id="bg2Hex" class="mono" value="#3A4150" spellcheck="false"></label>
            <label class="btn sm ghost" style="cursor:pointer;flex:none;margin-bottom:1px">图片背景<input type="file" id="bgImg" accept="image/*" style="display:none"></label>
            <button class="btn sm ghost" id="clearImg" style="flex:none;display:none">清除图片</button>
          </div>
          <div class="rowf" style="margin-top:12px;align-items:center;flex-wrap:wrap">
            <span class="mini-label" style="margin:0">常用组合</span>
            <button class="btn xs ghost" data-fg="#FFFFFF" data-bg="#141619">深底白字</button>
            <button class="btn xs ghost" data-fg="#1B1E23" data-bg="#F5F6F8">浅底深字</button>
            <button class="btn xs ghost" data-fg="#FFFFFF" data-bg="#F2611A">橙色按钮</button>
            <button class="btn xs ghost" data-fg="#8A94A6" data-bg="#1B1E23">深底辅助文字</button>
            <button class="btn xs ghost" data-fg="#7A7F8A" data-bg="#FBFBFC">浅底辅助文字</button>
            <button class="btn xs ghost" data-fg="rgba(255,255,255,0.9)" data-bg="rgba(27,30,35,0.85)">半透明面板</button>
          </div>
          <div class="tnote" id="parseNote" style="margin-top:10px">支持 #RGB / #RRGGBB / #RRGGBBAA / rgb() / rgba()；半透明颜色会按「底层画布色」合成后再算实际对比度。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">对比度结果 <small>WCAG 2 + APCA</small></div>
        <div class="tpanel-b">
          <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
            <div style="flex:none">
              <div id="bigRatio" style="font-family:var(--mono);font-size:40px;font-weight:800;line-height:1;letter-spacing:-.02em">—</div>
              <div class="mini-label" style="margin-top:6px">WCAG 对比度（取最差背景 <span id="ratioRange">—</span>）</div>
            </div>
            <div style="flex:1;min-width:230px">
              <div id="grade" class="pill">—</div>
              <div class="hint" id="gradeText" style="margin-top:8px"></div>
              <div style="height:8px;border-radius:4px;background:var(--panel2);margin-top:10px;overflow:hidden;border:1px solid var(--line)"><div id="bar" style="height:100%;width:0;background:var(--accent);transition:width .15s"></div></div>
              <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:10px;color:var(--dim);margin-top:3px"><span>1:1</span><span>3:1</span><span>4.5:1</span><span>7:1</span><span>21:1</span></div>
            </div>
            <div style="flex:none;min-width:120px;padding-left:14px;border-left:1px solid var(--line)">
              <div id="bigApca" style="font-family:var(--mono);font-size:28px;font-weight:800;line-height:1">—</div>
              <div class="mini-label" style="margin-top:5px">APCA Lc（绝对值越大越好）</div>
              <div class="pill" id="apcaGrade" style="margin-top:6px">—</div>
            </div>
          </div>
          <div class="tbl-wrap" style="margin-top:14px">
            <table class="tbl" id="wcgTbl"><thead><tr><th>场景与要求</th><th class="num">当前</th><th>判定</th></tr></thead><tbody id="wcgBody"></tbody></table>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">批量校验整套配色 <small>BATCH CHECK</small><span class="ph-r"><button class="btn xs ghost" id="batchSample">载入示例</button><button class="btn xs ghost" id="batchRun">校验</button><button class="btn xs ghost" id="dlReport">导出报告</button></span></div>
        <div class="tpanel-b">
          <label class="f"><span>每行一组：<span class="mono">名称, 文字色, 背景色</span>（或 <span class="mono">文字色, 背景色</span>），支持逗号 / Tab 分隔，颜色支持 HEX / 8 位 HEX / rgb() / rgba()</span>
            <textarea id="batchInput" class="code" rows="3" spellcheck="false" placeholder="标题文字, #FFFFFF, #141619&#10;正文文字, #CBD5E1, #1B1E23&#10;辅助文字, #8A94A6, #1B1E23"></textarea></label>
          <div class="tbl-wrap" style="margin-top:8px;max-height:220px"><table class="tbl" id="batchTbl"><thead><tr><th>名称</th><th>文字色</th><th>背景色</th><th class="num">对比度</th><th>WCAG AA</th><th>APCA Lc</th></tr></thead><tbody id="batchBody"><tr><td colspan="6" class="muted">点「校验」开始批量检查</td></tr></tbody></table></div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">实时预览 <small>PREVIEW</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <label class="f" style="flex:none;width:96px;margin:0"><span>正文字号 px</span><input type="number" id="pvSize" value="14" min="8" max="72" step="1"></label>
            <label class="f" style="flex:none;width:96px;margin:0"><span>描边宽度 px</span><input type="number" id="pvStroke" value="0" min="0" max="6" step="0.5"></label>
            <label class="chk" style="margin-bottom:4px"><input type="checkbox" id="pvBold"> 粗体</label>
            <label class="f" style="flex:1;min-width:120px;margin:0"><span>预览文字</span><input type="text" id="pvText" value="击败暗渊狼后获得暮铁矿 ×3 与丝线 ×1，可在锻造铺打造更高级的武器和铠甲。"></label>
          </div>
          <div id="pv" style="border-radius:8px;padding:18px 20px;border:1px solid var(--line);transition:.15s;background-size:cover;background-position:center">
            <div id="pvTitle" style="font-size:24px;font-weight:800;line-height:1.25;margin-bottom:8px">Aa 标题：星原冒险</div>
            <div id="pvBody" style="font-size:14px;line-height:1.7">正文示例：击败暗渊狼后获得暮铁矿 ×3 与丝线 ×1，可在锻造铺打造更高级的武器和铠甲。</div>
            <div id="pvSmall" style="font-size:12px;line-height:1.6;margin-top:8px;opacity:.95">辅助说明文字：按 Esc 可退出全屏模式。</div>
            <div style="margin-top:12px;display:flex;gap:8px"><span id="pvBtn" style="display:inline-block;padding:7px 16px;border-radius:5px;font-size:13px;font-weight:700;border:1px solid currentColor">开始游戏</span></div>
          </div>
          <div class="hint" style="margin-top:10px">提示：18pt（24px）以上或 14pt（约 18.7px）粗体属于 WCAG 定义的“大字”，达标线可放宽到 3:1。描边会加粗文字轮廓，实际可读性略好于纯色对比。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">替代色建议 <small>ADJUST LIGHTNESS</small><span class="ph-r"><span class="pill" id="sugPill">—</span></span></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:center;gap:8px;margin-bottom:10px">
            <span class="mini-label" style="margin:0">调整方向</span>
            <div class="seg" id="sugDir"><button data-d="fg" class="on">调整文字色</button><button data-d="bg">固定文字色 · 反推背景色</button></div>
          </div>
          <div class="hint" id="sugHint" style="margin-bottom:10px">保持文字色的色相与饱和度，只调整明度，找到刚好达标且最接近原色的方案。</div>
          <div id="sugList"></div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var C = GK.color;
  var state = { fgText: '#7C8698', bgText: '#1B1E23', bg2Text: '#3A4150', canvasText: '#0E1116', grad: false, img: null, imgPts: null, dir: 'fg', pvSize: 14, pvStroke: 0, pvBold: false };
  var batchRows = [];
  var LEVELS = [
    { name: 'AA 正文', req: 4.5, short: '普通正文（小字）', desc: '普通大小正文（小于 18pt 或非粗体）最低要求' },
    { name: 'AAA 正文', req: 7, short: '长文阅读 · 增强级', desc: '增强级，长文阅读、关键信息推荐达到' },
    { name: 'AA 大字', req: 3, short: '18pt+ / 14pt 粗体', desc: '18pt 以上或 14pt 粗体的标题与大字' },
    { name: 'AAA 大字', req: 4.5, short: '增强级大字', desc: '增强级大字标准' },
    { name: 'UI 组件 / 图形', req: 3, short: '按钮边框 / 图标', desc: '按钮边框、图标、输入框轮廓等非文本元素' }
  ];
  function hex2(n) { return Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0'); }
  function rgbToHex(rgb) { return ('#' + hex2(rgb.r) + hex2(rgb.g) + hex2(rgb.b)).toUpperCase(); }
  function parseAny(v) {
    v = String(v == null ? '' : v).trim(); var m;
    if ((m = v.match(/^#?([0-9a-fA-F]{3})$/))) return { r: parseInt(m[1][0] + m[1][0], 16), g: parseInt(m[1][1] + m[1][1], 16), b: parseInt(m[1][2] + m[1][2], 16), a: 1 };
    if ((m = v.match(/^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/))) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: m[2] ? parseInt(m[2], 16) / 255 : 1 };
    if ((m = v.match(/^rgba?\(([^)]+)\)$/i))) {
      var p = m[1].split(/[,/\s]+/).filter(Boolean).map(function (x) { var q = parseFloat(x); return isFinite(q) ? q : 0; });
      if (p.length >= 3) return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? Math.max(0, Math.min(1, p[3])) : 1 };
    }
    return null;
  }
  function comp(fg, bg) { var a = fg.a == null ? 1 : fg.a; return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }; }
  function lumOf(c) { return C.luminance(Math.max(0, Math.min(255, c.r)), Math.max(0, Math.min(255, c.g)), Math.max(0, Math.min(255, c.b))); }
  function ratioOf(a, b) { var l1 = lumOf(a), l2 = lumOf(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function apca(fg, bg) {
    function y(c) { return 0.2126729 * Math.pow(Math.max(0, c.r) / 255, 2.4) + 0.7151522 * Math.pow(Math.max(0, c.g) / 255, 2.4) + 0.0721750 * Math.pow(Math.max(0, c.b) / 255, 2.4); }
    var ty = y(fg), by = y(bg), s, out;
    if (by > ty) { s = Math.pow(by, 0.56) - Math.pow(ty, 0.57); out = s < 0.1 ? 0 : (s - 0.027) * 100; }
    else { s = Math.pow(by, 0.65) - Math.pow(ty, 0.62); out = s > -0.1 ? 0 : (s + 0.027) * 100; }
    return Math.round(out * 10) / 10;
  }
  function cssOf(c, keepAlpha, a) { return 'rgba(' + Math.round(c.r) + ', ' + Math.round(c.g) + ', ' + Math.round(c.b) + ', ' + (a == null ? 1 : a) + ')'; }

  function backgrounds() {
    var canvas = parseAny(state.canvasText) || { r: 14, g: 17, b: 22, a: 1 };
    var bg = parseAny(state.bgText) || { r: 27, g: 30, b: 35, a: 1 };
    if (state.img && state.imgPts && state.imgPts.length) {
      // 图片背景：在采样像素里取与文字亮度对比最差、最好各一个代表
      var fg0 = parseAny(state.fgText) || { r: 0, g: 0, b: 0, a: 1 };
      var worst = null, best = null, wr = 1e9, br = -1;
      state.imgPts.forEach(function (pt) {
        var rr = ratioOf(comp(fg0, pt), pt);
        if (rr < wr) { wr = rr; worst = pt; }
        if (rr > br) { br = rr; best = pt; }
      });
      return { list: [worst, best], labels: ['最差像素', '最好像素'], type: 'image' };
    }
    if (state.grad) {
      var bg2 = parseAny(state.bg2Text) || bg;
      var arr = [];
      for (var i = 0; i <= 4; i++) {
        var t = i / 4, mixed = { r: bg.r + (bg2.r - bg.r) * t, g: bg.g + (bg2.g - bg.g) * t, b: bg.b + (bg2.b - bg.b) * t, a: (bg.a == null ? 1 : bg.a) * (1 - t) + (bg2.a == null ? 1 : bg2.a) * t };
        arr.push(comp(mixed, canvas));
      }
      return { list: arr, labels: arr.map(function (_, i) { return '渐变 ' + i * 25 + '%'; }), type: 'grad' };
    }
    return { list: [comp(bg, canvas)], labels: ['背景'], type: 'solid' };
  }
  function evaluate(fgParsed, bgInfo) {
    var list = bgInfo.list, res = [];
    list.forEach(function (b) { var f = comp(fgParsed, b); res.push({ fg: f, bg: b, ratio: ratioOf(f, b), apca: apca(f, b) }); });
    var worst = res[0], bestAcc = res[0];
    res.forEach(function (r) { if (r.ratio < worst.ratio) worst = r; if (Math.abs(r.apca) > Math.abs(bestAcc.apca)) bestAcc = r; });
    return { res: res, worst: worst, apca: bestAcc.apca, ratio: worst.ratio, bgInfo: bgInfo };
  }
  function syncPickers() {
    var fg = parseAny(state.fgText), bg = parseAny(state.bgText);
    var canvas = parseAny(state.canvasText) || { r: 14, g: 17, b: 22, a: 1 };
    if (fg) $('#fgPick').value = rgbToHex(fg);
    if (bg) $('#bgPick').value = rgbToHex(comp(bg, canvas));
  }
  function pvBgCss() {
    if (state.img) return 'url(' + state.img + ') center/cover no-repeat';
    if (state.grad) {
      var bg = state.bgText, bg2 = state.bg2Text;
      return 'linear-gradient(90deg, ' + bg + ', ' + bg2 + ')';
    }
    return state.bgText;
  }
  function render() {
    syncPickers();
    var fgP = parseAny(state.fgText), bgP = parseAny(state.bgText);
    var note = $('#parseNote');
    if (!fgP || !bgP) { note.className = 'tnote err'; note.style.display = ''; note.textContent = '颜色格式无法识别：请使用 #RGB、#RRGGBB、#RRGGBBAA、rgb() 或 rgba()。'; return; }
    note.className = 'tnote'; note.style.display = 'none';
    var bgInfo = backgrounds(), ev = evaluate(fgP, bgInfo);
    var ratio = ev.ratio, worstFg = ev.worst.fg, worstBg = ev.worst.bg;
    state._worstBg = worstBg; state._worstFg = worstFg; state._lastEval = ev;
    var r2 = Math.round(ratio * 100) / 100;
    $('#bigRatio').textContent = r2.toFixed(2) + ' : 1';
    var rr = ev.res.map(function (r) { return r.ratio; });
    $('#ratioRange').textContent = ev.res.length > 1 ? ('范围 ' + Math.min.apply(null, rr).toFixed(2) + ' ~ ' + Math.max.apply(null, rr).toFixed(2) + ':1') : '';
    var grade, cls, gtext;
    if (ratio >= 7) { grade = 'AAA 通过'; cls = 'good'; gtext = '对比度非常充足，正文与大字均达到最高级别 AAA。'; }
    else if (ratio >= 4.5) { grade = 'AA 通过'; cls = 'good'; gtext = '正文达到 AA 标准；若想达到 AAA（7:1）可参考右侧替代色。'; }
    else if (ratio >= 3) { grade = '仅大字 / UI 通过'; cls = 'warn'; gtext = '正文不达标（需要 4.5:1），仅适合大号标题、图标或 UI 轮廓。'; }
    else { grade = '不达标'; cls = 'bad'; gtext = '对比度偏低，文字会难以阅读，请更换颜色或采用右侧替代色。'; }
    var g = $('#grade'); g.className = 'pill ' + cls; g.textContent = grade;
    $('#gradeText').textContent = gtext + (bgInfo.type !== 'solid' ? '（多背景已按最差位置判定）' : '');
    var pct = Math.max(0, Math.min(1, (ratio - 1) / 20)) * 100;
    $('#bar').style.width = pct + '%'; $('#bar').style.background = ratio >= 4.5 ? 'var(--green, #1E9E6A)' : ratio >= 3 ? 'var(--yellow, #D98A00)' : 'var(--red)';
    // APCA
    $('#bigApca').textContent = (ev.apca >= 0 ? '+' : '') + ev.apca.toFixed(1) + ' Lc';
    var absA = Math.abs(ev.apca), ag = absA >= 75 ? '优秀（正文推荐 ≥75）' : absA >= 60 ? '合格（正文约 ≥60）' : absA >= 45 ? '仅大字 / 标题' : '偏低';
    $('#apcaGrade').textContent = ag; $('#apcaGrade').className = 'pill ' + (absA >= 60 ? 'good' : absA >= 45 ? 'warn' : 'bad');

    // 判定表（场景与要求合并成一列，保证窄栏下不折行、首屏能看到全部等级）
    var h = '';
    LEVELS.forEach(function (lv) {
      var ok = ratio >= lv.req - 1e-9;
      h += '<tr><td><div class="wcg-name"><b>' + lv.name + '</b><span class="wcg-req">≥ ' + lv.req + ':1</span></div><div class="wcg-desc" title="' + GK.esc(lv.desc) + '">' + lv.short + '</div></td><td class="num"><b>' + ratio.toFixed(2) + ':1</b></td><td><span class="pill ' + (ok ? 'good' : 'bad') + '">' + (ok ? '通过' : '未通过') + '</span></td></tr>';
    });
    if (ev.res.length > 1) {
      ev.res.forEach(function (r, i) {
        h += '<tr><td><div class="wcg-name"><b>' + bgInfo.labels[i] + '</b><span class="wcg-req">' + rgbToHex(r.bg) + '</span></div></td><td class="num">' + r.ratio.toFixed(2) + ':1</td><td><span class="pill ' + (r.ratio >= 4.5 ? 'good' : r.ratio >= 3 ? 'warn' : 'bad') + '">' + (r.ratio >= 4.5 ? 'AA' : r.ratio >= 3 ? '大字' : '不达标') + '</span></td></tr>';
      });
    }
    $('#wcgBody').innerHTML = h;

    // 预览
    var pv = $('#pv');
    pv.style.background = pvBgCss();
    var pvFg = comp(fgP, worstBg);
    pv.style.color = cssOf(pvFg, 1, fgP.a == null ? 1 : fgP.a);
    var pvSize = Math.max(8, Math.min(72, parseFloat($('#pvSize').value) || 14)), pvStroke = Math.max(0, Math.min(6, parseFloat($('#pvStroke').value) || 0)), pvBold = $('#pvBold').checked;
    var bodyEl = $('#pvBody');
    bodyEl.style.fontSize = pvSize + 'px';
    bodyEl.style.fontWeight = pvBold ? '700' : '';
    bodyEl.style.webkitTextStroke = pvStroke > 0 ? pvStroke + 'px ' + cssOf(pvFg, 1, 1) : '';
    bodyEl.textContent = $('#pvText').value || '正文示例';
    $('#pvBtn').style.background = state.fgText; $('#pvBtn').style.color = state.bgText; $('#pvBtn').style.borderColor = state.fgText;

    // 替代色建议
    renderSuggest(fgP, bgP, ev);
  }
  function suggestHelp(ev, fgP, bgP) {
    var bgInfo = ev.bgInfo, dir = state.dir;
    var targets = [{ req: 3, label: '大字 / UI 3:1' }, { req: 4.5, label: 'AA 正文 4.5:1' }, { req: 7, label: 'AAA 正文 7:1' }];
    var items = [];
    if (dir === 'fg') {
      var hsl = C.rgbToHsl(fgP.r, fgP.g, fgP.b);
      var bgs = ev.res.map(function (r) { return r.bg; });
      targets.forEach(function (t) {
        var best = null;
        for (var l = 0; l <= 100; l += 0.5) {
          var rgb = C.hslToRgb(hsl.h, hsl.s, l), cand = { r: rgb.r, g: rgb.g, b: rgb.b, a: fgP.a == null ? 1 : fgP.a };
          var minR = 99, sample = null;
          bgs.forEach(function (b) { var eff = comp(cand, b), rr = ratioOf(eff, b); if (rr < minR) { minR = rr; sample = { fg: eff, bg: b }; } });
          if (minR >= t.req - 1e-9) { var d = Math.abs(l - hsl.l); if (!best || d < best.d - 1e-9) best = { d: d, l: l, hex: rgbToHex(rgb), ratio: minR, a: fgP.a, bg: sample.bg }; }
        }
        if (!best) { items.push({ fail: true, label: t.label, dir: 'fg' }); return; }
        var ex = items.find(function (x) { return x.hex === best.hex && x.dir === 'fg'; });
        if (ex) { ex.labels.push(t.label); return; }
        items.push({ hex: best.hex, alpha: best.a, ratio: best.ratio, l: best.l, labels: [t.label], already: Math.abs(best.l - hsl.l) < 0.26, dir: 'fg', text: best.hex });
      });
    } else {
      // 固定文字色，反推背景色：保持背景色相与饱和度，只调明度，找到满足最差背景要求的背景
      var b = bgP, hslB = C.rgbToHsl(b.r, b.g, b.b);
      var fixedFg = { r: fgP.r, g: fgP.g, b: fgP.b, a: fgP.a == null ? 1 : fgP.a };
      targets.forEach(function (t) {
        var best = null;
        for (var l = 0; l <= 100; l += 0.5) {
          var rgb = C.hslToRgb(hslB.h, hslB.s, l);
          // 若是半透明/渐变/图片，保持原透明度，仅换颜色
          var cand = { r: rgb.r, g: rgb.g, b: rgb.b, a: b.a == null ? 1 : b.a };
          var canvas = parseAny(state.canvasText) || { r: 14, g: 17, b: 22, a: 1 };
          var effBg = comp(cand, canvas), effFg = comp(fixedFg, effBg), rr = ratioOf(effFg, effBg);
          // 若是渐变/图片背景，还需检查原本的其它端点是否仍然达标；这里以改动后的背景为最差代表
          if (rr >= t.req - 1e-9) { var d = Math.abs(l - hslB.l); if (!best || d < best.d - 1e-9) best = { d: d, l: l, hex: rgbToHex(rgb), ratio: rr }; }
        }
        if (!best) { items.push({ fail: true, label: t.label, dir: 'bg' }); return; }
        var ex = items.find(function (x) { return x.hex === best.hex && x.dir === 'bg'; });
        if (ex) { ex.labels.push(t.label); return; }
        items.push({ hex: best.hex, alpha: b.a == null ? 1 : b.a, ratio: best.ratio, l: best.l, labels: [t.label], already: Math.abs(best.l - hslB.l) < 0.26, dir: 'bg', text: best.hex });
      });
    }
    return { items: items, targets: targets, hsl: dir === 'fg' ? C.rgbToHsl(fgP.r, fgP.g, fgP.b) : C.rgbToHsl(bgP.r, bgP.g, bgP.b) };
  }
  function renderSuggest(fgP, bgP, ev) {
    var sq = suggestHelp(ev, fgP, bgP), items = sq.items;
    var bgShow = cssOf(comp(bgP, parseAny(state.canvasText) || { r: 14, g: 17, b: 22, a: 1 }), 1, 1);
    if (state.dir === 'fg') $('#sugHint').textContent = '保持文字色的色相与饱和度，只调整明度，找到刚好达标且最接近原色的方案。点击「采用」替换文字色。';
    else $('#sugHint').textContent = '固定当前文字色不动，保持背景色的色相与饱和度，只调整背景明度，反推出刚好达标的背景色。点击「采用」替换背景色。';
    var curRatio = ev.ratio;
    var achieved = sq.targets.filter(function (t) { return curRatio >= t.req - 1e-9; }).map(function (t) { return t.label; });
    var unmet = sq.targets.filter(function (t) { return curRatio < t.req - 1e-9; }).map(function (t) { return t.label; });
    var allPass = unmet.length === 0;
    var firstCard = true;
    var sh = '';
    items.forEach(function (it) {
      if (it.fail) { sh += '<div class="tpanel" style="margin-bottom:8px;border-style:dashed"><div class="tpanel-b" style="padding:10px 12px;font-size:12px;color:var(--red)"><b>' + it.label + '</b>：当前' + (it.dir === 'fg' ? '背景' : '文字色') + '上无法达到，纯黑/纯白的极限也不够，建议改用另一种明度的' + (it.dir === 'fg' ? '背景' : '文字') + '色。</div></div>'; return; }
      var chipBg = it.dir === 'fg' ? bgShow : it.hex;
      var chipFg = it.dir === 'fg' ? it.hex : cssOf(fgP, 1, 1);
      var isFirst = firstCard; firstCard = false;
      var isCurrent = !!it.already;
      var isFix = !allPass && (isCurrent || isFirst);
      var ratioCls = isCurrent ? (curRatio >= 4.5 ? 'good' : curRatio >= 3 ? 'warn' : 'bad') : 'good';
      var badges = '';
      if (isCurrent) {
        badges = allPass ? '<span class="pill good">当前已达标</span>' : '<span class="pill warn">改进项</span>';
      } else {
        if (isFix) badges += '<span class="pill warn">改进项</span>';
        badges += '<span class="pill acc">建议改进色</span>';
      }
      var detail;
      if (isCurrent) {
        if (allPass) detail = '已达：' + achieved.join(' · ') + ' · 无需调整';
        else detail = '已达：' + (achieved.length ? achieved.join(' · ') : '无') + '；未达：' + unmet.join('、') + ' · 当前 ' + curRatio.toFixed(2) + ':1' + (curRatio < 4.5 ? '，正文需要 4.5:1，可采用下方改进色' : '，可按需采用下方更高对比方案');
      } else {
        detail = '可达：' + it.labels.join(' · ') + ' · ' + (it.dir === 'fg' ? '文字色' : '背景色') + ' 明度 ' + Math.round(sq.hsl.l) + '% → ' + Math.round(it.l) + '%';
      }
      sh += '<div class="sug-card' + (isFix ? ' sug-fix' : '') + '" data-sug="' + (isCurrent ? (allPass ? 'current-ok' : 'current-fix') : 'improve') + '" style="display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid ' + (isFix ? 'var(--accent)' : 'var(--line)') + ';border-radius:7px;margin-bottom:8px;background:var(--panel2)">' +
        '<div style="width:54px;height:40px;border-radius:5px;background:' + chipBg + ';color:' + chipFg + ';display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;border:1px solid var(--line2);flex:none;text-shadow:0 1px 2px rgba(0,0,0,.15)">Aa</div>' +
        '<div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-family:var(--mono);font-size:12.5px">' + it.hex + (it.dir === 'fg' && it.alpha != null && it.alpha < 0.999 ? ' α' + it.alpha.toFixed(2) : '') + '</b><span class="pill ' + ratioCls + '">' + it.ratio.toFixed(2) + ':1</span>' + badges + '</div>' +
        '<div class="hint" style="margin-top:3px">' + detail + '</div></div>' +
        '<div style="display:flex;gap:5px;flex:none"><button class="btn xs ghost" data-cp="' + it.hex + '">复制</button><button class="btn xs" data-use="' + it.hex + '" data-dir="' + it.dir + '" data-alpha="' + (it.alpha == null ? 1 : it.alpha) + '">采用</button></div></div>';
    });
    $('#sugList').innerHTML = sh;
    $('#sugPill').textContent = (state.dir === 'fg' ? '文字 ' : '背景 ') + 'H' + sq.hsl.h + '° S' + sq.hsl.s + '% L' + sq.hsl.l + '%';
  }
  function parseInput(which) {
    var id = which === 'fg' ? '#fgHex' : '#bgHex';
    var p = parseAny($(id).value);
    if (!p) { $(id).style.borderColor = 'var(--red)'; return false; }
    $(id).style.borderColor = '';
    if (which === 'fg') state.fgText = $(id).value.trim(); else state.bgText = $(id).value.trim();
    render(); return true;
  }
  $('#fgHex').addEventListener('input', function () { parseInput('fg'); });
  $('#bgHex').addEventListener('input', function () { parseInput('bg'); });
  $('#fgPick').addEventListener('input', function () { state.fgText = this.value.toUpperCase(); $('#fgHex').value = state.fgText; $('#fgHex').style.borderColor = ''; render(); });
  $('#bgPick').addEventListener('input', function () { state.bgText = this.value.toUpperCase(); $('#bgHex').value = state.bgText; $('#bgHex').style.borderColor = ''; render(); });
  $('#canvasBg').addEventListener('input', function () { if (parseAny(this.value)) { this.style.borderColor = ''; state.canvasText = this.value.trim(); render(); } else this.style.borderColor = 'var(--red)'; });
  $('#bg2Hex').addEventListener('input', function () { if (parseAny(this.value)) { this.style.borderColor = ''; state.bg2Text = this.value.trim(); render(); } else this.style.borderColor = 'var(--red)'; });
  $('#gradOn').addEventListener('change', function () { state.grad = this.checked; $('#grad2Wrap').style.display = state.grad ? '' : 'none'; render(); });
  $('#bgImg').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return; var self = this;
    GK.readFile(f, 'dataurl').then(function (url) {
      var img = new Image();
      img.onload = function () {
        var S = 32, cvs = document.createElement('canvas'); cvs.width = S; cvs.height = S; var g2 = cvs.getContext('2d');
        g2.drawImage(img, 0, 0, S, S); var d = g2.getImageData(0, 0, S, S).data, pts = [];
        for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 30) pts.push({ r: d[i], g: d[i + 1], b: d[i + 2], a: 1 });
        state.img = url; state.imgPts = pts; $('#clearImg').style.display = ''; render(); GK.toast('已用图片作为背景（按最差像素判定）');
      };
      img.onerror = function () { GK.toast('图片读取失败', 'err'); };
      img.src = url;
    });
    self.value = '';
  });
  $('#clearImg').onclick = function () { state.img = null; state.imgPts = null; this.style.display = 'none'; render(); };
  $('#swap').onclick = function () { var t = state.fgText; state.fgText = state.bgText; state.bgText = t; $('#fgHex').value = state.fgText; $('#bgHex').value = state.bgText; render(); };
  $('#sugDir').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-d]'); if (!b) return;
    state.dir = b.dataset.d;
    Array.prototype.forEach.call(root.querySelectorAll('#sugDir button'), function (x) { x.classList.toggle('on', x === b); });
    render();
    if (ctx && ctx.touchState) ctx.touchState({ undo: false });
  });
  ['pvSize', 'pvStroke', 'pvText'].forEach(function (id) { $('#' + id).addEventListener('input', render); });
  $('#pvBold').addEventListener('change', render);
  root.addEventListener('click', function (e) {
    var p = e.target.closest('[data-fg][data-bg]');
    if (p) { state.fgText = p.dataset.fg; state.bgText = p.dataset.bg; $('#fgHex').value = state.fgText; $('#bgHex').value = state.bgText; render(); return; }
    var cp = e.target.closest('[data-cp]'); if (cp) { GK.copy(cp.dataset.cp); GK.toast('已复制 ' + cp.dataset.cp); return; }
    var use = e.target.closest('[data-use]');
    if (use) {
      var hex = use.dataset.use, alpha = parseFloat(use.dataset.alpha);
      var val = alpha != null && alpha < 0.999 ? 'rgba(' + parseAny(hex).r + ', ' + parseAny(hex).g + ', ' + parseAny(hex).b + ', ' + Math.round(alpha * 1000) / 1000 + ')' : hex;
      if (use.dataset.dir === 'bg') { state.bgText = val; $('#bgHex').value = val; } else { state.fgText = val; $('#fgHex').value = val; }
      render(); GK.toast('已采用 ' + val);
    }
  });

  function runBatch() {
    batchRows = [];
    String($('#batchInput').value || '').split(/\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var parts = line.split(/\t|,/).map(function (s) { return s.trim(); }).filter(function (s) { return s !== ''; });
      if (parts.length < 2) return;
      var name = '配色 ' + (batchRows.length + 1), fgs = parts[0], bgs = parts[1];
      if (parts.length >= 3) { name = parts[0]; fgs = parts[1]; bgs = parts[2]; }
      // 若颜色本身带逗号（rgb(...)），重新按行用正则提取颜色
      var cm = line.match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/g);
      if (cm && cm.length >= 2) {
        fgs = cm[0]; bgs = cm[1];
        var nm = line.replace(cm[0], '').replace(cm[1], '').replace(/^[\s,\t]+|[\s,\t]+$/g, '').replace(/[,\t]+/g, ' ').trim();
        if (nm) name = nm;
      }
      var fp = parseAny(fgs), bp = parseAny(bgs);
      if (!fp || !bp) { batchRows.push({ name: name, error: '颜色格式无法识别', fgText: fgs, bgText: bgs }); return; }
      var canvas = parseAny(state.canvasText) || { r: 14, g: 17, b: 22, a: 1 };
      var effBg = comp(bp, canvas), effFg = comp(fp, effBg);
      batchRows.push({ name: name, fgText: fgs, bgText: bgs, fgHex: rgbToHex(fp), bgHex: rgbToHex(effBg), ratio: ratioOf(effFg, effBg), apca: apca(effFg, effBg), aa: ratioOf(effFg, effBg) >= 4.5 });
    });
    renderBatch();
  }
  function renderBatch() {
    if (!batchRows.length) { $('#batchBody').innerHTML = '<tr><td colspan="6" class="muted">没有可校验的行，请按「名称, 文字色, 背景色」填写</td></tr>'; return; }
    $('#batchBody').innerHTML = batchRows.map(function (r) {
      if (r.error) return '<tr><td>' + GK.esc(r.name) + '</td><td colspan="5" style="color:var(--red)">' + r.error + '：' + GK.esc(r.fgText + ' / ' + r.bgText) + '</td></tr>';
      return '<tr><td><b>' + GK.esc(r.name) + '</b></td><td class="mono">' + r.fgHex + '</td><td class="mono">' + r.bgHex + '</td><td class="num"><b>' + r.ratio.toFixed(2) + ':1</b></td><td><span class="pill ' + (r.aa ? 'good' : 'bad') + '">' + (r.aa ? '通过' : '未通过') + '</span></td><td class="num">' + (r.apca >= 0 ? '+' : '') + r.apca.toFixed(1) + '</td></tr>';
    }).join('');
  }
  $('#batchSample').onclick = function () {
    $('#batchInput').value = '标题文字, #FFFFFF, #141619\n正文文字, #CBD5E1, #1B1E23\n辅助文字, #8A94A6, #1B1E23\n主按钮, #FFFFFF, #F2611A\n禁用按钮, #7A7F8A, #2A2E35';
    runBatch(); GK.toast('已载入示例配色');
  };
  $('#batchRun').onclick = function () { runBatch(); GK.toast('已校验 ' + batchRows.length + ' 组配色'); };
  $('#dlReport').onclick = function () {
    runBatch();
    var ev = state._lastEval; if (!ev) return;
    var lines = ['Dev Toolbox 对比度检查报告', '文字色,' + state.fgText, '背景色,' + state.bgText, '底层画布色,' + state.canvasText, 'WCAG 最差对比度,' + ev.ratio.toFixed(2) + ':1', 'APCA Lc,' + ev.apca, '', 'WCAG 判定明细', '场景,要求,当前,判定'];
    LEVELS.forEach(function (lv) { lines.push(lv.name + ',>=' + lv.req + ':1,' + ev.ratio.toFixed(2) + ':1,' + (ev.ratio >= lv.req - 1e-9 ? '通过' : '未通过')); });
    if (batchRows.length) {
      lines.push('', '批量校验', '名称,文字色,背景色,WCAG对比度,AA正文,APCA Lc');
      batchRows.forEach(function (r) { if (r.error) lines.push('"' + r.name + '",格式错误,' + r.fgText + ' / ' + r.bgText + ',,,'); else lines.push('"' + r.name.replace(/"/g, '""') + '",' + r.fgHex + ',' + r.bgHex + ',' + r.ratio.toFixed(2) + ':1,' + (r.aa ? '通过' : '未通过') + ',' + r.apca); });
    }
    GK.download('contrast-report.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
    GK.toast('已导出对比度报告 CSV');
  };

  ctx.registerState({
    full: true,
    labels: {
      fgText: '文字色', bgText: '背景色', bg2Text: '渐变终点色', canvasText: '底层画布色',
      grad: '渐变背景', dir: '调整方向', pvSize: '正文字号（px）', pvStroke: '描边宽度（px）',
      pvBold: '粗体', pvText: '预览文字', batch: '批量校验'
    },
    valueLabels: {
      grad: { true: '开', false: '关' },
      dir: { fg: '调整文字色', bg: '固定文字色 · 反推背景色' },
      pvBold: { 1: '是', 0: '否', true: '是', false: '否' }
    },
    hidden: function () { return state.grad ? [] : ['bg2Text']; },
    get: function () { return { fgText: state.fgText, bgText: state.bgText, bg2Text: state.bg2Text, canvasText: state.canvasText, grad: state.grad, dir: state.dir, pvSize: $('#pvSize').value, pvStroke: $('#pvStroke').value, pvBold: $('#pvBold').checked ? 1 : 0, pvText: $('#pvText').value, batch: $('#batchInput').value }; },
    set: function (s) {
      if (!s) return;
      ['fgText', 'bgText', 'bg2Text', 'canvasText'].forEach(function (k) { if (s[k] != null) state[k] = s[k]; });
      state.grad = !!s.grad; state.dir = s.dir === 'bg' ? 'bg' : 'fg';
      if (s.pvSize != null) $('#pvSize').value = s.pvSize;
      if (s.pvStroke != null) $('#pvStroke').value = s.pvStroke;
      $('#pvBold').checked = !!s.pvBold;
      if (s.pvText != null) $('#pvText').value = s.pvText;
      if (s.batch != null) $('#batchInput').value = s.batch;
      $('#fgHex').value = state.fgText; $('#bgHex').value = state.bgText; $('#bg2Hex').value = state.bg2Text; $('#canvasBg').value = state.canvasText;
      $('#gradOn').checked = state.grad; $('#grad2Wrap').style.display = state.grad ? '' : 'none';
      Array.prototype.forEach.call(root.querySelectorAll('#sugDir button'), function (x) { x.classList.toggle('on', x.dataset.d === state.dir); });
      render();
    }
  });
  render();
});