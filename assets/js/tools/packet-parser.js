/* 封包 / 二进制结构解析：Hex/Base64 + 模板拆分 + CRC32/Adler32 + 模板保存 */
GK.registerTool('packet-parser', function (root, ctx) {
  var $ = function (s) { return root.querySelector(s); };
  var lastParsed = null;
  root.innerHTML = `
  <div class="tgrid r">
    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">封包数据 <small>HEX / BASE64</small><span class="ph-r"><select id="pkFmt" style="height:26px;width:110px"><option value="auto">自动识别</option><option value="hex">Hex</option><option value="b64">Base64</option></select><span class="pill" id="pkPill">—</span></span></div>
        <div class="tpanel-b">
          <textarea id="pkData" class="mono" rows="6" placeholder="粘贴 Hex，例如：01 0A 00 05 48 65 6C 6C 6F 00 00 80 3F 00 00 00 40 11 22 33 44&#10;或 Base64，例如：AQoABUhlbGxvAACAPwAAAEARIjNE" spellcheck="false"></textarea>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">字段模板 <small>每行：字段名:类型</small><span class="ph-r"><button class="btn sm ghost" id="pkDemo">载入示例</button><button class="btn sm ghost" id="pkClear">清空</button></span></div>
        <div class="tpanel-b">
          <textarea id="pkTpl" class="mono" rows="7" placeholder="op:u8&#10;len:u16le&#10;name:str8&#10;x:f32le&#10;y:f32le&#10;tail:bytes:4" spellcheck="false"></textarea>
          <div class="hint" style="margin-top:8px;line-height:1.7">支持类型：u8 / i8 / u16le / u16be / i16le / i16be / u32le / u32be / i32le / i32be / f32le / f32be / f64le / f64be / str8（1 字节长度前缀 + UTF-8 字符串）/ str16le / str16be / cstr（遇到 0 结束）/ bytes:N / skip:N。</div>
          <div class="rowf" style="margin-top:8px;align-items:flex-end">
            <label class="f"><span>已存模板</span><select id="pkSaved"><option value="">（还没有保存）</option></select></label>
            <button class="btn sm" id="pkSave">保存当前模板</button>
            <button class="btn sm ghost" id="pkDel">删除选中</button>
          </div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">校验和 <small>CHECKSUM · 整个数据包</small></div>
        <div class="tpanel-b">
          <div class="stat-row">
            <div class="stat"><b id="pkLen">—</b><span>总字节数</span></div>
            <div class="stat"><b id="pkCrc" class="mono">—</b><span>CRC32</span></div>
            <div class="stat"><b id="pkAdl" class="mono">—</b><span>Adler32</span></div>
            <div class="stat"><b id="pkSum" class="mono">—</b><span>Sum8 / XOR8</span></div>
          </div>
        </div>
      </div>
    </div>

    <div class="tstack">
      <div class="tpanel">
        <div class="tpanel-h">解析结果 <small>FIELDS</small><span class="ph-r"><button class="btn sm ghost" id="pkCopy">复制结果</button><button class="btn sm primary" id="pkDl">导出 JSON</button></span></div>
        <div class="tpanel-b flush">
          <div class="tbl-wrap" style="max-height:440px;border:none;border-radius:0"><table class="tbl"><thead><tr><th>偏移</th><th>字节</th><th>字段</th><th>类型</th><th>值</th><th>原始字节</th></tr></thead><tbody id="pkBody"><tr><td colspan="6" style="color:var(--dim)">粘贴封包数据与模板后自动解析</td></tr></tbody></table></div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">剩余字节与十六进制预览 <small>LEFTOVER · HEX DUMP</small><span class="ph-r"><span class="pill" id="pkLeftPill">—</span></span></div>
        <div class="tpanel-b"><div id="pkDump" class="mono" style="font-size:11px;line-height:1.6;white-space:pre-wrap;word-break:break-all;max-height:170px;overflow:auto;color:var(--sub)">—</div></div>
      </div>
    </div>
  </div>`;

  function fmtHex(v, size) { return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(size * 2, '0'); }
  function decodeInput() {
    var raw = $('#pkData').value.trim(), fmt = $('#pkFmt').value;
    if (!raw) return { bytes: new Uint8Array(0), fmt: fmt };
    if (fmt === 'auto') {
      var clean = raw.replace(/0x/gi, '').replace(/\\x/gi, '').replace(/[\s,;:\-]/g, '');
      fmt = /^[0-9a-fA-F]+$/.test(clean) ? 'hex' : 'b64';
    }
    if (fmt === 'hex') {
      var h = raw.replace(/0x/gi, '').replace(/\\x/gi, '').replace(/[^0-9a-fA-F]/g, '');
      if (h.length % 2) throw new Error('Hex 字符个数为奇数（' + h.length + ' 位），无法按字节解析');
      return { bytes: GK.hexToBytes(h), fmt: 'hex' };
    }
    try { return { bytes: GK.b64ToBytes(raw), fmt: 'base64' }; } catch (e) { throw new Error('Base64 解码失败：' + e.message); }
  }
  var CRC_TABLE = null;
  function crc32(u8) {
    if (!CRC_TABLE) { CRC_TABLE = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = CRC_TABLE[(crc ^ u8[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function adler32(u8) { var a = 1, b = 0; for (var i = 0; i < u8.length; i++) { a = (a + u8[i]) % 65521; b = (b + a) % 65521; } return ((b << 16) | a) >>> 0; }
  var TD = window.TextDecoder ? new TextDecoder('utf-8') : null;
  function decStr(u8) {
    try { return TD ? TD.decode(u8) : decodeURIComponent(escape(String.fromCharCode.apply(null, u8))); } catch (e) { return Array.from(u8).map(function (b) { return String.fromCharCode(b); }).join(''); }
  }
  function parseTemplate(txt) {
    var out = [];
    String(txt || '').split(/\r?\n/).forEach(function (line, i) {
      line = line.trim(); if (!line || line.charAt(0) === '#') return;
      var m = /^(.+?)\s*[:：]\s*([A-Za-z0-9_]+)(?:\s*[:：]\s*(\d+))?$/.exec(line);
      if (!m) { out.push({ err: true, line: i + 1, raw: line }); return; }
      out.push({ name: m[1].trim(), type: m[2].toLowerCase(), n: m[3] ? parseInt(m[3], 10) : null, line: i + 1 });
    });
    return out;
  }
  function parseAll() {
    var dec;
    try { dec = decodeInput(); } catch (e) { $('#pkBody').innerHTML = '<tr><td colspan="6" style="color:#e05d5d">' + GK.esc(e.message) + '</td></tr>'; $('#pkPill').textContent = '解析失败'; return; }
    var u8 = dec.bytes, dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), total = u8.length;
    var tpl = parseTemplate($('#pkTpl').value), pos = 0, rows = [], errs = [], out = [];
    $('#pkLen').textContent = total + ' B';
    if (!total) {
      $('#pkBody').innerHTML = '<tr><td colspan="6" style="color:var(--dim)">粘贴封包数据后自动解析</td></tr>'; $('#pkPill').textContent = '等待数据';
      ['#pkCrc', '#pkAdl', '#pkSum'].forEach(function (s) { $(s).textContent = '—'; }); $('#pkDump').textContent = '—'; $('#pkLeftPill').textContent = '—'; lastParsed = null; return;
    }
    $('#pkCrc').textContent = fmtHex(crc32(u8)); $('#pkAdl').textContent = fmtHex(adler32(u8));
    var sum = 0, xor = 0; for (var i = 0; i < u8.length; i++) { sum = (sum + u8[i]) & 255; xor ^= u8[i]; }
    $('#pkSum').textContent = fmtHex(sum) + ' / ' + fmtHex(xor);
    function need(n, name) { if (pos + n > total) throw { short: true, msg: '字段 ' + name + ' 需要 ' + n + ' 字节，但只剩 ' + (total - pos) + ' 字节' }; }
    function strBytesFrom(start, end) { return u8.subarray(start, end); }
    tpl.forEach(function (f) {
      if (f.err) { errs.push('第 ' + f.line + ' 行模板无法识别：' + f.raw); return; }
      if (f.err) return;
      var start = pos, size = 0, value = '', rawHex = '', t = f.type;
      try {
        if (t === 'u8') { need(1, f.name); var v = dv.getUint8(pos); size = 1; value = v + ' (' + fmtHex(v, 1) + ')'; pos += 1; }
        else if (t === 'i8') { need(1, f.name); var v = dv.getInt8(pos); size = 1; value = String(v); pos += 1; }
        else if (t === 'u16le' || t === 'u16be') { need(2, f.name); var v = dv.getUint16(pos, t === 'u16le'); size = 2; value = v + ' (' + fmtHex(v, 2) + ')'; pos += 2; }
        else if (t === 'i16le' || t === 'i16be') { need(2, f.name); var v = dv.getInt16(pos, t === 'i16le'); size = 2; value = String(v); pos += 2; }
        else if (t === 'u32le' || t === 'u32be') { need(4, f.name); var v = dv.getUint32(pos, t === 'u32le'); size = 4; value = v + ' (' + fmtHex(v, 4) + ')'; pos += 4; }
        else if (t === 'i32le' || t === 'i32be') { need(4, f.name); var v = dv.getInt32(pos, t === 'i32le'); size = 4; value = String(v); pos += 4; }
        else if (t === 'f32le' || t === 'f32be') { need(4, f.name); var v = dv.getFloat32(pos, t === 'f32le'); size = 4; value = String(v); pos += 4; }
        else if (t === 'f64le' || t === 'f64be') { need(8, f.name); var v = dv.getFloat64(pos, t === 'f64le'); size = 8; value = String(v); pos += 8; }
        else if (t === 'str8' || t === 'str16le' || t === 'str16be') {
          var pl = t === 'str8' ? 1 : 2; need(pl, f.name);
          var len = t === 'str8' ? dv.getUint8(pos) : dv.getUint16(pos, t === 'str16le'); pos += pl;
          need(len, f.name); var bytes = u8.subarray(pos, pos + len); size = pl + len; value = JSON.stringify(decStr(bytes)); pos += len;
        } else if (t === 'cstr') {
          var end = pos; while (end < total && u8[end] !== 0) end++;
          need(1, f.name); size = end - pos + 1; value = JSON.stringify(decStr(u8.subarray(pos, end))); pos += size;
        } else if (t === 'bytes' || t === 'skip') {
          var n = f.n == null ? (t === 'skip' ? 1 : 1) : f.n; need(n, f.name); size = n; rawHex = GK.bytesToHex(u8.subarray(pos, pos + n)); value = t === 'skip' ? '（跳过 ' + n + ' 字节）' : rawHex; pos += n;
        } else { errs.push('字段 ' + f.name + ' 的类型 ' + f.type + ' 不支持'); return; }
        if (!rawHex) rawHex = GK.bytesToHex(u8.subarray(start, pos));
        var rec = { offset: start, size: size, name: f.name, type: f.type, value: value, raw: rawHex };
        out.push(rec);
        rows.push('<tr' + (t === 'skip' ? ' style="opacity:.55"' : '') + '><td class="mono">' + fmtHex(start, 2) + '</td><td class="num">' + size + '</td><td><b>' + GK.esc(f.name) + '</b></td><td class="mono" style="font-size:11px">' + f.type + '</td><td class="mono" style="word-break:break-all">' + GK.esc(value) + '</td><td class="mono" style="color:var(--dim);word-break:break-all">' + GK.esc(rawHex) + '</td></tr>');
      } catch (e) {
        if (e && e.short) { errs.push(e.msg); pos = total; return; }
        errs.push('字段 ' + f.name + ' 解析出错：' + (e && e.message ? e.message : String(e)));
      }
    });
    var left = u8.subarray(pos);
    var errHtml = errs.length ? '<tr><td colspan="6" style="color:#e05d5d;background:rgba(224,93,93,.08)">' + errs.map(GK.esc).join('<br>') + '</td></tr>' : '';
    if (!tpl.length) rows.push('<tr><td colspan="6" style="color:var(--dim)">数据已读取，但模板为空。在上方填写“字段名:类型”，或点“载入示例”。</td></tr>');
    else if (!out.length && !errs.length) rows.push('<tr><td colspan="6" style="color:var(--dim)">模板里没有可解析的字段</td></tr>');
    $('#pkBody').innerHTML = rows.join('') + errHtml;
    $('#pkPill').textContent = errs.length ? '有 ' + errs.length + ' 处问题' : '解析成功 · ' + out.length + ' 字段';
    $('#pkLeftPill').textContent = left.length ? '剩余 ' + left.length + ' 字节' : '已全部消费';
    // hex dump
    var lines = [], dumpBytes = left.length ? left : u8, maxb = Math.min(dumpBytes.length, 512);
    for (var o = 0; o < maxb; o += 16) {
      var chunk = dumpBytes.subarray(o, Math.min(maxb, o + 16)), hx = GK.bytesToHex(chunk, ' ').padEnd(47, ' ');
      var asc = Array.prototype.map.call(chunk, function (b) { return b >= 32 && b < 127 ? String.fromCharCode(b) : '.'; }).join('');
      lines.push((left.length ? '+' : '') + fmtHex(o, 2).slice(2).padStart(4, '0') + '  ' + hx + '  ' + asc);
    }
    $('#pkDump').textContent = lines.join('\n') + (dumpBytes.length > maxb ? '\n… 仅显示前 ' + maxb + ' 字节' : '') + (left.length ? '\n（+ 偏移表示从已解析末尾开始计算的剩余字节）' : '');
    lastParsed = { format: dec.fmt, byteLength: total, checksums: { crc32: fmtHex(crc32(u8)), adler32: fmtHex(adler32(u8)), sum8: fmtHex(sum), xor8: fmtHex(xor) }, fields: out, errors: errs, leftoverBytes: left.length, leftoverHex: GK.bytesToHex(left) };
  }
  function loadTemplates(sel) {
    var list = GK.store.get('pkTemplates', []) || [];
    $('#pkSaved').innerHTML = '<option value="">' + (list.length ? '（选择已存模板）' : '（还没有保存）') + '</option>' + list.map(function (t, i) { return '<option value="' + i + '"' + (sel === i ? ' selected' : '') + '>' + GK.esc(t.name) + '</option>'; }).join('');
  }
  var deb = GK.debounce(function () { parseAll(); if (typeof ctx.touchState === 'function') ctx.touchState({ undo: false }); }, 160);
  $('#pkData').addEventListener('input', deb); $('#pkTpl').addEventListener('input', deb); $('#pkFmt').addEventListener('change', parseAll);
  $('#pkDemo').onclick = function () {
    $('#pkData').value = '01 0A 00 05 48 65 6C 6C 6F 00 00 80 3F 00 00 00 40 11 22 33 44';
    $('#pkTpl').value = 'op:u8\nlen:u16le\nname:str8\nx:f32le\ny:f32le\ntail:bytes:4';
    $('#pkFmt').value = 'auto'; parseAll(); if (typeof ctx.touchState === 'function') ctx.touchState();
  };
  $('#pkClear').onclick = function () { $('#pkData').value = ''; $('#pkTpl').value = ''; parseAll(); if (typeof ctx.touchState === 'function') ctx.touchState(); };
  $('#pkSave').onclick = function () {
    var tpl = $('#pkTpl').value.trim(); if (!tpl) { GK.toast('模板为空', 'err'); return; }
    var name = window.prompt('给模板起个名字：', '我的封包'); if (name == null) return; name = name.trim(); if (!name) return;
    var list = GK.store.get('pkTemplates', []) || [], idx = list.findIndex(function (t) { return t.name === name; });
    if (idx >= 0) list[idx].tpl = tpl; else list.push({ name: name, tpl: tpl });
    GK.store.set('pkTemplates', list); loadTemplates(idx >= 0 ? idx : list.length - 1); GK.toast('模板已保存');
  };
  $('#pkSaved').onchange = function () { var list = GK.store.get('pkTemplates', []) || [], t = list[+this.value]; if (t) { $('#pkTpl').value = t.tpl; parseAll(); } };
  $('#pkDel').onclick = function () { var v = $('#pkSaved').value; if (v === '') { GK.toast('请先选择一个已存模板'); return; } var list = GK.store.get('pkTemplates', []) || []; list.splice(+v, 1); GK.store.set('pkTemplates', list); loadTemplates(); GK.toast('已删除模板'); };
  $('#pkCopy').onclick = function () { if (!lastParsed) { GK.toast('没有解析结果', 'err'); return; } GK.copy(JSON.stringify(lastParsed, null, 2)); };
  $('#pkDl').onclick = function () { if (!lastParsed) { GK.toast('没有解析结果', 'err'); return; } GK.download('packet-parsed.json', JSON.stringify(lastParsed, null, 2), 'application/json;charset=utf-8'); };
  loadTemplates(); parseAll();
});