/* ============================================================
   扩展基座（kit 版 · 原 assets/js/core/extras.js 复制）
   模块：settings / audio / fx / ui / tutorial
   纯静态零依赖；须在 storage.js 之后加载
   游戏页由 kit 骨架自动注入；大厅在 index.html 直接引入
   ============================================================ */

window.Arcade = window.Arcade || {};

/* ---------------- 主题绘制层：让 canvas 跟随全站明暗 ----------------
   游戏画布由各游戏自行绘制，绝大多数是「深色舞台 + 白色文字」。
   浅色主题不再把所有画布强行刷成纸白：那样会把塔防地图、星空、夜间战场
   全部洗平，只剩一块白底和零散线条。现在默认保留游戏自己的画布绘制，
   只有显式声明 `nc-paper-canvas` 的画布才做纸感适配：
     · 覆盖整屏的 fillRect（清屏）→ 改用舞台底色
     · 近白色的 fillText / stroke → 改用主文字色 / 次级线条色
     · 同时关闭发光阴影，避免浅底上出现彩色光晕
   `nc-keep-dark` 继续兼容（HASHI 等已使用）。 */
Arcade.paper = (function () {
  var state = {
    bg: '#f4f6fa', ink: '#1b2030', dim: '#5b6478',
    line: 'rgba(24,32,52,.35)', dark: false
  };
  function read(name, fb) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fb;
    } catch (e) { return fb; }
  }
  function refresh() {
    state.bg = read('--nc-stage-2', '#f4f6fa');
    state.ink = read('--text-main', '#1b2030');
    state.dim = read('--text-dim', '#5b6478');
    state.dark = document.documentElement.getAttribute('data-theme') === 'dark';
  }
  function nearWhite(v) {
    if (typeof v !== 'string') return false;
    var s = v.trim().toLowerCase();
    if (s === '#fff' || s === '#ffffff' || s === 'white') return true;
    var m = s.match(/^#([0-9a-f]{6})$/);
    if (m) {
      var n = parseInt(m[1], 16);
      return ((n >> 16) & 255) >= 200 && ((n >> 8) & 255) >= 200 && (n & 255) >= 200;
    }
    m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
    if (!m) return false;
    var a = m[4] === undefined ? 1 : parseFloat(m[4]);
    return a >= 0.45 && +m[1] >= 200 && +m[2] >= 200 && +m[3] >= 200;
  }
  var api = {
    refresh: refresh,
    bg: function () { return state.bg; },
    ink: function () { return state.ink; },
    dim: function () { return state.dim; },
    line: function () { return state.line; },
    isDark: function () { return state.dark; }
  };
  refresh();
  document.addEventListener('ncn:theme', function () {
    refresh();
    try { document.dispatchEvent(new CustomEvent('ncn:paper', { detail: { dark: state.dark } })); } catch (e) {}
  });
  document.addEventListener('DOMContentLoaded', refresh);

  var P = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
  if (!P || P.__ncnPaper) return api;
  P.__ncnPaper = true;

  /* 每帧、每个画布只允许一次「清屏替换」。
     很多游戏在帧首画全屏背景（渐变），又在帧尾画全屏暗角 / 星云 / 白闪；
     旧实现把每一次全屏 fillRect 都换成不透明纸感底色，结果帧尾那一次
     把整帧游戏画面盖成一块纯色（弹幕射击曾因此完全看不见）。
     借 rAF 回调划分帧边界；不走 rAF 的循环用 120ms 时间兜底。 */
  var frameId = 0;
  var clearDone = new WeakMap();
  var _raf = window.requestAnimationFrame;
  if (typeof _raf === 'function') {
    window.requestAnimationFrame = function (cb) {
      return _raf.call(window, function (ts) {
        frameId++;
        return cb(ts);
      });
    };
  }
  function allowClear(canvas) {
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var rec = clearDone.get(canvas);
    if (!rec || rec.frame !== frameId || now - rec.time > 120) {
      clearDone.set(canvas, { frame: frameId, time: now });
      return true;
    }
    return false;
  }

  /* 绝大多数游戏画布应保持自身的深色舞台。只有显式标记
     `nc-paper-canvas` 的画布才在浅色主题下走纸感替换。 */
  function paperCanvas(ctx) {
    return !!(ctx && ctx.canvas && ctx.canvas.classList &&
      ctx.canvas.classList.contains('nc-paper-canvas'));
  }

  var _fillRect = P.fillRect;
  P.fillRect = function (x, y, w, h) {
    /* 从左上角起、面积占画布两成以上的填充视为清屏；
       0.2 的门槛兼容 hiDPI（逻辑坐标只有实际像素的一半）。 */
    if (!state.dark && paperCanvas(this) && x <= 2 && y <= 2 && w >= 80 && h >= 80 && this.canvas &&
        this.globalAlpha >= 0.95 &&
        w * h >= this.canvas.width * this.canvas.height * 0.2 &&
        allowClear(this.canvas)) {
      this.save();
      this.fillStyle = state.bg;
      _fillRect.call(this, x, y, w, h);
      this.restore();
      return;
    }
    return _fillRect.apply(this, arguments);
  };

  var _fillText = P.fillText;
  P.fillText = function () {
    if (!state.dark && paperCanvas(this) && nearWhite(this.fillStyle)) {
      this.save();
      this.fillStyle = state.ink;
      this.shadowBlur = 0;
      _fillText.apply(this, arguments);
      this.restore();
      return;
    }
    return _fillText.apply(this, arguments);
  };

  var _stroke = P.stroke;
  P.stroke = function () {
    if (!state.dark && paperCanvas(this) && nearWhite(this.strokeStyle)) {
      this.save();
      this.strokeStyle = state.line;
      this.shadowBlur = 0;
      _stroke.call(this);
      this.restore();
      return;
    }
    return _stroke.apply(this, arguments);
  };
  return api;
})();

