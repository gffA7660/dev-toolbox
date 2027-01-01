/* Base64 编解码 v2：自动剥 data URL 前缀、图片预览、UTF-8/GBK/UTF-16 解码、Hex 查看、文件分块流式编码与 Blob 还原 */
GK.registerTool('base64', function (root, ctx) {
  root.innerHTML = `
  <div class="tpanel">
    <div class="tpanel-b tight" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button class="btn primary" id="enc">编码 →</button>
      <button class="btn" id="dec">← 解码</button>
      <span style="width:1px;height:20px;background:var(--line);margin:0 2px"></span>
      <label class="chk"><input type="checkbox" id="urlSafe"> URL 安全模式（- _ 且去末尾 =）</label>
      <label class="chk"><input type="checkbox" id="wrap"> 每 76 字符换行</label>
      <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">解码编码</span><select id="charset" style="width:128px;height:28px;padding:2px 6px"><option value="auto">自动（UTF-8 → GBK）</option><option value="utf-8">UTF-8</option><option value="utf-16le">UTF-16 LE</option><option value="utf-16be">UTF-16 BE</option><option value="gbk">GBK / GB18030</option><option value="latin1">Latin-1（单字节）</option></select></label>
      <span style="flex:1"></span>
      <button class="btn sm ghost" id="sample">载入示例</button>
      <button class="btn sm ghost" id="clear">清空</button>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">原文（文本 UTF-8）<small>PLAIN TEXT</small><span class="ph-r"><span class="pill" id="metaP">0 字符 · 0 B</span><button class="btn sm ghost" id="cpP">复制</button></span></div>
      <div class="tpanel-b"><textarea id="plain" class="code" style="min-height:180px" spellcheck="false" placeholder="输入要编码的文本…"></textarea></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">Base64 <small>ENCODED · 支持 data:image/...;base64, 前缀</small><span class="ph-r"><span class="pill" id="metaB">0 字符</span><button class="btn sm ghost" id="cpB">复制</button></span></div>
      <div class="tpanel-b">
        <textarea id="b64" class="code" style="min-height:180px" spellcheck="false" placeholder="输入 Base64 或完整 data:image/png;base64,... 会自动解码…"></textarea>
        <div id="decPrev" style="margin-top:10px"></div>
      </div>
    </div>
  </div>
  <div class="tnote" id="msg" style="margin-top:12px">在左侧输入文本会自动编码；在右侧粘贴 Base64 / Data URL 会自动解码并尝试预览文本、图片与 Hex。</div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">解码结果 Hex 查看 <small id="hexRange">HEX VIEW · 每页 4096 字节</small><span class="ph-r"><button class="btn xs ghost" id="hexPrev" title="上一页（4096 字节）">上一页</button><input type="number" id="hexOff" min="0" step="1" value="0" title="起始偏移（字节），可直接输入任意位置" style="width:78px;height:24px;padding:1px 4px"><button class="btn xs ghost" id="hexNext" title="下一页（4096 字节）">下一页</button><span class="pill" id="hexPill">0 B</span><button class="btn xs ghost" id="cpHex">复制当前页 Hex</button></span></div>
      <div class="tpanel-b"><pre id="hexOut" class="code" style="margin:0;min-height:100px;max-height:180px;overflow:auto;font-family:var(--mono);font-size:11px;white-space:pre">解码后在这里显示十六进制与 ASCII…</pre></div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">文件 ↔ Base64 <small>FILE / DATA URL · 分块编码</small><span class="ph-r"><span class="pill" id="fileMeta">仅本地读取</span></span></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="flex:none"><span>选择文件（图片 / 配置 / 任意资源）</span><input type="file" id="file" style="padding:4px"></label>
          <button class="btn" id="cpFile">复制文件 Base64</button>
          <button class="btn" id="cpUrl">复制 Data URL</button>
          <span style="flex:1"></span>
          <label class="f" style="max-width:180px"><span>还原文件名</span><input type="text" id="fname" value="decoded.bin"></label>
          <button class="btn" id="dlFile">把右侧 Base64 下载为文件</button>
        </div>
        <div style="height:5px;background:var(--field);border-radius:3px;overflow:hidden;margin-top:8px"><div id="progBar" style="height:100%;width:0;background:var(--accent);transition:width .1s"></div></div>
        <div class="out" id="fileOut" style="margin-top:8px;max-height:90px;overflow:auto;word-break:break-all">尚未选择文件。文件只在浏览器本地读取，不会上传到任何服务器；大文件按 3 MB 分块编码，避免一次性创建超大二进制字符串。</div>
        <div id="imgPrev" style="margin-top:8px"></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var fileB64 = '', fileUrl = '', lastBytes = null, lastMime = '', decUrl = '';
  function setMsg(t, type) { var el = $('#msg'); el.className = 'tnote' + (type ? ' ' + type : ''); el.innerHTML = t; }
  function bytesOf(str) { return new TextEncoder().encode(str).length; }
  function meta() { var p = $('#plain').value, b = $('#b64').value; $('#metaP').textContent = p.length + ' 字符 · ' + bytesOf(p) + ' B'; $('#metaB').textContent = b.replace(/\s/g, '').length + ' 字符'; }
  function b64Encode(str) { var a = new TextEncoder().encode(str), bin = '', CH = 0x8000; for (var i = 0; i < a.length; i += CH) bin += String.fromCharCode.apply(null, a.subarray(i, i + CH)); return btoa(bin); }
  function stripDataUrl(s) {
    s = String(s || '').trim();
    var m = /^data:([^;,]*)(;[^,]*)?,([\s\S]*)$/i.exec(s);
    if (!m) return { b64: s, mime: '' };
    var metaPart = m[2] || '', data = m[3];
    if (!/;base64/i.test(metaPart)) { try { data = unescape(encodeURIComponent(decodeURIComponent(data))); } catch (e) { } }
    return { b64: data, mime: m[1] || '' };
  }
  function bytesToBase64(a) { var bin = '', CH = 0x8000; for (var i = 0; i < a.length; i += CH) bin += String.fromCharCode.apply(null, a.subarray(i, i + CH)); return btoa(bin); }
  function base64ToBytes(raw) {
    var s = String(raw || '').replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('包含非 Base64 字符');
    var bin = atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a;
  }
  function detectMime(a) {
    if (a.length >= 8 && a[0] === 0x89 && a[1] === 0x50 && a[2] === 0x4E && a[3] === 0x47) return 'image/png';
    if (a.length >= 3 && a[0] === 0xFF && a[1] === 0xD8 && a[2] === 0xFF) return 'image/jpeg';
    if (a.length >= 6 && a[0] === 0x47 && a[1] === 0x49 && a[2] === 0x46) return 'image/gif';
    if (a.length >= 12 && a[0] === 0x52 && a[1] === 0x49 && a[2] === 0x46 && a[3] === 0x46 && a[8] === 0x57 && a[9] === 0x45 && a[10] === 0x42 && a[11] === 0x50) return 'image/webp';
    if (a.length >= 2 && a[0] === 0x42 && a[1] === 0x4D) return 'image/bmp';
    if (a.length >= 4 && a[0] === 0x00 && a[1] === 0x00 && a[2] === 0x01 && a[3] === 0x00) return 'image/x-icon';
    var head = ''; try { head = new TextDecoder('utf-8').decode(a.subarray(0, 300)).trim().toLowerCase(); } catch (e) { }
    if (head.indexOf('<svg') >= 0) return 'image/svg+xml';
    return '';
  }
  function decodeTextBytes(a, charset) {
    if (!a.length) return { text: '', enc: charset, mime: '' };
    var mime = detectMime(a);
    if (charset === 'auto') {
      if (a.length >= 2 && a[0] === 0xFF && a[1] === 0xFE) { try { return { text: new TextDecoder('utf-16le').decode(a.subarray(2)), enc: 'UTF-16 LE', mime: mime }; } catch (e) { } }
      if (a.length >= 2 && a[0] === 0xFE && a[1] === 0xFF) { try { return { text: new TextDecoder('utf-16be').decode(a.subarray(2)), enc: 'UTF-16 BE', mime: mime }; } catch (e) { } }
      try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(a), enc: 'UTF-8', mime: mime }; } catch (e) { }
      try { return { text: new TextDecoder('gbk').decode(a), enc: 'GBK（UTF-8 不合法，已自动回退）', mime: mime }; } catch (e2) { }
      return { text: new TextDecoder('latin1').decode(a), enc: 'Latin-1（二进制）', mime: mime, binary: true };
    }
    try { var dec = new TextDecoder(charset === 'gbk' ? 'gb18030' : charset); return { text: dec.decode(a), enc: charset.toUpperCase(), mime: mime }; }
    catch (e) { try { return { text: new TextDecoder('utf-8').decode(a), enc: 'UTF-8（指定编码不可用）', mime: mime }; } catch (e2) { return { text: '', enc: charset, mime: mime, fail: true }; } }
  }
  var HEX_PAGE = 4096, hexStart = 0;
  function hexDump(a, start) {
    if (!a || !a.length) return '';
    var lim = Math.min(a.length, start + HEX_PAGE), lines = [];
    for (var i = start; i < lim; i += 16) {
      var hex = [], asc = '';
      for (var j = 0; j < 16; j++) {
        if (i + j < lim) { var b = a[i + j]; hex.push((b < 16 ? '0' : '') + b.toString(16)); asc += b >= 32 && b < 127 ? String.fromCharCode(b) : '.'; }
        else hex.push('  ');
      }
      lines.push((i < 0x10000 ? ('000' + i.toString(16)).slice(-4) : i.toString(16)) + '  ' + hex.slice(0, 8).join(' ') + '  ' + hex.slice(8).join(' ') + '  |' + asc + '|');
    }
    return lines.join('\n');
  }
  function renderHex() {
    var a = lastBytes, len = a ? a.length : 0;
    if (!len) {
      hexStart = 0; $('#hexOff').value = 0; $('#hexRange').textContent = 'HEX VIEW · 无数据';
      $('#hexPill').textContent = '0 B'; $('#hexOut').textContent = '解码后在这里显示十六进制与 ASCII…';
      $('#hexPrev').disabled = true; $('#hexNext').disabled = true; return;
    }
    hexStart = Math.max(0, Math.min(len - 1, Math.floor(hexStart) || 0));
    var end = Math.min(len, hexStart + HEX_PAGE);
    $('#hexOff').value = hexStart;
    $('#hexRange').textContent = 'HEX VIEW · 第 ' + (hexStart + 1) + '–' + end + ' 字节 / 共 ' + len + ' 字节';
    $('#hexPill').textContent = len + ' B';
    $('#hexOut').textContent = hexDump(a, hexStart);
    $('#hexPrev').disabled = hexStart <= 0; $('#hexNext').disabled = end >= len;
  }
  function showHex(a) { lastBytes = a; hexStart = 0; renderHex(); }

  function encodeNow() {
    var p = $('#plain').value;
    if (!p) { $('#b64').value = ''; meta(); return; }
    var out = b64Encode(p);
    if ($('#urlSafe').checked) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if ($('#wrap').checked && !$('#urlSafe').checked) out = out.replace(/(.{76})/g, '$1\n').trim();
    $('#b64').value = out; meta();
    setMsg('已编码：原文 ' + bytesOf(p) + ' 字节（UTF-8） → Base64 ' + out.replace(/\s/g, '').length + ' 字符' + ($('#urlSafe').checked ? ' · URL 安全模式' : ''), 'ok');
  }
  function decodeNow(silent) {
    var raw = $('#b64').value.trim();
    if (!raw) { $('#plain').value = ''; $('#decPrev').innerHTML = ''; showHex(null); meta(); if (!silent) setMsg('右侧 Base64 为空，没有可解码的内容。', 'err'); return; }
    var stripped = stripDataUrl(raw), body = stripped.b64.trim();
    // 允许用户粘贴带引号或换行的内容
    if (!body) { if (!silent) setMsg('Data URL 中没有 Base64 数据部分。', 'err'); return; }
    var a;
    try { a = base64ToBytes(body); } catch (e) { if (!silent) setMsg('解码失败：输入不是合法的 Base64 文本（' + e.message + '）。', 'err'); showHex(null); return; }
    var res = decodeTextBytes(a, $('#charset').value), txt = res.text;
    $('#plain').value = txt; showHex(a); meta();
    var mime = stripped.mime || res.mime;
    // 预览
    if (decUrl) { try { URL.revokeObjectURL(decUrl); } catch (e) { } decUrl = ''; }
    var isImage = mime.indexOf('image/') === 0 || res.mime.indexOf('image/') === 0;
    var prev = $('#decPrev');
    if (isImage || (txt.trim()[0] === '<' && /<svg[\s>]/i.test(txt.slice(0, 400)))) {
      var mt = mime || res.mime || 'image/png';
      if (txt.trim()[0] === '<' && /<svg[\s>]/i.test(txt.slice(0, 400)) && !res.mime) mt = 'image/svg+xml';
      var blob = new Blob([a], { type: mt }); decUrl = URL.createObjectURL(blob);
      prev.innerHTML = '<div class="hint" style="margin-bottom:4px">图片预览 · ' + GK.esc(mt) + ' · ' + GK.bytes(a.length) + '</div><img alt="Base64 图片预览" src="' + decUrl + '" style="max-height:180px;max-width:100%;border:1px solid var(--line);border-radius:5px;background:var(--checker,var(--field2))">';
    } else prev.innerHTML = '';
    if (res.binary) setMsg('已按二进制解码（未识别为可读文本），右侧可预览图片、查看 Hex 或下载文件。', 'warn');
    else setMsg('已解码：Base64 ' + body.replace(/\s/g, '').length + ' 字符 → ' + GK.bytes(a.length) + ' 字节 · 文本编码 ' + GK.esc(res.enc) + (stripped.mime ? ' · Data URL 类型 ' + GK.esc(stripped.mime) : '') + (lastBytes && lastBytes.length > 4096 ? ' · Hex 可翻页查看全部 ' + lastBytes.length + ' 字节' : ''), 'ok');
  }
  $('#enc').onclick = encodeNow;
  $('#dec').onclick = function () { decodeNow(false); };
  $('#plain').addEventListener('input', encodeNow);
  $('#b64').addEventListener('input', function () { decodeNow(true); });
  $('#charset').addEventListener('change', function () { decodeNow(false); });
  $('#urlSafe').addEventListener('change', encodeNow);
  $('#wrap').addEventListener('change', encodeNow);
  $('#sample').onclick = function () {
    $('#plain').value = '{"id":"potion_hp_01","name":"小生命药水","desc":"恢复 50 点生命值"}';
    $('#urlSafe').checked = false; $('#wrap').checked = false; encodeNow();
  };
  $('#clear').onclick = function () { $('#plain').value = ''; $('#b64').value = ''; $('#decPrev').innerHTML = ''; showHex(null); meta(); setMsg('已清空。'); };
  $('#cpP').onclick = function () { if (!$('#plain').value) { GK.toast('原文为空', 'err'); return; } GK.copy($('#plain').value); };
  $('#cpB').onclick = function () { if (!$('#b64').value) { GK.toast('Base64 为空', 'err'); return; } GK.copy($('#b64').value); };
  $('#cpHex').onclick = function () { if (!lastBytes || !lastBytes.length) { GK.toast('没有 Hex 内容', 'err'); return; } GK.copy($('#hexOut').textContent); };
  $('#hexOff').addEventListener('change', function () { if (!lastBytes || !lastBytes.length) { this.value = 0; return; } var v = parseInt(this.value, 10); if (!isFinite(v)) v = 0; hexStart = Math.max(0, Math.min(lastBytes.length - 1, v)); renderHex(); });
  $('#hexPrev').onclick = function () { if (!lastBytes || !lastBytes.length) return; hexStart = Math.max(0, (Math.ceil(hexStart / HEX_PAGE) * HEX_PAGE) - HEX_PAGE); if (hexStart >= lastBytes.length) hexStart = Math.max(0, Math.floor((lastBytes.length - 1) / HEX_PAGE) * HEX_PAGE); renderHex(); };
  $('#hexNext').onclick = function () { if (!lastBytes || !lastBytes.length) return; hexStart = Math.floor(hexStart / HEX_PAGE) * HEX_PAGE + HEX_PAGE; renderHex(); };

  // ---------- 文件分块编码 ----------
  function encodeFileChunked(f) {
    return new Promise(function (resolve, reject) {
      var CHUNK = 3 * 1024 * 1024, parts = [], offset = 0, carry = new Uint8Array(0), total = f.size || 1;
      function next() {
        if (offset >= f.size) {
          if (carry.length) parts.push(bytesToBase64(carry));
          var b64 = parts.join(''); resolve({ b64: b64, url: 'data:' + (f.type || 'application/octet-stream') + ';base64,' + b64 });
          return;
        }
        var slice = f.slice(offset, Math.min(f.size, offset + CHUNK));
        var fr = new FileReader();
        fr.onerror = function () { reject(fr.error || new Error('读取失败')); };
        fr.onload = function () {
          var cur = new Uint8Array(fr.result), merged;
          if (carry.length) { merged = new Uint8Array(carry.length + cur.length); merged.set(carry, 0); merged.set(cur, carry.length); } else merged = cur;
          var usable = merged.length - (merged.length % 3);
          if (usable > 0) {
            var sub = merged.subarray(0, usable);
            // 分块转二进制字符串，避免大数组 apply 栈溢出
            var bin = '', STEP = 0x8000; for (var i = 0; i < sub.length; i += STEP) bin += String.fromCharCode.apply(null, sub.subarray(i, i + STEP));
            parts.push(btoa(bin));
            carry = merged.slice(usable);
          } else carry = merged;
          offset += CHUNK;
          var pct = Math.min(100, Math.round(offset / total * 100));
          $('#progBar').style.width = pct + '%'; $('#fileMeta').textContent = '编码中 ' + pct + '% · ' + f.name;
          setTimeout(next, 0);
        };
        fr.readAsArrayBuffer(slice);
      }
      next();
    });
  }
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    fileB64 = ''; fileUrl = ''; $('#progBar').style.width = '0%'; $('#imgPrev').innerHTML = '';
    $('#fileMeta').textContent = '编码中 0% · ' + f.name;
    encodeFileChunked(f).then(function (r) {
      fileB64 = r.b64; fileUrl = r.url;
      $('#progBar').style.width = '100%';
      $('#fileOut').textContent = '已分块编码完成：' + f.name + '（' + GK.bytes(f.size) + '）→ ' + (f.type || 'application/octet-stream') + '，Base64 ' + fileB64.length.toLocaleString() + ' 字符。可复制 Base64 / Data URL，或把右侧 Base64 下载为文件。';
      $('#fileMeta').textContent = f.name + ' · ' + GK.bytes(f.size) + ' · ' + (f.type || '未知类型');
      $('#fname').value = 'decoded_' + f.name;
      if ((f.type || '').indexOf('image/') === 0) {
        var img = document.createElement('img'); img.src = fileUrl; img.alt = '预览'; img.style.cssText = 'max-height:150px;max-width:100%;border:1px solid var(--line);border-radius:5px;background:var(--checker,var(--field2))';
        $('#imgPrev').appendChild(img);
      }
      setMsg('已读取文件：' + GK.esc(f.name) + '（' + GK.bytes(f.size) + '）→ Data URL 共 ' + fileUrl.length.toLocaleString() + ' 字符（分块编码，未创建超大二进制字符串）。', 'ok');
    }).catch(function (err) { $('#fileMeta').textContent = '读取失败'; GK.toast('读取文件失败：' + (err && err.message ? err.message : '未知错误'), 'err'); });
  });
  $('#cpFile').onclick = function () { if (!fileB64) { GK.toast('请先选择文件', 'err'); return; } GK.copy(fileB64); };
  $('#cpUrl').onclick = function () { if (!fileUrl) { GK.toast('请先选择文件', 'err'); return; } GK.copy(fileUrl); };
  $('#dlFile').onclick = function () {
    var raw = $('#b64').value.trim(); if (!raw) { GK.toast('右侧 Base64 为空', 'err'); return; }
    raw = stripDataUrl(raw).b64;
    try {
      var a = base64ToBytes(raw), name = ($('#fname').value.trim() || 'decoded.bin');
      // 若是图片/文本可自动补扩展名提示
      var mime = detectMime(a);
      if (!/\.[A-Za-z0-9]{1,6}$/.test(name) && name === 'decoded.bin') {
        if (mime === 'image/png') name = 'decoded.png'; else if (mime === 'image/jpeg') name = 'decoded.jpg'; else if (mime === 'image/gif') name = 'decoded.gif'; else if (mime === 'image/webp') name = 'decoded.webp';
      }
      GK.download(name, new Blob([a], { type: mime || 'application/octet-stream' }), mime || 'application/octet-stream');
      GK.toast('已开始下载 ' + GK.bytes(a.length) + (mime ? ' · ' + mime : ''));
    } catch (e) { GK.toast('Base64 无效，无法还原文件', 'err'); }
  };

  encodeNow();
  showHex(null);
});