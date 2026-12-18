/* ============================================================
   kit · 统一引擎入口（kit.js）
   ------------------------------------------------------------
   职责（批次 0 · 迁移契约 §4.1/§4.3）：
   1) 读取 kit/manifest.json（站点自描述）+ window.GAMES 注册信息，
      运行时注入页面骨架：nav / footer / 主题 boot、SEO meta、
      JSON-LD、og 分享卡、canonical、字体 preload、PWA manifest 链接。
   2) 站点信息一律来自 manifest 与注册表，kit 内不写
      站点域名 / 品牌名 / 站群导航 URL（迁移契约 §4.3）。
   3) 注入顺序契约：骨架注入必须发生在 shell 层脚本
      （game-shell.js / game-family-bridge.js）执行之前，
      因此本脚本是 <head> 内的同步 <script>。
   4) 本站 nav.source = "shell"：站群导航 DOM 由页面静态提供
      （与现状一致，零视觉变化）；kit 只注入非站点骨架
      （SEO/主题 boot/分享卡/字体 preload）。迁移到其他站时
      nav.source 改为 "none"，页面不写 nav，kit 不渲染站群导航。
   暴露：window.Arcade.kit = { manifest, brand, brandSuffix,
          homeHref, gameOf(id), registry() }
   ============================================================ */
