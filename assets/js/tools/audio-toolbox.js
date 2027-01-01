/* 音频工具箱：本地解码 / 波形 / 裁剪 / 静音 / 淡入淡出 / 响度 / 循环点 / 批量导出 WAV */
GK.registerTool('audio-toolbox', function (root, ctx) {
  var files = [], cur = 0, outBuf = null, srcNode = null, actx = null, playing = false;
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-h">音频文件 <small>AUDIO SOURCE · LOCAL ONLY</small><span class="ph-r"><span class="pill" id="aMeta">尚未载入</span></span></div>
    <div class="tpanel-b">
      <div class="rowf" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label class="f" style="flex:0 0 auto;margin:0"><span>选择音频（可多选）</span><input type="file" id="aFiles" accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac" multiple></label>
        <button class="btn sm ghost" id="aTone">生成测试音</button>
        <span style="flex:1"></span>
        <button class="btn sm" id="aPlay">播放试听</button>
        <button class="btn sm primary" id="aExport">导出 WAV</button>
        <button class="btn sm ghost" id="aBatch">批量导出全部</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">
        <span class="mini-label" style="margin:0">重命名模板</span>
        <input type="text" id="aNameTpl" class="mono" value="{name}_{n}" style="width:180px;height:28px" spellcheck="false">
        <span class="hint" style="margin:0">占位符：{name} 原文件名、{n} 序号（01 起）、{ext} 固定 wav。例如 sfx_slash_01.wav</span>
      </div>
      <div class="hint" style="margin-top:8px">全部音频在浏览器本机解码，不上传。支持 MP3 / OGG / WAV / M4A 等浏览器可解码格式，导出统一为 16-bit PCM WAV。</div>
    </div>
  </div>

  <div class="tgrid r" style="margin-top:14px">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">文件列表 <small>FILES</small></div>
        <div class="tpanel-b flush"><div id="aList" style="max-height:190px;overflow:auto"></div></div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">处理参数 <small>PROCESS</small></div>
        <div class="tpanel-b">
          <div class="g2">
            <label class="f"><span>裁剪开始 <em>秒，留空 = 0</em></span><input type="number" id="aStart" min="0" step="0.001" placeholder="0"></label>
            <label class="f"><span>裁剪结束 <em>秒，留空 = 末尾</em></span><input type="number" id="aEnd" min="0" step="0.001" placeholder="末尾"></label>
          </div>
          <div class="g2" style="margin-top:8px">
            <label class="f"><span>淡入 <em>ms</em></span><input type="number" id="aFadeIn" min="0" step="5" value="0"></label>
            <label class="f"><span>淡出 <em>ms</em></span><input type="number" id="aFadeOut" min="0" step="5" value="0"></label>
          </div>
          <div class="rowf" style="margin-top:8px">
            <label class="chk" style="margin:0"><input type="checkbox" id="aAutoSilence"> 自动去掉头尾静音</label>
            <label class="f" style="max-width:130px"><span>静音阈值 <em>dBFS</em></span><input type="number" id="aSilDb" step="1" value="-45"></label>
          </div>
          <div class="rowf" style="margin-top:8px">
            <label class="chk" style="margin:0"><input type="checkbox" id="aNorm" checked> 统一响度</label>
            <label class="f" style="max-width:130px"><span>目标峰值 <em>dBFS</em></span><input type="number" id="aTargetDb" step="0.5" value="-1"></label>
          </div>
          <div class="rowf" style="margin-top:10px">
            <button class="btn sm" id="aApply">刷新分析</button>
            <button class="btn sm ghost" id="aLoop">估算循环点</button>
            <button class="btn sm ghost" id="aReset">恢复默认</button>
          </div>
          <div class="out" id="aLoopOut" style="margin-top:10px;min-height:46px">循环点估算：载入一段 BGM 后点击“估算循环点”，会在后半段寻找与开头波形最接近的循环结束位置。</div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">波形与裁剪区间 <small>WAVEFORM</small><span class="ph-r"><span class="pill acc" id="aStat">—</span></span></div>
        <div class="tpanel-b">
          <div id="aWaveWrap" style="background:var(--field);border:1px solid var(--line);border-radius:6px;overflow:hidden"><canvas id="aWave" style="display:block;width:100%;height:170px"></canvas></div>
          <div class="stat-row" style="margin-top:10px">
            <div class="stat"><b id="aStDur">—</b><span>原时长 / 采样率</span></div>
            <div class="stat"><b id="aStOut">—</b><span>输出时长 / 声道</span></div>
            <div class="stat"><b id="aStPeak">—</b><span>峰值 / RMS（处理后）</span></div>
            <div class="stat"><b id="aStSize">—</b><span>WAV 体积</span></div>
            <div class="stat"><b id="aStPitch">—</b><span>估算音高（主频）</span></div>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">文件结构信息 <small>DETAILS</small></div>
        <div class="tpanel-b"><div class="out" id="aDetails" style="min-height:54px">尚未载入音频。可以点击“生成测试音”，或选择本机音频文件。</div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  function fmtT(s) { return (s || 0).toFixed(3) + ' s'; }
  function db(v) { return v <= 0 ? -120 : 20 * Math.log10(v); }
  function getActx() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume().catch(function () {});
    return actx;
  }
  function stopPlay() {
    if (srcNode) { try { srcNode.stop(); } catch (e) {} srcNode.disconnect(); srcNode = null; }
    playing = false; $('#aPlay').textContent = '播放试听';
  }
  function addBuffer(name, buf) {
    files.push({ name: name, buf: buf });
    cur = files.length - 1;
    renderList(); refresh();
  }
  function renderList() {
    if (!files.length) { $('#aList').innerHTML = '<div style="padding:12px;color:var(--dim);font-size:12px">还没有文件</div>'; return; }
    var h = '';
    files.forEach(function (f, i) {
      h += '<div data-i="' + i + '" style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid var(--line);cursor:pointer;background:' + (i === cur ? 'var(--accent-s)' : 'transparent') + '">' +
        '<b style="font-size:11px;color:var(--dim);width:18px">' + (i + 1) + '</b>' +
        '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">' + GK.esc(f.name) + '</span>' +
        '<span class="pill">' + f.buf.duration.toFixed(2) + 's</span>' +
        '<button class="btn sm ghost" data-del="' + i + '" title="移除">×</button></div>';
    });
    $('#aList').innerHTML = h;
    $('#aList').querySelectorAll('[data-i]').forEach(function (el) {
      el.onclick = function (e) { if (e.target.closest('[data-del]')) return; cur = +el.dataset.i; stopPlay(); renderList(); refresh(); };
    });
    $('#aList').querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () { stopPlay(); files.splice(+b.dataset.del, 1); if (cur >= files.length) cur = files.length - 1; renderList(); refresh(); };
    });
  }
  function decodeFile(file) {
    return GK.readFile(file, 'buffer').then(function (ab) {
      return new Promise(function (res, rej) {
        var a = getActx();
        var p = a.decodeAudioData(ab.slice(0), function (b) { res(b); }, function (e) { rej(e || new Error('解码失败')); });
        if (p && p.catch) p.catch(rej);
      });
    });
  }
  function loadFiles(list) {
    var arr = Array.prototype.slice.call(list || []);
    if (!arr.length) return;
    var ok = 0, bad = [];
    arr.reduce(function (p, f) {
      return p.then(function () {
        return decodeFile(f).then(function (buf) { addBuffer(f.name, buf); ok++; }, function () { bad.push(f.name); });
      });
    }, Promise.resolve()).then(function () {
      if (bad.length) GK.toast('有 ' + bad.length + ' 个文件解码失败：' + bad[0], 'err');
      if (ok) GK.toast('已载入 ' + ok + ' 个音频');
    });
  }
  function makeTone() {
    var sr = 44100, sec = 1.4, buf = getActx().createBuffer(1, Math.floor(sr * sec), sr);
    var d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) {
      var t = i / sr;
      if (t < 0.15 || t > sec - 0.15) { d[i] = 0; continue; }
      var env = Math.min(1, (t - 0.15) / 0.02) * Math.min(1, (sec - 0.15 - t) / 0.08);
      d[i] = Math.sin(2 * Math.PI * 440 * t) * 0.25 * env + Math.sin(2 * Math.PI * 880 * t) * 0.08 * env;
    }
    addBuffer('test-tone-440.wav', buf);
  }
  function findSilenceRange(buf, thresholdDb) {
    var th = Math.pow(10, thresholdDb / 20), sr = buf.sampleRate, len = buf.length;
    var ch = buf.numberOfChannels, data = [];
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    var win = Math.max(1, Math.floor(sr * 0.004)), s = -1, e = -1;
    for (var p = 0; p < len; p += win) {
      var mx = 0, end = Math.min(len, p + win);
      for (var i = p; i < end; i++) { var v = 0; for (var k = 0; k < ch; k++) v += Math.abs(data[k][i]); v /= ch; if (v > mx) mx = v; }
      if (mx > th) { if (s < 0) s = p; e = end; }
    }
    if (s < 0) return [0, len];
    return [s, Math.min(len, e + Math.floor(sr * 0.01))];
  }
  function process(buf) {
    var sr = buf.sampleRate, a = $('#aStart').value === '' ? null : parseFloat($('#aStart').value);
    var b = $('#aEnd').value === '' ? null : parseFloat($('#aEnd').value);
    var s0 = 0, s1 = buf.length;
    if ($('#aAutoSilence').checked) { var r = findSilenceRange(buf, parseFloat($('#aSilDb').value) || -45); s0 = r[0]; s1 = r[1]; }
    if (a != null && isFinite(a)) s0 = Math.max(0, Math.floor(a * sr));
    if (b != null && isFinite(b)) s1 = Math.min(buf.length, Math.floor(b * sr));
    if (s1 <= s0 + 1) { s0 = 0; s1 = buf.length; }
    var len = s1 - s0, ch = buf.numberOfChannels;
    var out = getActx().createBuffer(ch, len, sr), peak = 0, sum = 0;
    var fi = Math.max(0, Math.floor((parseFloat($('#aFadeIn').value) || 0) / 1000 * sr));
    var fo = Math.max(0, Math.floor((parseFloat($('#aFadeOut').value) || 0) / 1000 * sr));
    for (var c = 0; c < ch; c++) {
      var src = buf.getChannelData(c), dst = out.getChannelData(c);
      for (var i = 0; i < len; i++) {
        var v = src[s0 + i];
        if (fi && i < fi) v *= i / fi;
        if (fo && i > len - fo) v *= Math.max(0, (len - i) / fo);
        dst[i] = v;
      }
    }
    if ($('#aNorm').checked) {
      for (var c2 = 0; c2 < ch; c2++) { var dd = out.getChannelData(c2); for (var j = 0; j < len; j++) { var av = Math.abs(dd[j]); if (av > peak) peak = av; } }
      if (peak > 1e-8) {
        var tg = Math.pow(10, (parseFloat($('#aTargetDb').value) || -1) / 20), g = tg / peak;
        for (var c3 = 0; c3 < ch; c3++) { var d3 = out.getChannelData(c3); for (var j2 = 0; j2 < len; j2++) d3[j2] *= g; }
      }
    }
    for (var c4 = 0; c4 < ch; c4++) { var d4 = out.getChannelData(c4); for (var j3 = 0; j3 < len; j3++) { var v2 = d4[j3]; if (Math.abs(v2) > peak) peak = Math.abs(v2); sum += v2 * v2; } }
    var rms = Math.sqrt(sum / Math.max(1, len * ch));
    return { buf: out, s0: s0, s1: s1, peak: peak, rms: rms };
  }
  function wavBytes(buf) {
    var ch = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length, bytes = 44 + len * ch * 2;
    var ab = new ArrayBuffer(bytes), dv = new DataView(ab);
    function str(o, s) { for (var i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); dv.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
    str(36, 'data'); dv.setUint32(40, len * ch * 2, true);
    var off = 44, data = [];
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) {
      for (var c2 = 0; c2 < ch; c2++) {
        var v = Math.max(-1, Math.min(1, data[c2][i]));
        dv.setInt16(off, v < 0 ? v * 32768 : v * 32767, true); off += 2;
      }
    }
    return new Uint8Array(ab);
  }
  var waveData = null;
  function noteOf(freq) {
    var midi = 69 + 12 * Math.log2(freq / 440), names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    var nearest = Math.round(midi), cents = Math.round((midi - nearest) * 100);
    return names[((nearest % 12) + 12) % 12] + (Math.floor(nearest / 12) - 1) + (Math.abs(cents) >= 3 ? ' ' + (cents > 0 ? '+' : '') + cents + '¢' : '');
  }
  function estimatePitch(buf) {
    var sr = buf.sampleRate, len = buf.length, ch = buf.numberOfChannels;
    if (len < 256 || sr < 4000) return null;
    var chs = []; for (var c = 0; c < ch; c++) chs.push(buf.getChannelData(c));
    var mono = ch === 1 ? function (i) { return chs[0][i]; } : function (i) { var v = 0; for (var k = 0; k < ch; k++) v += chs[k][i]; return v / ch; };
    // 取能量最高的约 90ms 窗口做自相关，避开纯静音段
    var win = Math.min(len, Math.max(1024, Math.round(sr * 0.09))), step = Math.max(256, Math.floor(win / 3));
    var bestStart = 0, bestE = 0, checked = 0;
    for (var s = 0; s + win <= len && checked < 80; s += step, checked++) {
      var e = 0; for (var i = s; i < s + win; i += 2) { var v = mono(i); e += v * v; }
      if (e > bestE) { bestE = e; bestStart = s; }
    }
    if (bestE < 1e-9) return null;
    var x = new Float32Array(win), mean = 0;
    for (var j = 0; j < win; j++) { x[j] = mono(bestStart + j); mean += x[j]; }
    mean /= win; var energy0 = 0;
    for (var k2 = 0; k2 < win; k2++) { x[k2] -= mean; energy0 += x[k2] * x[k2]; }
    if (energy0 < 1e-8) return null;
    var minLag = Math.max(2, Math.floor(sr / 2000)), maxLag = Math.min(win - 8, Math.floor(sr / 45));
    if (maxLag <= minLag + 2) return null;
    var corr = new Float32Array(maxLag + 1), bestLag = -1, bestC = 0;
    for (var lag = minLag; lag <= maxLag; lag++) {
      var sum = 0, e2 = 0;
      for (var j2 = 0; j2 + lag < win; j2++) { var a = x[j2], b = x[j2 + lag]; sum += a * b; e2 += b * b; }
      var cv = e2 > 1e-12 ? sum / Math.sqrt(energy0 * e2) : 0;
      corr[lag] = cv;
      if (cv > bestC) { bestC = cv; bestLag = lag; }
    }
    if (bestC < 0.45 || bestLag < 0) return null;
    // 取第一个接近最高相关的局部峰，避免把高八度当成主频
    var pick = bestLag;
    for (var lg = minLag + 1; lg < bestLag; lg++) {
      if (corr[lg] >= corr[lg - 1] && corr[lg] >= corr[lg + 1] && corr[lg] > 0.85 * bestC) { pick = lg; break; }
    }
    var l0 = Math.max(minLag, pick - 1), l2 = Math.min(maxLag, pick + 1);
    var y0 = corr[l0], y1 = corr[pick], y2 = corr[l2], denom = y0 - 2 * y1 + y2;
    var delta = Math.abs(denom) > 1e-9 ? 0.5 * (y0 - y2) / denom : 0;
    delta = Math.max(-1, Math.min(1, delta));
    var freq = sr / (pick + delta);
    return { freq: freq, conf: bestC, note: noteOf(freq) };
  }
  function refresh() {
    stopPlay();
    if (!files.length || !files[cur]) {
      outBuf = null; waveData = null;
      $('#aMeta').textContent = '尚未载入'; $('#aStat').textContent = '—'; $('#aWaveWrap').style.opacity = '.35';
      ['#aStDur', '#aStOut', '#aStPeak', '#aStSize', '#aStPitch'].forEach(function (s) { $(s).textContent = '—'; });
      $('#aDetails').textContent = '尚未载入音频。可以点击“生成测试音”，或选择本机音频文件。';
      drawWave(); return;
    }
    var f = files[cur], r = process(f.buf); outBuf = r.buf; waveData = r;
    $('#aWaveWrap').style.opacity = '1';
    $('#aMeta').textContent = f.name + ' · ' + f.buf.duration.toFixed(2) + 's';
    $('#aStat').textContent = r.buf.duration.toFixed(3) + ' s';
    $('#aStDur').textContent = f.buf.duration.toFixed(2) + ' s / ' + f.buf.sampleRate + ' Hz';
    $('#aStOut').textContent = r.buf.duration.toFixed(3) + ' s / ' + r.buf.numberOfChannels + ' 声道';
    $('#aStPeak').textContent = db(r.peak).toFixed(1) + ' / ' + db(r.rms).toFixed(1) + ' dBFS';
    $('#aStSize').textContent = GK.bytes(44 + r.buf.length * r.buf.numberOfChannels * 2);
    var pitch = estimatePitch(r.buf);
    $('#aStPitch').textContent = pitch ? pitch.freq.toFixed(1) + ' Hz · ' + pitch.note : '—';
    $('#aDetails').textContent = '文件：' + f.name + ' · 原始 ' + f.buf.numberOfChannels + ' 声道 · ' + f.buf.sampleRate + ' Hz · ' + f.buf.duration.toFixed(3) + ' 秒；' +
      '处理后保留 ' + (r.s1 / f.buf.sampleRate).toFixed(3) + ' ~ ' + (r.s0 / f.buf.sampleRate + r.buf.duration).toFixed(3) + ' 秒，共 ' + r.buf.length + ' 个采样点。' +
      (pitch ? ' 估算主频 ' + pitch.freq.toFixed(1) + ' Hz（' + pitch.note + '，相关度 ' + (pitch.conf * 100).toFixed(0) + '%）。' : ' 未检测到稳定主频（属于噪声、打击音或片段太短）。');
    drawWave();
  }
  function drawWave() {
    var cv = $('#aWave'), wrap = $('#aWaveWrap');
    var W = Math.max(300, wrap.clientWidth || 600), H = 170, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cs = getComputedStyle(root);
    var line = (cs.getPropertyValue('--line') || '#334').trim(), acc = (cs.getPropertyValue('--accent') || '#e80').trim(), sub = (cs.getPropertyValue('--sub') || '#889').trim();
    g.fillStyle = (cs.getPropertyValue('--field') || '#111').trim(); g.fillRect(0, 0, W, H);
    g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, H / 2 + 0.5); g.lineTo(W, H / 2 + 0.5); g.stroke();
    if (!files.length || !files[cur]) {
      g.fillStyle = sub; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText('没有音频 · 选择文件或生成测试音', W / 2, H / 2 - 10); return;
    }
    var buf = files[cur].buf, ch = buf.numberOfChannels, data = [];
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    var len = buf.length, step = Math.max(1, Math.floor(len / W));
    var r = waveData || { s0: 0, s1: len };
    var x0 = r.s0 / len * W, x1 = r.s1 / len * W;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, x0, H); g.fillRect(x1, 0, W - x1, H);
    g.fillStyle = acc;
    for (var px = 0; px < W; px++) {
      var i0 = Math.floor(px / W * len), i1 = Math.min(len, i0 + step), mn = 1, mx = -1;
      for (var i = i0; i < i1; i += Math.max(1, Math.floor(step / 24))) {
        var v = 0; for (var k = 0; k < ch; k++) v += data[k][i]; v /= ch;
        if (v < mn) mn = v; if (v > mx) mx = v;
      }
      if (mx < mn) { mn = 0; mx = 0; }
      var y1 = H / 2 - mx * (H / 2 - 8), y2 = H / 2 - mn * (H / 2 - 8);
      g.fillRect(px, y1, 1, Math.max(1, y2 - y1));
    }
    g.strokeStyle = acc; g.lineWidth = 2;
    g.strokeRect(Math.round(x0) + 1, 2, Math.max(2, Math.round(x1 - x0) - 2), H - 4);
    g.fillStyle = sub; g.font = '10px monospace'; g.textAlign = 'left'; g.fillText('0.000s', 6, 14); g.textAlign = 'right'; g.fillText(buf.duration.toFixed(3) + 's', W - 6, 14);
  }
  function estimateLoop() {
    if (!outBuf) { GK.toast('请先载入音频', 'err'); return; }
    stopPlay();
    var buf = outBuf, sr = buf.sampleRate, len = buf.length;
    var mono = new Float32Array(len), ch = buf.numberOfChannels;
    for (var c = 0; c < ch; c++) { var d = buf.getChannelData(c); for (var i = 0; i < len; i++) mono[i] += d[i] / ch; }
    var blk = Math.min(2048, Math.floor(len * 0.04)), hop = Math.max(1, Math.floor(len / 500));
    var best = null, lo = Math.floor(len * 0.25), hi = Math.floor(len * 0.95);
    for (var p = lo; p <= hi; p += hop) {
      if (p + blk > len) break;
      var num = 0, da = 0, dbv = 0;
      for (var j = 0; j < blk; j += 2) { var a = mono[j], b = mono[p + j]; num += a * b; da += a * a; dbv += b * b; }
      var corr = num / (Math.sqrt(da * dbv) + 1e-9);
      if (!best || corr > best.corr) best = { p: p, corr: corr };
    }
    if (!best) { $('#aLoopOut').textContent = '音频太短，无法估算循环点。'; return; }
    var sec = (best.p / sr);
    $('#aLoopOut').innerHTML = '<b>循环结束点：' + sec.toFixed(3) + ' s</b>（第 ' + best.p + ' 个采样，相关性 ' + (best.corr * 100).toFixed(1) + '%）<br>' +
      '<span class="hint" style="margin:0">从 0.000 s 播到 ' + sec.toFixed(3) + ' s 后回到 0，接缝与原音频重合度最高；可把结束秒数填入“裁剪结束”并勾选淡出 5~15 ms 试听。</span>';
  }
  function fileName(idx) {
    var tpl = $('#aNameTpl').value || '{name}_{n}';
    var f = files[idx], base = GK.baseName(f.name);
    return tpl.replace(/\{name\}/g, base).replace(/\{n\}/g, String(idx + 1).padStart(2, '0')).replace(/\{ext\}/g, 'wav').replace(/[\\/:*?"<>|]/g, '_') + (/\.wav$/i.test(tpl) ? '' : '.wav');
  }
  function exportOne(idx) {
    var r = process(files[idx].buf), bytes = wavBytes(r.buf);
    GK.download(fileName(idx), new Blob([bytes], { type: 'audio/wav' }), 'audio/wav');
    return r;
  }
  // 事件
  $('#aFiles').onchange = function () { loadFiles(this.files); this.value = ''; };
  $('#aTone').onclick = makeTone;
  $('#aApply').onclick = refresh;
  ['#aStart', '#aEnd', '#aFadeIn', '#aFadeOut', '#aSilDb', '#aTargetDb'].forEach(function (s) { $(s).addEventListener('input', GK.debounce(function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); refresh(); }, 180)); });
  $('#aAutoSilence').addEventListener('change', function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); refresh(); });
  $('#aNorm').addEventListener('change', function () { if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); refresh(); });
  $('#aLoop').onclick = estimateLoop;
  $('#aReset').onclick = function () {
    $('#aStart').value = ''; $('#aEnd').value = ''; $('#aFadeIn').value = '0'; $('#aFadeOut').value = '0';
    $('#aAutoSilence').checked = false; $('#aSilDb').value = '-45'; $('#aNorm').checked = true; $('#aTargetDb').value = '-1';
    $('#aNameTpl').value = '{name}_{n}'; refresh(); if (typeof ctx.touchState === 'function') ctx.touchState();
  };
  $('#aPlay').onclick = function () {
    if (!outBuf) return;
    if (playing) { stopPlay(); return; }
    var a = getActx(); stopPlay();
    srcNode = a.createBufferSource(); srcNode.buffer = outBuf; srcNode.connect(a.destination);
    srcNode.onended = function () { playing = false; $('#aPlay').textContent = '播放试听'; };
    srcNode.start(); playing = true; $('#aPlay').textContent = '停止播放';
  };
  $('#aExport').onclick = function () {
    if (!files.length || !files[cur]) { GK.toast('请先载入音频', 'err'); return; }
    exportOne(cur); GK.toast('已导出 ' + fileName(cur));
  };
  $('#aBatch').onclick = function () {
    if (!files.length) { GK.toast('请先载入音频', 'err'); return; }
    files.forEach(function (_, i) { setTimeout(function () { exportOne(i); }, i * 180); });
    GK.toast('开始批量导出 ' + files.length + ' 个 WAV');
  };
  drawWave();
  ctx.onTheme(function () { drawWave(); });
  ctx.onCleanup(function () { stopPlay(); if (actx) { try { actx.close(); } catch (e) {} actx = null; } });
  window.addEventListener('resize', GK.debounce(drawWave, 120));
  ctx.onCleanup(function () { window.removeEventListener('resize', drawWave); });
  ctx.registerState({
    get: function () { return { cur: cur }; },
    set: function (st) { if (st && typeof st.cur === 'number') cur = st.cur; }
  });
});