/* ============================================================
   Dev Toolbox · 外壳逻辑
   多标签页（每个工具一个常驻页面）/ 路由 / 资源管理器 / 检查器 /
   命令面板 / 风格与明暗 / 全屏 / 可拖动分栏
   ============================================================ */
(function () {
  'use strict';
  var TOOLS = GK.TOOLS, CATS = GK.CATS;
  var $ = GK.$, $$ = GK.$$;
  var esc = GK.esc;
  var icon = GK.icon;
  var seoFallback = document.getElementById('seoFallback');
  if (seoFallback && seoFallback.parentNode) seoFallback.parentNode.removeChild(seoFallback);

  GK.mounts = {};
  GK.loading = {};
  GK.registerTool = function (id, fn) { GK.mounts[id] = fn; };

  var IS_HTTP = /^https?:$/.test(location.protocol);
  var ROOT_URL = (function () {
    try { return new URL('.', document.baseURI).href; }
    catch (e) { return location.href.split('#')[0].replace(/[^\/]*$/, ''); }
  })();
  var els = {
    ws: document.getElementById('ws'),
    viewport: document.getElementById('viewport'),
    mobileGate: document.getElementById('mobileGate'),
    explorer: document.getElementById('explorer'),
    splitLeft: document.getElementById('splitLeft'),
    splitRight: document.getElementById('splitRight'),
    tree: document.getElementById('tree'),
    mbTabs: document.getElementById('mbTabs'),
    vpBody: document.getElementById('vpBody'),
    inspector: document.getElementById('inspector'),
    themePill: document.getElementById('themePill'),
    themeIcon: document.getElementById('themeIcon'),
    themeText: document.getElementById('themeText'),
    stylePill: document.getElementById('stylePill'),
    styleIcon: document.getElementById('styleIcon'),
    styleText: document.getElementById('styleText'),
    btnFocus: document.getElementById('btnFocus'),
    btnFull: document.getElementById('btnFull'),
    btnInsp: document.getElementById('btnInsp'),
    palette: document.getElementById('palette'),
    paletteInput: document.getElementById('paletteInput'),
    paletteList: document.getElementById('paletteList'),
    paletteScope: document.getElementById('paletteScope'),
    paletteCount: document.getElementById('paletteCount'),
    modal: document.getElementById('modal'),
    modalTitle: document.getElementById('modalTitle'),
    modalBody: document.getElementById('modalBody'),
    stWhere: document.getElementById('stWhere'),
    stTools: document.getElementById('stTools'),
    tabbarTip: document.getElementById('tabbarTip')
  };
  els.btnFocus.innerHTML = icon('focus');
  els.btnFull.innerHTML = icon('fullscreen');
  els.styleIcon.innerHTML = icon('style', 12);

  var legacyTheme = GK.store.get('theme', null);
  var initStyle = GK.store.get('style', null);
  if (initStyle !== 'default' && initStyle !== 'blueprint') initStyle = legacyTheme === 'blueprint' ? 'blueprint' : 'default';
  var initMode = GK.store.get('mode', null);
  if (initMode !== 'light' && initMode !== 'dark') initMode = legacyTheme === 'dark' ? 'dark' : 'light';
  var state = {
    view: 'home',
    filter: 'all',
    use: 'all',
    role: 'all',
    toolId: null,
    sort: GK.store.get('sort', 'rec'),
    style: initStyle,
    mode: initMode
  };
  var favs = {};
  (GK.store.get('favs', []) || []).forEach(function (id) { if (GK.byId(id)) favs[id] = true; });
  var recents = (GK.store.get('recents', []) || []).filter(function (id) { return !!GK.byId(id); });
  var selected = null;             // 首页默认不预选，只有用户主动点击 / 方向键后才高亮
  var expandedCats = {};           // 左侧树：分类展开状态

  /* ---------------- 标签页状态 ---------------- */
  var tabs = [];              // [{ key, toolId|null, tabEl, pane, cleanups:[], themeFns:[], mounted, themeDirty }]
  var activeKey = null;
  var homeTab = null;
  var homeFilter = 'all';
  var homeRendered = false;
  var mobileTabsEls = null;   // 窄屏标签收纳：当前标签常显，其余收进「▾ N 个标签」

  function tabByKey(key) {
    for (var i = 0; i < tabs.length; i++) if (tabs[i].key === key) return tabs[i];
    return null;
  }
  function saveTabs() {
    GK.store.set('tabs', tabs.filter(function (t) { return !!t.toolId; }).map(function (t) { return t.toolId; }));
    if (activeKey) GK.store.set('activeTab', activeKey);
  }
  function setHeadMeta(sel, val) { var el = document.querySelector(sel); if (el) el.setAttribute('content', val); }
  function setHeadCanonical(href) {
    var el = document.querySelector('link[rel="canonical"]');
    if (href) {
      if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el); }
      el.href = href;
    } else if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function updateDocumentTitle() {
    if (state.view === 'tool' && state.toolId) {
      var t = GK.byId(state.toolId);
      var title = (t ? t.name : '工具') + ' · 开发者工具盒 Dev Toolbox';
      var desc = t ? (t.desc + ' 面向' + t.roles + '，输入：' + t.input + '；输出：' + t.output + '。纯前端本地运行，免费使用。') : '';
      document.title = title;
      setHeadMeta('meta[name="description"]', desc);
      setHeadMeta('meta[property="og:title"]', title);
      setHeadMeta('meta[property="og:description"]', desc);
      setHeadMeta('meta[name="twitter:title"]', title);
      setHeadMeta('meta[name="twitter:description"]', desc);
      if (IS_HTTP && t) setHeadCanonical(urlForTool(t.id));
    } else {
      var homeTitle = '开发者工具盒 Dev Toolbox';
      if (state.view === 'home') {
        if (state.filter === 'fav') homeTitle = '收藏夹 · 开发者工具盒 Dev Toolbox';
        else if (state.filter.indexOf('cat:') === 0 && CATS[state.filter.slice(4)]) homeTitle = CATS[state.filter.slice(4)].name + '工具 · 开发者工具盒 Dev Toolbox';
      }
      document.title = homeTitle;
      var hd = '面向独立游戏策划、美术、程序的纯前端工具箱：67 个数值、文本、美术音频、地图、程序与项目协作工具，全部本地运行、免费开放。';
      setHeadMeta('meta[name="description"]', hd);
      setHeadMeta('meta[property="og:title"]', homeTitle);
      setHeadMeta('meta[property="og:description"]', '面向独立游戏策划、美术、程序的纯前端工具箱：67 个实用工具，全部本地运行、免费开放，打开浏览器即可使用。');
      setHeadMeta('meta[name="twitter:title"]', homeTitle);
      setHeadMeta('meta[name="twitter:description"]', '面向独立游戏策划、美术、程序的纯前端工具箱：67 个实用工具，全部本地运行、免费开放。');
      if (IS_HTTP) setHeadCanonical(urlForFilter(state.view === 'home' ? (state.filter || 'all') : 'all'));
    }
  }

  /* ---------------- 基础辅助 ---------------- */
  function saveFavs() { GK.store.set('favs', Object.keys(favs)); }
  function saveRecents() { GK.store.set('recents', recents); }
  function pushRecent(id) {
    recents = recents.filter(function (x) { return x !== id; });
    recents.unshift(id);
    if (recents.length > 8) recents.length = 8;
    saveRecents();
  }
  function filterName(f) {
    if (f === 'all') return '全部工具';
    if (f === 'fav') return '收藏夹';
    if (f.indexOf('cat:') === 0) return CATS[f.slice(4)].name;
    return '全部工具';
  }
  function filterHash(f) {
    if (f === 'all' || !f) return '#/';
    if (f.indexOf('cat:') === 0) return '#/cat/' + f.slice(4);
    return '#/' + f;
  }
  /* 网站模式（http/https）使用 History API 的独立地址；本地双击 file:// 仍用 hash */
  function urlForTool(id) {
    return IS_HTTP ? new URL('tool/' + encodeURIComponent(id) + '/', ROOT_URL).href : '#/tool/' + id;
  }
  function urlForFilter(f) {
    if (!IS_HTTP) return filterHash(f);
    if (!f || f === 'all') return ROOT_URL;
    if (f === 'fav') return new URL('fav/', ROOT_URL).href;
    if (f.indexOf('cat:') === 0) return new URL('cat/' + encodeURIComponent(f.slice(4)) + '/', ROOT_URL).href;
    return ROOT_URL;
  }
  function toolShareUrl(id, cfgObj) {
    var base = urlForTool(id);
    if (!cfgObj) return base;
    if (IS_HTTP) return base + '?cfg=' + encodeURIComponent(b64enc(JSON.stringify(cfgObj)));
    return location.href.split('#')[0] + '#/tool/' + id + '?cfg=' + b64enc(JSON.stringify(cfgObj));
  }
  function catClass(t) { return 'cat-' + (t.cat || 'dev'); }
  function catColor(t) { return (CATS[t.cat] || CATS.dev).color; }
  function roleColorClass(t) { return catClass(t); }
  function roleGroupOf(t) {
    var s = String((t.roles || '') + ' ' + (t.use || ''));
    if (/策划|制作人|运营|文案|系统|数值|关卡|战斗|任务|动作策划|动画策划/.test(s)) return '策划';
    if (/美术|UI|音效|动画|出图/.test(s)) return '美术';
    if (/程序|开发|技术|性能|QA|测试|服主|联机|网络/.test(s)) return '程序';
    return '其他';
  }
  function roleMatches(t, role) {
    if (!role || role === 'all') return true;
    var g = roleGroupOf(t);
    if (role === '其他') return g === '其他' || /项目管理|发布|本地化/.test(String(t.roles || ''));
    return g === role || String(t.roles || '').indexOf(role) >= 0;
  }
  var ROLE_OPTIONS = ['all', '策划', '美术', '程序', '其他'];
  function visibleTools() {
    var list = TOOLS.filter(function (t) {
      if (state.filter === 'fav') return !!favs[t.id];
      if (state.filter.indexOf('cat:') === 0) return t.cat === state.filter.slice(4);
      return true;
    });
    if (state.use && state.use !== 'all') list = list.filter(function (t) { return t.use === state.use; });
    if (state.role && state.role !== 'all') list = list.filter(function (t) { return roleMatches(t, state.role); });
    if (state.sort === 'az') {
      list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });
    } else if (state.sort === 'cat') {
      var order = Object.keys(CATS);
      list = list.slice().sort(function (a, b) {
        var d = order.indexOf(a.cat) - order.indexOf(b.cat);
        return d !== 0 ? d : a.no - b.no;
      });
    }
    return list;
  }

  /* ============================================================
     标签页：创建 / 激活 / 挂载 / 关闭
     ============================================================ */
  function createTabEl(t) {
    var el = document.createElement('div');
    el.className = 'mb-tab' + (t.toolId ? '' : ' home');
    el.setAttribute('role', 'tab');
    el.dataset.key = t.key;
    if (t.toolId) {
      var tt = GK.byId(t.toolId), cat = CATS[tt.cat];
      el.title = tt.name;
      el.innerHTML = '<i class="t-dot" style="background:' + cat.color + '"></i><span class="t-name">' + esc(tt.short) + '</span><button class="t-x" title="关闭标签页" aria-label="关闭标签页">' + icon('x', 9) + '</button>';
    } else {
      el.title = '工具箱 · 全部工具';
      el.innerHTML = '<i class="t-dot"></i><span class="t-name">工具箱首页</span>';
    }
    el.addEventListener('click', function (e) {
      if (e.target.closest('.t-x')) { e.stopPropagation(); closeTab(t.key); return; }
      onTabClick(t.key);
    });
    el.addEventListener('auxclick', function (e) {
      if (e.button === 1 && t.toolId) { e.preventDefault(); closeTab(t.key); }
    });
    el.addEventListener('contextmenu', function (e) {
      e.preventDefault(); showTabCtxMenu(t.key, e.clientX, e.clientY);
    });
    var moreWrap = (mobileTabsEls && mobileTabsEls.wrap) || document.getElementById('mbTabsMoreWrap');
    if (moreWrap && moreWrap.parentNode === els.mbTabs) els.mbTabs.insertBefore(el, moreWrap);
    else els.mbTabs.appendChild(el);
    t.tabEl = el;
    return el;
  }

  function initHomeTab() {
    homeTab = { key: 'home', toolId: null, cleanups: [], themeFns: [], mounted: true, themeDirty: false };
    createTabEl(homeTab);
    var pane = document.createElement('div');
    pane.className = 'tab-pane home-pane';
    pane.dataset.key = 'home';
    els.vpBody.appendChild(pane);
    homeTab.pane = pane;
    tabs.push(homeTab);
  }

  function createTab(toolId) {
    if (!toolId) return homeTab;
    var existing = tabByKey(toolId);
    if (existing) return existing;
    var t = GK.byId(toolId);
    if (!t) return null;
    var entry = { key: toolId, toolId: toolId, cleanups: [], themeFns: [], stateProviders: [], undoStack: [], lastSnap: null, applying: false, editOpen: false, mounted: false, themeDirty: false };
    createTabEl(entry);
    var pane = document.createElement('div');
    pane.className = 'tab-pane tool-pane';
    pane.dataset.key = toolId;
    pane.innerHTML = toolShellHTML(t);
    els.vpBody.appendChild(pane);
    entry.pane = pane;
    $('.js-toolHome', pane).onclick = function () { goHome('all'); };
    $('.js-toolFav', pane).onclick = function () { toggleFav(toolId); };
    tabs.push(entry);
    saveTabs();
    renderMobileTabs();
    return entry;
  }

  /* 窄屏（≤680px）：当前激活标签保持完整标题，其余标签收进「▾ N 个标签」下拉 */
  function tabLabelOf(tab) {
    if (!tab || !tab.toolId) return '工具箱首页';
    var tt = GK.byId(tab.toolId);
    return tt ? tt.short : tab.toolId;
  }
  function tabDotOf(tab) {
    if (!tab || !tab.toolId) return '';
    var tt = GK.byId(tab.toolId);
    return tt && CATS[tt.cat] ? CATS[tt.cat].color : '';
  }
  function closeMobileTabsMenu() {
    if (!mobileTabsEls) return;
    mobileTabsEls.wrap.classList.remove('open');
    mobileTabsEls.btn.setAttribute('aria-expanded', 'false');
  }
  function renderMobileTabs() {
    if (!mobileTabsEls) return;
    var others = tabs.filter(function (t) { return t.key !== activeKey; });
    mobileTabsEls.wrap.hidden = others.length === 0;
    mobileTabsEls.text.textContent = others.length + ' 个标签';
    if (!others.length) {
      mobileTabsEls.menu.innerHTML = '';
      closeMobileTabsMenu();
      return;
    }
    mobileTabsEls.menu.innerHTML = others.map(function (t) {
      var tt = t.toolId ? GK.byId(t.toolId) : null;
      var title = tt ? tt.name : '工具箱 · 全部工具';
      return '<button class="mb-tmore-item" type="button" role="menuitem" data-mtab="' + esc(t.key) + '" title="' + esc(title) + '"><i style="background:' + tabDotOf(t) + '"></i><span>' + esc(tabLabelOf(t)) + '</span></button>';
    }).join('');
  }
  function initMobileTabs() {
    if (!els.mbTabs || mobileTabsEls) return;
    var wrap = document.createElement('div');
    wrap.className = 'mb-tabs-more';
    wrap.id = 'mbTabsMoreWrap';
    wrap.hidden = true;
    wrap.innerHTML = '<button class="mb-tmore-btn" id="mbTabsMoreBtn" type="button" aria-haspopup="menu" aria-expanded="false" title="其他打开的标签页"><span class="mb-tmore-ar">▾</span><span id="mbTabsMoreText">0 个标签</span></button>' +
      '<div class="mb-tmore-menu" id="mbTabsMoreMenu" role="menu"></div>';
    els.mbTabs.appendChild(wrap);
    var btn = wrap.querySelector('#mbTabsMoreBtn');
    var menu = wrap.querySelector('#mbTabsMoreMenu');
    var text = wrap.querySelector('#mbTabsMoreText');
    mobileTabsEls = { wrap: wrap, btn: btn, menu: menu, text: text };
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = wrap.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      e.stopPropagation();
      var it = e.target.closest('[data-mtab]');
      if (!it) return;
      var key = it.getAttribute('data-mtab');
      closeMobileTabsMenu();
      onTabClick(key);
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('#mbTabsMoreWrap')) closeMobileTabsMenu();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMobileTabsMenu(); });
    renderMobileTabs();
  }

  function toolShellHTML(t) {
    var id = t.id, isFav = !!favs[id], cat = CATS[t.cat];
    return '<div class="tool-view ' + catClass(t) + '">' +
      '<div class="tool-head">' +
      '<div class="th-icon">' + icon(t.icon) + '</div>' +
      '<div class="th-main"><div class="th-title"><h2>' + esc(t.name) + '</h2></div>' +
      '<div class="th-meta"><span class="tm-cat" style="--cc:' + cat.color + '"><i></i>分类 · ' + esc(cat.name) + '</span><span>用途 · ' + esc(t.use) + '</span><span>岗位 · ' + esc(t.roles) + '</span></div>' +
      '<p>' + esc(t.desc) + '</p></div>' +
      '<div class="th-actions">' +
      '<button class="btn ghost sm js-toolFav' + (isFav ? ' on' : '') + '">★ <span class="lbl">' + (isFav ? '已收藏' : '收藏') + '</span></button>' +
      '<button class="btn ghost sm js-toolHome">← <span class="lbl">全部工具</span></button>' +
      '</div></div>' +
      '<div class="tool-ops js-toolOps">' +
      '<span class="ops-state" data-ops="saved">已保存</span>' +
      '<span class="ops-spacer"></span>' +
      '<button class="btn xs primary" data-ops="scheme-save" title="把当前整组参数保存成命名方案">保存方案</button>' +
      '<button class="btn xs" data-ops="undo" title="撤销上一步修改（Ctrl + Z）">撤销</button>' +
      '<button class="btn xs" data-ops="reset" title="清空当前工具参数，恢复默认">重置</button>' +
      '<span class="ops-drop" data-ops="scheme-drop"><button class="btn xs" data-ops="scheme-menu">方案 ▾</button><div class="ops-menu" data-ops="scheme-list"></div></span>' +
      '<span class="ops-drop" data-ops="more-drop"><button class="btn xs" data-ops="more-menu" title="导出、导入与分享">更多 ▾</button>' +
      '<div class="ops-menu ops-more" data-ops="more-list">' +
      '<button class="ops-mi" data-ops="export" title="导出当前参数为 JSON 配置文件">导出配置 JSON</button>' +
      '<button class="ops-mi" data-ops="import" title="从 JSON 配置文件导入参数">导入配置 JSON</button>' +
      '<button class="ops-mi" data-ops="share" title="复制带当前参数的分享链接">复制参数链接</button>' +
      '<span class="ops-m-sep" data-ops="chartsep"></span>' +
      '<button class="ops-mi" data-ops="charts" title="把当前工具里的所有图表导出为 PNG">导出全部图表 PNG</button>' +
      '<button class="ops-mi" data-ops="report" title="把当前参数、结果与图表整理成 Markdown 报告">导出 Markdown 报告</button>' +
      '</div></span>' +
      '<input type="file" data-ops="file" accept=".json,application/json" hidden>' +
      '</div>' +
      '<div class="tool-mount js-toolMount"><div class="empty-box">正在加载工具…</div></div></div>';
  }

  function ensureTool(id, cb) {
    if (GK.mounts[id]) return cb(null);
    if (GK.loading[id]) { GK.loading[id].push(cb); return; }
    GK.loading[id] = [cb];
    var s = document.createElement('script');
    s.src = 'assets/js/tools/' + id + '.js';
    s.onload = function () {
      var cbs = GK.loading[id] || []; delete GK.loading[id];
      cbs.forEach(function (f) { f(GK.mounts[id] ? null : 'not registered'); });
    };
    s.onerror = function () {
      var cbs = GK.loading[id] || []; delete GK.loading[id];
      cbs.forEach(function (f) { f('load error'); });
    };
    document.head.appendChild(s);
  }

  /* ============================================================
     v2.0 参数自动保存 / 撤销 / 方案 / 导出导入 / 分享链接
     ============================================================ */
  var pendingShare = null;
  function applyPendingShare(tab) {
    if (pendingShare && pendingShare.id === tab.toolId && pendingShare.state) {
      var st = pendingShare.state; pendingShare = null;
      var ok = applyState(tab, st, true);
      if (ok) GK.toast('已载入分享链接中的参数');
      return ok;
    }
    return false;
  }
  function b64enc(str) {
    try { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; }
  }
  function b64dec(s) {
    try {
      s = String(s).replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      return decodeURIComponent(escape(atob(s)));
    } catch (e) { return ''; }
  }
  function stateEls(tab) {
    var root = $('.js-toolMount', tab.pane);
    return root ? root.querySelectorAll('input,select,textarea') : [];
  }
  function collectFields(tab) {
    var out = {}, list = stateEls(tab), i = 0;
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'hidden') continue;
      if (el.closest('[data-nosave]')) continue;
      var key = el.id ? '#' + el.id : (el.name ? 'n:' + el.name : 'i:' + i);
      i++;
      out[key] = (el.type === 'checkbox' || el.type === 'radio') ? (el.checked ? 1 : 0) : el.value;
    }
    return out;
  }
  function restoreFields(tab, fields) {
    var list = stateEls(tab), i = 0, skip = [], changed = [];
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'hidden') continue;
      if (el.closest('[data-nosave]')) continue;
      var key = el.id ? '#' + el.id : (el.name ? 'n:' + el.name : 'i:' + i);
      i++;
      if (!Object.prototype.hasOwnProperty.call(fields, key)) { skip.push(el); continue; }
      var v = fields[key];
      if (el.type === 'checkbox' || el.type === 'radio') {
        var nv = !!v; if (el.checked !== nv) { el.checked = nv; changed.push(el); }
      } else {
        var sv = v == null ? '' : String(v);
        if (el.value !== sv) { el.value = sv; changed.push(el); }
      }
    }
    // 依次触发工具自身监听，重新计算
    changed.forEach(function (el) {
      try {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) {}
    });
    skip.forEach(function (el) {
      if (el.tagName === 'SELECT' && el.value) { try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} }
    });
  }
  function captureState(tab) {
    var fields = {}, custom = [], full = false;
    (tab.stateProviders || []).forEach(function (p) { if (p.full) full = true; });
    if (!full) fields = collectFields(tab);
    (tab.stateProviders || []).forEach(function (p) {
      try { custom.push(p.get ? p.get() : null); } catch (e) { custom.push(null); }
    });
    return { f: fields, p: custom };
  }
  function applyState(tab, st, save) {
    if (!st || typeof st !== 'object') return false;
    tab.applying = true;
    var provs = tab.stateProviders || [];
    var full = provs.some(function (p) { return p.full; });
    try {
      provs.forEach(function (p, i) {
        if (st.p && i < st.p.length && st.p[i] != null && p.set) {
          try { p.set(st.p[i]); } catch (e) { console.warn(e); }
        }
      });
      if (!full && st.f) restoreFields(tab, st.f);
    } finally {
      tab.applying = false;
    }
    tab.lastSnap = captureState(tab);
    if (save) {
      GK.toolStore(tab.toolId).set('state', tab.lastSnap);
      updateOpsState(tab, '已自动保存 ' + new Date().toTimeString().slice(0, 8));
    }
    return true;
  }
  function updateOpsState(tab, text, busy) {
    var el = $('.js-toolOps [data-ops="saved"]', tab.pane);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('busy', !!busy);
  }
  function commitToolState(tab) {
    if (!tab.mounted) return;
    tab.editOpen = false;
    tab.lastSnap = captureState(tab);
    GK.toolStore(tab.toolId).set('state', tab.lastSnap);
    updateOpsState(tab, '已自动保存 ' + new Date().toTimeString().slice(0, 8));
    refreshInspectorParams();
  }
  function pushUndo(tab) {
    if (!tab.lastSnap) return;
    var js = JSON.stringify(tab.lastSnap);
    var top = tab.undoStack[tab.undoStack.length - 1];
    if (top && JSON.stringify(top) === js) return;
    tab.undoStack.push(tab.lastSnap);
    if (tab.undoStack.length > 40) tab.undoStack.shift();
  }
  function undoLast(tab) {
    if (!tab.undoStack.length) { GK.toast('没有可撤销的修改'); return; }
    var prev = tab.undoStack.pop();
    applyState(tab, prev, true);
    GK.toast('已撤销上一步');
  }
  function getSchemes(id) {
    var v = GK.store.get('schemes.' + id, null);
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  }
  function setSchemes(id, obj) { GK.store.set('schemes.' + id, obj); }
  var FIELD_LABEL_OVERRIDES = { data: '配置数据', crossRules: '跨列条件', delim: '文本分隔符', sheetSel: '工作表' };
  var FIELD_HIDE_IDS = { sheetSel: 1, filePill: 1, fileLabel: 1, fileTables: 1 };
  // 参数摘要：只展示人类可读的中文标签；内部状态字段不直接抛给用户
  var PARAM_LABELS = {
    items: '权重物品表', groupCfg: '分组设置', trials: '模拟次数', seed: '随机种子', costPer: '单抽成本（币）',
    maxPull: '首次模拟上限（抽）', mcPlayers: '首次模拟玩家数', emptyOrder: '空掉落判定时机', tenMode: '十连计数方式',
    pityPriority: '保底优先级', emptyCountsPity: '空掉落计入保底', nodes: '对话节点', fontSize: '预览字号',
    cols: '列数', rows: '行数', zoom: '格子缩放', grid: '地形网格', objs: '地图对象',
    pts: '控制点', level: '当前等级', exp: '经验值', st: '状态机数据', vars: '变量', grad: '渐变',
    dir: '渐变方向', batch: '批量文本', type: '类型', cdfX: '累计概率查询点', w: '宽度', h: '高度',
    p: '参数', rooms: '房间数量', start: '起点', exit: '出口', fpsMode: '帧率模式', custom: '自定义帧率',
    mods: '性能调整', ms: '目标帧时间', angle: '角度', cx: '中心 X', cy: '中心 Y', space: '色彩空间',
    radShape: '径向形状', repeating: '重复铺开', stops: '渐变色标', color: '颜色', alpha: '透明度',
    pos: '色标位置', mid: '中点', ico: '图标参数', svgMulti: 'SVG 多尺寸', fit: '适配模式', bg: '背景',
    quality: '输出品质', sizes: '输出尺寸列表', specs: '规格列表', action: '当前动作',
    keyboard: '键盘映射', touch: '触屏布局', gamepad: '手柄映射', note: '备注', input: '输入内容',
    regex: '提取正则', preset: '预设', aspect: '屏幕比例', notch: '刘海 / 安全区', safe: '安全边距',
    controls: '操控控件', fields: '参数项', l: '左切片', r: '右切片', t: '上切片', b: '下切片',
    repeat: '平铺模式', pw: '预览宽度', ph: '预览高度', scale: '缩放', hex: '基准色', expMode: '扩展模式',
    cb: '色盲友好', count: '抽取 / 生成数量', hueSpread: '色相跨度', lightShift: '明度偏移', hueList: '色相列表',
    swatches: '色板', locked: '锁定颜色', end: '终点', dirs8: '八方向移动', noCorner: '禁止穿角',
    overlayAll: '显示全部路径', tool: '当前工具', density: '障碍密度', ext: '扩展设置', names: '参与名单',
    groups: '分组设置', noRepeat: '不重复抽取', excludeDrawn: '排除已抽中', target: '目标物品', qty: '目标数量',
    version: '发布版本', date: '发布日期', signer: '发布人', off: '屏幕外刷新', aoe: '范围击杀',
    order: '帧顺序', fmt: '输出格式', combos: '组合项', proj: '地图投影', csvLayer: 'CSV 地形层',
    events: '事件时间轴', total: '总时长', fps: '帧率', speed: '播放速度', editUnit: '编辑单位',
    loopOn: '循环播放', loopStart: '循环起点', loopEnd: '循环终点', stageW: '舞台宽度', stageH: '舞台高度',
    onion: '洋葱皮', onionN: '洋葱皮帧数', customTypes: '自定义类型', cur: '当前音频'
  };
  var PARAM_HIDE_KEYS = {
    uid: 1, selId: 1, selAsset: 1, sel: 1, selected: 1, sortKey: 1, sortDir: 1, view: 1, mode: 1, curObj: 1,
    nextId: 1, selectedId: 1, curTerrain: 1, outFmt: 1, outTab: 1, recent: 1, history: 1, lastList: 1, lastText: 1,
    usedSeed: 1, log: 1, drawn: 1, lastGroups: 1, snapA: 1, snapB: 1, lineW: 1, maxLines: 1, name: 1,
    fileLabel: 1, fileTables: 1
  };
  var PARAM_VALUE_LABELS = {
    emptyOrder: { before: '保底前（空掉会吞掉保底）', after: '保底后（保底不被空掉吞掉）' },
    tenMode: { draw: '按抽取次数（每 10 抽）', round: '按轮次（每 10 轮）' },
    pityPriority: { first_ten_hard_soft: '首抽 > 十连 > 硬保底 > 软保底', hard_soft_ten_first: '硬保底 > 软保底 > 十连 > 首抽' }
  };
  function cleanLabelText(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    $$('em', c).forEach(function (n) { n.remove(); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function fieldLabelMap(tab) {
    var map = {}, list = stateEls(tab), i = 0;
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'hidden') continue;
      if (el.closest('[data-nosave]')) continue;
      var key = el.id ? '#' + el.id : (el.name ? 'n:' + el.name : 'i:' + i);
      i++;
      var lbl = '';
      var wrap = el.closest('label');
      if (wrap) { var sp = wrap.querySelector('span'); lbl = sp ? cleanLabelText(sp) : cleanLabelText(wrap); }
      if (!lbl && el.id) { var l2 = tab.pane.querySelector('label[for="' + el.id + '"]'); if (l2) lbl = cleanLabelText(l2); }
      if (!lbl && el.id && FIELD_LABEL_OVERRIDES[el.id]) lbl = FIELD_LABEL_OVERRIDES[el.id];
      if (!lbl) lbl = el.getAttribute('aria-label') || '';
      if (!lbl && el.placeholder) lbl = String(el.placeholder).split(/[，。,；;\n（(]/)[0].trim();
      if (!lbl) lbl = key;
      map[key] = lbl.replace(/\s+/g, ' ').slice(0, 30);
    }
    return map;
  }
  function truncateDisplay(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    return s.slice(0, n - 1) + '…';
  }
  function fieldDisplayValue(tab, key, raw) {
    if (raw == null) return '';
    var m = /^#(.+)$/.exec(String(key)), el = null;
    if (m && tab && tab.pane) {
      try { el = tab.pane.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(m[1]) : m[1])); } catch (e) { el = null; }
    }
    if (el) {
      if (el.tagName === 'SELECT') {
        for (var i = 0; i < el.options.length; i++) if (String(el.options[i].value) === String(raw)) return el.options[i].textContent.trim();
      }
      if (el.type === 'checkbox' || el.type === 'radio') return raw ? '是' : '否';
    }
    var s = String(raw).replace(/\s+/g, ' ').trim();
    if (s === '') return '';
    if (m && m[1] === 'data') {
      var nLines = String(raw).split(/\r?\n/).filter(function (x) { return x.trim() !== ''; }).length;
      return nLines + ' 行 · ' + s;
    }
    return s;
  }
  function formatParamValue(key, v, stateObj, prov) {
    if (v == null) return '';
    var pvl = prov && prov.valueLabels && prov.valueLabels[key];
    if (pvl && pvl[String(v)] !== undefined) return pvl[String(v)];
    if (typeof v === 'boolean') return v ? '是' : '否';
    if (Array.isArray(v)) {
      if (key === 'items') {
        var gs = {};
        v.forEach(function (x) { if (x && x.group) gs[x.group] = 1; });
        var gn = Object.keys(gs).length;
        return v.length + ' 件' + (gn ? '（' + gn + ' 组）' : '');
      }
      if (key === 'nodes') return v.length + ' 个节点';
      if (key === 'objs') return v.length + ' 个对象';
      if (key === 'rows') return v.length + ' 行';
      if (key === 'events') return v.length + ' 个事件';
      if (key === 'stops') return v.length + ' 个色标';
      if (key === 'pts') return v.length + ' 个控制点';
      if (key === 'swatches') {
        var locked = 0; v.forEach(function (x) { if (x && x.locked) locked++; });
        return v.length + ' 色' + (locked ? '（锁定 ' + locked + '）' : '');
      }
      if (key === 'grid') return (stateObj && stateObj.cols ? stateObj.cols : '?') + '×' + (stateObj && stateObj.rows ? stateObj.rows : '?') + ' 格';
      return v.length + ' 项';
    }
    if (typeof v === 'object') {
      var ks = Object.keys(v);
      if (key === 'groupCfg') return ks.length ? ks.length + ' 组（' + ks.slice(0, 3).join('、') + (ks.length > 3 ? '…' : '') + '）' : '0 组';
      if (key === 'grid') {
        if (Array.isArray(v.grid)) return (v.cols || '?') + '×' + (v.rows || '?') + ' 格';
        return ks.length + ' 格';
      }
      return ks.length ? ks.length + ' 项' : '';
    }
    if (key === 'emptyCountsPity') return v ? '是' : '否';
    if (PARAM_VALUE_LABELS[key] && PARAM_VALUE_LABELS[key][String(v)] !== undefined) return PARAM_VALUE_LABELS[key][String(v)];
    var s = String(v).replace(/\s+/g, ' ').trim();
    if (!s || s === '[]' || s === '{}' || s === 'undefined' || s === 'null') return '';
    return s;
  }
  function collectParamEntries(tab, st) {
    st = st || captureState(tab);
    var out = [], labels = fieldLabelMap(tab), seen = {};
    function push(label, disp, full) {
      if (!label || !disp) return;
      var uniq = label, n = 2;
      while (seen[uniq]) uniq = label + ' ' + (n++);
      seen[uniq] = 1;
      out.push({ label: uniq, display: truncateDisplay(disp, 30), full: String(full == null ? disp : full) });
    }
    if (st && st.f) Object.keys(st.f).forEach(function (k) {
      var id = String(k).replace(/^#/, '');
      if (FIELD_HIDE_IDS[id]) return;
      var lbl = labels[k] || FIELD_LABEL_OVERRIDES[id] || '';
      if (!lbl || lbl.charAt(0) === '#' || lbl.indexOf('n:') === 0 || lbl.indexOf('i:') === 0) return;
      var full = fieldDisplayValue(tab, k, st.f[k]);
      if (full === '') return;
      push(lbl, full, full.length > 700 ? full.slice(0, 700) + '…' : full);
    });
    if (st && st.p) st.p.forEach(function (pv, i) {
      if (!pv || typeof pv !== 'object' || Array.isArray(pv)) return;
      var prov = (tab.stateProviders || [])[i] || {};
      var hide = typeof prov.hidden === 'function' ? (prov.hidden() || []) : (prov.hidden || []);
      var show = prov.show || [];
      var labels2 = typeof prov.labels === 'function' ? (prov.labels() || {}) : (prov.labels || {});
      Object.keys(pv).forEach(function (k) {
        if (hide.indexOf(k) >= 0) return;
        if (PARAM_HIDE_KEYS[k] && show.indexOf(k) < 0) return;
        var lbl = labels2[k] || PARAM_LABELS[k];
        if (!lbl) return;
        var disp = formatParamValue(k, pv[k], pv, prov);
        if (!disp) return;
        push(lbl, disp, disp);
      });
    });
    return out;
  }
  function flattenState(tab, st) {
    var out = {};
    collectParamEntries(tab, st).forEach(function (e) { out[e.label] = e.full; });
    return out;
  }
  function showCompare(tab) {
    var schemes = getSchemes(tab.toolId), names = Object.keys(schemes);
    if (!names.length) { GK.toast('还没有保存的方案'); return; }
    var cur = flattenState(tab, captureState(tab));
    var cols = [{ name: '当前参数', data: cur }];
    names.forEach(function (n) { cols.push({ name: n, data: flattenState(tab, schemes[n].state || schemes[n]) }); });
    var keys = [], seen = {};
    cols.forEach(function (c) { Object.keys(c.data).forEach(function (k) { if (!seen[k]) { seen[k] = 1; keys.push(k); } }); });
    var h = '<div class="ops-cmp-wrap"><table class="ops-cmp-tbl"><thead><tr><th>参数</th>' + cols.map(function (c) { return '<th>' + esc(c.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
    keys.forEach(function (k) {
      h += '<tr><td class="k">' + esc(k) + '</td>' + cols.map(function (c) { return '<td class="v">' + (Object.prototype.hasOwnProperty.call(c.data, k) ? esc(c.data[k]) : '—') + '</td>'; }).join('') + '</tr>';
    });
    h += '</tbody></table></div>';
    openModal('方案对比 · ' + esc(tab.toolId), h);
  }
  function renderSchemeMenu(tab) {
    var box = $('.js-toolOps [data-ops="scheme-list"]', tab.pane);
    if (!box) return;
    var schemes = getSchemes(tab.toolId), names = Object.keys(schemes);
    var h = '';
    if (!names.length) h = '<div class="ops-empty">还没有保存的方案。调好参数后点「保存方案」。</div>';
    else names.forEach(function (n) {
      h += '<div class="ops-row"><span class="ops-nm" title="' + esc(n) + '">' + esc(n) + '</span><button data-sch="load" data-name="' + encodeURIComponent(n) + '">载入</button><button data-sch="del" data-name="' + encodeURIComponent(n) + '">删除</button></div>';
    });
    h += '<div class="ops-cmp"><button data-sch="compare">对比全部方案</button></div>';
    box.innerHTML = h;
  }
  function saveScheme(tab) {
    var schemes = getSchemes(tab.toolId), names = Object.keys(schemes);
    var def = '方案 ' + (names.length + 1);
    var name = window.prompt('保存方案名称（同名会覆盖）：', def);
    if (name == null) return;
    name = name.trim();
    if (!name) { GK.toast('方案名称不能为空', 'err'); return; }
    schemes[name] = { at: Date.now(), state: captureState(tab) };
    setSchemes(tab.toolId, schemes);
    tab.schemeName = name;
    renderSchemeMenu(tab);
    GK.toast('已保存方案「' + name + '」（之后下载文件名会带项目/方案名-日期前缀）');
  }
  function exportConfig(tab) {
    var t = GK.byId(tab.toolId);
    var data = { app: 'Dev Toolbox', tool: tab.toolId, name: t ? t.name : tab.toolId, version: 2, at: new Date().toISOString(), state: captureState(tab) };
    GK.download(tab.toolId + '-配置.json', JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
    GK.toast('已导出配置文件');
  }
  function importConfigObject(tab, obj) {
    if (!obj || typeof obj !== 'object' || !obj.state) { GK.toast('配置文件格式不正确：缺少 state', 'err'); return false; }
    var ok = applyState(tab, obj.state, true);
    if (ok) { tab.undoStack = []; GK.toast('已导入配置'); }
    return ok;
  }
  function shareLink(tab) {
    var st = captureState(tab);
    GK.copy(toolShareUrl(tab.toolId, st));
  }
  function resetTool(tab) {
    GK.store.del('t.' + tab.toolId + '.state');
    cleanupTab(tab);
    tab.stateProviders = []; tab.undoStack = []; tab.lastSnap = null; tab.applying = false; tab.editOpen = false;
    tab.schemeName = '';
    var mountEl = $('.js-toolMount', tab.pane);
    mountEl.innerHTML = '<div class="empty-box">正在加载工具…</div>';
    tab.mounted = false; tab.ready = false;
    mountToolTab(tab);
    GK.toast('已重置为默认参数');
  }
  function setupToolOps(tab) {
    if (tab.opsBound) return;
    tab.opsBound = true;
    var bar = $('.js-toolOps', tab.pane), mountEl = $('.js-toolMount', tab.pane);
    bar.addEventListener('click', function (e) {
      var sb = e.target.closest('[data-sch]');
      if (sb) {
        var kind = sb.dataset.sch, nm = decodeURIComponent(sb.dataset.name || '');
        if (kind === 'compare') { showCompare(tab); $('[data-ops="scheme-drop"]', bar).classList.remove('open'); return; }
        var schemes = getSchemes(tab.toolId);
        if (kind === 'load' && schemes[nm]) {
          applyState(tab, schemes[nm].state || schemes[nm], true);
          tab.schemeName = nm;
          tab.undoStack = [];
          $('[data-ops="scheme-drop"]', bar).classList.remove('open');
          GK.toast('已载入方案「' + nm + '」');
        } else if (kind === 'del' && schemes[nm]) {
          delete schemes[nm]; setSchemes(tab.toolId, schemes); renderSchemeMenu(tab);
          GK.toast('已删除方案「' + nm + '」');
        }
        e.stopPropagation();
        return;
      }
      var b = e.target.closest('button[data-ops]');
      if (!b) return;
      var act = b.getAttribute('data-ops');
      if (act === 'undo') { undoLast(tab); return; }
      if (act === 'reset') { resetTool(tab); return; }
      if (act === 'scheme-save') { saveScheme(tab); return; }
      if (act === 'scheme-menu') {
        var drop = $('[data-ops="scheme-drop"]', bar);
        renderSchemeMenu(tab);
        $$('.ops-drop.open', bar).forEach(function (d) { if (d !== drop) d.classList.remove('open'); });
        drop.classList.toggle('open');
        e.stopPropagation();
        return;
      }
      if (act === 'more-menu') {
        var mdrop = $('[data-ops="more-drop"]', bar);
        $$('.ops-drop.open', bar).forEach(function (d) { if (d !== mdrop) d.classList.remove('open'); });
        mdrop.classList.toggle('open');
        e.stopPropagation();
        return;
      }
      if (act === 'export') { exportConfig(tab); closeOpsDrops(bar); return; }
      if (act === 'import') { closeOpsDrops(bar); $('[data-ops="file"]', bar).click(); return; }
      if (act === 'share') { shareLink(tab); closeOpsDrops(bar); return; }
      if (act === 'charts') { exportCharts(tab); closeOpsDrops(bar); return; }
      if (act === 'report') { exportReportZip(tab); closeOpsDrops(bar); return; }
    });
    $('[data-ops="file"]', bar).addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      GK.readFile(f, 'text').then(function (txt) {
        try { importConfigObject(tab, JSON.parse(txt)); } catch (err) { GK.toast('JSON 解析失败：' + (err.message || err), 'err'); }
      });
      e.target.value = '';
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-ops="scheme-drop"]') && !e.target.closest('[data-ops="more-drop"]')) closeOpsDrops(bar);
    });
    function onEdit(e) {
      if (tab.applying) return;
      if (!e.target || (e.target.closest && e.target.closest('[data-nosave]'))) return;
      if (!tab.editOpen) { tab.editOpen = true; pushUndo(tab); }
      updateOpsState(tab, '正在保存…', true);
      clearTimeout(tab.saveTimer);
      tab.saveTimer = setTimeout(function () { commitToolState(tab); }, 420);
      refreshInspectorParams();
    }
    mountEl.addEventListener('input', onEdit, true);
    mountEl.addEventListener('change', onEdit, true);
  }
  function makeCtx(t, tab) {
    tab.stateProviders = tab.stateProviders || [];
    var ctx = {
      tool: t, toolId: t.id,
      toast: GK.toast,
      copy: GK.copy,
      download: GK.download,
      readFile: GK.readFile,
      store: GK.toolStore(t.id),
      onCleanup: function (fn) { tab.cleanups.push(fn); },
      onTheme: function (fn) { tab.themeFns.push(fn); },
      registerState: function (provider) { tab.stateProviders.push(provider); },
      touchState: function (opts) {
        if (tab.applying) return;
        var noUndo = opts === true || (opts && opts.undo === false);
        if (!noUndo && !tab.editOpen) { tab.editOpen = true; pushUndo(tab); }
        updateOpsState(tab, '正在保存…', true);
        clearTimeout(tab.saveTimer);
        tab.saveTimer = setTimeout(function () { commitToolState(tab); }, 260);
      },
      exportConfig: function () { return captureState(tab); },
      importConfig: function (st) { return applyState(tab, st, true); },
      toastUndo: function () {},
      prompt: function (msg, def) { return window.prompt(msg, def); }
    };
    tab.ctx = ctx;
    return ctx;
  }

  function closeOpsDrops(bar) {
    if (!bar) return;
    $$('.ops-drop.open', bar).forEach(function (d) { d.classList.remove('open'); });
  }
  function updateOpsCapabilities(tab) {
    var bar = $('.js-toolOps', tab.pane);
    if (!bar) return;
    var hasCanvas = !!$('.js-toolMount canvas', tab.pane);
    ['charts', 'report', 'chartsep'].forEach(function (k) {
      var el = $('[data-ops="' + k + '"]', bar);
      if (el) el.style.display = hasCanvas ? '' : 'none';
    });
  }
  /* 把工具内常驻的大段说明折进“? 使用说明”，默认收起，不占首屏 */
  function applyGuideFolds(tab) {
    var root = $('.js-toolMount', tab.pane);
    if (!root) return;
    $$('.rule-box', root).forEach(function (box) {
      if (box.closest('.guide-fold')) return;
      var det = document.createElement('details');
      det.className = 'guide-fold';
      var lead = box.querySelector('.rule-lead');
      var sum = document.createElement('summary');
      var t = document.createElement('span'); t.className = 'gf-t'; t.textContent = lead ? '使用说明' : '说明';
      var q = document.createElement('span'); q.className = 'gf-q'; q.textContent = '?';
      var s = document.createElement('span'); s.className = 'gf-s'; s.textContent = lead ? lead.textContent.trim() : '结果口径与说明';
      var c = document.createElement('span'); c.className = 'gf-c';
      sum.appendChild(q); sum.appendChild(t); sum.appendChild(s); sum.appendChild(c);
      box.parentNode.insertBefore(det, box);
      det.appendChild(sum);
      det.appendChild(box);
    });
  }
  function mountToolTab(tab) {
    if (tab.mounted) return;
    tab.mounted = true;
    var id = tab.toolId, t = GK.byId(id);
    var mountEl = $('.js-toolMount', tab.pane);
    setupToolOps(tab);
    ensureTool(id, function (err) {
      if (!tabByKey(id) || tabByKey(id) !== tab) return; // 标签页已被关闭
      if (err || !GK.mounts[id]) {
        tab.mounted = false;
        mountEl.innerHTML = '<div class="tnote err"><b>工具加载失败：</b>找不到 assets/js/tools/' + id + '.js</div>';
        return;
      }
      try {
        var ret = GK.mounts[id](mountEl, makeCtx(t, tab));
        if (typeof ret === 'function') tab.cleanups.push(ret);
        applyGuideFolds(tab);
        updateOpsCapabilities(tab);
        // 恢复参数：优先分享链接里的配置，其次本机自动保存
        var restored = applyPendingShare(tab);
        if (!restored) {
          var saved = GK.toolStore(id).get('state', null);
          if (saved && typeof saved === 'object') {
            restored = applyState(tab, saved, false);
            if (restored) updateOpsState(tab, '已恢复上次参数', false);
          }
        }
        tab.lastSnap = captureState(tab);
        if (!restored) updateOpsState(tab, '已保存', false);
        tab.ready = true;
        refreshInspectorParams();
      } catch (e) {
        console.error(e);
        mountEl.innerHTML = '<div class="tnote err"><b>工具初始化出错：</b>' + esc(e && e.message ? e.message : String(e)) + '</div>';
      }
      if (!tab.ready) tab.ready = true;
      if (activeKey === id) requestAnimationFrame(function () { if (activeKey === id) redrawTab(tab); });
    });
  }

  function cleanupTab(tab) {
    (tab.cleanups || []).forEach(function (fn) { try { fn(); } catch (e) {} });
    tab.cleanups = []; tab.themeFns = [];
  }

  function redrawTab(tab) {
    tab.themeDirty = false;
    (tab.themeFns || []).slice().forEach(function (fn) { try { fn(state.mode); } catch (e) {} });
  }

  function activateTab(key) {
    var tab = tabByKey(key);
    if (!tab) return;
    activeKey = key;
    tabs.forEach(function (t) {
      var on = t.key === key;
      t.tabEl.classList.toggle('on', on);
      t.tabEl.setAttribute('aria-selected', on ? 'true' : 'false');
      t.pane.classList.toggle('on', on);
      // v4.1：只把当前激活面板挂载到 DOM，其余标签页面板保留在内存中（状态不丢）。
      // 这样多个工具即使有同名 id（runBtn / dlCsv 等），文档里也永远只有一份，避免误点隐藏页面。
      if (on) {
        if (t.pane.parentNode !== els.vpBody) els.vpBody.appendChild(t.pane);
      } else if (t.pane.parentNode) {
        t.pane.parentNode.removeChild(t.pane);
      }
    });
    if (tab.toolId) {
      state.view = 'tool'; state.toolId = tab.toolId;
      pushRecent(tab.toolId);
      mountToolTab(tab);
      if (tab.ready) applyPendingShare(tab);
    } else {
      state.view = 'home'; state.toolId = null;
      state.filter = homeFilter;
      selected = null;
      // 直接进入 /tool/<id>/ 或 /cat/... 的会话里首页可能还没渲染过；切回首页标签时必须补渲染，
      // 否则只会切换空面板（以前点首页标签 / 关掉工具标签后中间只剩点阵底）。
      if (!homeRendered) {
        renderHome();
        saveTabs();
        renderMobileTabs();
        try { tab.tabEl.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
        return;
      }
    }
    updateDocumentTitle();
    saveTabs();
    document.body.classList.toggle('home-view', !tab.toolId);
    renderTree(); renderChrome(); renderInspector(); updateMobileGate();
    renderMobileTabs();
    try { tab.tabEl.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
    var myKey = key;
    requestAnimationFrame(function () { if (activeKey === myKey) redrawTab(tab); });
  }

  function syncUrl(push) {
    var target = (activeKey && activeKey !== 'home') ? urlForTool(activeKey) : urlForFilter(homeFilter);
    if (IS_HTTP) {
      var cur = location.origin + location.pathname + location.search;
      if (cur === target) return;
      try { history[push ? 'pushState' : 'replaceState'](null, '', target); }
      catch (e) { location.hash = activeKey && activeKey !== 'home' ? '#/tool/' + activeKey : filterHash(homeFilter); }
      return;
    }
    var ht = activeKey && activeKey !== 'home' ? '#/tool/' + activeKey : filterHash(homeFilter);
    var curH = location.hash || '#/';
    if (curH === ht || (ht === '#/' && (curH === '#' || curH === ''))) return;
    if (push === false) { try { history.replaceState(null, '', ht); } catch (e) {} }
    else location.hash = ht;
  }
  function syncHash() { syncUrl(true); }
  function goHome(filter) {
    var f = filter || 'all';
    if (IS_HTTP) {
      var target = urlForFilter(f);
      if (location.origin + location.pathname + location.search === target) { onRoute(); return; }
      try { history.pushState(null, '', target); } catch (e) { location.href = target; return; }
      onRoute();
    } else {
      var h = filterHash(f);
      if (location.hash === h) onRoute(); else location.hash = h;
    }
  }
  function navigateToUrl(url, replace) {
    if (!IS_HTTP) { location.href = url; return; }
    try { history[replace ? 'replaceState' : 'pushState'](null, '', url); }
    catch (e) { location.href = url; return; }
    onRoute();
  }

  function onTabClick(key) {
    var tab = tabByKey(key);
    if (!tab) return;
    // 首页标签统一走 goHome('all')（pushState + onRoute）：无论当前是工具页还是 /cat/xxx/ 分类页，
    // 点「工具箱首页」都回到全部工具首页，且即使首页尚未渲染，onRoute 也会调用 renderHome()。
    if (!tab.toolId) { goHome('all'); closeMobileTabsMenu(); return; }
    if (activeKey !== key) activateTab(key);
    syncUrl(true);
    closeMobileTabsMenu();
    renderMobileTabs();
  }

  function closeTab(key) {
    var tab = tabByKey(key);
    if (!tab || !tab.toolId) return;
    var idx = tabs.indexOf(tab);
    var wasActive = activeKey === key;
    cleanupTab(tab);
    if (tab.pane && tab.pane.parentNode) tab.pane.parentNode.removeChild(tab.pane);
    if (tab.tabEl && tab.tabEl.parentNode) tab.tabEl.parentNode.removeChild(tab.tabEl);
    tabs.splice(idx, 1);
    if (wasActive) {
      var next = tabs[Math.min(idx, tabs.length - 1)] || homeTab;
      activateTab(next.key);
      syncUrl(false);
    } else {
      saveTabs();
      renderMobileTabs();
    }
  }
  function closeActiveTab() {
    if (activeKey && activeKey !== 'home') closeTab(activeKey);
    else GK.toast('首页是固定标签页，不能关闭');
  }
  function closeToolTabs(keepKey, label) {
    var closed = 0;
    tabs.slice().forEach(function (tab) {
      if (!tab.toolId) return;
      if (keepKey && tab.key === keepKey) return;
      cleanupTab(tab);
      if (tab.pane && tab.pane.parentNode) tab.pane.parentNode.removeChild(tab.pane);
      if (tab.tabEl && tab.tabEl.parentNode) tab.tabEl.parentNode.removeChild(tab.tabEl);
      var i = tabs.indexOf(tab); if (i >= 0) tabs.splice(i, 1);
      closed++;
    });
    if (!closed) { GK.toast(keepKey ? '没有其他可关闭的工具标签页' : '没有打开的工具标签页'); return; }
    var target = keepKey && tabByKey(keepKey) ? keepKey : (tabByKey(activeKey) ? activeKey : 'home');
    if (target !== activeKey || !tabByKey(activeKey)) { activateTab(target); syncUrl(false); }
    else saveTabs();
    renderMobileTabs();
    hideTabCtxMenu();
    GK.toast(label === 'all' ? '已关闭全部 ' + closed + ' 个工具标签页' : '已关闭其他 ' + closed + ' 个工具标签页');
  }
  function closeOtherTabs() { closeToolTabs(activeKey && activeKey !== 'home' ? activeKey : 'home', 'others'); }
  function closeAllTabs() { closeToolTabs(null, 'all'); }
  var tabCtxEl = null;
  function hideTabCtxMenu() { if (tabCtxEl && tabCtxEl.parentNode) tabCtxEl.parentNode.removeChild(tabCtxEl); tabCtxEl = null; }
  function showTabCtxMenu(key, x, y) {
    hideTabCtxMenu();
    var tab = tabByKey(key); if (!tab) return;
    var el = document.createElement('div');
    el.className = 'tab-ctx';
    var h = '';
    if (tab.toolId) h += '<button data-tabact="close">关闭当前</button>';
    h += '<button data-tabact="others">关闭其他</button>';
    h += '<button data-tabact="all">关闭全部</button>';
    el.innerHTML = h;
    document.body.appendChild(el);
    var w = el.offsetWidth || 120, hh = el.offsetHeight || 90;
    el.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, x)) + 'px';
    el.style.top = Math.max(6, Math.min(window.innerHeight - hh - 6, y)) + 'px';
    tabCtxEl = el;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tabact]'); if (!b) return;
      e.stopPropagation();
      var act = b.dataset.tabact;
      hideTabCtxMenu();
      if (act === 'close') closeTab(key);
      else if (act === 'others') closeToolTabs(key === 'home' ? 'home' : key, 'others');
      else closeAllTabs();
    });
  }
  document.addEventListener('click', hideTabCtxMenu);

  function openTool(id) {
    if (!GK.byId(id)) return;
    if (!tabByKey(id)) createTab(id);
    if (activeKey !== id) activateTab(id);
    var target = urlForTool(id);
    var cur = IS_HTTP ? (location.origin + location.pathname + location.search) : (location.href);
    if (IS_HTTP ? cur !== target : (location.hash !== '#/tool/' + id)) syncUrl(true);
  }

  function restoreTabs() {
    var saved = GK.store.get('tabs', []);
    if (!Array.isArray(saved)) return;
    var n = 0;
    saved.forEach(function (id) {
      if (n >= 12) return;
      if (GK.byId(id) && !tabByKey(id)) { createTab(id); n++; }
    });
  }

  /* ---------------- 界面风格与明暗（两个独立维度） ---------------- */
  var STYLES = ['default', 'blueprint'];
  var STYLE_META = {
    default: { name: '默认风格', short: '默认', tip: '默认风格（引擎编辑器）' },
    blueprint: { name: '蓝图键帽', short: '蓝图键帽', tip: '蓝图键帽' }
  };
  var MODE_META = {
    light: { short: '明亮', label: '明亮模式', icon: 'sun' },
    dark: { short: '黑暗', label: '黑暗模式', icon: 'moon' }
  };
  function applyAppearance(style, mode, silent) {
    if (STYLES.indexOf(style) < 0) style = 'default';
    if (mode !== 'dark') mode = 'light';
    state.style = style;
    state.mode = mode;
    document.documentElement.setAttribute('data-style', style);
    document.documentElement.setAttribute('data-theme', mode);
    var mm = MODE_META[mode], sm = STYLE_META[style];
    els.themeText.textContent = mm.short;
    els.themeIcon.innerHTML = icon(mm.icon, 11);
    els.themePill.title = '当前：' + sm.tip + ' · ' + mm.label + ' · 点击切换明亮 / 黑暗';
    els.styleText.textContent = sm.short;
    els.stylePill.title = '当前风格：' + sm.tip + ' · 点击切换为' + (style === 'default' ? '蓝图键帽' : '默认风格');
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', mode === 'dark' ? '#141619' : (style === 'blueprint' ? '#EEF4FB' : '#EDEFF2'));
    GK.store.set('style', style);
    GK.store.set('mode', mode);
    if (legacyTheme !== null) { try { localStorage.removeItem('gk.theme'); } catch (e) {} legacyTheme = null; }
    $$('.menu-drop [data-act^="style-"]').forEach(function (b) {
      b.classList.toggle('cur', b.getAttribute('data-act') === 'style-' + style);
    });
    if (!silent) {
      tabs.forEach(function (t) {
        if (t.key === activeKey) redrawTab(t); else t.themeDirty = true;
      });
    }
  }
  function toggleMode() {
    var next = state.mode === 'dark' ? 'light' : 'dark';
    applyAppearance(state.style, next);
    GK.toast(MODE_META[next].label);
  }
  function setStyle(style) {
    if (STYLES.indexOf(style) < 0) style = 'default';
    if (style === state.style) return;
    applyAppearance(style, state.mode);
    GK.toast('已切换到' + STYLE_META[style].name + '（' + MODE_META[state.mode].label + '）');
  }
  function cycleStyle() {
    setStyle(state.style === 'default' ? 'blueprint' : 'default');
  }

