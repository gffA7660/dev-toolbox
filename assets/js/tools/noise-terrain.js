/* 噪声种子地形预览器 v2：任意宽高 + lacunarity/偏移/domain warp/山脊/侵蚀 + 独立湿度种子 + 可调群系阈值/联动雪线 + 洞穴/矿脉/河流 + 可玩性检查 + 收藏种子 + PNG/JSON/CSV 导出 + 参数分享链接 */
GK.registerTool('noise-terrain', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">噪声与地形参数 <small>NOISE &amp; TERRAIN PARAMS</small><span class="ph-r"><span class="pill acc" id="seedPill">—</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:12px;flex-wrap:wrap">
        <label class="f" style="margin:0;width:170px"><span>随机种子 <em>seed</em></span>
          <div style="display:flex;gap:5px"><input type="text" id="seed" value="xingyuan" style="font-family:var(--mono);min-width:0"><button class="btn sm ghost" id="randSeed" title="随机换一个种子" style="flex:none;padding:0 8px">${GK.icon('reset', 13)}</button></div>
        </label>
        <div class="f" style="flex:none;margin:0"><span>噪声类型</span><div class="seg" id="typeSeg"><button data-t="perlin" class="on">Perlin</button><button data-t="value">Value</button></div></div>
        <label class="f" style="flex:none;width:112px;margin:0"><span>地图宽 <em>W · 16 ~ 256</em></span><input type="number" id="size" min="16" max="256" step="8" value="96" list="sizeList"></label>
        <label class="f" style="flex:none;width:112px;margin:0"><span>地图高 <em>H · 16 ~ 256</em></span><input type="number" id="sizeH" min="16" max="256" step="8" value="96" list="sizeList"></label>
        <datalist id="sizeList"><option value="48"></option><option value="64"></option><option value="96"></option><option value="128"></option><option value="160"></option><option value="200"></option><option value="256"></option></datalist>
        <div class="f" style="flex:none;margin:0"><span>显示模式</span><div class="seg" id="modeSeg"><button data-m="height" class="on">高度分层</button><button data-m="biome">生物群系</button><button data-m="gray">灰度高度</button></div></div>
        <span style="flex:1"></span>
        <button class="btn sm ghost" id="resetAll">恢复默认</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:12px">
        <label class="f" style="margin:0"><span>倍频 Octaves <em>1 ~ 12</em></span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="oct" min="1" max="12" step="1" value="4" style="accent-color:var(--accent);flex:1;min-width:0"><input type="number" id="octN" min="1" max="12" step="1" value="4" style="width:54px;flex:none;height:26px;padding:1px 5px"></div></label>
        <label class="f" style="margin:0"><span>基础频率 Frequency <em>0.001 ~ 0.5</em></span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="freq" min="0.001" max="0.5" step="0.001" value="0.045" style="accent-color:var(--accent);flex:1;min-width:0"><input type="number" id="freqN" min="0.001" max="0.5" step="0.001" value="0.045" style="width:64px;flex:none;height:26px;padding:1px 5px"></div></label>
        <label class="f" style="margin:0"><span>持续度 Persistence <em>0.05 ~ 1</em></span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="pers" min="0.05" max="1" step="0.01" value="0.5" style="accent-color:var(--accent);flex:1;min-width:0"><input type="number" id="persN" min="0.05" max="1" step="0.01" value="0.5" style="width:58px;flex:none;height:26px;padding:1px 5px"></div></label>
        <label class="f" style="margin:0"><span>海平面 Sea Level <em>0 ~ 1</em></span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="sea" min="0" max="1" step="0.01" value="0.38" style="accent-color:var(--accent);flex:1;min-width:0"><input type="number" id="seaN" min="0" max="1" step="0.01" value="0.38" style="width:58px;flex:none;height:26px;padding:1px 5px"></div></label>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:10px">
        <label class="f" style="margin:0"><span>Lacunarity <em>频率倍率 1.5~3</em></span><input type="number" id="lac" min="1.5" max="3" step="0.05" value="2"></label>
        <label class="f" style="margin:0"><span>Domain Warp <em>扭曲 0~1</em></span><input type="number" id="warp" min="0" max="1" step="0.05" value="0"></label>
        <label class="f" style="margin:0"><span>山脊噪声 Ridge <em>0~1</em></span><input type="number" id="ridge" min="0" max="1" step="0.05" value="0"></label>
        <label class="f" style="margin:0"><span>侵蚀平滑 Erode <em>0~1</em></span><input type="number" id="erode" min="0" max="1" step="0.05" value="0"></label>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:10px">
        <label class="f" style="margin:0"><span>湿度种子 <em>留空 = 由主种子派生，可单独填</em></span><input type="text" id="moistSeed" class="mono" placeholder="自动派生" spellcheck="false"></label>
        <label class="f" style="margin:0"><span>采样偏移 X <em>采样缩放/平移</em></span><input type="number" id="offX" step="1" value="0"></label>
        <label class="f" style="margin:0"><span>采样偏移 Y <em>采样缩放/平移</em></span><input type="number" id="offY" step="1" value="0"></label>
        <div class="f" style="margin:0"><span>地形装饰生成</span><div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:6px"><label class="chk"><input type="checkbox" id="genCaves" checked> 洞穴</label><label class="chk"><input type="checkbox" id="genRivers" checked> 河流</label><label class="chk"><input type="checkbox" id="genOres" checked> 矿脉</label></div></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-top:10px">
        <label class="f" style="margin:0"><span>沙漠阈值 <em>m &lt;</em></span><input type="number" id="tDesert" min="0" max="1" step="0.01" value="0.38"></label>
        <label class="f" style="margin:0"><span>森林阈值 <em>m &gt;</em></span><input type="number" id="tForest" min="0" max="1" step="0.01" value="0.5"></label>
        <label class="f" style="margin:0"><span>雨林阈值 <em>m &gt;</em></span><input type="number" id="tJungle" min="0" max="1" step="0.01" value="0.66"></label>
        <label class="f" style="margin:0"><span>裸岩线 <em>相对陆地高度</em></span><input type="number" id="tRock" min="0" max="1" step="0.01" value="0.55"></label>
        <label class="f" style="margin:0"><span>雪线 <em>相对陆地高度，随海平面联动</em></span><input type="number" id="tSnow" min="0" max="1" step="0.01" value="0.71"></label>
        <label class="f" style="margin:0"><span>沙滩厚度 <em>h &lt; 海平面+</em></span><input type="number" id="tSand" min="0" max="0.3" step="0.005" value="0.045"></label>
      </div>
      <div class="hint" style="margin-top:10px">同一组参数永远生成完全相同的地形（纯确定性哈希噪声）。高度 = 0.5 + fBm × 0.85。雪线 = 海平面 + (1 − 海平面) × 雪线系数，裸岩线同理，所以调高海平面后雪线/岩石线会自动跟随海岸线；群系湿度阈值也可以自己改。</div>
    </div>
  </div>

  <div class="tgrid rl" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">地形预览 <small>TERRAIN MAP</small>
        <span class="ph-r" style="display:flex;gap:6px;align-items:center">
          <button class="btn xs ghost" id="zoomOut" title="缩小">−</button><span class="pill" id="zoomPill">100%</span><button class="btn xs ghost" id="zoomIn" title="放大">＋</button><span class="pill" id="mapPill">—</span>
        </span>
      </div>
      <div class="tpanel-b">
        <div id="cvWrap" style="overflow:auto;text-align:center"><canvas id="cv" style="display:inline-block;border-radius:6px;cursor:crosshair;image-rendering:pixelated;border:1px solid var(--line)"></canvas></div>
        <div class="hint" id="mapHint" style="margin-top:8px;text-align:center">鼠标悬停查看坐标 / 高度 / 湿度 / 地形类型，点击可固定该格。</div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">悬停 / 固定格子 <small>INSPECT</small><span class="ph-r"><span class="pill acc" id="pinPill" style="display:none">已固定</span></span></div>
        <div class="tpanel-b"><div class="out" id="inspect" style="min-height:96px">把鼠标移到地图上查看该格子的坐标、高度、湿度与地形类型…</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">高度分布直方图 <small>HEIGHT HISTOGRAM</small></div>
        <div class="tpanel-b"><div id="histWrap"><canvas id="hist" style="display:block;border-radius:6px"></canvas></div><div class="hint" id="histHint" style="margin-top:6px">虚线 = 海平面；柱色对应当前高度所在的地形颜色。</div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">统计与图例 <small>STATS &amp; LEGEND</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="sMin">—</b><span>最低高度</span></div><div class="stat"><b id="sMax">—</b><span>最高高度</span></div><div class="stat"><b id="sMean">—</b><span>平均高度</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="sWater">—</b><span>水域占比（h &lt; 海平面）</span></div><div class="stat"><b id="sLand">—</b><span>陆地占比</span></div><div class="stat"><b id="sHigh">—</b><span>最高地形</span></div>
          </div>
          <div id="legend" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px"></div>
        </div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">可玩性检查 <small>PLAYABILITY</small><span class="ph-r"><span class="pill" id="playPill">—</span></span></div>
      <div class="tpanel-b"><div class="out" id="playOut" style="min-height:92px">生成后显示连通陆地、孤岛数量与出生点可达性。</div></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">导出 · 分享 · 收藏 <small>EXPORT · SHARE · FAVORITES</small></div>
      <div class="tpanel-b">
        <div class="btn-group" style="flex-wrap:wrap">
          <button class="btn sm primary" id="dlPng">导出 PNG 高度图</button>
          <button class="btn sm" id="dlPng16">导出 16 位高度 PNG</button>
          <button class="btn sm" id="dlRaw16">导出 16 位 RAW</button>
          <button class="btn sm" id="dlPngMap">导出 PNG 地形图</button>
          <button class="btn sm" id="dlJson">导出数组 JSON</button>
          <button class="btn sm" id="dlCsv">导出数组 CSV</button>
          <button class="btn sm ghost" id="shareLink">复制参数分享链接</button>
          <button class="btn sm ghost" id="favBtn">收藏当前种子</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">
          <span class="mini-label" style="margin:0">16 位 RAW 字节序</span>
          <select id="rawEndian" style="width:160px"><option value="le">小端（低位在前 LE）</option><option value="be">大端（高位在前 BE）</option></select>
          <span class="hint" style="margin:0">16 位灰度映射：高度 0 ~ 1 → 0 ~ 65535；PNG 为大端灰阶 PNG，RAW 为无文件头纯数据（宽 × 高 个 16 位整数）</span>
        </div>
        <div id="favBox" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"></div>
        <div class="hint" style="margin-top:8px">普通 PNG 高度图为 8 位灰度（黑=最低，白=最高）；16 位 PNG / RAW 保留 65536 级高度精度。JSON 含 width / height / params / heights / moisture / biomes / masks（洞穴/河流/矿脉）；CSV 每格一行，列：x,y,height,moisture,biome,cave,river,ore。</div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var PAL = {
    deep: [29, 78, 137], shallow: [62, 134, 198], sand: [232, 217, 168], grass: [134, 190, 99], forest: [74, 148, 87], rock: [142, 147, 155], snow: [244, 246, 248],
    desert: [228, 196, 108], steppe: [165, 201, 107], jungle: [47, 127, 82], bare: [151, 146, 140], tundra: [238, 242, 246]
  };
  var ELEV_LEGEND = [['deep', '深水'], ['shallow', '浅水'], ['sand', '沙滩'], ['grass', '草地'], ['forest', '森林'], ['rock', '岩石'], ['snow', '雪山顶']];
  var BIOME_LEGEND = [['deep', '深水'], ['shallow', '浅水'], ['sand', '沙滩'], ['desert', '沙漠'], ['steppe', '草原'], ['forest', '森林'], ['jungle', '雨林'], ['bare', '裸岩'], ['tundra', '雪原']];
  var BIOME_CODES = ['deep', 'shallow', 'sand', 'desert', 'steppe', 'forest', 'jungle', 'bare', 'tundra'];
  var S = { seed: 'xingyuan', type: 'perlin', w: 96, h: 96, mode: 'height', oct: 4, freq: 0.045, pers: 0.5, sea: 0.38, lac: 2, warp: 0, ridge: 0, erode: 0, moistSeed: '', offX: 0, offY: 0, tDesert: 0.38, tForest: 0.5, tJungle: 0.66, tRock: 0.55, tSnow: 0.71, tSand: 0.045, caves: true, rivers: true, ores: true, caveThresh: 0.68, riverW: 0.022, oreCount: 8, oreSize: 3 };
  var zoom = 1, heights = null, moist = null, caveM = null, riverM = null, oreM = null, W = 0, H = 0, hover = null, pinned = null;
  var off = document.createElement('canvas'), offCtx = off.getContext('2d'), imgData = null;
  var classCounts = {}, stats = {}, play = {}, favs = ctx.store.get('favSeeds', []) || [];
  var spareCanvas = document.createElement('canvas'), spareCtx = spareCanvas.getContext('2d');

  // ---------- 确定性噪声 ----------
  function hashSeed(str) { str = String(str == null ? '' : str); if (/^\d+$/.test(str)) return (parseInt(str, 10) >>> 0) || 1; var h = 2166136261 >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h || 1) >>> 0; }
  function hash2(ix, iy, seed) { var h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ seed; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function vnoise(x, y, seed) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fade(fx), v = fade(fy);
    var a = hash2(x0, y0, seed) / 4294967296, b = hash2(x0 + 1, y0, seed) / 4294967296, c = hash2(x0, y0 + 1, seed) / 4294967296, d = hash2(x0 + 1, y0 + 1, seed) / 4294967296;
    var top = a + (b - a) * u, bot = c + (d - c) * u; return top + (bot - top) * v;
  }
  function pnoise(x, y, seed) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fade(fx), v = fade(fy);
    function g(ix, iy, dx, dy) { var a = hash2(ix, iy, seed) / 4294967296 * Math.PI * 2; return Math.cos(a) * dx + Math.sin(a) * dy; }
    var n00 = g(x0, y0, fx, fy), n10 = g(x0 + 1, y0, fx - 1, fy), n01 = g(x0, y0 + 1, fx, fy - 1), n11 = g(x0 + 1, y0 + 1, fx - 1, fy - 1);
    var nx0 = n00 + (n10 - n00) * u, nx1 = n01 + (n11 - n01) * u; return (nx0 + (nx1 - nx0) * v) * 1.41421356;
  }
  function fbmCore(x, y, seed, type, oct, freq, pers, lac, ridge) {
    var sum = 0, amp = 1, norm = 0, f = freq;
    for (var o = 0; o < oct; o++) {
      var n = type === 'perlin' ? pnoise(x * f, y * f, (seed + o * 1013) >>> 0) : (vnoise(x * f, y * f, (seed + o * 1013) >>> 0) * 2 - 1);
      if (ridge > 0) n = n * (1 - ridge) + (1 - 2 * Math.abs(Math.max(-1, Math.min(1, n)))) * ridge;
      sum += n * amp; norm += amp; amp *= pers; f *= lac;
    }
    return sum / norm;
  }
  function fbmAt(x, y, seed, type, oct, freq, pers) {
    var wx = x, wy = y;
    if (S.warp > 0) {
      var ws = (seed ^ 0x9e3779b9) >>> 0;
      wx = x + S.warp * 28 * fbmCore(x + 37.1, y + 91.7, ws, type, 2, freq, 0.5, 2, 0);
      wy = y + S.warp * 28 * fbmCore(x + 113.3, y + 17.9, (ws + 7919) >>> 0, type, 2, freq, 0.5, 2, 0);
    }
    return fbmCore(wx, wy, seed, type, oct, freq, pers, S.lac, S.ridge);
  }

  // ---------- 生成 ----------
  function genTerrain() {
    var w = S.w, h = S.h, n = w * h, seed = hashSeed(S.seed);
    var hArr = new Float32Array(n), mArr = new Float32Array(n), cArr = new Uint8Array(n), rArr = new Uint8Array(n), oArr = new Uint8Array(n);
    var scale = S.type === 'perlin' ? 0.85 : 1.25;
    var mseed = S.moistSeed.trim() ? hashSeed(S.moistSeed.trim()) : ((seed ^ 0x85ebca6b) >>> 0);
    var cseed = (seed ^ 0xcafebabe) >>> 0;
    var mn = 1e9, mx = -1e9, sum = 0, water = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var v = fbmAt(x + S.offX, y + S.offY, seed, S.type, S.oct, S.freq, S.pers);
      var hv = Math.max(0, Math.min(1, 0.5 + v * scale));
      hArr[y * w + x] = hv;
      var mv = fbmAt(x + S.offX + 500, y + S.offY + 500, mseed, S.type, Math.max(1, Math.min(S.oct, 3)), S.freq * 0.8, S.pers);
      mArr[y * w + x] = Math.max(0, Math.min(1, 0.5 + mv * 1.1));
    }
    // 侵蚀/平滑（可选）
    if (S.erode > 0) {
      var tmp = new Float32Array(hArr), iters = 2, k = S.erode * 0.5;
      for (var it = 0; it < iters; it++) {
        for (var y2 = 0; y2 < h; y2++) for (var x2 = 0; x2 < w; x2++) {
          var i2 = y2 * w + x2, s4 = 0, c4 = 0;
          if (x2 > 0) { s4 += tmp[i2 - 1]; c4++; } if (x2 < w - 1) { s4 += tmp[i2 + 1]; c4++; } if (y2 > 0) { s4 += tmp[i2 - w]; c4++; } if (y2 < h - 1) { s4 += tmp[i2 + w]; c4++; }
          hArr[i2] = Math.max(0, Math.min(1, tmp[i2] * (1 - k) + (s4 / Math.max(1, c4)) * k));
        }
        tmp.set(hArr);
      }
    }
    // 洞穴 / 河流 / 矿脉
    for (var y3 = 0; y3 < h; y3++) for (var x3 = 0; x3 < w; x3++) {
      var i3 = y3 * w + x3, hh = hArr[i3], mm = mArr[i3];
      if (S.caves && hh >= S.sea) { var cn = fbmAt(x3 + S.offX + 900, y3 + S.offY + 300, cseed, S.type, 4, S.freq * 1.6, S.pers); if (cn * 0.5 + 0.5 > S.caveThresh) cArr[i3] = 1; }
      if (S.rivers && hh >= S.sea && hh < S.sea + (1 - S.sea) * 0.35) { var rn = fbmAt(x3 + S.offX + 700, y3 + S.offY + 700, mseed, S.type, 3, S.freq * 0.7, S.pers); if (Math.abs(rn * 0.5 + 0.5 - 0.5) < S.riverW) rArr[i3] = 1; }
    }
    if (S.ores) {
      var count = Math.max(1, Math.min(60, S.oreCount)), rad = Math.max(1, Math.min(12, S.oreSize));
      for (var oi = 0; oi < count; oi++) {
        var cx = -1, cy = -1;
        for (var att = 0; att < 12; att++) {
          var hx = hash2(oi * 37 + att * 13 + 1, oi * 91 + att * 7 + 3, seed);
          var tx = hx % w, ty = ((hx >>> 9) + att * 17) % h;
          if (hArr[ty * w + tx] > S.sea + 0.02) { cx = tx; cy = ty; break; }
        }
        if (cx < 0) continue;
        for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
          if (Math.abs(dx) + Math.abs(dy) > rad) continue;
          var ox = cx + dx, oy = cy + dy; if (ox < 0 || oy < 0 || ox >= w || oy >= h) continue;
          var idx = oy * w + ox; if (hArr[idx] <= S.sea) continue;
          if (hash2(ox * 3 + oi, oy * 5 + oi, (seed + 0x51ed) >>> 0) % 100 < 78) oArr[idx] = 1;
        }
      }
    }
    heights = hArr; moist = mArr; caveM = cArr; riverM = rArr; oreM = oArr; W = w; H = h;
    for (var i4 = 0; i4 < n; i4++) { var hv2 = hArr[i4]; if (hv2 < mn) mn = hv2; if (hv2 > mx) mx = hv2; sum += hv2; if (hv2 < S.sea) water++; }
    stats = { min: mn, max: mx, mean: sum / n, water: water / n, land: 1 - water / n };
    computePlayability(); computeBiomes();
    buildImage();
  }
  function effSnow() { return S.sea + (1 - S.sea) * S.tSnow; }
  function effRock() { return S.sea + (1 - S.sea) * S.tRock; }
  function biomeOf(h, m) {
    var sl = S.sea;
    if (h < sl - 0.06) return { key: 'deep', name: '深水' };
    if (h < sl) return { key: 'shallow', name: '浅水' };
    if (h < sl + S.tSand) return { key: 'sand', name: '沙滩' };
    var snow = effSnow(), rock = effRock();
    if (h >= snow) return { key: 'tundra', name: '雪原' };
    if (h >= rock) return { key: 'bare', name: '裸岩' };
    if (m < S.tDesert) return { key: 'desert', name: '沙漠' };
    if (m > S.tJungle) return { key: 'jungle', name: '雨林' };
    if (m > S.tForest) return { key: 'forest', name: '森林' };
    return { key: 'steppe', name: '草原' };
  }
  function classOf(h, m) {
    var sl = S.sea, landSpan = Math.max(1e-6, 1 - sl);
    if (h < sl - 0.06 * landSpan) return { key: 'deep', name: '深水' };
    if (h < sl) return { key: 'shallow', name: '浅水' };
    if (h < sl + S.tSand) return { key: 'sand', name: '沙滩' };
    if (S.mode === 'biome') return biomeOf(h, m);
    if (h < sl + 0.2 * landSpan) return { key: 'grass', name: '草地' };
    if (h < sl + 0.34 * landSpan) return { key: 'forest', name: '森林' };
    if (h < sl + 0.44 * landSpan) return { key: 'rock', name: '岩石' };
    return { key: 'snow', name: '雪山顶' };
  }
  function rgbStr(c, k) { k = k == null ? 1 : k; return 'rgb(' + Math.max(0, Math.min(255, Math.round(c[0] * k))) + ',' + Math.max(0, Math.min(255, Math.round(c[1] * k))) + ',' + Math.max(0, Math.min(255, Math.round(c[2] * k))) + ')'; }

  function computeBiomes() {
    var n = W * H, counts = {};
    for (var i = 0; i < n; i++) { var b = biomeOf(heights[i], moist[i]).key; counts[b] = (counts[b] || 0) + 1; }
    stats.biomeCounts = counts;
  }
  function computePlayability() {
    var n = W * H, vis = new Uint8Array(n), q = new Int32Array(n), comps = [], landTotal = 0;
    for (var i = 0; i < n; i++) if (heights[i] >= S.sea && !riverM[i]) landTotal++;
    for (var s = 0; s < n; s++) {
      if (vis[s] || heights[s] < S.sea || riverM[s]) continue;
      var head = 0, tail = 0; q[tail++] = s; vis[s] = 1; var size = 0, sx = s % W, sy = Math.floor(s / W);
      while (head < tail) {
        var cur = q[head++]; size++; var cx = cur % W, cy = Math.floor(cur / W);
        if (cx > 0) { var l = cur - 1; if (!vis[l] && heights[l] >= S.sea && !riverM[l]) { vis[l] = 1; q[tail++] = l; } }
        if (cx < W - 1) { var r = cur + 1; if (!vis[r] && heights[r] >= S.sea && !riverM[r]) { vis[r] = 1; q[tail++] = r; } }
        if (cy > 0) { var u = cur - W; if (!vis[u] && heights[u] >= S.sea && !riverM[u]) { vis[u] = 1; q[tail++] = u; } }
        if (cy < H - 1) { var dn = cur + W; if (!vis[dn] && heights[dn] >= S.sea && !riverM[dn]) { vis[dn] = 1; q[tail++] = dn; } }
      }
      comps.push({ size: size, sx: sx, sy: sy });
    }
    comps.sort(function (a, b) { return b.size - a.size; });
    var largest = comps[0] || { size: 0, sx: -1, sy: -1 }, small = comps.filter(function (c) { return c.size <= 12; }).length;
    play = { largest: largest.size, totalLand: landTotal, ratio: landTotal ? largest.size / landTotal : 0, comps: comps.length, islands: small, spawn: largest.size ? { x: largest.sx, y: largest.sy } : null, reachable: largest.size > 0, allReachable: comps.length <= 1 };
  }

  function buildImage() {
    var n = W * H;
    if (off.width !== W || off.height !== H) { off.width = W; off.height = H; imgData = null; }
    if (!imgData || imgData.width !== W) imgData = offCtx.createImageData(W, H);
    var d = imgData.data, counts = {};
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x, h = heights[i], m = moist[i];
      // 图例与导出按当前显示模式统计
      var ci = classOf(h, m); counts[ci.key] = (counts[ci.key] || 0) + 1;
      var r, g, b;
      if (S.mode === 'gray') { var gv = Math.round(h * 255); r = gv; g = gv; b = gv; }
      else {
        var col = PAL[ci.key] || PAL.grass, k = 1;
        if (S.mode === 'height') {
          var hl = heights[y * W + Math.max(0, x - 1)], hr = heights[y * W + Math.min(W - 1, x + 1)], hu = heights[Math.max(0, y - 1) * W + x], hd = heights[Math.min(H - 1, y + 1) * W + x];
          k = Math.max(0.74, Math.min(1.28, 1 + ((hl - hr) + (hu - hd)) * 11));
        } else {
          var hl2 = heights[y * W + Math.max(0, x - 1)], hr2 = heights[y * W + Math.min(W - 1, x + 1)];
          k = Math.max(0.85, Math.min(1.15, 1 + (hl2 - hr2) * 6));
        }
        r = col[0] * k; g = col[1] * k; b = col[2] * k;
        if (caveM[i]) { r *= 0.42; g *= 0.38; b *= 0.48; }
        if (riverM[i]) { r = 59; g = 130; b = 210; }
        if (oreM[i]) { r = 245; g = 158; b = 11; }
      }
      var o = i * 4; d[o] = Math.min(255, Math.max(0, r)); d[o + 1] = Math.min(255, Math.max(0, g)); d[o + 2] = Math.min(255, Math.max(0, b)); d[o + 3] = 255;
    }
    offCtx.putImageData(imgData, 0, 0); classCounts = counts;
    renderStatsAndLegend(); renderPlayability(); drawMap(); drawHist();
  }

  function renderStatsAndLegend() {
    var total = W * H;
    $('#sMin').textContent = stats.min.toFixed(3); $('#sMax').textContent = stats.max.toFixed(3); $('#sMean').textContent = stats.mean.toFixed(3);
    $('#sWater').textContent = (stats.water * 100).toFixed(1) + '%'; $('#sLand').textContent = (stats.land * 100).toFixed(1) + '%';
    var top = '雪山顶', span = 1 - S.sea;
    if (stats.max < S.sea) top = '深水'; else if (stats.max < S.sea + S.tSand) top = '沙滩';
    else if (stats.max < S.sea + 0.2 * span) top = '草地'; else if (stats.max < S.sea + 0.34 * span) top = '森林';
    else if (stats.max < S.sea + 0.44 * span) top = '岩石';
    if (S.mode === 'biome' && stats.max >= effSnow()) top = '雪原'; else if (S.mode === 'biome' && stats.max >= effRock()) top = '裸岩';
    $('#sHigh').textContent = top;
    var lg = S.mode === 'biome' ? BIOME_LEGEND : S.mode === 'gray' ? [] : ELEV_LEGEND;
    var h = '';
    lg.forEach(function (it) { var pct = ((classCounts[it[0]] || 0) / total * 100).toFixed(1); h += '<span class="pill" style="font-size:11px;padding:2px 8px"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + rgbStr(PAL[it[0]]) + ';margin-right:2px"></i>' + it[1] + ' ' + pct + '%</span>'; });
    if (S.mode === 'gray') h = '<span class="hint">灰度模式：黑 = 高度 0（最低），白 = 高度 1（最高）。</span>';
    var caveN = 0, rivN = 0, oreN = 0; for (var i = 0; i < total; i++) { if (caveM[i]) caveN++; if (riverM[i]) rivN++; if (oreM[i]) oreN++; }
    if (S.mode !== 'gray') {
      h += '<span class="pill" style="font-size:11px;padding:2px 8px"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#3b2a40;margin-right:2px"></i>洞穴 ' + (caveN / total * 100).toFixed(1) + '%</span>';
      h += '<span class="pill" style="font-size:11px;padding:2px 8px"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:rgb(59,130,210);margin-right:2px"></i>河流 ' + rivN + ' 格</span>';
      h += '<span class="pill" style="font-size:11px;padding:2px 8px"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:rgb(245,158,11);margin-right:2px"></i>矿脉 ' + oreN + ' 格</span>';
    }
    $('#legend').innerHTML = h;
  }
  function renderPlayability() {
    var landPct = stats.land * 100;
    var ok = play.largest > 0 && play.ratio >= 0.35;
    $('#playPill').textContent = play.largest === 0 ? '全是水' : (ok ? '可玩性良好' : '陆地较碎');
    $('#playPill').className = 'pill ' + (ok ? 'good' : 'warn');
    $('#playOut').textContent = '[连通性检查 · ' + W + '×' + H + ']\n' +
      '  陆地格数（不含河流）= ' + play.totalLand.toLocaleString() + '（占全图 ' + landPct.toFixed(1) + '%）\n' +
      '  陆地连通块数量 = ' + play.comps + ' 个，其中小孤岛（≤12 格）= ' + play.islands + ' 个\n' +
      '  最大连通陆地 = ' + play.largest.toLocaleString() + ' 格，占陆地面积 ' + (play.ratio * 100).toFixed(1) + '%\n' +
      '  推荐出生点 = ' + (play.spawn ? '(' + play.spawn.x + ', ' + play.spawn.y + ') 位于最大连通块内，可达 ' + play.largest.toLocaleString() + ' 格' : '无（没有陆地，请降低海平面）') + '\n' +
      '  多块陆地提醒：' + (play.comps <= 1 ? '陆地全部连通，没有被海隔断的孤岛' : '存在 ' + (play.comps - 1) + ' 块与出生点不连通的小陆地' + (play.islands ? '（其中 ' + play.islands + ' 个为 ≤12 格孤岛）' : '')) + (ok ? '' : '；陆地碎片化较多，建议降低倍频、降低海平面或增大基础频率使大陆更完整');
  }

  // ---------- 绘制地图 ----------
  function mapGeom() {
    var wrap = $('#cvWrap'), avail = Math.max(280, wrap.clientWidth || 480);
    var Dw = Math.round(Math.min(avail, 480) * zoom * (W >= H ? 1 : W / H));
    var Dh = Math.round(Dw * H / W);
    if (Dw > avail) { var k = avail / Dw; Dw = Math.round(Dw * k); Dh = Math.round(Dh * k); }
    return { Dw: Math.max(80, Dw), Dh: Math.max(80, Dh) };
  }
  function drawMap() {
    if (!heights) return;
    var cv = $('#cv'), g = cv.getContext('2d'), gm = mapGeom(), Dw = gm.Dw, Dh = gm.Dh, dpr = window.devicePixelRatio || 1;
    cv.style.width = Dw + 'px'; cv.style.height = Dh + 'px'; cv.width = Math.round(Dw * dpr); cv.height = Math.round(Dh * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, Dw, Dh);
    g.drawImage(off, 0, 0, W, H, 0, 0, Dw, Dh);
    var cw = Dw / W, ch = Dh / H;
    function mark(cell, color, label) {
      if (!cell) return;
      var x = cell.x * cw, y = cell.y * ch, s = Math.max(2, cw), sh = Math.max(2, ch);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(Math.round(x) + 1, Math.round(y) + 1, Math.max(2, Math.round(s) - 2), Math.max(2, Math.round(sh) - 2));
      g.strokeStyle = color; g.lineWidth = 1.5; g.strokeRect(Math.round(x) + 1, Math.round(y) + 1, Math.max(2, Math.round(s) - 2), Math.max(2, Math.round(sh) - 2));
      if (label) { g.font = 'bold 10px ui-monospace,monospace'; g.textBaseline = 'bottom'; g.textAlign = 'left'; var tw = g.measureText(label).width + 8, lx = Math.min(Dw - tw - 2, Math.max(2, x + s + 3)), ly = Math.max(14, y + 4); g.fillStyle = 'rgba(20,22,25,.82)'; g.fillRect(lx, ly - 14, tw, 15); g.fillStyle = '#fff'; g.fillText(label, lx + 4, ly - 2); }
    }
    mark(hover, '#FFD166', hover ? '(' + hover.x + ',' + hover.y + ')' : '');
    mark(pinned, '#F2611A', pinned ? '固定 (' + pinned.x + ',' + pinned.y + ')' : '');
    $('#mapPill').textContent = W + '×' + H + ' = ' + (W * H).toLocaleString() + ' 格';
    $('#seedPill').textContent = 'seed #' + hashSeed(S.seed);
    $('#zoomPill').textContent = Math.round(zoom * 100) + '%';
  }
  function drawHist() {
    var wrap = $('#histWrap'), cv = $('#hist'), g = cv.getContext('2d'), Wc = Math.max(240, wrap.clientWidth || 300), Hc = 150, dpr = window.devicePixelRatio || 1;
    cv.style.width = Wc + 'px'; cv.style.height = Hc + 'px'; cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = getComputedStyle(document.documentElement).getPropertyValue('--panel2').trim() || '#eee';
    g.clearRect(0, 0, Wc, Hc); g.fillStyle = bg; g.fillRect(0, 0, Wc, Hc); if (!heights) return;
    var bins = 48, counts = new Array(bins).fill(0), n = heights.length;
    for (var i = 0; i < n; i++) { var b = Math.floor(heights[i] * bins); if (b >= bins) b = bins - 1; if (b < 0) b = 0; counts[b]++; }
    var maxC = Math.max.apply(null, counts) || 1, mL = 10, mR = 10, mT = 10, mB = 24, pw = Wc - mL - mR, ph = Hc - mT - mB;
    for (var k = 0; k < bins; k++) {
      var hgt = ph * counts[k] / maxC, x = mL + k * pw / bins, hc = (k + 0.5) / bins, ci = classOf(hc, 0.55);
      g.fillStyle = S.mode === 'gray' ? 'rgb(' + Math.round(hc * 255) + ',' + Math.round(hc * 255) + ',' + Math.round(hc * 255) + ')' : rgbStr(PAL[ci.key]);
      g.fillRect(x + .5, mT + ph - hgt, pw / bins - 1, hgt);
    }
    var sx = mL + S.sea * pw;
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(sx, mT); g.lineTo(sx, mT + ph); g.stroke();
    g.strokeStyle = 'rgba(20,22,25,.85)'; g.lineWidth = 1; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(sx, mT); g.lineTo(sx, mT + ph); g.stroke(); g.setLineDash([]);
    var slT = '海平面 ' + S.sea.toFixed(2), slW = g.measureText(slT).width + 10, slX = Math.max(mL + 2, Math.min(mL + pw - slW - 2, sx - slW / 2));
    g.font = 'bold 10px ui-monospace,monospace'; g.textBaseline = 'top'; g.fillStyle = 'rgba(20,22,25,.82)'; g.fillRect(slX, mT, slW, 16); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(slT, slX + slW / 2, mT + 3);
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#666'; g.textBaseline = 'top';
    g.textAlign = 'left'; g.fillText('0', mL, mT + ph + 5); g.textAlign = 'center'; g.fillText('高度 0.5', mL + pw / 2, mT + ph + 5); g.textAlign = 'right'; g.fillText('1.0', mL + pw, mT + ph + 5);
  }
  function showInspect(cell) {
    var c = cell || pinned;
    if (!c) { $('#inspect').textContent = '把鼠标移到地图上查看该格子的坐标、高度、湿度与地形类型…'; $('#pinPill').style.display = 'none'; return; }
    var i = c.y * W + c.x, h = heights[i], m = moist[i], ci = classOf(h, m), bio = biomeOf(h, m);
    var flags = []; if (caveM[i]) flags.push('洞穴'); if (riverM[i]) flags.push('河流'); if (oreM[i]) flags.push('矿脉');
    var tag = (cell && c !== pinned) ? '悬停' : (pinned && c === pinned ? '已固定' : '悬停');
    $('#pinPill').style.display = pinned ? '' : 'none'; $('#pinPill').textContent = pinned ? ('已固定 (' + pinned.x + ', ' + pinned.y + ')') : '';
    $('#inspect').innerHTML =
      '<div style="display:flex;justify-content:space-between;gap:8px"><span>' + tag + ' 坐标 <b style="color:var(--ink)">(' + c.x + ', ' + c.y + ')</b></span><span class="pill">' + (c === pinned && !cell ? '点击取消固定' : '') + '</span></div>' +
      '<div style="margin-top:5px">高度 <b style="color:var(--accent-d)">' + h.toFixed(4) + '</b> · 灰度 ' + Math.round(h * 255) + ' · 湿度 <b>' + m.toFixed(4) + '</b></div>' +
      '<div style="margin-top:4px">显示地形：' + ci.name + ' · 生物群系：' + bio.name + '（雪线 ' + effSnow().toFixed(3) + '，裸岩线 ' + effRock().toFixed(3) + '）</div>' +
      '<div style="margin-top:4px">' + (riverM[i] ? '河流格（通行阻断）' : h < S.sea ? '位于海平面 ' + S.sea.toFixed(2) + ' 以下（水域）' : '位于海平面 ' + S.sea.toFixed(2) + ' 以上（陆地）') + (flags.length ? ' · 标记：' + flags.join('、') : '') + '</div>';
  }

  // ---------- 事件 ----------
  function cellFromEvent(e) {
    var rect = $('#cv').getBoundingClientRect();
    var x = Math.floor((e.clientX - rect.left) / rect.width * W), y = Math.floor((e.clientY - rect.top) / rect.height * H);
    if (x < 0 || y < 0 || x >= W || y >= H) return null; return { x: x, y: y };
  }
  $('#cv').addEventListener('pointermove', function (e) { var c = cellFromEvent(e); if (!c || (hover && c.x === hover.x && c.y === hover.y)) return; hover = c; drawMap(); showInspect(c); });
  $('#cv').addEventListener('pointerleave', function () { hover = null; drawMap(); showInspect(null); });
  $('#cv').addEventListener('click', function (e) { var c = cellFromEvent(e); if (!c) return; if (pinned && pinned.x === c.x && pinned.y === c.y) { pinned = null; showInspect(hover || null); } else { pinned = c; showInspect(c); } drawMap(); });

  function readControls() {
    S.seed = $('#seed').value || 'seed';
    S.w = Math.max(16, Math.min(256, Math.round(parseInt($('#size').value, 10) || 96)));
    S.h = Math.max(16, Math.min(256, Math.round(parseInt($('#sizeH').value, 10) || 96)));
    S.oct = Math.max(1, Math.min(12, parseInt($('#octN').value, 10) || 4));
    S.freq = Math.max(0.001, Math.min(0.5, parseFloat($('#freqN').value) || 0.045));
    S.pers = Math.max(0.05, Math.min(1, parseFloat($('#persN').value) || 0.5));
    S.sea = Math.max(0, Math.min(1, parseFloat($('#seaN').value) || 0.38));
    S.lac = Math.max(1.5, Math.min(3, parseFloat($('#lac').value) || 2));
    S.warp = Math.max(0, Math.min(1, parseFloat($('#warp').value) || 0));
    S.ridge = Math.max(0, Math.min(1, parseFloat($('#ridge').value) || 0));
    S.erode = Math.max(0, Math.min(1, parseFloat($('#erode').value) || 0));
    S.moistSeed = $('#moistSeed').value;
    S.offX = parseFloat($('#offX').value) || 0; S.offY = parseFloat($('#offY').value) || 0;
    S.tDesert = Math.max(0, Math.min(1, parseFloat($('#tDesert').value) || 0.38));
    S.tForest = Math.max(0, Math.min(1, parseFloat($('#tForest').value) || 0.5));
    S.tJungle = Math.max(0, Math.min(1, parseFloat($('#tJungle').value) || 0.66));
    S.tRock = Math.max(0, Math.min(1, parseFloat($('#tRock').value) || 0.55));
    S.tSnow = Math.max(0, Math.min(1, parseFloat($('#tSnow').value) || 0.71));
    S.tSand = Math.max(0, Math.min(0.3, parseFloat($('#tSand').value) || 0.045));
    S.caves = $('#genCaves').checked; S.rivers = $('#genRivers').checked; S.ores = $('#genOres').checked;
    $('#oct').value = S.oct; $('#freq').value = S.freq; $('#pers').value = S.pers; $('#sea').value = S.sea;
    $('#zoomPill').textContent = Math.round(zoom * 100) + '%';
  }
  var deb = GK.debounce(function () { regenerate(); }, 110);
  function regenerate() {
    pinned = null; hover = null; readControls();
    var t0 = performance.now(); genTerrain(); var ms = performance.now() - t0;
    $('#mapHint').textContent = '生成用时 ' + GK.fmt(ms, 1) + ' ms · ' + W + '×' + H + ' 格 · ' + S.oct + ' 倍频 · ' + (S.type === 'perlin' ? 'Perlin' : 'Value') + ' 噪声 · 相同种子可完全复现';
    showInspect(null);
  }
  root.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'seed' || id === 'sizeH' || id === 'size' || id === 'lac' || id === 'warp' || id === 'ridge' || id === 'erode' || id === 'moistSeed' || id === 'offX' || id === 'offY' || id === 'tDesert' || id === 'tForest' || id === 'tJungle' || id === 'tRock' || id === 'tSnow' || id === 'tSand') { deb(); return; }
    var pair = { oct: 'octN', freq: 'freqN', pers: 'persN', sea: 'seaN' };
    if (pair[id]) { $('#' + pair[id]).value = e.target.value; readControls(); deb(); return; }
    if (['octN', 'freqN', 'persN', 'seaN'].indexOf(id) >= 0) {
      if (e.target.value === '') return;
      var back = { octN: 'oct', freqN: 'freq', persN: 'pers', seaN: 'sea' };
      $('#' + back[id]).value = clampPair(id, parseFloat(e.target.value)); readControls(); deb(); return;
    }
  });
  function clampPair(id, v) { if (!isFinite(v)) return 0; if (id === 'octN') return Math.max(1, Math.min(12, Math.round(v))); if (id === 'freqN') return Math.max(0.001, Math.min(0.5, v)); if (id === 'persN') return Math.max(0.05, Math.min(1, v)); return Math.max(0, Math.min(1, v)); }
  root.addEventListener('change', function (e) {
    var id = e.target.id;
    if (['size', 'sizeH', 'octN', 'freqN', 'persN', 'seaN', 'lac', 'warp', 'ridge', 'erode', 'moistSeed', 'offX', 'offY', 'tDesert', 'tForest', 'tJungle', 'tRock', 'tSnow', 'tSand', 'genCaves', 'genRivers', 'genOres'].indexOf(id) >= 0) { readControls(); regenerate(); }
  });
  $('#typeSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (!b) return; S.type = b.dataset.t; Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x === b); }); regenerate(); });
  $('#modeSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-m]'); if (!b) return; S.mode = b.dataset.m; Array.prototype.forEach.call(root.querySelectorAll('#modeSeg button'), function (x) { x.classList.toggle('on', x === b); }); if (heights) { buildImage(); showInspect(hover || null); } });
  $('#randSeed').onclick = function () { var words = ['xingyuan', 'anyuan', 'muxing', 'xingchen', 'huoyan', 'canghai', 'guyu', 'moye', 'xueyuan', 'liaoyuan']; $('#seed').value = words[Math.floor(Math.random() * words.length)] + '-' + Math.floor(Math.random() * 9000 + 1000); regenerate(); };
  $('#resetAll').onclick = function () { $('#seed').value = 'xingyuan'; S.type = 'perlin'; S.mode = 'height'; zoom = 1; $('#size').value = '96'; $('#sizeH').value = '96'; ['oct', 'freq', 'pers', 'sea'].forEach(function (id) { }); $('#oct').value = 4; $('#octN').value = 4; $('#freq').value = 0.045; $('#freqN').value = 0.045; $('#pers').value = 0.5; $('#persN').value = 0.5; $('#sea').value = 0.38; $('#seaN').value = 0.38; $('#lac').value = 2; $('#warp').value = 0; $('#ridge').value = 0; $('#erode').value = 0; $('#moistSeed').value = ''; $('#offX').value = 0; $('#offY').value = 0; $('#tDesert').value = 0.38; $('#tForest').value = 0.5; $('#tJungle').value = 0.66; $('#tRock').value = 0.55; $('#tSnow').value = 0.71; $('#tSand').value = 0.045; $('#genCaves').checked = true; $('#genRivers').checked = true; $('#genOres').checked = true; Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x.dataset.t === 'perlin'); }); Array.prototype.forEach.call(root.querySelectorAll('#modeSeg button'), function (x) { x.classList.toggle('on', x.dataset.m === 'height'); }); regenerate(); };
  $('#zoomIn').onclick = function () { zoom = Math.min(4, zoom * 1.25); readControls(); drawMap(); };
  $('#zoomOut').onclick = function () { zoom = Math.max(0.5, zoom / 1.25); readControls(); drawMap(); };
  ctx.onTheme(function () { if (heights) { drawMap(); drawHist(); } });
  ctx.onCleanup(function () { pinned = null; hover = null; });

  // ---------- 导出 / 分享 / 收藏 ----------
  function paramSnap() {
    var o = {}; ['seed', 'type', 'w', 'h', 'mode', 'oct', 'freq', 'pers', 'sea', 'lac', 'warp', 'ridge', 'erode', 'moistSeed', 'offX', 'offY', 'tDesert', 'tForest', 'tJungle', 'tRock', 'tSnow', 'tSand', 'caves', 'rivers', 'ores'].forEach(function (k) { o[k] = S[k]; }); return o;
  }
  function applyParams(o) {
    if (!o) return;
    if (o.seed != null) $('#seed').value = o.seed;
    if (o.type) S.type = o.type; if (o.mode) S.mode = o.mode;
    var map = { w: '#size', h: '#sizeH', oct: '#octN', freq: '#freqN', pers: '#persN', sea: '#seaN', lac: '#lac', warp: '#warp', ridge: '#ridge', erode: '#erode', moistSeed: '#moistSeed', offX: '#offX', offY: '#offY', tDesert: '#tDesert', tForest: '#tForest', tJungle: '#tJungle', tRock: '#tRock', tSnow: '#tSnow', tSand: '#tSand' };
    Object.keys(map).forEach(function (k) { if (o[k] != null) $(map[k]).value = o[k]; });
    if (o.oct != null) $('#oct').value = o.oct; if (o.freq != null) $('#freq').value = o.freq; if (o.pers != null) $('#pers').value = o.pers; if (o.sea != null) $('#sea').value = o.sea;
    $('#genCaves').checked = o.caves == null ? true : !!o.caves; $('#genRivers').checked = o.rivers == null ? true : !!o.rivers; $('#genOres').checked = o.ores == null ? true : !!o.ores;
    Array.prototype.forEach.call(root.querySelectorAll('#typeSeg button'), function (x) { x.classList.toggle('on', x.dataset.t === S.type); });
    Array.prototype.forEach.call(root.querySelectorAll('#modeSeg button'), function (x) { x.classList.toggle('on', x.dataset.m === S.mode); });
    regenerate();
  }
  var CRC_TABLE = null;
  function crc32(u8) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CRC_TABLE[n] = c >>> 0; }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) crc = CRC_TABLE[(crc ^ u8[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function adler32(u8) {
    var a = 1, b = 0;
    for (var i = 0; i < u8.length; i++) { a = (a + u8[i]) % 65521; b = (b + a) % 65521; }
    return ((b << 16) | a) >>> 0;
  }
  function concatBytes(parts) {
    var len = 0; parts.forEach(function (p) { len += p.length; });
    var out = new Uint8Array(len), off = 0;
    parts.forEach(function (p) { out.set(p, off); off += p.length; });
    return out;
  }
  function makePngChunk(type, data) {
    var t = new Uint8Array([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)]);
    var len = new Uint8Array(4); len[0] = (data.length >>> 24) & 255; len[1] = (data.length >>> 16) & 255; len[2] = (data.length >>> 8) & 255; len[3] = data.length & 255;
    var crcIn = concatBytes([t, data]), crc = crc32(crcIn);
    var crcB = new Uint8Array(4); crcB[0] = (crc >>> 24) & 255; crcB[1] = (crc >>> 16) & 255; crcB[2] = (crc >>> 8) & 255; crcB[3] = crc & 255;
    return concatBytes([len, t, data, crcB]);
  }
  function zlibStore(raw) {
    var parts = [new Uint8Array([0x78, 0x01])], off = 0;
    while (off < raw.length) {
      var len = Math.min(65535, raw.length - off), last = (off + len >= raw.length) ? 1 : 0;
      var hdr = new Uint8Array(5); hdr[0] = last; hdr[1] = len & 255; hdr[2] = (len >>> 8) & 255; hdr[3] = (~len) & 255; hdr[4] = ((~len) >>> 8) & 255;
      parts.push(hdr, raw.subarray(off, off + len)); off += len;
    }
    var ad = adler32(raw), adB = new Uint8Array(4); adB[0] = (ad >>> 24) & 255; adB[1] = (ad >>> 16) & 255; adB[2] = (ad >>> 8) & 255; adB[3] = ad & 255;
    parts.push(adB);
    return concatBytes(parts);
  }
  function exportHeightPng16() {
    if (!heights) return;
    var w = W, h = H, stride = w * 2 + 1, scan = new Uint8Array(stride * h), x, y;
    for (y = 0; y < h; y++) {
      var base = y * stride; scan[base] = 0;
      for (x = 0; x < w; x++) {
        var v = Math.round(Math.max(0, Math.min(1, heights[y * w + x])) * 65535), off = base + 1 + x * 2;
        scan[off] = (v >>> 8) & 255; scan[off + 1] = v & 255;
      }
    }
    var ihdr = new Uint8Array(13);
    ihdr[0] = (w >>> 24) & 255; ihdr[1] = (w >>> 16) & 255; ihdr[2] = (w >>> 8) & 255; ihdr[3] = w & 255;
    ihdr[4] = (h >>> 24) & 255; ihdr[5] = (h >>> 16) & 255; ihdr[6] = (h >>> 8) & 255; ihdr[7] = h & 255;
    ihdr[8] = 16; ihdr[9] = 0; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    var sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    var png = concatBytes([sig, makePngChunk('IHDR', ihdr), makePngChunk('IDAT', zlibStore(scan)), makePngChunk('IEND', new Uint8Array(0))]);
    GK.download('terrain-height16-' + w + 'x' + h + '.png', new Blob([png], { type: 'image/png' }), 'image/png');
  }
  function exportHeightRaw16() {
    if (!heights) return;
    var n = W * H, endian = $('#rawEndian').value === 'be' ? 'be' : 'le', bytes = new Uint8Array(n * 2), dv = new DataView(bytes.buffer);
    for (var i = 0; i < n; i++) {
      var v = Math.round(Math.max(0, Math.min(1, heights[i])) * 65535);
      dv.setUint16(i * 2, v, endian === 'le');
    }
    GK.download('terrain-height16-' + W + 'x' + H + '-' + endian + '.raw', new Blob([bytes], { type: 'application/octet-stream' }), 'application/octet-stream');
  }
  function pngFromCanvas(cvs, blobName) { if (cvs.toBlob) cvs.toBlob(function (b) { GK.download(blobName, b, 'image/png'); }, 'image/png'); else GK.download(blobName, cvs.toDataURL('image/png'), 'image/png'); }
  function exportHeightPng() {
    var cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H; var g2 = cvs.getContext('2d'), img = g2.createImageData(W, H), d = img.data;
    for (var i = 0; i < W * H; i++) { var gv = Math.round(Math.max(0, Math.min(1, heights[i])) * 255); d[i * 4] = gv; d[i * 4 + 1] = gv; d[i * 4 + 2] = gv; d[i * 4 + 3] = 255; }
    g2.putImageData(img, 0, 0); pngFromCanvas(cvs, 'terrain-height-' + W + 'x' + H + '.png');
  }
  function exportMapPng() {
    var cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H; cvs.getContext('2d').drawImage(off, 0, 0); pngFromCanvas(cvs, 'terrain-map-' + W + 'x' + H + '.png');
  }
  function arraysData() {
    var n = W * H, hs = [], ms = [], bs = [], cv2 = [], rv = [], or = [];
    for (var i = 0; i < n; i++) {
      hs.push(Math.round(heights[i] * 10000) / 10000); ms.push(Math.round(moist[i] * 10000) / 10000);
      var bio = biomeOf(heights[i], moist[i]).key; bs.push(BIOME_CODES.indexOf(bio));
      cv2.push(caveM[i]); rv.push(riverM[i]); or.push(oreM[i]);
    }
    return { app: 'Dev Toolbox', tool: 'noise-terrain', width: W, height: H, params: paramSnap(), biomeCodes: BIOME_CODES, heights: hs, moisture: ms, biomes: bs, masks: { cave: cv2, river: rv, ore: or }, stats: stats };
  }
  $('#dlPng').onclick = function () { if (!heights) return; exportHeightPng(); GK.toast('已导出 PNG 高度图'); };
  $('#dlPng16').onclick = function () { if (!heights) return; exportHeightPng16(); GK.toast('已导出 16 位高度 PNG'); };
  $('#dlRaw16').onclick = function () { if (!heights) return; exportHeightRaw16(); GK.toast('已导出 16 位 RAW（' + ($('#rawEndian').value === 'be' ? '大端 BE' : '小端 LE') + '）'); };
  $('#dlPngMap').onclick = function () { if (!heights) return; exportMapPng(); GK.toast('已导出 PNG 地形图'); };
  $('#dlJson').onclick = function () { if (!heights) return; GK.download('terrain-arrays-' + W + 'x' + H + '.json', JSON.stringify(arraysData()), 'application/json'); GK.toast('已导出 JSON 数组'); };
  $('#dlCsv').onclick = function () {
    if (!heights) return;
    var lines = ['x,y,height,moisture,biome,cave,river,ore'];
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var i = y * W + x; lines.push(x + ',' + y + ',' + heights[i].toFixed(4) + ',' + moist[i].toFixed(4) + ',' + biomeOf(heights[i], moist[i]).key + ',' + caveM[i] + ',' + riverM[i] + ',' + oreM[i]); }
    GK.download('terrain-arrays-' + W + 'x' + H + '.csv', '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8'); GK.toast('已导出 CSV 数组');
  };
  $('#shareLink').onclick = function () {
    try {
      var snap = ctx.exportConfig();
      var json = JSON.stringify(snap), b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      var url = location.href.split('#')[0] + '#/tool/noise-terrain?cfg=' + b64;
      GK.copy(url); GK.toast('已复制参数分享链接');
    } catch (e) { GK.toast('生成分享链接失败：' + e.message, 'err'); }
  };
  function renderFavs() {
    var box = $('#favBox');
    if (!favs.length) { box.innerHTML = '<span class="hint" style="margin:0">还没有收藏的种子；调好参数后点「收藏当前种子」，以后可一键载入。</span>'; return; }
    box.innerHTML = favs.map(function (f, i) {
      var label = (f.params.seed || 'seed') + ' · ' + f.params.w + '×' + f.params.h + (f.params.warp ? ' · warp' : '') + (f.params.ridge ? ' · ridge' : '');
      return '<span class="pill" style="padding:2px 4px 2px 8px;display:inline-flex;align-items:center;gap:4px"><button data-fav="' + i + '" style="border:none;background:none;color:inherit;cursor:pointer;font:inherit;padding:0">' + GK.esc(label) + '</button><button data-favdel="' + i + '" title="删除收藏" style="border:none;background:none;color:var(--dim);cursor:pointer;font-size:13px;padding:0 3px">×</button></span>';
    }).join('');
  }
  $('#favBtn').onclick = function () {
    var p = paramSnap(), key = JSON.stringify(p);
    if (favs.some(function (f) { return JSON.stringify(f.params) === key; })) { GK.toast('这组参数已经在收藏里了'); return; }
    favs.unshift({ at: Date.now(), params: p }); if (favs.length > 30) favs.length = 30; ctx.store.set('favSeeds', favs); renderFavs(); GK.toast('已收藏种子 ' + p.seed);
  };
  $('#favBox').addEventListener('click', function (e) {
    var del = e.target.closest('[data-favdel]'); if (del) { favs.splice(+del.dataset.favdel, 1); ctx.store.set('favSeeds', favs); renderFavs(); return; }
    var b = e.target.closest('[data-fav]'); if (!b) return;
    var f = favs[+b.dataset.fav]; if (f) { applyParams(f.params); GK.toast('已载入收藏：' + f.params.seed); }
  });

  ctx.registerState({
    full: true,
    get: function () {
      var o = paramSnap(); o.zoom = zoom; return o;
    },
    set: function (s) {
      if (!s) return;
      if (s.zoom) zoom = Math.max(0.5, Math.min(4, s.zoom));
      applyParams(s);
    }
  });
  renderFavs();
  regenerate();
});