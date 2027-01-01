/* 等比例缩放计算器 v2 */
GK.registerTool('aspect-scale', function (root, ctx) {
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">原始尺寸 <small>ORIGINAL</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>原宽 W（px）</span><input type="number" id="ow" value="1920" min="0.0001" step="any"></label>
            <label class="f"><span>原高 H（px）</span><input type="number" id="oh" value="1080" min="0.0001" step="any"></label>
          </div>
          <div class="g2">
            <label class="f"><span>传图预览（可选）</span><input type="file" id="imgFile" accept="image/*"></label>
            <div class="f"><span>取整规则</span><select id="roundTo">
              <option value="1">整数像素</option>
              <option value="4">4 的倍数</option>
              <option value="2">2 的倍数</option>
              <option value="pot">2 的幂（向下 / 向上取整）</option>
              <option value="0">保留小数（不取整）</option>
            </select></div>
          </div>
          <div class="g2">
            <label class="f"><span>取整方向</span><select id="roundDir"><option value="near">最接近</option><option value="ceil">向上取整</option><option value="floor">向下取整</option></select></label>
            <div class="hint" style="align-self:end">当前宽高比：<b id="origRatio">16 : 9</b></div>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">目标尺寸 <small>TARGET</small></div>
        <div class="tpanel-b">
          <div class="f"><label class="chk"><input type="checkbox" id="lock" checked> 锁定宽高比（改一边自动算另一边）</label></div>
          <div class="g2">
            <label class="f"><span>新宽 W（px）</span><input type="number" id="nw" value="960" min="0" step="any"></label>
            <label class="f"><span>新高 H（px）</span><input type="number" id="nh" value="540" min="0" step="any"></label>
          </div>
          <label class="f"><span>缩放比例（%）</span><input type="number" id="pct" value="50" min="0" step="any"></label>
          <div class="f"><span>快捷档位</span>
            <div class="btn-group" id="pctPresets" style="flex-wrap:wrap">
              <button class="btn sm subtle" data-p="25">25%</button><button class="btn sm subtle" data-p="50">50%</button><button class="btn sm subtle" data-p="75">75%</button><button class="btn sm subtle" data-p="100">100%</button><button class="btn sm subtle" data-p="125">125%</button><button class="btn sm subtle" data-p="150">150%</button><button class="btn sm subtle" data-p="200">200%</button><button class="btn sm subtle" data-p="300">300%</button>
            </div>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">最大框 / 目标比例 <small>FIT &amp; ASPECT</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>最大框宽（px）</span><input type="number" id="maxW" value="512" min="1" step="1"></label>
            <label class="f"><span>最大框高（px）</span><input type="number" id="maxH" value="512" min="1" step="1"></label>
          </div>
          <div class="out" id="outMax" style="margin-bottom:8px"></div>
          <div class="g2">
            <label class="f"><span>目标比例</span><select id="outAspect">
              <option value="16:9">16 : 9</option><option value="4:3">4 : 3</option><option value="1:1">1 : 1</option><option value="21:9">21 : 9（超宽）</option><option value="9:16">9 : 16（竖屏）</option><option value="3:2">3 : 2</option><option value="2:1">2 : 1</option><option value="custom">自定义</option>
            </select></label>
            <div class="g2" id="aspectCustom" style="display:none">
              <label class="f"><span>比例宽</span><input type="number" id="aspectW" value="16" min="0.01" step="any"></label>
              <label class="f"><span>比例高</span><input type="number" id="aspectH" value="9" min="0.01" step="any"></label>
            </div>
          </div>
          <div class="f"><span>处理方式</span>
            <div class="seg" id="fitMode"><button data-m="crop" class="on">裁剪（填满）</button><button data-m="letter">加黑边（完整显示）</button></div>
          </div>
          <div class="out" id="outFit"></div>
          <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="applyAspect">套用等比整尺寸</button></div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">计算结果 <small>RESULT</small><span class="ph-r"><span class="pill acc" id="ratioPill">16 : 9</span></span></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat acc"><b id="rSize">960 × 540</b><span>推荐新尺寸（已按取整规则）</span></div>
            <div class="stat"><b id="rPct">50%</b><span>缩放比例</span></div>
          </div>
          <div class="stat-row" style="margin-top:8px">
            <div class="stat"><b id="rExact">960 × 540</b><span>精确尺寸</span></div>
            <div class="stat"><b id="rArea">-75%</b><span>面积变化（相对原图）</span></div>
          </div>
          <div class="hint" id="rNote" style="margin-top:6px"></div>
          <div class="out" id="out" style="margin-top:10px"></div>
          <div class="btn-group" style="margin-top:8px">
            <button class="btn sm" id="cp">复制结果</button>
            <button class="btn sm ghost" id="swap">把新尺寸设为原尺寸</button>
          </div>
          <div class="g2" style="margin-top:10px">
            <label class="chk"><input type="checkbox" id="keepW" checked> 锁定比例时：保留输入的这一边，只反推另一边</label>
            <div class="hint" id="keepHint">当前以宽度为准反推高度</div>
          </div>
        </div>
      </div>
      <div class="tpanel" id="imgPanel" style="display:none">
        <div class="tpanel-h">图片前后对比 <small>BEFORE / AFTER</small></div>
        <div class="tpanel-b"><div class="canvas-box"><canvas id="imgCv" width="560" height="190"></canvas></div><div class="hint" id="imgInfo" style="margin-top:6px"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">常用档位表 <small>SCALE TABLE</small><span class="ph-r"><input type="text" id="tblPcts" class="mono" style="width:120px;height:24px;font-size:11px;padding:0 6px" value="25,50,75,100,125,150,200,300" title="自定义档位，逗号分隔"></span></div>
        <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:none;border:none;border-radius:0"><table class="tbl" id="tbl"></table></div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function nv(el, def) { var v = parseFloat(el.value); return isFinite(v) ? v : def; }
  function f(v, d) { return String(GK.round(v, d == null ? 2 : d)); }
  function gcd(a, b) { a = Math.round(Math.abs(a)); b = Math.round(Math.abs(b)); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function ratioText(w, h) {
    if (!(w > 0 && h > 0)) return '—';
    if (Math.abs(w - Math.round(w)) < 1e-6 && Math.abs(h - Math.round(h)) < 1e-6) {
      var g = gcd(w, h); return (Math.round(w) / g) + ' : ' + (Math.round(h) / g);
    }
    return f(w / h, 4) + ' : 1';
  }
  var state = { ow: 1920, oh: 1080, nw: 960, nh: 540, pct: 50, lock: true, keepW: true, fitMode: 'crop' };
  var last = '', img = null;

  function readOrig() {
    state.ow = Math.max(0.0001, nv($('#ow'), 1));
    state.oh = Math.max(0.0001, nv($('#oh'), 1));
  }
  function roundDim(v) {
    var mode = $('#roundTo').value, dir = $('#roundDir').value;
    if (mode === '0') return v;
    if (mode === 'pot') {
      var p = Math.pow(2, Math.round(Math.log(Math.max(1, v)) / Math.LN2));
      if (dir === 'ceil') p = Math.pow(2, Math.ceil(Math.log(Math.max(1, v)) / Math.LN2));
      else if (dir === 'floor') p = Math.pow(2, Math.floor(Math.log(Math.max(1, v)) / Math.LN2));
      return Math.max(1, p);
    }
    var m = +mode || 1;
    if (dir === 'ceil') return Math.max(m, Math.ceil(v / m) * m);
    if (dir === 'floor') return Math.max(m, Math.floor(v / m) * m);
    return Math.max(m, Math.round(v / m) * m);
  }
  function applyPct(p, skipId) {
    state.pct = p; state.nw = state.ow * p / 100; state.nh = state.oh * p / 100;
    writeInputs(skipId);
  }
  function writeInputs(skipId) {
    if (skipId !== 'nw') $('#nw').value = GK.round(state.nw, 4);
    if (skipId !== 'nh') $('#nh').value = GK.round(state.nh, 4);
    if (skipId !== 'pct') $('#pct').value = GK.round(state.pct, 4);
  }
  function aspectVal() {
    var v = $('#outAspect').value;
    if (v === 'custom') {
      var a = Math.max(0.01, nv($('#aspectW'), 16)), b = Math.max(0.01, nv($('#aspectH'), 9));
      return { w: a, h: b, text: f(a, 2) + ' : ' + f(b, 2) };
    }
    var p = v.split(':'); return { w: +p[0], h: +p[1], text: p[0] + ' : ' + p[1] };
  }
  function recalc() {
    var w = state.nw, h = state.nh;
    var rw, rh;
    if ($('#roundTo').value === '0') { rw = w; rh = h; }
    else if (state.keepW) { rw = roundDim(w); rh = roundDim(state.lock ? rw * state.oh / state.ow : h); }
    else { rh = roundDim(h); rw = roundDim(state.lock ? rh * state.ow / state.oh : w); }
    rw = Math.max(1, Math.round(rw)); rh = Math.max(1, Math.round(rh));
    $('#origRatio').textContent = ratioText(state.ow, state.oh);
    $('#ratioPill').textContent = ratioText(state.ow, state.oh);
    $('#rSize').textContent = rw + ' × ' + rh;
    $('#rExact').textContent = f(w, 4) + ' × ' + f(h, 4);
    $('#rPct').textContent = f(state.pct, 3) + '%';
    var area = state.ow * state.oh > 0 ? (w * h) / (state.ow * state.oh) * 100 : 0;
    $('#rArea').textContent = (area >= 100 ? '+' : '') + f(area - 100, 2) + '%';
    var lockNote = state.lock ? '锁定比例（' + (state.keepW ? '保留宽度、按比例反推高度' : '保留高度、按比例反推宽度') + '）' : '未锁定比例（宽高独立）';
    var origRatio = state.ow / state.oh, newRatio = rw / rh;
    var drift = Math.abs(newRatio - origRatio) / origRatio * 100;
    var note = '';
    if (drift > 0.01) note = '取整后比例偏离原比例 ' + f(drift, 2) + '%：推荐 ' + rw + ' × ' + rh + '（原比例 ' + ratioText(state.ow, state.oh) + '，新比例 ' + ratioText(rw, rh) + '）。如需严格不变形，请把「取整规则」设为「保留小数」，或改用下面的目标比例整尺寸。';
    $('#rNote').textContent = note;
    $('#keepHint').textContent = state.keepW ? '当前以宽度为准反推高度' : '当前以高度为准反推宽度';
    last = '[等比例缩放结果]\n  原尺寸：' + f(state.ow, 2) + ' × ' + f(state.oh, 2) + ' px\n  新尺寸（精确）：' + f(w, 4) + ' × ' + f(h, 4) + ' px\n  推荐新尺寸（取整后）：' + rw + ' × ' + rh + ' px\n  缩放比例：' + f(state.pct, 3) + '%\n  宽高比：' + ratioText(state.ow, state.oh) + '（新：' + ratioText(rw, rh) + '）\n  面积变化：' + f(area, 2) + '%（' + (area >= 100 ? '+' : '') + f(area - 100, 2) + '%）\n  模式：' + lockNote + (note ? '\n  注意：' + note : '');
    // 最大框
    var mw = Math.max(1, nv($('#maxW'), 512)), mh = Math.max(1, nv($('#maxH'), 512));
    var sc = Math.min(mw / state.ow, mh / state.oh);
    var fw = roundDim(state.ow * sc), fh = roundDim(state.oh * sc);
    var outMax = '[塞进 ' + mw + ' × ' + mh + ' 最大框]\n  缩放比例 = ' + f(sc * 100, 3) + '%\n  等比尺寸 = ' + fw + ' × ' + fh + ' px（留白 ' + f(mw - fw, 1) + ' × ' + f(mh - fh, 1) + ' px）';
    $('#outMax').textContent = outMax;
    // 目标比例裁剪 / 黑边
    var asp = aspectVal(), tar = asp.w / asp.h, cur = state.ow / state.oh;
    var fitOut;
    if (state.fitMode === 'crop') {
      var cw = state.ow, ch = state.oh;
      if (cur > tar) cw = state.oh * tar; else ch = state.ow / tar;
      fitOut = '[裁剪填满 · ' + asp.text + ']\n  从原图裁出：' + f(cw, 1) + ' × ' + f(ch, 1) + ' px\n  裁掉：左右 ' + f((state.ow - cw) / 2, 1) + ' px，上下 ' + f((state.oh - ch) / 2, 1) + ' px\n  说明：画面铺满目标比例，超出部分被裁掉。';
    } else {
      var fw2 = state.ow, fh2 = state.oh;
      if (cur > tar) fh2 = state.ow / tar; else fw2 = state.oh * tar;
      fitOut = '[加黑边 · ' + asp.text + ']\n  内容区：' + f(state.ow, 1) + ' × ' + f(state.oh, 1) + ' px\n  画布：' + f(fw2, 1) + ' × ' + f(fh2, 1) + ' px\n  黑边：左右 ' + f((fw2 - state.ow) / 2, 1) + ' px，上下 ' + f((fh2 - state.oh) / 2, 1) + ' px';
    }
    $('#outFit').textContent = fitOut;
    last += '\n' + outMax + '\n' + fitOut;
    if ($('#roundTo').value === '0' && state.lock) $('#out').classList.remove('err');
    else $('#out').classList.toggle('err', drift > 0.5 && state.lock);
    $('#out').textContent = last;
    renderTable();
    drawImgCompare(rw, rh);
  }
  function renderTable() {
    var pcts = String($('#tblPcts').value || '').split(/[,，\s]+/).map(parseFloat).filter(function (x) { return isFinite(x) && x > 0; });
    if (!pcts.length) pcts = [25, 50, 75, 100, 125, 150, 200, 300];
    var h = '<thead><tr><th>缩放比例</th><th class="num">新宽</th><th class="num">新高</th><th class="num">面积变化</th></tr></thead><tbody>';
    pcts.forEach(function (p) {
      var w = state.ow * p / 100, hh = state.oh * p / 100;
      var area = p * p / 100 - 100;
      var on = Math.abs(p - state.pct) < 1e-6;
      h += '<tr data-p="' + p + '" style="cursor:pointer' + (on ? ';background:var(--accent-s)' : '') + '"><td>' + p + '%' + (on ? ' <span class="pill acc">当前</span>' : '') + '</td><td class="num">' + Math.round(w) + ' px</td><td class="num">' + Math.round(hh) + ' px</td><td class="num">' + (area >= 0 ? '+' : '') + f(area, 2) + '%</td></tr>';
    });
    h += '</tbody>';
    $('#tbl').innerHTML = h;
  }
  function drawImgCompare(rw, rh) {
    if (!img) return;
    $('#imgPanel').style.display = '';
    var cv = $('#imgCv'); var w = cv.clientWidth || 560, h = 190, dpr = window.devicePixelRatio || 1;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    var half = w / 2 - 16, maxH = h - 30;
    var s1 = Math.min(half / img.width, maxH / img.height), s2 = Math.min(half / rw, maxH / rh);
    var w1 = img.width * s1, h1 = img.height * s1, w2 = rw * s2, h2 = rh * s2;
    g.drawImage(img, 10 + (half - w1) / 2, 22 + (maxH - h1) / 2, w1, h1);
    g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    g.strokeRect(w / 2 + 8 + (half - w2) / 2, 22 + (maxH - h2) / 2, w2, h2);
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--sub').trim();
    g.font = '11px sans-serif'; g.textAlign = 'left';
    g.fillText('原图 ' + img.width + ' × ' + img.height, 10, 14);
    g.fillText('目标 ' + rw + ' × ' + rh, w / 2 + 8, 14);
    $('#imgInfo').textContent = '左侧为原图，右侧为按目标尺寸缩放的边框预览（仅示意比例，不修改原文件）。';
  }

  root.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'ow' || id === 'oh') {
      readOrig();
      if (state.lock) { if (state.keepW) { state.nh = state.nw * state.oh / state.ow; state.pct = state.nw / state.ow * 100; } else { state.nw = state.nh * state.ow / state.oh; state.pct = state.nh / state.oh * 100; } writeInputs(); }
      else { state.pct = state.nw / state.ow * 100; $('#pct').value = GK.round(state.pct, 3); }
    } else if (id === 'nw') {
      state.nw = Math.max(0, nv($('#nw'), 0)); state.keepW = true; $('#keepW').checked = true;
      if (state.lock) { state.nh = state.nw * state.oh / state.ow; state.pct = state.nw / state.ow * 100; writeInputs('nw'); }
      else { state.pct = state.nw / state.ow * 100; $('#pct').value = GK.round(state.pct, 3); }
    } else if (id === 'nh') {
      state.nh = Math.max(0, nv($('#nh'), 0)); state.keepW = false; $('#keepW').checked = false;
      if (state.lock) { state.nw = state.nh * state.ow / state.oh; state.pct = state.nh / state.oh * 100; writeInputs('nh'); }
      else { state.pct = state.nh / state.oh * 100; $('#pct').value = GK.round(state.pct, 3); }
    } else if (id === 'pct') {
      var p = Math.max(0, nv($('#pct'), 0));
      if (state.lock) applyPct(p, 'pct'); else { state.pct = p; state.nw = state.ow * p / 100; state.nh = state.oh * p / 100; writeInputs('pct'); }
    } else if (id === 'lock') {
      state.lock = $('#lock').checked;
    } else if (id === 'keepW') {
      state.keepW = $('#keepW').checked;
    } else if (id === 'outAspect') {
      $('#aspectCustom').style.display = e.target.value === 'custom' ? '' : 'none';
    }
    recalc();
  });
  $('#fitMode').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-m]'); if (!b) return;
    state.fitMode = b.dataset.m;
    Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
    recalc();
  });
  $('#applyAspect').onclick = function () {
    var asp = aspectVal();
    // 保持面积近似，取能整除目标比例的最小整数倍
    var base = Math.sqrt(state.ow * state.oh / (asp.w * asp.h));
    var mult = Math.max(1, Math.round(base));
    var nw = asp.w * mult, nh = asp.h * mult;
    state.nw = nw; state.nh = nh; state.pct = nw / state.ow * 100;
    writeInputs(); recalc();
    GK.toast('已套用最接近的目标比例整数尺寸 ' + nw + ' × ' + nh);
  };
  $('#pctPresets').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    readOrig(); applyPct(+b.dataset.p); recalc();
  });
  $('#tbl').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-p]'); if (!tr) return;
    readOrig(); applyPct(+tr.dataset.p); recalc();
  });
  $('#imgFile').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0]; if (!file) return;
    var url = URL.createObjectURL(file); var im = new Image();
    im.onload = function () {
      img = im; $('#ow').value = im.width; $('#oh').value = im.height; readOrig();
      if (state.lock) { state.nw = im.width * state.pct / 100; state.nh = im.height * state.pct / 100; writeInputs(); }
      recalc();
    };
    im.onerror = function () { GK.toast('图片读取失败', 'err'); };
    im.src = url;
  });
  $('#cp').onclick = function () { GK.copy(last); };
  $('#swap').onclick = function () {
    state.ow = Math.round(state.nw) || 1; state.oh = Math.round(state.nh) || 1; state.pct = 100; state.nw = state.ow; state.nh = state.oh;
    $('#ow').value = state.ow; $('#oh').value = state.oh; writeInputs(); recalc();
  };
  ctx.onTheme(recalc);
  readOrig(); applyPct(50); recalc();
});