/* ---------------- 公共 DOM 工具 ---------------- */
/* HTML 转义：任何外部/动态字符串（URL 参数、localStorage 恢复、分享链接等）
   拼入 innerHTML 模板前必须经过本函数，防止标记注入 */
Arcade.escapeHtml = function (s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};

/* ---------------- 设置：音效 / 音乐 / 语言 / 主题 / 触感 ---------------- */
Arcade.settings = (function () {
  var KEY = 'arcade_settings';
  /* 主题 / 语言 / 背景乐已由全站内核与顶栏接管；这里只保留游戏内偏好。
     历史存档里的 theme / music 字段会因为不在 state 中而被自动忽略。 */
  var state = { sound: true, reducedMotion: false, haptic: true };

  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var s = JSON.parse(raw);
      for (var k in state) if (s[k] !== undefined) state[k] = s[k];
    }
  } catch (e) {}

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    state.reducedMotion = true;
  }

  function apply() {
    document.documentElement.classList.toggle('reduced-motion', !!state.reducedMotion);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  apply();

  function get() { return JSON.parse(JSON.stringify(state)); }
  function set(k, v) {
    state[k] = v; save(); apply();
    if (k === 'sound' && Arcade.audio) Arcade.audio.setMuted(!v);
  }

  return { get: get, set: set };
})();

/* B3：存储写入失败一次性提示（隐私模式/配额满），会话内仅提示一次 */
setTimeout(function () {
  try {
    if (Arcade.storage && Arcade.storage.hasWriteError && Arcade.storage.hasWriteError() &&
        Arcade.ui && Arcade.ui.toast) {
      Arcade.ui.toast(Arcade.i18n.t('settings.storageWarn'), 'err');
    }
  } catch (e) {}
}, 4000);

