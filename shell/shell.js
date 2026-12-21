/* ============================================================
   netcn 统一运行时内核 · v20261221a2
   单一源：core/shell/shell.src.js；sync-shell.mjs 把 core/sites.json 编译注入
   （替换 20261221a2 / {"version":"20261221a2","order":["nav","ask","quiz","soft","tools","res","sky","game"],"detect":[["ask.","ask"],["quiz.","quiz"],["soft.","soft"],["tools.","tools"],["res.","res"],["sky.","sky"],["game.","game"]],"ports":[["8802","ask"],["8804","soft"],["8080","tools"],["8081","res"],["8803","sky"]],"pathKeys":["ask","quiz","soft","tools","res","sky","game"],"urlLive":{"nav":"https://netcn.org/","ask":"https://ask.netcn.org/","quiz":"https://quiz.netcn.org/","soft":"https://soft.netcn.org/","tools":"https://tools.netcn.org/","res":"https://res.netcn.org/","sky":"https://sky.netcn.org/","game":"https://game.netcn.org/"},"urlLocal":{"nav":"http://127.0.0.1:8801/home/","ask":"http://127.0.0.1:8802/?nc=ask","quiz":"http://127.0.0.1:8801/quiz/","soft":"http://127.0.0.1:8804/?nc=soft","tools":"http://127.0.0.1:8080/","res":"http://127.0.0.1:8081/","sky":"http://127.0.0.1:8803/?nc=sky","game":"http://127.0.0.1:8801/game/"},"icon":{"nav":"🧭","ask":"🔬","quiz":"🧩","soft":"📦","tools":"📐","res":"📄","sky":"🌇","game":"🕹️"},"i18n":{"zh":{"site":{"nav":"导航","ask":"科学问答","quiz":"头脑体操","game":"玩游戏","sky":"火烧云","chenhua":"出尘入画","xiqi":"稀奇奇","chidu":"尺度","tools":"工具箱","res":"素材库","soft":"软件库"},"tab":{"nav":"导航","ask":"问答","quiz":"脑力","game":"游戏","sky":"观天","chenhua":"尘画","xiqi":"稀奇","chidu":"尺度","tools":"工具","res":"素材","soft":"软件"},"brand":{"nav":"简洁导航","ask":"科学问答","quiz":"头脑体操","game":"游戏厅","sky":"火烧云","tools":"工具","res":"素材库","soft":"软件库"},"desc":{"nav":"站群入口与精选外链","ask":"科学解释与知识库","quiz":"脑筋急转弯与练习","tools":"计算、换算、文件","res":"免费模板素材下载","sky":"晚霞、朝霞、星空","game":"打开即玩的小游戏","soft":"免费开源软件推荐"},"ph":{"nav":"搜索站点...","ask":"搜索科学问题，或随便逛逛…","quiz":"搜索 1,623 题…","game":"搜索游戏…（按 / 聚焦）","sky":"搜城市，如 上海 / 敦煌","tools":"搜索工具，如 英寸、鞋码、USD…","res":"搜索模板，如 简历、发票、计划表…","soft":"搜索软件，如 视频剪辑、笔记…"},"footNote":"内容 CC BY 4.0 · 代码 MIT · netcn.org","footSite":{"nav":"900+ 站点","ask":"1,176 题 · 114 篇深度 Hub","quiz":"1,623 题","game":"44 款游戏","sky":"556 城 · 数据仅供参考","tools":"工具站 · 本地计算","res":"免费素材 · 本地下载","soft":"开源软件 · 持续收录"},"title":{"nav":"简洁导航 - 精选网址导航 | netcn.org","ask":"科学问答 · 114 篇深度 Hub + 1,176 题 | ask.netcn.org","quiz":"头脑体操 - 1,623 道脑筋急转弯·猜字谜·猜谜语·智力测试","game":"游戏厅 · 44 款游戏 | netcn.org","sky":"火烧云 · 今晚晚霞、朝霞、星空、月亮观测指南","tools":"工具箱 · 度量衡、尺寸、汇率与日常计算 | tools.netcn.org","res":"素材库 · 简历、办公、学习模板免费下载 | res.netcn.org","soft":"软件库 · 热门软件的免费开源替代 | soft.netcn.org"},"themeDark":"切换为深色","themeLight":"切换为浅色","langToEn":"切换到英文","langToZh":"切换到中文","aHome":"返回首页","aNav":"netcn 站点导航","aSites":"netcn 站点","aSearch":"搜索","aTab":"站点切换","aMenu":"打开站群菜单","aClose":"关闭站群菜单","aSkip":"跳到主要内容","installTitle":"把 netcn 装到桌面，用起来更像 App","installBtn":"安装","installNo":"不用了"},"en":{"site":{"nav":"Nav","ask":"Science Q&A","quiz":"Brain Teasers","game":"Games","sky":"Sky Watch","chenhua":"Chenhua","xiqi":"Xiqiqi","chidu":"Chidu","tools":"Tools","res":"Resources","soft":"Software"},"tab":{"nav":"Nav","ask":"Ask","quiz":"Quiz","game":"Games","sky":"Sky","chenhua":"Chenhua","xiqi":"Xiqiqi","chidu":"Chidu","tools":"Tools","res":"Resources","soft":"Soft"},"brand":{"nav":"Simple Nav","ask":"Science Q&A","quiz":"Brain Teasers","game":"Arcade","sky":"Sky Watch","tools":"Tools","res":"Resources","soft":"Software"},"desc":{"nav":"Curated links & site directory","ask":"Science explained, clearly","quiz":"Brain teasers & practice","tools":"Calculators, converters & files","res":"Free templates & resources","sky":"Sunset, sunrise, stars & moon","game":"Instant browser games","soft":"Free open-source software picks"},"ph":{"nav":"Search sites...","ask":"Search science questions, or just wander…","quiz":"Search 1,623 questions...","game":"Search games...","sky":"Search a city, e.g. Shanghai","tools":"Search tools, e.g. inch, shoe size, USD…","res":"Search templates, e.g. resume, invoice, planner…","soft":"Search software, e.g. video editor, notes…"},"footNote":"Content CC BY 4.0 · Code MIT · netcn.org","footSite":{"nav":"900+ sites","ask":"1,176 Q · 114 hubs","quiz":"1,623 puzzles","game":"44 games","sky":"556 cities · for reference","tools":"Tools · local processing","res":"Free resources · local downloads","soft":"Open-source software · growing"},"title":{"nav":"Simple Nav - A clean start page | netcn.org","ask":"Science Q&A · 114 hubs, 1,176 questions | ask.netcn.org","quiz":"Brain Teasers · 1,623 Chinese wordplay & IQ puzzles | quiz.netcn.org","game":"Arcade · 44 games, play instantly | game.netcn.org","sky":"Sky Watch · Tonight's sunset, stars & moon outlook | sky.netcn.org","tools":"Tools · Units, Sizes, Rates & Everyday Calculators | tools.netcn.org","res":"Resources · Free resumes, office & study templates | res.netcn.org","soft":"Software · Free open-source alternatives | soft.netcn.org"},"themeDark":"Switch to dark","themeLight":"Switch to light","langToEn":"Switch to English","langToZh":"Switch to Chinese","aHome":"Home","aNav":"netcn site navigation","aSites":"netcn sites","aSearch":"Search","aTab":"Switch site","aMenu":"Open site menu","aClose":"Close site menu","aSkip":"Skip to main content","installTitle":"Install netcn for an app-like experience","installBtn":"Install","installNo":"No thanks"}},"aria":{"返回首页":"aHome","Home":"aHome","netcn 站点导航":"aNav","netcn site navigation":"aNav","netcn 站点":"aSites","netcn sites":"aSites","搜索":"aSearch","Search":"aSearch","站点切换":"aTab","Switch site":"aTab"},"lkey":{"game":"arcade_lang"},"deflang":{"quiz":"zh"},"flags":{"nav":{"pwa":true,"langInUrl":false,"langAttrs":false},"ask":{"pwa":true,"langInUrl":false,"langAttrs":true},"quiz":{"pwa":true,"langInUrl":false,"langAttrs":false},"soft":{"pwa":true,"langInUrl":false,"langAttrs":false},"tools":{"pwa":false,"langInUrl":false,"langAttrs":false},"res":{"pwa":true,"langInUrl":false,"langAttrs":false},"sky":{"pwa":true,"langInUrl":false,"langAttrs":false},"game":{"pwa":false,"langInUrl":false,"langAttrs":false}}} 占位符）并分发到七站 shell/ 目录；
   七站的 shell/shell.js 是生成物，不要手改。
   ------------------------------------------------------------
   七站共用一份：判站、明暗、中英字典、顶栏/页脚/菜单/搜索/无障碍文案、
   首页标题、移动端 App 底部 Tab、状态栏颜色、PWA 安装钩子。
   各站业务核心（检索 / 题库 / 游戏 / 气象 / 工具 / 素材）仍完全独立。

   2026-12-07：七站统一入口（导航 / 问答 / 体操 / 工具 / 素材 / 火烧云 / 游戏）。
   桌面顶栏列全七站；≤1099 收为「菜单 + 底部导航」，不做横向滑动。
   事件契约不变：ncn:theme / ncn:lang 仍是唯一真源。

   2026-12-11：统一内核批次 1——基础/tools/sky/ask 四变体归并为超集；
   站点行为开关（pwa / langInUrl / langAttrs）由 sites.json 编译注入；
   <html> 增加 data-nc-site 属性供站点级 CSS token 覆盖（当前仅 ask ink3）。
   ============================================================ */
