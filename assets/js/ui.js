/* ============================================================
   Dev Toolbox · 公共工具库（图标 / 存储 / 复制下载 / 表达式解析 / 绘图）
   ============================================================ */
window.GK = window.GK || {};

/* ---------- 图标（24×24 线性图标，统一 currentColor） ---------- */
GK.ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  scale: '<path d="M4 4h7v7H4zM13 13h7v7h-7z"/><path d="M14 10l6-6M15 4h5v5"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.3" cy="8.3" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.7" cy="8.3" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.3" cy="15.7" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.7" cy="15.7" r="1.2" fill="currentColor" stroke="none"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13"/><path d="M12 8c-2-4-6-4-6-1.5S9 8 12 8zM12 8c2-4 6-4 6-1.5S15 8 12 8z"/>',
  chart: '<path d="M3 20V4M3 20h18"/><path d="M6 15c2.5 0 3.5-7 6-7s3 4 5 4 2.5-2 4-2"/>',
  sword: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/>',
  curve: '<path d="M3 20h18M4 18c3.5 0 4.5-11 8-11s4.5 11 8 11"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  braces: '<path d="M8 4c-2 0-3 1.2-3 3v2.5C5 10.8 4.2 12 3 12c1.2 0 2 1.2 2 2.5V17c0 1.8 1 3 3 3"/><path d="M16 4c2 0 3 1.2 3 3v2.5c0 1.3.8 2.5 2 2.5-1.2 0-2 1.2-2 2.5V17c0 1.8-1 3-3 3"/>',
  lock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  broom: '<path d="M19 5L9 15"/><path d="M8 13l3 3"/><path d="M5 19c0-2 1-4 3-5l3 3c-1 2-3 3-5 3z"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.4"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  regex: '<path d="M4 20L20 4"/><path d="M6.5 9.5h.01M10 13h.01M13.5 16.5h.01" stroke-width="3.4"/><circle cx="17.5" cy="12" r="2.6"/>',
  hash: '<path d="M5 9h14M4 15h14M10 4L8 20M16 4l-2 16"/>',
  droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.2-1 2.2-2.2 0-1.6-1.3-2-1.3-3.3 0-1.2 1-2 2.3-2H17a4 4 0 0 0 4-4c0-3.6-4-6.5-9-6.5z"/><circle cx="7.8" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="11" cy="7.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.4" r="1.1" fill="currentColor" stroke="none"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
  gradient: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="16" y="3" width="5" height="18" rx="1"/><path d="M11 5l2 2M11 10l2 2M11 15l2 2"/>',
  text: '<path d="M4 6h16M4 12h10M4 18h13"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4a2 2 0 0 1 0-4V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M15 5v14" stroke-dasharray="2 3"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2 3-2s2.4.5 3 2M14 9h4M14 13h4"/>',
  wrap: '<path d="M4 6h16M4 12h13a3 3 0 0 1 0 6h-3"/><path d="M16 16l-2 2 2 2"/><path d="M4 18h6"/>',
  timeline: '<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="11" height="4" rx="1"/><rect x="3" y="16" width="15" height="4" rx="1"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  mountain: '<path d="M3 20L10 6l4 7 2.5-4L21 20z"/><path d="M8 11l2 3 2-1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  x: '<path d="M5 5l14 14M19 5L5 19"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  star4: '<path d="M12 3l2 5.5L19.5 10 14 12l-2 5.5L10 12 4.5 10 10 8.5z"/>',
  focus: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  fullscreen: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  fullscreenExit: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  pin: '<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 14v7"/>',
  skipStart: '<path d="M5 5v14"/><path d="M19 5l-9 7 9 7z" fill="currentColor" stroke="none"/>',
  skipEnd: '<path d="M19 5v14"/><path d="M5 5l9 7-9 7z" fill="currentColor" stroke="none"/>',
  chevLeft: '<path d="M15 5l-7 7 7 7"/>',
  chevRight: '<path d="M9 5l7 7-7 7"/>',
  keycap: '<rect x="3" y="4" width="18" height="13" rx="3"/><path d="M7 20.5h10"/><path d="M8 10.5h8"/><path d="M8 13.5h3M15 13.5h1"/>',
  audio: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
  atlas: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/>',
  brush: '<path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M13 5l3 3M14 4l3 3 2-2-3-3z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  save: '<path d="M5 3h12l3 3v15H4V4z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  anvil: '<path d="M4 8h11l3-2 3 2v3h-5l-1 3H9l-2-2H4z"/><path d="M9 15h7l1 5H8z"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.6 2.7 3 6 3s6-1.4 6-3V7"/><ellipse cx="15" cy="14" rx="6" ry="3"/><path d="M9 14v5c0 1.6 2.7 3 6 3s6-1.4 6-3v-5"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  jump: '<path d="M3 19c3-10 6-14 9-14s6 4 9 14"/><path d="M8 8l4-5 4 5M12 3v8"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4M6 9h2M16 9h2"/>',
  slice: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 3v18M16 3v18M3 8h18M3 16h18"/>',
  dungeon: '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-7h6v7M4 12h16"/>',
  route: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h4a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3"/>',
  font: '<path d="M5 19L12 5l7 14M8 14h8"/>',
  shuffle2: '<path d="M3 7h4l10 10h4M17 4l3 3-3 3M3 17h4l3-3M17 14l3 3-3 3"/>',
  packet: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h2M11 10h2M15 10h2M7 14h2M11 14h6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  dps: '<path d="M13 2L5 13h6l-1 9 8-12h-6z"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h1M7 14h10"/>',
  gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/><circle cx="12" cy="17" r="1.2"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  project: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 12h8M8 16h5"/>',
  robot: '<rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6"/><circle cx="12" cy="3.5" r="1.2"/>',
  tree: '<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M12 7.2V12M12 12L6.8 16M12 12l5.2 4"/>',
  network: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/>',
  log: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/>',
  spawn: '<path d="M4 18c0-5 3.5-8 8-8s8 3 8 8"/><path d="M12 10V4M9 6l3-3 3 3"/><circle cx="8" cy="18" r="1.2"/><circle cx="16" cy="18" r="1.2"/>',
  battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 10v4M10.5 10v4M14 10v4"/>',
  checklist: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17"/><path d="M11 6h9M11 12h9M11 18h9"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 9h6M9 13h6M9 17h4"/>',
  report: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6M9 8h2"/>',
  style: '<path d="M4 5h16v14H4z"/><path d="M4 9h16M9 9v10"/>',
  package: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10M7.5 5l9 4"/>',
  install: '<path d="M12 3v11M8 10l4 4 4-4"/><path d="M4 17v3h16v-3"/>'
};