/* ---------------- 资源管理器（可展开的树） ---------------- */
  function renderTree() {
    var curTool = state.view === 'tool' ? GK.byId(state.toolId) : null;
    var h = '<div class="tree-title">浏览</div>';
    h += '<a class="tree-item ' + (state.view === 'home' && state.filter === 'all' ? 'on' : '') + '" href="' + urlForFilter('all') + '" data-nav="1"><span class="tree-ico">' + icon('grid', 13) + '</span>全部工具 <b>' + TOOLS.length + '</b></a>';
    h += '<div class="tree-title">分类 <span class="tt-note">可展开</span></div>';
    Object.keys(CATS).forEach(function (key) {
      var c = CATS[key], list = TOOLS.filter(function (t) { return t.cat === key; });
      var onCat = (state.view === 'home' && state.filter === 'cat:' + key) || (curTool && curTool.cat === key);
      var open = !!expandedCats[key];
      if (onCat && expandedCats[key] === undefined) open = true;
      h += '<div class="tree-group' + (open ? ' open' : '') + '">' +
        '<div class="tree-row' + (onCat ? ' oncat' : '') + '">' +
        '<button class="tree-caret" data-caret="' + key + '" title="' + (open ? '收起' : '展开') + '分类" aria-label="展开或收起分类">' + icon(open ? 'chevRight' : 'chevRight', 10) + '</button>' +
        '<a class="tree-item indent' + (state.view === 'home' && state.filter === 'cat:' + key ? ' on' : '') + '" href="' + urlForFilter('cat:' + key) + '" data-nav="1"><span class="f" style="background:' + c.color + '"></span>' + c.short + ' <b>' + list.length + '</b></a>' +
        '</div>';
      if (open) {
        h += '<div class="tree-children">' + list.map(function (t) {
          return '<a class="tree-tool' + (state.view === 'tool' && state.toolId === t.id ? ' on' : '') + '" href="' + urlForTool(t.id) + '" data-nav="1" title="' + esc(t.name) + '">' + esc(t.short) + '</a>';
        }).join('') + '</div>';
      }
      h += '</div>';
    });
    h += '<div class="tree-sep"></div><div class="tree-title">最近使用 <span class="tt-note">' + recents.length + ' / 8</span></div>';
    if (!recents.length) h += '<div class="tree-empty">还没有打开过工具</div>';
    else recents.slice(0, 8).forEach(function (id) {
      var t = GK.byId(id);
      if (!t) return;
      h += '<a class="tree-item' + (state.view === 'tool' && state.toolId === id ? ' on' : '') + '" href="' + urlForTool(id) + '" data-nav="1" title="' + esc(t.name) + '"><span class="f" style="background:' + catColor(t) + '"></span>' + esc(t.short) + '</a>';
    });
    h += '<div class="tree-sep"></div><div class="tree-title">收藏夹 <span class="tt-note">' + Object.keys(favs).length + '</span></div>';
    var favList = TOOLS.filter(function (t) { return favs[t.id]; });
    if (!favList.length) h += '<div class="tree-empty">按 F 或点星标收藏当前工具</div>';
    else favList.forEach(function (t) {
      h += '<a class="tree-item' + (state.view === 'tool' && state.toolId === t.id ? ' on' : '') + '" href="' + urlForTool(t.id) + '" data-nav="1" title="' + esc(t.name) + '"><span class="favdot">★</span>' + esc(t.short) + '</a>';
    });
    els.tree.innerHTML = h;
  }
  if (els.tree) {
    els.tree.addEventListener('click', function (e) {
      var b = e.target.closest('[data-caret]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var k = b.getAttribute('data-caret');
      expandedCats[k] = !expandedCats[k];
      renderTree();
    });
  }

  /* ---------------- 手机端：工具页给干净的“请在电脑上使用”提示页 ---------------- */
  function isNarrowScreen() {
    try { return window.matchMedia('(max-width: 680px)').matches; } catch (e) { return window.innerWidth <= 680; }
  }
  function updateMobileGate() {
    if (!els.mobileGate || !els.viewport) return;
    var on = isNarrowScreen() && state.view === 'tool' && !!GK.byId(state.toolId);
    els.mobileGate.hidden = !on;
    els.viewport.classList.toggle('mobile-gate-on', on);
    document.body.classList.toggle('mobile-tool-gate', on);
    if (!on) return;
    var t = GK.byId(state.toolId);
    if (!t) return;
    var title = document.getElementById('mgTitle'), desc = document.getElementById('mgDesc');
    if (title) title.textContent = '「' + t.short + '」请在电脑上使用';
    if (desc) desc.textContent = '这个工具属于「' + (CATS[t.cat] ? CATS[t.cat].name : '工具') + '」，为桌面工作区设计；手机屏幕上表格和画布会挤在一起，无法完整操作。把链接发到电脑上打开即可使用，参数与结果会自动保存在本机。';
  }
  function initMobileGate() {
    if (!els.mobileGate) return;
    var copyBtn = document.getElementById('mgCopy');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      if (state.toolId) { GK.copy(urlForTool(state.toolId)); GK.toast('已复制工具链接，到电脑浏览器打开即可'); }
    });
  }

  /* ---------------- 顶部标题 / 状态栏 ---------------- */
  function renderChrome() {
    if (state.view === 'home') {
      els.stWhere.textContent = state.filter === 'fav' ? '收藏夹' : state.filter.indexOf('cat:') === 0 ? '分类 · ' + filterName(state.filter) : '全部工具';
      els.stWhere.title = '当前位置';
    } else {
      var t = GK.byId(state.toolId);
      els.stWhere.textContent = t ? t.short : '工具';
      els.stWhere.title = t ? t.name : '';
    }
    els.stTools.textContent = TOOLS.length + ' 个工具 · ' + Object.keys(CATS).length + ' 个分类';
    if (els.paletteCount) els.paletteCount.textContent = '共 ' + TOOLS.length + ' 个工具';
    document.body.classList.toggle('home-view', state.view === 'home');
    updateMobileGate();
  }

  /* ---------------- 首页 ---------------- */
  function selhudHTML() {
    if (state.view !== 'home' || !selected) return '';
    var t = GK.byId(selected);
    if (!t) return '';
    return '<div class="selhud"><span class="tagx">已选中</span> <b>' + esc(t.name) + '</b> <span>· ' + esc(t.use) + '</span> <kbd>Enter</kbd> 打开 <kbd>F</kbd> ' + (favs[t.id] ? '取消收藏' : '收藏') + ' <kbd>Esc</kbd> 取消</div>';
  }
  function updateSelHud() {
    var pane = homeTab.pane;
    var old = $('.selhud', pane);
    var html = selhudHTML();
    if (old) { if (html) old.outerHTML = html; else old.remove(); }
    else if (html) {
      var filters = $('.home-filters', pane);
      if (filters) filters.insertAdjacentHTML('beforebegin', html);
    }
  }
  function cardHTML(t) {
    var isFav = !!favs[t.id], col = catColor(t);
    return '<a class="card ' + catClass(t) + (t.id === selected ? ' sel' : '') + '" style="--cc:' + col + '" href="' + urlForTool(t.id) + '" data-nav="1" data-id="' + t.id + '" draggable="false">' +
      '<div class="card-top"><div class="ico">' + icon(t.icon) + '</div>' + (isFav ? '<span class="favmark card-fav" title="已收藏">★</span>' : '') + '</div>' +
      '<h3>' + esc(t.name) + '</h3>' +
      '<p>' + esc(t.desc) + '</p>' +
      '<div class="card-foot"><span class="use-tag">' + esc(t.use) + '</span><span class="open">打开 ' + icon('arrowRight') + '</span></div></a>';
  }
  function optionList(items, cur) {
    return items.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('');
  }
  function renderHome() {
    state.view = 'home'; state.toolId = null;
    homeFilter = state.filter;
    homeRendered = true;
    document.body.classList.add('home-view');
    var pane = homeTab.pane;
    var list = visibleTools();
    if (selected && !list.some(function (t) { return t.id === selected; })) selected = null; // 首页默认不预选

    var title = state.filter === 'fav' ? '收藏夹' : state.filter === 'all' ? '全部工具' : filterName(state.filter);
    if (state.use !== 'all') title += ' · ' + state.use;
    if (state.role !== 'all') title += ' · ' + state.role;
    var html = '';
    html += '<section class="home-top">' +
      '<div class="ht-main"><h1>工具总览</h1><p>为独立游戏策划、美术、程序准备的纯前端工具箱，打开即用，参数自动保存在本机。</p></div>' +
      '<div class="ht-trust"><span>无需登录</span><span>文件不上传</span><span>可离线</span></div>' +
      '</section>';
    html += '<nav class="home-filters" aria-label="工具分类筛选">' +
      '<a class="fchip' + (state.filter === 'all' ? ' on' : '') + '" href="' + urlForFilter('all') + '" data-nav="1">全部 <b>' + TOOLS.length + '</b></a>';
    Object.keys(CATS).forEach(function (key) {
      var c = CATS[key], n = TOOLS.filter(function (t) { return t.cat === key; }).length;
      html += '<a class="fchip' + (state.filter === 'cat:' + key ? ' on' : '') + '" href="' + urlForFilter('cat:' + key) + '" data-nav="1" style="--cc:' + c.color + '"><i></i>' + esc(c.short) + ' <b>' + n + '</b></a>';
    });
    html += '</nav>';
    html += '<div class="list-head"><div class="t">' + esc(title) + ' <span>(' + list.length + ')</span></div>' +
      '<div class="list-tools">' +
      '<a class="fav-link' + (state.filter === 'fav' ? ' on' : '') + '" href="' + urlForFilter('fav') + '" data-nav="1">★ 收藏夹 <b>' + TOOLS.filter(function (t) { return favs[t.id]; }).length + '</b></a>' +
      '<label class="sel-wrap"><span>岗位</span><select id="homeRoleSelect">' + optionList(ROLE_OPTIONS.map(function (r) { return [r, r === 'all' ? '全部岗位' : r]; }), state.role) + '</select></label>' +
      '<label class="sel-wrap"><span>用途</span><select id="homeUseSelect">' + optionList([['all', '全部用途']].concat(GK.USES.map(function (u) { return [u, u]; })), state.use) + '</select></label>' +
      '<label class="sel-wrap cat-select-mobile"><span>分类</span><select id="homeCatSelect">' + optionList([['all', '全部分类']].concat(Object.keys(CATS).map(function (k) { return ['cat:' + k, CATS[k].name]; })), state.filter) + '</select></label>' +
      '<div class="chips">' +
      '<button class="chip ' + (state.sort === 'rec' ? 'on' : '') + '" data-sort="rec">默认顺序</button>' +
      '<button class="chip ' + (state.sort === 'cat' ? 'on' : '') + '" data-sort="cat">按分类</button>' +
      '<button class="chip ' + (state.sort === 'az' ? 'on' : '') + '" data-sort="az">A → Z</button>' +
      '</div></div></div>';
    if (list.length) html += '<section class="grid" id="toolGrid">' + list.map(cardHTML).join('') + '</section>';
    else html += '<div class="empty-box"><b>' + (state.filter === 'fav' ? '收藏夹还是空的' : state.use !== 'all' || state.role !== 'all' ? '当前筛选条件下暂时没有工具' : '这里暂时没有工具') + '</b>' + (state.filter === 'fav' ? '回到全部工具，点工具页右上角的星标即可加入收藏。' : '换一个岗位、用途，或切回全部分类看看。') + '<div style="margin-top:14px"><a class="btn primary" href="' + urlForFilter('all') + '" data-nav="1">浏览全部 ' + TOOLS.length + ' 个工具</a></div></div>';
    pane.innerHTML = html;
    pane.scrollTop = 0;
    renderTree(); renderChrome(); renderInspector(); updateDocumentTitle();
  }

  function selectTool(id, scroll) {
    if (!GK.byId(id)) return;
    selected = id;
    var pane = homeTab.pane;
    $$('.card', pane).forEach(function (c) { c.classList.toggle('sel', c.dataset.id === id); });
    updateSelHud();
    renderInspector();
    if (scroll) {
      var card = $('.card[data-id="' + id + '"]', pane);
      if (card) card.scrollIntoView({ block: 'nearest' });
    }
  }
  function clearSelection() {
    selected = null;
    $$('.card.sel', homeTab.pane).forEach(function (c) { c.classList.remove('sel'); });
    updateSelHud();
    renderInspector();
  }
  function moveSelection(dir) {
    var cards = $$('.card', homeTab.pane);
    if (!cards.length) return;
    var idx = cards.findIndex(function (c) { return c.dataset.id === selected; });
    if (idx < 0) idx = dir > 0 ? 0 : cards.length - 1; else idx = (idx + dir + cards.length) % cards.length;
    selectTool(cards[idx].dataset.id, true);
  }
  function refreshHomeGrid() {
    var list = visibleTools();
    var g = $('#toolGrid', homeTab.pane);
    if (g) g.innerHTML = list.map(cardHTML).join('');
    updateSelHud();
  }
  function toggleFav(id) {
    if (!GK.byId(id)) return;
    if (favs[id]) { delete favs[id]; GK.toast('已取消收藏'); }
    else { favs[id] = true; GK.toast('已加入收藏夹'); }
    saveFavs();
    if (state.view === 'home') {
      var g = $('#toolGrid', homeTab.pane);
      if (g && (state.filter === 'fav' || state.filter === 'all' || state.filter.indexOf('cat:') === 0)) {
        if (state.filter === 'fav') renderHome(); else refreshHomeGrid();
      }
    }
    tabs.forEach(function (tab) {
      if (tab.toolId === id) {
        var b = $('.js-toolFav', tab.pane);
        if (b) {
          b.classList.toggle('on', !!favs[id]);
          b.innerHTML = '★ <span class="lbl">' + (favs[id] ? '已收藏' : '收藏') + '</span>';
        }
      }
    });
    renderTree(); renderInspector();
  }

  /* ---------------- 信息栏（去掉假仪表盘，改成当前参数摘要） ---------------- */
  function inspectorOverviewHTML() {
    var legend = Object.keys(CATS).map(function (k) {
      var c = CATS[k], n = TOOLS.filter(function (t) { return t.cat === k; }).length;
      return '<a class="insp-cat" href="#/cat/' + k + '"><i style="background:' + c.color + '"></i><span>' + esc(c.name) + '</span><b>' + n + '</b></a>';
    }).join('');
    return '<div class="panel-head">工具信息<span>INFO</span></div>' +
      '<div class="insp-title"><span class="obj-ico">' + icon('grid') + '</span><div><b>开发者工具盒</b><small>v4.1 · ' + TOOLS.length + ' 个工具</small></div></div>' +
      '<div class="insp-sec">按分类浏览</div><div class="insp-cats">' + legend + '</div>' +
      '<div class="insp-sec">怎么用</div><ul class="insp-tips"><li>单击卡片选中，双击或按 Enter 打开。</li><li>每个工具占一个顶部标签页，切换时参数与结果都保留。</li><li>按 F 收藏选中的工具，Ctrl + K 搜索全部工具。</li><li>打开工具后，这里会显示它的当前参数摘要。</li></ul>';
  }
  function paramRows(tab) {
    if (!tab || !tab.ready) return [];
    return collectParamEntries(tab).map(function (e) { return [e.label, e.display, e.full]; });
  }
  function paramSummaryHTML(t) {
    var tab = t ? tabByKey(t.id) : null;
    if (!tab || !tab.toolId || !tab.mounted || !tab.ready) return '<div class="insp-empty-note">打开工具后，这里会实时显示当前参数摘要。</div>';
    var rows = paramRows(tab);
    if (!rows.length) return '<div class="insp-empty-note">当前工具没有可读取的输入参数，直接查看页面里的结果即可。</div>';
    var max = 12, h = '<div class="insp-params">';
    rows.slice(0, max).forEach(function (r) {
      h += '<div class="ip-row" title="' + esc(r[2] || r[1]) + '"><span title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
    });
    if (rows.length > max) h += '<div class="ip-more">还有 ' + (rows.length - max) + ' 项参数…</div>';
    h += '</div>';
    return h;
  }
  function refreshInspectorParams() {
    var box = document.getElementById('inspParams');
    if (!box) return;
    var t = state.view === 'tool' ? GK.byId(state.toolId) : null;
    if (!t) return;
    box.innerHTML = paramSummaryHTML(t);
    var cnt = document.getElementById('inspParamCount');
    if (cnt) {
      var tab = tabByKey(t.id);
      cnt.textContent = (tab && tab.ready) ? paramRows(tab).length + ' 项' : '';
    }
  }
  function renderInspector() {
    if (state.view !== 'tool' || !state.toolId) { els.inspector.innerHTML = ''; return; }
    var t = GK.byId(state.toolId);
    if (!t) { els.inspector.innerHTML = ''; return; }
    var cat = CATS[t.cat], col = catColor(t);
    var exports = GK.store.get('exports.' + t.id, []);
    if (!Array.isArray(exports)) exports = [];
    var expHtml;
    if (exports.length) {
      var e0 = exports[0];
      var when = e0.at ? new Date(e0.at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      expHtml = '<div class="insp-export" title="' + esc(e0.name || e0.original || '') + '"><b>' + esc(e0.name || e0.original || '导出文件') + '</b><small>' + esc(when) + ' · 共 ' + exports.length + ' 次</small></div>';
    } else {
      expHtml = '<div class="insp-empty-note insp-flat">还没有导出记录；在工具内导出 CSV / JSON / 报告后会显示在这里。</div>';
    }
    var related = TOOLS.filter(function (x) { return x.id !== t.id && (x.cat === t.cat || x.use === t.use); }).sort(function (a, b) {
      var d = (b.cat === t.cat ? 1 : 0) - (a.cat === t.cat ? 1 : 0);
      return d !== 0 ? d : (a.use === t.use ? -1 : 1);
    }).slice(0, 4);
    var relHtml = related.map(function (x) {
      return '<a class="insp-rel" href="' + urlForTool(x.id) + '" data-nav="1" title="' + esc(x.name) + '"><i style="background:' + catColor(x) + '"></i><span>' + esc(x.short) + '</span><small>' + esc(x.use) + '</small></a>';
    }).join('') || '<div class="insp-empty-note insp-flat">暂时没有同类工具。</div>';
    var h = '<div class="panel-head">工具信息<span>INFO</span></div>' +
      '<div class="insp-title"><span class="obj-ico" style="color:' + col + ';border-color:' + col + '55">' + icon(t.icon) + '</span><div><b>' + esc(t.name) + '</b><small>' + esc(cat.name) + ' · ' + esc(t.use) + '</small></div></div>' +
      '<div class="insp-sec">概览</div>' +
      '<div class="insp-row"><span class="k">面向岗位</span><span class="v role">' + esc(t.roles) + '</span></div>' +
      '<div class="insp-row"><span class="k">输入</span><span class="v">' + esc(t.input) + '</span></div>' +
      '<div class="insp-row"><span class="k">输出</span><span class="v">' + esc(t.output) + '</span></div>' +
      '<details class="insp-fold"><summary><span class="insp-fold-t">当前参数摘要</span><span class="insp-cnt" id="inspParamCount"></span><span class="insp-fold-c"></span></summary>' +
      '<div id="inspParams" class="insp-fold-b">' + paramSummaryHTML(t) + '</div></details>' +
      '<div class="insp-sec">最近导出</div>' + expHtml +
      '<div class="insp-sec">相关工具</div><div class="insp-related">' + relHtml + '</div>' +
      '<div class="insp-actions"><button class="btn-ghost" id="inspCopy">' + icon('copy', 13) + ' 复制工具链接</button></div>';
    els.inspector.innerHTML = h;
    var tab = tabByKey(t.id);
    var cnt = document.getElementById('inspParamCount');
    if (cnt && tab && tab.ready) cnt.textContent = paramRows(tab).length + ' 项';
    var copyBtn = $('#inspCopy', els.inspector);
    if (copyBtn) copyBtn.onclick = function () { GK.copy(urlForTool(t.id)); };
  }

    /* ---------------- 全屏 ---------------- */
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  }
  var fsPending = false;
  function updateFullUI() {
    var on = isFullscreen();
    els.btnFull.classList.toggle('on', on);
    els.btnFull.innerHTML = icon(on ? 'fullscreenExit' : 'fullscreen');
    els.btnFull.title = on ? '退出全屏（Esc）' : '进入全屏（不占用浏览器 F11）';
  }
  function toggleFullscreen() {
    var d = document, el = d.documentElement;
    if (isFullscreen()) {
      var ex = d.exitFullscreen || d.webkitExitFullscreen || d.msExitFullscreen;
      if (ex) { try { var p = ex.call(d); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
      return;
    }
    var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req) { GK.toast('当前浏览器不支持全屏模式', 'err'); return; }
    if (fsPending) return;
    fsPending = true;
    try {
      var r = req.call(el);
      if (r && r.then) {
        r.then(function () { fsPending = false; }, function () { fsPending = false; GK.toast('浏览器未允许进入全屏', 'err'); });
      } else { fsPending = false; }
    } catch (e) { fsPending = false; GK.toast('浏览器未允许进入全屏', 'err'); }
  }
  function onFullscreenChange() {
    updateFullUI();
    clampLayout();
    resizeAll();
    GK.toast(isFullscreen() ? '已进入全屏，按 Esc 或点按钮退出' : '已退出全屏');
  }
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);

  /* ---------------- 专注模式 ---------------- */
  function toggleFocus() {
    var on = document.body.classList.toggle('focus-mode');
    els.btnFocus.classList.toggle('on', on);
    setTimeout(resizeAll, 60);
    GK.toast(on ? '已进入专注模式：隐藏左右侧栏' : '已退出专注模式');
  }
  var inspHidden = !!GK.store.get('inspHidden', false);
  function applyInspectorState() {
    els.ws.classList.toggle('insp-hidden', inspHidden);
    if (els.btnInsp) { els.btnInsp.classList.toggle('on', inspHidden); els.btnInsp.title = inspHidden ? '展开右侧信息栏' : '折叠右侧信息栏'; }
  }
  function toggleInspector() {
    inspHidden = !inspHidden;
    applyInspectorState();
    GK.store.set('inspHidden', inspHidden);
    setTimeout(resizeAll, 60);
    GK.toast(inspHidden ? '已折叠右侧信息栏' : '已展开右侧信息栏');
  }

  /* ---------------- 分栏拖动 ---------------- */
  var LAYOUT_DEFAULT = { left: 228, right: 274 };
  var layout = {
    left: Number(GK.store.get('leftW', LAYOUT_DEFAULT.left)) || LAYOUT_DEFAULT.left,
    right: Number(GK.store.get('rightW', LAYOUT_DEFAULT.right)) || LAYOUT_DEFAULT.right
  };
  function applyLayout() {
    els.ws.style.setProperty('--left-w', Math.round(layout.left) + 'px');
    els.ws.style.setProperty('--right-w', Math.round(layout.right) + 'px');
  }
  function clampLayout() {
    var total = els.ws.clientWidth || window.innerWidth;
    var minVp = 440;
    var maxLeft = Math.max(180, Math.min(520, total - layout.right - 12 - minVp));
    layout.left = GK.clamp(layout.left, 180, maxLeft);
    var maxRight = Math.max(220, Math.min(560, total - layout.left - 12 - minVp));
    layout.right = GK.clamp(layout.right, 220, maxRight);
    applyLayout();
  }
  function initSplitter(el, side) {
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      var wsW = els.ws.getBoundingClientRect().width;
      var startX = e.clientX;
      var startW = side === 'left' ? els.explorer.getBoundingClientRect().width : els.inspector.getBoundingClientRect().width;
      el.classList.add('drag');
      document.body.classList.add('resizing');
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      function onMove(ev) {
        var dx = ev.clientX - startX;
        var minVp = 380;
        if (side === 'left') {
          var maxL = Math.max(180, Math.min(520, wsW - layout.right - 12 - minVp));
          layout.left = GK.clamp(startW + dx, 180, maxL);
        } else {
          var maxR = Math.max(220, Math.min(560, wsW - layout.left - 12 - minVp));
          layout.right = GK.clamp(startW - dx, 220, maxR);
        }
        applyLayout();
      }
      function onUp() {
        el.classList.remove('drag');
        document.body.classList.remove('resizing');
        try { el.releasePointerCapture(e.pointerId); } catch (_) {}
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        GK.store.set('leftW', Math.round(layout.left));
        GK.store.set('rightW', Math.round(layout.right));
        resizeAll();
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
    el.addEventListener('dblclick', function () {
      layout[side] = LAYOUT_DEFAULT[side];
      applyLayout();
      GK.store.set('leftW', Math.round(layout.left));
      GK.store.set('rightW', Math.round(layout.right));
      resizeAll();
      GK.toast(side === 'left' ? '已恢复资源管理器默认宽度' : '已恢复检查器默认宽度');
    });
  }
  function resetLayout() {
    layout.left = LAYOUT_DEFAULT.left;
    layout.right = LAYOUT_DEFAULT.right;
    clampLayout();
    GK.store.set('leftW', layout.left);
    GK.store.set('rightW', layout.right);
    resizeAll();
    GK.toast('已重置分栏宽度');
  }

  /* ---------------- 重绘（主题 / 尺寸变化） ---------------- */
  function resizeAll() {
    tabs.forEach(function (t) {
      if (t.key === activeKey) redrawTab(t); else t.themeDirty = true;
    });
  }

/* ---------------- 命令面板 ---------------- */
  var paletteState = { open: false, items: [], idx: 0 };
  function activeToolTab() {
    var tab = tabByKey(activeKey);
    return tab && tab.toolId ? tab : null;
  }
  var COMMANDS = [
    { id: 'cmd:home', name: '回到首页', desc: '查看全部工具', kw: 'home 首页 全部', act: function () { goHome('all'); } },
    { id: 'cmd:mode', name: '切换明亮 / 黑暗', desc: '在当前界面风格内切换明暗模式（也可点右上角胶囊）', kw: 'theme mode 主题 明亮 黑暗 夜间 暗色 模式 右上角 风格 蓝图 键帽', act: toggleMode },
    { id: 'cmd:styledefault', name: '界面风格：默认', desc: '引擎编辑器风格（明亮 / 黑暗由右上角切换）', kw: 'style 风格 默认 引擎 编辑器 default', act: function () { setStyle('default'); } },
    { id: 'cmd:styleblueprint', name: '界面风格：蓝图键帽', desc: '蓝图图纸底 + 键帽按钮，支持明暗两套', kw: 'style blueprint 蓝图 键帽 风格', act: function () { setStyle('blueprint'); } },
    { id: 'cmd:fullscreen', name: '切换全屏模式', desc: '进入 / 退出页面全屏（Esc 退出；不拦截浏览器 F11）', kw: 'fullscreen 全屏', act: toggleFullscreen },
    { id: 'cmd:focus', name: '切换专注模式', desc: '隐藏 / 显示左右侧栏', kw: 'focus 专注 侧栏', act: toggleFocus },
    { id: 'cmd:resetlayout', name: '重置分栏宽度', desc: '恢复左右侧栏默认宽度', kw: 'layout 分栏 宽度 重置', act: resetLayout },
    { id: 'cmd:exportcharts', name: '导出当前工具全部图表 PNG', desc: '把当前页所有 canvas 图导出为 PNG / ZIP', kw: 'export chart png 导出 图表', act: function () { exportCharts(); } },
    { id: 'cmd:exportreport', name: '导出当前工具 Markdown 报告', desc: '参数 + 结果 + 图表打包成 ZIP', kw: 'export report markdown 导出 报告', act: function () { exportReportZip(); } },
    { id: 'cmd:install', name: '安装到桌面 / 离线使用', desc: 'PWA 安装或查看离线使用方法', kw: 'pwa install 安装 桌面 离线', act: installPWA },
    { id: 'cmd:closetab', name: '关闭当前标签页', desc: '关闭正在查看的工具页', kw: 'close 关闭 标签页 tab', act: closeActiveTab },
    { id: 'cmd:closeothers', name: '关闭其他标签页', desc: '只保留当前工具页', kw: 'close others 关闭其他 标签页 tab', act: closeOtherTabs },
    { id: 'cmd:closeall', name: '关闭全部标签页', desc: '关闭所有工具页，回到首页', kw: 'close all 关闭全部 标签页 tab', act: closeAllTabs },
    { id: 'cmd:fav', name: '打开收藏夹', desc: '只看收藏过的工具', kw: 'fav 收藏', act: function () { goHome('fav'); } },
    { id: 'cmd:shortcuts', name: '快捷键一览', desc: '查看键盘快捷键', kw: 'help 快捷键 帮助', act: showShortcuts }
  ];
  function paletteMatches(q) {
    q = q.trim().toLowerCase();
    var out = [];
    if (!q) {
      out = TOOLS.map(function (t) { return { type: 'tool', t: t }; });
      COMMANDS.forEach(function (c) { out.push({ type: 'cmd', c: c }); });
      return out.slice(0, 56);
    }
    TOOLS.forEach(function (t) {
      var name = (t.name + ' ' + t.short).toLowerCase();
      var extra = (t.desc + ' ' + t.kw + ' ' + t.roles + ' ' + t.use + ' ' + t.cat + ' ' + CATS[t.cat].name + ' ' + CATS[t.cat].short).toLowerCase();
      var s = 0;
      if (t.short.toLowerCase().indexOf(q) === 0 || t.name.toLowerCase().indexOf(q) === 0) s = 100;
      else if (name.indexOf(q) >= 0) s = 80;
      else if (t.kw.toLowerCase().indexOf(q) >= 0) s = 65;
      else if (t.roles.toLowerCase().indexOf(q) >= 0) s = 55;
      else if (extra.indexOf(q) >= 0) s = 40;
      if (s) out.push({ type: 'tool', t: t, s: s });
    });
    COMMANDS.forEach(function (c) {
      var txt = (c.name + ' ' + c.desc + ' ' + c.kw).toLowerCase();
      if (txt.indexOf(q) >= 0) out.push({ type: 'cmd', c: c, s: 50 });
    });
    out.sort(function (a, b) {
      if (b.s !== a.s) return b.s - a.s;
      return (a.type === 'cmd' ? 1 : 0) - (b.type === 'cmd' ? 1 : 0);
    });
    return out.slice(0, 30);
  }
  function renderPalette() {
    var q = els.paletteInput.value;
    paletteState.items = paletteMatches(q);
    paletteState.idx = 0;
    var h = '';
    paletteState.items.forEach(function (it, i) {
      if (it.type === 'tool') {
        var t = it.t;
        h += '<div class="cmdk-item ' + (i === 0 ? 'on' : '') + '" data-idx="' + i + '"><span class="ci-ico ' + catClass(t) + '">' + icon(t.icon) + '</span><b>' + esc(t.name) + '</b><span class="ci-desc">' + esc(CATS[t.cat].short) + ' · ' + esc(t.use) + ' · ' + esc(t.desc) + '</span><small>' + esc(t.use) + '</small></div>';
      } else {
        h += '<div class="cmdk-item ' + (i === 0 ? 'on' : '') + '" data-idx="' + i + '"><span class="ci-ico" style="color:var(--accent)">' + icon('play') + '</span><b>' + esc(it.c.name) + '</b><span class="ci-desc">' + esc(it.c.desc) + '</span><small>命令</small></div>';
      }
    });
    if (!h) h = '<div class="cmdk-empty">没有找到匹配的工具，试试「状态机」「配方」「图标」「日志」「边界」等关键词</div>';
    els.paletteList.innerHTML = h;
  }
  function movePalette(dir) {
    if (!paletteState.items.length) return;
    paletteState.idx = (paletteState.idx + dir + paletteState.items.length) % paletteState.items.length;
    $$('.cmdk-item', els.paletteList).forEach(function (el) { el.classList.toggle('on', Number(el.dataset.idx) === paletteState.idx); });
    var cur = $('.cmdk-item.on', els.paletteList);
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function activatePalette(i) {
    var it = paletteState.items[i];
    if (!it) return;
    closePalette();
    if (it.type === 'tool') openTool(it.t.id); else it.c.act();
  }
  function openPalette() {
    paletteState.open = true;
    els.palette.classList.add('on');
    els.paletteInput.value = '';
    els.paletteScope.textContent = state.view === 'tool' ? '搜索全部工具' : filterName(state.filter);
    renderPalette();
    setTimeout(function () { els.paletteInput.focus(); }, 20);
  }
  function closePalette() {
    paletteState.open = false;
    els.palette.classList.remove('on');
    els.paletteInput.blur();
  }

  /* ---------------- 导出文件名前缀（项目/方案名-日期）与最近导出采集 ---------------- */
  function getExportPrefix() {
    var parts = [];
    try {
      var db = GK.store.get('projects.v1', null);
      if (db && db.current && db.list && db.list[db.current]) parts.push(db.list[db.current].name || db.current);
    } catch (e) {}
    var at = activeToolTab();
    if (at && at.schemeName) parts.push(at.schemeName);
    if (!parts.length) return '';
    var d = new Date();
    var date = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    return parts.join('-') + '-' + date;
  }
  GK.getExportPrefix = getExportPrefix;
  var HARVEST_TOOLS = { 'batch-id': 1, 'growth-curve': 1, 'loot-sim': 1, 'item-table': 1, 'level-editor': 1, 'dialogue-editor': 1, 'random-draw': 1, 'hash-gen': 1 };
  GK.onDownload = function (info) {
    var id = activeKey;
    if (!id || !HARVEST_TOOLS[id]) return;
    var text = info && info.content;
    if (typeof text !== 'string' || text.length > 500000) return;
    var rawName = String((info && (info.original || info.filename)) || '');
    var ext = (rawName.split('.').pop() || '').toLowerCase();
    if (['csv', 'json', 'tsv', 'txt'].indexOf(ext) < 0) return;
    var k = 'exports.' + id;
    var arr = GK.store.get(k, []);
    if (!Array.isArray(arr)) arr = [];
    arr = arr.filter(function (x) { return x && x.text !== text; });
    arr.unshift({ name: info.filename || rawName, original: info.original || rawName, text: text, at: Date.now() });
    GK.store.set(k, arr.slice(0, 4));
    if (state.view === 'tool' && state.toolId === id) renderInspector();
  };

  /* ---------------- 统一导出：单图 PNG / 图表 ZIP / Markdown 报告 ZIP ---------------- */
  function textBytes(str) { return new TextEncoder().encode(String(str)); }
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zipStore(files) {
    var enc = new TextEncoder(), chunks = [], central = [], offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() / 2) & 31);
    var dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = f.data instanceof Uint8Array ? f.data : textBytes(f.data);
      var crc = crc32(data);
      var lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true); dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true);
      lh.set(name, 30);
      chunks.push(lh, data);
      var ch = new Uint8Array(46 + name.length), cd = new DataView(ch.buffer);
      cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true); cd.setUint16(12, dosTime, true); cd.setUint16(14, dosDate, true);
      cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true);
      cd.setUint16(28, name.length, true); cd.setUint16(30, 0, true); cd.setUint16(32, 0, true);
      cd.setUint16(34, 0, true); cd.setUint16(36, 0, true); cd.setUint32(38, 0, true); cd.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true); ev.setUint16(20, 0, true);
    var total = offset + cdSize + 22, out = new Uint8Array(total), pos = 0;
    chunks.forEach(function (c) { out.set(c, pos); pos += c.length; });
    central.forEach(function (c) { out.set(c, pos); pos += c.length; });
    out.set(end, pos);
    return out;
  }
  GK.zipStore = zipStore;
  function downloadBytes(filename, u8, mime) {
    GK.download(filename, new Blob([u8], { type: mime || 'application/octet-stream' }), mime);
  }
  function canvasToPng(canvas) {
    return new Promise(function (resolve) {
      try {
        if (canvas.toBlob) {
          canvas.toBlob(function (blob) {
            if (!blob) { resolve(null); return; }
            if (blob.arrayBuffer) blob.arrayBuffer().then(function (ab) { resolve(new Uint8Array(ab)); }, function () { resolve(null); });
            else { var fr = new FileReader(); fr.onload = function () { resolve(new Uint8Array(fr.result)); }; fr.onerror = function () { resolve(null); }; fr.readAsArrayBuffer(blob); }
          }, 'image/png');
        } else {
          var b64 = canvas.toDataURL('image/png').split(',')[1];
          var bin = atob(b64), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(arr);
        }
      } catch (e) { resolve(null); }
    });
  }
  function collectCharts(tab) {
    return $$('canvas', tab.pane).filter(function (c) { return c.width > 0 && c.height > 0; });
  }
  function exportCharts(tab) {
    tab = tab || activeToolTab();
    if (!tab) { GK.toast('先打开一个带图表的工具', 'err'); return; }
    var list = collectCharts(tab);
    if (!list.length) { GK.toast('当前工具页没有可导出的图表', 'err'); return; }
    var jobs = list.map(function (c, i) { return canvasToPng(c); });
    Promise.all(jobs).then(function (arrs) {
      var files = [];
      arrs.forEach(function (u8, i) { if (u8) files.push({ name: 'charts/' + String(i + 1).padStart(2, '0') + '-' + tab.toolId + '.png', data: u8 }); });
      if (!files.length) { GK.toast('图表导出失败：画布为空或浏览器不支持', 'err'); return; }
      if (files.length === 1) {
        downloadBytes(tab.toolId + '-chart-1.png', files[0].data, 'image/png');
        GK.toast('已导出 1 张图表 PNG');
      } else {
        var zip = zipStore(files);
        downloadBytes('dev-toolbox-' + tab.toolId + '-charts.zip', zip, 'application/zip');
        GK.toast('已导出 ' + files.length + ' 张图表 PNG（ZIP）');
      }
    });
  }
  function mdCell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim(); }
  function tableCellMd(c) {
    var ctrls = $$('input,select,textarea', c).filter(function (el) { return el.type !== 'file' && el.type !== 'button' && el.type !== 'hidden'; });
    if (ctrls.length) {
      return mdCell(ctrls.map(function (el) {
        if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? '是' : '否';
        if (el.tagName === 'SELECT') return el.options[el.selectedIndex] ? el.options[el.selectedIndex].textContent : el.value;
        return el.value;
      }).join(' / '));
    }
    var clone = c.cloneNode(true);
    $$('.grp-del', clone).forEach(function (n) { n.remove(); });
    return mdCell(clone.textContent);
  }
  function panelTitleOf(el) {
    var p = el.closest ? el.closest('.tpanel') : null;
    if (!p) return '';
    var h = p.querySelector('.tpanel-h');
    if (!h) return '';
    var clone = h.cloneNode(true);
    var ph = clone.querySelector('.ph-r'); if (ph) ph.remove();
    var sm = clone.querySelector('small'); if (sm) sm.remove();
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function buildReportMarkdown(tab, chartPaths) {
    var t = GK.byId(tab.toolId), cat = CATS[t.cat];
    var lines = [];
    lines.push('# ' + t.name + ' · 运行报告', '');
    lines.push('- 生成时间：' + new Date().toLocaleString('zh-CN'), '- 工具分类：' + cat.name + ' · 用途：' + t.use, '- 工具说明：' + t.desc, '- 本地链接：' + urlForTool(t.id), '');
    lines.push('## 当前参数', '', '| 参数 | 当前值 |', '| --- | --- |');
    var params = flattenState(tab, captureState(tab));
    var pk = Object.keys(params);
    if (!pk.length) lines.push('| （无输入参数） | — |');
    else pk.forEach(function (k) {
      var pv = String(params[k] == null ? '' : params[k]);
      if (pv.length > 400) pv = pv.slice(0, 400) + '…（完整内容见 params.json）';
      lines.push('| ' + mdCell(k) + ' | ' + mdCell(pv) + ' |');
    });
    lines.push('');
    // 指标卡
    var stats = $$('.stat', tab.pane).filter(function (s) { return (s.textContent || '').trim(); });
    if (stats.length) {
      lines.push('## 指标摘要', '');
      stats.forEach(function (s) {
        var b = s.querySelector('b'), sp = s.querySelector('span');
        lines.push('- **' + mdCell(sp ? sp.textContent : '') + '**：' + mdCell(b ? b.textContent : s.textContent));
      });
      lines.push('');
    }
    // kv rows
    var kvs = $$('.kv .kr', tab.pane);
    if (kvs.length) {
      lines.push('## 明细', '', '| 项目 | 值 |', '| --- | --- |');
      kvs.slice(0, 80).forEach(function (r) {
        var k = r.querySelector('.kk'), v = r.querySelector('.vv');
        lines.push('| ' + mdCell(k ? k.textContent : '') + ' | ' + mdCell(v ? v.textContent : r.textContent) + ' |');
      });
      lines.push('');
    }
    // tables
    $$('.tbl', tab.pane).forEach(function (tbl, ti) {
      var trs = $$('tr', tbl);
      if (!trs.length) return;
      var title = panelTitleOf(tbl) || ('表格 ' + (ti + 1));
      lines.push('### 表格：' + title, '');
      trs.slice(0, 41).forEach(function (tr, ri) {
        var cells = $$('th,td', tr).map(function (c) { return tableCellMd(c); });
        while (cells.length && cells[cells.length - 1] === '') cells.pop();
        if (!cells.length) return;
        lines.push((ri === 0 ? '| ' + cells.join(' | ') + ' |' : '| ' + cells.join(' | ') + ' |'));
        if (ri === 0) lines.push('| ' + cells.map(function () { return '---'; }).join(' | ') + ' |');
      });
      if (trs.length > 41) lines.push('', '（仅导出前 40 行，完整数据请用工具内的导出按钮）');
      lines.push('');
    });
    // text outputs
    var outs = $$('.out', tab.pane).filter(function (o) { return (o.textContent || '').trim() && !o.querySelector('table'); });
    if (outs.length) {
      lines.push('## 文本输出', '');
      outs.slice(0, 10).forEach(function (o, i) {
        var tx = (o.textContent || '').trim();
        if (!tx) return;
        if (tx.length > 2400) tx = tx.slice(0, 2400) + '\n…（截断）';
        lines.push('### 输出 ' + (i + 1), '', '```', tx, '```', '');
      });
    }
    // notes
    var notes = $$('.tnote', tab.pane).filter(function (n) { return (n.textContent || '').trim(); });
    if (notes.length) {
      lines.push('## 提示与结论', '');
      notes.slice(0, 12).forEach(function (n) { lines.push('- ' + mdCell(n.textContent)); });
      lines.push('');
    }
    if (chartPaths.length) {
      lines.push('## 图表', '');
      chartPaths.forEach(function (p, i) { lines.push('![图表 ' + (i + 1) + '](' + p + ')', ''); });
    }
    lines.push('---', '', '由 开发者工具盒 Dev Toolbox v4.1 在本机生成，所有数据仅来自当前工具页。');
    return lines.join('\n');
  }
  function exportReportZip(tab) {
    tab = tab || activeToolTab();
    if (!tab) { GK.toast('先打开一个工具再导出报告', 'err'); return; }
    var charts = collectCharts(tab);
    Promise.all(charts.map(function (c) { return canvasToPng(c); })).then(function (arrs) {
      var files = [], chartPaths = [], t = GK.byId(tab.toolId);
      arrs.forEach(function (u8, i) {
        if (!u8) return;
        var p = 'charts/' + String(i + 1).padStart(2, '0') + '-chart.png';
        files.push({ name: p, data: u8 });
        chartPaths.push(p);
      });
      var md = buildReportMarkdown(tab, chartPaths);
      var meta = {
        app: 'Dev Toolbox', version: '4.1', tool: tab.toolId, name: t.name, generatedAt: new Date().toISOString(),
        params: flattenState(tab, captureState(tab)), charts: chartPaths
      };
      files.unshift({ name: 'report.md', data: textBytes(md) });
      files.push({ name: 'params.json', data: textBytes(JSON.stringify(meta, null, 2)) });
      var zip = zipStore(files);
      var stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      downloadBytes('dev-toolbox-report-' + tab.toolId + '-' + stamp + '.zip', zip, 'application/zip');
      GK.toast('已导出报告：report.md + ' + chartPaths.length + ' 张图表');
    });
  }
  function decorateCanvases() {
    if (!els.vpBody) return;
    $$('canvas', els.vpBody).forEach(function (c) {
      var host = c.parentElement;
      if (!host || host.querySelector(':scope > .cv-png')) return;
      host.classList.add('cv-host');
      var b = document.createElement('button');
      b.className = 'cv-png'; b.type = 'button'; b.textContent = 'PNG'; b.title = '导出这张图为 PNG';
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        canvasToPng(c).then(function (u8) {
          if (!u8) { GK.toast('这张图暂时无法导出', 'err'); return; }
          var tab = activeToolTab();
          var base = tab ? tab.toolId : 'dev-toolbox';
          var idx = Math.max(1, tab ? collectCharts(tab).indexOf(c) + 1 : 1);
          downloadBytes(base + '-chart-' + idx + '.png', u8, 'image/png');
          GK.toast('已导出 PNG');
        });
      });
      host.appendChild(b);
    });
  }
  var cvObserver = null;
  function observeCanvases() {
    if (!els.vpBody || cvObserver || typeof MutationObserver === 'undefined') return;
    var raf = 0;
    cvObserver = new MutationObserver(function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; decorateCanvases(); });
    });
    cvObserver.observe(els.vpBody, { childList: true, subtree: true });
  }

  /* ---------------- 弹窗 ---------------- */
  function openModal(title, html) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = html;
    els.modal.classList.add('on');
  }
  function closeModal() { els.modal.classList.remove('on'); }
  function showShortcuts() {
    var rows = [
      ['Ctrl + K', '唤起命令面板：搜索工具 / 执行命令'],
      ['右上角全屏按钮 / ≡ 菜单', '进入 / 退出全屏（Esc 退出）；浏览器 F11 保持原生行为，不会被工具抢走'],
      ['Ctrl + S', '保存当前工具的参数方案'],
      ['Ctrl + Z', '撤销当前工具上一步修改'],
      ['Enter', '打开当前选中的工具（首页）'],
      ['F', '收藏 / 取消收藏当前选中的工具'],
      ['← ↑ ↓ →', '在工具卡片之间移动选中'],
      ['Esc', '取消选中 / 关闭命令面板与弹窗 / 退出全屏'],
      ['双击卡片 / 点击“打开”', '打开工具（再次打开会切到已有标签页）'],
      ['鼠标中键 / 标签页上的 ×', '关闭工具标签页'],
      ['右键点击标签页', '关闭当前 / 关闭其他 / 关闭全部'],
      ['拖动左右分栏的分界线', '调节工具导航 / 信息栏宽度；双击分界线恢复默认'],
      ['右上角专注按钮', '专注模式：隐藏左右侧栏']
    ];
    openModal('快捷键一览', rows.map(function (r) { return '<div class="hotkey"><span>' + esc(r[1]) + '</span><kbd>' + esc(r[0]) + '</kbd></div>'; }).join('') + '<div class="hint" style="margin-top:10px">提示：所有输入框内的按键（例如 F、Enter）不会被拦截，正常输入即可。</div>');
  }
  function showGuide() {
    openModal('使用说明', '<div style="line-height:1.85;font-size:12.5px">' +
      '<p><strong>1. 打开工具：</strong>在首页双击卡片、点击卡片右下角的「打开」，或从左侧目录树点工具名；每个工具会在顶部占一个标签页，可随时点击切换，参数和结果都会保留。</p>' +
      '<p style="margin-top:7px"><strong>2. 分类与筛选：</strong>左侧 ' + Object.keys(CATS).length + ' 个分类可展开 / 收起；首页可按岗位、用途、分类与排序筛选。</p>' +
      '<p style="margin-top:7px"><strong>3. 风格与明暗：</strong>右上角「风格」按钮切换“默认 / 蓝图键帽”，旁边「明亮 / 黑暗」胶囊切换当前风格的明暗。</p>' +
      '<p style="margin-top:7px"><strong>4. 导出与报告：</strong>每个图表右上角有 PNG 按钮；工具页操作条的「更多 ▾」里可导出配置、全部图表或 Markdown 报告。</p>' +
      '<p style="margin-top:7px"><strong>5. 离线使用：</strong>通过 http(s) 访问时会注册 Service Worker，首次访问后断网也能打开已访问的页面和工具；也可以把“安装到桌面 / 离线使用”里的方式装成桌面应用。直接双击 index.html 同样可以离线使用。</p>' +
      '<p style="margin-top:7px"><strong>6. 调整布局：</strong>拖动左右侧栏与中间的分界线可调宽度，双击分界线恢复默认；右上角专注按钮隐藏侧栏，全屏按钮进入页面全屏。</p>' +
      '</div>');
  }
  function showAbout() {
    openModal('关于开发者工具盒', '<p style="line-height:1.9">开发者工具盒（Dev Toolbox）是一个面向独立游戏策划、美术、程序的<strong>纯前端工具箱</strong>，共收录 <strong>' + TOOLS.length + '</strong> 个免费工具，覆盖 ' + Object.keys(CATS).map(function (k) { return CATS[k].name; }).join('、') + ' ' + Object.keys(CATS).length + ' 个分类。</p><p style="line-height:1.9;margin-top:8px">• 每个打开的工具都会成为一个标签页，切换时结果与输入都会保留；刷新页面后标签页会自动恢复。<br>• 顶栏合并为一行：品牌 + 菜单 + 标签页 + 风格与明暗控制；首页不显示信息栏，打开工具后右侧显示概览、最近导出与相关工具。<br>• 两套界面风格：默认与「蓝图键帽」，每套都支持明亮 / 黑暗，右上角随时切换。<br>• v4.1：新增怪物 AI / BOSS 状态机、配方依赖与材料汇总、任务 / 成就条件表、联机带宽与延迟估算、服务器日志统计、批量图片 / 图标处理、刷怪压力模拟、体力恢复计算、边界值测试用例、发布前检查清单 10 个工具；所有 canvas 图支持 PNG 导出，并支持一键导出 Markdown 报告与 PWA 离线使用。<br>• 全部工具在浏览器本地运行，输入内容<strong>不会上传</strong>到任何服务器；偏好只保存在本机浏览器。</p><p class="hint" style="margin-top:10px">版本 v4.1 · 2026-12</p>');
  }
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredInstall = e;
  });
  function installPWA() {
    if (deferredInstall) {
      var ev = deferredInstall; deferredInstall = null;
      ev.prompt();
      ev.userChoice.then(function (res) {
        GK.toast(res && res.outcome === 'accepted' ? '已安装到桌面' : '已取消安装');
      }, function () {});
      return;
    }
    var viaHttp = /^https?:$/.test(location.protocol);
    openModal('安装到桌面 / 离线使用', '<div style="line-height:1.85;font-size:12.5px">' +
      (viaHttp
        ? '<p>当前浏览器没有弹出安装提示。可以点地址栏右侧的“安装”图标，或用 Chrome / Edge 菜单里的“应用 → 将此站点作为应用安装”。安装后没有网络也能打开。</p>'
        : '<p>你现在是直接双击 <code>index.html</code> 打开的本地文件，浏览器不会为 file:// 页面启用 PWA 安装。两种离线用法：</p><p style="margin-top:6px">1. 直接保留并使用当前文件夹里的 <code>index.html</code>，它本身就是离线可用的；<br>2. 用本地服务器（如 <code>python -m http.server</code>）或任意 http(s) 地址打开一次，本页面会注册 Service Worker，之后断网也能打开已访问的页面和工具，还可在浏览器里“安装到桌面”。</p>') +
      '<p class="hint" style="margin-top:8px">Service Worker 会缓存核心文件、67 个工具脚本与全部静态入口页；离线时请从已缓存过的入口进入。</p></div>');
  }

  /* ---------------- 菜单动作 ---------------- */
  function handleAction(act) {
    if (!act) return;
    if (act.indexOf('cat:') === 0) { goHome('cat:' + act.slice(4)); return; }
    var tab = activeToolTab();
    switch (act) {
      case 'home': goHome('all'); break;
      case 'save-scheme': if (tab) saveScheme(tab); else GK.toast('先打开一个工具', 'err'); break;
      case 'export-config': if (tab) exportConfig(tab); else GK.toast('先打开一个工具', 'err'); break;
      case 'import-config': if (tab) { var fi = $('[data-ops="file"]', tab.pane); if (fi) fi.click(); } else GK.toast('先打开一个工具', 'err'); break;
      case 'undo': if (tab) undoLast(tab); else GK.toast('当前没有打开的工具', 'err'); break;
      case 'fav-current':
        if (tab) toggleFav(tab.toolId);
        else if (selected) toggleFav(selected);
        else GK.toast('先选中或打开一个工具', 'err');
        break;
      case 'close-tab': closeActiveTab(); break;
      case 'close-others': closeOtherTabs(); break;
      case 'close-all': closeAllTabs(); break;
      case 'copy-tool':
        if (state.view === 'tool' && state.toolId) GK.copy(urlForTool(state.toolId));
        else if (selected) GK.copy(urlForTool(selected));
        else GK.toast('先选中或打开一个工具', 'err');
        break;
      case 'copy-page': GK.copy(IS_HTTP ? ROOT_URL : location.href.split('#')[0]); break;
      case 'palette': openPalette(); break;
      case 'home-all': goHome('all'); break;
      case 'home-fav': goHome('fav'); break;
      case 'clear-recents': recents = []; saveRecents(); renderTree(); GK.toast('已清空最近使用'); break;
      case 'clear-favs':
        favs = {}; saveFavs();
        if (state.view === 'home') { renderHome(); } else { renderTree(); renderInspector(); }
        tabs.forEach(function (tb) {
          if (tb.toolId) {
            var b = $('.js-toolFav', tb.pane);
            if (b) { b.classList.remove('on'); b.innerHTML = '★ <span class="lbl">收藏</span>'; }
          }
        });
        GK.toast('已清空收藏夹');
        break;
      case 'style-default': setStyle('default'); break;
      case 'style-blueprint': setStyle('blueprint'); break;
      case 'toggle-mode': toggleMode(); break;
      case 'fullscreen': toggleFullscreen(); break;
      case 'focus': toggleFocus(); break;
      case 'toggle-insp': toggleInspector(); break;
      case 'reset-layout': resetLayout(); break;
      case 'export-charts': exportCharts(); break;
      case 'export-report': exportReportZip(); break;
      case 'install-pwa': installPWA(); break;
      case 'shortcuts': showShortcuts(); break;
      case 'guide': showGuide(); break;
      case 'about': showAbout(); break;
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  // 菜单栏下拉
  $$('.menu-item').forEach(function (mi) {
    mi.querySelector('.menu-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var was = mi.classList.contains('open');
      $$('.menu-item.open').forEach(function (x) { x.classList.remove('open'); });
      if (!was) mi.classList.add('open');
    });
  });
  $$('.menu-drop [data-act]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var act = btn.getAttribute('data-act');
      $$('.menu-item.open').forEach(function (x) { x.classList.remove('open'); });
      handleAction(act);
    });
  });
  document.addEventListener('click', function () { $$('.menu-item.open').forEach(function (x) { x.classList.remove('open'); }); });

  // 菜单「工具」分类
  (function () {
    var box = document.getElementById('menuTools');
    if (!box) return;
    var h = '';
    Object.keys(CATS).forEach(function (k) {
      h += '<button data-act="cat:' + k + '"><span><i style="display:inline-block;width:7px;height:7px;border-radius:2px;background:' + CATS[k].color + ';margin-right:7px"></i>' + esc(CATS[k].name) + '</span><kbd>' + TOOLS.filter(function (t) { return t.cat === k; }).length + '</kbd></button>';
    });
    h += '<div class="msep"></div><button data-act="home-fav" style="justify-content:flex-start"><span>★ 收藏夹</span></button>';
    box.innerHTML = h;
    $$('[data-act]', box).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        $$('.menu-item.open').forEach(function (x) { x.classList.remove('open'); });
        handleAction(btn.getAttribute('data-act'));
      });
    });
  })();

  els.themePill.addEventListener('click', toggleMode);
  if (els.stylePill) els.stylePill.addEventListener('click', cycleStyle);
  els.btnFocus.addEventListener('click', toggleFocus);
  if (els.btnInsp) els.btnInsp.addEventListener('click', toggleInspector);
  if (els.btnFull) els.btnFull.addEventListener('click', toggleFullscreen);
  document.getElementById('btnHelp').addEventListener('click', showShortcuts);
  document.getElementById('openPalette').addEventListener('click', openPalette);
  document.getElementById('modalClose').addEventListener('click', closeModal);
  els.modal.addEventListener('click', function (e) { if (e.target === els.modal) closeModal(); });
  els.palette.addEventListener('click', function (e) { if (e.target === els.palette) closePalette(); });
  els.paletteInput.addEventListener('input', renderPalette);
  els.paletteInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); movePalette(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); movePalette(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); activatePalette(paletteState.idx); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });
  els.paletteList.addEventListener('click', function (e) {
    var it = e.target.closest('.cmdk-item');
    if (it) activatePalette(Number(it.dataset.idx));
  });
  els.paletteList.addEventListener('mousemove', function (e) {
    var it = e.target.closest('.cmdk-item');
    if (!it) return;
    var idx = Number(it.dataset.idx);
    if (idx === paletteState.idx) return;
    paletteState.idx = idx;
    $$('.cmdk-item', els.paletteList).forEach(function (el) { el.classList.toggle('on', Number(el.dataset.idx) === idx); });
  });

  // 视口事件委托（首页卡片 / 排序 / 用途 / 分类下拉）
  els.vpBody.addEventListener('change', function (e) {
    if (state.view !== 'home') return;
    if (e.target.id === 'homeUseSelect') {
      state.use = e.target.value;
      var y0 = homeTab.pane.scrollTop;
      renderHome(); homeTab.pane.scrollTop = Math.min(y0, homeTab.pane.scrollHeight);
      return;
    }
    if (e.target.id === 'homeRoleSelect') {
      state.role = e.target.value;
      GK.store.set('role', state.role);
      var y1 = homeTab.pane.scrollTop;
      renderHome(); homeTab.pane.scrollTop = Math.min(y1, homeTab.pane.scrollHeight);
      return;
    }
    if (e.target.id === 'homeCatSelect') {
      var v = e.target.value;
      goHome(v === 'all' ? 'all' : v);
    }
  });
  els.vpBody.addEventListener('click', function (e) {
    if (state.view !== 'home') return;
    var chip = e.target.closest('.chip[data-sort]');
    if (chip) {
      state.sort = chip.dataset.sort; GK.store.set('sort', state.sort);
      var y = homeTab.pane.scrollTop;
      renderHome();
      homeTab.pane.scrollTop = Math.min(y, homeTab.pane.scrollHeight);
      return;
    }
    var card = e.target.closest('.card');
    if (!card) return;
    if (e.target.closest('.open') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    selectTool(card.dataset.id);
  });
  els.vpBody.addEventListener('dblclick', function (e) {
    if (state.view !== 'home') return;
    var card = e.target.closest('.card');
    if (card) { e.preventDefault(); openTool(card.dataset.id); }
  });

  // 全局键盘（不拦截浏览器 F11，全屏走右上角按钮 / 视图菜单 / 命令面板）
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) {
      var ztag = (e.target.tagName || '').toLowerCase();
      if (ztag !== 'input' && ztag !== 'textarea' && ztag !== 'select' && !e.target.isContentEditable) {
        var ztab = activeToolTab();
        if (ztab) { e.preventDefault(); undoLast(ztab); return; }
      }
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
      var stab = activeToolTab();
      if (stab) { e.preventDefault(); saveScheme(stab); return; }
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (paletteState.open) closePalette(); else openPalette();
      return;
    }
    if (e.key === 'Escape') {
      if (paletteState.open) { closePalette(); return; }
      if (els.modal.classList.contains('on')) { closeModal(); return; }
    }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (paletteState.open || els.modal.classList.contains('on')) return;
    if (state.view === 'home') {
      if (e.key === 'Enter' && selected) { e.preventDefault(); openTool(selected); }
      else if ((e.key === 'f' || e.key === 'F') && selected) { e.preventDefault(); toggleFav(selected); }
      else if (e.key === 'Escape' && selected) { e.preventDefault(); clearSelection(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); moveSelection(1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); moveSelection(-1); }
    }
    if (e.key === '?') { e.preventDefault(); showShortcuts(); }
  });

  // 路由：http(s) 下使用 History API 的独立地址（/tool/<id>/、/cat/<key>/、/fav/），file:// 继续用 hash
  function parseCfgQuery(qs) {
    if (!qs) return null;
    try {
      var q = new URLSearchParams(qs), c = q.get('cfg');
      if (c) { var js = b64dec(c); if (js) return JSON.parse(js); }
    } catch (e) {}
    return null;
  }
  function parseHashRoute() {
    var raw = location.hash.replace(/^#\/?/, '');
    var qi = raw.indexOf('?');
    var qs = '';
    if (qi >= 0) { qs = raw.slice(qi + 1); raw = raw.slice(0, qi); }
    var h = '';
    try { h = decodeURIComponent(raw).trim(); } catch (e) { h = ''; }
    var cfg = parseCfgQuery(qs);
    if (!h) return { view: 'home', filter: 'all' };
    if (h.indexOf('tool/') === 0) return { view: 'tool', id: h.slice(5).split('/')[0], cfg: cfg };
    if (h.indexOf('cat/') === 0) {
      var k = h.slice(4).split('/')[0];
      return { view: 'home', filter: CATS[k] ? 'cat:' + k : 'all' };
    }
    if (h === 'fav') return { view: 'home', filter: 'fav' };
    return { view: 'home', filter: 'all' };
  }
  function relativeRoutePath() {
    var basePath = new URL(ROOT_URL).pathname;
    var p = location.pathname;
    if (p.indexOf(basePath) === 0) p = p.slice(basePath.length);
    else p = p.replace(/^\/+/, '');
    try { p = decodeURIComponent(p); } catch (e) {}
    p = p.replace(/^\/+|\/+$/g, '');
    if (p === 'index.html') p = '';
    p = p.replace(/\/index\.html$/, '');
    return p;
  }
  function parseRoute() {
    var qcfg = parseCfgQuery(location.search);
    if (IS_HTTP) {
      var rel = relativeRoutePath();
      if (rel.indexOf('tool/') === 0) return { view: 'tool', id: rel.split('/')[1], cfg: qcfg };
      if (rel.indexOf('cat/') === 0) {
        var ck = rel.split('/')[1];
        return { view: 'home', filter: CATS[ck] ? 'cat:' + ck : 'all' };
      }
      if (rel === 'fav') return { view: 'home', filter: 'fav' };
    }
    try {
      var qs = new URLSearchParams(location.search || '');
      var qt = qs.get('tool'), qc = qs.get('cat');
      if (qt && GK.byId(qt)) return { view: 'tool', id: qt, cfg: qcfg };
      if (qc && CATS[qc]) return { view: 'home', filter: 'cat:' + qc };
      if (qs.get('fav')) return { view: 'home', filter: 'fav' };
    } catch (e) {}
    if (location.hash && location.hash !== '#' && location.hash !== '#/') return parseHashRoute();
    return { view: 'home', filter: 'all' };
  }
  function cleanUrlForRoute(r) {
    if (r.view === 'tool' && GK.byId(r.id)) {
      var u = urlForTool(r.id);
      if (r.cfg) u += '?cfg=' + encodeURIComponent(b64enc(JSON.stringify(r.cfg)));
      return u;
    }
    return urlForFilter(r.filter || 'all');
  }
  function onRoute() {
    var r = parseRoute();
    if (r.view === 'tool' && !GK.byId(r.id)) {
      if (IS_HTTP) { try { history.replaceState(null, '', ROOT_URL); } catch (e) {} }
      else if (location.hash !== '#/') { location.hash = '#/'; return; }
      r = { view: 'home', filter: 'all' };
    }
    if (IS_HTTP) {
      var clean = cleanUrlForRoute(r);
      var cur = location.origin + location.pathname + location.search;
      if (cur !== clean || (location.hash && location.hash !== '#')) {
        try { history.replaceState(null, '', clean); } catch (e) {}
      }
    }
    if (r.view === 'tool') {
      if (r.cfg) pendingShare = { id: r.id, state: r.cfg };
      if (activeKey === r.id) {
        var curTab = tabByKey(r.id);
        if (curTab && curTab.ready) applyPendingShare(curTab);
        updateDocumentTitle(); renderChrome(); updateMobileGate();
        return;
      }
      if (!tabByKey(r.id)) createTab(r.id);
      activateTab(r.id);
    } else {
      var changed = homeFilter !== r.filter;
      homeFilter = r.filter;
      state.filter = r.filter;
      if (activeKey !== 'home') activateTab('home');
      else { state.view = 'home'; state.toolId = null; selected = null; }
      if (!homeRendered || changed) renderHome();
      else { renderTree(); renderChrome(); renderInspector(); updateMobileGate(); updateDocumentTitle(); }
    }
    setTimeout(decorateCanvases, 60);
  }
  function onInternalClick(e) {
    if (!IS_HTTP || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || a.target === '_blank') return;
    var target;
    try { target = new URL(a.href, location.href); } catch (err) { return; }
    if (target.origin !== location.origin) return;
    var rootPath = new URL(ROOT_URL).pathname;
    if (target.pathname.indexOf(rootPath) !== 0) return;
    var rel = target.pathname.slice(rootPath.length);
    if (!(rel === '' || rel === 'index.html' || rel === 'fav/' || rel === 'fav' || /^(tool|cat)\//.test(rel))) return;
    e.preventDefault();
    if (target.href === location.href) { onRoute(); return; }
    try { history.pushState(null, '', target.href); } catch (err) { location.href = target.href; return; }
    onRoute();
  }
  window.addEventListener('popstate', onRoute);
  window.addEventListener('hashchange', onRoute);
  document.addEventListener('click', onInternalClick);
  window.addEventListener('resize', GK.debounce(function () {
    clampLayout();
    resizeAll();
    updateMobileGate();
  }, 160));

  // 分栏拖动
  initSplitter(els.splitLeft, 'left');
  initSplitter(els.splitRight, 'right');

  // PWA：只在 http(s) 下注册 Service Worker（file:// 直接双击也能用，只是不走缓存）
  if ('serviceWorker' in navigator && IS_HTTP) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(new URL('sw.js', ROOT_URL).href).then(function (reg) {
        // 页面空闲后再让 SW 后台预缓存 74 个静态入口页，避免与首屏/工具脚本抢连接
        var warmed = false;
        var warm = function () {
          if (warmed) return; warmed = true;
          var sw = reg.active || reg.waiting || navigator.serviceWorker.controller;
          if (sw) { try { sw.postMessage({ type: 'precache-pages' }); } catch (e) {} }
        };
        if (navigator.serviceWorker.controller || (reg && reg.active)) setTimeout(warm, 1800);
        else if (reg) reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () { if (nw.state === 'activated') setTimeout(warm, 1800); });
        });
        navigator.serviceWorker.addEventListener('controllerchange', function () { setTimeout(warm, 1800); });
      }).catch(function () {});
    });
  }

  /* ---------------- 启动 ---------------- */
  applyAppearance(state.style, state.mode, true);
  applyInspectorState();
  initHomeTab();
  initMobileTabs();
  initMobileGate();
  restoreTabs();
  clampLayout();
  updateFullUI();
  observeCanvases();
  (function bootRoute() {
    if (IS_HTTP) {
      // 独立地址 /tool/<id>/、/cat/<key>/、/fav/ 与旧的 ?tool= / #/tool/ 都统一成干净地址
      var r = parseRoute();
      if (r.view === 'tool' && !GK.byId(r.id)) {
        try { history.replaceState(null, '', ROOT_URL); } catch (e) {}
      } else {
        var clean = cleanUrlForRoute(r);
        var cur = location.origin + location.pathname + location.search;
        if (cur !== clean || (location.hash && location.hash !== '#')) {
          try { history.replaceState(null, '', clean); } catch (e) {}
        }
      }
      onRoute();
      return;
    }
    // 本地双击：兼容 ?tool= / ?cat= 查询串
    try {
      var qs = new URLSearchParams(location.search || '');
      var qt = qs.get('tool'), qc = qs.get('cat');
      if (!location.hash || location.hash === '#' || location.hash === '#/') {
        if (qt && GK.byId(qt)) { location.hash = '#/tool/' + encodeURIComponent(qt); return; }
        if (qc && GK.CATS && GK.CATS[qc]) { location.hash = '#/cat/' + encodeURIComponent(qc); return; }
      }
    } catch (e) {}
    var h = location.hash;
    var explicit = h && h !== '#' && h !== '#/';
    if (!explicit) {
      var last = GK.store.get('activeTab', 'home');
      if (last && last !== 'home' && GK.byId(last) && tabByKey(last)) {
        activateTab(last);
        syncUrl(true);
        return;
      }
    }
    onRoute();
  })();

  window.GK_APP = {
    state: state, tabs: tabs, openTool: openTool, closeTab: closeTab, activateTab: activateTab,
    selectTool: selectTool, openPalette: openPalette, closePalette: closePalette,
    toggleFullscreen: toggleFullscreen, toggleFocus: toggleFocus, resetLayout: resetLayout,
    cycleStyle: cycleStyle, exportCharts: exportCharts, exportReportZip: exportReportZip,
    zipStore: zipStore, decorateCanvases: decorateCanvases,
    getActiveKey: function () { return activeKey; }
  };
})();