/* ---------------- 音效：WebAudio 程序化合成 ---------------- */
Arcade.audio = (function () {
  var ctx = null;
  var muted = !Arcade.settings.get().sound;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  }

  function tone(freq, dur, type, vol, delay) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  var LIB = {
    move:   function () { tone(330, 0.06, 'square', 0.08); },
    rotate: function () { tone(440, 0.05, 'square', 0.08); },
    drop:   function () { tone(180, 0.10, 'sawtooth', 0.10); },
    match:  function () { tone(660, 0.08, 'triangle', 0.12); tone(880, 0.10, 'triangle', 0.10, 0.05); },
    clear:  function () { tone(523, 0.07, 'square', 0.12); tone(784, 0.09, 'square', 0.12, 0.06); tone(1046, 0.12, 'square', 0.10, 0.12); },
    coin:   function () { tone(988, 0.06, 'square', 0.12); tone(1318, 0.10, 'square', 0.10, 0.05); },
    win:    function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.14, i * 0.09); }); },
    lose:   function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.22, 'sawtooth', 0.12, i * 0.13); }); },
    ui:     function () { tone(550, 0.04, 'square', 0.06); },
    back:   function () { tone(300, 0.06, 'square', 0.06); },
    error:  function () { tone(160, 0.14, 'sawtooth', 0.12); tone(120, 0.18, 'sawtooth', 0.10, 0.08); },
    type:   function () { tone(720, 0.025, 'square', 0.05); },
    merge:  function () { tone(392, 0.07, 'triangle', 0.12); tone(587, 0.09, 'triangle', 0.10, 0.06); tone(784, 0.12, 'triangle', 0.08, 0.12); },
    daily:  function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, 0.16, 'square', 0.12, i * 0.08); }); },
    record: function () { [659, 784, 988, 1318, 1568].forEach(function (f, i) { tone(f, 0.20, 'square', 0.13, i * 0.07); tone(f * 2, 0.16, 'sine', 0.05, i * 0.07); }); }
  };

  /* 触感反馈：音效名 → 震动模式（ms / 模式数组）；随设置面板 haptic 开关与设备能力 */
  var VIB = {
    move: 8, rotate: 8, select: 8, flip: 8, type: 6, ui: 10, back: 8,
    drop: 15, match: [12, 30, 12], clear: [12, 30, 12], coin: [12, 30, 12],
    win: [20, 40, 20, 40, 30], record: [20, 40, 20, 40, 30], daily: [15, 30, 15, 30, 15],
    lose: [30, 30], error: [30, 30]
  };
  /* E2E 修复：Chrome 要求 navigator.vibrate 必须发生在用户手势之后，
     否则记为 console error —— 加「已交互」门控，同时消除真机控制台噪音 */
  var userGestured = false;
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, function () { userGestured = true; }, { passive: true });
  });
  function vibrate(name) {
    try {
      if (!userGestured || !navigator.vibrate || !Arcade.settings.get().haptic) return;
      var p = VIB[name];
      if (p) navigator.vibrate(p);
    } catch (e) {}
  }

  function play(name) { ensure(); var fn = LIB[name]; if (fn) fn(); vibrate(name); }
  function setMuted(m) { muted = !!m; }
  function isMuted() { return muted; }

  function unlock() { ensure(); }
  if (window.addEventListener) {
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  return { play: play, setMuted: setMuted, isMuted: isMuted, ensure: ensure };
})();

/* ---------------- 特效：粒子 / 闪光 / 屏震 ---------------- */
Arcade.fx = (function () {
  var layer = null;
  function getLayer() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'arcade-fx-layer';
    document.body.appendChild(layer);
    return layer;
  }
  function reduced() { return Arcade.settings.get().reducedMotion; }

  function burst(x, y, color, count) {
    if (reduced()) return;
    var L = getLayer();
    count = count || 18;
    var parts = [];
    for (var i = 0; i < count; i++) {
      var s = document.createElement('span');
      s.className = 'fx-particle';
      s.style.background = color || 'var(--accent)';
      L.appendChild(s);
      var ang = Math.random() * Math.PI * 2;
      var sp = 2 + Math.random() * 5;
      parts.push({ el: s, x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2, life: 1 });
    }
    var start = performance.now();
    function step(now) {
      var alive = false;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (p.life <= 0) continue;
        alive = true;
        p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.life -= 0.02;
        p.el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) scale(' + p.life + ')';
        p.el.style.opacity = p.life;
        if (p.life <= 0 && p.el.parentNode) p.el.parentNode.removeChild(p.el);
      }
      if (alive) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function flash(color) {
    if (reduced()) return;
    var L = getLayer();
    var f = document.createElement('div');
    f.className = 'fx-flash';
    f.style.background = color || 'var(--accent)';
    L.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 420);
  }

  function shake(el) {
    if (reduced() || !el) return;
    el.classList.remove('fx-shake');
    void el.offsetWidth;
    el.classList.add('fx-shake');
  }

  function centerBurst(color, count) {
    burst(window.innerWidth / 2, window.innerHeight / 2, color, count);
  }

  return { burst: burst, flash: flash, shake: shake, centerBurst: centerBurst };
})();