GK.icon = function (name, size) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' +
    (size ? ' width="' + size + '" height="' + size + '"' : '') + '>' + (GK.ICONS[name] || '') + '</svg>';
};

/* ---------- 基础工具函数 ---------- */
GK.$ = function (sel, root) { return (root || document).querySelector(sel); };
GK.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
GK.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
GK.clamp = function (v, a, b) { return Math.min(Math.max(v, a), b); };
GK.round = function (n, d) { d = d == null ? 2 : d; var p = Math.pow(10, d); return Math.round((Number(n) + Number.EPSILON) * p) / p; };
GK.fmt = function (n, d) {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  d = d == null ? 2 : d;
  return Number(GK.round(n, d)).toLocaleString('zh-CN', { maximumFractionDigits: d });
};
GK.bytes = function (n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(2) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
};
GK.debounce = function (fn, ms) {
  var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms || 120); };
};
GK.pad = function (n, len) { return String(Math.abs(n)).padStart(len, '0'); };
GK.hhmmss = function (ms) {
  ms = Math.max(0, ms);
  var s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60);
  var milli = Math.floor(ms % 1000);
  return (h ? String(h).padStart(2, '0') + ':' : '') + String(m % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + '.' + String(milli).padStart(3, '0');
};

/* ---------- 本地存储 ---------- */
GK.store = {
  get: function (k, def) {
    try { var v = localStorage.getItem('gk.' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
  },
  set: function (k, v) {
    try { localStorage.setItem('gk.' + k, JSON.stringify(v)); return true; } catch (e) { return false; }
  },
  del: function (k) { try { localStorage.removeItem('gk.' + k); } catch (e) {} }
};
GK.toolStore = function (id) {
  return {
    get: function (k, def) { return GK.store.get('t.' + id + '.' + k, def); },
    set: function (k, v) { return GK.store.set('t.' + id + '.' + k, v); }
  };
};

/* ---------- 提示 / 复制 / 下载 ---------- */
GK.toast = function (msg, type) {
  var box = document.getElementById('gkToast');
  if (!box) { box = document.createElement('div'); box.id = 'gkToast'; document.body.appendChild(box); }
  var el = document.createElement('div');
  el.className = 'toast-item' + (type ? ' ' + type : '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 260); }, 2100);
};

GK.copy = function (text) {
  text = String(text == null ? '' : text);
  function done() { GK.toast('已复制到剪贴板'); }
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { GK.toast('复制失败，请手动选择复制', 'err'); }
    ta.remove();
  }
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, fallback);
  } else fallback();
};