(function () {
  'use strict';

  var d = document;
  var w = window;
  /* currentScript 只在脚本同步执行期间有效；boot() 延迟到 DOMContentLoaded 执行时
     document.currentScript 已为 null → 必须在同步阶段捕获自身 URL（kit.js 在 head 内）。 */
  var SELF_SRC = (d.currentScript && d.currentScript.src) || '';

  /* ---------- 1. manifest 读取（构建期内联，零同步 XHR） ----------
     build_pages.py 每页注入 window.__KIT_MANIFEST__（来自 kit/manifest.json）。
     manifest.json 原文件仍保留，供 PWA/外部读取；运行时不再发同步请求。 */
  var MANIFEST = w.__KIT_MANIFEST__ || null;
  if (!MANIFEST) return;

  var SHELL = MANIFEST.shell || {};
  var NAV = MANIFEST.nav || {};
  var ASSETS = MANIFEST.assets || {};

  /* ---------- 2. 注册表读取（games.js 在本脚本之后加载，延迟到骨架阶段） ---------- */
  function registry() {
    return w.GAMES || [];
  }
  function gameOf(id) {
    var list = registry();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ---------- 3. 站点常量（全部来自 manifest，无硬编码） ---------- */
  var DOMAIN = String(SHELL.domain || '').replace(/\/+$/, '');
  var BRAND = String(SHELL.brand || '');
  var TAGLINE = String(SHELL.tagline || '');
  var LANG = String(SHELL.lang || 'zh-CN');

  /* kit/ 目录的相对定位：本脚本 URL → kit 根 → 站点根（game/） */
  function kitRoot() {
    /* SELF_SRC 在脚本同步执行时捕获；例 https://h/game/kit/kit.js → https://h/game/kit/ */
    return SELF_SRC.replace(/\/kit\/[^/]*$/, '/');
  }
  function siteRoot() {
    var r = kitRoot();
    return r.replace(/kit\/$/, ''); /* game/ 根 */
  }
  function assetUrl(rel) {
    return siteRoot() + 'assets/' + rel;
  }

  /* ---------- 4. 骨架注入 ---------- */
  var gameId = d.body ? (d.body.getAttribute('data-game-id') || '') : '';
  var game = gameId ? gameOf(gameId) : null;

  /* 页面标题 / 描述 / 分享卡 / JSON-LD 文案：
     注册表 title/desc 为中文源文案；EN 界面由 i18n-live 接管翻译。 */
  var pageTitle = game ? (game.title + ' · ' + BRAND) : BRAND;
  var pageDesc = game
    ? (BRAND + ' · ' + game.title + '：' + game.desc + ' 打开即玩，最高分记录保存在本地浏览器。')
    : (TAGLINE || BRAND);

  function setMeta(attr, name, content) {
    var el = d.querySelector('meta[' + attr + '="' + name + '"]');
    if (!el) {
      el = d.createElement('meta');
      el.setAttribute(attr, name);
      d.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function injectHead() {
    /* 主题 boot（防闪烁）：与全站内核同一约定，站点无关 */
    if (!d.getElementById('ncn-theme-boot')) {
      var boot = d.createElement('script');
      boot.id = 'ncn-theme-boot';
      boot.textContent = '(function(){try{var d=document.documentElement,t="";' +
        'var m=(document.cookie||"").match(/(?:^|; )ncn_theme=(dark|light)/g);' +
        'if(m&&m.length){t=m[m.length-1].split("=")[1]||""}' +
        'if(t!=="dark"&&t!=="light"){try{t=localStorage.getItem("theme")||""}catch(e){}}' +
        'if(t!=="dark"&&t!=="light"){t=(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}' +
        'd.setAttribute("data-theme",t);if(t==="dark"){d.classList.add("dark")}else{d.classList.remove("dark")}' +
        '}catch(e){}})();';
      var meta = d.querySelector('meta[charset]');
      if (meta && meta.nextSibling) d.head.insertBefore(boot, meta.nextSibling);
      else d.head.insertBefore(boot, d.head.firstChild);
    }

    /* SEO 基础 */
    setMeta('name', 'description', pageDesc);
    setMeta('name', 'robots', 'index, follow, max-image-preview:large');
    setMeta('name', 'theme-color', '#fafbfc');

    /* canonical / og / twitter（域名来自 manifest） */
    var canonical = DOMAIN + (gameId ? '/games/' + gameId + '/' : '/');
    var link = d.querySelector('link[rel="canonical"]');
    if (!link) {
      link = d.createElement('link');
      link.rel = 'canonical';
      d.head.appendChild(link);
    }
    link.href = canonical;

    var siteName = BRAND + ' · Arcade';
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', siteName);
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', pageDesc);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:image', assetUrl('icons/icon-512.png'));
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', pageTitle);
    setMeta('name', 'twitter:description', pageDesc);
    setMeta('name', 'twitter:image', assetUrl('icons/icon-512.png'));

    /* PWA manifest 链接 + apple meta（站点无关值） */
    var mlink = d.querySelector('link[rel="manifest"]');
    if (!mlink) {
      mlink = d.createElement('link');
      mlink.rel = 'manifest';
      d.head.appendChild(mlink);
    }
    mlink.href = siteRoot() + 'manifest.webmanifest';
    setMeta('name', 'mobile-web-app-capable', 'yes');
    setMeta('name', 'apple-mobile-web-app-capable', 'yes');
    setMeta('name', 'apple-mobile-web-app-status-bar-style', 'default');
    setMeta('name', 'apple-mobile-web-app-title', BRAND);

    /* 图标（相对站点根） */
    var icon = d.querySelector('link[rel="icon"]');
    if (!icon) {
      icon = d.createElement('link');
      icon.rel = 'icon';
      d.head.appendChild(icon);
    }
    icon.href = assetUrl('icons/icon-512.png');
    var apple = d.querySelector('link[rel="apple-touch-icon"]');
    if (!apple) {
      apple = d.createElement('link');
      apple.rel = 'apple-touch-icon';
      d.head.appendChild(apple);
    }
    apple.href = assetUrl('icons/apple-touch-icon.png');

    /* JSON-LD（VideoGame）：站点名/域名来自 manifest，游戏名来自注册表 */
    if (!d.querySelector('script[type="application/ld+json"]') && game) {
      var ld = d.createElement('script');
      ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        'name': game.title,
        'url': canonical,
        'applicationCategory': 'Game',
        'inLanguage': LANG,
        'isPartOf': { '@type': 'WebSite', 'name': siteName, 'url': DOMAIN + '/' },
        'description': pageDesc
      });
      d.head.appendChild(ld);
    }

    /* 字体 preload（来自 manifest.assets.fonts） */
    var fonts = ASSETS.fonts || [];
    for (var i = 0; i < fonts.length; i++) {
      var f = fonts[i];
      if (d.querySelector('link[rel="preload"][href*="' + f + '"]')) continue;
      var pl = d.createElement('link');
      pl.rel = 'preload';
      pl.href = assetUrl('fonts/' + f) + (w.__KIT_VER ? '?v=' + w.__KIT_VER : '');
      /* 注：__KIT_VER 由 build_pages.py 生成的骨架内联注入（唯一真源 sites.json），
         无值时不加查询串，字体走 SW 预缓存。 */
      pl.as = 'font';
      pl.type = 'font/woff2';
      pl.crossOrigin = 'anonymous';
      d.head.appendChild(pl);
    }
  }

  /* ---------- 5. 骨架（nav/footer）：nav.source = "shell" 时由 kit 注入 ----------
     本站 nav.source = "shell"：站群导航 DOM 由 kit 从 manifest.nav 配置注入
     （品牌/站点链接/搜索框/主题/语言按钮/页脚），kit 内零站点硬编码——
     所有文案/URL 均来自 manifest.nav（迁移到其他站只改 manifest）。
     nav.source = "none"：引用方自带 nav/footer，kit 只注入 SEO/主题/分享卡。 */
  function injectShell() {
    if (NAV.source !== 'shell') return; /* none：引用方自带骨架 */
    var sites = NAV.sites || [];
    var brand = d.createElement('a');
    brand.className = 'nc-brand';
    brand.href = siteRoot() + 'index.html';
    brand.setAttribute('aria-label', '返回首页');
    brand.innerHTML = '<span class="nc-mk" aria-hidden="true"></span><span class="nc-brand-txt">' + BRAND + '</span>';

    var sw = d.createElement('nav');
    sw.className = 'nc-sw';
    sw.setAttribute('aria-label', 'netcn 站点');
    sites.forEach(function (s) {
      var a = d.createElement('a');
      a.href = s.url;
      a.setAttribute('data-nc-to', s.to);
      a.textContent = s.label;
      sw.appendChild(a);
    });

    var search = d.createElement('div');
    search.className = 'nc-search has-icon';
    search.innerHTML = '<span class="search-icon" aria-hidden="true">⌕</span>' +
      '<input id="q" type="search" autocomplete="off" placeholder="' + (NAV.searchPlaceholder || '') + '" aria-label="搜索游戏">';

    var tools = d.createElement('div');
    tools.className = 'nc-tools';
    tools.innerHTML = '<button class="nc-tool" id="ncTheme" type="button" aria-label="切换明暗">☾</button>' +
      '<button class="nc-tool" id="ncLang" type="button" aria-label="切换语言">EN</button>';

    var nav = d.createElement('nav');
    nav.className = 'nc-shell';
    nav.setAttribute('aria-label', 'netcn 站点导航');
    nav.appendChild(brand);
    nav.appendChild(sw);
    nav.appendChild(search);
    nav.appendChild(tools);

    var h1 = d.querySelector('h1.seo-h1') || d.querySelector('h1');
    var h1Existing = !!h1;
    if (!h1) {
      h1 = d.createElement('h1');
      h1.className = 'seo-h1';
    }
    h1.textContent = game ? game.title : BRAND;

    /* 二级分类条（壳层 .nc-subnav，全站统一）：全部 + 7 大分类；当前游戏所属分类高亮。
       点分类回大厅并按 ?cat= 过滤显示该分类的游戏块（game/index.html 的内联脚本接住）。 */
    var sub = d.createElement('nav');
    sub.className = 'nc-subnav';
    sub.setAttribute('aria-label', '游戏分类');
    var subIn = d.createElement('div');
    subIn.className = 'nc-subnav-inner';
    var cats = w.GAME_CATEGORIES || [];
    var curCat = game && game.category ? game.category : '';
    var addPill = function (label, href, on) {
      var a = d.createElement('a');
      a.href = href;
      if (on) a.setAttribute('aria-current', 'page');
      a.textContent = label;
      subIn.appendChild(a);
    };
    addPill('全部', siteRoot() + 'index.html', !curCat);
    cats.forEach(function (zh) {
      addPill(zh, siteRoot() + 'index.html?cat=' + encodeURIComponent(zh), zh === curCat);
    });
    sub.appendChild(subIn);

    var foot = d.createElement('footer');
    foot.className = 'nc-foot';
    var fn = d.createElement('nav');
    fn.className = 'nc-foot-nav';
    fn.setAttribute('aria-label', 'netcn 站点');
    sites.forEach(function (s) {
      var a = d.createElement('a');
      a.href = s.url;
      a.setAttribute('data-nc-to', s.to);
      a.textContent = s.label;
      fn.appendChild(a);
    });
    foot.appendChild(fn);
    var note = d.createElement('span');
    note.className = 'nc-foot-note';
    note.textContent = NAV.footNote || (BRAND + ' ' + DOMAIN);
    foot.appendChild(note);
    var legal = d.createElement('a');
    legal.className = 'nc-foot-legal';
    legal.href = NAV.footLegal || '#';
    legal.textContent = '免责声明';
    foot.appendChild(legal);
    var fs = d.createElement('span');
    fs.className = 'nc-foot-site';
    fs.textContent = NAV.footSite || '';
    foot.appendChild(fs);

    var root = d.getElementById('game-root');
    if (root) {
      /* 静态 h1 已存在于 body：nav/sub 插到它前面，保持「nav → sub → h1 → main」顺序，避免重复 h1 */
      var anchor = (h1Existing && h1.parentNode === d.body) ? h1 : root;
      d.body.insertBefore(nav, anchor);
      d.body.insertBefore(sub, anchor);
      if (!h1Existing) d.body.insertBefore(h1, root);
      /* 游戏工具条若已由 game-shell.js 抢先插入 body 顶部（此时 nav 尚未注入），
         这里统一搬回「站群导航 → 分类条 → 游戏工具条 → 页面主体」的正确层级。 */
      var hdr = d.querySelector('.shell-header');
      if (hdr && hdr.parentNode === d.body) d.body.insertBefore(hdr, sub.nextSibling);
      d.body.appendChild(foot);
    } else {
      d.body.insertBefore(nav, d.body.firstChild);
      d.body.insertBefore(sub, nav.nextSibling);
      if (!h1Existing) d.body.appendChild(h1);
      var hdr2 = d.querySelector('.shell-header');
      if (hdr2 && hdr2.parentNode === d.body) d.body.insertBefore(hdr2, sub.nextSibling);
      d.body.appendChild(foot);
    }
  }

  /* ---------- 6. 执行 ---------- */
  /* 骨架注入时机：head 内同步脚本（kit.js 由 build_pages.py 排在
     基座脚本之前），此时 body 尚不存在 → gameId 在 DOMContentLoaded 时再取。 */
  function boot() {
    /* body 属性兜底：骨架骨架注入前 body 可能已解析（kit.js 若在 body 前则无） */
    if (!gameId && d.body) gameId = d.body.getAttribute('data-game-id') || '';
    if (gameId && !game) game = gameOf(gameId);
    injectHead();
    injectShell();
    /* 暴露 API */
    w.Arcade = w.Arcade || {};
    w.Arcade.kit = {
      manifest: MANIFEST,
      brand: BRAND,
      brandSuffix: BRAND ? ' · ' + BRAND : '',
      homeHref: '../../index.html',
      gameOf: gameOf,
      registry: registry
    };
    /* i18n-live 的 EN 标题拼接需要后缀（它读 app.titleSuffix，已被移除） */
  }

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();