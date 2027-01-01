/* 文本 / 文件哈希 v2：MD5 / CRC32 / xxHash32 / SHA-1 / SHA-256 / 384 / 512 / SHA3-256 / SHA3-512 / HMAC
   文本编码（UTF-8 / GBK / UTF-16LE / UTF-16BE）、换行、加盐、期望值比对、大文件分块、批量多文件清单 */
GK.registerTool('hash-gen', function (root, ctx) {
  root.innerHTML = `
  <div class="tstack">
    <div class="tpanel">
      <div class="tpanel-b tight" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <div class="seg" id="srcSeg">
          <button data-s="text" class="on">文本</button>
          <button data-s="file">文件（可多选）</button>
        </div>
        <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">文本编码</span>
          <select id="encSel" style="width:112px;height:30px;padding:4px 8px"><option value="utf-8">UTF-8</option><option value="gbk">GBK</option><option value="utf-16le">UTF-16LE</option><option value="utf-16be">UTF-16BE</option></select></label>
        <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">换行</span>
          <select id="eolSel" style="width:96px;height:30px;padding:4px 8px"><option value="keep">保持原样</option><option value="lf">统一 LF</option><option value="crlf">统一 CRLF</option></select></label>
        <label class="f" style="margin:0;display:flex;align-items:center;gap:6px"><span style="margin:0">加盐</span>
          <input type="text" id="salt" class="mono" style="width:120px;height:30px" placeholder="可留空"></label>
        <select id="saltPos" style="width:74px;height:30px;padding:4px 8px" title="盐的位置"><option value="pre">盐在前</option><option value="post">盐在后</option></select>
        <label class="chk"><input type="checkbox" id="upper"> 大写 HEX</label>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">输入内容 <small>INPUT</small><span class="ph-r"><span class="pill" id="srcMeta">文本</span></span></div>
      <div class="tpanel-b">
        <div id="textBox">
          <textarea id="text" class="code" style="min-height:110px" spellcheck="false" placeholder="输入要计算哈希的文本（支持中文）…"></textarea>
          <div class="rowf" style="margin-top:10px">
            <button class="btn sm ghost" id="pasteDemo">载入示例</button>
            <button class="btn sm ghost" id="clearText">清空</button>
            <span style="flex:1"></span><span class="hint" id="textLen">13 字符 · 13 字节 UTF-8</span>
          </div>
        </div>
        <div id="fileBox" style="display:none">
          <div id="drop" style="border:1.5px dashed var(--line2);border-radius:8px;padding:22px 18px;text-align:center;cursor:pointer;background:var(--panel2);transition:.15s">
            <div class="hint" style="font-size:12.5px;line-height:1.8"><b style="color:var(--ink)">点击选择文件</b> 或把文件拖到这里（支持一次选多个）<br>文件只在本机浏览器中读取，不会上传任何服务器；纯 JS 算法分块计算，大文件不会一次性占满内存</div>
          </div>
          <input type="file" id="file" multiple style="display:none">
          <div id="fileInfo" class="hint" style="margin-top:10px;display:none"></div>
        </div>
      </div>
    </div>

    <div class="tpanel">
      <div class="tpanel-h">计算结果 <small>HASHES</small><span class="ph-r"><span class="pill" id="verifyPill">未填期望值</span></span></div>
      <div class="tpanel-b flush">
        <div style="padding:10px 14px;border-bottom:1px solid var(--line)" class="rowf">
          <label class="f" style="margin:0;flex:1"><span>期望哈希比对 <em>粘贴一个期望哈希值，自动与下面所有算法/mac 结果比对（忽略大小写与空格）</em></span><input type="text" id="expect" class="mono" spellcheck="false" placeholder="例如 098f6bcd4621d373cade4e832627b4f6"></label>
        </div>
        <table class="tbl" id="tbl">
          <thead><tr><th style="width:110px">算法</th><th style="width:76px">长度</th><th>哈希值</th><th style="width:66px"></th></tr></thead>
          <tbody id="tbody"></tbody>
        </table>
      </div>
    </div>

    <div class="tpanel" id="hmacPanel">
      <div class="tpanel-h">HMAC 签名 <small>HMAC</small><span class="ph-r"><span class="pill" id="hmacPill">—</span></span></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end">
          <label class="f" style="flex:1;margin:0"><span>HMAC 密钥 <em>文本，按上方所选编码转为字节</em></span><input type="text" id="hmacKey" class="mono" spellcheck="false" placeholder="输入密钥，例如 game_secret_2026"></label>
          <label class="f" style="margin:0;width:150px"><span>HMAC 算法</span><select id="hmacAlg"><option value="SHA-256">HMAC-SHA256</option><option value="SHA-1">HMAC-SHA1</option><option value="SHA-512">HMAC-SHA512</option></select></label>
          <button class="btn sm ghost" id="cpHmac">复制</button>
        </div>
        <div class="mono" id="hmacOut" style="margin-top:8px;padding:10px 12px;border:1px solid var(--line2);border-radius:8px;background:var(--bg2);font-size:12px;word-break:break-all;min-height:38px;color:var(--muted)">输入密钥后自动计算（结果也同步显示在上方表格）</div>
      </div>
    </div>

    <div class="tpanel" id="manifestPanel" style="display:none">
      <div class="tpanel-h">批量文件清单 <small>MANIFEST</small><span class="ph-r"><button class="btn xs ghost" id="manifestCsv">导出 CSV</button><button class="btn xs ghost" id="manifestJson">导出 JSON</button><span class="pill" id="manifestMeta">0 个文件</span></span></div>
      <div class="tpanel-b flush"><div class="tbl-wrap" style="max-height:300px;border:none;border-radius:0"><table class="tbl" id="manifestTbl"></table></div></div>
    </div>

    <div class="tgrid c2">
      <div class="tpanel">
        <div class="tpanel-h">算法说明 <small>NOTES</small></div>
        <div class="tpanel-b" style="font-size:12px;line-height:1.75;color:var(--muted)">
          <p style="margin:0 0 8px"><b style="color:var(--ink)">MD5 / CRC32 / xxHash32</b>：纯 JS 实现，适合资源校验、缓存键、配置指纹与查表；<b style="color:var(--red)">不可用于密码或安全签名</b>。xxHash32 种子为 0。</p>
          <p style="margin:0 0 8px"><b style="color:var(--ink)">SHA-3（256 / 512）</b>：纯 JS 实现 Keccak-f[1600]，兼容标准 SHA-3；<b style="color:var(--ink)">HMAC</b> 使用浏览器 WebCrypto。</p>
          <p style="margin:0"><b style="color:var(--ink)">SHA-1 / 256 / 384 / 512</b>：浏览器内置 WebCrypto，需整块读取（超过 128MB 的文件会跳过并提示）；其余算法按 2MB 分块计算。</p>
          <div class="tnote" style="margin-top:10px">全部计算都在本机浏览器内完成，不发起任何网络请求；关闭页面即清空。</div>
        </div>
      </div>
      <div class="tpanel">
        <div class="tpanel-h">快捷操作 <small>ACTIONS</small></div>
        <div class="tpanel-b">
          <div class="rowf">
            <button class="btn sm" id="copyAll">复制全部结果</button>
            <button class="btn sm ghost" id="dlTxt">下载 hash.txt</button>
            <button class="btn sm ghost" id="dlJson">下载 hash.json</button>
          </div>
          <div class="hint" id="outHint" style="margin-top:10px"></div>
        </div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var ALGOS = [
    { key: 'md5', label: 'MD5', bits: 128 },
    { key: 'crc32', label: 'CRC32', bits: 32 },
    { key: 'xxh32', label: 'xxHash32', bits: 32 },
    { key: 'SHA-1', label: 'SHA-1', bits: 160 },
    { key: 'SHA-256', label: 'SHA-256', bits: 256 },
    { key: 'SHA-384', label: 'SHA-384', bits: 384 },
    { key: 'SHA-512', label: 'SHA-512', bits: 512 },
    { key: 'sha3-256', label: 'SHA3-256', bits: 256 },
    { key: 'sha3-512', label: 'SHA3-512', bits: 512 }
  ];
  var results = {}, mode = 'text', curFiles = [], manifest = [], seq = 0, hmacVal = '';
  function hexOf(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) { var b = bytes[i]; s += (b < 16 ? '0' : '') + b.toString(16); } return s; }
  function hex8(n) { return ('00000000' + (n >>> 0).toString(16)).slice(-8); }

  // ---------- 编码 ----------
  var gbkMap = null;
  function encodeGBK(str) {
    if (!gbkMap) {
      gbkMap = {};
      var td = new TextDecoder('gbk');
      for (var hi = 0x81; hi <= 0xFE; hi++) {
        for (var lo = 0x40; lo <= 0xFE; lo++) {
          if (lo === 0x7F) continue;
          try {
            var ch = td.decode(new Uint8Array([hi, lo]));
            if (ch && ch.length && ch !== '\uFFFD' && !gbkMap[ch]) gbkMap[ch] = [hi, lo];
          } catch (e) { }
        }
      }
    }
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i), c = str[i];
      if (code < 0x80) { out.push(code); continue; }
      var b = gbkMap[c];
      if (b) { out.push(b[0], b[1]); continue; }
      if (code >= 0xE000 && code <= 0xFFFF) { out.push(0x3F); continue; }
      // 代理对 / 扩展字符：尝试用 UTF-16 码元转 '?'
      out.push(0x3F);
    }
    return new Uint8Array(out);
  }
  function encodeText(str, enc) {
    if (enc === 'utf-8') return new TextEncoder().encode(str);
    if (enc === 'gbk') return encodeGBK(str);
    var le = enc === 'utf-16le', out = new Uint8Array(str.length * 2), dv = new DataView(out.buffer);
    for (var i = 0; i < str.length; i++) dv.setUint16(i * 2, str.charCodeAt(i), le);
    return out;
  }
  function normEol(str) {
    var e = $('#eolSel').value;
    if (e === 'keep') return str;
    return str.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, e === 'crlf' ? '\r\n' : '\n');
  }
  function salted(str) {
    var salt = $('#salt').value;
    if (!salt) return str;
    return $('#saltPos').value === 'pre' ? salt + str : str + salt;
  }
  function textBytes() {
    var raw = salted(normEol($('#text').value));
    return encodeText(raw, $('#encSel').value);
  }

  // ---------- MD5 增量 ----------
  var MD5_K = new Int32Array(64), MD5_S = [];
  (function () {
    for (var i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    var S1 = [7, 12, 17, 22], S2 = [5, 9, 14, 20], S3 = [4, 11, 16, 23], S4 = [6, 10, 15, 21];
    for (var r = 1; r <= 4; r++) {
      var arr = r === 1 ? S1 : r === 2 ? S2 : r === 3 ? S3 : S4;
      for (var j = 0; j < 16; j++) MD5_S.push(arr[j % 4]);
    }
  })();
  function Md5() { this.a = 0x67452301 | 0; this.b = 0xefcdab89 | 0; this.c = 0x98badcfe | 0; this.d = 0x10325476 | 0; this.buf = new Uint8Array(64); this.len = 0; this.total = 0; }
  Md5.prototype.block = function (buf, off, st) {
    var M = new Int32Array(16), dv = new DataView(buf.buffer, buf.byteOffset + off, 64);
    for (var k = 0; k < 16; k++) M[k] = dv.getUint32(k * 4, true) | 0;
    var A = st.a, B = st.b, C = st.c, D = st.d, F, g;
    for (var i = 0; i < 64; i++) {
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + MD5_K[i] + M[g]) | 0;
      A = D; D = C; C = B;
      var x = F, c = MD5_S[i];
      B = (B + ((x << c) | (x >>> (32 - c)))) | 0;
    }
    st.a = (st.a + A) | 0; st.b = (st.b + B) | 0; st.c = (st.c + C) | 0; st.d = (st.d + D) | 0;
  };
  Md5.prototype.update = function (bytes) {
    var off = 0, n = bytes.length; this.total += n;
    if (this.len > 0) {
      var need = 64 - this.len, take = Math.min(need, n);
      this.buf.set(bytes.subarray(0, take), this.len); this.len += take; off += take;
      if (this.len === 64) { this.block(this.buf, 0, this); this.len = 0; }
    }
    while (off + 64 <= n) { this.block(bytes, off, this); off += 64; }
    if (off < n) { this.buf.set(bytes.subarray(off), 0); this.len = n - off; }
    return this;
  };
  Md5.prototype.digest = function () {
    var st = { a: this.a, b: this.b, c: this.c, d: this.d }, buf = new Uint8Array(64);
    buf.set(this.buf.subarray(0, this.len));
    buf[this.len] = 0x80;
    if (this.len >= 56) { this.block(buf, 0, st); buf = new Uint8Array(64); }
    var dv = new DataView(buf.buffer);
    var bitLen = this.total * 8;
    dv.setUint32(56, bitLen >>> 0, true);
    dv.setUint32(60, Math.floor(bitLen / 4294967296), true);
    this.block(buf, 0, st);
    var out = new Uint8Array(16), o = 0;
    [st.a, st.b, st.c, st.d].forEach(function (w) {
      for (var b = 0; b < 4; b++) { out[o++] = (w >>> (b * 8)) & 255; }
    });
    return hexOf(out);
  };

  // ---------- CRC32 增量 ----------
  var CRC_T = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function Crc32() { this.c = 0xFFFFFFFF; }
  Crc32.prototype.update = function (bytes) { var c = this.c, t = CRC_T; for (var i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]) & 255] ^ (c >>> 8); this.c = c >>> 0; return this; };
  Crc32.prototype.digest = function () { return hex8((this.c ^ 0xFFFFFFFF) >>> 0); };

  // ---------- xxHash32 增量 ----------
  var XXP1 = 2654435761, XXP2 = 2246822519, XXP3 = 3266489917, XXP4 = 668265263, XXP5 = 374761393;
  function rotl32(x, r) { return ((x << r) | (x >>> (32 - r))) >>> 0; }
  function xxRound(acc, inp) { acc = (acc + Math.imul(inp, XXP2)) >>> 0; return Math.imul(rotl32(acc, 13), XXP1) >>> 0; }
  function Xxh32(seed) {
    seed = seed >>> 0; this.seed = seed;
    this.v1 = (seed + XXP1 + XXP2) >>> 0; this.v2 = (seed + XXP2) >>> 0; this.v3 = seed >>> 0; this.v4 = (seed - XXP1) >>> 0;
    this.mem = new Uint8Array(16); this.memLen = 0; this.total = 0;
  }
  Xxh32.prototype.processBlock = function (b, off) {
    var dv = new DataView(b.buffer, b.byteOffset + off, 16);
    this.v1 = xxRound(this.v1, dv.getUint32(0, true)); this.v2 = xxRound(this.v2, dv.getUint32(4, true));
    this.v3 = xxRound(this.v3, dv.getUint32(8, true)); this.v4 = xxRound(this.v4, dv.getUint32(12, true));
  };
  Xxh32.prototype.update = function (bytes) {
    var off = 0, n = bytes.length; this.total += n;
    if (this.memLen > 0) {
      var take0 = Math.min(16 - this.memLen, n);
      this.mem.set(bytes.subarray(0, take0), this.memLen); this.memLen += take0; off += take0;
      if (this.memLen === 16) { this.processBlock(this.mem, 0); this.memLen = 0; }
    }
    while (off + 16 <= n) { this.processBlock(bytes, off); off += 16; }
    if (off < n) { this.mem.set(bytes.subarray(off, n), 0); this.memLen = n - off; }
    return this;
  };
  Xxh32.prototype.digest = function () {
    var h;
    if (this.total >= 16) h = (rotl32(this.v1, 1) + rotl32(this.v2, 7) + rotl32(this.v3, 12) + rotl32(this.v4, 18)) >>> 0;
    else h = (this.seed + XXP5) >>> 0;
    h = (h + this.total) >>> 0;
    var i = 0, m = this.mem;
    while (i + 4 <= this.memLen) {
      var w = (m[i] | (m[i + 1] << 8) | (m[i + 2] << 16) | (m[i + 3] << 24)) >>> 0;
      h = (h + Math.imul(w, XXP3)) >>> 0; h = Math.imul(rotl32(h, 17), XXP4) >>> 0; i += 4;
    }
    while (i < this.memLen) { h = (h + Math.imul(m[i], XXP5)) >>> 0; h = Math.imul(rotl32(h, 11), XXP1) >>> 0; i++; }
    h ^= h >>> 15; h = Math.imul(h, XXP2) >>> 0; h ^= h >>> 13; h = Math.imul(h, XXP3) >>> 0; h ^= h >>> 16;
    return hex8(h >>> 0);
  };

  // ---------- SHA-3 (Keccak) 增量 ----------
  var MASK64 = 0xFFFFFFFFFFFFFFFFn;
  var KECCAK_RC = [0x0000000000000001n, 0x0000000000008082n, 0x800000000000808An, 0x8000000080008000n, 0x000000000000808Bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n, 0x000000000000008An, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000An, 0x000000008000808Bn, 0x800000000000008Bn, 0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n, 0x000000000000800An, 0x800000008000000An, 0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n];
  var KECCAK_ROT = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
  function rotl64(x, n) { if (!n) return x & MASK64; var bn = BigInt(n); return ((x << bn) | (x >> (64n - bn))) & MASK64; }
  function keccakF(A) {
    var C = new Array(5), D = new Array(5), B = new Array(25);
    for (var round = 0; round < 24; round++) {
      for (var x = 0; x < 5; x++) C[x] = A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20];
      for (var x2 = 0; x2 < 5; x2++) D[x2] = C[(x2 + 4) % 5] ^ rotl64(C[(x2 + 1) % 5], 1);
      for (var y = 0; y < 5; y++) for (var x3 = 0; x3 < 5; x3++) A[x3 + 5 * y] = (A[x3 + 5 * y] ^ D[x3]) & MASK64;
      for (var y2 = 0; y2 < 5; y2++) for (var x4 = 0; x4 < 5; x4++) B[y2 + 5 * ((2 * x4 + 3 * y2) % 5)] = rotl64(A[x4 + 5 * y2], KECCAK_ROT[x4 + 5 * y2]);
      for (var y3 = 0; y3 < 5; y3++) for (var x5 = 0; x5 < 5; x5++) A[x5 + 5 * y3] = (B[x5 + 5 * y3] ^ ((~B[(x5 + 1) % 5 + 5 * y3] & MASK64) & B[(x5 + 2) % 5 + 5 * y3])) & MASK64;
      A[0] = (A[0] ^ KECCAK_RC[round]) & MASK64;
    }
  }
  function Sha3(bits) {
    this.rate = bits === 256 ? 136 : 72;
    this.outLen = bits / 8;
    this.state = new Array(25).fill(0n);
    this.buf = new Uint8Array(this.rate); this.bufLen = 0;
  }
  Sha3.prototype.absorbBlock = function (b) {
    for (var i = 0; i < this.rate; i++) {
      var lane = i >> 3, shift = BigInt((i & 7) * 8);
      this.state[lane] = (this.state[lane] ^ (BigInt(b[i]) << shift)) & MASK64;
    }
    keccakF(this.state);
  };
  Sha3.prototype.update = function (bytes) {
    var off = 0, n = bytes.length;
    if (this.bufLen > 0) {
      var take = Math.min(this.rate - this.bufLen, n);
      this.buf.set(bytes.subarray(0, take), this.bufLen); this.bufLen += take; off += take;
      if (this.bufLen === this.rate) { this.absorbBlock(this.buf); this.bufLen = 0; }
    }
    while (off + this.rate <= n) { this.absorbBlock(bytes.subarray(off, off + this.rate)); off += this.rate; }
    if (off < n) { this.buf.set(bytes.subarray(off, n), 0); this.bufLen = n - off; }
    return this;
  };
  Sha3.prototype.digest = function () {
    var block = new Uint8Array(this.rate);
    block.set(this.buf.subarray(0, this.bufLen));
    block[this.bufLen] ^= 0x06;
    block[this.rate - 1] ^= 0x80;
    this.absorbBlock(block);
    var out = new Uint8Array(this.outLen);
    for (var i = 0; i < this.outLen; i++) {
      var lane = this.state[i >> 3], shift = BigInt((i & 7) * 8);
      out[i] = Number((lane >> shift) & 0xFFn);
    }
    return hexOf(out);
  };

  // ---------- WebCrypto ----------
  function sha(algo, bytes) {
    if (!(window.crypto && crypto.subtle && crypto.subtle.digest)) return Promise.reject(new Error('当前浏览器环境不支持 WebCrypto（请使用 Edge / Chrome 打开）'));
    var toHex = function (ab) { return hexOf(new Uint8Array(ab)); };
    return crypto.subtle.digest(algo, bytes).then(toHex);
  }
  function hmac(algo, keyBytes, dataBytes) {
    if (!(window.crypto && crypto.subtle && crypto.subtle.importKey)) return Promise.reject(new Error('当前浏览器环境不支持 WebCrypto'));
    var toHex = function (ab) { return hexOf(new Uint8Array(ab)); };
    return crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: { name: algo } }, false, ['sign']).then(function (k) {
      return crypto.subtle.sign('HMAC', k, dataBytes);
    }).then(toHex);
  }

  // ---------- 渲染 ----------
  function normHex(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }
  function renderTbl() {
    var upper = $('#upper').checked, exp = normHex($('#expect').value);
    var matched = [];
    var h = '';
    ALGOS.forEach(function (a) {
      var v = results[a.key];
      var val = v ? (upper ? v.toUpperCase() : v) : '';
      var hit = v && exp && normHex(v) === exp;
      if (hit) matched.push(a.label);
      h += '<tr' + (hit ? ' style="background:var(--green-s,#e8f7ee)"' : '') + '><td><b>' + a.label + '</b></td><td class="num">' + a.bits + ' bit</td>' +
        '<td class="mono" style="word-break:break-all;font-size:11.5px;line-height:1.6" data-k="' + a.key + '">' + (val ? GK.esc(val) : '<span class="muted">' + (results[a.key] === '' ? '未计算' : '计算中…') + '</span>') + '</td>' +
        '<td>' + (val ? '<button class="btn sm ghost" data-cp="' + a.key + '">复制</button>' : '') + '</td></tr>';
    });
    if (hmacVal) {
      var hv = upper ? hmacVal.toUpperCase() : hmacVal;
      var hitH = exp && normHex(hmacVal) === exp;
      if (hitH) matched.push('HMAC');
      h += '<tr' + (hitH ? ' style="background:var(--green-s,#e8f7ee)"' : '') + '><td><b>HMAC-' + $('#hmacAlg').value.replace('SHA-', 'SHA') + '</b></td><td class="num">—</td><td class="mono" style="word-break:break-all;font-size:11.5px;line-height:1.6" data-k="hmac">' + GK.esc(hv) + '</td><td><button class="btn sm ghost" data-cp="hmac">复制</button></td></tr>';
    }
    $('#tbody').innerHTML = h;
    var pill = $('#verifyPill');
    if (!exp) { pill.className = 'pill'; pill.textContent = '未填期望值'; }
    else if (matched.length) { pill.className = 'pill good'; pill.textContent = '匹配：' + matched.join(' / '); }
    else { pill.className = 'pill bad'; pill.textContent = '与期望值不一致'; }
  }
  function renderHmac() {
    var out = $('#hmacOut'), pill = $('#hmacPill');
    if (hmacVal) {
      out.style.color = 'var(--ink)';
      out.textContent = $('#upper').checked ? hmacVal.toUpperCase() : hmacVal;
      pill.className = 'pill good'; pill.textContent = $('#hmacAlg').value + ' 已计算';
    } else {
      out.style.color = 'var(--muted)';
      out.textContent = '输入密钥后自动计算（结果也同步显示在上方表格）';
      pill.className = 'pill'; pill.textContent = '—';
      results.hmac = undefined;
    }
  }

  function computeText() {
    var mySeq = ++seq;
    var bytes = textBytes();
    var rawLen = $('#text').value.length;
    $('#textLen').textContent = rawLen + ' 字符 · ' + bytes.length + ' 字节 ' + $('#encSel').value.toUpperCase();
    $('#srcMeta').textContent = '文本';
    results = {}; hmacVal = '';
    // 同步纯 JS 算法
    try {
      var m = new Md5().update(bytes); results.md5 = m.digest();
      results.crc32 = new Crc32().update(bytes).digest();
      results.xxh32 = new Xxh32(0).update(bytes).digest();
      var s3 = new Sha3(256).update(bytes); results['sha3-256'] = s3.digest();
      var s5 = new Sha3(512).update(bytes); results['sha3-512'] = s5.digest();
    } catch (e) { $('#outHint').textContent = '计算失败：' + e.message; }
    renderTbl();
    Promise.all(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map(function (algo) {
      return sha(algo, bytes).then(function (hex) { if (mySeq === seq) { results[algo] = hex; renderTbl(); } })
        .catch(function (e) { if (mySeq === seq) { results[algo] = ''; $('#outHint').textContent = e.message; renderTbl(); } });
    }));
    var keyStr = $('#hmacKey').value;
    if (keyStr !== '' || true) {
      // 空密钥也允许计算 HMAC（等价于以空字节串为密钥）
      hmac($('#hmacAlg').value, encodeText(keyStr, $('#encSel').value), bytes).then(function (hex) {
        if (mySeq !== seq) return;
        hmacVal = hex; results.hmac = hex; renderHmac(); renderTbl();
      }).catch(function (e) {
        if (mySeq !== seq) return;
        hmacVal = ''; renderHmac(); renderTbl();
      });
    }
  }

  function computeFile() {
    var mySeq = ++seq;
    results = {}; hmacVal = '';
    $('#srcMeta').textContent = curFiles.length ? (curFiles.length > 1 ? curFiles.length + ' 个文件' : GK.bytes(curFiles[0].size)) : '文件';
    if (!curFiles.length) { renderTbl(); return; }
    var f = curFiles[0];
    $('#outHint').textContent = '正在计算：' + f.name + ' …';
    renderTbl();
    (async function () {
      var md5h = new Md5(), crch = new Crc32(), xxh = new Xxh32(0), s3 = new Sha3(256), s5 = new Sha3(512);
      var CHUNK = 2 * 1024 * 1024, off = 0;
      try {
        while (off < f.size) {
          if (mySeq !== seq) return;
          var slice = f.slice(off, Math.min(f.size, off + CHUNK));
          var buf = new Uint8Array(await slice.arrayBuffer());
          md5h.update(buf); crch.update(buf); xxh.update(buf); s3.update(buf); s5.update(buf);
          off += buf.length;
          if (f.size > CHUNK * 2) { $('#outHint').textContent = '正在分块计算 ' + f.name + '：' + Math.min(100, Math.round(off / f.size * 100)) + '%'; await new Promise(function (r) { setTimeout(r, 0); }); }
        }
        if (mySeq !== seq) return;
        results.md5 = md5h.digest(); results.crc32 = crch.digest(); results.xxh32 = xxh.digest();
        results['sha3-256'] = s3.digest(); results['sha3-512'] = s5.digest();
        renderTbl();
      } catch (e) { $('#outHint').textContent = '读取失败：' + e.message; return; }
      if (f.size > 128 * 1024 * 1024) {
        ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].forEach(function (algo) { results[algo] = ''; });
        renderTbl();
        $('#outHint').textContent = '文件超过 128MB，已跳过 WebCrypto 算法（SHA-1/256/384/512 与 HMAC）以节省内存。';
        return;
      }
      try {
        var whole = new Uint8Array(await f.arrayBuffer());
        await Promise.all(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map(function (algo) {
          return sha(algo, whole).then(function (hex) { if (mySeq === seq) { results[algo] = hex; renderTbl(); } })
            .catch(function (e) { if (mySeq === seq) { results[algo] = ''; $('#outHint').textContent = e.message; renderTbl(); } });
        }));
        var keyStr = $('#hmacKey').value;
        try {
          var hv = await hmac($('#hmacAlg').value, encodeText(keyStr, 'utf-8'), whole);
          if (mySeq === seq) { hmacVal = hv; results.hmac = hv; renderHmac(); renderTbl(); }
        } catch (e2) { }
      } catch (e) { if (mySeq === seq) $('#outHint').textContent = '读取失败：' + e.message; }
      if (mySeq === seq && results['SHA-256']) $('#outHint').textContent = '已完成：' + f.name + ' · ' + GK.bytes(f.size);
    })();
  }

  // ---------- 批量清单 ----------
  async function buildManifest(files) {
    manifest = [];
    $('#manifestPanel').style.display = files.length ? '' : 'none';
    if (!files.length) return;
    for (var i = 0; i < files.length; i++) {
      var f = files[i], item = { name: f.name, size: f.size, md5: '', 'SHA-256': '', crc32: '', xxh32: '' };
      manifest.push(item);
      renderManifest();
      try {
        var md5h = new Md5(), crch = new Crc32(), xxh = new Xxh32(0), CHUNK = 2 * 1024 * 1024, off = 0;
        while (off < f.size) {
          var buf = new Uint8Array(await f.slice(off, Math.min(f.size, off + CHUNK)).arrayBuffer());
          md5h.update(buf); crch.update(buf); xxh.update(buf); off += buf.length;
          if (f.size > CHUNK * 4) await new Promise(function (r) { setTimeout(r, 0); });
        }
        item.md5 = md5h.digest(); item.crc32 = crch.digest(); item.xxh32 = xxh.digest();
        if (f.size <= 128 * 1024 * 1024 && window.crypto && crypto.subtle) {
          try { item['SHA-256'] = await sha('SHA-256', new Uint8Array(await f.arrayBuffer())); } catch (e) { item['SHA-256'] = '（不可用）'; }
        } else item['SHA-256'] = '（文件过大）';
      } catch (e) { item.md5 = '（读取失败）'; }
      renderManifest();
      await new Promise(function (r) { setTimeout(r, 0); });
    }
  }
  function renderManifest() {
    if (!manifest.length) { $('#manifestTbl').innerHTML = ''; $('#manifestMeta').textContent = '0 个文件'; return; }
    var h = '<thead><tr><th>#</th><th>文件名</th><th class="num">大小</th><th>MD5</th><th>CRC32</th><th>xxHash32</th><th>SHA-256</th></tr></thead><tbody>';
    manifest.forEach(function (m, i) {
      h += '<tr><td class="num">' + (i + 1) + '</td><td>' + GK.esc(m.name) + '</td><td class="num">' + GK.bytes(m.size) + '</td>' +
        '<td class="mono" style="font-size:11px;word-break:break-all">' + GK.esc(m.md5 || '计算中…') + '</td>' +
        '<td class="mono" style="font-size:11px">' + GK.esc(m.crc32 || '计算中…') + '</td>' +
        '<td class="mono" style="font-size:11px">' + GK.esc(m.xxh32 || '计算中…') + '</td>' +
        '<td class="mono" style="font-size:11px;word-break:break-all">' + GK.esc(m['SHA-256'] || '计算中…') + '</td></tr>';
    });
    h += '</tbody>';
    $('#manifestTbl').innerHTML = h;
    $('#manifestMeta').textContent = manifest.length + ' 个文件';
  }

  function setMode(m) {
    mode = m;
    Array.prototype.forEach.call(root.querySelectorAll('#srcSeg button'), function (b) { b.classList.toggle('on', b.dataset.s === m); });
    $('#textBox').style.display = m === 'text' ? '' : 'none';
    $('#fileBox').style.display = m === 'file' ? '' : 'none';
    $('#srcMeta').textContent = m === 'text' ? '文本' : '文件';
    if (m === 'text') computeText(); else computeFile();
  }
  $('#srcSeg').addEventListener('click', function (e) { var b = e.target.closest('button[data-s]'); if (b) setMode(b.dataset.s); });
  $('#text').addEventListener('input', GK.debounce(function () { computeText(); }, 200));
  ['encSel', 'eolSel', 'salt', 'saltPos'].forEach(function (id) { $('#' + id).addEventListener('input', function () { if (mode === 'text') computeText(); }); $('#' + id).addEventListener('change', function () { if (mode === 'text') computeText(); }); });
  $('#hmacKey').addEventListener('input', GK.debounce(function () { if (mode === 'text') computeText(); else computeFile(); }, 200));
  $('#hmacAlg').addEventListener('change', function () { if (mode === 'text') computeText(); else computeFile(); });
  $('#upper').addEventListener('change', function () { renderTbl(); renderHmac(); });
  $('#expect').addEventListener('input', renderTbl);
  $('#pasteDemo').onclick = function () { $('#text').value = '星原 2D 联机沙盒 · v2.0 资源校验\n火焰特效：fire_01.png'; setMode('text'); };
  $('#clearText').onclick = function () { $('#text').value = ''; computeText(); };
  $('#drop').onclick = function () { $('#file').click(); };
  $('#file').addEventListener('change', function () { if (this.files.length) handleFiles(Array.prototype.slice.call(this.files)); });
  $('#drop').addEventListener('dragover', function (e) { e.preventDefault(); this.style.borderColor = 'var(--accent)'; this.style.background = 'var(--accent-s)'; });
  $('#drop').addEventListener('dragleave', function () { this.style.borderColor = ''; this.style.background = ''; });
  $('#drop').addEventListener('drop', function (e) {
    e.preventDefault(); this.style.borderColor = ''; this.style.background = '';
    if (e.dataTransfer.files && e.dataTransfer.files.length) handleFiles(Array.prototype.slice.call(e.dataTransfer.files));
  });
  function handleFiles(files) {
    curFiles = files;
    var info = $('#fileInfo');
    info.style.display = '';
    if (files.length === 1) {
      var f = files[0];
      info.innerHTML = '已选择：<b style="color:var(--ink)">' + GK.esc(f.name) + '</b> · ' + GK.bytes(f.size) + ' · 修改时间 ' + new Date(f.lastModified).toLocaleString();
    } else {
      info.innerHTML = '已选择 <b style="color:var(--ink)">' + files.length + ' 个文件</b>，共 ' + GK.bytes(files.reduce(function (a, f) { return a + f.size; }, 0)) + '：' + files.slice(0, 8).map(function (f) { return GK.esc(f.name); }).join('、') + (files.length > 8 ? ' …' : '') + '<br>上方计算结果为第 1 个文件；全部文件的校验清单见「批量文件清单」。';
    }
    computeFile();
    buildManifest(files);
  }
  $('#tbody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cp]'); if (!b) return;
    var v = b.dataset.cp === 'hmac' ? hmacVal : results[b.dataset.cp]; if (!v) return;
    GK.copy($('#upper').checked ? v.toUpperCase() : v);
  });
  $('#cpHmac').onclick = function () { if (!hmacVal) { GK.toast('还没有 HMAC 结果', 'err'); return; } GK.copy($('#upper').checked ? hmacVal.toUpperCase() : hmacVal); };
  function allText() {
    var upper = $('#upper').checked;
    return ALGOS.map(function (a) { return a.label + ': ' + (results[a.key] ? (upper ? results[a.key].toUpperCase() : results[a.key]) : '（未计算）'); }).join('\n') +
      (hmacVal ? '\nHMAC-' + $('#hmacAlg').value.replace('SHA-', 'SHA') + ': ' + (upper ? hmacVal.toUpperCase() : hmacVal) : '');
  }
  $('#copyAll').onclick = function () {
    if (!Object.keys(results).length) { GK.toast('还没有结果', 'err'); return; }
    GK.copy(allText());
  };
  $('#dlTxt').onclick = function () {
    if (!Object.keys(results).length) { GK.toast('还没有结果', 'err'); return; }
    GK.download('hash.txt', allText() + '\n', 'text/plain;charset=utf-8');
  };
  $('#dlJson').onclick = function () {
    if (!Object.keys(results).length) { GK.toast('还没有结果', 'err'); return; }
    var obj = { input: mode === 'text' ? 'text' : (curFiles[0] ? curFiles[0].name : ''), encoding: mode === 'text' ? $('#encSel').value : 'binary', hashes: {}, hmac: hmacVal ? { alg: $('#hmacAlg').value, value: hmacVal } : null };
    ALGOS.forEach(function (a) { if (results[a.key]) obj.hashes[a.label] = results[a.key]; });
    GK.download('hash.json', JSON.stringify(obj, null, 2), 'application/json');
  };
  $('#manifestCsv').onclick = function () {
    if (!manifest.length) { GK.toast('没有清单可导出', 'err'); return; }
    var rows = ['index,filename,size,md5,crc32,xxhash32,sha256'];
    manifest.forEach(function (m, i) { rows.push([i + 1, '"' + m.name.replace(/"/g, '""') + '"', m.size, m.md5, m.crc32, m.xxh32, m['SHA-256']].join(',')); });
    GK.download('manifest.csv', '\uFEFF' + rows.join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
  };
  $('#manifestJson').onclick = function () {
    if (!manifest.length) { GK.toast('没有清单可导出', 'err'); return; }
    GK.download('manifest.json', JSON.stringify(manifest.map(function (m) { return { name: m.name, size: m.size, md5: m.md5, crc32: m.crc32, xxhash32: m.xxh32, sha256: m['SHA-256'] }; }), null, 2), 'application/json');
  };
  $('#outHint').textContent = '文本模式下修改内容会自动重算；文件模式支持拖拽与多选批量校验。';
  computeText();
});