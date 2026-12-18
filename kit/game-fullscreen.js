/* ============================================================
   kit/game-fullscreen.js — 全屏「App 模式」游玩（2026-12-16 重写）
   ------------------------------------------------------------
   目标：全屏后像原生 App 游戏，而不是「带站点的网页被放大」。
   行为（44 款自动获得，游戏脚本零改动）：
   1) 进入方式（三选一，统一走 Arcade.fullscreen.enter/toggle）：
      · 游戏顶栏「全屏」按钮；· 底部邀请条「进入全屏」；
      · 偏好 arcade_fs_<id>='1' 时，进入页面首次点击自动进入。
   2) 原生 Fullscreen API 不可用或被拒（如 iPhone Safari）时，
      自动降级为「沉浸全屏」（body.fs-active + fs-pseudo，CSS 铺满视口）。
   3) 全屏状态（在 html/body 挂 fs-active）：
      · 隐藏站点壳层（顶栏/分类条/页头/快捷条/页脚/提示条）；
      · #game-root 铺满视口，避让安全区（刘海/底部横条）；
      · 顶部悬浮 App 工具条：退出 / 游戏名 / 重开 / 玩法（4s 无操作淡出）；
      · 游戏内容（#game-root 唯一可见舞台）按视口等比缩放居中铺满，
        canvas / 棋盘 / 菜单整体放大，不再只放大 canvas；
      · 竖握手机玩横版游戏时短暂提示「横屏游玩更佳」。
   4) 退出：App 工具条「退出」、Esc、浏览器手势/系统返回退出全屏；
      退出后清偏好（arcade_fs_<id>='0'），不再自动拉人进全屏。
   5) 偏好：'1' 自动全屏；'0' 不再提示；无记录 → 1.2s 后底部提示条。
   暴露：Arcade.fullscreen = { enter, enterPseudo, exit, toggle, isFull,
                               isNative, pref, setPref, fit }
   加载位置：build_pages.py 模板末尾（game-shell.js 之后、shell.js 之前）。
   ============================================================ */

window.Arcade = window.Arcade || {};