(function () {
  'use strict';
  var REG = {"version":"20261221a2","order":["nav","ask","quiz","soft","tools","res","sky","game"],"detect":[["ask.","ask"],["quiz.","quiz"],["soft.","soft"],["tools.","tools"],["res.","res"],["sky.","sky"],["game.","game"]],"ports":[["8802","ask"],["8804","soft"],["8080","tools"],["8081","res"],["8803","sky"]],"pathKeys":["ask","quiz","soft","tools","res","sky","game"],"urlLive":{"nav":"https://netcn.org/","ask":"https://ask.netcn.org/","quiz":"https://quiz.netcn.org/","soft":"https://soft.netcn.org/","tools":"https://tools.netcn.org/","res":"https://res.netcn.org/","sky":"https://sky.netcn.org/","game":"https://game.netcn.org/"},"urlLocal":{"nav":"http://127.0.0.1:8801/home/","ask":"http://127.0.0.1:8802/?nc=ask","quiz":"http://127.0.0.1:8801/quiz/","soft":"http://127.0.0.1:8804/?nc=soft","tools":"http://127.0.0.1:8080/","res":"http://127.0.0.1:8081/","sky":"http://127.0.0.1:8803/?nc=sky","game":"http://127.0.0.1:8801/game/"},"icon":{"nav":"🧭","ask":"🔬","quiz":"🧩","soft":"📦","tools":"📐","res":"📄","sky":"🌇","game":"🕹️"},"i18n":{"zh":{"site":{"nav":"导航","ask":"科学问答","quiz":"头脑体操","game":"玩游戏","sky":"火烧云","chenhua":"出尘入画","xiqi":"稀奇奇","chidu":"尺度","tools":"工具箱","res":"素材库","soft":"软件库"},"tab":{"nav":"导航","ask":"问答","quiz":"脑力","game":"游戏","sky":"观天","chenhua":"尘画","xiqi":"稀奇","chidu":"尺度","tools":"工具","res":"素材","soft":"软件"},"brand":{"nav":"简洁导航","ask":"科学问答","quiz":"头脑体操","game":"游戏厅","sky":"火烧云","tools":"工具","res":"素材库","soft":"软件库"},"desc":{"nav":"站群入口与精选外链","ask":"科学解释与知识库","quiz":"脑筋急转弯与练习","tools":"计算、换算、文件","res":"免费模板素材下载","sky":"晚霞、朝霞、星空","game":"打开即玩的小游戏","soft":"免费开源软件推荐"},"ph":{"nav":"搜索站点...","ask":"搜索科学问题，或随便逛逛…","quiz":"搜索 1,623 题…","game":"搜索游戏…（按 / 聚焦）","sky":"搜城市，如 上海 / 敦煌","tools":"搜索工具，如 英寸、鞋码、USD…","res":"搜索模板，如 简历、发票、计划表…","soft":"搜索软件，如 视频剪辑、笔记…"},"footNote":"内容 CC BY 4.0 · 代码 MIT · netcn.org","footSite":{"nav":"900+ 站点","ask":"1,176 题 · 114 篇深度 Hub","quiz":"1,623 题","game":"44 款游戏","sky":"556 城 · 数据仅供参考","tools":"工具站 · 本地计算","res":"免费素材 · 本地下载","soft":"开源软件 · 持续收录"},"title":{"nav":"简洁导航 - 精选网址导航 | netcn.org","ask":"科学问答 · 114 篇深度 Hub + 1,176 题 | ask.netcn.org","quiz":"头脑体操 - 1,623 道脑筋急转弯·猜字谜·猜谜语·智力测试","game":"游戏厅 · 44 款游戏 | netcn.org","sky":"火烧云 · 今晚晚霞、朝霞、星空、月亮观测指南","tools":"工具箱 · 度量衡、尺寸、汇率与日常计算 | tools.netcn.org","res":"素材库 · 简历、办公、学习模板免费下载 | res.netcn.org","soft":"软件库 · 热门软件的免费开源替代 | soft.netcn.org"},"themeDark":"切换为深色","themeLight":"切换为浅色","langToEn":"切换到英文","langToZh":"切换到中文","aHome":"返回首页","aNav":"netcn 站点导航","aSites":"netcn 站点","aSearch":"搜索","aTab":"站点切换","aMenu":"打开站群菜单","aClose":"关闭站群菜单","aSkip":"跳到主要内容","installTitle":"把 netcn 装到桌面，用起来更像 App","installBtn":"安装","installNo":"不用了"},"en":{"site":{"nav":"Nav","ask":"Science Q&A","quiz":"Brain Teasers","game":"Games","sky":"Sky Watch","chenhua":"Chenhua","xiqi":"Xiqiqi","chidu":"Chidu","tools":"Tools","res":"Resources","soft":"Software"},"tab":{"nav":"Nav","ask":"Ask","quiz":"Quiz","game":"Games","sky":"Sky","chenhua":"Chenhua","xiqi":"Xiqiqi","chidu":"Chidu","tools":"Tools","res":"Resources","soft":"Soft"},"brand":{"nav":"Simple Nav","ask":"Science Q&A","quiz":"Brain Teasers","game":"Arcade","sky":"Sky Watch","tools":"Tools","res":"Resources","soft":"Software"},"desc":{"nav":"Curated links & site directory","ask":"Science explained, clearly","quiz":"Brain teasers & practice","tools":"Calculators, converters & files","res":"Free templates & resources","sky":"Sunset, sunrise, stars & moon","game":"Instant browser games","soft":"Free open-source software picks"},"ph":{"nav":"Search sites...","ask":"Search science questions, or just wander…","quiz":"Search 1,623 questions...","game":"Search games...","sky":"Search a city, e.g. Shanghai","tools":"Search tools, e.g. inch, shoe size, USD…","res":"Search templates, e.g. resume, invoice, planner…","soft":"Search software, e.g. video editor, notes…"},"footNote":"Content CC BY 4.0 · Code MIT · netcn.org","footSite":{"nav":"900+ sites","ask":"1,176 Q · 114 hubs","quiz":"1,623 puzzles","game":"44 games","sky":"556 cities · for reference","tools":"Tools · local processing","res":"Free resources · local downloads","soft":"Open-source software · growing"},"title":{"nav":"Simple Nav - A clean start page | netcn.org","ask":"Science Q&A · 114 hubs, 1,176 questions | ask.netcn.org","quiz":"Brain Teasers · 1,623 Chinese wordplay & IQ puzzles | quiz.netcn.org","game":"Arcade · 44 games, play instantly | game.netcn.org","sky":"Sky Watch · Tonight's sunset, stars & moon outlook | sky.netcn.org","tools":"Tools · Units, Sizes, Rates & Everyday Calculators | tools.netcn.org","res":"Resources · Free resumes, office & study templates | res.netcn.org","soft":"Software · Free open-source alternatives | soft.netcn.org"},"themeDark":"Switch to dark","themeLight":"Switch to light","langToEn":"Switch to English","langToZh":"Switch to Chinese","aHome":"Home","aNav":"netcn site navigation","aSites":"netcn sites","aSearch":"Search","aTab":"Switch site","aMenu":"Open site menu","aClose":"Close site menu","aSkip":"Skip to main content","installTitle":"Install netcn for an app-like experience","installBtn":"Install","installNo":"No thanks"}},"aria":{"返回首页":"aHome","Home":"aHome","netcn 站点导航":"aNav","netcn site navigation":"aNav","netcn 站点":"aSites","netcn sites":"aSites","搜索":"aSearch","Search":"aSearch","站点切换":"aTab","Switch site":"aTab"},"lkey":{"game":"arcade_lang"},"deflang":{"quiz":"zh"},"flags":{"nav":{"pwa":true,"langInUrl":false,"langAttrs":false},"ask":{"pwa":true,"langInUrl":false,"langAttrs":true},"quiz":{"pwa":true,"langInUrl":false,"langAttrs":false},"soft":{"pwa":true,"langInUrl":false,"langAttrs":false},"tools":{"pwa":false,"langInUrl":false,"langAttrs":false},"res":{"pwa":true,"langInUrl":false,"langAttrs":false},"sky":{"pwa":true,"langInUrl":false,"langAttrs":false},"game":{"pwa":false,"langInUrl":false,"langAttrs":false}}};
  var d = document, r = d.documentElement;
  var host = (location.hostname || '').replace(/^www\./, '');
  var key = 'nav';
  for (var di = 0; di < REG.detect.length; di++) {
    if (host.indexOf(REG.detect[di][0]) === 0) { key = REG.detect[di][1]; break; }
  }
  var path = (location.pathname || '').split('/')[1] || '';
  var local = host === 'localhost' || host === '127.0.0.1';
  if (local) {
    /* 8080/8081/8802/8803 是各站独立根服务，路径里没有站名前缀，按端口判站；
       否则 ask 内页 /topic/... 会被误判成 nav，品牌名渲染错站。 */
    var portKey = '';
    for (var pi = 0; pi < REG.ports.length; pi++) {
      if (location.port === REG.ports[pi][0]) { portKey = REG.ports[pi][1]; break; }
    }
    if (portKey) key = portKey;
    else if (REG.pathKeys.indexOf(path) >= 0) key = path;
    else if (path === 'home') key = 'nav';
  }
  var force = (location.search.match(new RegExp('[?&]nc=(' + REG.order.join('|') + ')')) || [])[1];
  if (force) key = force;
  /* 本地预览 8123 等未登记端口无法靠 host/端口判站；页面可显式声明（sky 城市页在用）。 */
  var declared = (d.querySelector('meta[name="nc-site"]') || {}).content;
  if (declared && REG.order.indexOf(declared) >= 0) key = declared;
  /* 站点级 CSS 钩子：:root[data-nc-site="..."]（当前仅用于 ask 的 ink3 token 覆盖）。
     head 同步脚本阶段即设置，早于首次绘制，无闪烁。 */
  r.setAttribute('data-nc-site', key);
  var cfg = REG.flags[key] || { pwa: false, langInUrl: false, langAttrs: false };

  var SITES = REG.order;
  var URL_LIVE = REG.urlLive;
  /* 本地预览用四套静态服务（repo root / ask / sky / res），端口与验收脚本一致 */
  var URL_LOCAL = REG.urlLocal;
  var URLS = local ? URL_LOCAL : URL_LIVE;
  var ICON = REG.icon;
  /* 顶部 / 页脚 / 底部 Tab 统一为 netcn 六站；外站不再进导航。 */
  var EXTRA_TAB = [];

  /* ---------- 1. 全站中英字典与无障碍映射（唯一真源：core/sites.json，构建时编译注入） ---------- */
  var I18N = REG.i18n;
  /* 静态 HTML 里的中文 aria-label → 字典键（双向，保证切回中文也能还原） */
  var ARIA = REG.aria;

  /* ---------- 2. 跨子域状态 ---------- */
  var LKEY = REG.lkey;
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
  var DEFLANG = REG.deflang;
  function queryLang() {
    var m = (location.search || '').match(/[?&]lang=(en|zh)(?:&|$)/);
    return m ? m[1] : '';
  }
  /* 路径式双语页（/ 与 /en/）在 <html data-page-lang> 上锁定本页语言。
     它优先于旧 cookie/localStorage，避免从中文页跳到英文页后，残留的
     ncn_lang=zh 把英文页的页脚 Disclaimer 又渲染成中文。 */
  function pageLangLock() {
    var v = r.getAttribute('data-page-lang');
    return v === 'en' || v === 'zh' ? v : '';
  }
  function curLang() {
    var lock = pageLangLock();
    if (lock) return lock;
    if (cfg.langInUrl) { var q = queryLang(); if (q) return q; }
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
    if (!d.getElementById('ncLang') && !r.hasAttribute('data-no-lang-switch')) {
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
      /* 英文静态页（/en/）上的站群链接：有英文镜像的站点指向其 /en/，其余指向中文入口。 */
      var enSites = { ask: 1, soft: 1, tools: 1, res: 1, sky: 1 };
      a.href = (pageLangLock() === 'en' && enSites[k] && /^https?:\/\/[^/]+\/$/.test(URLS[k])) ? URLS[k] + 'en/' : URLS[k];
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
      a.href = l === 'en' ? 'https://netcn.org/en/disclaimer/' : 'https://netcn.org/disclaimer/';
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
      lg.setAttribute('aria-pressed', l === 'en' ? 'true' : 'false');
      if (r.hasAttribute('data-no-lang-switch')) lg.hidden = true;
    }
    /* skip-link 文案随语言切换（quiz 等静态 nc-skip 元素同样被翻译） */
    var sk = d.querySelector('.nc-skip');
    if (sk && t.aSkip) sk.textContent = t.aSkip;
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
      a.href = l === 'en' ? 'https://netcn.org/en/disclaimer/' : 'https://netcn.org/disclaimer/';
    });
    /* 页面标题：静态双语页面优先用 data-zh/data-en；首页再回退到壳层字典 */
    if (cfg.langAttrs) {
      var titleEl = d.querySelector('title');
      if (titleEl && titleEl.hasAttribute('data-zh') && titleEl.hasAttribute('data-en')) {
        titleEl.textContent = l === 'en' ? titleEl.getAttribute('data-en') : titleEl.getAttribute('data-zh');
      } else if (isHome() && t.title[key]) {
        d.title = t.title[key];
      }
      /* 描述、社交卡片与图片 alt 的 data-zh/data-en */
      [].slice.call(d.querySelectorAll('meta[data-zh][data-en]')).forEach(function (m) {
        m.setAttribute('content', l === 'en' ? m.getAttribute('data-en') : m.getAttribute('data-zh'));
      });
      [].slice.call(d.querySelectorAll('img[data-alt-en]')).forEach(function (img) {
        var zh = img.getAttribute('data-alt-zh') || img.getAttribute('alt') || '';
        if (!img.getAttribute('data-alt-zh')) img.setAttribute('data-alt-zh', zh);
        img.setAttribute('alt', l === 'en' ? (img.getAttribute('data-alt-en') || zh) : zh);
      });
    } else if (isHome() && t.title[key]) {
      d.title = t.title[key];
    }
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
    [].slice.call(d.querySelectorAll('.nc-shell,.nc-inner,.nc-sw,.nc-foot,.nc-subnav')).forEach(function (s) { s.setAttribute('data-nc', key); });
    [].slice.call(d.querySelectorAll('[data-nc-to]')).forEach(function (a) {
      if (a.getAttribute('data-nc-to') === key) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* 4.1 子导航横滚渐隐：滚动条被隐藏，can-right 是「还能向右滚」的唯一提示。
     scroll(passive) + resize 监听；初始判定一次（不依赖首次滚动）；只挂右侧，不做左缘对称。
     2px 容差避免边界抖动。JS 失效时横滚本身仍可用（纯 CSS）。 */
  function syncSubnavFade() {
    [].slice.call(d.querySelectorAll('.nc-subnav-inner')).forEach(function (el) {
      var max = el.scrollWidth - el.clientWidth;
      el.classList.toggle('can-right', max > 2 && el.scrollLeft < max - 2);
    });
  }
  /* 4.1.1 当前分类药丸自动滚入视野：移动端首屏只露前几个分类，
     若当前页激活的是靠后的药丸（如「语言练习」「社会」），初始就把横滚位置居中到它。 */
  function centerSubnavActive() {
    [].slice.call(d.querySelectorAll('.nc-subnav-inner')).forEach(function (el) {
      var act = el.querySelector('a.is-active,a[aria-current="page"]');
      var max = el.scrollWidth - el.clientWidth;
      if (!act || max <= 2) return;
      var er = el.getBoundingClientRect(), ar = act.getBoundingClientRect();
      var left = ar.left - er.left + el.scrollLeft;
      var target = left - (el.clientWidth - ar.width) / 2;
      el.scrollLeft = Math.max(0, Math.min(max, target));
    });
    syncSubnavFade();
  }
  function bindSubnavFade() {
    if (!d.querySelector('.nc-subnav-inner')) return;
    d.addEventListener('scroll', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('nc-subnav-inner')) syncSubnavFade();
    }, { passive: true });
    window.addEventListener('resize', centerSubnavActive);
    window.addEventListener('load', centerSubnavActive);
    centerSubnavActive();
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
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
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
      /* 让 ?lang=en 成为可分享、可被 hreflang 指向的英文 URL；保留 q 等参数（仅 ask，langInUrl 开关控制） */
      if (cfg.langInUrl) {
        try {
          var u = new URL(location.href);
          if (l === 'en') u.searchParams.set('lang', 'en');
          else u.searchParams.delete('lang');
          history.replaceState(null, '', u.toString());
        } catch (e) {}
      }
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

  /* ---------- 5.5 skip-link（D4=A 全站注入：键盘用户跳过顶栏直达主内容） ---------- */
  function ensureSkipLink() {
    if (!d.body || d.querySelector('.nc-skip,.skip')) return;
    var main = d.getElementById('main') || d.querySelector('main');
    if (!main) return;
    if (!main.id) main.id = 'main';
    var a = d.createElement('a');
    a.className = 'nc-skip';
    a.href = '#main';
    a.textContent = T(curLang()).aSkip || '跳到主要内容';
    d.body.insertBefore(a, d.body.firstChild);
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
    /* 静态双语页以 URL 为准，同时把语言偏好写回全域 cookie 与本地记忆，
       让动态模块和跨站页面拿到一致的语言（先清 host/domain 两种旧值）。 */
    var lock = pageLangLock();
    /* 兼容旧 ?lang= 链接：双语站现在以真实 /en/ 路径为准，旧参数跳到对应语言版本。 */
    if (lock) {
      var q = queryLang();
      var alt = r.getAttribute('data-alt-href');
      if (q && q !== lock && alt) {
        try {
          var u = new URL(alt, location.origin);
          var sp = new URLSearchParams(location.search);
          sp.delete('lang');
          var qs = sp.toString();
          u.search = qs ? '?' + qs : '';
          u.hash = location.hash || '';
          location.replace(u.href);
          return;
        } catch (e) {}
      } else if (q) {
        try {
          var cu = new URL(location.href);
          cu.searchParams.delete('lang');
          history.replaceState(null, '', cu.toString());
        } catch (e) {}
      }
      try { localStorage.setItem(lkey, lock); } catch (e) {}
      put('ncn_lang', lock);
    }
    ensureShell();
    paint();
    applyTheme(curTheme(), true);
    buildMenu(curLang());
    buildTab(curLang());
    /* 菜单 / Tab 建好后再统一做一次 i18n 渲染，避免首次加载整页扫两遍 */
    applyLang(curLang(), true);
    ensureSkipLink();
    bindSubnavFade();
    initInstall();
    /* Service Worker 注册：全部 pwa=true 的站（home/ask/quiz/soft/sky/res）注册 /sw.js；
       game 由 kit/game-pwa.js 注册，tools 由生成页内联脚本注册（两者 pwa=false 避免重复注册）。 */
    if (cfg.pwa && 'serviceWorker' in navigator && location.protocol === 'https:') {
      try { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {}); } catch (e) {}
    }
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
      else {
        var alt = r.getAttribute('data-alt-href');
        if (alt) { e.preventDefault(); e.stopImmediatePropagation(); location.href = alt; return; }
        applyLang(curLang() === 'zh' ? 'en' : 'zh');
      }
    }, true);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();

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