/* ---------------- UI：toast / 快捷图标条（音效/音乐/语言/主题） ---------------- */
Arcade.ui = (function () {
  var bar = null, toastBox = null, navHost = null; // navHost: 是否注入导航条右侧（供搜索路径判断）

  function ensureToast() {
    if (toastBox) return toastBox;
    toastBox = document.createElement('div');
    toastBox.id = 'arcade-toast';
    toastBox.setAttribute('aria-live', 'polite'); /* E6：读屏可感知 */
    toastBox.setAttribute('role', 'status');
    document.body.appendChild(toastBox);
    return toastBox;
  }
  function toast(msg, type, onClick, iconClass) {
    var box = ensureToast();
    var t = document.createElement('div');
    t.className = 'toast-item' + (type ? ' ' + type : '') + (onClick ? ' tappable' : '');
    if (iconClass) {
      var ic = document.createElement('span');
      ic.className = 'ui-ic ' + iconClass;
      ic.setAttribute('aria-hidden', 'true');
      t.appendChild(ic);
      t.appendChild(document.createTextNode(' ' + msg));
    } else {
      t.textContent = msg;
    }
    if (onClick) t.addEventListener('click', onClick);
    box.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }, 3200);
  }

  /* ---------- 快捷图标条：音效 / 音乐 / 语言 / 主题 ----------
     优先注入顶部导航条右侧容器（#arcade-quickbar 由 nav.js 创建）；
     无导航的页面（游戏页）：先挂到 body，等 shell.js 注入顶栏后并入
     .shell-header（共享层修复：不再固定悬浮压住游戏首行 HUD）。 */
  function ensureQuickbar() {
    if (bar) return;
    var T = Arcade.i18n ? Arcade.i18n.t : function (k) { return k; };
    var s = Arcade.settings.get();

    navHost = document.getElementById('arcade-quickbar');
    bar = navHost || document.createElement('div');
    if (!navHost) bar.id = 'arcade-quickbar';
    if (navHost) document.body.classList.add('has-nav');

    // 音效
    var soundBtn = document.createElement('button');
    soundBtn.className = 'qb-btn' + (s.sound ? '' : ' off');
    soundBtn.setAttribute('aria-label', T('settings.sound'));
    soundBtn.title = T('settings.sound');
    soundBtn.innerHTML = '<span class="qb-tip">' + T('settings.sound') + '</span>';
    soundBtn.addEventListener('click', function () {
      var v = !Arcade.settings.get().sound;
      Arcade.settings.set('sound', v);
      soundBtn.classList.toggle('off', !v);
      soundBtn.innerHTML = '<span class="qb-tip">' + T('settings.sound') + '</span>';
      if (v) Arcade.audio.play('ui');
    });
    bar.appendChild(soundBtn);

    // 音乐 / 语言 / 主题按钮已下线：全站顶栏是唯一入口，避免重复控件。

    // 搜索：游戏搜索浮层
    var searchBtn = document.createElement('button');
    searchBtn.className = 'qb-btn';
    searchBtn.setAttribute('aria-label', T('settings.search'));
    searchBtn.title = T('settings.search');
    searchBtn.innerHTML = '<span class="qb-tip">' + T('settings.search') + '</span>';
    searchBtn.addEventListener('click', function () {
      openSearch();
      if (Arcade.audio) Arcade.audio.play('ui');
    });
    bar.appendChild(searchBtn);

    // 触感：震动反馈开关（仅触屏设备显示——桌面 API 存在但无硬件意义）
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
    if (navigator.vibrate && isTouch) {
      var hapBtn = document.createElement('button');
      hapBtn.className = 'qb-btn' + (s.haptic ? '' : ' off');
      hapBtn.setAttribute('aria-label', T('settings.haptic'));
      hapBtn.title = T('settings.haptic');
      hapBtn.innerHTML = '<span class="qb-tip">' + T('settings.haptic') + '</span>';
      hapBtn.addEventListener('click', function () {
        var v = !Arcade.settings.get().haptic;
        Arcade.settings.set('haptic', v);
        hapBtn.classList.toggle('off', !v);
        hapBtn.innerHTML = '<span class="qb-tip">' + T('settings.haptic') + '</span>';
        if (v) { try { navigator.vibrate(20); } catch (e) {} }
        if (Arcade.audio) Arcade.audio.play('ui');
      });
      bar.appendChild(hapBtn);
    }

    if (!navHost) {
      document.body.appendChild(bar);
      /* 顶栏由 shell.js 同步注入；此处在它出现后立刻把快捷条并入顶栏。
         并入后成为普通流式 flex 项，窄屏随顶栏换行，不再覆盖游戏内容。 */
      var attachToHeader = function () {
        if (!bar || !bar.parentNode || navHost) return true;
        var header = document.querySelector('.shell-header');
        if (!header || bar.parentNode === header) return false;
        header.appendChild(bar);
        document.body.classList.add('has-header-quickbar');
        return true;
      };
      attachToHeader();
      if (!document.body.classList.contains('has-header-quickbar') && 'MutationObserver' in window) {
        var mo = new MutationObserver(function () {
          if (attachToHeader()) mo.disconnect();
        });
        mo.observe(document.body, { childList: true });
      }
      /* 兜底（极少数顶栏延后注入的页面）：DOM 就绪后再试一次 */
      document.addEventListener('DOMContentLoaded', function () { attachToHeader(); });
    }
  }

  /* ---------- 游戏搜索浮层 ---------- */
  var searchOv = null, searchInput = null, searchList = null;

  function openSearch() {
    if (!searchOv) buildSearch();
    // 已打开则再点关闭（toggle）
    if (searchOv.classList.contains('open')) { closeSearch(); return; }
    searchOv.classList.add('open');
    searchOv.style.display = 'flex'; // 内联强制显示（防 CSS 干扰）
    lastSearchFocus = document.activeElement; /* E2：焦点归还目标 */
    if (searchInput) setTimeout(function () { searchInput.focus(); }, 30);
  }
  function closeSearch() {
    if (searchOv) {
      searchOv.classList.remove('open');
      searchOv.style.display = 'none'; // 内联强制隐藏（防 CSS 干扰/残留）
      /* E2：焦点归还触发按钮（搜索浮层 a11y） */
      try { if (lastSearchFocus && lastSearchFocus.focus) lastSearchFocus.focus(); } catch (e) {}
      lastSearchFocus = null;
    }
  }
  var lastSearchFocus = null;

  function buildSearch() {
    var T = Arcade.i18n ? Arcade.i18n.t : function (k) { return k; };
    searchOv = document.createElement('div');
    searchOv.className = 'search-overlay';
    /* E2 a11y：对话框语义 + 键盘可达 */
    searchOv.setAttribute('role', 'dialog');
    searchOv.setAttribute('aria-modal', 'true');
    searchOv.setAttribute('aria-label', T('search.title'));
    searchOv.innerHTML =
      '<div class="search-box">' +
      '  <div class="search-head"><span class="ui-ic ic-search" aria-hidden="true"></span> ' + T('search.title') + '<button class="search-close" aria-label="' + T('common.close') + '">✕</button></div>' +
      '  <input class="search-input" type="search" placeholder="' + T('search.ph') + '" autocomplete="off">' +
      '  <div class="search-hint">' + T('search.hint') + '</div>' +
      '  <div class="search-results"></div>' +
      '</div>';
    document.body.appendChild(searchOv);
    searchInput = searchOv.querySelector('.search-input');
    searchList = searchOv.querySelector('.search-results');
    var box = searchOv.querySelector('.search-box');

    /* E2：结果列表 ↑↓ 导航的高亮样式（注入一次） */
    if (!document.getElementById('arcade-sr-style')) {
      var st = document.createElement('style');
      st.id = 'arcade-sr-style';
      st.textContent = '.search-results a.sr-active{outline:2px solid var(--neon-cyan);outline-offset:-2px;background:rgba(0,240,255,.08)}';
      document.head.appendChild(st);
    }

    searchOv.querySelector('.search-close').addEventListener('click', closeSearch);
    // 点击搜索框外任意处关闭（不只遮罩自身，兼容 box 边缘空隙）
    searchOv.addEventListener('click', function (e) {
      if (!box.contains(e.target)) closeSearch();
    });
    /* E2：↑↓ 在结果间移动高亮，Enter 跟随当前高亮项（无高亮则取第一个） */
    function activeLink() { return searchList.querySelector('a.sr-active'); }
    function moveActive(dir) {
      var links = searchList.querySelectorAll('a');
      if (!links.length) return;
      var cur = activeLink();
      var next;
      if (!cur) next = links[dir > 0 ? 0 : links.length - 1];
      else {
        var idx = Array.prototype.indexOf.call(links, cur);
        next = links[Math.min(links.length - 1, Math.max(0, idx + dir))];
        if (cur) cur.classList.remove('sr-active');
      }
      next.classList.add('sr-active');
      try { next.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); return; }
      if (e.key === 'Enter' && e.target.value.trim()) {
        var go = activeLink() || searchList.querySelector('a');
        if (go) window.location.href = go.getAttribute('href');
      }
    });
    var searchTimer = null;
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      if (!q) { searchList.innerHTML = ''; return; }
      // 120ms 防抖：停止输入后才执行搜索
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        searchList.innerHTML = doSearch(q, T);
      }, 120);
    });
  }

  /* 全局 Esc 关闭搜索（焦点任意处都生效，一次性绑定） */
  if (!window.__arcadeSearchEscBound) {
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && Arcade.ui && Arcade.ui.closeSearch) Arcade.ui.closeSearch();
    });
    window.__arcadeSearchEscBound = true;
  }

  /* E1 全局热键：Ctrl/Cmd+K 或 / 开搜索；R 重开（游戏页）；T 教程（游戏页）。
     输入框/富文本内不劫持任何单字符键。 */
  if (!window.__arcadeHotkeysBound) {
    window.addEventListener('keydown', function (e) {
      var tag = ((e.target && e.target.tagName) || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!(e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (Arcade.ui && Arcade.ui.toggleSearch) Arcade.ui.toggleSearch();
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat) return; /* 按住不连发 */
      /* 浮层开启时 R/T 短路，避免隔层误操作底层游戏 */
      if (document.querySelector('.tut-overlay') || (searchOv && searchOv.classList.contains('open'))) return;
      if (e.key === '/') {
        /* '/' 仅在非游戏页启用（游戏页用 Ctrl+K 或搜索按钮） */
        if (!document.body.hasAttribute('data-game-id')) {
          e.preventDefault();
          if (Arcade.ui && Arcade.ui.toggleSearch) Arcade.ui.toggleSearch();
        }
        return;
      }
      if (typeof window.GAME_RESTART === 'function' && (e.key === 'r' || e.key === 'R')) {
        window.GAME_RESTART();
        return;
      }
      if ((e.key === 't' || e.key === 'T') && Arcade.shell && Arcade.shell.showTutorial) {
        Arcade.shell.showTutorial();
      }
    });
    window.__arcadeHotkeysBound = true;
  }

  /* 检索游戏（大小写不敏感，匹配标题/描述/id） */
  function doSearch(q, T) {
    var html = '';
    var any = false;
    // 跨层链接前缀：导航层已按页面目录算好（'' 根目录 / '../' 内页 / '../../' 游戏页）
    var up = (typeof window.__arcadePagePrefix === 'string') ? window.__arcadePagePrefix : (navHost ? '' : '../../');

    // ① 游戏（注册表动态）
    if (window.GAMES) {
      var gRes = window.GAMES.filter(function (g) {
        var t = (T('g.' + g.id + '.t') || '').toLowerCase();
        var d = (T('g.' + g.id + '.d') || '').toLowerCase();
        return t.indexOf(q) >= 0 || d.indexOf(q) >= 0 || g.id.indexOf(q) >= 0;
      });
      if (gRes.length) {
        any = true;
        html += '<div class="search-group">' + T('search.games') + ' <span>' + gRes.length + '</span></div>';
        gRes.slice(0, 8).forEach(function (g) {
          html += '<a class="search-item" href="' + up + g.path + '">' +
            '<span class="si-ic">' + g.icon + '</span>' +
            '<span class="si-t">' + T('g.' + g.id + '.t') + '</span>' +
            '<span class="si-d">' + (T('g.' + g.id + '.d') || '').slice(0, 36) + '</span></a>';
        });
      }
    }

    if (!any) html = '<div class="search-empty">' + T('search.empty') + '</div>';
    return html;
  }

  /* 共享阶段约定：结算/暂停浮层显示时隐藏底部同义控制条
     phase: 'playing' | 'overlay'（overlay 也接受 'pause' / 'result' 别名） */
  function setGamePhase(phase) {
    var isOverlay = phase === 'overlay' || phase === 'pause' || phase === 'result';
    if (document.body) {
      document.body.classList.toggle('game-phase-overlay', isOverlay);
      document.body.setAttribute('data-game-phase', isOverlay ? 'overlay' : 'playing');
    }
  }

  return { toast: toast, ensureQuickbar: ensureQuickbar, closeSearch: closeSearch, toggleSearch: openSearch, setGamePhase: setGamePhase };
})();

