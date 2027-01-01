/* 调色板生成器 v2：可调数量/跨度/明度、自定义色相、锁定/增删/微调、图片取色、游戏语义色、对比度与色盲检查、明暗预览、ASE/ACO/PNG 导出 */
GK.registerTool('palette-gen', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">主色与模式 <small>BASE COLOR</small></div>
        <div class="tpanel-b">
          <div class="rowf">
            <label class="f" style="flex:none;width:70px"><span>取色器</span><input type="color" id="picker" value="#F2611A" style="width:60px"></label>
            <label class="f"><span>主色 HEX</span><input type="text" id="hex" class="mono" value="#F2611A" spellcheck="false" maxlength="7"></label>
            <label class="btn sm ghost" style="cursor:pointer;flex:none;margin-bottom:1px">从图片取色<input type="file" id="imgPick2" accept="image/*" style="display:none"></label>
          </div>
          <div class="f"><span>配色模式</span>
            <div class="seg" id="modeSeg" style="display:flex;flex-wrap:wrap">
              <button data-m="analogous" class="on">邻近色</button><button data-m="complementary">互补色</button><button data-m="split">分裂互补</button><button data-m="triadic">三角色</button><button data-m="tetradic">四角色</button><button data-m="mono">明度阶梯</button><button data-m="custom">自定义角度</button>
            </div>
          </div>
          <div class="rowf" style="margin-top:8px;align-items:flex-end">
            <label class="f" style="flex:none;width:120px;margin:0"><span>颜色数量 <em>2~12</em></span><input type="number" id="count" value="5" min="2" max="12" step="1"></label>
            <label class="f" style="flex:1;min-width:120px;margin:0" id="spreadWrap"><span>色相跨度 <em>±角度（邻近色）</em></span><input type="number" id="hueSpread" value="30" min="5" max="180" step="5"></label>
            <label class="f" style="flex:none;width:130px;margin:0"><span>明度偏移 <em>每级 ±%</em></span><input type="number" id="lightShift" value="6" min="0" max="30" step="1"></label>
          </div>
          <div class="f" id="customWrap" style="display:none;margin-top:8px"><span>自定义色相角度 <em>逗号分隔，相对主色的偏移角度，如 0, 30, 60, 180, 240</em></span><input type="text" id="hueList" class="mono" value="0, 30, 60, 180, 240" spellcheck="false"></div>
          <label class="chk" style="margin-top:9px"><input type="checkbox" id="withSteps"> 附带明暗阶梯（底色 / 面板 / 高光）</label>
          <div class="f"><span>快速主色</span><div id="quick" style="display:flex;gap:6px;flex-wrap:wrap"></div></div>
          <div class="hint" id="modeDesc"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">游戏语义色 <small>GAME SEMANTIC COLORS</small><span class="ph-r"><span class="pill">点击复制</span></span></div>
        <div class="tpanel-b">
          <div id="semBox"></div>
          <div class="hint" style="margin-top:6px">血条、魔法/体力/护盾、稀有度、危险/警告/安全等通用语义色；CSS 导出会一并输出。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出 <small>EXPORT</small><span class="ph-r"><div class="seg" id="expSeg" style="flex-wrap:wrap"><button data-x="css" class="on">CSS</button><button data-x="json">JSON</button><button data-x="hex">色值表</button><button data-x="ase">ASE</button><button data-x="aco">ACO</button><button data-x="png">PNG</button></div></span></div>
        <div class="tpanel-b">
          <div class="out" id="exportOut" style="max-height:230px"></div>
          <div class="btn-group" style="margin-top:8px"><button class="btn sm primary" id="cpExp">复制导出内容</button><button class="btn sm" id="dlExp">下载</button><button class="btn sm ghost" id="cpAll">复制全部 HEX</button></div>
          <div class="hint" style="margin-top:6px">ASE 可导入 Photoshop / Illustrator / Aseprite；ACO 可导入 Photoshop；PNG 为 64px 高的色条，可放进 Aseprite 当调色板。</div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">生成色板 <small>PALETTE</small><span class="ph-r"><button class="btn xs ghost" id="addSw">＋ 添加色块</button><span class="pill" id="baseInfo">主色 #F2611A</span></span></div>
        <div class="tpanel-b">
          <div id="swatches" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px"></div>
          <div id="stepsBox" style="margin-top:10px"></div>
          <div class="hint" id="swHint" style="margin-top:8px">点击色块复制 HEX；左下角「锁定」后重新生成/切换模式时保留这个颜色；可改名、改 H/S/L 或删除。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">明暗预览 + 色盲模拟 <small>PREVIEW</small>
          <span class="ph-r"><select id="cbSel" style="font-size:11px;padding:2px 5px"><option value="none">正常视觉</option><option value="protan">红色盲 protan</option><option value="deutan">绿色盲 deutan</option><option value="tritan">蓝色盲 tritan</option></select></span>
        </div>
        <div class="tpanel-b">
          <div class="hint" style="margin:0 0 4px">暗色界面（#141619）</div>
          <div id="previewDark" style="display:flex;gap:6px;flex-wrap:wrap;padding:10px;border-radius:6px;background:#141619;min-height:48px"></div>
          <div class="hint" style="margin:10px 0 4px">亮色界面（#F5F5F5）</div>
          <div id="previewLight" style="display:flex;gap:6px;flex-wrap:wrap;padding:10px;border-radius:6px;background:#F5F5F5;min-height:48px"></div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var modes = {
    analogous: { name: '邻近色', desc: '色相环上相邻角度（由「色相跨度」控制），整体统一温和，适合场景、UI 主色系。' },
    complementary: { name: '互补色', desc: '主色 + 色相环正对面 180°，对比强烈，适合强调色、按钮或敌方配色。' },
    split: { name: '分裂互补', desc: '主色 + 互补色两侧 ±30°（150° / 210°），比互补更耐看，层次更丰富。' },
    triadic: { name: '三角色', desc: '色相环三等分（0° / 120° / 240°），活泼鲜明，适合角色阵营、稀有度区分。' },
    tetradic: { name: '四角色', desc: '色相环四等分（0° / 90° / 180° / 270°），色彩最丰富，建议搭配主次明度使用。' },
    mono: { name: '明度阶梯', desc: '保持同一色相与饱和度，只改明度，适合做 UI 底板、血条、阶段渐变。' },
    custom: { name: '自定义角度', desc: '按自己填的色相偏移角度列表（0 表示主色）依次生成，数量按「颜色数量」循环取用。' }
  };
  var state = { hex: '#F2611A', mode: 'analogous', exp: 'css', cb: 'none' };
  var swatches = [], uiSteps = [], exportText = '', exportBlob = null, exportName = '';
  var SEM = [
    { group: '血条', items: [['HP 高', '#4CAF50', 'hp-high'], ['HP 中', '#FFC107', 'hp-mid'], ['HP 低', '#E53935', 'hp-low']] },
    { group: '资源', items: [['魔法 MP', '#3B82F6', 'mp'], ['体力 SP', '#22C55E', 'sp'], ['护盾', '#38BDF8', 'shield'], ['能量 / 怒气', '#F97316', 'rage']] },
    { group: '稀有度', items: [['普通', '#9CA3AF', 'rarity-common'], ['优秀', '#22C55E', 'rarity-uncommon'], ['稀有', '#3B82F6', 'rarity-rare'], ['史诗', '#A855F7', 'rarity-epic'], ['传说', '#F59E0B', 'rarity-legendary']] },
    { group: '状态', items: [['危险 / 敌方', '#EF4444', 'danger'], ['警告', '#F59E0B', 'warning'], ['安全 / 治疗', '#22C55E', 'safe'], ['禁用 / 失活', '#6B7280', 'disabled']] }
  ];

  function clampL(l) { return Math.round(GK.clamp(Math.round(l), 8, 94)); }
  function mk(name, hh, ss, ll) { return { name: name, h: ((Math.round(hh) % 360) + 360) % 360, s: Math.round(GK.clamp(Math.round(ss), 0, 100)), l: clampL(ll), locked: false }; }
  function fromHsl(o) { var rgb = GK.color.hslToRgb(o.h, o.s, o.l); return { name: o.name, h: o.h, s: o.s, l: o.l, locked: !!o.locked, rgb: rgb, hex: GK.color.rgbToHex(rgb.r, rgb.g, rgb.b).toUpperCase() }; }
  function syncFromHsl(c) { c.h = ((Math.round(c.h) % 360) + 360) % 360; c.s = Math.round(GK.clamp(Math.round(c.s), 0, 100)); c.l = clampL(c.l); c.rgb = GK.color.hslToRgb(c.h, c.s, c.l); c.hex = GK.color.rgbToHex(c.rgb.r, c.rgb.g, c.rgb.b).toUpperCase(); }
  function build(base) {
    var hsl = GK.color.rgbToHsl(base.r, base.g, base.b), h = hsl.h, s = hsl.s, l = hsl.l;
    var count = Math.max(2, Math.min(12, Math.floor(parseFloat($('#count').value) || 5)));
    var spread = Math.max(5, Math.min(180, parseFloat($('#hueSpread').value) || 30));
    var ls = Math.max(0, Math.min(30, parseFloat($('#lightShift').value) || 0));
    var m = state.mode, raw = [], i, n = count;
    if (m === 'analogous') {
      for (i = 0; i < n; i++) { var u = n === 1 ? 0.5 : i / (n - 1); raw.push(mk(i === Math.floor((n - 1) / 2) && n % 2 ? '主色' : '邻近 ' + Math.round(-spread + 2 * spread * u) + '°', h - spread + 2 * spread * u, s, l + (u - 0.5) * 2 * ls)); }
      if (n >= 3) raw[Math.floor((n - 1) / 2)].name = '主色';
    } else if (m === 'complementary') {
      var hcs = [0, 180];
      for (i = 0; i < n; i++) raw.push(mk(i % 2 === 0 ? (i === 0 ? '主色' : '主色 · 变体 ' + (i / 2 + 1)) : '互补色 +180° · 变体 ' + ((i - 1) / 2 + 1), h + hcs[i % 2], s, l + (Math.floor(i / 2) % 2 ? ls * 2 : -Math.floor(i / 2) * ls * 0.5)));
    } else if (m === 'split') {
      var hs = [0, 150, 210];
      var baseNames = ['主色', '分裂一 +150°', '分裂二 -150°'];
      for (i = 0; i < n; i++) raw.push(mk(baseNames[i % 3] + (i >= 3 ? ' · 变体 ' + (Math.floor(i / 3) + 1) : ''), h + hs[i % 3], s - Math.floor(i / 3) * 6, l + (Math.floor(i / 3) % 2 ? ls * 2 : (i % 3) * ls * 0.5 - ls)));
    } else if (m === 'triadic') {
      var ht = [0, 120, 240], tn = ['主色', '三角一 +120°', '三角二 +240°'];
      for (i = 0; i < n; i++) raw.push(mk(tn[i % 3] + (i >= 3 ? ' · 变体 ' + (Math.floor(i / 3) + 1) : ''), h + ht[i % 3], s - Math.floor(i / 3) * 6, l + (Math.floor(i / 3) % 2 ? ls * 2 : (i % 3) * ls * 0.4 - ls * 0.6)));
    } else if (m === 'tetradic') {
      var hq = [0, 90, 180, 270], qn = ['主色', '四角 +90°', '四角 +180°', '四角 +270°'];
      for (i = 0; i < n; i++) raw.push(mk(qn[i % 4] + (i >= 4 ? ' · 变体 ' + (Math.floor(i / 4) + 1) : ''), h + hq[i % 4], s - Math.floor(i / 4) * 8, l + (Math.floor(i / 4) % 2 ? ls * 2 : (i % 4) * ls * 0.35 - ls * 0.5)));
    } else if (m === 'mono') {
      for (i = 0; i < n; i++) { var ll = n === 1 ? 50 : 10 + 82 * i / (n - 1); raw.push(mk('明度 ' + Math.round(ll) + '%', h, s, ll)); }
    } else {
      var list = String($('#hueList').value || '').split(/[,，\s]+/).map(parseFloat).filter(isFinite);
      if (!list.length) list = [0, 120, 240];
      for (i = 0; i < n; i++) raw.push(mk(i === 0 ? '主色' : '自定义 ' + (i + 1) + '（' + list[i % list.length] + '°）', h + list[i % list.length], s, l + (i % 2 ? ls : -ls * 0.3)));
    }
    // 主色卡永远固定为输入主色：明度偏移只作用于派生色（锁定色块仍按锁定规则保留）
    var mainIdx = m === 'mono' ? -1 : (m === 'analogous' ? (n >= 3 ? Math.floor((n - 1) / 2) : -1) : 0);
    var out = raw.slice(0, n).map(fromHsl);
    // 主色卡 HEX / RGB / HSL 精确等于输入主色（避免 HSL 取整和明度钳制造成偏差）
    if (mainIdx >= 0 && out[mainIdx]) {
      var bh = GK.color.rgbToHsl(base.r, base.g, base.b);
      out[mainIdx].h = Math.round(bh.h); out[mainIdx].s = Math.round(bh.s); out[mainIdx].l = Math.round(bh.l);
      out[mainIdx].hex = GK.color.rgbToHex(base.r, base.g, base.b).toUpperCase();
      out[mainIdx].rgb = { r: base.r, g: base.g, b: base.b };
    }
    // 保留被锁定的色块（按位置）
    for (var k = 0; k < out.length; k++) {
      if (swatches[k] && swatches[k].locked) out[k] = swatches[k];
    }
    return out;
  }
  function buildSteps(base) {
    if (!$('#withSteps').checked) return [];
    var hsl = GK.color.rgbToHsl(base.r, base.g, base.b), h = hsl.h, s = hsl.s;
    var defs = [
      ['底色', h, Math.min(s, 40), 8],
      ['面板', h, Math.min(s, 34), 16],
      ['高光', h, Math.min(s, 48), 88]
    ];
    return defs.map(function (d) { var c = fromHsl(mk(d[0], d[1], d[2], d[3])); c.name = d[0]; c.step = true; return c; });
  }
  function allExportColors() { return swatches.concat(uiSteps); }
  function cbHex(hex) {
    if (state.cb === 'none') return hex;
    var c = GK.color.hexToRgb(hex); if (!c) return hex;
    var r = c.r / 255, g = c.g / 255, b = c.b / 255, nr = r, ng = g, nb = b;
    var M = {
      protan: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
      deutan: [[0.625, 0.375, 0], [0.70, 0.30, 0], [0, 0.30, 0.70]],
      tritan: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]]
    }[state.cb];
    nr = M[0][0] * r + M[0][1] * g + M[0][2] * b; ng = M[1][0] * r + M[1][1] * g + M[1][2] * b; nb = M[2][0] * r + M[2][1] * g + M[2][2] * b;
    return GK.color.rgbToHex(nr * 255, ng * 255, nb * 255).toUpperCase();
  }
  function contrast(hex1, hex2) { var a = GK.color.hexToRgb(hex1), b = GK.color.hexToRgb(hex2); if (!a || !b) return 1; var l1 = GK.color.luminance(a.r, a.g, a.b), l2 = GK.color.luminance(b.r, b.g, b.b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function renderSem() {
    $('#semBox').innerHTML = SEM.map(function (g) {
      return '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><span class="hint" style="margin:0;width:52px;flex:none">' + g.group + '</span>' +
        g.items.map(function (it) { return '<button class="chipbtn sem-chip" data-hex="' + it[1] + '" title="点击复制 ' + it[1] + '" style="display:inline-flex;align-items:center;gap:5px;padding:2px 8px 2px 4px"><i style="width:12px;height:12px;border-radius:3px;background:' + it[1] + ';border:1px solid rgba(0,0,0,.2)"></i>' + it[0] + ' ' + it[1] + '</button>'; }).join('') + '</div>';
    }).join('');
  }
  function rebuild() {
    var base = GK.color.hexToRgb(state.hex) || { r: 242, g: 97, b: 26 };
    swatches = build(base);
    uiSteps = buildSteps(base);
    renderView();
  }
  function renderView() {
    var mode = modes[state.mode];
    $('#modeDesc').textContent = mode.desc;
    $('#baseInfo').textContent = '主色 ' + state.hex.toUpperCase() + ' · ' + mode.name + ' · ' + swatches.length + ' 色' + (uiSteps.length ? ' + 明暗阶梯 ' + uiSteps.length : '');
    var h = '';
    swatches.forEach(function (c, i) {
      var cw = contrast(c.hex, '#FFFFFF'), ck = contrast(c.hex, '#141619');
      var ink = cw >= ck ? '#FFFFFF' : '#141619';
      var inkBg = ink === '#FFFFFF' ? 'rgba(0,0,0,.32)' : 'rgba(255,255,255,.58)';
      var shown = cbHex(c.hex);
      h += '<div class="sw-card" data-i="' + i + '" style="background:var(--card);border:1px solid ' + (c.locked ? 'var(--accent)' : 'var(--line)') + ';border-radius:6px;overflow:hidden">' +
        '<div class="sw-top" data-copy="' + c.hex + '" title="点击复制 ' + c.hex + '" style="height:64px;background:' + shown + ';display:flex;align-items:flex-start;justify-content:space-between;padding:6px 8px;color:' + ink + ';font-family:var(--mono);font-size:10px;cursor:pointer"><span>' + (i + 1) + '</span><span style="background:' + inkBg + ';color:' + ink + ';padding:1px 4px;border-radius:3px;white-space:nowrap">白 ' + cw.toFixed(1) + ' · 黑 ' + ck.toFixed(1) + '</span></div>' +
        '<div style="padding:6px 7px 7px">' +
        '<div style="display:flex;gap:4px;align-items:center"><input data-k="name" value="' + GK.esc(c.name) + '" title="名称" style="flex:1;min-width:0;font-size:11px;padding:3px 5px"><button class="btn xs ghost" data-act="lock" title="' + (c.locked ? '已锁定，点击解锁' : '锁定后重新生成时保留') + '" style="flex:none">' + (c.locked ? '已锁' : '锁定') + '</button><button class="btn xs ghost" data-act="del" title="删除这个色块" style="flex:none">删</button></div>' +
        '<div style="display:flex;align-items:center;gap:4px;margin-top:5px"><b style="font-family:var(--mono);font-size:11.5px;flex:1;cursor:pointer" data-copy="' + c.hex + '" title="点击复制">' + c.hex + '</b><input type="color" value="' + c.hex + '" data-k="pick" title="系统取色器" style="width:26px;height:22px;padding:0;border:1px solid var(--line2);border-radius:3px;background:none"></div>' +
        '<div style="display:flex;gap:3px;margin-top:5px;font-family:var(--mono);font-size:10px">' +
        '<label style="flex:1;min-width:0" title="色相 0~360"><span style="color:var(--dim)">H</span><input type="number" data-k="h" value="' + c.h + '" min="0" max="360" step="1" style="width:100%;padding:2px 3px;font-size:10.5px"></label>' +
        '<label style="flex:1;min-width:0" title="饱和度 0~100"><span style="color:var(--dim)">S</span><input type="number" data-k="s" value="' + c.s + '" min="0" max="100" step="1" style="width:100%;padding:2px 3px;font-size:10.5px"></label>' +
        '<label style="flex:1;min-width:0" title="明度 0~100"><span style="color:var(--dim)">L</span><input type="number" data-k="l" value="' + c.l + '" min="0" max="100" step="1" style="width:100%;padding:2px 3px;font-size:10.5px"></label></div>' +
        '<div style="font-family:var(--mono);font-size:9.5px;color:var(--dim);margin-top:4px">hsl(' + c.h + ' ' + c.s + '% ' + c.l + '%)' + (state.cb !== 'none' ? ' → ' + shown : '') + '</div>' +
        '</div></div>';
    });
    $('#swatches').innerHTML = h;
    if (uiSteps.length) {
      $('#stepsBox').innerHTML = '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
        '<span class="mini-label" style="margin:0">附带明暗阶梯</span>' +
        uiSteps.map(function (c) {
          var col = cbHex(c.hex), rgb = GK.color.hexToRgb(col), lum = GK.color.luminance(rgb.r, rgb.g, rgb.b);
          var ink = contrast(c.hex, '#FFFFFF') >= contrast(c.hex, '#141619') ? '#FFFFFF' : '#141619';
          return '<button class="btn xs" data-copy="' + c.hex + '" title="点击复制 ' + c.hex + '" style="background:' + col + ';color:' + ink + ';border-color:' + col + ';font-weight:600">' + c.name + ' ' + c.hex + '</button>';
        }).join('') + '</div>';
    } else $('#stepsBox').innerHTML = '';
    $('#swHint').textContent = '点击色块复制 HEX；左下角「锁定」后重新生成/切换模式时保留这个颜色；可改名、改 H/S/L 或删除。' + (uiSteps.length ? '已附带底色 / 面板 / 高光 3 个 UI 明暗阶梯，导出文件会一并包含。' : '');
    var pv = swatches.map(function (c) {
      var col = cbHex(c.hex), rgb = GK.color.hexToRgb(col), lum = GK.color.luminance(rgb.r, rgb.g, rgb.b);
      return '<div style="display:flex;align-items:center;gap:6px;padding:4px 8px;border-radius:5px;background:' + col + ';color:' + (lum < 0.4 ? '#fff' : '#141619') + ';font-family:var(--mono);font-size:10.5px"><b>' + col + '</b></div>';
    }).join('');
    $('#previewDark').innerHTML = pv; $('#previewLight').innerHTML = pv;
    buildExport();
  }
  function buildExport() {
    var modeName = modes[state.mode].name;
    var expColors = allExportColors();
    exportBlob = null;
    if (state.exp === 'css') {
      var lines = ['/* Dev Toolbox 调色板 · ' + modeName + ' · 主色 ' + state.hex.toUpperCase() + ' */', ':root {'];
      swatches.forEach(function (c, i) { lines.push('  --palette-' + (i + 1) + ': ' + c.hex + ';  /* ' + c.name + ' */'); });
      if (uiSteps.length) {
        var uiKeys = ['--ui-bg', '--ui-panel', '--ui-highlight'];
        lines.push('  /* 附带明暗阶梯：底色 / 面板 / 高光 */');
        uiSteps.forEach(function (c, i) { lines.push('  ' + uiKeys[i] + ': ' + c.hex + ';  /* ' + c.name + ' */'); });
      }
      lines.push('  /* 游戏语义色 */');
      SEM.forEach(function (g) { g.items.forEach(function (it) { lines.push('  --sem-' + it[2] + ': ' + it[1] + ';  /* ' + g.group + ' · ' + it[0] + ' */'); }); });
      lines.push('}');
      exportText = lines.join('\n'); exportName = 'palette-' + state.mode + '.css';
    } else if (state.exp === 'json') {
      var payload = { name: 'Dev Toolbox Palette', mode: state.mode, base: state.hex.toUpperCase(), colors: swatches.map(function (c) { return { name: c.name, hex: c.hex, rgb: [c.rgb.r, c.rgb.g, c.rgb.b], hsl: [c.h, c.s, c.l], locked: !!c.locked }; }) };
      if (uiSteps.length) payload.uiSteps = uiSteps.map(function (c) { return { role: c.name, hex: c.hex, rgb: [c.rgb.r, c.rgb.g, c.rgb.b], hsl: [c.h, c.s, c.l] }; });
      payload.semantic = SEM;
      exportText = JSON.stringify(payload, null, 2);
      exportName = 'palette-' + state.mode + '.json';
    } else if (state.exp === 'hex') {
      exportText = expColors.map(function (c) { return c.hex + '  ' + c.name + '  hsl(' + c.h + ' ' + c.s + '% ' + c.l + '%)' + (c.step ? '  [明暗阶梯]' : ''); }).join('\n');
      exportName = 'palette-' + state.mode + '.txt';
    } else if (state.exp === 'ase') {
      exportBlob = new Blob([aseBytes(expColors)], { type: 'application/octet-stream' });
      exportText = '[ASE 色板文件] 共 ' + expColors.length + ' 色：' + expColors.map(function (c) { return c.hex; }).join(', ') + '\n点击「下载」保存 palette-' + state.mode + '.ase，可导入 Photoshop / Illustrator / Aseprite。';
      exportName = 'palette-' + state.mode + '.ase';
    } else if (state.exp === 'aco') {
      exportBlob = new Blob([acoBytes(expColors)], { type: 'application/octet-stream' });
      exportText = '[ACO 色板文件] 共 ' + expColors.length + ' 色：' + expColors.map(function (c) { return c.hex; }).join(', ') + '\n点击「下载」保存 palette-' + state.mode + '.aco，可导入 Photoshop。';
      exportName = 'palette-' + state.mode + '.aco';
    } else {
      exportBlob = null;
      exportText = '[PNG 色条] ' + expColors.length + ' 色 × 64px 高：' + expColors.map(function (c) { return c.hex; }).join(', ') + '\n点击「下载」保存 palette-' + state.mode + '.png。';
      exportName = 'palette-' + state.mode + '.png';
    }
    $('#exportOut').textContent = exportText;
  }
  // ASE (Adobe Swatch Exchange)
  function u16(a, v) { a.push((v >> 8) & 255, v & 255); }
  function u32(a, v) { a.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); }
  function f32(a, v) { var b = new ArrayBuffer(4), d = new DataView(b); d.setFloat32(0, v, false); for (var i = 0; i < 4; i++) a.push(d.getUint8(i)); }
  function utf16be(s) { var a = []; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a.push((c >> 8) & 255, c & 255); } return a; }
  function aseBytes(list) {
    var body = [];
    list.forEach(function (c) {
      var rgb = GK.color.hexToRgb(c.hex) || { r: 0, g: 0, b: 0 }, nm = (c.name || 'color').slice(0, 60), nb = utf16be(nm); nb.push(0, 0);
      var blockLen = 2 + nb.length + 4 + 12 + 2;
      u16(body, 0x0001); u32(body, blockLen); u16(body, nm.length + 1);
      body = body.concat(nb);
      body.push(0x52, 0x47, 0x42, 0x20); // 'RGB '
      f32(body, rgb.r / 255); f32(body, rgb.g / 255); f32(body, rgb.b / 255);
      u16(body, 2); // normal
    });
    var out = [0x41, 0x53, 0x45, 0x46]; // 'ASEF'
    u16(out, 1); u16(out, 0); u32(out, list.length);
    return new Uint8Array(out.concat(body));
  }
  function acoBytes(list) {
    var a = []; u16(a, 1); u16(a, list.length);
    list.forEach(function (c) { var rgb = GK.color.hexToRgb(c.hex) || { r: 0, g: 0, b: 0 }; u16(a, 0); u16(a, Math.round(rgb.r * 257)); u16(a, Math.round(rgb.g * 257)); u16(a, Math.round(rgb.b * 257)); u16(a, 0); });
    u16(a, 2); u16(a, list.length);
    list.forEach(function (c) { var rgb = GK.color.hexToRgb(c.hex) || { r: 0, g: 0, b: 0 }; u16(a, 0); u16(a, Math.round(rgb.r * 257)); u16(a, Math.round(rgb.g * 257)); u16(a, Math.round(rgb.b * 257)); u16(a, 0); var nm = (c.name || 'color').slice(0, 60); u16(a, nm.length + 1); a = a.concat(utf16be(nm)); u16(a, 0); });
    return new Uint8Array(a);
  }
  function syncModeUI() {
    $('#customWrap').style.display = state.mode === 'custom' ? '' : 'none';
    $('#spreadWrap').style.display = state.mode === 'analogous' ? '' : 'none';
  }
  function notifyState() { if (ctx && typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }
  function regenerate() { rebuild(); notifyState(); }
  $('#picker').addEventListener('input', function () { state.hex = $('#picker').value.toUpperCase(); $('#hex').value = state.hex; regenerate(); });
  $('#hex').addEventListener('input', function () {
    var c = GK.color.hexToRgb($('#hex').value);
    if (c) { state.hex = GK.color.rgbToHex(c.r, c.g, c.b).toUpperCase(); $('#picker').value = state.hex; regenerate(); }
  });
  $('#modeSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-m]'); if (!b) return;
    state.mode = b.dataset.m;
    Array.prototype.forEach.call(root.querySelectorAll('#modeSeg button'), function (x) { x.classList.toggle('on', x === b); });
    syncModeUI(); regenerate();
  });
  $('#expSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-x]'); if (!b) return;
    state.exp = b.dataset.x;
    Array.prototype.forEach.call(root.querySelectorAll('#expSeg button'), function (x) { x.classList.toggle('on', x === b); });
    buildExport(); notifyState();
  });
  ['count', 'hueSpread', 'lightShift', 'hueList'].forEach(function (id) {
    var el = $('#' + id); if (!el) return;
    el.addEventListener('input', GK.debounce(function () { regenerate(); }, 180));
    el.addEventListener('change', function () { regenerate(); });
  });
  $('#withSteps').addEventListener('change', function () {
    var base = GK.color.hexToRgb(state.hex) || { r: 242, g: 97, b: 26 };
    uiSteps = buildSteps(base);
    renderView(); notifyState();
  });
  $('#cbSel').addEventListener('change', function () { state.cb = this.value; renderView(); notifyState(); });
  $('#swatches').addEventListener('click', function (e) {
    var act = e.target.closest('[data-act]');
    if (act) {
      var card = act.closest('.sw-card'), i = +card.dataset.i, c = swatches[i]; if (!c) return;
      if (act.dataset.act === 'lock') { c.locked = !c.locked; renderView(); notifyState(); }
      else if (act.dataset.act === 'del') {
        if (swatches.length <= 2) { GK.toast('至少保留 2 个色块', 'err'); return; }
        swatches.splice(i, 1); $('#count').value = swatches.length; renderView(); notifyState();
      }
      return;
    }
    var cp = e.target.closest('[data-copy]');
    if (cp && !e.target.closest('input')) { GK.copy(cp.dataset.copy); GK.toast('已复制 ' + cp.dataset.copy); }
  });
  $('#stepsBox').addEventListener('click', function (e) {
    var cp = e.target.closest('[data-copy]');
    if (cp) { GK.copy(cp.dataset.copy); GK.toast('已复制 ' + cp.dataset.copy); }
  });
  $('#swatches').addEventListener('input', function (e) {
    var card = e.target.closest('.sw-card'); if (!card) return;
    var c = swatches[+card.dataset.i]; if (!c) return;
    var k = e.target.dataset.k;
    if (k === 'name') { c.name = e.target.value; }
    else if (k === 'pick') { var rgb = GK.color.hexToRgb(e.target.value); if (rgb) { var hsl = GK.color.rgbToHsl(rgb.r, rgb.g, rgb.b); c.h = Math.round(hsl.h); c.s = Math.round(hsl.s); c.l = Math.round(hsl.l); syncFromHsl(c); } }
    else if (k === 'h' || k === 's' || k === 'l') { var v = parseFloat(e.target.value); if (isFinite(v)) { c[k] = v; if (k === 'h') c.h = ((c.h % 360) + 360) % 360; if (k === 's') c.s = GK.clamp(c.s, 0, 100); if (k === 'l') c.l = clampL(c.l); syncFromHsl(c); } }
    renderView();
    var back = $('#swatches').querySelector('.sw-card[data-i="' + card.dataset.i + '"] [data-k="' + k + '"]');
    if (back && (k === 'name' || k === 'h' || k === 's' || k === 'l')) { back.focus(); try { back.setSelectionRange(back.value.length, back.value.length); } catch (err) {} }
  });
  $('#swatches').addEventListener('change', function (e) { if (e.target.dataset && ['h', 's', 'l', 'pick'].indexOf(e.target.dataset.k) >= 0) renderView(); });
  $('#addSw').onclick = function () {
    if (swatches.length >= 12) { GK.toast('最多 12 个色块', 'err'); return; }
    var base = GK.color.hexToRgb(state.hex), hsl = GK.color.rgbToHsl(base.r, base.g, base.b);
    var last = swatches[swatches.length - 1];
    var nc = fromHsl(mk('自定义色 ' + (swatches.length + 1), (last ? last.h : hsl.h) + 30, last ? last.s : hsl.s, (last ? last.l : hsl.l) + 6));
    swatches.push(nc); $('#count').value = swatches.length; renderView(); notifyState();
  };
  $('#imgPick2').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return; var self = this;
    GK.readFile(f, 'dataurl').then(function (url) {
      var img = new Image();
      img.onload = function () {
        var S = 56, cvs = document.createElement('canvas'); cvs.width = S; cvs.height = S; var g2 = cvs.getContext('2d');
        g2.drawImage(img, 0, 0, S, S); var d = g2.getImageData(0, 0, S, S).data, pts = [];
        for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 40) continue; pts.push([d[i], d[i + 1], d[i + 2]]); }
        if (!pts.length) { GK.toast('图片没有可读取的像素', 'err'); return; }
        var K = Math.max(2, Math.min(12, Math.floor(parseFloat($('#count').value) || 5))), cents = [];
        for (var k = 0; k < Math.min(K, pts.length); k++) { var p = pts[Math.floor((k + 0.5) / K * pts.length)]; cents.push([p[0], p[1], p[2]]); }
        for (var it = 0; it < 8; it++) {
          var sums = cents.map(function () { return [0, 0, 0, 0]; });
          pts.forEach(function (p) { var best = 0, bd = 1e9; cents.forEach(function (c, ci) { var dd = (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]) + (p[2] - c[2]) * (p[2] - c[2]); if (dd < bd) { bd = dd; best = ci; } }); sums[best][0] += p[0]; sums[best][1] += p[1]; sums[best][2] += p[2]; sums[best][3]++; });
          sums.forEach(function (s, si) { if (s[3]) cents[si] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
        }
        cents.sort(function (a, b) { return (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) - (0.299 * b[0] + 0.587 * b[1] + 0.114 * b[2]); });
        swatches = cents.map(function (c, i) { var hsl = GK.color.rgbToHsl(c[0], c[1], c[2]); var o = fromHsl(mk('图色 ' + (i + 1), hsl.h, hsl.s, hsl.l)); o.hex = GK.color.rgbToHex(c[0], c[1], c[2]).toUpperCase(); o.rgb = { r: c[0], g: c[1], b: c[2] }; return o; });
        $('#count').value = swatches.length; renderView(); notifyState(); GK.toast('已从图片提取 ' + swatches.length + ' 个颜色');
      };
      img.onerror = function () { GK.toast('图片读取失败', 'err'); };
      img.src = url;
    });
    self.value = '';
  });
  $('#cpExp').onclick = function () { GK.copy(exportText); };
  $('#dlExp').onclick = function () {
    if (state.exp === 'png') {
      var expColors = allExportColors();
      var w = expColors.length * 64, h = 64, cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; var g2 = cvs.getContext('2d');
      expColors.forEach(function (c, i) { g2.fillStyle = cbHex(c.hex); g2.fillRect(i * 64, 0, 64, 64); });
      if (cvs.toBlob) cvs.toBlob(function (b) { GK.download(exportName, b, 'image/png'); }, 'image/png'); else GK.download(exportName, cvs.toDataURL('image/png'), 'image/png');
      return;
    }
    if (exportBlob) { GK.download(exportName, exportBlob); return; }
    GK.download(exportName, exportText, state.exp === 'json' ? 'application/json' : 'text/plain;charset=utf-8');
  };
  $('#cpAll').onclick = function () { GK.copy(allExportColors().map(function (c) { return c.hex; }).join(', ')); };
  $('#semBox').addEventListener('click', function (e) { var b = e.target.closest('[data-hex]'); if (b) { GK.copy(b.dataset.hex); GK.toast('已复制 ' + b.dataset.hex); } });
  var QUICK = ['#F2611A', '#2A6FD0', '#248E47', '#BF4580', '#A86F0C', '#6B5BD2', '#141619', '#E0B84C'];
  $('#quick').innerHTML = QUICK.map(function (c) { return '<button data-hex="' + c + '" title="' + c + '" style="width:26px;height:26px;border-radius:5px;border:1px solid var(--line2);background:' + c + ';padding:0;cursor:pointer"></button>'; }).join('');
  $('#quick').addEventListener('click', function (e) { var b = e.target.closest('button[data-hex]'); if (!b) return; state.hex = b.dataset.hex; $('#hex').value = state.hex; $('#picker').value = state.hex; regenerate(); });

  ctx.registerState({
    full: true,
    labels: {
      hex: '主色 HEX', mode: '配色模式', exp: '导出格式', cb: '色盲友好', count: '颜色数量',
      hueSpread: '色相跨度（±°）', lightShift: '明度偏移（每级 %）', hueList: '自定义色相角度',
      swatches: '色板', withSteps: '附带明暗阶梯'
    },
    show: ['mode'],
    hidden: function () {
      var hide = [];
      if (state.mode !== 'custom') hide.push('hueList');
      if (state.mode !== 'analogous') hide.push('hueSpread');
      if (state.mode === 'mono') hide.push('lightShift');
      return hide;
    },
    valueLabels: {
      mode: { analogous: '邻近色', complementary: '互补色', split: '分裂互补', triadic: '三角色', tetradic: '四角色', mono: '明度阶梯', custom: '自定义角度' },
      exp: { css: 'CSS', json: 'JSON', hex: '色值表', ase: 'ASE', aco: 'ACO', png: 'PNG 色条' },
      cb: { none: '正常视觉', protan: '红色盲 protan', deutan: '绿色盲 deutan', tritan: '蓝色盲 tritan' },
      withSteps: { true: '开', false: '关' }
    },
    get: function () { return { hex: state.hex, mode: state.mode, exp: state.exp, cb: state.cb, count: $('#count').value, hueSpread: $('#hueSpread').value, lightShift: $('#lightShift').value, hueList: $('#hueList').value, withSteps: $('#withSteps').checked, swatches: swatches.map(function (c) { return { name: c.name, h: c.h, s: c.s, l: c.l, locked: !!c.locked }; }) }; },
    set: function (s) {
      if (!s) return;
      state.hex = s.hex || '#F2611A'; state.mode = modes[s.mode] ? s.mode : 'analogous'; state.exp = s.exp || 'css'; state.cb = s.cb || 'none';
      if (s.count != null) $('#count').value = s.count;
      if (s.hueSpread != null) $('#hueSpread').value = s.hueSpread;
      if (s.lightShift != null) $('#lightShift').value = s.lightShift;
      if (s.hueList != null) $('#hueList').value = s.hueList;
      $('#withSteps').checked = !!s.withSteps;
      $('#picker').value = state.hex; $('#hex').value = state.hex; $('#cbSel').value = state.cb;
      Array.prototype.forEach.call(root.querySelectorAll('#modeSeg button'), function (x) { x.classList.toggle('on', x.dataset.m === state.mode); });
      Array.prototype.forEach.call(root.querySelectorAll('#expSeg button'), function (x) { x.classList.toggle('on', x.dataset.x === state.exp); });
      syncModeUI();
      if (Array.isArray(s.swatches) && s.swatches.length >= 2) swatches = s.swatches.map(function (o) { return fromHsl({ name: o.name, h: o.h, s: o.s, l: o.l, locked: o.locked }); });
      var base = GK.color.hexToRgb(state.hex) || { r: 242, g: 97, b: 26 };
      // 兼容旧版保存的色板：主色卡若被旧版明度偏移改掉，恢复为输入主色（锁定 / 用户改名的色块保留）
      var mainIdx = state.mode === 'mono' ? -1 : (state.mode === 'analogous' ? (swatches.length >= 3 ? Math.floor((swatches.length - 1) / 2) : -1) : 0);
      if (mainIdx >= 0 && swatches[mainIdx] && !swatches[mainIdx].locked && swatches[mainIdx].name === '主色') {
        var bh = GK.color.rgbToHsl(base.r, base.g, base.b);
        var nm = fromHsl(mk('主色', bh.h, bh.s, bh.l));
        nm.h = Math.round(bh.h); nm.s = Math.round(bh.s); nm.l = Math.round(bh.l);
        nm.hex = GK.color.rgbToHex(base.r, base.g, base.b).toUpperCase();
        nm.rgb = { r: base.r, g: base.g, b: base.b };
        swatches[mainIdx] = nm;
      }
      uiSteps = buildSteps(base);
      renderView();
    }
  });

  renderSem(); syncModeUI(); rebuild();
});