/* 多色渐变生成器 v2：透明度 / 插值空间 / 径向椭圆 / 中点权重 / 重复渐变 / PNG 贴图 / JSON 导入 / 预设 / 历史 / 图片取色 */
GK.registerTool('gradient-gen', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">渐变参数 <small>GRADIENT SETTINGS</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end">
            <div class="f" style="flex:none;margin:0"><span>渐变类型</span>
              <div class="seg" id="typeSeg">
                <button data-t="linear" class="on">线性 linear</button><button data-t="radial">径向 radial</button><button data-t="conic">锥形 conic</button>
              </div>
            </div>
            <label class="f" id="angleF" style="flex:1;min-width:170px;margin:0"><span id="angleLab">角度 <em>deg · 0° 向上，顺时针</em></span>
              <div style="display:flex;gap:8px;align-items:center"><input type="range" id="angR" min="0" max="360" step="1" value="90" style="flex:1;accent-color:var(--accent)"><input type="number" id="ang" value="90" min="0" max="360" step="1" style="width:72px;flex:none"></div>
            </label>
          </div>
          <div class="rowf" style="margin-top:10px;align-items:flex-end">
            <label class="f" id="shapeF" style="flex:none;width:150px;margin:0;display:none"><span>径向形状</span><select id="radShape"><option value="circle">圆形 circle</option><option value="ellipse">椭圆 ellipse</option></select></label>
            <label class="f" style="flex:none;width:190px;margin:0"><span>插值空间 <em>影响中段颜色</em></span><select id="space"><option value="srgb">sRGB（CSS 默认）</option><option value="linear">Linear（物理光）</option><option value="oklab">OKLab（感知均匀，不发灰）</option></select></label>
            <label class="f" style="flex:none;width:140px;margin:0"><span>重复</span><select id="repeat"><option value="no">平铺一次（普通）</option><option value="yes">重复 repeating</option></select></label>
          </div>
          <div class="rowf" id="centerRow" style="margin-top:10px;display:none;align-items:flex-end">
            <label class="f" style="flex:1;margin:0"><span>中心 X <em>%</em></span><input type="number" id="cx" value="50" min="0" max="100" step="1"></label>
            <label class="f" style="flex:1;margin:0"><span>中心 Y <em>%</em></span><input type="number" id="cy" value="50" min="0" max="100" step="1"></label>
          </div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">色标 <small>COLOR STOPS</small><span class="ph-r"><button class="btn xs" id="addStop">＋ 添加色标</button></span></div>
        <div class="tpanel-b">
          <div id="stopList"></div>
          <div class="mini-label" style="margin-top:10px">预览与拖拽（拖动圆点改位置，点击空白处插入新色标）</div>
          <div id="preview" style="height:74px;border-radius:8px;border:1px solid var(--line2);position:relative;overflow:hidden;background-image:linear-gradient(45deg,#8883 25%,transparent 25%,transparent 75%,#8883 75%),linear-gradient(45deg,#8883 25%,transparent 25%,transparent 75%,#8883 75%);background-size:14px 14px;background-position:0 0,7px 7px"><canvas id="previewCv" style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas></div>
          <div class="gstrip" id="strip" title="拖动色标圆点调整位置；点击空白处按当前位置取色并新增色标"></div>
          <div class="hint">每个色标支持：颜色、透明度 Alpha（0 完全透明 ~ 1 不透明）、位置 0~100%、中点权重（该色标到下一个色标之间的颜色中点位置，50% 为均匀过渡）。列表顺序不影响输出（代码按位置从小到大排列）。</div>
        </div>
      </div>

      <div class="tpanel">
        <div class="tpanel-h">预设 / 历史 / 取色 <small>PRESETS · HISTORY · PICK</small></div>
        <div class="tpanel-b">
          <div class="hint" style="margin:0 0 6px">预设</div>
          <div id="presets" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
            <button class="chipbtn" data-p="sunset">日落</button><button class="chipbtn" data-p="neon">霓虹</button><button class="chipbtn" data-p="ocean">深海</button><button class="chipbtn" data-p="aurora">极光</button><button class="chipbtn" data-p="fade">渐隐透明</button><button class="chipbtn" data-p="health">血条绿→红</button><button class="chipbtn" data-p="repeat">重复条纹</button>
          </div>
          <div class="rowf" style="align-items:center;gap:8px;flex-wrap:wrap">
            <button class="btn sm" id="saveHist">保存当前到历史</button>
            <span id="histBox" style="display:inline-flex;gap:5px;flex-wrap:wrap"></span>
          </div>
          <div class="rowf" style="align-items:center;gap:8px;margin-top:10px;flex-wrap:wrap">
            <label class="btn sm ghost" style="cursor:pointer;margin:0">从图片取色<input type="file" id="imgPick" accept="image/*" style="display:none"></label>
            <span class="hint" id="pickNote" style="margin:0">从图片提取 5 个主色，自动排成渐变。</span>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">导出代码 <small>CODE OUTPUT</small>
          <span class="ph-r" style="display:flex;gap:5px"><button class="btn xs ghost" id="cp">复制</button><button class="btn xs ghost" id="dl">下载代码</button></span>
        </div>
        <div class="tpanel-b">
          <div class="seg" id="outTabs" style="margin-bottom:10px;flex-wrap:wrap">
            <button data-o="css" class="on">CSS</button><button data-o="glsl">GLSL</button><button data-o="wgsl">WGSL</button><button data-o="hlsl">Unity HLSL</button><button data-o="json">JSON</button>
          </div>
          <textarea id="out" class="code" style="min-height:300px;white-space:pre-wrap;word-break:break-all" readonly spellcheck="false"></textarea>
          <div class="hint" id="outHint" style="margin-top:8px"></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导出 PNG 渐变贴图 <small>PNG TEXTURE</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
            <label class="f" style="flex:1;min-width:90px;margin:0"><span>宽 px <em>做 1D 纹理填 1</em></span><input type="number" id="pngW" value="256" min="1" max="2048" step="1"></label>
            <label class="f" style="flex:1;min-width:90px;margin:0"><span>高 px <em>做 1×256 纹理填 256</em></span><input type="number" id="pngH" value="256" min="1" max="2048" step="1"></label>
            <button class="btn primary" id="dlPng" style="flex:none">导出 PNG</button>
          </div>
          <div class="hint" style="margin-top:8px">PNG 按当前插值空间、形状、角度、透明度逐像素生成，和 CSS 预览一致；做 UI 渐隐贴图建议 1×256 或 256×1。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">导入 JSON <small>IMPORT</small></div>
        <div class="tpanel-b">
          <div class="rowf" style="gap:8px;flex-wrap:wrap;align-items:center">
            <label class="btn sm ghost" style="cursor:pointer;margin:0">选择 JSON 文件<input type="file" id="impJsonFile" accept=".json,application/json" style="display:none"></label>
            <button class="btn sm ghost" id="impPasteToggle">粘贴 JSON</button>
          </div>
          <div id="impPasteWrap" style="display:none;margin-top:8px">
            <textarea id="impPaste" class="code" rows="4" placeholder="把导出的 JSON 粘贴到这里..." spellcheck="false"></textarea>
            <button class="btn sm primary" id="impApply" style="margin-top:6px">应用 JSON</button>
          </div>
          <div class="hint" id="impNote" style="margin-top:8px">支持本工具导出的 JSON（type / angle / center / space / shape / repeat / stops，颜色可为 HEX、8 位 HEX 或 rgba）。</div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var C = GK.color;
  var stops = [
    { id: 1, color: '#F2611A', alpha: 1, pos: 0, mid: 0.5 },
    { id: 2, color: '#3B82F6', alpha: 1, pos: 100, mid: 0.5 }
  ], uid = 3, type = 'linear', outTab = 'css', angle = 90, cx = 50, cy = 50, dragId = null, space = 'srgb', radShape = 'circle', repeating = false;
  var history = ctx.store.get('history', []) || [];
  var PRESETS = {
    sunset: { type: 'linear', angle: 90, stops: [{ color: '#F2611A', pos: 0 }, { color: '#FFD166', pos: 55 }, { color: '#3B82F6', pos: 100 }] },
    neon: { type: 'linear', angle: 135, stops: [{ color: '#FF2E88', pos: 0 }, { color: '#8A2BE2', pos: 50 }, { color: '#00E5FF', pos: 100 }], space: 'oklab' },
    ocean: { type: 'linear', angle: 180, stops: [{ color: '#0B1F3A', pos: 0 }, { color: '#1565C0', pos: 55 }, { color: '#4DD0E1', pos: 100 }], space: 'linear' },
    aurora: { type: 'linear', angle: 120, stops: [{ color: '#00C9A7', pos: 0 }, { color: '#3A86FF', pos: 35 }, { color: '#8338EC', pos: 68 }, { color: '#FF006E', pos: 100 }], space: 'oklab' },
    fade: { type: 'linear', angle: 180, stops: [{ color: '#F2611A', alpha: 1, pos: 0 }, { color: '#F2611A', alpha: 0, pos: 100 }] },
    health: { type: 'linear', angle: 90, stops: [{ color: '#4CAF50', pos: 0 }, { color: '#FFEB3B', pos: 50 }, { color: '#F44336', pos: 100 }] },
    repeat: { type: 'linear', angle: 45, repeating: true, stops: [{ color: '#1E293B', pos: 0 }, { color: '#1E293B', pos: 10 }, { color: '#334155', pos: 10 }, { color: '#334155', pos: 20 }] }
  };
  function clampPos(v) { v = parseFloat(v); if (!isFinite(v)) v = 0; return Math.round(Math.max(0, Math.min(100, v)) * 10) / 10; }
  function sorted() { return stops.slice().sort(function (a, b) { return a.pos - b.pos; }); }
  function normHex(c) { var r = C.hexToRgb(c); return r ? C.rgbToHex(r.r, r.g, r.b) : '#000000'; }
  function hex8(c) { var r = C.hexToRgb(c), a = Math.round((c._alpha == null ? 1 : c._alpha) * 255); return C.rgbToHex(r.r, r.g, r.b) + a.toString(16).padStart(2, '0').toUpperCase(); }
  function parseColorText(txt, fallbackAlpha) {
    txt = String(txt || '').trim();
    var m;
    if ((m = txt.match(/^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/))) {
      var hex = '#' + m[1].toUpperCase(), a = m[2] ? parseInt(m[2], 16) / 255 : (fallbackAlpha == null ? 1 : fallbackAlpha);
      return { color: hex, alpha: a };
    }
    if ((m = txt.match(/^rgba?\(([^)]+)\)$/i))) {
      var parts = m[1].split(/[,/\s]+/).filter(Boolean).map(parseFloat);
      if (parts.length >= 3 && parts.slice(0, 3).every(isFinite)) return { color: C.rgbToHex(parts[0], parts[1], parts[2]), alpha: parts.length > 3 && isFinite(parts[3]) ? Math.max(0, Math.min(1, parts[3])) : (fallbackAlpha == null ? 1 : fallbackAlpha) };
    }
    return null;
  }
  function cssColor(st) {
    var r = C.hexToRgb(st.color); if (!r) return st.color;
    if (st.alpha == null || st.alpha >= 0.999) return st.color;
    return 'rgba(' + r.r + ', ' + r.g + ', ' + r.b + ', ' + (Math.round(st.alpha * 1000) / 1000) + ')';
  }
  function inputColor(st) { var r = C.hexToRgb(st.color); if (st.alpha == null || st.alpha >= 0.999) return st.color; return C.rgbToHex(r.r, r.g, r.b); }
  function rnd(v) { return Math.round(v * 10000) / 10000; }

  /* ---------- 颜色空间插值 ---------- */
  function s2l(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function l2s(c) { c = Math.max(0, Math.min(1, c)); return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function rgb2oklab(r, g, b) {
    r = s2l(r / 255); g = s2l(g / 255); b = s2l(b / 255);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function oklab2rgb(L, A, B) {
    var l_ = L + 0.3963377774 * A + 0.2158037573 * B, m_ = L - 0.1055613458 * A - 0.0638541728 * B, s_ = L - 0.0894841775 * A - 1.2914855480 * B;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [l2s(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) * 255, l2s(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) * 255, l2s(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s) * 255];
  }
  function mixRGB(a, b, t) {
    var ra = C.hexToRgb(a.color), rb = C.hexToRgb(b.color);
    var al = (a.alpha == null ? 1 : a.alpha), bl = (b.alpha == null ? 1 : b.alpha);
    var alpha = al + (bl - al) * t;
    if (space === 'linear') {
      var outL = [0, 1, 2].map(function (i) { var ca = s2l([ra.r, ra.g, ra.b][i] / 255), cb = s2l([rb.r, rb.g, rb.b][i] / 255); return l2s(ca + (cb - ca) * t) * 255; });
      return { color: C.rgbToHex(outL[0], outL[1], outL[2]), alpha: alpha };
    }
    if (space === 'oklab') {
      var la = rgb2oklab(ra.r, ra.g, ra.b), lb = rgb2oklab(rb.r, rb.g, rb.b);
      var o = oklab2rgb(la[0] + (lb[0] - la[0]) * t, la[1] + (lb[1] - la[1]) * t, la[2] + (lb[2] - la[2]) * t);
      return { color: C.rgbToHex(o[0], o[1], o[2]), alpha: alpha };
    }
    return { color: C.rgbToHex(ra.r + (rb.r - ra.r) * t, ra.g + (rb.g - ra.g) * t, ra.b + (rb.b - ra.b) * t), alpha: alpha };
  }
  function colAtPos(p) {
    var s = sorted();
    if (!s.length) return { color: '#000000', alpha: 1 };
    if (repeating && s.length > 1) {
      var first = s[0].pos, last = s[s.length - 1].pos, span = last - first;
      if (span > 1e-6) { p = first + (((p - first) % span) + span) % span; }
    }
    if (p <= s[0].pos) return { color: s[0].color, alpha: s[0].alpha == null ? 1 : s[0].alpha };
    if (p >= s[s.length - 1].pos) return { color: s[s.length - 1].color, alpha: s[s.length - 1].alpha == null ? 1 : s[s.length - 1].alpha };
    for (var i = 0; i < s.length - 1; i++) {
      if (p >= s[i].pos && p <= s[i + 1].pos) {
        var span2 = s[i + 1].pos - s[i].pos; if (span2 <= 1e-6) return { color: s[i].color, alpha: s[i].alpha == null ? 1 : s[i].alpha };
        var u = (p - s[i].pos) / span2, mid = s[i].mid == null ? 0.5 : s[i].mid;
        mid = Math.max(0.02, Math.min(0.98, mid));
        var u2 = u < mid ? 0.5 * u / mid : 0.5 + 0.5 * (u - mid) / (1 - mid);
        return mixRGB(s[i], s[i + 1], u2);
      }
    }
    return { color: s[s.length - 1].color, alpha: 1 };
  }
  function spaceCss() { return space === 'srgb' ? '' : ' in ' + (space === 'linear' ? 'srgb-linear' : 'oklab'); }
  function stopStr() {
    var s = sorted(), out = [];
    s.forEach(function (st, i) {
      out.push(cssColor(st) + ' ' + (Math.round(st.pos * 10) / 10) + '%');
      if (i < s.length - 1) {
        var mid = st.mid == null ? 0.5 : st.mid;
        if (Math.abs(mid - 0.5) > 0.005) out.push((Math.round((st.pos + (s[i + 1].pos - st.pos) * mid) * 10) / 10) + '%');
      }
    });
    return out.join(', ');
  }
  function cssStr() {
    var pre = repeating ? 'repeating-' : '', sp = spaceCss();
    if (type === 'linear') return 'background: ' + pre + 'linear-gradient(' + Math.round(angle) + 'deg' + sp + ', ' + stopStr() + ');';
    if (type === 'radial') return 'background: ' + pre + 'radial-gradient(' + radShape + ' farthest-corner at ' + Math.round(cx) + '% ' + Math.round(cy) + '%' + sp + ', ' + stopStr() + ');';
    return 'background: ' + pre + 'conic-gradient(from ' + Math.round(angle) + 'deg at ' + Math.round(cx) + '% ' + Math.round(cy) + '%' + sp + ', ' + stopStr() + ');';
  }
    function shaderColor(st, lang) {
      var c = C.hexToRgb(st.color), a = st.alpha == null ? 1 : st.alpha;
      var r = (c.r / 255).toFixed(4), g = (c.g / 255).toFixed(4), b = (c.b / 255).toFixed(4), al = a.toFixed(4);
      if (lang === 'wgsl') return 'vec4<f32>(' + r + ', ' + g + ', ' + b + ', ' + al + ')';
      if (lang === 'hlsl') return 'float4(' + r + ', ' + g + ', ' + b + ', ' + al + ')';
      return 'vec4(' + r + ', ' + g + ', ' + b + ', ' + al + ')';
    }
    function spaceNote() {
      return space === 'srgb' ? 'sRGB 直接插值' : space === 'linear' ? 'Linear 线性光空间插值（sRGB→linear→sRGB）' : 'OKLab 感知均匀空间插值（sRGB→OKLab→sRGB）';
    }
    function glslSpaceFns() {
      var L = [];
      if (space === 'linear' || space === 'oklab') {
        L.push('vec3 gk_s2l(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }');
        L.push('vec3 gk_l2s(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }');
      }
      if (space === 'oklab') {
        L.push('vec3 gk_rgb2oklab(vec3 c) {');
        L.push('    c = gk_s2l(c);');
        L.push('    vec3 lms = vec3(0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b, 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b, 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b);');
        L.push('    lms = pow(max(lms, vec3(0.0)), vec3(1.0 / 3.0));');
        L.push('    return vec3(0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z, 1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z, 0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);');
        L.push('}');
        L.push('vec3 gk_oklab2rgb(vec3 lab) {');
        L.push('    float l_ = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;');
        L.push('    float m_ = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;');
        L.push('    float s_ = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;');
        L.push('    vec3 lms = vec3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);');
        L.push('    return gk_l2s(vec3(4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z, -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z, -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z));');
        L.push('}');
        L.push('vec4 gk_mix(vec4 a, vec4 b, float t) { return vec4(gk_oklab2rgb(mix(gk_rgb2oklab(a.rgb), gk_rgb2oklab(b.rgb), t)), mix(a.a, b.a, t)); }');
      } else if (space === 'linear') {
        L.push('vec4 gk_mix(vec4 a, vec4 b, float t) { return vec4(gk_l2s(mix(gk_s2l(a.rgb), gk_s2l(b.rgb), t)), mix(a.a, b.a, t)); }');
      } else {
        L.push('vec4 gk_mix(vec4 a, vec4 b, float t) { return mix(a, b, t); }');
      }
      return L;
    }
    function glslStr() {
      var s = sorted(), L = [];
      var typeName = type === 'linear' ? '线性 linear' : type === 'radial' ? '径向 radial' : '锥形 conic';
      L.push('// Dev Toolbox 多色渐变 · ' + typeName + ' · 插值空间 ' + spaceNote() + ' · ' + (repeating ? '重复 repeating' : '单次'));
      L.push('// ===== 顶点着色器 Vertex Shader（WebGL 1 / GLSL ES 1.00，单独编译） =====');
      L.push('// attribute vec2 aPos;');
      L.push('// varying vec2 uv;');
      L.push('// void main() {');
      L.push('//     uv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); // 左上角 uv=(0,0)');
      L.push('//     gl_Position = vec4(aPos, 0.0, 1.0);');
      L.push('// }');
      L.push('');
      L.push('// ===== 片元着色器 Fragment Shader =====');
      L.push('precision highp float;');
      L.push('varying vec2 uv; // 由顶点着色器插值传入');
      L.push('uniform float uAspect; // 视口宽高比 = 宽 / 高，默认 1.0');
      L.push('');
      glslSpaceFns().forEach(function (l) { L.push(l); });
      L.push('');
      L.push('// uv 为 0~1 坐标（左上角 0,0，右下角 1,1）；返回 sRGB 颜色 + Alpha (vec4)');
      L.push('vec4 gkGradient(float t) {');
      if (repeating && s.length > 1) { var sp0 = s[0].pos / 100, sp1 = s[s.length - 1].pos / 100; L.push('    t = ' + sp0.toFixed(4) + ' + fract((t - ' + sp0.toFixed(4) + ') / ' + Math.max(1e-4, sp1 - sp0).toFixed(4) + ') * ' + Math.max(1e-4, sp1 - sp0).toFixed(4) + ';'); }
      if (s.length === 1) L.push('    return ' + shaderColor(s[0], 'glsl') + '; // ' + s[0].color);
      else {
        for (var i = 0; i < s.length - 1; i++) {
          var a = s[i], b = s[i + 1], pa = a.pos / 100, pb = b.pos / 100, span = Math.max(1e-4, pb - pa), mid = Math.max(0.02, Math.min(0.98, a.mid == null ? 0.5 : a.mid));
          if (b.pos - a.pos <= 0.001) L.push('    if (t <= ' + pb.toFixed(4) + ') return ' + shaderColor(a, 'glsl') + '; // ' + a.color);
          else {
            var u = '(clamp((t - ' + pa.toFixed(4) + ') / ' + span.toFixed(4) + ', 0.0, 1.0))';
            var u2 = Math.abs(mid - 0.5) < 0.005 ? u : '((' + u + ' < ' + mid.toFixed(3) + ') ? 0.5 * ' + u + ' / ' + mid.toFixed(3) + ' : 0.5 + 0.5 * (' + u + ' - ' + mid.toFixed(3) + ') / ' + (1 - mid).toFixed(3) + ')';
            L.push('    if (t <= ' + pb.toFixed(4) + ') return gk_mix(' + shaderColor(a, 'glsl') + ', ' + shaderColor(b, 'glsl') + ', ' + u2 + '); // ' + a.pos + '% → ' + b.pos + '%');
          }
        }
        L.push('    return ' + shaderColor(s[s.length - 1], 'glsl') + '; // ' + s[s.length - 1].color + ' @ ' + s[s.length - 1].pos + '%');
      }
      L.push('}');
      L.push('');
      L.push('void main() {');
      if (type === 'linear') {
        L.push('    float ang = radians(' + Math.round(angle) + '.0);');
        L.push('    vec2 dir = vec2(sin(ang), -cos(ang)); // CSS 角度：0° 朝上，顺时针');
        L.push('    float denom = abs(uAspect * dir.x) + abs(dir.y); // 与 CSS 渐变线长度一致');
        L.push('    float t = clamp(dot(vec2((uv.x - 0.5) * uAspect, uv.y - 0.5), dir) / max(denom, 1e-4) + 0.5, 0.0, 1.0);');
      } else if (type === 'radial') {
        L.push('    vec2 c = vec2(' + (cx / 100).toFixed(3) + ', ' + (cy / 100).toFixed(3) + ');');
        if (radShape === 'ellipse') {
          L.push('    // ellipse farthest-corner（CSS 公式）：rx = sqrt(2)·max(cx, 1-cx)，ry = sqrt(2)·max(cy, 1-cy)（按各自轴归一化）');
          L.push('    vec2 er = vec2(max(c.x, 1.0 - c.x), max(c.y, 1.0 - c.y)) * 1.41421356;');
          L.push('    float t = clamp(length((uv - c) / max(er, vec2(1e-4))), 0.0, 1.0);');
        } else {
          L.push('    // circle farthest-corner：按宽高比修正，与 CSS 的圆形一致');
          L.push('    vec2 d = vec2((uv.x - c.x) * uAspect, uv.y - c.y);');
          L.push('    float rMax = max(max(length(vec2(c.x * uAspect, c.y)), length(vec2((1.0 - c.x) * uAspect, c.y))), max(length(vec2(c.x * uAspect, 1.0 - c.y)), length(vec2((1.0 - c.x) * uAspect, 1.0 - c.y))));');
          L.push('    float t = clamp(length(d) / max(rMax, 1e-4), 0.0, 1.0);');
        }
      } else {
        L.push('    vec2 c = vec2(' + (cx / 100).toFixed(3) + ', ' + (cy / 100).toFixed(3) + ');');
        L.push('    float angDeg = degrees(atan(uv.x - c.x, -(uv.y - c.y))); // 0° 朝上，顺时针');
        L.push('    float t = fract((angDeg - ' + Math.round(angle) + '.0) / 360.0 + 1.0);');
      }
      L.push('    gl_FragColor = gkGradient(t);');
      L.push('}');
      return L.join('\n');
    }
    function wgslSpaceFns() {
      var L = [];
      if (space === 'linear' || space === 'oklab') {
        L.push('fn gk_s2l(c: vec3<f32>) -> vec3<f32> { return mix(c / 12.92, pow((c + vec3<f32>(0.055)) / 1.055, vec3<f32>(2.4)), step(vec3<f32>(0.04045), c)); }');
        L.push('fn gk_l2s(c: vec3<f32>) -> vec3<f32> { let cc = clamp(c, vec3<f32>(0.0), vec3<f32>(1.0)); return mix(12.92 * cc, 1.055 * pow(cc, vec3<f32>(1.0 / 2.4)) - vec3<f32>(0.055), step(vec3<f32>(0.0031308), cc)); }');
      }
      if (space === 'oklab') {
        L.push('fn gk_rgb2oklab(c: vec3<f32>) -> vec3<f32> {');
        L.push('    let x = gk_s2l(c);');
        L.push('    var lms = vec3<f32>(0.4122214708 * x.x + 0.5363325363 * x.y + 0.0514459929 * x.z, 0.2119034982 * x.x + 0.6806995451 * x.y + 0.1073969566 * x.z, 0.0883024619 * x.x + 0.2817188376 * x.y + 0.6299787005 * x.z);');
        L.push('    lms = pow(max(lms, vec3<f32>(0.0)), vec3<f32>(1.0 / 3.0));');
        L.push('    return vec3<f32>(0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z, 1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z, 0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);');
        L.push('}');
        L.push('fn gk_oklab2rgb(lab: vec3<f32>) -> vec3<f32> {');
        L.push('    let l_ = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;');
        L.push('    let m_ = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;');
        L.push('    let s_ = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;');
        L.push('    let lms = vec3<f32>(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);');
        L.push('    let rgb = vec3<f32>(4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z, -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z, -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);');
        L.push('    return gk_l2s(rgb);');
        L.push('}');
        L.push('fn gk_mix(a: vec4<f32>, b: vec4<f32>, t: f32) -> vec4<f32> { return vec4<f32>(gk_oklab2rgb(mix(gk_rgb2oklab(a.rgb), gk_rgb2oklab(b.rgb), t)), mix(a.a, b.a, t)); }');
      } else if (space === 'linear') {
        L.push('fn gk_mix(a: vec4<f32>, b: vec4<f32>, t: f32) -> vec4<f32> { return vec4<f32>(gk_l2s(mix(gk_s2l(a.rgb), gk_s2l(b.rgb), t)), mix(a.a, b.a, t)); }');
      } else {
        L.push('fn gk_mix(a: vec4<f32>, b: vec4<f32>, t: f32) -> vec4<f32> { return mix(a, b, t); }');
      }
      return L;
    }
    function wgslStr() {
      var s = sorted(), L = [];
      L.push('// Dev Toolbox 多色渐变 · WGSL（WebGPU）· 插值空间 ' + spaceNote() + ' · ' + (repeating ? '重复' : '单次'));
      L.push('struct GkGlobals { aspect: f32 };');
      L.push('@group(0) @binding(0) var<uniform> gkU: GkGlobals;');
      L.push('');
      wgslSpaceFns().forEach(function (l) { L.push(l); });
      L.push('');
      L.push('fn gkGradient(tRaw: f32) -> vec4<f32> {');
      L.push('    var t: f32 = tRaw;');
      if (repeating && s.length > 1) { var p0 = s[0].pos / 100, p1 = s[s.length - 1].pos / 100; L.push('    t = ' + p0.toFixed(4) + ' + fract((t - ' + p0.toFixed(4) + ') / ' + Math.max(1e-4, p1 - p0).toFixed(4) + ') * ' + Math.max(1e-4, p1 - p0).toFixed(4) + ';'); }
      if (s.length === 1) L.push('    return ' + shaderColor(s[0], 'wgsl') + ';');
      else {
        for (var i = 0; i < s.length - 1; i++) {
          var a = s[i], b = s[i + 1], pa = a.pos / 100, pb = b.pos / 100, span = Math.max(1e-4, pb - pa), mid = Math.max(0.02, Math.min(0.98, a.mid == null ? 0.5 : a.mid));
          if (b.pos - a.pos <= 0.001) { L.push('    if (t <= ' + pb.toFixed(4) + ') { return ' + shaderColor(a, 'wgsl') + '; }'); continue; }
          var u = '(clamp((t - ' + pa.toFixed(4) + ') / ' + span.toFixed(4) + ', 0.0, 1.0))';
          var u2 = Math.abs(mid - 0.5) < 0.005 ? u : 'select(0.5 + 0.5 * (' + u + ' - ' + mid.toFixed(3) + ') / ' + (1 - mid).toFixed(3) + ', 0.5 * ' + u + ' / ' + mid.toFixed(3) + ', ' + u + ' < ' + mid.toFixed(3) + ')';
          L.push('    if (t <= ' + pb.toFixed(4) + ') { return gk_mix(' + shaderColor(a, 'wgsl') + ', ' + shaderColor(b, 'wgsl') + ', ' + u2 + '); }');
        }
        L.push('    return ' + shaderColor(s[s.length - 1], 'wgsl') + ';');
      }
      L.push('}');
      L.push('');
      L.push('struct GkVOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };');
      L.push('@vertex fn vs(@builtin(vertex_index) vi: u32) -> GkVOut {');
      L.push('    let xy = vec2<f32>(select(-1.0, 3.0, vi == 1u), select(-1.0, 3.0, vi == 2u));');
      L.push('    var o: GkVOut;');
      L.push('    o.pos = vec4<f32>(xy, 0.0, 1.0);');
      L.push('    o.uv = vec2<f32>(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);');
      L.push('    return o;');
      L.push('}');
      L.push('@fragment fn fs(i: GkVOut) -> @location(0) vec4<f32> {');
      L.push('    let uv = i.uv;');
      L.push('    let aspect = gkU.aspect;');
      if (type === 'linear') {
        L.push('    let ang = radians(' + Math.round(angle) + '.0);');
        L.push('    let dir = vec2<f32>(sin(ang), -cos(ang));');
        L.push('    let denom = abs(aspect * dir.x) + abs(dir.y);');
        L.push('    let t = clamp(dot(vec2<f32>((uv.x - 0.5) * aspect, uv.y - 0.5), dir) / max(denom, 1e-4) + 0.5, 0.0, 1.0);');
      } else if (type === 'radial') {
        L.push('    let c = vec2<f32>(' + (cx / 100).toFixed(3) + ', ' + (cy / 100).toFixed(3) + ');');
        if (radShape === 'ellipse') {
          L.push('    // ellipse farthest-corner：rx = sqrt(2)·max(cx, 1-cx)，ry = sqrt(2)·max(cy, 1-cy)');
          L.push('    let er = vec2<f32>(max(c.x, 1.0 - c.x), max(c.y, 1.0 - c.y)) * 1.41421356;');
          L.push('    let t = clamp(length((uv - c) / max(er, vec2<f32>(1e-4))), 0.0, 1.0);');
        } else {
          L.push('    let d = vec2<f32>((uv.x - c.x) * aspect, uv.y - c.y);');
          L.push('    let rMax = max(max(length(vec2<f32>(c.x * aspect, c.y)), length(vec2<f32>((1.0 - c.x) * aspect, c.y))), max(length(vec2<f32>(c.x * aspect, 1.0 - c.y)), length(vec2<f32>((1.0 - c.x) * aspect, 1.0 - c.y))));');
          L.push('    let t = clamp(length(d) / max(rMax, 1e-4), 0.0, 1.0);');
        }
      } else {
        L.push('    let c = vec2<f32>(' + (cx / 100).toFixed(3) + ', ' + (cy / 100).toFixed(3) + ');');
        L.push('    let angDeg = degrees(atan2(uv.x - c.x, -(uv.y - c.y)));');
        L.push('    let t = fract((angDeg - ' + Math.round(angle) + '.0) / 360.0 + 1.0);');
      }
      L.push('    return gkGradient(t);');
      L.push('}');
      return L.join('\n');
    }
    function hlslSpaceFns() {
      var L = [];
      if (space === 'linear' || space === 'oklab') {
        L.push('float3 gk_s2l(float3 c) { return lerp(c / 12.92, pow((c + 0.055) / 1.055, float3(2.4, 2.4, 2.4)), step(0.04045, c)); }');
        L.push('float3 gk_l2s(float3 c) { c = saturate(c); return lerp(12.92 * c, 1.055 * pow(c, float3(1.0 / 2.4, 1.0 / 2.4, 1.0 / 2.4)) - 0.055, step(0.0031308, c)); }');
      }
      if (space === 'oklab') {
        L.push('float3 gk_rgb2oklab(float3 c) {');
        L.push('    c = gk_s2l(c);');
        L.push('    float3 lms = float3(0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b, 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b, 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b);');
        L.push('    lms = pow(max(lms, float3(0.0, 0.0, 0.0)), float3(1.0 / 3.0, 1.0 / 3.0, 1.0 / 3.0));');
        L.push('    return float3(0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z, 1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z, 0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);');
        L.push('}');
        L.push('float3 gk_oklab2rgb(float3 lab) {');
        L.push('    float l_ = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;');
        L.push('    float m_ = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;');
        L.push('    float s_ = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;');
        L.push('    float3 lms = float3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);');
        L.push('    return gk_l2s(float3(4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z, -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z, -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z));');
        L.push('}');
        L.push('float4 gk_mix(float4 a, float4 b, float t) { return float4(gk_oklab2rgb(lerp(gk_rgb2oklab(a.rgb), gk_rgb2oklab(b.rgb), t)), lerp(a.a, b.a, t)); }');
      } else if (space === 'linear') {
        L.push('float4 gk_mix(float4 a, float4 b, float t) { return float4(gk_l2s(lerp(gk_s2l(a.rgb), gk_s2l(b.rgb), t)), lerp(a.a, b.a, t)); }');
      } else {
        L.push('float4 gk_mix(float4 a, float4 b, float t) { return lerp(a, b, t); }');
      }
      return L;
    }
    function hlslStr() {
      var s = sorted(), L = [];
      L.push('// Dev Toolbox 多色渐变 · Unity HLSL (ShaderLab) · 插值空间 ' + spaceNote() + ' · ' + (repeating ? '重复' : '单次'));
      L.push('float uAspect; // 宽 / 高，由脚本传入');
      L.push('');
      hlslSpaceFns().forEach(function (l) { L.push(l); });
      L.push('');
      L.push('float4 gkGradient(float tRaw) {');
      L.push('    float t = tRaw;');
      if (repeating && s.length > 1) { var p0 = s[0].pos / 100, p1 = s[s.length - 1].pos / 100; L.push('    t = ' + p0.toFixed(4) + ' + frac((t - ' + p0.toFixed(4) + ') / ' + Math.max(1e-4, p1 - p0).toFixed(4) + ') * ' + Math.max(1e-4, p1 - p0).toFixed(4) + ';'); }
      if (s.length === 1) L.push('    return ' + shaderColor(s[0], 'hlsl') + ';');
      else {
        for (var i = 0; i < s.length - 1; i++) {
          var a = s[i], b = s[i + 1], pa = a.pos / 100, pb = b.pos / 100, span = Math.max(1e-4, pb - pa), mid = Math.max(0.02, Math.min(0.98, a.mid == null ? 0.5 : a.mid));
          if (b.pos - a.pos <= 0.001) { L.push('    if (t <= ' + pb.toFixed(4) + ') return ' + shaderColor(a, 'hlsl') + ';'); continue; }
          var u = 'saturate((t - ' + pa.toFixed(4) + ') / ' + span.toFixed(4) + ')';
          var u2 = Math.abs(mid - 0.5) < 0.005 ? u : '((' + u + ' < ' + mid.toFixed(3) + ') ? 0.5 * ' + u + ' / ' + mid.toFixed(3) + ' : 0.5 + 0.5 * (' + u + ' - ' + mid.toFixed(3) + ') / ' + (1 - mid).toFixed(3) + ')';
          L.push('    if (t <= ' + pb.toFixed(4) + ') return gk_mix(' + shaderColor(a, 'hlsl') + ', ' + shaderColor(b, 'hlsl') + ', ' + u2 + ');');
        }
        L.push('    return ' + shaderColor(s[s.length - 1], 'hlsl') + ';');
      }
      L.push('}');
      L.push('');
      L.push('struct GkVaryings { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; };');
      L.push('GkVaryings gkVert(uint id : SV_VertexID) {');
      L.push('    float2 xy = float2((id == 1) ? 3.0 : -1.0, (id == 2) ? 3.0 : -1.0);');
      L.push('    GkVaryings o;');
      L.push('    o.pos = float4(xy, 0.0, 1.0);');
      L.push('    o.uv = float2(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);');
      L.push('    return o;');
      L.push('}');
      L.push('float4 gkFrag(GkVaryings i) : SV_Target {');
      L.push('    float2 uv = i.uv;');
      if (type === 'linear') {
        L.push('    float ang = radians(' + Math.round(angle) + ');');
        L.push('    float2 dir = float2(sin(ang), -cos(ang));');
        L.push('    float denom = abs(uAspect * dir.x) + abs(dir.y);');
        L.push('    float t = saturate(dot(float2((uv.x - 0.5) * uAspect, uv.y - 0.5), dir) / max(denom, 1e-4) + 0.5);');
      } else if (type === 'radial') {
        L.push('    float2 c = float2(' + (cx / 100).toFixed(3) + ', ' + (cy / 100).toFixed(3) + ');');
        if (radShape === 'ellipse') {
          L.push('    // ellipse farthest-corner：rx = sqrt(2)·max(cx, 1-cx)，ry = sqrt(2)·max(cy, 1-cy)');
          L.push('    float2 er = float2(max(c.x, 1.0 - c.x), max(c.y, 1.0 - c.y)) * 1.41421356;');
          L.push('    float t = saturate(length((uv - c) / max(er, float2(1e-4, 1e-4))));');
        } else {
          L.push('    float2 d = float2((uv.x - c.x) * uAspect, uv.y - c.y);');
          L.push('    float rMax = max(max(length(float2(c.x * uAspect, c.y)), length(float2((1.0 - c.x) * uAspect, c.y))), max(length(float2(c.x * uAspect, 1.0 - c.y)), length(float2((1.0 - c.x) * uAspect, 1.0 - c.y))));');
          L.push('    float t = saturate(length(d) / max(rMax, 1e-4));');
        }
      } else {
        L.push('    float2 c = float2(' + (cx / 100).toFixed(3) + ', ' + (cy / 100).toFixed(3) + ');');
        L.push('    float angDeg = degrees(atan2(uv.x - c.x, -(uv.y - c.y)));');
        L.push('    float t = frac((angDeg - ' + Math.round(angle) + ') / 360.0 + 1.0);');
      }
      L.push('    return gkGradient(t);');
      L.push('}');
      return L.join('\n');
    }
  function jsonStr() {
    return JSON.stringify({
      type: type, angle: type !== 'radial' ? Math.round(angle) : undefined, center: type !== 'linear' ? [Math.round(cx), Math.round(cy)] : undefined,
      space: space, shape: type === 'radial' ? radShape : undefined, repeating: repeating || undefined,
      stops: sorted().map(function (s) { return { color: s.color, alpha: Math.round((s.alpha == null ? 1 : s.alpha) * 1000) / 1000, position: Math.round(s.pos * 10) / 10, mid: Math.round((s.mid == null ? 0.5 : s.mid) * 1000) / 1000 }; })
    }, null, 2);
  }

  /* ---------- 预览渲染 ---------- */
  var pv = $('#previewCv'), pg = pv.getContext('2d'), raf = 0;
  function tAt(u, v, aspect) {
    if (type === 'linear') {
      var ang = angle * Math.PI / 180, dx = Math.sin(ang) * aspect, dy = -Math.cos(ang), den = Math.abs(dx) + Math.abs(dy) || 1;
      return Math.max(0, Math.min(1, ((u - 0.5) * dx + (v - 0.5) * dy) / den + 0.5));
    }
    if (type === 'radial') {
      var cxu = cx / 100, cyu = cy / 100, ddx, ddy;
      if (radShape === 'ellipse') {
        // CSS ellipse farthest-corner：rx = √2·max(cx, 1-cx)，ry = √2·max(cy, 1-cy)（按各自轴归一化）
        var erx = 1.41421356 * Math.max(cxu, 1 - cxu), ery = 1.41421356 * Math.max(cyu, 1 - cyu);
        ddx = (u - cxu) / Math.max(erx, 1e-4); ddy = (v - cyu) / Math.max(ery, 1e-4);
        return Math.max(0, Math.min(1, Math.sqrt(ddx * ddx + ddy * ddy)));
      }
      ddx = (u - cxu) * aspect; ddy = v - cyu;
      var rMax = 0;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { var x = (c[0] - cxu) * aspect, y = c[1] - cyu; rMax = Math.max(rMax, Math.sqrt(x * x + y * y)); });
      return Math.max(0, Math.min(1, Math.sqrt(ddx * ddx + ddy * ddy) / Math.max(rMax, 1e-4)));
    }
    var dx2 = u - cx / 100, dy2 = v - cy / 100;
    var deg = Math.atan2(dx2, -dy2) * 180 / Math.PI;
    var t = (((deg - angle) / 360) % 1 + 1) % 1;
    return t;
  }
  function drawPreview() {
    raf = 0;
    var w = $('#preview').clientWidth || 600, h = $('#preview').clientHeight || 74, dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
    if (pv.width !== cw || pv.height !== ch) { pv.width = cw; pv.height = ch; }
    var img = pg.createImageData(cw, ch), data = img.data, aspect = w / h;
    for (var y = 0; y < ch; y++) {
      var v = (y + 0.5) / ch;
      for (var x = 0; x < cw; x++) {
        var u = (x + 0.5) / cw, t = tAt(u, v, aspect), col = colAtPos(t * 100), rgb = C.hexToRgb(col.color);
        var idx = (y * cw + x) * 4;
        data[idx] = rgb.r; data[idx + 1] = rgb.g; data[idx + 2] = rgb.b; data[idx + 3] = Math.round((col.alpha == null ? 1 : col.alpha) * 255);
      }
    }
    pg.putImageData(img, 0, 0);
  }
  function schedulePreview() { if (!raf) raf = requestAnimationFrame(drawPreview); }

  function renderStops() {
    var h = '';
    stops.forEach(function (s) {
      var rgba = cssColor(s);
      h += '<div class="gstop" data-id="' + s.id + '" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">' +
        '<input type="color" value="' + inputColor(s) + '" data-k="color" title="选择颜色" style="width:36px;height:28px;padding:0;border:1px solid var(--line2);border-radius:4px;background:none">' +
        '<input type="text" class="ghx" value="' + GK.esc(rgba) + '" data-k="hex" spellcheck="false" title="HEX / 8位HEX / rgba" style="width:150px;font-family:var(--mono);font-size:11px">' +
        '<span class="hint" style="margin:0">Alpha</span><input type="number" min="0" max="1" step="0.05" value="' + (s.alpha == null ? 1 : s.alpha) + '" data-k="alpha" title="透明度 0~1" style="width:56px">' +
        '<span class="hint" style="margin:0">位置</span><input type="number" min="0" max="100" step="0.5" value="' + s.pos + '" data-k="pos" style="width:62px"><span class="hint" style="margin:0">%</span>' +
        '<span class="hint" style="margin:0 0 0 4px" title="到下一个色标之间的颜色中点位置">中点</span><input type="number" min="2" max="98" step="1" value="' + Math.round((s.mid == null ? 0.5 : s.mid) * 100) + '" data-k="mid" style="width:54px"><span class="hint" style="margin:0">%</span>' +
        '<button class="btn xs ghost" data-k="del" title="删除此色标" style="margin-left:auto">删除</button></div>';
    });
    $('#stopList').innerHTML = h;
    renderHandles();
  }
  function renderHandles() {
    var h = '';
    stops.forEach(function (s) {
      var rgba = cssColor(s);
      h += '<div class="ghandle" data-id="' + s.id + '" style="left:' + s.pos + '%" title="拖动调整位置"><i style="background:' + rgba + '"></i><b></b></div>';
    });
    var strip = $('#strip');
    strip.querySelectorAll('.ghandle').forEach(function (n) { n.remove(); });
    strip.insertAdjacentHTML('beforeend', h);
  }
  function syncStrip() {
    var css;
    if (type === 'linear') css = (repeating ? 'repeating-' : '') + 'linear-gradient(' + Math.round(angle) + 'deg, ' + stopStr() + ')';
    else if (type === 'radial') css = (repeating ? 'repeating-' : '') + 'radial-gradient(' + radShape + ' farthest-corner at ' + Math.round(cx) + '% ' + Math.round(cy) + '%, ' + stopStr() + ')';
    else css = (repeating ? 'repeating-' : '') + 'conic-gradient(from ' + Math.round(angle) + 'deg at ' + Math.round(cx) + '% ' + Math.round(cy) + '%, ' + stopStr() + ')';
    $('#strip').style.background = css;
  }
  function updateOut() {
    syncStrip(); schedulePreview();
    $('#angleLab').innerHTML = type === 'linear' ? '角度 <em>deg · 0° 向上，顺时针</em>' : type === 'conic' ? '起始角度 <em>deg · 从正上方顺时针旋转</em>' : '角度 <em>径向渐变不使用角度</em>';
    $('#angleF').style.opacity = type === 'radial' ? '.45' : '1';
    $('#centerRow').style.display = type === 'linear' ? 'none' : '';
    $('#shapeF').style.display = type === 'radial' ? '' : 'none';
    var code = outTab === 'css' ? cssStr() : outTab === 'glsl' ? glslStr() : outTab === 'wgsl' ? wgslStr() : outTab === 'hlsl' ? hlslStr() : jsonStr();
    $('#out').value = code;
    var hintMap = { css: 'CSS · 可直接用于网页 / Web 游戏 UI；8 位 Alpha 自动转 rgba()，插值空间用 CSS Color 4 的 in 语法', glsl: 'GLSL · 含顶点/片元着色器接线、varying uv、vec4 颜色与 sRGB↔linear / OKLab 转换，按所选空间混色', wgsl: 'WGSL · 完整 WebGPU 顶点/片元着色器，vec4<f32>/vec3<f32> 合法类型，按所选空间混色', hlsl: 'Unity HLSL · 含顶点/片元入口与 float3/float4 空间转换，按所选空间混色', json: 'JSON · ' + stops.length + ' 个色标（含 alpha 与中点权重）' };
    $('#outHint').textContent = hintMap[outTab];
  }

  /* ---------- 交互 ---------- */
  $('#typeSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-t]'); if (!b) return;
    type = b.dataset.t;
    Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x === b); });
    updateOut();
  });
  $('#outTabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-o]'); if (!b) return;
    outTab = b.dataset.o;
    Array.prototype.forEach.call(root.querySelectorAll('#outTabs button'), function (x) { x.classList.toggle('on', x === b); });
    updateOut();
  });
  $('#angR').addEventListener('input', function () { angle = +this.value; $('#ang').value = angle; updateOut(); });
  $('#ang').addEventListener('input', function () { var v = parseFloat(this.value); if (isFinite(v)) { angle = Math.max(0, Math.min(360, v)); $('#angR').value = angle; updateOut(); } });
  $('#cx').addEventListener('input', function () { var v = parseFloat(this.value); if (isFinite(v)) { cx = Math.max(0, Math.min(100, v)); updateOut(); } });
  $('#cy').addEventListener('input', function () { var v = parseFloat(this.value); if (isFinite(v)) { cy = Math.max(0, Math.min(100, v)); updateOut(); } });
  $('#radShape').addEventListener('change', function () { radShape = this.value; updateOut(); });
  $('#space').addEventListener('change', function () { space = this.value; updateOut(); });
  $('#repeat').addEventListener('change', function () { repeating = this.value === 'yes'; updateOut(); });

  $('#stopList').addEventListener('input', function (e) {
    var row = e.target.closest('.gstop'); if (!row) return;
    var st = stops.find(function (x) { return x.id === +row.dataset.id; }); if (!st) return;
    var k = e.target.dataset.k;
    if (k === 'color') { st.color = e.target.value.toUpperCase(); row.querySelector('[data-k="hex"]').value = cssColor(st); row.querySelector('[data-k="hex"]').style.borderColor = ''; }
    else if (k === 'hex') {
      var pc = parseColorText(e.target.value, st.alpha);
      if (!pc) { e.target.style.borderColor = 'var(--red)'; return; }
      e.target.style.borderColor = ''; st.color = pc.color; st.alpha = pc.alpha; row.querySelector('[data-k="color"]').value = inputColor(st); row.querySelector('[data-k="alpha"]').value = Math.round(st.alpha * 1000) / 1000;
    } else if (k === 'alpha') { var a = parseFloat(e.target.value); if (isFinite(a)) { st.alpha = Math.max(0, Math.min(1, a)); e.target.value = st.alpha; row.querySelector('[data-k="hex"]').value = cssColor(st); } }
    else if (k === 'pos') { st.pos = clampPos(e.target.value); }
    else if (k === 'mid') { var m = parseFloat(e.target.value); if (isFinite(m)) { st.mid = Math.max(0.02, Math.min(0.98, m / 100)); } }
    var hd = $('#strip').querySelector('.ghandle[data-id="' + st.id + '"]');
    if (hd) { hd.style.left = st.pos + '%'; hd.querySelector('i').style.background = cssColor(st); }
    updateOut();
  });
  $('#stopList').addEventListener('click', function (e) {
    var del = e.target.closest('[data-k="del"]'); if (!del) return;
    var row = del.closest('.gstop'), id = +row.dataset.id;
    if (stops.length <= 2) { GK.toast('至少保留 2 个色标', 'err'); return; }
    stops = stops.filter(function (x) { return x.id !== id; });
    renderStops(); updateOut();
  });
  $('#addStop').onclick = function () {
    if (stops.length >= 16) { GK.toast('最多 16 个色标', 'err'); return; }
    var s = sorted(), last = s[s.length - 1], pos = last.pos >= 100 ? Math.max(0, last.pos - 10) : Math.min(100, last.pos + 5);
    var col = colAtPos(pos);
    stops.push({ id: uid++, color: col.color, alpha: col.alpha, pos: Math.round(pos * 10) / 10, mid: 0.5 });
    renderStops(); updateOut();
  };

  var strip = $('#strip');
  function pctFromEvent(ev) { var r = strip.getBoundingClientRect(); return clampPos((ev.clientX - r.left) / r.width * 100); }
  function onMove(ev) {
    if (dragId == null) return;
    var st = stops.find(function (x) { return x.id === dragId; }); if (!st) return;
    st.pos = pctFromEvent(ev);
    var hd = strip.querySelector('.ghandle[data-id="' + st.id + '"]'); if (hd) hd.style.left = st.pos + '%';
    var row = $('#stopList').querySelector('.gstop[data-id="' + st.id + '"] [data-k="pos"]'); if (row) row.value = st.pos;
    updateOut();
  }
  function onUp() { if (dragId != null) { dragId = null; renderHandles(); } window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); }
  strip.addEventListener('pointerdown', function (e) {
    var hd = e.target.closest('.ghandle');
    if (hd) { dragId = +hd.dataset.id; if (hd.setPointerCapture) { try { hd.setPointerCapture(e.pointerId); } catch (err) { } } window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); e.preventDefault(); return; }
    if (stops.length >= 16) { GK.toast('最多 16 个色标', 'err'); return; }
    var pos = pctFromEvent(e), col = colAtPos(pos);
    stops.push({ id: uid++, color: col.color, alpha: col.alpha, pos: pos, mid: 0.5 });
    renderStops(); updateOut();
  });
  ctx.onCleanup(function () { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); if (raf) cancelAnimationFrame(raf); });

  /* ---------- 预设 / 历史 / 取色 / 导入导出 ---------- */
  function applyStateObj(o, keepHistory) {
    if (!o || typeof o !== 'object') return false;
    if (o.type && ['linear', 'radial', 'conic'].indexOf(o.type) >= 0) type = o.type;
    if (isFinite(parseFloat(o.angle))) { angle = Math.max(0, Math.min(360, parseFloat(o.angle))); }
    if (Array.isArray(o.center) && o.center.length >= 2) { cx = Math.max(0, Math.min(100, parseFloat(o.center[0]) || 50)); cy = Math.max(0, Math.min(100, parseFloat(o.center[1]) || 50)); }
    else if (o.cx != null || o.cy != null) { cx = Math.max(0, Math.min(100, parseFloat(o.cx) || 50)); cy = Math.max(0, Math.min(100, parseFloat(o.cy) || 50)); }
    if (o.space && ['srgb', 'linear', 'oklab'].indexOf(o.space) >= 0) space = o.space;
    if (o.shape === 'ellipse' || o.shape === 'circle') radShape = o.shape;
    if (o.radShape === 'ellipse' || o.radShape === 'circle') radShape = o.radShape;
    if (o.repeating != null) repeating = !!o.repeating;
    if (o.repeat === 'yes') repeating = true; else if (o.repeat === 'no') repeating = false;
    if (Array.isArray(o.stops) && o.stops.length >= 2) {
      var arr = [];
      o.stops.forEach(function (s, i) {
        var pc = parseColorText(s.color != null ? s.color : s.hex, s.alpha == null ? 1 : s.alpha);
        if (!pc) return;
        var al = s.alpha != null ? Math.max(0, Math.min(1, parseFloat(s.alpha))) : pc.alpha;
        var pos = s.position != null ? s.position : s.pos;
        var mid = s.mid != null ? (s.mid > 1 ? s.mid / 100 : s.mid) : 0.5;
        arr.push({ id: uid++, color: pc.color, alpha: al, pos: clampPos(pos == null ? i * 100 / (o.stops.length - 1) : pos), mid: Math.max(0.02, Math.min(0.98, mid)) });
      });
      if (arr.length >= 2) stops = arr;
    }
    $('#ang').value = Math.round(angle); $('#angR').value = Math.round(angle); $('#cx').value = Math.round(cx); $('#cy').value = Math.round(cy);
    $('#space').value = space; $('#radShape').value = radShape; $('#repeat').value = repeating ? 'yes' : 'no';
    Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x.dataset.t === type); });
    renderStops(); renderHist(); updateOut();
    return true;
  }
  function snapshot() {
    return { type: type, angle: angle, cx: cx, cy: cy, space: space, radShape: radShape, repeating: repeating, stops: stops.map(function (s) { return { color: s.color, alpha: s.alpha == null ? 1 : s.alpha, pos: s.pos, mid: s.mid == null ? 0.5 : s.mid }; }) };
  }
  function renderHist() {
    var box = $('#histBox'); if (!box) return;
    if (!history.length) { box.innerHTML = '<span class="hint" style="margin:0">还没有历史记录</span>'; return; }
    box.innerHTML = history.map(function (h, i) { return '<button class="chipbtn" data-h="' + i + '" title="载入历史 ' + (i + 1) + '">历史 ' + (i + 1) + ' · ' + (h.type || '') + '</button>'; }).join('');
  }
  function saveHist() {
    history.unshift(snapshot()); if (history.length > 10) history.length = 10;
    ctx.store.set('history', history); renderHist();
  }
  $('#presets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-p]'); if (!b) return;
    var p = PRESETS[b.dataset.p]; if (!p) return;
    applyStateObj({ type: p.type, angle: p.angle, center: [50, 50], space: p.space || 'srgb', shape: 'circle', repeating: !!p.repeating, stops: p.stops });
    GK.toast('已套用预设：' + b.textContent);
  });
  $('#saveHist').onclick = function () { saveHist(); GK.toast('已保存到历史'); };
  $('#histBox').addEventListener('click', function (e) {
    var b = e.target.closest('[data-h]'); if (!b) return;
    var h = history[+b.dataset.h]; if (h) { applyStateObj(h); GK.toast('已载入历史配置'); }
  });
  $('#imgPick').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    var self = this;
    GK.readFile(f, 'dataurl').then(function (url) {
      var img = new Image();
      img.onload = function () {
        var S = 48, cvs = document.createElement('canvas'); cvs.width = S; cvs.height = S; var g2 = cvs.getContext('2d');
        g2.drawImage(img, 0, 0, S, S); var d = g2.getImageData(0, 0, S, S).data;
        var pts = [];
        for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 40) continue; pts.push([d[i], d[i + 1], d[i + 2]]); }
        if (!pts.length) { GK.toast('图片没有可读取的像素', 'err'); return; }
        var K = Math.min(5, pts.length), cents = [];
        for (var k = 0; k < K; k++) { var p = pts[Math.floor((k + 0.5) / K * pts.length)]; cents.push([p[0], p[1], p[2]]); }
        for (var it = 0; it < 8; it++) {
          var sums = cents.map(function () { return [0, 0, 0, 0]; });
          pts.forEach(function (p) {
            var best = 0, bd = 1e9; cents.forEach(function (c, ci) { var dd = (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]) + (p[2] - c[2]) * (p[2] - c[2]); if (dd < bd) { bd = dd; best = ci; } });
            sums[best][0] += p[0]; sums[best][1] += p[1]; sums[best][2] += p[2]; sums[best][3]++;
          });
          sums.forEach(function (s, si) { if (s[3]) cents[si] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
        }
        cents.sort(function (a, b) { return (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) - (0.299 * b[0] + 0.587 * b[1] + 0.114 * b[2]); });
        stops = cents.map(function (c, i) { return { id: uid++, color: C.rgbToHex(c[0], c[1], c[2]), alpha: 1, pos: K === 1 ? 0 : i * 100 / (K - 1), mid: 0.5 }; });
        renderStops(); updateOut();
        $('#pickNote').textContent = '已从「' + f.name + '」提取 ' + cents.length + ' 个主色，排成渐变。';
        GK.toast('已从图片取色');
      };
      img.onerror = function () { GK.toast('图片读取失败', 'err'); };
      img.src = url;
    });
    self.value = '';
  });
  $('#impPasteToggle').onclick = function () { var w = $('#impPasteWrap'); w.style.display = w.style.display === 'none' ? '' : 'none'; };
  function importJsonText(txt) {
    try {
      var o = JSON.parse(txt);
      var ok = applyStateObj(o);
      if (!ok) throw new Error('格式不正确');
      $('#impNote').textContent = '已导入 JSON 配置。'; GK.toast('JSON 已导入'); saveHist();
    } catch (err) { $('#impNote').textContent = '导入失败：' + (err && err.message ? err.message : '不是有效 JSON'); GK.toast('JSON 解析失败', 'err'); }
  }
  $('#impApply').onclick = function () { importJsonText($('#impPaste').value); };
  $('#impJsonFile').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    GK.readFile(f, 'text').then(importJsonText); this.value = '';
  });
  $('#cp').onclick = function () { GK.copy($('#out').value); };
  $('#dl').onclick = function () {
    var ext = outTab === 'css' ? 'css' : outTab === 'glsl' ? 'glsl' : outTab === 'wgsl' ? 'wgsl' : outTab === 'hlsl' ? 'hlsl' : 'json';
    GK.download('gradient.' + ext, $('#out').value, outTab === 'json' ? 'application/json' : 'text/plain;charset=utf-8');
  };
  $('#dlPng').onclick = function () {
    var w = Math.max(1, Math.min(2048, Math.floor(parseFloat($('#pngW').value) || 256))), h = Math.max(1, Math.min(2048, Math.floor(parseFloat($('#pngH').value) || 256)));
    var cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; var g2 = cvs.getContext('2d'), img = g2.createImageData(w, h), data = img.data, aspect = w / h;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var col = colAtPos(tAt((x + 0.5) / w, (y + 0.5) / h, aspect) * 100), rgb = C.hexToRgb(col.color), idx = (y * w + x) * 4;
      data[idx] = rgb.r; data[idx + 1] = rgb.g; data[idx + 2] = rgb.b; data[idx + 3] = Math.round((col.alpha == null ? 1 : col.alpha) * 255);
    }
    g2.putImageData(img, 0, 0);
    if (cvs.toBlob) cvs.toBlob(function (blob) { GK.download('gradient-' + w + 'x' + h + '.png', blob, 'image/png'); GK.toast('已导出 PNG 贴图 ' + w + '×' + h); }, 'image/png');
    else GK.download('gradient-' + w + 'x' + h + '.png', cvs.toDataURL('image/png'), 'image/png');
  };
  cvResize();
  function cvResize() { schedulePreview(); }
  window.addEventListener('resize', cvResize);
  ctx.onCleanup(function () { window.removeEventListener('resize', cvResize); });

  ctx.registerState({
    full: true,
    get: function () { return { type: type, angle: angle, cx: cx, cy: cy, space: space, radShape: radShape, repeating: repeating, outTab: outTab, stops: stops.map(function (s) { return { color: s.color, alpha: s.alpha == null ? 1 : s.alpha, pos: s.pos, mid: s.mid == null ? 0.5 : s.mid }; }) }; },
    set: function (s) {
      if (!s) return;
      applyStateObj(s);
      if (s.outTab) { outTab = s.outTab; Array.prototype.forEach.call(root.querySelectorAll('#outTabs button'), function (x) { x.classList.toggle('on', x.dataset.o === outTab); }); updateOut(); }
    }
  });

  renderStops(); renderHist(); updateOut();
});