/* ---------------- 教程浮层 ---------------- */
Arcade.tutorial = (function () {
  var KEYP = 'arcade_tut_';

  /* 无障碍（plan-3 P4.1）：浮层焦点管理——Esc 关闭 / 焦点入浮层 / Tab 圈定 */
  function makeAccessible(overlay) {
    var lastFocus = document.activeElement;
    function close() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.removeEventListener('keydown', onKey, true);
      try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
    }
    function focusables() {
      return overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!overlay.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    overlay.closeA11y = close;
    setTimeout(function () {
      var f = focusables();
      if (f.length) { try { f[0].focus(); } catch (e) {} }
    }, 30);
  }


  function show(steps, opts) {
    opts = opts || {};
    var overlay = document.createElement('div');
    overlay.className = 'tut-overlay';
    var html = '<div class="tut-modal">' +
      '  <div class="tut-title">' + (opts.title || T('extras.tutDefaultTitle')) + '</div>' +
      '  <ul class="tut-list">';
    steps.forEach(function (st) {
      html += '<li><b>' + st.t + '</b>' + (st.d ? '<span>' + st.d + '</span>' : '') + '</li>';
    });
    html += '</ul>' +
      '  <button class="btn green tut-start">' + T('extras.tutStart') + '</button>' +
      '</div>';
    overlay.innerHTML = html;
    document.body.appendChild(overlay);
    makeAccessible(overlay);
    overlay.querySelector('.tut-start').addEventListener('click', function () {
      if (overlay.closeA11y) overlay.closeA11y(); else if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (opts.onStart) opts.onStart();
    });
  }

  function auto(id, steps, opts) {
    opts = opts || {};
    var seen = false;
    try { seen = localStorage.getItem(KEYP + id) === '1'; } catch (e) {}
    if (seen) { if (opts.onStart) opts.onStart(); return; }
    show(steps, {
      title: opts.title || T('extras.tutDefaultTitle'),
      onStart: function () {
        try { localStorage.setItem(KEYP + id, '1'); } catch (e) {}
        if (opts.onStart) opts.onStart();
      }
    });
  }

  return { show: show, auto: auto };
})();