Arcade.fullscreen = (function () {
  'use strict';

  var d = document;
  var w = window;
  var gameId = d.body ? (d.body.getAttribute('data-game-id') || '') : '';
  var PREF_KEY = 'arcade_fs_' + gameId;

  /* ---------- 0. 基础工具 ---------- */
  var ICON_EXIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';
  var ICON_RESTART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  var ICON_HELP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/></svg>';
  var ICON_ROTATE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/></svg>';

  function isEn() {
    try {
      if (w.Arcade && Arcade.i18n && Arcade.i18n.getLang) return Arcade.i18n.getLang() === 'en';
    } catch (e) {}
    return (d.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  }
  function tr(key, fallback) {
    try {
      if (typeof window.T === 'function') {
        var v = window.T(key);
        if (v && v !== key) return v;
      }
      if (w.Arcade && Arcade.i18n && Arcade.i18n.t) {
        var v2 = Arcade.i18n.t(key);
        if (v2 && v2 !== key && v2.indexOf(key) !== 0) return v2;
      }
    } catch (e) {}
    return fallback;
  }
  function gameTitleText() {
    var raw = d.body ? (d.body.getAttribute('data-game-title') || '游戏') : '游戏';
    try {
      if (w.Arcade && Arcade.i18n && Arcade.i18n.t && gameId) {
        var v = Arcade.i18n.t('g.' + gameId + '.t');
        if (v && v.indexOf('g.') !== 0) return v;
      }
    } catch (e) {}
    return raw;
  }

  /* ---------- 1. 能力探测与状态 ---------- */
  var canFS = !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
  var fsEl = function () { return d.fullscreenElement || d.webkitFullscreenElement || null; };
  var pseudo = false;     /* 降级沉浸全屏（API 不可用 / 被拒） */
  var active = false;     /* 原生全屏 或 降级全屏 */
  var requesting = false;
  var banner = null;
  var appbar = null;
  var rotateEl = null;
  var rotateShown = false;
  var rotateTimer = 0;
  var idleTimer = 0;
  var layoutTimer = 0;
  var layoutRaf = 0;
  var scaled = [];        /* 当前被 transform 缩放的舞台节点 */
  var observed = [];      /* 已交给 ResizeObserver 的 #game-root 直接子节点 */
  var ro = null;
  var mo = null;

  /* ---------- 2. 偏好记忆 ---------- */
  function pref() {
    try { return localStorage.getItem(PREF_KEY); } catch (e) { return null; }
  }
  function setPref(v) {
    try { localStorage.setItem(PREF_KEY, v); } catch (e) {}
  }
  function isStandalone() {
    try {
      return (w.matchMedia && w.matchMedia('(display-mode: standalone)').matches) || w.navigator.standalone === true;
    } catch (e) { return false; }
  }

  /* ---------- 3. 进入邀请提示条 ---------- */
  function buildBanner() {
    if (banner || active || !d.body) return;
    banner = d.createElement('div');
    banner.className = 'fs-banner';
    banner.id = 'fs-banner';
    var txt = d.createElement('span');
    txt.className = 'fs-banner-txt';
    txt.textContent = tr('fs.enterHint', '点击游戏区域进入全屏，获得沉浸式体验');
    banner.appendChild(txt);
    var go = d.createElement('button');
    go.type = 'button';
    go.className = 'fs-banner-go';
    go.textContent = tr('fs.enter', '进入全屏');
    go.addEventListener('click', function (e) {
      e.stopPropagation();
      enter();
    });
    banner.appendChild(go);
    var close = d.createElement('button');
    close.type = 'button';
    close.className = 'fs-banner-close';
    close.setAttribute('aria-label', tr('fs.dismiss', '关闭'));
    close.textContent = '×';
    close.addEventListener('click', function (e) {
      e.stopPropagation();
      setPref('0');
      dismissBanner();
    });
    banner.appendChild(close);
    d.body.appendChild(banner);
  }
  function dismissBanner() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
  }

  /* ---------- 4. 全屏 App 工具条（退出 / 标题 / 重开 / 玩法） ---------- */
  function doRestart() {
    var btn = d.querySelector('.shell-restart');
    if (btn) { try { btn.click(); return; } catch (e) {} }
    if (typeof w.GAME_RESTART === 'function') { try { w.GAME_RESTART(); return; } catch (e) {} }
    w.location.reload();
  }
  function doHelp() {
    try {
      if (w.Arcade && Arcade.shell && Arcade.shell.showTutorial) Arcade.shell.showTutorial();
    } catch (e) {}
  }
  function abBtn(className, id, html, label, onClick) {
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'fs-ab-btn ' + className;
    if (id) b.id = id;
    b.innerHTML = html;
    b.title = label;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      wakeAppbar();
      onClick(e);
    });
    return b;
  }
  function buildAppbar() {
    if (appbar || !d.body) return;
    appbar = d.createElement('div');
    appbar.id = 'fs-appbar';
    appbar.className = 'fs-appbar';
    appbar.setAttribute('role', 'toolbar');
    appbar.setAttribute('aria-label', tr('fs.exit', isEn() ? 'Exit fullscreen' : '退出全屏'));

    var exitLabel = isEn() ? 'Exit' : '退出';
    var exitBtn = abBtn('fs-ab-exit', 'fs-ab-exit',
      ICON_EXIT + '<span class="fs-ab-label">' + exitLabel + '</span>',
      tr('fs.exit', isEn() ? 'Exit fullscreen (Esc)' : '退出全屏 (Esc)'),
      function () { exit(); });
    appbar.appendChild(exitBtn);

    var title = d.createElement('div');
    title.className = 'fs-ab-title';
    title.textContent = gameTitleText();
    appbar.appendChild(title);

    var actions = d.createElement('div');
    actions.className = 'fs-ab-actions';
    actions.appendChild(abBtn('fs-ab-icon fs-ab-restart', 'fs-ab-restart', ICON_RESTART,
      tr('shell.restart', isEn() ? 'Restart' : '重开'), doRestart));
    actions.appendChild(abBtn('fs-ab-icon fs-ab-help', 'fs-ab-help', ICON_HELP,
      tr('shell.help', isEn() ? 'How to play' : '玩法'), doHelp));
    appbar.appendChild(actions);

    d.body.appendChild(appbar);
  }
  function removeAppbar() {
    if (appbar && appbar.parentNode) appbar.parentNode.removeChild(appbar);
    appbar = null;
  }
  function wakeAppbar() {
    if (!appbar) return;
    appbar.classList.remove('is-idle');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      idleTimer = 0;
      if (active && appbar) appbar.classList.add('is-idle');
    }, 4200);
  }
  function onActivity() {
    if (active) wakeAppbar();
  }

  /* ---------- 5. 方向提示（竖握手机玩横版画面 / 横握手机玩竖版画面，按画布实际显示比例判断） ---------- */
  function maybeRotateHint() {
    if (rotateShown || rotateEl || !active) return;
    if (Math.min(w.innerWidth, w.innerHeight) > 820) return;
    var c = d.querySelector('#game-root canvas');
    if (!c) return;
    var r = c.getBoundingClientRect(), cw = 0, ch = 0;
    if (r && r.width > 1 && r.height > 1) { cw = r.width; ch = r.height; }
    else { cw = parseInt(c.getAttribute('width') || '0', 10); ch = parseInt(c.getAttribute('height') || '0', 10); }
    if (!cw || !ch) return;
    var vw = w.innerWidth, vh = w.innerHeight, key = '', fbZh = '', fbEn = '';
    if (vh > vw * 1.12 && cw >= ch * 1.25 && cw >= 300) { key = 'fs.rotateHint'; fbZh = '横屏游玩更佳'; fbEn = 'Rotate for a better view'; }
    else if (vw > vh * 1.12 && ch >= cw * 1.25 && ch >= 300) { key = 'fs.rotatePortrait'; fbZh = '竖屏游玩更佳'; fbEn = 'Portrait works better'; }
    else return;
    rotateShown = true;
    rotateEl = d.createElement('div');
    rotateEl.className = 'fs-rotate';
    rotateEl.id = 'fs-rotate';
    rotateEl.setAttribute('role', 'status');
    rotateEl.innerHTML = ICON_ROTATE + '<span>' + tr(key, isEn() ? fbEn : fbZh) + '</span>';
    d.body.appendChild(rotateEl);
    rotateTimer = setTimeout(removeRotateHint, 3600);
  }
  function removeRotateHint() {
    if (rotateTimer) { clearTimeout(rotateTimer); rotateTimer = 0; }
    if (rotateEl && rotateEl.parentNode) rotateEl.parentNode.removeChild(rotateEl);
    rotateEl = null;
  }

  /* ---------- 6. 舞台等比缩放：让游戏内容铺满全屏 ---------- */
  function clearScale() {
    var root0 = d.getElementById('game-root');
    if (root0) {
      for (var k = 0; k < root0.children.length; k++) root0.children[k].removeAttribute('data-fs-aux');
    }
    for (var i = 0; i < scaled.length; i++) {
      var el = scaled[i];
      if (!el) continue;
      el.style.transform = '';
      el.style.translate = '';
      el.style.scale = '';
      el.style.transformOrigin = '';
      el.style.willChange = '';
      el.removeAttribute('data-fs-scale');
    }
    scaled = [];
    var root = d.getElementById('game-root');
    if (root) root.removeAttribute('data-fs-scale');
  }

  /* 全屏下不进舞台的「网页说明件」：玩法帮助段落、无类名纯文字脚注块（游戏简介/提示）。
     它们属于网页阅读内容，不是游戏界面；隐藏后舞台能更大更接近 App。 */
  function isAux(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.classList && el.classList.contains('help-text')) return true;
    if (el.tagName === 'DIV' && !el.id && !(el.className && String(el.className).trim()) && el.children.length === 0) return true;
    return false;
  }

  /* 可见的全屏固定浮层（关卡地图/开局准备等）：此时真正的舞台是浮层本身，
     不能跳过它去缩放底下被盖住的游戏画面。只认覆盖视口大半面积的固定层，
     底部 toast / 飘字等小浮层仍按原有逻辑忽略。 */
  function fullFixedOverlay(root) {
    var kids = root.children, found = null;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (!el || el.hidden) continue;
      var cs = w.getComputedStyle(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (parseFloat(cs.opacity) < 0.05) continue;
      if (cs.position !== 'fixed') continue;
      var r = el.getBoundingClientRect();
      if (r.width < w.innerWidth * 0.5 || r.height < w.innerHeight * 0.5) continue;
      found = el;
    }
    return found;
  }

  function visibleKids(root) {
    var overlay = fullFixedOverlay(root);
    if (overlay) return [overlay];
    var out = [];
    var list = root.children;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || el.hidden) continue;
      if (isAux(el)) { el.setAttribute('data-fs-aux', ''); continue; }
      el.removeAttribute('data-fs-aux');
      var cs = w.getComputedStyle(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      /* 固定在视口上的结算/提示浮层不参与舞台缩放，也不算作舞台子节点 */
      if (cs.position === 'fixed') continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      out.push(el);
    }
    return out;
  }

  function syncObserved(root) {
    if (!ro) return;
    /* 清掉已移除节点的观察 */
    var keep = [];
    for (var k = 0; k < observed.length; k++) {
      var old = observed[k];
      if (old && old.parentNode === root) keep.push(old);
      else if (old) { try { ro.unobserve(old); } catch (e) {} }
    }
    observed = keep;
    var kids = root.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (observed.indexOf(el) < 0) {
        observed.push(el);
        try { ro.observe(el); } catch (e) {}
      }
    }
  }

  /* 舞台的“视觉内容盒”：多数 wrapper 自身就是紧贴内容；少数 wrapper 横跨整行
    但内部卡片/棋盘只占中间一小块（如 m3-stage），此时用其可见直接子节点的
     并集作为测量盒，缩放才能真正把棋盘放大而不是被透明留白卡住。 */
  function tightBox(el) {
    var r = el.getBoundingClientRect();
    var minL = r.left, minT = r.top, maxR = r.right, maxB = r.bottom;
    var ch = el.children;
    if (ch && ch.length) {
      var ul = Infinity, ut = Infinity, ur = -Infinity, ub = -Infinity, n = 0;
      for (var i = 0; i < ch.length; i++) {
        var c = ch[i];
        if (!c || c.hidden) continue;
        var cs = w.getComputedStyle(c);
        if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
        var cr = c.getBoundingClientRect();
        if (cr.width < 2 || cr.height < 2) continue;
        if (cr.left < ul) ul = cr.left;
        if (cr.top < ut) ut = cr.top;
        if (cr.right > ur) ur = cr.right;
        if (cr.bottom > ub) ub = cr.bottom;
        n++;
      }
      if (n > 0) {
        var cw = ur - ul, chh = ub - ut;
        /* 只在 wrapper 明显比内容宽（横向留白 > 18%）时收紧；纵向保留 wrapper（含内边距） */
        if (cw >= 120 && chh >= 40 && cw < r.width * 0.82) {
          minL = ul;
          maxR = ur;
          /* 纵向若子节点并集也明显更紧且不贴边，同样收紧 */
          if (chh < r.height * 0.82) { minT = ut; maxB = ub; }
        }
      }
    }
    return { left: minL, top: minT, right: maxR, bottom: maxB };
  }

  /* 优先使用独立变换属性 translate / scale：部分游戏舞台带 transform 抖动/入场动画，
     会覆盖 style.transform 导致缩放失效（贪吃蛇结算后棋盘停留在 400px 小框）。
     独立属性与 transform 动画分离，缩放始终生效；老浏览器回退到 transform。 */
  function supportsIndividualTransform() {
    try {
      return !!(w.CSS && w.CSS.supports && w.CSS.supports('translate', '1px 1px') && w.CSS.supports('scale', '1.1'));
    } catch (e) { return false; }
  }

  function isDesktopInput() {
    try {
      return w.innerWidth >= 900 && !(w.matchMedia && w.matchMedia('(pointer: coarse)').matches);
    } catch (e) { return false; }
  }

  function layout() {
    if (!active || !d.body) return;
    var root = d.getElementById('game-root');
    if (!root) return;
    /* 桌面键鼠环境加标记：全屏时隐藏屏幕方向键，把视口让给舞台 */
    if (d.documentElement) d.documentElement.classList.toggle('fs-desktop', isDesktopInput());
    syncObserved(root);
    clearScale();

    var cs = w.getComputedStyle(root);
    var padL = parseFloat(cs.paddingLeft) || 0;
    var padR = parseFloat(cs.paddingRight) || 0;
    var padT = parseFloat(cs.paddingTop) || 0;
    var padB = parseFloat(cs.paddingBottom) || 0;
    var availW = root.clientWidth - padL - padR;
    var availH = root.clientHeight - padT - padB;
    if (availW <= 0 || availH <= 0) return;

    var kids = visibleKids(root);
    if (kids.length) {
      /* 可见舞台子节点作为一个整体（菜单+提示条、HUD+画布+操作区）等比缩放，
         缩放后整组中心对齐 #game-root 的内容区中心（translate + scale 组合）。 */
      var minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
      var rects = [];
      for (var i = 0; i < kids.length; i++) {
        var kr = kids[i].getBoundingClientRect();
        rects.push(kr);
        var tb = tightBox(kids[i]);
        if (tb.left < minL) minL = tb.left;
        if (tb.top < minT) minT = tb.top;
        if (tb.right > maxR) maxR = tb.right;
        if (tb.bottom > maxB) maxB = tb.bottom;
      }
      var groupW = maxR - minL, groupH = maxB - minT;
      if (groupW >= 8 && groupH >= 8) {
        var s = Math.min(availW / groupW, availH / groupH);
        if (s > 2.4) s = 2.4;
        if (s < 0.35) s = 0.35;
        /* 接近 1 就不缩放，避免亚像素抖动 */
        if (Math.abs(s - 1) >= 0.015) {
          var rr = root.getBoundingClientRect();
          var ccx = rr.left + padL + availW / 2;
          var ccy = rr.top + padT + availH / 2;
          var ucx = (minL + maxR) / 2;
          var ucy = (minT + maxB) / 2;
          var indiv = supportsIndividualTransform();
          for (var j = 0; j < kids.length; j++) {
            var el = kids[j];
            var er = rects[j];
            var ecx = (er.left + er.right) / 2;
            var ecy = (er.top + er.bottom) / 2;
            var tx = (ccx - ucx) + (s - 1) * (ecx - ucx);
            var ty = (ccy - ucy) + (s - 1) * (ecy - ucy);
            el.style.transformOrigin = 'center center';
            if (indiv) {
              el.style.translate = tx.toFixed(2) + 'px ' + ty.toFixed(2) + 'px';
              el.style.scale = s.toFixed(4);
            } else {
              el.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
            }
            el.style.willChange = 'transform';
            el.setAttribute('data-fs-scale', s.toFixed(3));
            scaled.push(el);
          }
          root.setAttribute('data-fs-scale', s.toFixed(3));
        }
      }
    }
    maybeRotateHint();
  }

  function scheduleLayout() {
    if (!active) return;
    if (layoutTimer) clearTimeout(layoutTimer);
    layoutTimer = setTimeout(function () {
      layoutTimer = 0;
      if (!active) return;
      if (layoutRaf && w.cancelAnimationFrame) { w.cancelAnimationFrame(layoutRaf); layoutRaf = 0; }
      if (w.requestAnimationFrame) {
        layoutRaf = w.requestAnimationFrame(function () { layoutRaf = 0; layout(); });
      } else {
        layout();
      }
    }, 60);
  }

  function startObservers() {
    var root = d.getElementById('game-root');
    if (!root) return;
    observed = [];
    if (w.ResizeObserver) {
      ro = new w.ResizeObserver(function () { scheduleLayout(); });
      syncObserved(root);
    }
    if (w.MutationObserver) {
      mo = new w.MutationObserver(function (muts) {
        /* 只关心舞台直接子节点的增删；内部变动靠 ResizeObserver 兜底 */
        for (var i = 0; i < muts.length; i++) {
          if (muts[i].type === 'childList' && muts[i].target === root) { scheduleLayout(); return; }
        }
      });
      mo.observe(root, { childList: true });
    }
  }
  function stopObservers() {
    if (ro) { try { ro.disconnect(); } catch (e) {} ro = null; }
    if (mo) { try { mo.disconnect(); } catch (e) {} mo = null; }
    observed = [];
    if (layoutTimer) { clearTimeout(layoutTimer); layoutTimer = 0; }
    if (layoutRaf && w.cancelAnimationFrame) { w.cancelAnimationFrame(layoutRaf); layoutRaf = 0; }
  }

  /* ---------- 7. 状态同步 ---------- */
  function sync() {
    var native = !!fsEl();
    if (native) pseudo = false;
    var now = native || pseudo;
    if (now === active) {
      if (now) scheduleLayout();
      return;
    }
    active = now;
    var de = d.documentElement;
    if (d.body) {
      if (active) {
        de.classList.add('fs-active');
        d.body.classList.add('fs-active');
        if (!native) d.body.classList.add('fs-pseudo');
        /* 收掉可能打开的「更多」菜单，避免与 App 工具条叠加 */
        var openPanel = d.querySelector('.shell-more-panel.open');
        if (openPanel) openPanel.classList.remove('open');
        dismissBanner();
        buildAppbar();
        wakeAppbar();
        startObservers();
        layout();
        setTimeout(layout, 140);
        setTimeout(layout, 480);
      } else {
        de.classList.remove('fs-active', 'fs-desktop');
        d.body.classList.remove('fs-active', 'fs-pseudo');
        setPref('0'); /* 用户主动退出后不再自动全屏 */
        stopObservers();
        clearScale();
        removeAppbar();
        removeRotateHint();
        rotateShown = false;
        if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
      }
    }
    try {
      d.dispatchEvent(new CustomEvent('arcade:fullscreen', { detail: { full: active, native: native } }));
    } catch (e) {}
  }

  /* ---------- 8. 进入 / 退出 / 切换 ---------- */
  function activatePseudo() {
    requesting = false;
    if (fsEl()) return; /* 原生恰好成功了 */
    pseudo = true;
    sync();
  }
  function enter(forcePseudo) {
    if (active || fsEl() || requesting) return;
    setPref('1');
    if (forcePseudo || !canFS) { activatePseudo(); return; }
    var el = d.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!fn) { activatePseudo(); return; }
    requesting = true;
    var ret;
    try {
      ret = fn.call(el);
    } catch (e) {
      activatePseudo();
      return;
    }
    if (ret && typeof ret.then === 'function') {
      ret.then(function () {
        requesting = false;
        sync();
      }, function () {
        activatePseudo();
      });
    } else {
      /* 旧 webkit：没有 Promise，靠 fullscreenchange；超时未成功则降级 */
      setTimeout(function () {
        requesting = false;
        if (fsEl()) sync();
        else if (!active) activatePseudo();
      }, 450);
    }
  }
  function enterPseudo() { enter(true); }
  function exit() {
    setPref('0');
    if (fsEl()) {
      var fn = d.exitFullscreen || d.webkitExitFullscreen;
      if (fn) { try { fn.call(d); } catch (e) { sync(); } }
      return;
    }
    if (pseudo) { pseudo = false; sync(); }
  }
  function toggle() { if (active || fsEl()) exit(); else enter(); }
  function isFull() { return active || !!fsEl(); }
  function isNative() { return !!fsEl(); }

  /* ---------- 9. 首次交互自动全屏 / 提示条 ---------- */
  function onFirstTouch(e) {
    var t = e.target;
    if (t && t.closest && t.closest('a[href], .fs-banner, .fs-appbar')) return;
    if (pref() === '1') { enter(); return; }
    if (pref() === null) buildBanner();
  }
  function onKeydown(e) {
    if (active) wakeAppbar();
    if (active && !fsEl() && pseudo && (e.key === 'Escape' || e.key === 'Esc')) {
      e.preventDefault();
      exit();
    }
  }
  function onFsChange() {
    if (fsEl()) requesting = false;
    sync();
  }

  /* ---------- 10. 初始化 ---------- */
  function init() {
    if (!d.body) return;
    d.addEventListener('fullscreenchange', onFsChange);
    d.addEventListener('webkitfullscreenchange', onFsChange);
    w.addEventListener('resize', scheduleLayout);
    w.addEventListener('orientationchange', function () { setTimeout(scheduleLayout, 160); });
    d.addEventListener('pointermove', onActivity, { passive: true });
    d.addEventListener('pointerdown', onActivity, { passive: true });
    d.addEventListener('keydown', onKeydown);

    var p = pref();
    if (p === '1') {
      d.addEventListener('click', onFirstTouch, true);
    } else if (p === null && !isStandalone()) {
      setTimeout(buildBanner, 1200);
      d.addEventListener('click', onFirstTouch, true);
    }
    /* 页面若带着全屏状态加载（极少见），直接同步 */
    if (fsEl()) sync();
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    enter: enter,
    enterPseudo: enterPseudo,
    exit: exit,
    toggle: toggle,
    isFull: isFull,
    isNative: isNative,
    pref: pref,
    setPref: setPref,
    fit: function () { scheduleLayout(); }
  };
})();