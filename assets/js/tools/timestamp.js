/* 时间戳双向转换 v2：手动单位（秒/毫秒/微秒/纳秒）+ 时区选择 + 文本日期输入 + 两时间戳求差 + 时间加减 + 实时倒计时 + 2038 溢出提醒 */
GK.registerTool('timestamp', function (root, ctx) {
  root.innerHTML = `
  <div class="tnote" id="tzInfo" style="margin-bottom:14px"></div>
  <div class="tgrid c2">
    <div class="tpanel">
      <div class="tpanel-h">① 时间戳 → 日期时间 <small>UNIX → DATE</small></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="margin:0;flex:1;min-width:140px"><span>时间戳 <em>支持小数与负数</em></span><input type="text" id="ts" class="mono" value="1798336800" placeholder="例如 1798336800 或 1798336800000"></label>
          <label class="f" style="margin:0;width:140px"><span>单位</span><select id="tsUnit"><option value="auto">自动识别</option><option value="s">秒（10 位）</option><option value="ms">毫秒（13 位）</option><option value="us">微秒（16 位）</option><option value="ns">纳秒（19 位）</option></select></label>
          <button class="btn sm" id="nowS">当前秒</button><button class="btn sm" id="nowMs">当前毫秒</button>
        </div>
        <div class="rowf" style="margin-top:8px;align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="margin:0;flex:1;min-width:160px"><span>显示时区 <em>海外服 / 跨时区活动</em></span><select id="tzSel"><option value="local">本机时区（自动）</option><option value="UTC">UTC</option><option value="Asia/Shanghai">Asia/Shanghai 北京时间</option><option value="Asia/Tokyo">Asia/Tokyo 东京</option><option value="Asia/Seoul">Asia/Seoul 首尔</option><option value="Asia/Singapore">Asia/Singapore 新加坡</option><option value="Asia/Kolkata">Asia/Kolkata 印度</option><option value="Europe/London">Europe/London 伦敦</option><option value="Europe/Paris">Europe/Paris 巴黎/柏林</option><option value="Europe/Moscow">Europe/Moscow 莫斯科</option><option value="America/New_York">America/New_York 纽约</option><option value="America/Los_Angeles">America/Los_Angeles 洛杉矶</option><option value="America/Sao_Paulo">America/Sao_Paulo 圣保罗</option><option value="Australia/Sydney">Australia/Sydney 悉尼</option></select></label>
          <span class="pill" id="unitPill">—</span>
        </div>
        <div class="tnote warn" id="y2038" style="margin-top:8px;display:none"></div>
        <div class="out" id="outA" style="margin-top:10px;min-height:180px"></div>
        <div class="rowf" style="margin-top:8px;align-items:center"><span class="pill" id="relPill">—</span><span class="hint" id="relHint" style="margin:0"></span></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpA">复制全部</button></div>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">② 日期时间 → 时间戳 <small>DATE → UNIX</small></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="margin:0;flex:1;min-width:180px"><span>文本日期时间 <em>直接输入：2026-12-27 10:00 或 2026/12/27 10:00:30，可带 Z / +08:00</em></span><input type="text" id="dtText" class="mono" placeholder="2026-12-27 10:00"></label>
          <label class="f" style="margin:0;flex:1;min-width:170px"><span>日期控件（本机时区）</span><input type="datetime-local" id="dt" step="0.001"></label>
          <button class="btn sm" id="nowBtn">此刻</button>
        </div>
        <div class="out" id="outB" style="margin-top:10px;min-height:170px"></div>
        <div class="btn-group" style="margin-top:8px"><button class="btn sm" id="cpB">复制全部</button><button class="btn sm ghost" id="useNowTs">填入①</button></div>
      </div>
    </div>
  </div>

  <div class="tgrid c2" style="margin-top:14px">
    <div class="tpanel">
      <div class="tpanel-h">两时间戳求差 <small>TIME DIFFERENCE</small><span class="ph-r"><span class="pill acc" id="diffPill">—</span></span></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="margin:0;flex:1;min-width:140px"><span>时间戳 A（较早/开始）</span><input type="text" id="diffA" class="mono" placeholder="例如 1798336800"></label>
          <label class="f" style="margin:0;flex:1;min-width:140px"><span>时间戳 B（较晚/结束）</span><input type="text" id="diffB" class="mono" placeholder="支持 1798336800 或 2026-12-27 10:00"></label>
        </div>
        <div class="out" id="diffOut" style="margin-top:10px;min-height:86px">填写两个时间戳（或日期文本），自动计算 B − A 的差值。</div>
      </div>
    </div>
    <div class="tpanel">
      <div class="tpanel-h">时间加减 <small>TIME ARITHMETIC</small><span class="ph-r"><span class="pill" id="calcPill">—</span></span></div>
      <div class="tpanel-b">
        <div class="rowf" style="align-items:flex-end;flex-wrap:wrap">
          <label class="f" style="margin:0;flex:1;min-width:140px"><span>基准（时间戳或日期文本）</span><input type="text" id="calcBase" class="mono" placeholder="留空则用上方 ① 的时间戳"></label>
          <label class="f" style="margin:0;width:78px"><span>运算</span><select id="calcOp"><option value="add">加 +</option><option value="sub">减 −</option></select></label>
          <label class="f" style="margin:0;width:86px"><span>数值</span><input type="number" id="calcAmt" value="7" step="any"></label>
          <label class="f" style="margin:0;width:100px"><span>单位</span><select id="calcUnit"><option value="day">天</option><option value="hour">小时</option><option value="minute">分钟</option><option value="second">秒</option><option value="week">周</option><option value="month">月（按日历）</option><option value="year">年（按日历）</option></select></label>
        </div>
        <div class="out" id="calcOut" style="margin-top:10px;min-height:86px">例如：活动结束时间 + 7 天，结果同时给出时间戳和各时区日期。</div>
      </div>
    </div>
  </div>

  <div class="tpanel" style="margin-top:14px">
    <div class="tpanel-h">批量转换 <small>BATCH</small>
      <span class="ph-r">
        <select id="batchMode" style="height:26px;padding:2px 6px;font-size:12px;width:auto"><option value="ts">时间戳 → 日期</option><option value="date">日期 → 时间戳</option></select>
        <select id="batchUnit" style="height:26px;padding:2px 6px;font-size:12px;width:auto"><option value="auto">单位自动</option><option value="s">秒</option><option value="ms">毫秒</option><option value="us">微秒</option><option value="ns">纳秒</option></select>
        <button class="btn sm" id="runBatch">转换</button>
        <button class="btn sm ghost" id="dlBatch">导出 CSV</button>
      </span>
    </div>
    <div class="tpanel-b">
      <div class="tgrid c2" style="gap:12px">
        <label class="f" style="margin:0"><span>每行一个时间戳 / 日期时间</span><textarea id="batchIn" class="code" style="min-height:110px" spellcheck="false" placeholder="1798336800&#10;1798336860000&#10;1798340400"></textarea></label>
        <div><div class="mini-label">转换结果 <span id="batchMeta"></span></div><div class="tbl-wrap" id="batchWrap" style="max-height:220px"><table class="tbl" id="batchTbl"></table></div></div>
      </div>
    </div>
  </div>`;

  var $ = function (s) { return root.querySelector(s); };
  var WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function p2(n, l) { return String(Math.abs(n)).padStart(l || 2, '0'); }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function fmtLocal(d, withMs) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + (withMs ? '.' + pad3(d.getMilliseconds()) : ''); }
  function fmtUTC(d, withMs) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()) + (withMs ? '.' + pad3(d.getUTCMilliseconds()) : ''); }
  function partsInZone(d, tz) {
    try {
      var dtf = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short', timeZoneName: 'shortOffset' });
      var parts = dtf.formatToParts(d), o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var hh = o.hour === '24' ? '00' : o.hour;
      return { str: o.year + '-' + o.month + '-' + o.day + ' ' + hh + ':' + o.minute + ':' + o.second + '.' + pad3(d.getUTCMilliseconds()), offset: o.timeZoneName || '', weekday: o.weekday || '' };
    } catch (e) { return { str: fmtUTC(d, true), offset: 'UTC', weekday: WD[d.getUTCDay()] }; }
  }
  function fmtZone(d, tz) {
    if (!tz || tz === 'local') return { str: fmtLocal(d, true), offset: 'UTC' + (-new Date(d).getTimezoneOffset() >= 0 ? '+' : '') + (-new Date(d).getTimezoneOffset() / 60), weekday: WD[d.getDay()], label: '本机时区' };
    var p = partsInZone(d, tz);
    return { str: p.str, offset: p.offset, weekday: p.weekday, label: tz };
  }
  function relTime(d) {
    var diff = Date.now() - d.getTime(), a = Math.abs(diff), s;
    if (a < 1000) return '刚刚';
    if (a < 60000) s = Math.floor(a / 1000) + ' 秒'; else if (a < 3600000) { s = Math.floor(a / 60000) + ' 分 ' + Math.floor((a % 60000) / 1000) + ' 秒'; }
    else if (a < 86400000) s = Math.floor(a / 3600000) + ' 小时 ' + Math.floor((a % 3600000) / 60000) + ' 分';
    else s = Math.floor(a / 86400000) + ' 天 ' + Math.floor((a % 86400000) / 3600000) + ' 小时';
    return diff >= 0 ? s + '前' : s + '后';
  }
  function localInputValue(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + '.' + pad3(d.getMilliseconds()); }
  var tz = '本机时区'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) { }
  var off = -new Date().getTimezoneOffset() / 60;
  function tzLabel() { return tz + '（UTC' + (off >= 0 ? '+' : '') + off + '）'; }
  function selTz() { return $('#tzSel').value || 'local'; }
  function updateTz() {
    var d = new Date();
    $('#tzInfo').innerHTML = '<b>本机时区：' + GK.esc(tzLabel()) + '</b> · 当前时间：' + fmtLocal(d, true) + ' · 秒时间戳 ' + Math.floor(Date.now() / 1000) + ' · 毫秒时间戳 ' + Date.now() + ' · <span style="color:var(--muted)">当前显示时区：' + GK.esc(selTz() === 'local' ? tzLabel() : selTz() + '（' + fmtZone(d, selTz()).offset + '）') + '</span>';
  }
  // 单位换算
  var UNIT_FACTOR = { s: 1000, ms: 1, us: 0.001, ns: 0.000001 };
  function detectUnit(num) {
    var a = Math.abs(num);
    if (a >= 1e17) return 'ns'; if (a >= 1e14) return 'us'; if (a >= 1e10) return 'ms'; return 's';
  }
  function tsToMs(raw, unitSel) {
    raw = String(raw || '').trim(); if (!/^-?\d+(\.\d+)?$/.test(raw)) return { err: '不是有效的时间戳数字' };
    var num = Number(raw), unit = unitSel && unitSel !== 'auto' ? unitSel : detectUnit(num);
    return { ms: num * UNIT_FACTOR[unit], unit: unit, num: num, auto: !unitSel || unitSel === 'auto' };
  }
  var UNIT_NAME = { s: '秒', ms: '毫秒', us: '微秒', ns: '纳秒' };
  function parseDateText(s) {
    s = String(s || '').trim(); if (!s) return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) { var r = tsToMs(s, 'auto'); return isFinite(r.ms) ? new Date(r.ms) : null; }
    // 显式时区：Z 或 ±HH:MM / ±HHMM
    if (/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) { var d0 = new Date(s.replace(' ', 'T')); return isNaN(d0.getTime()) ? null : d0; }
    var m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(s);
    if (!m) return null;
    var y = +m[1], mo = +m[2], da = +m[3], hh = +(m[4] || 0), mi = +(m[5] || 0), se = +(m[6] || 0), ms = m[7] ? +(m[7] + '00').slice(0, 3) : 0;
    var d = new Date(y, mo - 1, da, hh, mi, se, ms);
    if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da || d.getHours() !== hh || d.getMinutes() !== mi || d.getSeconds() !== se) return null;
    return d;
  }
  function y2038Warning(ms) {
    var sec = Math.floor(ms / 1000), limit = 2147483647;
    if (sec > limit) return '已超过 32 位有符号 Unix 时间戳上限（2038-01-19 03:14:07 UTC），32 位 int 会溢出为负数，老引擎/老协议需改用 64 位。';
    if (sec >= 2000000000) return '接近 2038 年问题：32 位有符号时间戳将在 2038-01-19 03:14:07 UTC（本地约 2038-01-19 11:14:07）溢出，仅剩约 ' + Math.ceil((limit - sec) / 86400) + ' 天。';
    return '';
  }

  var lastA = '', lastB = '';
  function fromTs() {
    var raw = $('#ts').value.trim(), out = $('#outA'), warn = $('#y2038');
    if (!raw) { out.textContent = '请输入时间戳'; lastA = ''; $('#unitPill').textContent = '—'; warn.style.display = 'none'; $('#relPill').textContent = '—'; return; }
    var r = tsToMs(raw, $('#tsUnit').value);
    if (r.err) { out.textContent = r.err; lastA = ''; $('#unitPill').textContent = '单位无效'; warn.style.display = 'none'; return; }
    var d = new Date(r.ms);
    if (isNaN(d.getTime())) { out.textContent = '时间戳超出可表示范围'; lastA = ''; warn.style.display = 'none'; return; }
    $('#unitPill').textContent = (r.auto ? '自动识别为 ' : '按 ') + UNIT_NAME[r.unit] + '（' + (r.unit === 's' ? '10' : r.unit === 'ms' ? '13' : r.unit === 'us' ? '16' : '19') + ' 位级）';
    var z = selTz(), fz = fmtZone(d, z), sec = Math.floor(r.ms / 1000);
    var w = y2038Warning(r.ms); if (w) { warn.style.display = ''; warn.textContent = w; } else warn.style.display = 'none';
    lastA = '[时间戳 → 日期]\n  输入识别：' + UNIT_NAME[r.unit] + (!r.auto ? '（手动指定）' : '（自动）') + ' · 原始值 ' + raw + '\n' +
      '  秒时间戳：' + (Math.round(r.ms / 10) / 100) + '\n  毫秒时间戳：' + (Math.round(r.ms * 100) / 100) + '\n  微秒时间戳：' + Math.round(r.ms * 1000) + '\n  纳秒时间戳：' + Math.round(r.ms * 1e6) + '\n' +
      '  本地时间：' + fmtLocal(d, true) + '\n  UTC 时间：' + fmtUTC(d, true) + '\n  ' + fz.label + ' 时间：' + fz.str + '（' + fz.offset + '）\n  ISO 8601：' + d.toISOString() + '\n  星期：' + fz.weekday + '\n  相对现在：' + relTime(d) + '\n  时区：' + (z === 'local' ? tzLabel() : z + ' ' + fz.offset);
    out.textContent = lastA;
    updateRel();
  }
  function updateRel() {
    var raw = $('#ts').value.trim(); if (!raw) { $('#relPill').textContent = '—'; return; }
    var r = tsToMs(raw, $('#tsUnit').value); if (r.err) { $('#relPill').textContent = '—'; return; }
    var d = new Date(r.ms); if (isNaN(d.getTime())) { $('#relPill').textContent = '—'; return; }
    var diff = d.getTime() - Date.now();
    $('#relPill').textContent = diff >= 0 ? ('距离现在还有 ' + relTime(d).replace('后', '')) : ('已过去 ' + relTime(d).replace('前', ''));
    $('#relHint').textContent = '实时倒计时每秒刷新 · 目标：' + fmtLocal(d, false);
  }
  function fromDate() {
    var v = $('#dt').value, out = $('#outB');
    if (!v) { out.textContent = '请输入或选择日期时间'; lastB = ''; return; }
    var d = new Date(v); if (isNaN(d.getTime())) { out.textContent = '日期时间无效'; lastB = ''; return; }
    var z = selTz(), fz = fmtZone(d, z), ms = d.getTime();
    lastB = '[日期 → 时间戳]\n  输入（本机时区）：' + fmtLocal(d, true) + '\n  秒时间戳：' + Math.floor(ms / 1000) + '\n  毫秒时间戳：' + ms + '\n  微秒时间戳：' + ms * 1000 + '\n  纳秒时间戳：' + ms * 1e6 + '\n  本地时间：' + fmtLocal(d, true) + '\n  UTC 时间：' + fmtUTC(d, true) + '\n  ' + fz.label + ' 时间：' + fz.str + '（' + fz.offset + '）\n  ISO 8601：' + d.toISOString() + '\n  星期：' + WD[d.getDay()] + '\n  相对现在：' + relTime(d) + '\n  时区：' + (z === 'local' ? tzLabel() : z + ' ' + fz.offset);
    out.textContent = lastB;
  }
  function syncDtTextFromPicker() { var v = $('#dt').value; if (!v) return; var d = new Date(v); if (!isNaN(d.getTime())) $('#dtText').value = fmtLocal(d, true); }
  function onDtText() {
    var s = $('#dtText').value.trim(); if (!s) return;
    var d = parseDateText(s);
    if (!d) { $('#outB').textContent = '文本日期无法解析：' + s + '\n支持格式：2026-12-27 10:00、2026/12/27 10:00:30.500、2026-12-27T10:00:00Z、2026-12-27T10:00:00+08:00'; lastB = ''; return; }
    $('#dt').value = localInputValue(d); fromDate();
  }
  $('#ts').addEventListener('input', fromTs);
  $('#tsUnit').addEventListener('change', fromTs);
  $('#tzSel').addEventListener('change', function () { updateTz(); fromTs(); fromDate(); calcDiff(); calcArith(); runBatch(); });
  $('#dt').addEventListener('input', function () { syncDtTextFromPicker(); fromDate(); });
  $('#dtText').addEventListener('input', onDtText);
  $('#nowS').onclick = function () { $('#ts').value = Math.floor(Date.now() / 1000); fromTs(); };
  $('#nowMs').onclick = function () { $('#ts').value = Date.now(); fromTs(); };
  $('#nowBtn').onclick = function () { var d = new Date(); $('#dt').value = localInputValue(d); syncDtTextFromPicker(); fromDate(); };
  $('#cpA').onclick = function () { if (lastA) GK.copy(lastA); else GK.toast('没有可复制的结果', 'err'); };
  $('#cpB').onclick = function () { if (lastB) GK.copy(lastB); else GK.toast('没有可复制的结果', 'err'); };
  $('#useNowTs').onclick = function () { if ($('#dt').value) { $('#ts').value = Math.floor(new Date($('#dt').value).getTime() / 1000); $('#tsUnit').value = 's'; fromTs(); } };

  // ---------- 求差 ----------
  function parseAnyTimeInput(raw) {
    raw = String(raw || '').trim(); if (!raw) return null;
    if (/^-?\d+(\.\d+)?$/.test(raw)) { var r = tsToMs(raw, 'auto'); return isNaN(r.ms) ? null : r.ms; }
    var d = parseDateText(raw); return d ? d.getTime() : null;
  }
  function splitDur(ms) {
    var neg = ms < 0; ms = Math.abs(ms);
    var day = Math.floor(ms / 86400000), rem = ms - day * 86400000, h = Math.floor(rem / 3600000); rem -= h * 3600000;
    var mi = Math.floor(rem / 60000); rem -= mi * 60000; var se = Math.floor(rem / 1000), mss = Math.round(rem - se * 1000);
    return (neg ? '−' : '') + day + ' 天 ' + h + ' 小时 ' + mi + ' 分 ' + se + ' 秒 ' + p2(mss, 3) + ' 毫秒';
  }
  function calcDiff() {
    var a = parseAnyTimeInput($('#diffA').value), b = parseAnyTimeInput($('#diffB').value), out = $('#diffOut');
    if (a == null || b == null) { out.textContent = '填写两个时间戳（或日期文本），自动计算 B − A 的差值。'; $('#diffPill').textContent = '—'; return; }
    var d = b - a, abs = Math.abs(d), z = selTz(), da = new Date(a), db = new Date(b);
    $('#diffPill').textContent = (d >= 0 ? '+' : '−') + (Math.abs(d) / 1000).toFixed(3) + ' 秒';
    out.textContent = '[B − A]\n  A：' + fmtZone(da, z).str + '\n  B：' + fmtZone(db, z).str + '\n  差值（B − A）：' + splitDur(d) + (d < 0 ? '（B 早于 A）' : '（B 晚于 A）') + '\n  总秒：' + (d / 1000) + '\n  总分钟：' + GK.round(d / 60000, 4) + '\n  总小时：' + GK.round(d / 3600000, 4) + '\n  总天数：' + GK.round(d / 86400000, 4) + '\n  毫秒：' + d;
  }
  $('#diffA').addEventListener('input', calcDiff); $('#diffB').addEventListener('input', calcDiff);

  // ---------- 加减 ----------
  function addMonths(d, n) {
    var y = d.getFullYear(), mo = d.getMonth() + n, day = d.getDate();
    var nd = new Date(y, mo, 1, d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
    var last = new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate();
    nd.setDate(Math.min(day, last)); return nd;
  }
  function calcArith() {
    var out = $('#calcOut'), baseRaw = $('#calcBase').value.trim();
    var base = baseRaw ? parseAnyTimeInput(baseRaw) : parseAnyTimeInput($('#ts').value);
    if (base == null) { out.textContent = '请填写基准时间（或先在上方①输入时间戳）。'; $('#calcPill').textContent = '—'; return; }
    var op = $('#calcOp').value, amt = parseFloat($('#calcAmt').value), unit = $('#calcUnit').value;
    if (!isFinite(amt)) { out.textContent = '请输入有效的数值'; $('#calcPill').textContent = '—'; return; }
    var signed = op === 'sub' ? -amt : amt, baseD = new Date(base), resD;
    if (unit === 'month') resD = addMonths(baseD, signed);
    else if (unit === 'year') resD = addMonths(baseD, signed * 12);
    else { var mult = { week: 7 * 86400000, day: 86400000, hour: 3600000, minute: 60000, second: 1000 }[unit]; resD = new Date(base + signed * mult); }
    if (isNaN(resD.getTime())) { out.textContent = '计算结果超出可表示范围'; return; }
    var z = selTz(), fz = fmtZone(resD, z), ms = resD.getTime(), unitName = { week: '周', day: '天', hour: '小时', minute: '分钟', second: '秒', month: '月', year: '年' }[unit];
    $('#calcPill').textContent = (op === 'add' ? '+' : '−') + amt + ' ' + unitName;
    var w = y2038Warning(ms);
    out.textContent = '[基准 ' + (op === 'add' ? '+' : '−') + ' ' + amt + ' ' + unitName + ']\n  基准时间：' + fmtZone(baseD, z).str + '（毫秒 ' + base + '）\n  结果时间：' + fz.str + '（' + fz.offset + '）\n  本地时间：' + fmtLocal(resD, true) + '\n  UTC 时间：' + fmtUTC(resD, true) + '\n  ISO 8601：' + resD.toISOString() + '\n  秒时间戳：' + Math.floor(ms / 1000) + '\n  毫秒时间戳：' + ms + '\n  星期：' + WD[resD.getDay()] + '\n  相对现在：' + relTime(resD) + (unit === 'month' || unit === 'year' ? '\n  说明：按月/年运算按日历计算，遇到目标月没有该日时自动落到当月最后一天。' : '') + (w ? '\n  提醒：' + w : '');
  }
  ['#calcBase', '#calcAmt'].forEach(function (s) { $(s).addEventListener('input', calcArith); });
  ['#calcOp', '#calcUnit'].forEach(function (s) { $(s).addEventListener('change', calcArith); });
  $('#ts').addEventListener('input', function () { if (!$('#calcBase').value.trim()) calcArith(); });

  // ---------- 批量 ----------
  var batchCsv = '';
  function runBatch() {
    var rawLines = $('#batchIn').value.split(/\r?\n/);
    var lines = [];
    rawLines.forEach(function (s, i) { var t = s.trim(); if (t) lines.push({ text: t, no: i + 1 }); });
    if (!lines.length) { $('#batchTbl').innerHTML = '<tbody><tr><td class="muted" style="padding:14px">请先输入内容</td></tr></tbody>'; $('#batchMeta').textContent = ''; batchCsv = ''; return; }
    var mode = $('#batchMode').value, bunit = $('#batchUnit').value, z = selTz(), ok = 0, bad = 0, zl = z === 'local' ? '本地' : z, badLines = [];
    var h = '<thead><tr><th>原行号</th><th>输入</th><th class="num">秒时间戳</th><th class="num">毫秒时间戳</th><th>本地时间</th><th>UTC 时间</th><th>' + esc(zl) + ' 时间</th></tr></thead><tbody>';
    var csv = ['row,input,seconds,milliseconds,local,utc,zone,zone_time'];
    lines.forEach(function (item) {
      var line = item.text, lineNo = item.no;
      var d = null;
      if (mode === 'ts') { var r = tsToMs(line, bunit); if (!r.err) d = new Date(r.ms); }
      else d = parseDateText(line);
      if (!d || isNaN(d.getTime())) {
        bad++; badLines.push(lineNo);
        h += '<tr><td class="num">' + lineNo + '</td><td class="mono">' + esc(line) + '</td><td colspan="5" style="color:var(--red)">第 ' + lineNo + ' 行无法解析</td></tr>';
        csv.push(lineNo + ',"' + line.replace(/"/g, '""') + '",' + ',,,,,');
        return;
      }
      ok++; var ms = d.getTime(), sec = Math.floor(ms / 1000), loc = fmtLocal(d, true), utc = fmtUTC(d, true), zf = fmtZone(d, z).str;
      h += '<tr><td class="num">' + lineNo + '</td><td class="mono">' + esc(line) + '</td><td class="num">' + sec + '</td><td class="num">' + ms + '</td><td class="mono">' + loc + '</td><td class="mono">' + utc + '</td><td class="mono">' + esc(zf) + '</td></tr>';
      csv.push([lineNo, '"' + line.replace(/"/g, '""') + '"', sec, ms, '"' + loc + '"', '"' + utc + '"', '"' + z + '"', '"' + zf + '"'].join(','));
    });
    h += '</tbody>'; $('#batchTbl').innerHTML = h;
    var badNote = bad ? '，失败 ' + bad + ' 行（第 ' + badLines.slice(0, 8).join('、') + (badLines.length > 8 ? ' 等' : '') + ' 行）' : '';
    $('#batchMeta').textContent = '成功 ' + ok + ' 行' + badNote + (mode === 'ts' ? ' · 单位：' + (bunit === 'auto' ? '自动识别' : UNIT_NAME[bunit]) : '');
    batchCsv = csv.join('\n');
  }
  function esc(s) { return GK.esc(s); }
  $('#runBatch').onclick = runBatch;
  $('#batchMode').onchange = runBatch;
  $('#batchUnit').onchange = runBatch;
  $('#batchIn').addEventListener('input', GK.debounce(runBatch, 250));
  $('#dlBatch').onclick = function () { if (!batchCsv) { GK.toast('请先转换', 'err'); return; } GK.download('timestamps.csv', '\ufeff' + batchCsv, 'text/csv;charset=utf-8'); };

  // 默认填入当前时间
  var now = new Date();
  $('#ts').value = Math.floor(now.getTime() / 1000);
  $('#dt').value = localInputValue(now); syncDtTextFromPicker();
  $('#batchIn').value = [Math.floor(now.getTime() / 1000), Math.floor(now.getTime() / 1000) - 3600, Math.floor(now.getTime() / 1000) + 86400].join('\n');
  $('#diffA').value = Math.floor(now.getTime() / 1000); $('#diffB').value = Math.floor(now.getTime() / 1000) + 7 * 86400;
  updateTz(); fromTs(); fromDate(); calcDiff(); calcArith(); runBatch();
  var tzTimer = setInterval(function () { updateTz(); updateRel(); }, 1000);
  ctx.onCleanup(function () { clearInterval(tzTimer); });
});