GK.download = function (filename, content, mime, opts) {
  var outName = String(filename || 'download');
  var raw = opts && opts.raw;
  if (!raw && typeof GK.getExportPrefix === 'function') {
    var pre = '';
    try { pre = GK.getExportPrefix() || ''; } catch (e) { pre = ''; }
    if (pre) {
      var safePre = pre.replace(/[\\/:*?"<>|\r\n]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      if (safePre && outName.indexOf(safePre + '-') !== 0) outName = safePre + '-' + outName;
    }
  }
  var blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = outName;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  if (!raw && typeof GK.onDownload === 'function') {
    var notify = function (text, extra) {
      try {
        var info = { filename: outName, original: String(filename || ''), content: text, mime: mime || (content instanceof Blob ? content.type : '') || '' };
        if (extra) Object.keys(extra).forEach(function (k) { info[k] = extra[k]; });
        GK.onDownload(info);
      } catch (e) {}
    };
    if (content instanceof Blob) {
      // 统一把 Blob 导出转成字符串（优先 data URL，便于后续数据包/最近导出读取二进制）
      var fr = new FileReader();
      fr.onload = function () { notify(String(fr.result == null ? '' : fr.result), { encoding: 'dataURL', size: blob.size }); };
      fr.onerror = function () { notify('', { encoding: 'blob-error', size: blob.size }); };
      fr.readAsDataURL(content);
    } else {
      notify(content == null ? '' : String(content));
    }
  }
};

GK.readFile = function (file, mode) {
  return new Promise(function (resolve, reject) {
    var r = new FileReader();
    r.onload = function () { resolve(r.result); };
    r.onerror = function () { reject(r.error); };
    if (mode === 'buffer') r.readAsArrayBuffer(file);
    else if (mode === 'dataurl') r.readAsDataURL(file);
    else r.readAsText(file, 'utf-8');
  });
};

/* ---------- XLSX 读取（离线：ZIP 解析 + DecompressionStream('deflate-raw') + XML） ---------- */
GK.xlsx = (function () {
  function inflateRaw(u8) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('当前浏览器不支持 DecompressionStream，无法读取 .xlsx，请另存为 CSV 后粘贴'));
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([u8]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function unzip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), len = u8.length;
    var eocd = -1;
    for (var i = len - 22; i >= Math.max(0, len - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) return Promise.reject(new Error('不是有效的 .xlsx / zip 文件'));
    var count = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true), dec = new TextDecoder('utf-8');
    var entries = {}, tasks = [];
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), usize = dv.getUint32(off + 24, true);
      var nlen = dv.getUint16(off + 28, true), elen = dv.getUint16(off + 30, true), clen = dv.getUint16(off + 32, true);
      var lho = dv.getUint32(off + 42, true), name = dec.decode(u8.subarray(off + 46, off + 46 + nlen));
      off += 46 + nlen + elen + clen;
      (function (name, method, csize, lho) {
        var ln = dv.getUint16(lho + 26, true), le = dv.getUint16(lho + 28, true), start = lho + 30 + ln + le;
        var data = u8.subarray(start, start + csize);
        if (method === 0) { entries[name] = data; return; }
        if (method !== 8) return;
        tasks.push(inflateRaw(data).then(function (out) { entries[name] = out; }));
      })(name, method, csize, lho);
    }
    return Promise.all(tasks).then(function () { return entries; });
  }
  function colIndex(ref) {
    var m = /^([A-Z]+)/i.exec(ref || ''); if (!m) return -1;
    var s = m[1].toUpperCase(), n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }
  function parseXml(text) { try { return new DOMParser().parseFromString(text, 'application/xml'); } catch (e) { return null; } }
  var BUILTIN_DATE_IDS = { 14: 'd', 15: 'd', 16: 'd', 17: 'd', 18: 't', 19: 't', 20: 't', 21: 't', 22: 'dt', 27: 'd', 28: 'd', 29: 'd', 30: 'd', 31: 'd', 32: 'd', 33: 'd', 34: 'd', 35: 'd', 36: 'd', 45: 't', 46: 't', 47: 't', 50: 'dt', 51: 'dt', 52: 'dt', 53: 'dt', 54: 'dt', 55: 'dt', 56: 'dt', 57: 'dt', 58: 'dt' };
  function dateFmtInfo(nid, code) {
    var c = String(code || '').replace(/"[^"]*"/g, '').replace(/\\./g, '');
    var bracketTime = /\[[hms]+\]/i.test(c), plain = c.replace(/\[[^\]]*\]/g, '');
    var hasTime = bracketTime || /[hs]/i.test(plain);
    var hasDate = /[yd]/i.test(plain) || (!hasTime && /m/i.test(plain));
    if (!hasTime && !hasDate) {
      var k = BUILTIN_DATE_IDS[nid];
      if (!k) return null;
      return { hasDate: k !== 't', hasTime: k !== 'd' };
    }
    return { hasDate: hasDate, hasTime: hasTime };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function excelSerialText(serial, info, date1904) {
    var epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    var dt = new Date(epoch + Math.round(serial * 86400000));
    if (isNaN(dt.getTime())) return String(serial);
    var Y = dt.getUTCFullYear(), M = pad2(dt.getUTCMonth() + 1), D = pad2(dt.getUTCDate()), hh = pad2(dt.getUTCHours()), mm = pad2(dt.getUTCMinutes()), ss = pad2(dt.getUTCSeconds());
    if (info.hasDate && info.hasTime) return Y + '-' + M + '-' + D + ' ' + hh + ':' + mm + ':' + ss;
    if (info.hasDate) return Y + '-' + M + '-' + D;
    return hh + ':' + mm + ':' + ss;
  }
  return function (file) {
    return GK.readFile(file, 'buffer').then(unzip).then(function (entries) {
      var dec = new TextDecoder('utf-8');
      function getText(n) { return entries[n] ? dec.decode(entries[n]) : ''; }
      var shared = [];
      var ssXml = getText('xl/sharedStrings.xml');
      if (ssXml) {
        var ssDoc = parseXml(ssXml);
        if (ssDoc) Array.prototype.forEach.call(ssDoc.getElementsByTagName('si'), function (si) {
          var s = ''; Array.prototype.forEach.call(si.getElementsByTagName('t'), function (t) { s += t.textContent || ''; }); shared.push(s);
        });
      }
      // 样式表：识别日期/时间格式的单元格样式
      var dateStyles = {}, customFmts = {};
      var stylesXml = getText('xl/styles.xml');
      if (stylesXml) {
        var sdoc = parseXml(stylesXml);
        if (sdoc) {
          Array.prototype.forEach.call(sdoc.getElementsByTagName('numFmt'), function (nf) {
            var id = parseInt(nf.getAttribute('numFmtId'), 10); if (isFinite(id)) customFmts[id] = nf.getAttribute('formatCode') || '';
          });
          var xfs = sdoc.getElementsByTagName('cellXfs')[0];
          if (xfs) Array.prototype.forEach.call(xfs.getElementsByTagName('xf'), function (xf, idx) {
            var nid = parseInt(xf.getAttribute('numFmtId'), 10); if (!isFinite(nid)) nid = 0;
            var info = dateFmtInfo(nid, customFmts[nid]); if (info) dateStyles[idx] = info;
          });
        }
      }
      var wbXml = getText('xl/workbook.xml'), relXml = getText('xl/_rels/workbook.xml.rels');
      var date1904 = /date1904\s*=\s*["'](?:1|true)["']/i.test(wbXml);
      var sheetNames = [], rels = {};
      if (wbXml) { var wb = parseXml(wbXml); if (wb) Array.prototype.forEach.call(wb.getElementsByTagName('sheet'), function (s) { sheetNames.push(s.getAttribute('name') || ('Sheet' + (sheetNames.length + 1))); }); }
      if (relXml) { var rd = parseXml(relXml); if (rd) Array.prototype.forEach.call(rd.getElementsByTagName('Relationship'), function (r) { rels[r.getAttribute('Id')] = r.getAttribute('Target'); }); }
      var sheetIds = [];
      if (wbXml) {
        var wbd = parseXml(wbXml);
        if (wbd) Array.prototype.forEach.call(wbd.getElementsByTagName('sheet'), function (s) {
          var rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
          sheetIds.push(rid);
        });
      }
      var sheetPaths = [];
      if (relXml && sheetIds.length) {
        sheetIds.forEach(function (rid) { var t = rels[rid]; if (t) sheetPaths.push(t.charAt(0) === '/' ? t.slice(1) : ('xl/' + t.replace(/^\.\//, ''))); });
      }
      if (!sheetPaths.length) Object.keys(entries).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort().forEach(function (k) { sheetPaths.push(k); });
      var sheets = [];
      sheetPaths.forEach(function (path, si) {
        if (!entries[path]) return;
        var doc = parseXml(getText(path)); if (!doc) return;
        var rowMap = {}, maxRow = -1, maxCol = -1, rows = [];
        Array.prototype.forEach.call(doc.getElementsByTagName('row'), function (rowEl) {
          var ri = parseInt(rowEl.getAttribute('r'), 10) - 1; if (!isFinite(ri) || ri < 0) ri = rows.length;
          var arr = rowMap[ri] || (rowMap[ri] = []);
          Array.prototype.forEach.call(rowEl.getElementsByTagName('c'), function (c) {
            var ref = c.getAttribute('r'), ci = colIndex(ref); if (ci < 0) ci = arr.length;
            var t = c.getAttribute('t') || '', vEl = c.getElementsByTagName('v')[0], val = '';
            if (t === 'inlineStr') { var iss = c.getElementsByTagName('is')[0]; if (iss) Array.prototype.forEach.call(iss.getElementsByTagName('t'), function (t2) { val += t2.textContent || ''; }); }
            else if (vEl) {
              var raw = vEl.textContent || '';
              if (t === 's') val = shared[parseInt(raw, 10)] || '';
              else if (t === 'b') val = raw === '1' ? 'TRUE' : 'FALSE';
              else {
                var sIdx = parseInt(c.getAttribute('s'), 10), dinfo = isFinite(sIdx) ? dateStyles[sIdx] : null;
                if (dinfo && (t === '' || t === 'n') && raw !== '' && isFinite(Number(raw))) val = excelSerialText(parseFloat(raw), dinfo, date1904);
                else val = raw;
              }
            }
            arr[ci] = val; if (ci > maxCol) maxCol = ci;
          });
          if (ri > maxRow) maxRow = ri;
        });
        // 合并单元格：把左上角的值填充到整个合并区域
        var merges = doc.getElementsByTagName('mergeCell');
        Array.prototype.forEach.call(merges, function (mc) {
          var ref = mc.getAttribute('ref') || '', parts = ref.split(':'); if (parts.length !== 2) return;
          var c1 = colIndex(parts[0]), c2 = colIndex(parts[1]);
          var r1 = parseInt((/(\d+)$/.exec(parts[0]) || [])[1], 10) - 1, r2 = parseInt((/(\d+)$/.exec(parts[1]) || [])[1], 10) - 1;
          if (c1 < 0 || c2 < 0 || r1 < 0 || r2 < 0 || c2 < c1 || r2 < r1) return;
          var srcArr = rowMap[r1] || (rowMap[r1] = []);
          var srcVal = srcArr[c1] === undefined ? '' : srcArr[c1];
          for (var rr = r1; rr <= r2; rr++) {
            var ar = rowMap[rr] || (rowMap[rr] = []);
            for (var cc = c1; cc <= c2; cc++) ar[cc] = srcVal;
          }
          if (c2 > maxCol) maxCol = c2; if (r2 > maxRow) maxRow = r2;
        });
        for (var r = 0; r <= maxRow; r++) { var a = rowMap[r] || []; for (var c2 = 0; c2 <= maxCol; c2++) if (a[c2] === undefined) a[c2] = ''; rows.push(a); }
        sheets.push({ name: sheetNames[si] || ('Sheet' + (si + 1)), rows: rows });
      });
      if (!sheets.length) throw new Error('xlsx 中没有找到工作表');
      return sheets;
    });
  };
})();
GK.xlsxToTable = function (sheet) {
  var rows = (sheet && sheet.rows) || []; if (!rows.length) return { columns: [], rows: [] };
  var header = rows[0].map(function (h, i) { h = String(h == null ? '' : h).trim(); return h || ('列' + (i + 1)); });
  return { columns: header, rows: rows.slice(1).filter(function (r) { return r.some(function (c) { return String(c == null ? '' : c).trim() !== ''; }); }) };
};

/* ---------- 安全 JSON 解析：保留 64 位大整数（转成字符串并记录） ---------- */
GK.parseJsonSafe = function (text) {
  var s = String(text || ''), out = '', i = 0, inStr = false, bigs = [], esc = false;
  while (i < s.length) {
    var ch = s[i];
    if (inStr) {
      out += ch;
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      i++; continue;
    }
    if (ch === '"') { inStr = true; out += ch; i++; continue; }
    if ((ch === '-' || (ch >= '0' && ch <= '9')) && (i === 0 || !/[A-Za-z0-9_$]/.test(s[i - 1]))) {
      var m = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(s.slice(i));
      if (m) {
        var tok = m[0], isInt = !m[1] && !m[2];
        if (isInt) {
          var digits = (tok[0] === '-' ? tok.slice(1) : tok).replace(/^0+(?=\d)/, '');
          var safeMax = '9007199254740991';
          var isBig = digits.length > safeMax.length || (digits.length === safeMax.length && digits > safeMax);
          if (isBig) { bigs.push(tok); out += '"' + tok + '"'; i += tok.length; continue; }
        }
      }
    }
    out += ch; i++;
  }
  try { return { ok: true, value: JSON.parse(out), bigInts: bigs, rewritten: bigs.length ? out : null }; }
  catch (e) { return { ok: false, error: e.message, bigInts: bigs }; }
};

/* ---------- 随机 ---------- */
GK.mulberry32 = function (a) {
  a = a >>> 0;
  return function () {
    a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
GK.rand = function () {
  if (window.crypto && crypto.getRandomValues) {
    var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296;
  }
  return Math.random();
};
GK.randInt = function (min, max) { return Math.floor(GK.rand() * (max - min + 1)) + min; };

/* ---------- 表达式解析（战斗公式 / 成长曲线共用） ---------- */
GK.expr = (function () {
  var FUNCS = {
    min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round,
    abs: Math.abs, sqrt: Math.sqrt, pow: Math.pow, log: Math.log, exp: Math.exp,
    sin: Math.sin, cos: Math.cos, sign: Math.sign,
    clamp: function (v, a, b) { return Math.min(Math.max(v, a), b); },
    if: function (c, a, b) { return c ? a : b; }
  };
  var PREC = { '?': 1, '||': 2, '&&': 3, '==': 4, '!=': 4, '<': 5, '>': 5, '<=': 5, '>=': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7, '^': 8 };

  function tokenize(src) {
    var out = [], i = 0;
    while (i < src.length) {
      var c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) {
        var j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++;
        var num = parseFloat(src.slice(i, j));
        if (isNaN(num)) throw new Error('无法识别的数字：' + src.slice(i, j));
        out.push({ t: 'num', v: num }); i = j; continue;
      }
      if (/[A-Za-z_\u4e00-\u9fa5]/.test(c)) {
        var k = i; while (k < src.length && /[A-Za-z0-9_\u4e00-\u9fa5]/.test(src[k])) k++;
        out.push({ t: 'id', v: src.slice(i, k) }); i = k; continue;
      }
      var two = src.slice(i, i + 2);
      if (two === '<=' || two === '>=' || two === '==' || two === '!=' || two === '&&' || two === '||') {
        out.push({ t: 'op', v: two }); i += 2; continue;
      }
      if ('+-*/%^()<>=?:,!'.indexOf(c) >= 0) { out.push({ t: 'op', v: c }); i++; continue; }
      throw new Error('不支持的字符：' + c);
    }
    return out;
  }

  function run(src, vars) {
    vars = vars || {};
    var tokens = tokenize(String(src || '')), pos = 0;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }
    function expect(v) { var tk = next(); if (!tk || tk.v !== v) throw new Error('缺少 “' + v + '”'); }
    function primary() {
      var tk = next();
      if (!tk) throw new Error('公式不完整');
      if (tk.t === 'num') return tk.v;
      if (tk.t === 'id') {
        var name = tk.v;
        if (peek() && peek().v === '(') {
          next();
          var args = [];
          if (peek() && peek().v !== ')') {
            args.push(expr(0));
            while (peek() && peek().v === ',') { next(); args.push(expr(0)); }
          }
          expect(')');
          if (name === 'pi') return Math.PI;
          if (!FUNCS[name]) throw new Error('未知函数：' + name);
          return FUNCS[name].apply(null, args);
        }
        if (name === 'pi' || name === 'PI') return Math.PI;
        if (name === 'e' || name === 'E') return Math.E;
        if (Object.prototype.hasOwnProperty.call(vars, name)) return Number(vars[name]);
        throw new Error('未知变量：' + name);
      }
      if (tk.v === '(') { var v = expr(0); expect(')'); return v; }
      if (tk.v === '-') return -primary();
      if (tk.v === '+') return primary();
      if (tk.v === '!') return primary() ? 0 : 1;
      throw new Error('意外的符号：' + tk.v);
    }
    function expr(minPrec) {
      var left = primary();
      while (true) {
        var tk = peek();
        if (!tk || tk.t !== 'op') break;
        var op = tk.v, prec = PREC[op];
        if (!prec || prec < minPrec) break;
        if (op === '?') {
          next();
          var a = expr(0); expect(':');
          var b = expr(1);
          left = left ? a : b; continue;
        }
        next();
        var right = expr(op === '^' ? prec : prec + 1);
        switch (op) {
          case '+': left = left + right; break;
          case '-': left = left - right; break;
          case '*': left = left * right; break;
          case '/': left = left / right; break;
          case '%': left = left % right; break;
          case '^': left = Math.pow(left, right); break;
          case '<': left = left < right ? 1 : 0; break;
          case '>': left = left > right ? 1 : 0; break;
          case '<=': left = left <= right ? 1 : 0; break;
          case '>=': left = left >= right ? 1 : 0; break;
          case '==': left = left == right ? 1 : 0; break;
          case '!=': left = left != right ? 1 : 0; break;
          case '&&': left = left && right ? 1 : 0; break;
          case '||': left = left || right ? 1 : 0; break;
        }
      }
      return left;
    }
    var val = expr(0);
    if (pos < tokens.length) throw new Error('多余的符号：' + tokens[pos].v);
    if (typeof val !== 'number' || isNaN(val)) throw new Error('结果不是有效数字');
    return val;
  }
  return run;
})();

/* ---------- Canvas 绘图：直方图 / 折线（支持 HiDPI 与主题色） ---------- */
GK.plot = function (canvas, cfg) {
  if (!canvas) return;
  var w = Math.max(240, canvas.clientWidth || cfg.width || 520);
  var h = cfg.height || 220;
  var dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.height = h + 'px';
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  var cs = getComputedStyle(document.documentElement);
  var cLine = cs.getPropertyValue('--line').trim() || '#ddd';
  var cDim = cs.getPropertyValue('--dim').trim() || '#888';
  var cText = cs.getPropertyValue('--sub').trim() || '#555';
  var cAccent = cs.getPropertyValue('--accent').trim() || '#F2611A';
  var padL = 48, padR = 14, padT = 14, padB = 30;
  var pw = w - padL - padR, ph = h - padT - padB;
  var xMin = cfg.xMin, xMax = cfg.xMax;
  if (xMax <= xMin) xMax = xMin + 1;
  var yMin = cfg.yMin || 0;
  var yMax = cfg.yMax;
  if (!(yMax > yMin)) yMax = yMin + 1;
  function X(v) { return padL + (v - xMin) / (xMax - xMin) * pw; }
  function Y(v) { return padT + ph - (v - yMin) / (yMax - yMin) * ph; }
  var yTicks = cfg.yTicks || 4;
  ctx.font = '10px "JetBrains Mono", Consolas, monospace';
  ctx.textBaseline = 'middle';
  for (var i = 0; i <= yTicks; i++) {
    var yv = yMin + (yMax - yMin) * i / yTicks, yy = Y(yv);
    ctx.strokeStyle = cLine; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padL, Math.round(yy) + 0.5); ctx.lineTo(w - padR, Math.round(yy) + 0.5); ctx.stroke();
    ctx.fillStyle = cDim; ctx.textAlign = 'right';
    ctx.fillText(cfg.yFmt ? cfg.yFmt(yv) : GK.fmt(yv, yMax < 5 ? 2 : 0), padL - 7, yy);
  }
  var xTicks = cfg.xTicks || 5;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (var j = 0; j <= xTicks; j++) {
    var xv = xMin + (xMax - xMin) * j / xTicks, xx = X(xv);
    ctx.fillStyle = cDim;
    ctx.fillText(cfg.xFmt ? cfg.xFmt(xv) : GK.fmt(xv, 2), xx, padT + ph + 8);
  }
  // 柱
  if (cfg.bars && cfg.bars.length) {
    ctx.fillStyle = cfg.color || cAccent;
    ctx.globalAlpha = cfg.barAlpha == null ? 0.75 : cfg.barAlpha;
    cfg.bars.forEach(function (b) {
      var x1 = X(b.x0), x2 = X(b.x1), y = Y(b.h), y0 = Y(yMin);
      ctx.fillRect(x1 + 0.5, y, Math.max(1, x2 - x1 - 1), y0 - y);
    });
    ctx.globalAlpha = 1;
  }
  // 折线
  if (cfg.line && cfg.line.length > 1) {
    ctx.strokeStyle = cfg.lineColor || cAccent;
    ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    cfg.line.forEach(function (p, idx) {
      var px = X(p.x), py = Y(p.y);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    if (cfg.dots) {
      ctx.fillStyle = cfg.lineColor || cAccent;
      cfg.line.forEach(function (p) {
        ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3, 0, Math.PI * 2); ctx.fill();
      });
    }
  }
  // 竖线标记
  if (cfg.markers && cfg.markers.length) {
    cfg.markers.forEach(function (m) {
      var mx = X(m.x);
      ctx.strokeStyle = m.color || cText; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx, padT); ctx.lineTo(mx, padT + ph); ctx.stroke();
      ctx.setLineDash([]);
    });
  }
  // 轴线
  ctx.strokeStyle = cLine; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(padL + 0.5, padT); ctx.lineTo(padL + 0.5, padT + ph + 0.5); ctx.lineTo(w - padR, padT + ph + 0.5); ctx.stroke();
};

/* ---------- 颜色工具（多个美术工具共用） ---------- */
GK.color = {
  clamp255: function (v) { return Math.max(0, Math.min(255, Math.round(v))); },
  hexToRgb: function (hex) {
    hex = String(hex || '').trim().replace(/^#/, '');
    if (hex.length === 3 || hex.length === 4) hex = hex.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) return null;
    return {
      r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16),
      a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
    };
  },
  rgbToHex: function (r, g, b, a) {
    var h = '#' + [r, g, b].map(function (v) { return GK.color.clamp255(v).toString(16).padStart(2, '0'); }).join('').toUpperCase();
    if (a != null && a < 0.999) h += GK.color.clamp255(a * 255).toString(16).padStart(2, '0').toUpperCase();
    return h;
  },
  rgbToHsl: function (r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  },
  hslToRgb: function (h, s, l) {
    h = ((h % 360) + 360) % 360; s = GK.clamp(s, 0, 100) / 100; l = GK.clamp(l, 0, 100) / 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
  },
  rgbToHsv: function (r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0, s = max === 0 ? 0 : d / max, v = max;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: Math.round(h), s: Math.round(s * 100), v: Math.round(v * 100) };
  },
  rgbToHsbHsv: null,
  luminance: function (r, g, b) {
    var a = [r, g, b].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  },
  contrast: function (c1, c2) {
    var l1 = GK.color.luminance(c1.r, c1.g, c1.b), l2 = GK.color.luminance(c2.r, c2.g, c2.b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
};

/* ---------- v3.0 共用：CSV / Hex / 文件名 / 文本编码 ---------- */
GK.csvParse = function (text, delim) {
  text = String(text == null ? '' : text).replace(/^\uFEFF/, '');
  if (!text.trim()) return [];
  if (!delim) {
    var first = text.split(/\r?\n/)[0] || '';
    var cands = [',', '\t', ';', '|'];
    delim = ',';
    var best = -1;
    cands.forEach(function (d) { var n = first.split(d).length; if (n > best) { best = n; delim = d; } });
  }
  var rows = [], row = [], cur = '', q = false, i = 0;
  while (i < text.length) {
    var c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i += 2; continue; } q = false; i++; continue; }
      cur += c; i++; continue;
    }
    if (c === '"' && cur === '') { q = true; i++; continue; }
    if (c === delim) { row.push(cur); cur = ''; i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; i++; continue; }
    cur += c; i++;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(function (r) { return r.length > 1 || (r[0] || '').trim() !== ''; });
};
GK.csvEncode = function (rows, delim) {
  delim = delim || ',';
  function esc(v) {
    v = v == null ? '' : String(v);
    return /["\r\n]|^[ \t]|[ \t]$/.test(v) || v.indexOf(delim) >= 0 ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  return (rows || []).map(function (r) { return r.map(esc).join(delim); }).join('\r\n');
};
GK.hexToBytes = function (hex) {
  hex = String(hex || '').replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  if (hex.length % 2) hex = '0' + hex;
  var out = new Uint8Array(hex.length / 2);
  for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
};
GK.bytesToHex = function (u8, sep) {
  sep = sep == null ? ' ' : sep;
  return Array.prototype.map.call(u8, function (b) { return b.toString(16).padStart(2, '0').toUpperCase(); }).join(sep);
};
GK.b64ToBytes = function (s) {
  s = String(s || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  var bin = atob(s), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
GK.baseName = function (name) { return String(name || '').replace(/\.[^.]+$/, ''); };
GK.strHash = function (s) {
  s = String(s == null ? '' : s); var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
GK.strHash64 = function (s) {
  s = String(s == null ? '' : s); var h = 14695981039346656037n;
  for (var i = 0; i < s.length; i++) { h ^= BigInt(s.charCodeAt(i)); h = (h * 1099511628211n) & 0xFFFFFFFFFFFFFFFFn; }
  return h;
};
GK.toLua = function (v, indent) {
  indent = indent || '';
  var ni = indent + '  ';
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'number') return isFinite(v) ? String(v) : '0';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) {
    if (!v.length) return '{}';
    var simple = v.every(function (x) { return typeof x !== 'object' || x === null; });
    if (simple) return '{ ' + v.map(function (x) { return GK.toLua(x); }).join(', ') + ' }';
    return '{\n' + v.map(function (x) { return ni + GK.toLua(x, ni) + ','; }).join('\n') + '\n' + indent + '}';
  }
  var keys = Object.keys(v);
  if (!keys.length) return '{}';
  return '{\n' + keys.map(function (k) {
    var kk = /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : '[' + JSON.stringify(k) + ']';
    return ni + kk + ' = ' + GK.toLua(v[k], ni) + ',';
  }).join('\n') + '\n' + indent + '}';
};
GK.deepClone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
GK.diffJson = function (a, b, base, out) {
  base = base || ''; out = out || [];
  function typ(v) { return v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v; }
  var ta = typ(a), tb = typ(b);
  if (ta !== tb || (ta !== 'object' && ta !== 'array')) {
    if (JSON.stringify(a) !== JSON.stringify(b)) out.push({ path: base || '$', a: a, b: b, kind: base ? (a === undefined ? 'added' : b === undefined ? 'removed' : 'changed') : (JSON.stringify(a) === JSON.stringify(b) ? 'same' : 'changed') });
    return out;
  }
  if (ta === 'array') {
    var n = Math.max(a.length, b.length);
    for (var i = 0; i < n; i++) GK.diffJson(a[i], b[i], base + '[' + i + ']', out);
    return out;
  }
  var keys = {}, k;
  Object.keys(a).forEach(function (x) { keys[x] = 1; }); Object.keys(b).forEach(function (x) { keys[x] = 1; });
  Object.keys(keys).forEach(function (x) {
    if (!(x in a)) out.push({ path: (base ? base + '.' : '') + x, a: undefined, b: b[x], kind: 'added' });
    else if (!(x in b)) out.push({ path: (base ? base + '.' : '') + x, a: a[x], b: undefined, kind: 'removed' });
    else GK.diffJson(a[x], b[x], (base ? base + '.' : '') + x, out);
  });
  return out;
};