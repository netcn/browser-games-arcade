/* ============================================================
   netcn 统一运行时内核 · v20261207a2
   ------------------------------------------------------------
   七站共用一份：判站、明暗、中英字典、顶栏/页脚/菜单/搜索/无障碍文案、
   首页标题、移动端 App 底部 Tab、状态栏颜色、PWA 安装钩子。
   各站业务核心（检索 / 题库 / 游戏 / 气象 / 工具 / 模板）仍完全独立。

   2026-12-07：七站统一入口（导航 / 问答 / 体操 / 工具 / 模板 / 火烧云 / 游戏）。
   桌面顶栏列全七站；≤1099 收为「菜单 + 底部导航」，不做横向滑动。
   事件契约不变：ncn:theme / ncn:lang 仍是唯一真源。
   ============================================================ */
(function () {
  'use strict';
  var d = document, r = d.documentElement;
  var host = (location.hostname || '').replace(/^www\./, '');
  var key = /^ask\./.test(host) ? 'ask' : /^quiz\./.test(host) ? 'quiz'
    : /^game\./.test(host) ? 'game' : /^sky\./.test(host) ? 'sky'
    : /^template\./.test(host) ? 'template'
    : /^tools\./.test(host) ? 'tools' : 'nav';
  var path = (location.pathname || '').split('/')[1] || '';
  var local = host === 'localhost' || host === '127.0.0.1';
  if (local) {
    /* 8802/8803 是两站独立根服务，路径里没有站名前缀，按端口判站；
       否则 ask 内页 /topic/... 会被误判成 nav，品牌名渲染错站。 */
    if (location.port === '8080') key = 'tools';
    else if (location.port === '8802') key = 'ask';
    else if (location.port === '8803') key = 'sky';
    else if (path === 'quiz' || path === 'game' || path === 'ask' || path === 'sky' || path === 'tools' || path === 'template') key = path;
    else if (path === 'home') key = 'nav';
  }
  var force = (location.search.match(/[?&]nc=(nav|ask|quiz|game|sky|tools|template)/) || [])[1];
  if (force) key = force;

  var SITES = ['nav', 'ask', 'quiz', 'tools', 'template', 'sky', 'game'];
  var URL_LIVE = {
    nav: 'https://netcn.org/', ask: 'https://ask.netcn.org/', quiz: 'https://quiz.netcn.org/',
    game: 'https://game.netcn.org/', sky: 'https://sky.netcn.org/',
    tools: 'https://tools.netcn.org/', template: 'https://template.netcn.org/'
  };
  /* 本地预览用四套静态服务（repo root / ask/www / sky / template），端口与验收脚本一致 */
  var URL_LOCAL = {
    nav: 'http://127.0.0.1:8801/home/', ask: 'http://127.0.0.1:8802/?nc=ask',
    quiz: 'http://127.0.0.1:8801/quiz/', game: 'http://127.0.0.1:8801/game/',
    sky: 'http://127.0.0.1:8803/?nc=sky',
    tools: 'http://127.0.0.1:8080/', template: 'http://127.0.0.1:8081/'
  };
  var URLS = local ? URL_LOCAL : URL_LIVE;
  var ICON = { nav: '🧭', ask: '🔬', quiz: '🧩', game: '🕹️', sky: '🌇', tools: '📐', template: '📄' };
  /* 顶部 / 页脚 / 底部 Tab 统一为 netcn 六站；外站不再进导航。 */
  var EXTRA_TAB = [];

  /* ---------- 1. 全站中英字典（唯一真源） ---------- */
  var I18N = {
    zh: {
      site: { nav: '导航', ask: '科学问答', quiz: '头脑体操', game: '玩游戏', sky: '火烧云', chenhua: '出尘入画', xiqi: '稀奇奇', chidu: '尺度', tools: '工具箱', template: '模板库' },
      tab: { nav: '导航', ask: '问答', quiz: '脑力', game: '游戏', sky: '观天', chenhua: '尘画', xiqi: '稀奇', chidu: '尺度', tools: '工具', template: '模板' },
      brand: { nav: '简洁导航', ask: '科学问答', quiz: '头脑体操', game: '游戏厅', sky: '火烧云', tools: '工具', template: '模板' },
      desc: {
        nav: '站群入口与精选外链', ask: '科学解释与知识库', quiz: '脑筋急转弯与练习',
        tools: '计算、换算、文件', template: '简历、办公、学习模板',
        sky: '晚霞、朝霞、星空', game: '打开即玩的小游戏'
      },
      ph: {
        nav: '搜索站点...', ask: '搜索科学问题，或随便逛逛…', quiz: '搜索 1,166 题…',
        game: '搜索游戏…（按 / 聚焦）', sky: '搜城市，如 上海 / 敦煌',
        tools: '搜索工具，如 英寸、鞋码、USD…',
        template: '搜索模板，如 简历、发票、计划表…'
      },
      footNote: 'CC BY 4.0 · netcn.org',
      footSite: {
        nav: '900+ 站点',
        ask: '1,057 题 · 93 篇深度 Hub',
        quiz: '1,166 题',
        game: '49 款游戏',
        sky: '518 城 · 数据仅供参考',
        tools: '工具站 · 本地计算',
        template: '免费模板 · 本地下载'
      },
      title: {
        nav: '简洁导航 - 精选网址导航 | netcn.org',
        ask: '科学问答 · 93 篇深度 Hub + 1,057 题 | ask.netcn.org',
        quiz: '头脑体操 - 1,166 道脑筋急转弯·猜字谜·猜谜语·智力测试',
        game: '游戏厅 · 49 款游戏 | netcn.org',
        sky: '火烧云 · 今晚晚霞、朝霞、星空、月亮观测指南',
        tools: '工具箱 · 度量衡、尺寸、汇率与日常计算 | tools.netcn.org',
        template: '模板库 · 简历、办公、学习模板免费下载 | template.netcn.org'
      },
      themeDark: '切换为深色', themeLight: '切换为浅色',
      langToEn: '切换到英文', langToZh: '切换到中文',
      aHome: '返回首页', aNav: 'netcn 站点导航', aSites: 'netcn 站点',
      aSearch: '搜索', aTab: '站点切换', aMenu: '打开站群菜单', aClose: '关闭站群菜单',
      installTitle: '把 netcn 装到桌面，用起来更像 App', installBtn: '安装', installNo: '不用了'
    },
    en: {
      site: { nav: 'Nav', ask: 'Science Q&A', quiz: 'Brain Teasers', game: 'Games', sky: 'Sky Watch', chenhua: 'Chenhua', xiqi: 'Xiqiqi', chidu: 'Chidu', tools: 'Tools', template: 'Templates' },
      tab: { nav: 'Nav', ask: 'Ask', quiz: 'Quiz', game: 'Games', sky: 'Sky', chenhua: 'Chenhua', xiqi: 'Xiqiqi', chidu: 'Chidu', tools: 'Tools', template: 'Templates' },
      brand: { nav: 'Simple Nav', ask: 'Science Q&A', quiz: 'Brain Teasers', game: 'Arcade', sky: 'Sky Watch', tools: 'Tools', template: 'Templates' },
      desc: {
        nav: 'Curated links & site directory', ask: 'Science explained, clearly', quiz: 'Brain teasers & practice',
        tools: 'Calculators, converters & files', template: 'Resumes, office & study templates',
        sky: 'Sunset, sunrise, stars & moon', game: 'Instant browser games'
      },
      ph: {
        nav: 'Search sites...', ask: 'Search science questions, or just wander…',
        quiz: 'Search 1,166 questions...', game: 'Search games...', sky: 'Search a city, e.g. Shanghai',
        tools: 'Search tools, e.g. inch, shoe size, USD…',
        template: 'Search templates, e.g. resume, invoice, planner…'
      },
      footNote: 'CC BY 4.0 · netcn.org',
      footSite: {
        nav: '900+ sites',
        ask: '1,057 Q · 93 hubs',
        quiz: '1,166 puzzles',
        game: '49 games',
        sky: '518 cities · for reference',
        tools: 'Tools · local processing',
        template: 'Free templates · local downloads'
      },
      title: {
        nav: 'Simple Nav - A clean start page | netcn.org',
        ask: 'Science Q&A · 93 hubs, 1,057 questions | ask.netcn.org',
        quiz: 'Brain Teasers · 1,166 Chinese wordplay & IQ puzzles | quiz.netcn.org',
        game: 'Arcade · 49 games, play instantly | game.netcn.org',
        sky: "Sky Watch · Tonight's sunset, stars & moon outlook | sky.netcn.org",
        tools: 'Tools · Units, Sizes, Rates & Everyday Calculators | tools.netcn.org',
        template: 'Templates · Free resumes, office & study templates | template.netcn.org'
      },
      themeDark: 'Switch to dark', themeLight: 'Switch to light',
      langToEn: 'Switch to English', langToZh: 'Switch to Chinese',
      aHome: 'Home', aNav: 'netcn site navigation', aSites: 'netcn sites',
      aSearch: 'Search', aTab: 'Switch site', aMenu: 'Open site menu', aClose: 'Close site menu',
      installTitle: 'Install netcn for an app-like experience', installBtn: 'Install', installNo: 'No thanks'
    }
  };
  /* 静态 HTML 里的中文 aria-label → 字典键（双向，保证切回中文也能还原） */
  var ARIA = {
    '返回首页': 'aHome', 'Home': 'aHome',
    'netcn 站点导航': 'aNav', 'netcn site navigation': 'aNav',
    'netcn 站点': 'aSites', 'netcn sites': 'aSites',
    '搜索': 'aSearch', 'Search': 'aSearch',
    '站点切换': 'aTab', 'Switch site': 'aTab'
  };

  /* ---------- 2. 跨子域状态 ---------- */
  var LKEY = { game: 'arcade_lang' };
  var lkey = LKEY[key] || 'lang';
  /* 同名 cookie 可能并存：早期版本未设 Domain，留下了 host-only 版本；
     之后又写了 .netcn.org 版本。浏览器发送时两者都会带上，取第一个会
     读到旧值 → 表现为「切了暗色，回到某个站又变回去」。这里取最后一个
     （同 path 下按创建时间排序，新写的在后），写入时先清掉两种旧值。 */
  function get(n) {
    var parts = (d.cookie || '').split(/;\s*/), out = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].indexOf('=');
      if (p > 0 && parts[i].slice(0, p) === n) out = decodeURIComponent(parts[i].slice(p + 1));
    }
    return out;
  }
  function put(n, v) {
    var dom = /(^|\.)netcn\.org$/.test(host) ? '; Domain=.netcn.org' : '';
    try {
      d.cookie = n + '=; Path=/; Max-Age=0; SameSite=Lax';
      if (dom) d.cookie = n + '=; Path=/; Max-Age=0; SameSite=Lax' + dom;
    } catch (e) {}
    d.cookie = n + '=' + encodeURIComponent(v) + '; Path=/; Max-Age=31536000; SameSite=Lax' + dom;
  }
  var ct = get('ncn_theme'), cl = get('ncn_lang');
  try {
    if (ct && ct !== localStorage.getItem('theme')) localStorage.setItem('theme', ct);
    if (cl && cl !== localStorage.getItem(lkey)) localStorage.setItem(lkey, cl);
  } catch (e) {}

  function sysDark() { try { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  function validTheme(v) { return v === 'dark' || v === 'light' ? v : ''; }
  /* 优先级：运行时已应用的 data-theme → 本域记忆 → 全域 cookie → 系统偏好。
     cookie 兜底是为了跨子域：五个站 localStorage 互不相通，只有 .netcn.org 的
     cookie 能把「用户在别的站选过的明暗」带过来。 */
  function curTheme() {
    var a = validTheme(r.getAttribute('data-theme'));
    if (a) return a;
    try { var s = validTheme(localStorage.getItem('theme')); if (s) return s; } catch (e) {}
    var c = validTheme(get('ncn_theme'));
    if (c) return c;
    return sysDark() ? 'dark' : 'light';
  }
  var DEFLANG = { quiz: 'zh' };
  function curLang() {
    var s = null; try { s = localStorage.getItem(lkey); } catch (e) {}
    return s || DEFLANG[key] || (/^zh/.test((navigator.language || '').toLowerCase()) ? 'zh' : 'en');
  }
  function T(l) { return I18N[l === 'en' ? 'en' : 'zh']; }

  /* ---------- 3. 全站文案重渲染（幂等） ---------- */
  function isHome() {
    var p = (location.pathname || '').replace(/index\.html$/, '');
    return p === '/' || p === '' || (local && /^\/(home|quiz|game|sky|ask\/www|tools)\/$/.test(p));
  }
  /* 现有 1,973 个 HTML 只写入了五站入口；三个外站和免责声明由这里补齐。
     只在缺失时追加，主站已经静态写死的 8 项不会被重复插入。 */
  /* 内页（尤其头脑体操 1,200+ 道题）历史上只写了站内工具，没有主题/语言键。
     在这些页面补上同一组控件；游戏详情页由另一条适配线处理，避免插手。 */
  function ensureTools() {
    if (key === 'game') return;
    var l = curLang();
    var shell = d.querySelector('.nc-shell');
    if (!shell) return;
    var tools = shell.querySelector('.nc-tools');
    if (!tools) {
      tools = d.createElement('div');
      tools.className = 'nc-tools';
      shell.appendChild(tools);
    }
    if (!d.getElementById('ncTheme')) {
      var th = d.createElement('button');
      th.className = 'nc-tool'; th.id = 'ncTheme'; th.type = 'button';
      th.setAttribute('aria-label', l === 'en' ? 'Switch to dark' : '切换明暗');
      th.textContent = '☾';
      tools.appendChild(th);
    }
    if (!d.getElementById('ncLang')) {
      var lg = d.createElement('button');
      lg.className = 'nc-tool'; lg.id = 'ncLang'; lg.type = 'button';
      lg.setAttribute('aria-label', l === 'en' ? 'Switch to Chinese' : '切换到英文');
      lg.textContent = l === 'en' ? 'ZH' : 'EN';
      tools.appendChild(lg);
    }
  }
  function ensureSiteLinks(box, t) {
    var existing = {};
    [].slice.call(box.querySelectorAll('a[data-nc-to]')).forEach(function (a) {
      existing[a.getAttribute('data-nc-to')] = a;
    });
    [].slice.call(box.querySelectorAll('a[data-nc-to]')).forEach(function (a) {
      if (SITES.indexOf(a.getAttribute('data-nc-to')) < 0) a.remove();
    });
    SITES.forEach(function (k) {
      var a = existing[k];
      if (!a) { a = d.createElement('a'); a.setAttribute('data-nc-to', k); }
      a.href = URLS[k];
      a.textContent = t.site[k] || k;
      box.appendChild(a);
    });
  }
  function ensureShell() {
    var l = curLang(), t = T(l);
    ['.nc-sw', '.nc-foot-nav'].forEach(function (sel) {
      var box = d.querySelector(sel);
      if (box) ensureSiteLinks(box, t);
    });
    [].slice.call(d.querySelectorAll('.nc-foot')).forEach(function (foot) {
      if (foot.querySelector('.nc-foot-legal')) return;
      var a = d.createElement('a');
      a.className = 'nc-foot-legal';
      a.href = 'https://netcn.org/disclaimer/';
      a.textContent = l === 'en' ? 'Disclaimer' : '免责声明';
      a.setAttribute('data-zh', '免责声明');
      a.setAttribute('data-en', 'Disclaimer');
      var site = foot.querySelector('.nc-foot-site');
      if (site) foot.insertBefore(a, site); else foot.appendChild(a);
    });
    ensureTools();
  }
  function applyI18n(l) {
    var t = T(l);
    /* 站名：顶栏与页脚，按 data-nc-to 定位，与静态文案无关 */
    [].slice.call(d.querySelectorAll('.nc-sw a[data-nc-to],.nc-foot-nav a[data-nc-to]')).forEach(function (a) {
      var k = a.getAttribute('data-nc-to');
      if (t.site[k]) a.textContent = t.site[k];
    });
    /* 品牌名 */
    [].slice.call(d.querySelectorAll('.nc-brand-txt')).forEach(function (e) { if (t.brand[key]) e.textContent = t.brand[key]; });
    /* 搜索框 */
    [].slice.call(d.querySelectorAll('.nc-search input')).forEach(function (e) {
      e.setAttribute('placeholder', t.ph[key]);
      e.setAttribute('aria-label', t.aSearch);
    });
    /* 无障碍标签：中文与英文写法都能还原 */
    [].slice.call(d.querySelectorAll('[aria-label]')).forEach(function (e) {
      var a = e.getAttribute('aria-label');
      if (ARIA[a]) e.setAttribute('aria-label', t[ARIA[a]]);
    });
    /* 工具按钮 */
    var th = d.getElementById('ncTheme'), lg = d.getElementById('ncLang');
    if (th) {
      th.textContent = curTheme() === 'dark' ? '☀' : '☾';
      th.setAttribute('aria-label', curTheme() === 'dark' ? t.themeLight : t.themeDark);
    }
    if (lg) {
      lg.textContent = l === 'en' ? 'ZH' : 'EN';
      lg.setAttribute('aria-label', l === 'en' ? t.langToZh : t.langToEn);
    }
    /* 页脚 */
    [].slice.call(d.querySelectorAll('.nc-foot-note')).forEach(function (e) { e.textContent = t.footNote; });
    [].slice.call(d.querySelectorAll('.nc-foot-site')).forEach(function (e) {
      /* 火烧云城市页自带 data-zh/data-en 且含站内链接，交给页面自己的双语逻辑；
         其余站（含 home 的静态双语属性）一律由统一字典渲染 */
      if (key === 'sky' && e.hasAttribute('data-zh') && e.hasAttribute('data-en')) return;
      if (key === 'quiz' && e.querySelector('a')) {
        e.innerHTML = t.footSite[key] + ' · <a href="/lib/">' + (l === 'en' ? 'Browse by category' : '按分类浏览') + '</a> · <a href="/topics/">' + (l === 'en' ? 'Browse by topic' : '按主题浏览') + '</a>';
      } else {
        e.innerHTML = t.footSite[key];
      }
    });
    [].slice.call(d.querySelectorAll('.nc-foot-legal')).forEach(function (a) {
      a.textContent = l === 'en' ? 'Disclaimer' : '免责声明';
    });
    /* 首页标题（内页标题保留，避免破坏 SEO） */
    if (isHome() && t.title[key]) d.title = t.title[key];
    /* 站群菜单 */
    renderMenu(l);
    /* 底部 Tab */
    var bar = d.querySelector('.nc-tabbar');
    if (bar) {
      bar.setAttribute('aria-label', t.aTab);
      [].slice.call(bar.querySelectorAll('a[data-nc-to]')).forEach(function (a) {
        var k = a.getAttribute('data-nc-to'), tx = a.querySelector('.nc-tab-tx');
        var label = t.tab[k];
        if (tx && label) tx.textContent = label;
      });
    }
    r.setAttribute('data-nc-lang', l);
  }

  /* ---------- 4. 顶栏高亮 / 主题色 ---------- */
  function paint() {
    [].slice.call(d.querySelectorAll('.nc-shell,.nc-inner,.nc-sw,.nc-foot')).forEach(function (s) { s.setAttribute('data-nc', key); });
    [].slice.call(d.querySelectorAll('[data-nc-to]')).forEach(function (a) {
      if (a.getAttribute('data-nc-to') === key) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
  function themeColor(t) {
    var m = d.querySelector('meta[name="theme-color"]');
    if (!m) { m = d.createElement('meta'); m.setAttribute('name', 'theme-color'); d.head.appendChild(m); }
    m.setAttribute('content', t === 'dark' ? '#10141c' : '#fafbfc');
  }

  function applyTheme(t, silent) {
    if (t !== 'dark') t = 'light';
    r.setAttribute('data-theme', t);
    if (t === 'dark') r.classList.add('dark'); else r.classList.remove('dark');
    themeColor(t);
    var b = d.getElementById('ncTheme');
    if (b) {
      b.textContent = t === 'dark' ? '☀' : '☾';
      b.setAttribute('aria-label', T(curLang())[t === 'dark' ? 'themeLight' : 'themeDark']);
    }
    if (!silent) {
      try { localStorage.setItem('theme', t); } catch (e) {}
      put('ncn_theme', t);
      try { d.dispatchEvent(new CustomEvent('ncn:theme', { detail: { theme: t } })); } catch (e) {}
    }
  }
  function applyLang(l, silent) {
    if (l !== 'en') l = 'zh';
    try { localStorage.setItem(lkey, l); } catch (e) {}
    if (!silent) put('ncn_lang', l);
    r.setAttribute('lang', l === 'en' ? 'en' : 'zh-CN');
    applyI18n(l);
    if (!silent) {
      try { d.dispatchEvent(new CustomEvent('ncn:lang', { detail: { lang: l } })); } catch (e) {}
    }
  }

  /* ---------- 4.5 窄屏站群菜单 ---------- */
  function renderMenu(l) {
    var t = T(l), list = d.querySelector('.nc-sitemenu-list'), title = d.getElementById('ncSiteMenuTitle');
    if (!list || !title) return;
    title.textContent = l === 'en' ? 'netcn sites' : 'netcn 站点';
    list.innerHTML = SITES.map(function (k) {
      var cur = k === key ? ' aria-current="page"' : '';
      return '<a href="' + URLS[k] + '" data-nc-to="' + k + '"' + cur + '>' +
        '<span class="nc-sitemenu-ic" aria-hidden="true">' + ICON[k] + '</span>' +
        '<span class="nc-sitemenu-tx"><b>' + t.site[k] + '</b><small>' + (t.desc[k] || '') + '</small></span></a>';
    }).join('');
    var close = d.querySelector('.nc-sitemenu-close');
    if (close) close.setAttribute('aria-label', l === 'en' ? 'Close site menu' : '关闭站群菜单');
    var btn = d.getElementById('ncMenuBtn');
    if (btn) btn.setAttribute('aria-label', l === 'en' ? 'Open site menu' : '打开站群菜单');
  }
  function buildMenu(l) {
    if (!d.body || d.querySelector('.nc-sitemenu')) return;
    var t = T(l), tools = d.querySelector('.nc-tools');
    var btn = d.createElement('button');
    btn.type = 'button'; btn.className = 'nc-menu-btn'; btn.id = 'ncMenuBtn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'ncSiteMenu');
    btn.setAttribute('aria-label', t.aMenu);
    btn.innerHTML = '<span aria-hidden="true">☰</span>';
    if (tools) tools.insertBefore(btn, tools.firstChild);
    else { var shell = d.querySelector('.nc-shell'); if (shell) shell.appendChild(btn); }
    var overlay = d.createElement('div');
    overlay.className = 'nc-sitemenu'; overlay.id = 'ncSiteMenu';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'ncSiteMenuTitle');
    overlay.innerHTML = '<div class="nc-sitemenu-panel"><div class="nc-sitemenu-head"><strong id="ncSiteMenuTitle"></strong><button type="button" class="nc-sitemenu-close">×</button></div><nav class="nc-sitemenu-list"></nav></div>';
    d.body.appendChild(overlay);
    var closeBtn = overlay.querySelector('.nc-sitemenu-close');
    function openMenu() {
      renderMenu(curLang());
      overlay.hidden = false;
      requestAnimationFrame(function () { overlay.classList.add('is-open'); });
      btn.setAttribute('aria-expanded', 'true');
      d.body.classList.add('nc-menu-open');
      closeBtn.focus();
    }
    function closeMenu() {
      overlay.classList.remove('is-open');
      overlay.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      d.body.classList.remove('nc-menu-open');
      btn.focus();
    }
    btn.addEventListener('click', openMenu);
    closeBtn.addEventListener('click', closeMenu);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeMenu(); });
    d.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
      if (e.key !== 'Tab') return;
      var f = overlay.querySelectorAll('a[href],button');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- 5. 移动端 App 壳：底部 Tab ---------- */
  function buildTab(l) {
    if (!d.body || d.querySelector('.nc-tabbar')) return;
    var t = T(l), bar = d.createElement('nav');
    bar.className = 'nc-tabbar';
    bar.setAttribute('aria-label', t.aTab);
    bar.setAttribute('data-nc', key);
    var tabs = SITES.map(function (k) { return { key: k, href: URLS[k], icon: ICON[k] }; });
    tabs.forEach(function (item) {
      var k = item.key;
      var a = d.createElement('a');
      a.href = item.href;
      a.setAttribute('data-nc-to', k);
      if (k === key) a.setAttribute('aria-current', 'page');
      var label = t.tab[k];
      a.innerHTML = '<span class="nc-tab-ic" aria-hidden="true">' + item.icon + '</span>' +
        '<span class="nc-tab-tx">' + label + '</span>';
      bar.appendChild(a);
    });
    d.body.appendChild(bar);
    d.body.classList.add('nc-has-tabbar');
  }

  /* ---------- 6. PWA 安装钩子（克制、可关闭、只提一次） ---------- */
  var deferred = null;
  function initInstall() {
    addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e;
      var dismissed = false;
      try { dismissed = localStorage.getItem('ncn_install_dismissed') === '1'; } catch (err) {}
      if (dismissed || matchMedia('(display-mode: standalone)').matches) return;
      if (!matchMedia('(max-width:768px)').matches) return;
      setTimeout(function () {
        if (!deferred || d.querySelector('.nc-install')) return;
        var t = T(curLang()), box = d.createElement('div');
        box.className = 'nc-install';
        box.innerHTML = '<span class="nc-install-tx">' + t.installTitle + '</span>' +
          '<button type="button" class="nc-install-go">' + t.installBtn + '</button>' +
          '<button type="button" class="nc-install-no" aria-label="×">×</button>';
        box.querySelector('.nc-install-no').addEventListener('click', function () {
          box.remove(); try { localStorage.setItem('ncn_install_dismissed', '1'); } catch (err) {}
        });
        box.querySelector('.nc-install-go').addEventListener('click', function () {
          box.remove(); if (deferred && deferred.prompt) deferred.prompt(); deferred = null;
        });
        d.body.appendChild(box);
      }, 4000);
    });
  }

  /* ---------- 7. 初始化 ---------- */
  function init() {
    r.classList.add('nc-js');
    ensureShell();
    paint();
    applyTheme(curTheme(), true);
    applyLang(curLang(), true);
    buildMenu(curLang());
    buildTab(curLang());
    applyI18n(curLang());
    initInstall();
    /* 首次访问（用户从未手动选过）时跟随系统明暗；一旦点过切换，就以用户选择为准。 */
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var followSystem = function () {
        var chosen = false;
        try { chosen = !!validTheme(localStorage.getItem('theme')); } catch (e) {}
        if (!chosen && !get('ncn_theme')) applyTheme(mq.matches ? 'dark' : 'light', true);
      };
      if (mq.addEventListener) mq.addEventListener('change', followSystem);
      else if (mq.addListener) mq.addListener(followSystem);
    } catch (e) {}
    d.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#ncTheme,#ncLang') : null;
      if (!b) return;
      if (b.id === 'ncTheme') applyTheme(curTheme() === 'dark' ? 'light' : 'dark');
      else applyLang(curLang() === 'zh' ? 'en' : 'zh');
    }, true);
  }
  if (d.readyState === 'loading') {
    /* 尽早重渲染一次，减少 EN 用户看到的中文闪烁 */
    d.addEventListener('readystatechange', function () { if (d.readyState === 'interactive') applyI18n(curLang()); });
    d.addEventListener('DOMContentLoaded', init);
  } else init();

  /* 页面自有开关改完后写回全域 cookie。
     只有用户真正选过主题（localStorage 有值）才写，避免把「首访跟随系统」
     固化成用户选择——否则系统切换后就不再跟随，表现为「有时不保留」。 */
  function mirror() {
    var chosen = false;
    try { chosen = !!validTheme(localStorage.getItem('theme')); } catch (e) {}
    if (chosen) put('ncn_theme', r.getAttribute('data-theme') || curTheme());
    var l = null; try { l = localStorage.getItem(lkey); } catch (e) {}
    if (l) put('ncn_lang', l);
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.nc-tools button,.nc-sw button,#themeToggle,#langToggle,.lang-btn,#lang,#theme') : null;
    if (b) setTimeout(mirror, 0);
  }, true);
  addEventListener('pageshow', mirror);

  /* ---------- 8. 对外 API：各站内容层可复用同一份字典 ---------- */
  window.NETCN = {
    site: key,
    lang: curLang,
    dict: I18N,
    t: function (name) { return T(curLang())[name]; },
    ph: function () { return T(curLang()).ph[key]; },
    on: function (evt, fn) { d.addEventListener(evt, fn); }
  };
})();
