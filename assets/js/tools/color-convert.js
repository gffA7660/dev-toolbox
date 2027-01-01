/* 颜色转换器 v2：任意 CSS 颜色粘贴 / 小数 HSL / 吸管 / 最近颜色 / Android ARGB / Unity·Godot / GLSL / OKLCH / Lab / CMYK / 衍生色 */
GK.registerTool('color-convert', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tpanel">
      <div class="tpanel-h">取色与输入 <small>PICK &amp; EDIT</small><span class="ph-r"><button class="btn xs" id="eyedrop">吸管取色</button></span></div>
      <div class="tpanel-b">
        <div class="swatch-lg checker" style="height:96px"><div id="prev" style="position:absolute;inset:0"></div></div>
        <div class="rowf" style="margin-top:10px">
          <label class="f" style="flex:none;width:74px"><span>取色器</span><input type="color" id="picker" value="#F2611A" style="width:64px"></label>
          <div class="f" style="flex:1"><span>透明度 Alpha <em id="aVal">100%</em></span>
            <div class="range-line"><input type="range" id="alpha" min="0" max="100" step="0.5" value="100"><span class="range-val" id="aTxt">1.00</span></div>
          </div>
        </div>
        <label class="f"><span>颜色输入 <em>支持 #HEX / 8 位 HEX / rgb() / rgba() / hsl() / hsla() / hsv() / 颜色名</em></span><input type="text" id="hex" class="mono" value="#F2611A" spellcheck="false"></label>
        <div class="rowf" style="margin-top:8px">
          <div class="g3" style="flex:1">
            <label class="f"><span>R <em>0-255</em></span><input type="number" id="r" value="242" min="0" max="255" step="1"></label>
            <label class="f"><span>G <em>0-255</em></span><input type="number" id="g" value="97" min="0" max="255" step="1"></label>
            <label class="f"><span>B <em>0-255</em></span><input type="number" id="b" value="26" min="0" max="255" step="1"></label>
          </div>
        </div>
        <div class="rowf" style="margin-top:8px">
          <div class="g3" style="flex:1">
            <label class="f"><span>H <em>0-360° 可小数</em></span><input type="number" id="h" value="20" min="0" max="360" step="any"></label>
            <label class="f"><span>S <em>0-100% 可小数</em></span><input type="number" id="s" value="89.26" min="0" max="100" step="any"></label>
            <label class="f"><span>L <em>0-100% 可小数</em></span><input type="number" id="l" value="52.55" min="0" max="100" step="any"></label>
          </div>
        </div>
        <div class="rowf" style="margin-top:8px">
          <div class="g3" style="flex:1">
            <label class="f"><span>H2 <em>HSV 色相</em></span><input type="number" id="hv" value="20" min="0" max="360" step="any"></label>
            <label class="f"><span>S2 <em>HSV 饱和</em></span><input type="number" id="sv" value="89.26" min="0" max="100" step="any"></label>
            <label class="f"><span>V <em>HSV 明度</em></span><input type="number" id="vv" value="94.9" min="0" max="100" step="any"></label>
          </div>
        </div>
        <div class="divider"></div>
        <div class="mini-label">最近使用（自动保存，点击套用）</div>
        <div id="recentBox" style="display:flex;gap:6px;flex-wrap:wrap;min-height:28px;align-items:center;margin-bottom:10px"></div>
        <div class="mini-label">衍生色（互补 / 明暗变体，点击套用）</div>
        <div id="variants" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"></div>
        <div class="divider"></div>
        <div class="mini-label">游戏常用色（点击套用）</div>
        <div id="presets" style="display:flex;gap:6px;flex-wrap:wrap"></div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">格式输出 <small>OUTPUT FORMATS</small><span class="ph-r"><span class="pill acc" id="lumaPill">相对亮度 —</span></span></div>
        <div class="tpanel-b" id="fmts"></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">实时预览 <small>PREVIEW</small></div>
        <div class="tpanel-b">
          <div class="checker" style="border:1px solid var(--line);border-radius:6px;padding:18px;text-align:center">
            <div id="demoBox" style="display:inline-block;padding:12px 26px;border-radius:8px;font-size:18px;font-weight:700">文字示例 Aa 123</div>
          </div>
          <div class="hint" style="margin-top:8px">棋盘格代表透明区域；预览文字会自动选择更清晰的深色 / 浅色。</div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var state = { r: 242, g: 97, b: 26, a: 1 };
  var hslF = { h: 20, s: 89.26, l: 52.55 }, hsvF = { h: 20, s: 89.26, v: 94.9 };
  var activeSrc = null, recent = ctx.store.get('recent', []) || [];
  var PRESETS = [
    ['#F2611A', '橙'], ['#2A6FD0', '程序蓝'], ['#248E47', '绿'], ['#BF4580', '美术粉'], ['#A86F0C', '策划金'], ['#6B5BD2', '紫'],
    ['#FFFFFF', '白'], ['#1D2430', '夜墨'], ['#EDEFF2', '浅灰'], ['#141619', '深灰'], ['#FFD166', '亮黄'], ['#06D6A0', '青绿']
  ];
  var FORMATS = [
    ['HEX', 'hex'], ['HEX 8 位（RGBA）', 'hex8'], ['Android #AARRGGBB', 'android'], ['RGB', 'rgb'], ['RGBA', 'rgba'],
    ['HSL', 'hsl'], ['HSLA', 'hsla'], ['HSV / HSB', 'hsv'], ['HWB', 'hwb'],
    ['Unity Color（0~1）', 'unity'], ['Godot Color（0~1）', 'godot'], ['GLSL vec4', 'glsl'],
    ['OKLCH', 'oklch'], ['CIE Lab（D65）', 'lab'], ['CMYK', 'cmyk'], ['CSS 变量写法', 'css']
  ];
  var current = {};

  /* ---------- 精确浮点转换 ---------- */
  function f2(v) { return Math.round(v * 100) / 100; }
  function rgbToHslF(r, g, b) {
    r /= 255; g /= 255; b /= 255; var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) { var d = max - min; s = l > 0.5 ? d / (2 - max - min) : d / (max + min); if (max === r) h = (g - b) / d + (g < b ? 6 : 0); else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; }
    return { h: f2(h), s: f2(s * 100), l: f2(l * 100) };
  }
  function hslToRgbF(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
  }
  function rgbToHsvF(r, g, b) {
    r /= 255; g /= 255; b /= 255; var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0, s = max === 0 ? 0 : d / max, v = max;
    if (d !== 0) { if (max === r) h = (g - b) / d + (g < b ? 6 : 0); else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; }
    return { h: f2(h), s: f2(s * 100), v: f2(v * 100) };
  }
  function hsvToRgbF(h, s, v) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; v = Math.max(0, Math.min(100, v)) / 100;
    var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
  }
  function s2l(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function rgbToOklab(r, g, b) {
    r = s2l(r); g = s2l(g); b = s2l(b);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function rgbToLab(r, g, b) {
    r = s2l(r); g = s2l(g); b = s2l(b);
    var X = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, Y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b, Z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883;
    function f(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
    var fx = f(X), fy = f(Y), fz = f(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function rgbToCmyk(r, g, b) {
    r /= 255; g /= 255; b /= 255; var k = 1 - Math.max(r, g, b); if (k >= 0.9999) return [0, 0, 0, 100];
    return [(1 - r - k) / (1 - k) * 100, (1 - g - k) / (1 - k) * 100, (1 - b - k) / (1 - k) * 100, k * 100];
  }
  function parseColorAny(str) {
    str = String(str == null ? '' : str).trim(); if (!str) return null; var m;
    if ((m = str.match(/^#?([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/))) {
      var h = m[1]; if (h.length <= 4) h = h.split('').map(function (c) { return c + c; }).join('');
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
    }
    m = str.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      var p = m[1].split(/[,/\s]+/).filter(Boolean).map(function (x) { return x.indexOf('%') >= 0 ? parseFloat(x) : parseFloat(x); });
      if (p.length >= 3 && p.slice(0, 3).every(isFinite)) {
        var pct = m[1].trim().indexOf('%') >= 0, sc = pct ? 2.55 : 1, a = p.length > 3 ? (m[1].split(/[,/]/).length > 3 ? parseFloat(m[1].split(/[,/]/)[3]) : parseFloat(m[1].split(/[,/]/).pop())) : 1;
        if (!isFinite(a)) a = 1; if (m[1].split(/[,/]/).pop().indexOf('%') >= 0) a /= 100;
        return { r: Math.max(0, Math.min(255, p[0] * sc)), g: Math.max(0, Math.min(255, p[1] * sc)), b: Math.max(0, Math.min(255, p[2] * sc)), a: Math.max(0, Math.min(1, a)) };
      }
    }
    m = str.match(/^hsla?\(([^)]+)\)$/i);
    if (m) {
      var q = m[1].split(/[,/\s]+/).filter(Boolean), hh = parseFloat(q[0]), ss = parseFloat(q[1]), ll = parseFloat(q[2]), aa = q.length > 3 ? parseFloat(q[3]) : 1;
      if (q[q.length - 1].indexOf('%') >= 0 && q.length > 3) aa = parseFloat(q[q.length - 1]) / 100;
      if ([hh, ss, ll].every(isFinite)) { var rgb = hslToRgbF(hh, ss, ll); return { r: rgb.r, g: rgb.g, b: rgb.b, a: isFinite(aa) ? Math.max(0, Math.min(1, aa)) : 1 }; }
    }
    m = str.match(/^hsv\(([^)]+)\)$/i);
    if (m) {
      var w = m[1].split(/[,/\s]+/).filter(Boolean), hv = parseFloat(w[0]), sv = parseFloat(w[1]), vv = parseFloat(w[2]), av = w.length > 3 ? parseFloat(w[3]) : 1;
      if ([hv, sv, vv].every(isFinite)) { var rgb2 = hsvToRgbF(hv, sv, vv); return { r: rgb2.r, g: rgb2.g, b: rgb2.b, a: isFinite(av) ? Math.max(0, Math.min(1, av)) : 1 }; }
    }
    // 颜色名等：借用浏览器 canvas 归一化（同时支持现代 hsl 空格语法）
    try {
      var cvs = document.createElement('canvas'), g2 = cvs.getContext('2d'); g2.fillStyle = '#010203'; g2.fillStyle = str; var norm = g2.fillStyle;
      if (norm && norm !== '#010203') { var r2 = parseColorAny(norm); if (r2) return r2; }
    } catch (e) { }
    return null;
  }
  function packToRgba(r, g, b, a) { return { r: Math.round(Math.max(0, Math.min(255, r))), g: Math.round(Math.max(0, Math.min(255, g))), b: Math.round(Math.max(0, Math.min(255, b))), a: Math.max(0, Math.min(1, a)) }; }

  function compute() {
    var r = state.r, g = state.g, b = state.b, a = state.a;
    var hex6 = GK.color.rgbToHex(r, g, b), hex8 = GK.color.rgbToHex(r, g, b, a);
    var aStr = String(GK.round(a, 3)), h = hslF.h, s = hslF.s, l = hslF.l, hv = hsvF.h, sv = hsvF.s, vv = hsvF.v;
    var okl = rgbToOklab(r, g, b), okL = okl[0], okC = Math.sqrt(okl[1] * okl[1] + okl[2] * okl[2]), okH = ((Math.atan2(okl[2], okl[1]) * 180 / Math.PI) % 360 + 360) % 360;
    var lab = rgbToLab(r, g, b), cmyk = rgbToCmyk(r, g, b);
    var rf = (r / 255).toFixed(4), gf = (g / 255).toFixed(4), bf = (b / 255).toFixed(4), af = a.toFixed(4);
    current = {
      hex: hex6, hex8: hex8,
      android: '#' + Math.round(a * 255).toString(16).padStart(2, '0').toUpperCase() + hex6.slice(1),
      rgb: 'rgb(' + r + ', ' + g + ', ' + b + ')', rgba: 'rgba(' + r + ', ' + g + ', ' + b + ', ' + aStr + ')',
      hsl: 'hsl(' + h + ', ' + s + '%, ' + l + '%)', hsla: 'hsla(' + h + ', ' + s + '%, ' + l + '%, ' + aStr + ')',
      hsv: 'hsv(' + hv + ', ' + sv + '%, ' + vv + '%)',
      hwb: 'hwb(' + h + ' ' + (Math.min(r, g, b) / 255 * 100).toFixed(1) + '% ' + (100 - Math.max(r, g, b) / 255 * 100).toFixed(1) + '%)',
      unity: 'new Color(' + rf + 'f, ' + gf + 'f, ' + bf + 'f, ' + af + 'f)', godot: 'Color(' + rf + ', ' + gf + ', ' + bf + ', ' + af + ')',
      glsl: 'vec4(' + rf + ', ' + gf + ', ' + bf + ', ' + af + ')',
      oklch: 'oklch(' + (okL * 100).toFixed(2) + '% ' + okC.toFixed(4) + ' ' + okH.toFixed(2) + ')',
      lab: 'lab(' + lab[0].toFixed(2) + ' ' + lab[1].toFixed(2) + ' ' + lab[2].toFixed(2) + ')',
      cmyk: 'cmyk(' + cmyk.map(function (x) { return x.toFixed(1) + '%'; }).join(', ') + ')',
      css: '--color: ' + 'rgba(' + r + ', ' + g + ', ' + b + ', ' + aStr + ');'
    };
    var rgba = 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
    $('#prev').style.background = rgba;
    var lum = GK.color.luminance(r, g, b);
    $('#lumaPill').textContent = '相对亮度 ' + lum.toFixed(3);
    $('#demoBox').style.background = rgba; $('#demoBox').style.color = lum > 0.35 ? '#141619' : '#FFFFFF';
    var html = '';
    FORMATS.forEach(function (f) {
      html += '<div class="rowf" style="align-items:center;margin-bottom:7px"><span style="flex:none;width:148px;font-size:12px;color:var(--sub)">' + f[0] + '</span><div class="out" data-f="' + f[1] + '" style="flex:1;min-height:32px;padding:5px 10px;margin:0;font-family:var(--mono);font-size:11.5px;overflow:auto">' + GK.esc(current[f[1]]) + '</div><button class="btn sm" data-cp="' + f[1] + '">' + GK.icon('copy', 11) + ' 复制</button></div>';
    });
    $('#fmts').innerHTML = html;
    var src = activeSrc;
    if (src !== 'picker' && src !== 'hex') $('#picker').value = hex6;
    if (src !== 'hex') $('#hex').value = a < 0.999 ? hex8 : hex6;
    if (src !== 'r') $('#r').value = r; if (src !== 'g') $('#g').value = g; if (src !== 'b') $('#b').value = b;
    if (src !== 'h' && src !== 's' && src !== 'l') { $('#h').value = h; $('#s').value = s; $('#l').value = l; }
    if (src !== 'hv' && src !== 'sv' && src !== 'vv') { $('#hv').value = hv; $('#sv').value = sv; $('#vv').value = vv; }
    if (src !== 'alpha') $('#alpha').value = Math.round(a * 1000) / 10;
    $('#aVal').textContent = Math.round(a * 100) + '%'; $('#aTxt').textContent = a.toFixed(2);
    renderRecent(); renderVariants();
  }
  function renderRecent() {
    var box = $('#recentBox');
    if (!recent.length) { box.innerHTML = '<span class="hint" style="margin:0">还没有记录，改一次颜色或点吸管后会出现在这里</span>'; return; }
    box.innerHTML = recent.map(function (c) { return '<button data-recent="' + c + '" title="' + c + '" style="width:26px;height:26px;border-radius:5px;border:1px solid var(--line2);background:' + c + ';padding:0;cursor:pointer"></button>'; }).join('') + '<button class="btn xs ghost" id="clearRecent" style="margin-left:2px">清空</button>';
  }
  function renderVariants() {
    var r = state.r, g = state.g, b = state.b;
    var comp = hslToRgbF(hslF.h + 180, hslF.s, hslF.l), lighter = hslToRgbF(hslF.h, hslF.s, Math.min(100, hslF.l + 12)), darker = hslToRgbF(hslF.h, hslF.s, Math.max(0, hslF.l - 12)), desat = hslToRgbF(hslF.h, Math.max(0, hslF.s - 25), hslF.l);
    var list = [['互补 +180°', comp], ['亮 +12%', lighter], ['暗 -12%', darker], ['降饱和 -25%', desat]];
    $('#variants').innerHTML = list.map(function (it) { var hex = GK.color.rgbToHex(it[1].r, it[1].g, it[1].b); return '<button class="chipbtn" data-apply="' + hex + '" title="点击套用 ' + hex + '" style="display:inline-flex;align-items:center;gap:5px;padding:2px 8px 2px 4px"><i style="width:12px;height:12px;border-radius:3px;background:' + hex + ';border:1px solid rgba(0,0,0,.2)"></i>' + it[0] + ' ' + hex + '</button>'; }).join('');
  }
  function pushRecent() {
    var hex = GK.color.rgbToHex(state.r, state.g, state.b, state.a < 0.999 ? state.a : undefined);
    recent = recent.filter(function (x) { return x !== hex; }); recent.unshift(hex); if (recent.length > 14) recent.length = 14;
    ctx.store.set('recent', recent);
  }
  function setRgb(r, g, b, a, fromHsl) {
    var o = packToRgba(r, g, b, a === undefined ? state.a : a);
    state.r = o.r; state.g = o.g; state.b = o.b; state.a = o.a;
    if (!fromHsl) { hslF = rgbToHslF(state.r, state.g, state.b); hsvF = rgbToHsvF(state.r, state.g, state.b); }
    compute();
  }

  root.addEventListener('input', function (e) {
    var id = e.target.id; activeSrc = id;
    if (id === 'picker') { var c = parseColorAny($('#picker').value); if (c) setRgb(c.r, c.g, c.b, state.a); }
    else if (id === 'alpha') { state.a = (+$('#alpha').value) / 100; compute(); }
    else if (id === 'hex') {
      var p = parseColorAny($('#hex').value);
      if (p) { $('#hex').style.borderColor = ''; setRgb(p.r, p.g, p.b, p.a); } else $('#hex').style.borderColor = 'var(--red)';
    } else if (id === 'r' || id === 'g' || id === 'b') {
      setRgb(parseFloat($('#r').value) || 0, parseFloat($('#g').value) || 0, parseFloat($('#b').value) || 0, state.a);
    } else if (id === 'h' || id === 's' || id === 'l') {
      var hh = ((parseFloat($('#h').value) || 0) % 360 + 360) % 360, ss = Math.max(0, Math.min(100, parseFloat($('#s').value) || 0)), ll = Math.max(0, Math.min(100, parseFloat($('#l').value) || 0));
      hslF = { h: f2(hh), s: f2(ss), l: f2(ll) };
      var rgb = hslToRgbF(hh, ss, ll); hsvF = rgbToHsvF(rgb.r, rgb.g, rgb.b);
      setRgb(rgb.r, rgb.g, rgb.b, state.a, true);
    } else if (id === 'hv' || id === 'sv' || id === 'vv') {
      var hv = ((parseFloat($('#hv').value) || 0) % 360 + 360) % 360, sv = Math.max(0, Math.min(100, parseFloat($('#sv').value) || 0)), vv = Math.max(0, Math.min(100, parseFloat($('#vv').value) || 0));
      var rgb3 = hsvToRgbF(hv, sv, vv); hslF = rgbToHslF(rgb3.r, rgb3.g, rgb3.b); hsvF = { h: f2(hv), s: f2(sv), v: f2(vv) };
      setRgb(rgb3.r, rgb3.g, rgb3.b, state.a, true);
    }
    activeSrc = null;
  });
  root.addEventListener('change', function (e) { if (['picker', 'hex', 'alpha', 'r', 'g', 'b', 'h', 's', 'l', 'hv', 'sv', 'vv'].indexOf(e.target.id) >= 0) { pushRecent(); renderRecent(); } });
  $('#fmts').addEventListener('click', function (e) { var b = e.target.closest('button[data-cp]'); if (!b) return; GK.copy(current[b.dataset.cp]); GK.toast('已复制 ' + b.dataset.cp.toUpperCase()); });
  $('#presets').innerHTML = PRESETS.map(function (p) { return '<button title="' + p[1] + ' ' + p[0] + '" data-hex="' + p[0] + '" style="width:30px;height:30px;border-radius:6px;border:1px solid var(--line2);background:' + p[0] + ';padding:0"></button>'; }).join('');
  $('#presets').addEventListener('click', function (e) { var b = e.target.closest('button[data-hex]'); if (!b) return; var c = parseColorAny(b.dataset.hex); if (c) { setRgb(c.r, c.g, c.b, 1); pushRecent(); renderRecent(); } });
  root.addEventListener('click', function (e) {
    var rb = e.target.closest('[data-recent]'); if (rb) { var c = parseColorAny(rb.dataset.recent); if (c) setRgb(c.r, c.g, c.b, c.a); return; }
    if (e.target.id === 'clearRecent') { recent = []; ctx.store.set('recent', []); renderRecent(); return; }
    var vb = e.target.closest('[data-apply]'); if (vb) { var c2 = parseColorAny(vb.dataset.apply); if (c2) { setRgb(c2.r, c2.g, c2.b, 1); pushRecent(); renderRecent(); } }
  });
  $('#eyedrop').onclick = function () {
    if (!window.EyeDropper) { GK.toast('当前浏览器不支持屏幕吸管（需 Chrome / Edge 桌面版），请用左侧系统取色器', 'err'); return; }
    try {
      var ed = new window.EyeDropper();
      ed.open().then(function (res) {
        var c = parseColorAny(res.sRGBHex); if (!c) return;
        activeSrc = 'picker'; setRgb(c.r, c.g, c.b, 1); activeSrc = null; pushRecent(); renderRecent(); GK.toast('已吸取 ' + current.hex);
      }).catch(function () { });
    } catch (err) { GK.toast('吸管启动失败：' + err.message, 'err'); }
  };

  ctx.registerState({
    get: function () { return { recent: recent.slice() }; },
    set: function (s) { if (s && Array.isArray(s.recent)) { recent = s.recent.slice(); renderRecent(); } }
  });

  hslF = rgbToHslF(state.r, state.g, state.b); hsvF = rgbToHsvF(state.r, state.g, state.b);
  compute();
});