/* ---------------- 调味：统一的音效 + 特效封装 ----------------
   各游戏只调用语义化方法，无需关心底层音频/粒子细节
   坐标参数 (x,y) 为『屏幕像素坐标系』（canvas 游戏用 getBoundingClientRect 换算）  */
Arcade.juice = (function () {
  function A(name) { if (Arcade.audio) Arcade.audio.play(name); }
  function burstAt(x, y, color, count) {
    if (!Arcade.fx) return;
    if (x != null && y != null) Arcade.fx.burst(x, y, color, count);
    else Arcade.fx.centerBurst(color, count);
  }
  return {
    move:   function () { A('move'); },
    rotate: function () { A('rotate'); },
    drop:   function () { A('drop'); },
    select: function () { A('ui'); },
    flip:   function () { A('ui'); },
    merge:  function (x, y, color) { A('match'); burstAt(x, y, color || 'var(--accent)', 10); },
    clear:  function (x, y, color, count) { A('clear'); burstAt(x, y, color || 'var(--accent)', count || 16); },
    coin:   function (x, y, color) { A('coin'); burstAt(x, y, color || 'var(--neon-yellow)', 12); },
    win:    function (x, y) {
      A('win');
      if (Arcade.fx) { burstAt(x, y, 'var(--neon-yellow)', 28); Arcade.fx.flash('var(--neon-yellow)'); }
    },
    lose:   function () { A('lose'); if (Arcade.fx) Arcade.fx.shake(document.body); },
    ok:     function () { A('win'); }
  };
})();

/* 快捷图标条由页面脚本触发：
   - 有全局导航的页面：nav.js 在渲染导航后调用 Arcade.ui.ensureQuickbar()（注入导航右侧）
   - 游戏页：shell.js 注入块加载完成后调用（无导航 → 右上角悬浮） */
