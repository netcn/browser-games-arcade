/* ============================================================
   灵脉争锋 · 全域征途（自然地形版 · 2026-12-18 移动端 / 全屏 App 体验重制）
   ------------------------------------------------------------
   保留原版世界生成 / 地形 / 战斗数值，重制交互与呈现：
   · 画面：720 宽逻辑世界 + 自适应世界高度（全屏竖屏铺满无黑边），
           canvas 按真实 DPR 渲染（文字锐利），静态层 2× 离屏缓存（跟手 60fps）。
   · 布局：全部 UI 以 CSS 像素坐标绘制（字号可读、按钮命中区 ≥ 42px），
           顶部 HUD 自动避让 App 壳层顶栏，底部避让安全区。
   · 操作：单指拖拽派兵 / 空白平移、双指捏合缩放、双击缩放，
           选中高亮可派兵邻格、拖拽实时胜负预估、点击任意据点看详情。
   · 流程：暂停（按钮 + 切后台自动）、胜负/超时结算面板、区域进度与最佳
           用时本地持久化、下一域 / 重试 / 返回疆域图、全域会战。
   · 全屏：统一走 Arcade.fullscreen（Appbar 退出/重开/玩法），移动端开战
           自动全屏；横竖屏/全屏切换重建世界并保留战局状态。
   ============================================================ */
(function () {
  'use strict';
  var root = document.getElementById('game-root');
  if (!root) return;

  function S(key) { return T('gs.sectorsiege.' + key); }
  function tutSteps() {
    return [
      { t: S('tut1t'), d: S('tut1') },
      { t: S('tut2t'), d: S('tut2') },
      { t: S('tut3t'), d: S('tut3') },
      { t: S('tut4t'), d: S('tut4') }
    ];
  }
  window.GAME_TUTORIAL_STEPS = tutSteps();
  document.body.setAttribute('data-has-best', 'false');

  root.innerHTML =
    '<div class="lingmai-stage" id="lm-stage">' +
    '  <div class="lingmai-frame">' +
    '    <canvas id="lm-cv" width="720" height="1280" aria-label="灵脉争锋"></canvas>' +
    '    <div class="lingmai-bar" id="lm-bar"></div>' +
    '    <div class="lingmai-tip" id="lm-tip"></div>' +
    '    <i id="lm-safe" aria-hidden="true"></i>' +
    '  </div>' +
    '  <p class="lingmai-note">' + S('note') + '</p>' +
    '</div>';

  var cv = document.getElementById('lm-cv'), ctx = cv.getContext('2d');
  var frameEl = root.querySelector('.lingmai-frame');
  var tipEl = document.getElementById('lm-tip');
  var barEl = document.getElementById('lm-bar');
  var safeEl = document.getElementById('lm-safe');

  /* ---------------- 常量 ---------------- */
  var W = 720;                 /* 逻辑世界宽度（固定） */
  var H = 1280;                /* 逻辑世界高度（随画面比例自适应 1180~1680） */
  var FONT = '"Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
  var ZMAX = 4;
  var GOLD = '#d8b844', GOLD_L = '#ffe9a8', CREAM = '#f6ecd2', DIM = '#a89e88', DIMMER = '#8e846f';
  var PANEL_LINE = 'rgba(201,162,39,.6)';
  var PADT = 88;

  function hexA(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fmtTime(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  /* 确定性随机（同一比例下地图每次一致） */
  var rngState = 1;
  function srand(s) { rngState = (s >>> 0) || 1; }
  function rnd() { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; }
  function seedFor(tag) {
    var s = tag + '|' + W + '|' + H, h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* ---------------- 文案字典（跟随语言切换） ---------------- */
  var FACTIONS, REALMS, TERRAIN, TERRAIN_KEYS, REGION_NAMES;
  var TERRAIN_SHORT_EN = ['Field', 'Realm', 'Ridge', 'Gate', 'Ford', 'Vein', 'Cave', 'Portal'];

  function refreshStrings() {
    FACTIONS = [
      { n: S('f0'), c: '#2e8b8b', light: '#7fc4c0' },
      { n: S('f1'), c: '#a32626', light: '#d98a8a' },
      { n: S('f2'), c: '#b8860b', light: '#e0c266' },
      { n: S('f3'), c: '#6b5b9c', light: '#b3a4dc' },
      { n: S('f4'), c: '#6a8a7a', light: '#a9c9b9' },
      { n: S('f5'), c: '#35699c', light: '#8ab8e0' },
      { n: S('f6'), c: '#9c5a86', light: '#db9cc4' }
    ];
    REALMS = [
      { n: S('r0'), m: 1.0 }, { n: S('r1'), m: 1.4 }, { n: S('r2'), m: 1.9 },
      { n: S('r3'), m: 2.6 }, { n: S('r4'), m: 3.5 }
    ];
    TERRAIN_KEYS = ['lingtian', 'mijing', 'shanling', 'guanai', 'dukou', 'lingmai', 'dongfu', 'chuansong'];
    TERRAIN = {
      lingtian: { n: S('t0'), p: 1.10, d: 0, s: 1.00 },
      mijing: { n: S('t1'), p: 0.75, d: 0.35, s: 0.90 },
      shanling: { n: S('t2'), p: 0.45, d: 0.65, s: 0.55 },
      guanai: { n: S('t3'), p: 0.60, d: 0.80, s: 0.70 },
      dukou: { n: S('t4'), p: 0.65, d: 0.10, s: 1.50 },
      lingmai: { n: S('t5'), p: 2.20, d: -0.10, s: 1.00 },
      dongfu: { n: S('t6'), p: 1.50, d: 0.60, s: 0.80 },
      chuansong: { n: S('t7'), p: 0.50, d: 0.10, s: 1.65 }
    };
    REGION_NAMES = [];
    for (var i = 0; i < 9; i++) REGION_NAMES.push(S('z' + i));
    if (typeof regions !== 'undefined') for (var r = 0; r < regions.length; r++) regions[r].name = REGION_NAMES[r];
    var note = root.querySelector('.lingmai-note');
    if (note) note.textContent = S('note');
    window.GAME_TUTORIAL_STEPS = tutSteps();
  }
  refreshStrings();

  /* ---------------- 状态 ---------------- */
  var ROLE = null, VIEW = 'role';
  var regions = [], allCells = [], cells = [], cellIdx = {}, moving = [], particles = [], floaters = [], flashes = {};
  var curRegion = 0, regionCleared = {}, regionUnlocked = { 0: true };
  var progress = { cleared: {}, best: {}, role: null };
  var PROGRESS_KEY = 'lm_progress_v1';

  var edgeCache = {}, cfg = { curve: 12 }, rivers = [], fords = [], passes = [], blocked = {};
  var paper = null, terrainLayer = null, staticLayer = null, tex = {};

  var sel = -1, drag = false, dragTo = -1, mx = 0, my = 0, panning = false, panLast = null, panMoved = false;
  var pinch = null, lastTap = null, tapDown = null;
  var gameOver = false, result = null, paused = false, timeLeft = 0, elapsed = 0, limitMs = 100000;
  var lastTs = 0, lastCaptureSfx = 0;
  var aiAcc = {};
  var cam = { x: 360, y: 640, z: 1 }, camTween = null;
  var built = false, needFit = false;

  /* 画布度量（CSS 像素 = UI 绘制坐标） */
  var cssW = 360, cssH = 640, DPR = 1;
  var safe = { t: 0, b: 0, l: 0, r: 0 };
  var hitUI = {}, pressFx = { id: '', t: 0 };

  /* ---------------- 进度持久化 ---------------- */
  function loadProgress() {
    progress = { cleared: {}, best: {}, role: null };
    try {
      var raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          progress.cleared = p.cleared || {};
          progress.best = p.best || {};
          progress.role = (p.role === 'xianzi' || p.role === 'xiushi') ? p.role : null;
        }
      }
    } catch (e) {}
    regionCleared = {}; regionUnlocked = { 0: true };
    for (var k in progress.cleared) { if (progress.cleared[k]) regionCleared[k] = true; }
    for (var i = 0; i < 9; i++) { if (regionCleared[i]) unlockNeighbors(i); }
  }
  function saveProgress() {
    progress.cleared = regionCleared;
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) {}
  }
  function progressCount() { var n = 0; for (var i = 0; i < 9; i++) if (regionCleared[i]) n++; return n; }
  function unlockNeighbors(idx) {
    var r = Math.floor(idx / 3), c = idx % 3;
    if (c > 0) regionUnlocked[idx - 1] = true;
    if (c < 2) regionUnlocked[idx + 1] = true;
    if (r > 0) regionUnlocked[idx - 3] = true;
    if (r < 2) regionUnlocked[idx + 3] = true;
  }
  function timeForRegion(i) { return 100000 + Math.floor(i / 3) * 20000; }
  function nextRegion(cur) {
    for (var i = cur + 1; i < 9; i++) if (regionUnlocked[i] && !regionCleared[i]) return i;
    for (var j = 0; j < cur; j++) if (regionUnlocked[j] && !regionCleared[j]) return j;
    return -1;
  }

  /* ---------------- 自然地形：山河函数（沿用原版） ---------------- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
  function h2(x, y, s) { return hash(s + '|' + x + '|' + y); }
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
    var top = a + (b - a) * u, bot = c + (d - c) * u; return top + (bot - top) * v;
  }
  function fbm(x, y, s, o) { var sum = 0, amp = 0.5, f = 1, tot = 0; for (var i = 0; i < (o || 4); i++) { sum += amp * vnoise(x * f, y * f, s + i); tot += amp; amp *= 0.5; f *= 2; } return sum / tot; }
  function elevAt(x, y) { return fbm(x / 210, y / 210, 'el', 4); }
  function moistAt(x, y) { return fbm(x / 165, y / 165, 'mo', 4); }
  function forestMask(x, y) { return moistAt(x, y) * 0.82 + (1 - elevAt(x, y)) * 0.18; }
  function ridgeY(x) { return H * 0.30 + Math.sin(x / 175) * 110 + (fbm(x / 210, 5, 'rg', 3) - 0.5) * 150; }
  function mountainMask(x, y) { var e = elevAt(x, y), dy = Math.abs(y - ridgeY(x)); return Math.max(e, e * 0.6 + Math.max(0, 1 - dy / 115) * 0.55); }
  function buildRivers() {
    rivers = [];
    var p = [];
    for (var y = 70; y < H - 50; y += 26) { var x = W * 0.40 + Math.sin(y / 135) * 95 + (fbm(y / 175, 9, 'rv', 3) - 0.5) * 130; p.push([Math.max(50, Math.min(W - 50, x)), y]); }
    rivers.push(p);
    var q = [];
    for (var x2 = 22; x2 < W - 30; x2 += 28) { var y2 = H * 0.66 + Math.sin(x2 / 125) * 55 + (fbm(x2 / 160, 13, 'rv', 3) - 0.5) * 90; q.push([x2, Math.max(100, Math.min(H - 70, y2))]); }
    rivers.push(q);
    fords = [rivers[0][5], rivers[0][10], rivers[0][15], rivers[0][20], rivers[0][25], rivers[1][6], rivers[1][12], rivers[1][18]].filter(Boolean);
    passes = [[W * 0.18, ridgeY(W * 0.18)], [W * 0.46, ridgeY(W * 0.46)], [W * 0.71, ridgeY(W * 0.71)], [W * 0.88, ridgeY(W * 0.88)]];
  }
  function segInt(a, b, c, d) {
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
    var den = rx * sy - ry * sx; if (Math.abs(den) < 1e-6) return null;
    var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null; return [a[0] + rx * t, a[1] + ry * t];
  }
  function riverCross(a, b) {
    for (var k = 0; k < rivers.length; k++) { var r = rivers[k]; for (var i = 0; i < r.length - 1; i++) { var p = segInt(a, b, r[i], r[i + 1]); if (p) return p; } } return null;
  }
  function near(pt, list, d) { for (var i = 0; i < list.length; i++) { var q = list[i], dx = pt[0] - q[0], dy = pt[1] - q[1]; if (dx * dx + dy * dy < d * d) return true; } return false; }
  function densityAt(x, y) {
    var m = forestMask(x, y), e = elevAt(x, y);
    return 0.50 + (m > 0.54 ? 1.20 : 0) + (e > 0.58 ? 1.05 : 0) + hash('d' + Math.floor(x / 70) + ',' + Math.floor(y / 70)) * 0.35;
  }
  function terrainAt(x, y) {
    var nr = false;
    for (var k = 0; k < rivers.length && !nr; k++) { var r = rivers[k]; for (var i = 0; i < r.length; i++) { var dx = x - r[i][0], dy = y - r[i][1]; if (dx * dx + dy * dy < 18 * 18) { nr = true; break; } } }
    if (nr) return near([x, y], fords, 42) ? 'dukou' : 'lingmai';
    if (mountainMask(x, y) > 0.61) return near([x, y], passes, 46) ? 'guanai' : 'shanling';
    if (forestMask(x, y) > 0.55) return 'mijing';
    var h = hash('v' + Math.floor(x / 88) + ',' + Math.floor(y / 88));
    if (h > 0.87) return 'lingmai'; if (h > 0.80) return 'dongfu'; if (h > 0.775) return 'chuansong';
    return 'lingtian';
  }

  /* ---------------- 几何（沿用原版：曲线边 + Voronoi + Lloyd） ---------------- */
  function pairKey(a, b) {
    var p1 = [Math.round(a[0] * 2) / 2, Math.round(a[1] * 2) / 2], p2 = [Math.round(b[0] * 2) / 2, Math.round(b[1] * 2) / 2];
    var f = (p1[0] < p2[0] || (p1[0] === p2[0] && p1[1] <= p2[1])) ? p1 : p2;
    var s = (f === p1) ? p2 : p1; return f[0] + ',' + f[1] + '|' + s[0] + ',' + s[1];
  }
  function canonical(a, b) { return (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1])); }
  function edgeCurve(a, b) {
    var key = pairKey(a, b); if (edgeCache[key]) return edgeCache[key];
    var p1 = a, p2 = b; if (!canonical(a, b)) { p1 = b; p2 = a; }
    var dx = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    var N = Math.max(5, Math.round(len / 13)), pts = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, env = Math.sin(t * Math.PI), px = p1[0] + dx * t, py = p1[1] + dy * t;
      var h = (hash(key + '|' + i) - 0.5) * 2, w = Math.sin(t * Math.PI * 3 + hash(key) * 6.28) * 0.42;
      var m = forestMask(px, py), e = elevAt(px, py), amp = cfg.curve * (0.55 + m * 0.7 + e * 0.55);
      var eL = elevAt(px + 9, py), eR = elevAt(px - 9, py), grade = (eL - eR) * 14;
      var rp = riverCross([px - nx * 22, py - ny * 22], [px + nx * 22, py + ny * 22]);
      if (rp) grade += ((rp[0] - px) * nx + (rp[1] - py) * ny) * 0.55;
      var n = (h * 0.55 + w * 0.30) * amp * env + grade * env * 1.8, lim = Math.min(16, len * 0.18);
      n = Math.max(-lim, Math.min(lim, n)); pts.push([px + nx * n, py + ny * n]);
    }
    edgeCache[key] = pts; return pts;
  }
  function clipPoly(poly, mx, my, nx, ny) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length];
      var da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny, ia = da <= 0, ib = db <= 0;
      if (ia) out.push(a);
      if (ia !== ib) { var t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  function voronoiOf(sites, i, bounds) {
    var poly = bounds.slice(), p = sites[i];
    for (var j = 0; j < sites.length; j++) { if (j === i) continue; var q = sites[j]; poly = clipPoly(poly, (p.x + q.x) / 2, (p.y + q.y) / 2, q.x - p.x, q.y - p.y); if (poly.length < 3) break; }
    return poly;
  }
  function centroid(poly) {
    var a = 0, x = 0, y = 0;
    for (var i = 0; i < poly.length; i++) { var p = poly[i], q = poly[(i + 1) % poly.length], cr = p[0] * q[1] - q[0] * p[1]; a += cr; x += (p[0] + q[0]) * cr; y += (p[1] + q[1]) * cr; }
    if (Math.abs(a) < 1e-6) return poly[0].slice(); a *= 3; return [x / a, y / a];
  }
  function buildCurves(cell) {
    cell.curves = []; var poly = cell.poly;
    for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length], e = edgeCurve(a, b); cell.curves.push(canonical(a, b) ? e : e.slice().reverse()); }
  }
  function pathCell(c, cell) {
    c.beginPath(); var first = true;
    cell.curves.forEach(function (e) { for (var i = 0; i < e.length; i++) { if (first) { c.moveTo(e[i][0], e[i][1]); first = false; } else c.lineTo(e[i][0], e[i][1]); } });
    c.closePath();
  }
  function inPoly(pt, poly) {
    var x = pt[0], y = pt[1], ins = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
    }
    return ins;
  }
  function adjG(i, j) {
    var a = allCells[i].poly, b = allCells[j].poly;
    for (var p = 0; p < a.length; p++) for (var q = 0; q < b.length; q++) { var dx = a[p][0] - b[q][0], dy = a[p][1] - b[q][1]; if (dx * dx + dy * dy < 40) return true; }
    return false;
  }
  function passable(i, j) { return !blocked[Math.min(i, j) + '|' + Math.max(i, j)]; }
  function canLink(a, b) { var A = cells[a], B = cells[b]; return !!(A && B && A.nbrs && A.nbrs.indexOf(B.gi) >= 0); }
  function power(cell) { return cell.troops * REALMS[cell.realm].m; }

  /* ---------------- 世界生成（沿用原版算法 + 种子化随机） ---------------- */
  function buildWorld() {
    srand(seedFor('world'));
    edgeCache = {}; allCells = []; regions = []; blocked = {}; buildRivers();
    var bounds = [[8, PADT], [W - 8, PADT], [W - 8, H - 58], [8, H - 58]], sites = [];
    for (var rr = 0; rr < 3; rr++) for (var cc = 0; cc < 3; cc++) {
      var x0 = cc * W / 3 - 26, x1 = (cc + 1) * W / 3 + 26, y0 = PADT + rr * (H - PADT - 58) / 3 - 26, y1 = PADT + (rr + 1) * (H - PADT - 58) / 3 + 26, cand = [];
      for (var y = Math.max(PADT + 8, y0); y < Math.min(H - 62, y1); y += 17) for (var x = Math.max(12, x0); x < Math.min(W - 12, x1); x += 17) {
        var px = x + (rnd() - 0.5) * 13, py = y + (rnd() - 0.5) * 13;
        cand.push({ x: px, y: py, key: -Math.log(rnd() + 0.0001) / densityAt(px, py) });
      }
      cand.sort(function (a, b) { return a.key - b.key; }); sites = sites.concat(cand.slice(0, 16));
    }
    for (var it = 0; it < 2; it++) sites = sites.map(function (s, i) {
      var ctr = centroid(voronoiOf(sites, i, bounds));
      return { x: s.x + (ctr[0] - s.x) * 0.68, y: s.y + (ctr[1] - s.y) * 0.68, key: s.key };
    });
    for (var i = 0; i < sites.length; i++) {
      var poly = voronoiOf(sites, i, bounds), ctr = centroid(poly), tp = terrainAt(ctr[0], ctr[1]);
      var cell = { poly: poly, ctr: ctr, gi: i, region: 0, idx: i, owner: 0, type: tp, troops: 0, realm: 0, exp: 0, bank: 0, pop: 0 };
      buildCurves(cell); allCells.push(cell);
    }
    for (var r = 0; r < 9; r++) regions.push({ idx: r, r: Math.floor(r / 3), c: r % 3, name: REGION_NAMES[r], ids: [], enemies: 1 + Math.floor(r / 3), cx: 0, cy: 0 });
    allCells.forEach(function (cell) {
      var rr2 = Math.max(0, Math.min(2, Math.floor((cell.ctr[1] - PADT) / (H - PADT - 58) * 3)));
      var cc2 = Math.max(0, Math.min(2, Math.floor(cell.ctr[0] / W * 3)));
      var idx = rr2 * 3 + cc2; cell.region = idx; regions[idx].ids.push(cell.gi);
    });
    regions.forEach(function (reg) {
      var sx = 0, sy = 0, bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
      reg.ids.forEach(function (gi) {
        var c = allCells[gi]; sx += c.ctr[0]; sy += c.ctr[1];
        for (var k = 0; k < c.curves.length; k++) for (var q = 0; q < c.curves[k].length; q++) {
          var p = c.curves[k][q]; if (p[0] < bx0) bx0 = p[0]; if (p[0] > bx1) bx1 = p[0]; if (p[1] < by0) by0 = p[1]; if (p[1] > by1) by1 = p[1];
        }
      });
      reg.cx = sx / reg.ids.length; reg.cy = sy / reg.ids.length;
      reg.bx0 = bx0; reg.bx1 = bx1; reg.by0 = by0; reg.by1 = by1;
    });
    allCells.forEach(function (a, i2) {
      for (var j = i2 + 1; j < allCells.length; j++) if (adjG(i2, j)) {
        var b = allCells[j], cross = riverCross(a.ctr, b.ctr);
        if (cross && !near(cross, fords, 34)) { blocked[i2 + '|' + j] = true; continue; }
        if (a.type === 'shanling' && b.type === 'shanling' && !near([(a.ctr[0] + b.ctr[0]) / 2, (a.ctr[1] + b.ctr[1]) / 2], passes, 52)) blocked[i2 + '|' + j] = true;
      }
    });
    allCells.forEach(function (ce) {
      var bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
      for (var k = 0; k < ce.curves.length; k++) for (var q = 0; q < ce.curves[k].length; q++) {
        var p = ce.curves[k][q]; if (p[0] < bx0) bx0 = p[0]; if (p[0] > bx1) bx1 = p[0]; if (p[1] < by0) by0 = p[1]; if (p[1] > by1) by1 = p[1];
      }
      ce.bx0 = bx0; ce.bx1 = bx1; ce.by0 = by0; ce.by1 = by1; ce.w = bx1 - bx0; ce.h = by1 - by0;
      /* 可通行邻接（含跨区） */
      var nb = [];
      for (var j = 0; j < allCells.length; j++) if (j !== ce.gi && adjG(ce.gi, j) && passable(ce.gi, j)) nb.push(j);
      ce.nbrs = nb;
      ce.owner = 0; ce.troops = 0; ce.realm = 0; ce.exp = 0; ce.bank = 0; ce.pop = 0;
    });
    built = true;
  }

  /* ---------------- 纹理 / 地形层 / 纸底 / 静态合成（沿用原版画法 + RS 清晰度） ---------------- */
  function buildTex() {
    srand(seedFor('tex'));
    TERRAIN_KEYS.forEach(function (k) {
      var c2 = document.createElement('canvas'); c2.width = 120; c2.height = 120;
      var c = c2.getContext('2d'), x, y, i; c.globalAlpha = 0.5;
      if (k === 'lingtian') { c.strokeStyle = '#7c9166'; c.lineWidth = 1.6; for (i = 0; i < 26; i++) { x = rnd() * 120; y = rnd() * 120; c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x + (rnd() - 0.5) * 5, y - 4); c.stroke(); } }
      else if (k === 'mijing') { c.fillStyle = '#4c7044'; for (i = 0; i < 15; i++) { x = rnd() * 120; y = rnd() * 120; c.beginPath(); c.moveTo(x, y + 7); c.lineTo(x - 4, y - 4); c.lineTo(x + 4, y - 4); c.closePath(); c.fill(); } }
      else if (k === 'shanling') { c.strokeStyle = '#7d6a52'; c.lineWidth = 2; for (i = 0; i < 9; i++) { x = rnd() * 120; y = rnd() * 120; c.beginPath(); c.moveTo(x - 10, y + 8); c.lineTo(x, y - 10); c.lineTo(x + 10, y + 8); c.stroke(); } }
      else if (k === 'guanai') { c.strokeStyle = '#8a6a48'; c.lineWidth = 3; for (i = 0; i < 3; i++) { x = 20 + i * 38; c.strokeRect(x, 42, 32, 36); } }
      else if (k === 'dukou') { c.strokeStyle = '#4e7fa0'; c.lineWidth = 2; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(8, 20 + i * 24); c.quadraticCurveTo(60, 34 + i * 24, 112, 20 + i * 24); c.stroke(); } }
      else if (k === 'lingmai') { c.strokeStyle = '#c9a227'; c.lineWidth = 2.4; for (i = 0; i < 7; i++) { x = rnd() * 120; y = rnd() * 120; c.beginPath(); c.moveTo(x - 8, y + 8); c.lineTo(x, y - 6); c.lineTo(x + 8, y + 8); c.stroke(); } }
      else if (k === 'dongfu') { c.fillStyle = '#9a8870'; for (y = 0; y < 120; y += 15) for (x = (y / 15 % 2) * 10; x < 120; x += 20) c.fillRect(x, y, 17, 12); }
      else if (k === 'chuansong') { c.strokeStyle = '#8a7a9c'; c.lineWidth = 2; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(60, 60, 14 + i * 13, 0, 6.283); c.stroke(); } }
      tex[k] = c2;
    });
  }
  function buildPaper() {
    paper = document.createElement('canvas'); paper.width = W; paper.height = H;
    var c = paper.getContext('2d');
    var g = c.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, H * 0.8);
    g.addColorStop(0, '#efe9d6'); g.addColorStop(0.5, '#e4dbc2'); g.addColorStop(1, '#cbbfa2');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var img = c.getImageData(0, 0, W, H), d = img.data;
    for (var i = 0; i < d.length; i += 4) { var n = (rnd() - 0.5) * 16; d[i] += n; d[i + 1] += n * 0.9; d[i + 2] += n * 0.75; }
    c.putImageData(img, 0, 0);
    var vg = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.8);
    vg.addColorStop(0, 'rgba(70,60,45,0)'); vg.addColorStop(1, 'rgba(70,60,45,.26)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }
  function buildStaticLayers() {
    var RS = clamp((cssW * DPR) / W, 1, 2);
    srand(seedFor('terrain'));
    terrainLayer = document.createElement('canvas');
    terrainLayer.width = Math.round(W * RS); terrainLayer.height = Math.round(H * RS);
    var c = terrainLayer.getContext('2d');
    c.setTransform(RS, 0, 0, RS, 0, 0);
    for (var y = 36; y < H; y += 13) for (var x = 12; x < W; x += 13) {
      var jx = x + (rnd() - 0.5) * 15, jy = y + (rnd() - 0.5) * 15, m = forestMask(jx, jy), e = elevAt(jx, jy);
      var rx = 11 + rnd() * 11, ry = 9 + rnd() * 9;
      if (m > 0.54 && e < 0.64) { var a = Math.min(0.44, (m - 0.54) * 2.3); c.fillStyle = 'rgba(70,104,64,' + a.toFixed(2) + ')'; c.beginPath(); c.ellipse(jx, jy, rx, ry, rnd() * 3, 0, 6.283); c.fill(); }
      if (e > 0.56) { var a2 = Math.min(0.48, (e - 0.56) * 3.2); c.fillStyle = 'rgba(112,92,66,' + a2.toFixed(2) + ')'; c.beginPath(); c.ellipse(jx, jy, rx * 1.15, ry * 1.1, rnd() * 3, 0, 6.283); c.fill(); }
    }
    c.fillStyle = 'rgba(44,72,42,.55)';
    for (var i = 0; i < 1100; i++) { var tx = rnd() * W, ty = rnd() * H; if (forestMask(tx, ty) > 0.57 && elevAt(tx, ty) < 0.62) { c.beginPath(); c.arc(tx, ty, 2.1, 0, 6.283); c.fill(); } }
    c.strokeStyle = 'rgba(94,72,48,.30)'; c.lineWidth = 1.4;
    for (var x3 = 20; x3 < W; x3 += 8) { var ry2 = ridgeY(x3); c.beginPath(); c.moveTo(x3, ry2 - 30); c.lineTo(x3 + 6, ry2 + 30); c.stroke(); }
    rivers.forEach(function (r) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      function stroke() { c.beginPath(); c.moveTo(r[0][0], r[0][1]); for (var i2 = 1; i2 < r.length; i2++) c.lineTo(r[i2][0], r[i2][1]); c.stroke(); }
      c.strokeStyle = 'rgba(66,94,116,.30)'; c.lineWidth = 30; stroke();
      c.strokeStyle = 'rgba(92,137,171,.62)'; c.lineWidth = 16; stroke();
      c.strokeStyle = 'rgba(206,228,236,.48)'; c.lineWidth = 4; stroke();
    });
    fords.forEach(function (p) { c.fillStyle = 'rgba(246,222,166,.85)'; c.beginPath(); c.arc(p[0], p[1], 5.5, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(90,70,40,.55)'; c.lineWidth = 1.5; c.stroke(); });
    passes.forEach(function (p) { c.strokeStyle = 'rgba(246,222,166,.85)'; c.lineWidth = 2.4; c.beginPath(); c.arc(p[0], p[1], 9, 0, 6.283); c.stroke(); });

    staticLayer = document.createElement('canvas');
    staticLayer.width = Math.round(W * RS); staticLayer.height = Math.round(H * RS);
    var s = staticLayer.getContext('2d');
    s.setTransform(RS, 0, 0, RS, 0, 0);
    s.drawImage(paper, 0, 0, W, H);
    s.drawImage(terrainLayer, 0, 0, W, H);
    allCells.forEach(function (cell) {
      var t = tex[cell.type]; if (!t) return;
      s.save(); pathCell(s, cell); s.clip(); s.fillStyle = s.createPattern(t, 'repeat'); s.fillRect(cell.bx0 - 4, cell.by0 - 4, cell.w + 8, cell.h + 8); s.restore();
    });
    s.globalAlpha = 0.14; s.drawImage(terrainLayer, 0, 0, W, H); s.globalAlpha = 1;
    allCells.forEach(function (cell) {
      pathCell(s, cell);
      s.strokeStyle = 'rgba(47,42,36,.25)'; s.lineWidth = 5; s.stroke();
      s.strokeStyle = 'rgba(70,58,42,.45)'; s.lineWidth = 1.4; s.stroke();
    });
  }

  /* ---------------- 世界重建时迁移战局（换屏比例 / 旋转 / 全屏） ---------------- */
  function switchWorldH(nh) {
    var snap = null;
    if ((VIEW === 'battle' || VIEW === 'grand') && cells.length) {
      snap = {
        list: cells.map(function (c, idx) { return { gi: c.gi, ctr: [c.ctr[0], c.ctr[1]], owner: c.owner, troops: c.troops, realm: c.realm, exp: c.exp, bank: c.bank, pop: c.pop, idx: idx }; }),
        timeLeft: timeLeft, elapsed: elapsed, limitMs: limitMs,
        moving: moving.map(function (g) {
          var a = cellIdx[g.fromGi], b = cellIdx[g.toGi];
          return { fromCtr: (a != null && cells[a]) ? [cells[a].ctr[0], cells[a].ctr[1]] : null, toCtr: (b != null && cells[b]) ? [cells[b].ctr[0], cells[b].ctr[1]] : null, count: g.count, owner: g.owner, realm: g.realm, progress: g.progress };
        }),
        selCtr: (sel >= 0 && cells[sel]) ? [cells[sel].ctr[0], cells[sel].ctr[1]] : null
      };
    }
    H = nh;
    buildPaper(); buildWorld(); buildStaticLayers();
    if (snap) {
      /* 新布局按「就近归属」迁移旧战局：玩家据点优先落位，确保不因换屏丢城 */
      var targets = (VIEW === 'grand') ? allCells.slice() : regions[curRegion].ids.map(function (i) { return allCells[i]; });
      var used = {}, i, k;
      var order = snap.list.slice().sort(function (a, b) { var pa = (a.owner === 1 ? 2 : (a.owner ? 1 : 0)), pb = (b.owner === 1 ? 2 : (b.owner ? 1 : 0)); return pb - pa || a.idx - b.idx; });
      order.forEach(function (s) {
        var best = null, bd = 1e18;
        for (var j = 0; j < targets.length; j++) {
          var t = targets[j]; if (used[t.gi]) continue;
          var dx = t.ctr[0] - s.ctr[0], dy = t.ctr[1] - s.ctr[1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = t; }
        }
        if (!best) return; used[best.gi] = 1;
        best.owner = s.owner; best.troops = s.troops; best.realm = s.realm; best.exp = s.exp; best.bank = s.bank; best.pop = s.pop;
      });
      cells = targets; reindexCells();
      timeLeft = snap.timeLeft; elapsed = snap.elapsed; limitMs = snap.limitMs;
      function nearIdx(ctr) { var bi = -1, bdist = 1e18; for (var j2 = 0; j2 < cells.length; j2++) { var dx3 = cells[j2].ctr[0] - ctr[0], dy3 = cells[j2].ctr[1] - ctr[1], dd = dx3 * dx3 + dy3 * dy3; if (dd < bdist) { bdist = dd; bi = j2; } } return bi; }
      moving = [];
      snap.moving.forEach(function (g) {
        if (!g.fromCtr || !g.toCtr) return;
        var fi = nearIdx(g.fromCtr), ti = nearIdx(g.toCtr); if (fi < 0 || ti < 0 || fi === ti) return;
        moving.push({ fromGi: cells[fi].gi, toGi: cells[ti].gi, count: g.count, owner: g.owner, realm: g.realm, progress: g.progress });
      });
      sel = snap.selCtr ? nearIdx(snap.selCtr) : -1;
      drag = false; dragTo = -1; panning = false; pinch = null; tapDown = null; barUI('');
      /* 视口变化后重新取景 */
      camTween = null;
      if (VIEW === 'battle') fitRegionCam(curRegion, true);
      else { cam.x = W / 2; cam.y = H / 2; cam.z = 1; }
    } else {
      cells = []; reindexCells(); sel = -1;
    }
    clampCam();
  }

  /* ---------------- 画布尺寸 / 视口适配 ---------------- */
  function measureBasic() {
    var r = frameEl.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return false;
    cssW = r.width; cssH = r.height;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var bw = Math.round(cssW * dpr), bh = Math.round(cssH * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    DPR = dpr;
    return true;
  }
  function computeH() {
    var nh = Math.round((W * cssH / cssW) / 4) * 4;
    return clamp(nh, 1180, 1680);
  }
  function refreshSafe() {
    try {
      var cs = getComputedStyle(safeEl);
      safe.t = parseFloat(cs.paddingTop) || 0; safe.r = parseFloat(cs.paddingRight) || 0;
      safe.b = parseFloat(cs.paddingBottom) || 0; safe.l = parseFloat(cs.paddingLeft) || 0;
    } catch (e) {}
  }
  function isFs() {
    var f = window.Arcade && Arcade.fullscreen;
    if (f && f.isFull) { try { return !!f.isFull(); } catch (e) {} }
    return !!(document.fullscreenElement || (document.body && document.body.classList.contains('fs-active')));
  }
  function enterFs() {
    var f = window.Arcade && Arcade.fullscreen;
    if (f && f.enter) { try { f.enter(); return; } catch (e) {} }
    if (document.body) document.body.classList.add('fs-active');
  }
  function topInset() {
    if (isFs()) {
      var a = document.getElementById('fs-appbar');
      if (a) { var r = a.getBoundingClientRect(); if (r.height > 1) return r.bottom + 6; }
      return safe.t + 6;
    }
    return 8;
  }
  function bottomInset() { return (isFs() ? safe.b : 0) + 10; }
  function leftInset() { return (isFs() ? safe.l : 0) + 10; }
  function rightInset() { return (isFs() ? safe.r : 0) + 10; }

  var resizeTimer = 0;
  function scheduleResize() { clearTimeout(resizeTimer); resizeTimer = setTimeout(onViewportChange, 90); }
  function onViewportChange() {
    refreshSafe();
    if (!measureBasic()) { setTimeout(onViewportChange, 140); return; }
    var nh = computeH();
    if (nh !== H || !built) switchWorldH(nh);
    clampCam();
  }

  /* ---------------- 战斗开始 / 结束 ---------------- */
  function reindexCells() { cellIdx = {}; for (var i = 0; i < cells.length; i++) cellIdx[cells[i].gi] = i; }
  function resetBattleState() {
    gameOver = false; paused = false; result = null; moving = []; particles = []; floaters = []; flashes = {};
    sel = -1; drag = false; dragTo = -1; panning = false; panLast = null; pinch = null; lastTap = null;
    aiAcc = {}; elapsed = 0; barUI('');
    if (window.Arcade && Arcade.ui && Arcade.ui.setGamePhase) { try { Arcade.ui.setGamePhase('playing'); } catch (e) {} }
  }
  function clampTarget(x, y, z) {
    var hw = W / (2 * z), hh = H / (2 * z);
    x = hw * 2 >= W ? W / 2 : clamp(x, hw, W - hw);
    y = hh * 2 >= H ? H / 2 : clamp(y, hh, H - hh);
    return [x, y, z];
  }
  function fitRegionCam(idx, instant) {
    var r = regions[idx];
    var bw = Math.max(60, r.bx1 - r.bx0), bh2 = Math.max(60, r.by1 - r.by0);
    var z = clamp(Math.min((W * 0.94) / bw, (H * 0.88) / bh2), 1.5, 2.7);
    var t = clampTarget((r.bx0 + r.bx1) / 2, (r.by0 + r.by1) / 2, z);
    if (instant) { camTween = null; cam.x = t[0]; cam.y = t[1]; cam.z = z; clampCam(); }
    else tweenCam(t[0], t[1], z, 320);
  }
  function tweenCam(x, y, z, dur) {
    var t = clampTarget(x, y, z);
    camTween = { x0: cam.x, y0: cam.y, z0: cam.z, x1: t[0], y1: t[1], z1: t[2], t0: performance.now(), dur: dur || 280 };
  }
  function updateCamTween() {
    if (!camTween) return;
    var t = clamp((performance.now() - camTween.t0) / camTween.dur, 0, 1);
    var e = 1 - Math.pow(1 - t, 3);
    cam.x = lerp(camTween.x0, camTween.x1, e); cam.y = lerp(camTween.y0, camTween.y1, e); cam.z = lerp(camTween.z0, camTween.z1, e);
    if (t >= 1) camTween = null;
    clampCam();
  }
  function clampCam() {
    cam.z = clamp(cam.z, 1, ZMAX);
    var hw = W / (2 * cam.z), hh = H / (2 * cam.z);
    cam.x = hw * 2 >= W ? W / 2 : clamp(cam.x, hw, W - hw);
    cam.y = hh * 2 >= H ? H / 2 : clamp(cam.y, hh, H - hh);
  }

  function maybeEnterFs() {
    try {
      var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
      var fs = window.Arcade && Arcade.fullscreen;
      if (coarse && fs && fs.enter && !(fs.isFull && fs.isFull())) setTimeout(function () { enterFs(); }, 60);
    } catch (e) {}
  }
  function startBattle(regionIdx) {
    resetBattleState();
    curRegion = regionIdx; VIEW = 'battle';
    cells = regions[regionIdx].ids.map(function (i) { return allCells[i]; });
    reindexCells();
    cells.forEach(function (c) { c.owner = 0; c.troops = 2 + Math.floor(Math.random() * 5); c.realm = 0; c.exp = 0; c.bank = 0; c.pop = 0; });
    var st = ROLE === 'xianzi' ? { t: 18, r: 2 } : { t: 26, r: 1 };
    [0, 1, 2].forEach(function (i) { var c = cells[i]; if (c) { c.owner = 1; c.troops = st.t; c.realm = st.r; } });
    var L = cells.length - 1, nEnemies = regions[regionIdx].enemies;
    function setE(idx, owner, troops) { var c = cells[idx]; if (!c || c.owner === 1) return; c.owner = owner; c.troops = troops; c.realm = 1; }
    setE(L, 2, ROLE === 'xianzi' ? 20 : 18);
    if (nEnemies >= 2) setE(L - 1, 3, 18);
    if (nEnemies >= 3) setE(Math.max(3, Math.floor(L / 2)), 4, 16);
    if (nEnemies >= 4) setE(Math.max(3, Math.floor(L / 3)), 5, 16);
    limitMs = timeForRegion(regionIdx); timeLeft = limitMs;
    fitRegionCam(regionIdx, false);
    tip(S('battleStart'));
    maybeEnterFs();
  }
  function startGrand() {
    resetBattleState();
    curRegion = 0; VIEW = 'grand';
    cells = allCells.slice(); reindexCells();
    cells.forEach(function (c) { c.owner = 0; c.troops = 2 + Math.floor(Math.random() * 5); c.realm = 0; c.exp = 0; c.bank = 0; c.pop = 0; });
    var st = ROLE === 'xianzi' ? { t: 18, r: 2 } : { t: 26, r: 1 };
    var own = regions[0].ids.slice(0, 3);
    own.forEach(function (gi, i) { var c = allCells[gi]; c.owner = 1; c.troops = Math.max(8, st.t - i * 3); c.realm = st.r; });
    var n = allCells.length, step = Math.floor(n / 6);
    for (var f = 2; f <= 6; f++) {
      var base = (f - 2) * step + Math.floor(step / 2);
      for (var k = 0; k < 3; k++) { var c2 = allCells[(base + k * 11) % n]; if (!c2.owner) { c2.owner = f; c2.troops = 18 + Math.floor(Math.random() * 8); c2.realm = 1; } }
    }
    limitMs = 300000; timeLeft = limitMs;
    var p0 = allCells[own[0]];
    tweenCam(p0.ctr[0] + 30, p0.ctr[1] + 20, 1.9, 360);
    tip(S('grandStart'));
    maybeEnterFs();
  }
  function goWorld() {
    VIEW = 'world'; gameOver = false; paused = false; result = null; moving = []; particles = []; floaters = []; flashes = {};
    sel = -1; drag = false; dragTo = -1; panning = false; pinch = null; barUI(''); camTween = null;
    if (window.Arcade && Arcade.ui && Arcade.ui.setGamePhase) { try { Arcade.ui.setGamePhase('playing'); } catch (e) {} }
  }
  function endBattle(kind) {
    if (gameOver) return;
    gameOver = true; drag = false; dragTo = -1; panning = false; pinch = null; sel = -1; barUI('');
    clearTimeout(tipTimer); if (tipEl) { tipEl.className = 'lingmai-tip'; tipEl.textContent = ''; }
    var sec = Math.max(1, Math.round(elapsed / 1000));
    result = { kind: kind, region: curRegion, grand: VIEW === 'grand', time: elapsed, sec: sec };
    if (kind === 'win') {
      sfx('win'); haptic([18, 40, 24]);
      if (VIEW === 'battle') {
        regionCleared[curRegion] = true; unlockNeighbors(curRegion);
        if (!progress.best[curRegion] || sec < progress.best[curRegion]) progress.best[curRegion] = sec;
        saveProgress();
      } else {
        if (!progress.best.grand || sec < progress.best.grand) progress.best.grand = sec;
        saveProgress();
      }
      if (window.Arcade && Arcade.shell && Arcade.shell.submitScore) { try { Arcade.shell.submitScore(sec); } catch (e) {} }
    } else {
      sfx('lose'); haptic(30);
    }
    if (window.Arcade && Arcade.ui && Arcade.ui.setGamePhase) { try { Arcade.ui.setGamePhase('result'); } catch (e) {} }
  }
  function resultActions() {
    if (!result) return [];
    var acts = [];
    if (result.kind === 'win') {
      if (result.grand) {
        acts.push({ id: 'world', label: S('backMap'), primary: true });
        acts.push({ id: 'retry', label: S('retry') });
      } else {
        var nx = nextRegion(result.region);
        if (nx >= 0) acts.push({ id: 'next', label: S('nextRegion'), primary: true });
        if (progressCount() >= 9) acts.push({ id: 'grand', label: S('startGrand'), primary: nx < 0 });
        acts.push({ id: 'world', label: S('backMap'), primary: nx < 0 && progressCount() < 9 });
        acts.push({ id: 'retry', label: S('retryRegion') });
      }
    } else {
      acts.push({ id: 'retry', label: S('retryRegion'), primary: true });
      acts.push({ id: 'world', label: S('backMap') });
    }
    return acts;
  }
  function onResultAction(id) {
    sfx('select'); haptic(8);
    if (window.Arcade && Arcade.ui && Arcade.ui.setGamePhase) { try { Arcade.ui.setGamePhase('playing'); } catch (e) {} }
    if (id === 'next') { var nx = nextRegion(result.region); if (nx >= 0) startBattle(nx); else goWorld(); }
    else if (id === 'grand') startGrand();
    else if (id === 'retry') { if (result.grand) startGrand(); else startBattle(result.region); }
    else goWorld();
  }
  function togglePause() {
    if (VIEW !== 'battle' && VIEW !== 'grand') return;
    if (gameOver) return;
    paused = !paused;
    if (paused) { drag = false; dragTo = -1; sel = -1; panning = false; pinch = null; barUI(''); }
    sfx('select'); haptic(6);
  }

  /* ---------------- 战斗规则 ---------------- */
  function send(fi, ti, n, o) {
    if (fi === ti || n < 1) return false;
    var src = cells[fi], dst = cells[ti]; if (!src || !dst) return false;
    n = Math.min(Math.floor(n), src.troops); if (n < 1) return false;
    src.troops -= n; src.pop = 1;
    moving.push({ fromGi: src.gi, toGi: dst.gi, count: n, owner: o, realm: src.realm, progress: 0 });
    return true;
  }
  function linkPreview(a, b) {
    var A = cells[a], B = cells[b], n = Math.floor(A.troops);
    if (B.owner === 1) return S('pvReinforce').replace('{n}', n);
    var def = Math.max(0, TERRAIN[B.type].d), eff = REALMS[A.realm].m * (1 - def * 0.35);
    var atk = n * eff, dfn = power(B);
    if (atk > dfn) return S('pvWin').replace('{n}', Math.max(1, Math.floor(n - Math.floor(n * dfn / atk * 0.6))));
    return S('pvLose').replace('{n}', Math.floor(dfn / eff) + 1);
  }
  function cellInfo(i) {
    var ce = cells[i], f = ce.owner ? FACTIONS[ce.owner - 1] : null;
    var nm = f ? f.n : S('neutralName');
    return nm + ' · ' + REALMS[ce.realm].n + ' · ' + TERRAIN[ce.type].n + ' · ' + S('troops') + ' ' + Math.floor(ce.troops) + (f ? ' · ' + S('power') + ' ' + Math.round(power(ce)) : '');
  }
  function aiEvery() { if (VIEW === 'grand') return 1900; return 2100 - Math.floor(curRegion / 3) * 280; }
  function aiTick(f, dt) {
    aiAcc[f] = (aiAcc[f] || 0) + dt;
    if (aiAcc[f] < aiEvery()) return;
    aiAcc[f] = 0; aiAct(f);
  }
  function aiAct(f) {
    var best = null;
    for (var i = 0; i < cells.length; i++) {
      var s = cells[i]; if (s.owner !== f || s.troops < 2) continue;
      var nb = s.nbrs;
      for (var k = 0; k < nb.length; k++) {
        var ti = cellIdx[nb[k]]; if (ti == null || ti === i) continue;
        var t = cells[ti]; if (t.owner === f) continue;
        var def = Math.max(0, TERRAIN[t.type].d);
        var atk = s.troops * REALMS[s.realm].m * (1 - def * 0.35), dfn = power(t);
        if (atk <= dfn * 1.02) continue;
        var gain = atk - dfn;
        var val = TERRAIN[t.type].p * 12 - def * 12 + (t.owner === 0 ? 14 : 8) + (t.owner === 1 ? 10 : 0) + Math.min(20, gain * 0.4);
        if (!best || val > best.val) best = { val: val, from: i, to: ti };
      }
    }
    if (best) send(best.from, best.to, cells[best.from].troops, f);
  }
  function pushFloat(ce, text, color) { floaters.push({ x: ce.ctr[0], y: ce.ctr[1] - 12, text: text, color: color, life: 1, vy: -0.55 }); }
  function burst(ce, color) {
    for (var i = 0; i < 8; i++) {
      var a = Math.random() * 6.283, sp = 0.5 + Math.random() * 1.1;
      particles.push({ x: ce.ctr[0], y: ce.ctr[1], r: 2.2, color: color, life: 1, vy: Math.sin(a) * sp, vx: Math.cos(a) * sp });
    }
  }
  function updateFx(dt) {
    var k = dt / 16.7, i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i]; p.life -= dt * 0.0014; p.x += (p.vx || 0) * k; p.y += p.vy * k;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (i = floaters.length - 1; i >= 0; i--) {
      var fl = floaters[i]; fl.life -= dt * 0.0011; fl.y += fl.vy * k;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
    for (var key in flashes) { flashes[key] -= dt / 620; if (flashes[key] <= 0) delete flashes[key]; }
  }
  function update(dt) {
    if (VIEW !== 'battle' && VIEW !== 'grand') return;
    updateCamTween();
    updateFx(dt);
    if (gameOver) return;
    if (paused) return;
    elapsed += dt; timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; endBattle('time'); return; }
    var i, ce;
    for (i = 0; i < cells.length; i++) {
      ce = cells[i];
      if (ce.pop > 0) ce.pop = Math.max(0, ce.pop - dt * 0.0036);
      if (!ce.owner) continue;
      var prod = TERRAIN[ce.type].p * (1 + ce.realm * 0.18);
      ce.bank += prod * dt / 900;
      while (ce.bank >= 1 && ce.troops < 99) {
        ce.bank -= 1; ce.troops++; ce.pop = 1;
        if (Math.random() < 0.25) particles.push({ x: ce.ctr[0] + (Math.random() - 0.5) * (ce.w || 30) * 0.5, y: ce.ctr[1] + (ce.h || 50) * 0.2, r: 2.2, color: FACTIONS[ce.owner - 1].light, life: 1, vy: -0.4 - Math.random() * 0.2 });
      }
      if (ce.troops >= 99) ce.bank = 0;
      ce.exp += dt / 26000 * (1 + TERRAIN[ce.type].p * 0.25 + (ROLE === 'xianzi' ? 0.25 : 0));
      if (ce.exp >= 1 && ce.realm < 4) {
        ce.exp = 0; ce.realm++; ce.pop = 1;
        if (ce.owner === 1) { tip(REALMS[ce.realm].n + ' ' + S('breakthrough')); sfx('break'); haptic(10); pushFloat(ce, S('breakthrough'), '#ffe9a8'); }
      }
      if (ce.realm >= 4) ce.exp = 1;
    }
    for (i = moving.length - 1; i >= 0; i--) {
      var g = moving[i], fromCell = allCells[g.fromGi];
      g.progress += dt * 0.00055 * (TERRAIN[fromCell.type].s || 1);
      if (g.progress < 1) continue;
      moving.splice(i, 1);
      var ti = cellIdx[g.toGi]; if (ti == null) continue;
      var cell = cells[ti], def = Math.max(0, TERRAIN[cell.type].d);
      var atk = g.count * REALMS[g.realm].m * (1 - def * 0.35), dfn = power(cell);
      if (cell.owner === g.owner) { cell.troops = Math.min(99, cell.troops + g.count); cell.pop = 1; continue; }
      if (atk > dfn) {
        var prev = cell.owner;
        cell.owner = g.owner; cell.troops = Math.max(1, g.count - Math.floor(g.count * dfn / atk * 0.6));
        cell.realm = Math.max(0, g.realm - 1); cell.exp = 0; cell.bank = 0; cell.pop = 1; flashes[cell.gi] = 1;
        burst(cell, FACTIONS[g.owner - 1].light);
        if (g.owner === 1) {
          pushFloat(cell, S('fxTake'), '#ffe9a8');
          if (lastTs - lastCaptureSfx > 260) { lastCaptureSfx = lastTs; sfx('capture'); haptic(18); }
        } else if (prev === 1) {
          pushFloat(cell, S('fxLost'), '#ff9a8a');
          sfx('lost'); haptic([10, 28, 10]);
          tip(FACTIONS[g.owner - 1].n + ' ' + S('lostCellTip'));
        }
      } else {
        cell.troops = Math.max(0, Math.floor(cell.troops - dfn * 0.35 / REALMS[cell.realm].m));
      }
    }
    var mine = 0, foe = 0;
    for (i = 0; i < cells.length; i++) { if (cells[i].owner === 1) mine++; else foe++; }
    if (mine && !foe) { endBattle('win'); return; }
    if (!mine) { endBattle('lose'); return; }
    for (var f = 2; f <= 6; f++) aiTick(f, dt);
  }

  /* ---------------- 音频（沿用原版程序化音色，新增失守音） ---------------- */
  var audio = { ctx: null, master: null, music: null, sfx: null, muted: false, timer: null, step: 0 };
  try { audio.muted = localStorage.getItem('lm_muted') === '1'; } catch (e) {}
  function audioReady() {
    if (audio.ctx) return true;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive && !navigator.userActivation.isActive) return false;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try {
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain(); audio.master.gain.value = audio.muted ? 0 : 0.9; audio.master.connect(audio.ctx.destination);
      audio.music = audio.ctx.createGain(); audio.music.gain.value = 0.15; audio.music.connect(audio.master);
      audio.sfx = audio.ctx.createGain(); audio.sfx.gain.value = 0.55; audio.sfx.connect(audio.master);
      startMusic(); return true;
    } catch (e) { audio.ctx = null; return false; }
  }
  function audioResume() {
    if (!audio.ctx) return;
    if (audio.ctx.state === 'suspended') audio.ctx.resume().then(startMusic).catch(function () {});
    else if (audio.ctx.state === 'running') startMusic();
  }
  function tone(freq, when, dur, vol, dest, type, cut) {
    if (!audio.ctx) return;
    try {
      var o = audio.ctx.createOscillator(), g = audio.ctx.createGain(), f = audio.ctx.createBiquadFilter();
      o.type = type || 'triangle'; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cut || 2200;
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(f); f.connect(g); g.connect(dest || audio.music); o.start(when); o.stop(when + dur + 0.04);
    } catch (e) {}
  }
  var SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  function startMusic() {
    if (audio.timer || !audio.ctx || audio.ctx.state !== 'running') return;
    var seq = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 5, 6, 4, 2, 1, 0];
    function tick() {
      if (!audio.ctx) return;
      if (document.visibilityState === 'hidden') return;
      var t = audio.ctx.currentTime + 0.06, n = seq[audio.step % seq.length];
      tone(SCALE[n], t, 1.1, 0.20, audio.music, 'triangle', 1800);
      if (audio.step % 4 === 0) tone(SCALE[n] / 2, t, 2.2, 0.09, audio.music, 'sine', 700);
      if (audio.step % 8 === 0) tone(SCALE[0] / 2, t, 4.5, 0.05, audio.music, 'sine', 420);
      audio.step++;
    }
    tick(); audio.timer = setInterval(tick, 620);
  }
  function whoosh(t) {
    if (!audio.ctx) return;
    try {
      var len = Math.floor(audio.ctx.sampleRate * 0.32), buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = audio.ctx.createBufferSource(); src.buffer = buf;
      var f = audio.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(520, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + 0.28); f.Q.value = 1.1;
      var g = audio.ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      src.connect(f); f.connect(g); g.connect(audio.sfx); src.start(t); src.stop(t + 0.32);
    } catch (e) {}
  }
  function sfx(name) {
    if (!audio.ctx || audio.muted || audio.ctx.state !== 'running') return;
    var t = audio.ctx.currentTime + 0.01, b = audio.sfx;
    if (name === 'select') tone(784, t, 0.22, 0.22, b, 'sine', 3200);
    else if (name === 'send') { whoosh(t); tone(523, t + 0.04, 0.38, 0.20, b, 'triangle', 2600); }
    else if (name === 'capture') [523, 659, 784].forEach(function (f, i) { tone(f, t + i * 0.06, 0.45, 0.20, b, 'sine', 3200); });
    else if (name === 'break') [392, 523, 659, 784].forEach(function (f, i) { tone(f, t + i * 0.07, 0.5, 0.18, b, 'triangle', 3600); });
    else if (name === 'win') [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.1, 0.7, 0.20, b, 'sine', 4200); });
    else if (name === 'lose') [392, 330, 262].forEach(function (f, i) { tone(f, t + i * 0.12, 0.6, 0.18, b, 'sine', 1200); });
    else if (name === 'lost') { tone(330, t, 0.22, 0.16, b, 'sawtooth', 900); tone(220, t + 0.14, 0.34, 0.14, b, 'sawtooth', 700); }
    else if (name === 'tick') tone(1046, t, 0.08, 0.10, b, 'square', 3000);
    else if (name === 'block') tone(196, t, 0.22, 0.16, b, 'sine', 600);
  }
  function toggleSound() {
    audio.muted = !audio.muted;
    try { localStorage.setItem('lm_muted', audio.muted ? '1' : '0'); } catch (e) {}
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.9;
    if (!audio.muted) { audioReady(); audioResume(); sfx('select'); }
    tip(S(audio.muted ? 'soundOff' : 'soundOn'));
  }
  function haptic(pattern) {
    try {
      var raw = localStorage.getItem('arcade_settings');
      if (raw) { var set = JSON.parse(raw); if (set && set.haptic === false) return; }
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
  }

  /* ---------------- DOM 提示 / 拖拽信息条 ---------------- */
  var tipTimer = 0;
  function tip(t) {
    if (!tipEl || !t) return;
    tipEl.textContent = t; tipEl.className = 'lingmai-tip on';
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { tipEl.className = 'lingmai-tip'; }, 2600);
  }
  function barUI(t) {
    if (!barEl) return;
    if (!t) { barEl.className = 'lingmai-bar'; barEl.textContent = ''; return; }
    barEl.textContent = t; barEl.className = 'lingmai-bar on';
  }

  /* ---------------- 触控 / 鼠标输入 ---------------- */
  function evtPos(e) {
    var r = cv.getBoundingClientRect();
    var t = (e.touches && e.touches.length) ? e.touches[0] : ((e.changedTouches && e.changedTouches.length) ? e.changedTouches[0] : e);
    return [t.clientX - r.left, t.clientY - r.top];
  }
  function s2w(x, y) { return [(x - cssW / 2) * (W / cssW) / cam.z + cam.x, (y - cssH / 2) * (H / cssH) / cam.z + cam.y]; }
  function w2s(wx, wy) {
    return [((wx - cam.x) * cam.z + W / 2) / W * cssW, ((wy - cam.y) * cam.z + H / 2) / H * cssH];
  }
  function inRect(x, y, r) {
    if (!r) return false;
    if (r.shape === 'circle') { var cx = r.x + r.w / 2, cy = r.y + r.h / 2; return Math.hypot(x - cx, y - cy) <= Math.max(r.w, r.h) / 2; }
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function hitUIAt(x, y) { for (var k in hitUI) { if (inRect(x, y, hitUI[k])) return k; } return ''; }
  function hitCell(wx, wy) {
    var p = [wx, wy];
    for (var i = 0; i < cells.length; i++) {
      var ce = cells[i];
      if (wx < ce.bx0 || wx > ce.bx1 || wy < ce.by0 || wy > ce.by1) continue;
      if (inPoly(p, ce.poly)) return i;
    }
    return -1;
  }
  function flashBtn(id) { pressFx.id = id; pressFx.t = performance.now(); }
  function zoomAt(z, cx, cy) {
    z = clamp(z, 1, ZMAX);
    if (Math.abs(z - cam.z) < 0.01) return;
    var lx = cx / cssW * W, ly = cy / cssH * H;
    var wx = (lx - W / 2) / cam.z + cam.x, wy = (ly - H / 2) / cam.z + cam.y;
    tweenCam(wx - (lx - W / 2) / z, wy - (ly - H / 2) / z, z, 220);
  }
  function resetZoom() {
    if (VIEW === 'battle') fitRegionCam(curRegion, false);
    else tweenCam(W / 2, H / 2, 1, 260);
  }
  function chooseRole(role) {
    ROLE = role; progress.role = role; saveProgress();
    sfx('select'); haptic(8);
    VIEW = 'world'; camTween = null;
    tip(S(role === 'xianzi' ? 'pickXianzi' : 'pickXiushi'));
  }
  function startPinch(e) {
    var r = cv.getBoundingClientRect();
    var a = e.touches[0], b = e.touches[1];
    var mx0 = (a.clientX + b.clientX) / 2 - r.left, my0 = (a.clientY + b.clientY) / 2 - r.top;
    var d = Math.max(24, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    var w = s2w(mx0, my0);
    pinch = { d0: d, z0: cam.z, wx: w[0], wy: w[1] };
    camTween = null;
  }
  function pinchMove(e) {
    if (!pinch) return;
    var r = cv.getBoundingClientRect();
    var a = e.touches[0], b = e.touches[1];
    var mx0 = (a.clientX + b.clientX) / 2 - r.left, my0 = (a.clientY + b.clientY) / 2 - r.top;
    var d = Math.max(24, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    var z = clamp(pinch.z0 * d / pinch.d0, 1, ZMAX);
    cam.z = z;
    var lx = mx0 / cssW * W, ly = my0 / cssH * H;
    cam.x = pinch.wx - (lx - W / 2) / z; cam.y = pinch.wy - (ly - H / 2) / z;
    clampCam();
  }

  function onDown(e) {
    if (e.type === 'mousedown' && e.button !== undefined && e.button !== 0) return;
    if (e.cancelable) e.preventDefault();
    audioReady(); audioResume();
    var p = evtPos(e), x = p[0], y = p[1];
    /* 双指：进入捏合 */
    if (e.touches && e.touches.length >= 2) {
      if (VIEW === 'battle' || VIEW === 'grand') { drag = false; dragTo = -1; sel = -1; panning = false; tapDown = null; barUI(''); startPinch(e); }
      return;
    }
    var btn = hitUIAt(x, y);
    if (btn.indexOf('res_') === 0) { flashBtn(btn); onResultAction(btn.slice(4)); return; }
    if (gameOver && result) return;
    if (paused) { paused = false; sfx('select'); return; }
    if (btn) {
      flashBtn(btn);
      if (btn === 'pause') { togglePause(); return; }
      if (btn === 'sound') { toggleSound(); return; }
      if (btn === 'zoomIn') { zoomAt(cam.z + 0.4, cssW / 2, cssH / 2); sfx('tick'); return; }
      if (btn === 'zoomOut') { zoomAt(cam.z - 0.4, cssW / 2, cssH / 2); sfx('tick'); return; }
      if (btn === 'fit') { resetZoom(); sfx('tick'); return; }
      if (btn === 'roleA') { chooseRole('xianzi'); return; }
      if (btn === 'roleB') { chooseRole('xiushi'); return; }
      if (btn.indexOf('card') === 0) {
        var idx = parseInt(btn.slice(4), 10);
        if (regionUnlocked[idx] && !regionCleared[idx]) { sfx('select'); haptic(8); startBattle(idx); }
        else if (regionCleared[idx]) { sfx('select'); tip(S('replay')); startBattle(idx); }
        else { sfx('block'); tip(S('locked')); }
        return;
      }
      if (btn === 'grand') { sfx('select'); startGrand(); return; }
      return;
    }
    if (VIEW === 'role' || VIEW === 'world') return;
    tapDown = [x, y];
    var wp = s2w(x, y), i = hitCell(wp[0], wp[1]);
    if (i >= 0 && cells[i].owner === 1) {
      sel = i; drag = true; dragTo = -1; mx = wp[0]; my = wp[1];
      sfx('select'); haptic(6);
      barUI(S('dragHint'));
    } else if (i >= 0) {
      tip(cellInfo(i)); sfx('tick');
    } else {
      panning = true; panMoved = false; panLast = [x, y]; camTween = null;
    }
  }
  function onMove(e) {
    if (e.touches && e.touches.length >= 2) { if (pinch) { if (e.cancelable) e.preventDefault(); pinchMove(e); return; } }
    if (!drag && !panning) return;
    if (e.cancelable) e.preventDefault();
    var p = evtPos(e), x = p[0], y = p[1];
    if (panning) {
      if (!panLast) { panLast = [x, y]; return; }
      var dx = x - panLast[0], dy = y - panLast[1];
      if (Math.abs(dx) + Math.abs(dy) > 0.5) panMoved = true;
      if (tapDown && Math.hypot(x - tapDown[0], y - tapDown[1]) > 10) tapDown = null;
      cam.x -= dx / cssW * W / cam.z; cam.y -= dy / cssH * H / cam.z;
      panLast = [x, y]; clampCam(); return;
    }
    if (drag) {
      var wp = s2w(x, y); mx = wp[0]; my = wp[1];
      var i = hitCell(wp[0], wp[1]);
      dragTo = (i >= 0 && i !== sel && canLink(sel, i)) ? i : -1;
      if (dragTo >= 0) {
        var B = cells[dragTo], f = B.owner ? FACTIONS[B.owner - 1].n : S('neutralName');
        barUI(f + ' · ' + REALMS[B.realm].n + ' · ' + TERRAIN[B.type].n + ' · ' + S('troops') + ' ' + Math.floor(B.troops) + ' · ' + S('power') + ' ' + Math.round(power(B)) + '\n' + linkPreview(sel, dragTo));
      } else if (i >= 0 && i !== sel) {
        barUI(S('blockedTip'));
      } else {
        barUI(S('dragHint'));
      }
    }
  }
  function onUp(e) {
    if (pinch) {
      if (e.touches && e.touches.length >= 2) return;
      pinch = null; drag = false; panning = false; tapDown = null; barUI(''); return;
    }
    if (!drag && !panning) return;
    if (e.cancelable) e.preventDefault();
    if (drag) {
      drag = false; tapDown = null;
      var from = sel, to = dragTo; sel = -1; dragTo = -1; barUI('');
      if (to >= 0 && from >= 0) {
        var n = Math.floor(cells[from].troops);
        if (n < 2) { tip(S('fewTroops')); sfx('block'); }
        else {
          var realmN = REALMS[cells[from].realm].n;
          if (send(from, to, n, 1)) {
            flashes[cells[from].gi] = 0.6; sfx('send'); haptic(10);
            tip(S('sentAll').replace('{n}', n).replace('{r}', realmN));
          }
        }
      }
      return;
    }
    if (panning) { panning = false; panLast = null; }
    /* 单击 / 双击（任意未拖动的触点，含点在地块上） */
    if (tapDown) {
      var p = evtPos(e), x = p[0], y = p[1], now = performance.now(), sx0 = tapDown[0], sy0 = tapDown[1];
      tapDown = null;
      if (Math.hypot(x - sx0, y - sy0) < 10) {
        if (lastTap && now - lastTap.t < 330 && Math.hypot(sx0 - lastTap.x, sy0 - lastTap.y) < 30) {
          lastTap = null;
          if (cam.z > 1.55) zoomAt(1, sx0, sy0); else zoomAt(Math.min(ZMAX, cam.z * 1.75), sx0, sy0);
        } else lastTap = { t: now, x: sx0, y: sy0 };
      }
    }
  }
  cv.addEventListener('touchstart', onDown, { passive: false });
  cv.addEventListener('touchmove', onMove, { passive: false });
  cv.addEventListener('touchend', onUp, { passive: false });
  cv.addEventListener('touchcancel', onUp, { passive: false });
  cv.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      if ((VIEW === 'battle' || VIEW === 'grand') && !gameOver && !paused) { paused = true; drag = false; dragTo = -1; sel = -1; panning = false; pinch = null; barUI(''); }
      try { if (audio.ctx && audio.ctx.state === 'running') audio.ctx.suspend(); } catch (e) {}
    } else {
      try { if (audio.ctx && audio.ctx.state === 'suspended' && !audio.muted) audioResume(); } catch (e) {}
    }
  });
  document.addEventListener('arcade:fullscreen', function () { scheduleResize(); setTimeout(scheduleResize, 260); });
  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', function () { setTimeout(scheduleResize, 200); setTimeout(scheduleResize, 520); });
  if (window.ResizeObserver) { try { new ResizeObserver(scheduleResize).observe(frameEl); } catch (e) {} }
  window.addEventListener('ncn:lang', function () { setTimeout(function () { refreshStrings(); tip(S('welcome')); }, 0); });

  /* ---------------- 绘制小工具（CSS 像素坐标系） ---------------- */
  function uiBegin() {
    var sx = cv.width / cssW, sy = cv.height / cssH;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
  }
  function panel(x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function txt2(s, x, y, px, col, align, weight) {
    ctx.font = (weight ? weight + ' ' : '') + px + 'px ' + FONT;
    ctx.fillStyle = col || CREAM; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function fitTxt(s, x, y, maxW, px, col, align, weight, minPx) {
    var p = px, w = (weight ? weight + ' ' : '');
    ctx.font = w + p + 'px ' + FONT;
    while (p > (minPx || 9) && ctx.measureText(s).width > maxW) { p -= 0.5; ctx.font = w + p + 'px ' + FONT; }
    ctx.fillStyle = col || CREAM; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function wrapTxt(str, cx, y, maxW, px, col, lh) {
    ctx.font = px + 'px ' + FONT; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var isCJK = /[\u4e00-\u9fff]/.test(str), lines = [], cur = '';
    if (isCJK) {
      for (var i = 0; i < str.length; i++) {
        var ch = str[i], test = cur + ch;
        if (ctx.measureText(test).width > maxW && cur.length) { lines.push(cur); cur = ch; } else cur = test;
      }
      if (cur) lines.push(cur);
    } else {
      str.split(' ').forEach(function (wd) {
        var test = cur ? cur + ' ' + wd : wd;
        if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = test;
      });
      if (cur) lines.push(cur);
    }
    lines.forEach(function (l, i) { ctx.fillText(l, cx, y + i * lh); });
    return lines.length;
  }
  function drawStars(cx, cy, n) {
    for (var i = 0; i < 3; i++) {
      var x = cx + (i - 1) * 26;
      ctx.save(); ctx.translate(x, cy);
      ctx.beginPath();
      for (var k = 0; k < 10; k++) {
        var r = k % 2 === 0 ? 11 : 4.8, a = -Math.PI / 2 + k * Math.PI / 5;
        var px2 = Math.cos(a) * r, py2 = Math.sin(a) * r;
        k ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2);
      }
      ctx.closePath();
      if (i < n) { ctx.fillStyle = '#f2cf5a'; ctx.fill(); ctx.strokeStyle = '#a8832a'; ctx.lineWidth = 1; ctx.stroke(); }
      else { ctx.strokeStyle = 'rgba(201,162,39,.45)'; ctx.lineWidth = 1.2; ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawRoundBtn(x, y, s, glyph, enabled, id) {
    hitUI[id] = { x: x - 3, y: y - 3, w: s + 6, h: s + 6, shape: 'circle' };
    var cx = x + s / 2, cy = y + s / 2, r = s / 2;
    ctx.save();
    ctx.globalAlpha = enabled ? 1 : 0.36;
    ctx.fillStyle = 'rgba(42,36,30,.86)'; ctx.strokeStyle = 'rgba(201,162,39,.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.stroke();
    if (pressFx.id === id && performance.now() - pressFx.t < 130) { ctx.fillStyle = 'rgba(255,240,200,.28)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); }
    txt2(glyph, cx, cy + 1, 19, CREAM, 'center', 'bold');
    ctx.restore();
  }

  /* ---------------- 角色选择页 ---------------- */
  function drawRole() {
    uiBegin();
    ctx.drawImage(paper, 0, 0, cssW, cssH);
    var top = topInset(), bot = bottomInset();
    var availH = cssH - top - bot;
    var sc = Math.min(cssW / 360, availH / 560, 1.3);
    var ox = (cssW - 360 * sc) / 2, oy = top + (availH - 560 * sc) / 2;
    ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
    panel(8, 8, 344, 544, 18, 'rgba(47,42,36,.94)', PANEL_LINE, 1.5);
    txt2(S('gameTitle'), 180, 62, 38, CREAM, 'center', 'bold');
    txt2(S('gameSub'), 180, 103, 17, GOLD);
    txt2(S('pickHint'), 180, 136, 13, DIM);
    var roles = [
      { key: 'A', id: 'xianzi', x: 22, name: S('roleXianzi'), l: [S('xianziA'), S('xianziB'), S('xianziC'), S('xianziD')], glow: '#9fd8c4', c1: '#a9c9b9', c2: '#8e846f', glyph: S('xian'), gc: 'rgba(106,138,122,.25)', gcol: '#c9e0d4' },
      { key: 'B', id: 'xiushi', x: 186, name: S('roleXiushi'), l: [S('xiushiA'), S('xiushiB'), S('xiushiC'), S('xiushiD')], glow: '#e0b84c', c1: '#e0c266', c2: '#8e846f', glyph: S('xiu'), gc: 'rgba(184,134,11,.22)', gcol: '#e8d49a' }
    ];
    roles.forEach(function (r) {
      var cx = r.x + 76, last = progress.role === r.id;
      panel(r.x, 164, 152, 254, 12, last ? 'rgba(201,162,39,.14)' : 'rgba(30,25,20,.35)', last ? '#e6c352' : 'rgba(201,162,39,.55)', last ? 2 : 1.2);
      txt2(r.name, cx, 208, 24, CREAM, 'center', 'bold');
      for (var i = 0; i < 4; i++) txt2(r.l[i], cx, 244 + i * 26, 13, i < 2 ? r.c1 : r.c2);
      ctx.beginPath(); ctx.arc(cx, 377, 30, 0, 6.283);
      ctx.fillStyle = r.gc; ctx.fill(); ctx.strokeStyle = r.glow; ctx.lineWidth = 2.2; ctx.stroke();
      txt2(r.glyph, cx, 379, 30, r.gcol, 'center', 'bold');
      if (last) {
        panel(cx - 28, 149, 56, 18, 9, '#c9a227', null, 0);
        txt2(S('lastPick'), cx, 159, 10.5, '#2a2218');
      }
      hitUI[r.key === 'A' ? 'roleA' : 'roleB'] = { x: ox + r.x * sc, y: oy + 164 * sc, w: 152 * sc, h: 254 * sc };
    });
    txt2(S('clickPick'), 180, 448, 14, GOLD);
    var pc = progressCount();
    if (pc > 0) txt2(S('continueFmt').replace('{a}', pc), 180, 484, 12.5, DIM);
    txt2(S('slogan'), 180, 516, 11.5, DIMMER);
    ctx.restore();
  }

  /* ---------------- 疆域图 ---------------- */
  function drawWorld() {
    uiBegin();
    ctx.drawImage(paper, 0, 0, cssW, cssH);
    var top = topInset(), bot = bottomInset();
    var availH = cssH - top - bot;
    var sc = Math.min(cssW / 360, availH / 544, 1.25);
    var ox = (cssW - 360 * sc) / 2, oy = top + (availH - 544 * sc) / 2;
    ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
    panel(8, 8, 344, 528, 18, 'rgba(47,42,36,.94)', PANEL_LINE, 1.5);
    txt2(S('worldTitle'), 180, 46, 24, CREAM, 'center', 'bold');
    txt2(S('clearedFmt').replace('{a}', progressCount()), 180, 76, 13, GOLD);
    var bx = 20, by = 96, bw = 101, bh = 108, gap = 8.5;
    for (var i = 0; i < 9; i++) {
      var r = Math.floor(i / 3), c = i % 3;
      var x = bx + c * (bw + gap), y = by + r * (bh + gap);
      var done = !!regionCleared[i], open = !!regionUnlocked[i];
      var cx = x + bw / 2, reg = regions[i];
      panel(x, y, bw, bh, 11,
        done ? 'rgba(46,139,139,.30)' : (open ? 'rgba(201,162,39,.20)' : 'rgba(80,72,60,.22)'),
        done ? '#4fb8b8' : (open ? '#d8b844' : 'rgba(90,80,60,.45)'),
        open ? 1.8 : 1.1);
      fitTxt(REGION_NAMES[i], cx, y + 26, bw - 12, 14.5, open ? CREAM : '#8e846f', 'center', 'bold', 10);
      txt2(done ? S('stateDone') : open ? S('stateOpen') : S('stateLock'), cx, y + 50, 12, done ? '#8fe0da' : (open ? GOLD_L : DIMMER));
      if (done) {
        var b = progress.best[i];
        txt2(b ? S('bestFmt').replace('{t}', fmtTime(b * 1000)) : S('stateDone'), cx, y + 74, 11.5, '#8fe0da');
        txt2(reg ? reg.ids.length + ' ' + S('outposts') : '', cx, y + 92, 10, DIM);
      } else if (open) {
        txt2(S('guardFmt').replace('{n}', reg ? reg.enemies : 1), cx, y + 74, 11.5, '#e6cf8f');
        txt2((reg ? reg.ids.length : 16) + ' ' + S('outposts'), cx, y + 92, 10, DIM);
      } else {
        txt2(S('stateLock'), cx, y + 74, 11.5, DIMMER);
      }
      if (open) hitUI['card' + i] = { x: ox + x * sc, y: oy + y * sc, w: bw * sc, h: bh * sc };
    }
    var all = progressCount() >= 9;
    if (all) {
      panel(55, 448, 250, 50, 14, 'rgba(201,162,39,.34)', '#e0bd45', 1.8);
      txt2(S('startGrand'), 180, 474, 16.5, '#fff1c9', 'center', 'bold');
      hitUI.grand = { x: ox + 55 * sc, y: oy + 448 * sc, w: 250 * sc, h: 50 * sc };
    } else {
      txt2(S('stepByStep'), 180, 470, 12.5, DIM);
    }
    ctx.restore();
  }

  /* ---------------- 战斗绘制（世界空间） ---------------- */
  function drawRealmIcon(c, cell, x, y, r) {
    var lv = cell.realm, s = r / 13;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (lv >= 4) {
      c.strokeStyle = '#d4a017'; c.lineWidth = 2; c.shadowColor = '#d4a017'; c.shadowBlur = 12;
      c.beginPath(); c.arc(0, 0, 13, 0, 6.283); c.stroke(); c.shadowBlur = 0;
      for (var i = 0; i < 3; i++) { var a = i * 2.094; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); c.stroke(); }
    } else if (lv === 3) {
      c.strokeStyle = '#a64dba'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 11, 0, 6.283); c.stroke();
      c.fillStyle = '#a64dba'; c.beginPath(); c.arc(0, 0, 4, 0, 6.283); c.fill();
    } else if (lv === 2) {
      c.fillStyle = '#4a9d7a'; c.beginPath(); c.moveTo(0, -11); c.lineTo(9, 8); c.lineTo(-9, 8); c.closePath(); c.fill();
    } else {
      c.fillStyle = '#8a8a8a'; c.beginPath(); c.arc(0, 0, 7, 0, 6.283); c.fill();
    }
    c.restore();
  }
  function drawCell(c, cell, idx, pxW, EN) {
    pathCell(c, cell);
    var owner = cell.owner, f = owner ? FACTIONS[owner - 1] : null, col = f ? f.c : null;
    c.fillStyle = f ? hexA(f.c, owner === 1 ? 0.17 : 0.15) : 'rgba(120,108,86,.06)';
    c.fill();
    if (f) { c.strokeStyle = col; c.lineWidth = 3.2; c.globalAlpha = 0.95; c.stroke(); c.globalAlpha = 1; }
    if (idx === sel) { c.save(); c.strokeStyle = '#f0d78a'; c.lineWidth = 4.5; c.shadowColor = '#f0d78a'; c.shadowBlur = 20; c.stroke(); c.restore(); }

    var x = cell.ctr[0], y = cell.ctr[1];
    var cellCssW = (cell.w || 60) * (cssW / W) * cam.z;
    var nr = clamp(6.5 * pxW, 4.2, 15);
    /* 中心据点 */
    c.save();
    c.fillStyle = col || 'rgba(92,80,60,.85)'; c.strokeStyle = '#fff4d4'; c.lineWidth = Math.max(1.1, 1.5 * pxW);
    c.beginPath(); c.arc(x, y, nr, 0, 6.283); c.fill(); c.stroke();
    if (f) {
      /* 境界经验环（替代底部经验条，不占文本空间） */
      var exp = clamp(cell.exp, 0, 1), full = cell.realm >= 4;
      c.strokeStyle = 'rgba(40,32,22,.32)'; c.lineWidth = 2.2 * pxW;
      c.beginPath(); c.arc(x, y, nr + 3.6 * pxW, 0, 6.283); c.stroke();
      if (exp > 0.01) {
        c.strokeStyle = full ? '#e8bf3a' : f.light; c.lineWidth = 2.4 * pxW; c.lineCap = 'round';
        c.beginPath(); c.arc(x, y, nr + 3.6 * pxW, -Math.PI / 2, -Math.PI / 2 + exp * 6.283); c.stroke();
      }
      if (full) { c.globalAlpha = 0.35 + 0.25 * Math.sin(lastTs / 300); c.strokeStyle = '#ffe08a'; c.lineWidth = 2 * pxW; c.beginPath(); c.arc(x, y, nr + 7.6 * pxW, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
      /* 呼吸环 */
      c.globalAlpha = 0.32; c.strokeStyle = col; c.lineWidth = 2 * pxW;
      c.beginPath(); c.arc(x, y, nr + 9 * pxW + Math.sin(lastTs / 280) * 1.4 * pxW, 0, 6.283); c.stroke(); c.globalAlpha = 1;
    }
    if (idx === dragTo) { c.globalAlpha = 0.95; c.strokeStyle = '#fff4d4'; c.lineWidth = 2.8 * pxW; c.beginPath(); c.arc(x, y, nr + 11 * pxW, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
    c.restore();

    var showLabel = cellCssW >= 60;
    if (showLabel && f) drawRealmIcon(c, cell, x, y - nr - 14 * pxW, 8 * pxW);

    /* 兵力数字 */
    var nfs = clamp(cellCssW * 0.30, 13, 22) * pxW;
    var nY = y + nr + 7 * pxW + nfs * 0.46;
    var label = String(Math.floor(cell.troops));
    c.font = 'bold ' + nfs + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(x, nY);
    var pz = 1 + 0.3 * (cell.pop || 0); c.scale(pz, pz);
    if (col) { c.lineWidth = Math.max(2.2, 3.4 * pxW); c.strokeStyle = 'rgba(238,228,204,.88)'; c.strokeText(label, 0, 0); }
    c.fillStyle = col ? '#f6ecd2' : '#3a3125'; c.fillText(label, 0, 0);
    c.restore();

    /* 境界 · 地形 */
    if (showLabel) {
      var special = cell.type === 'dukou' || cell.type === 'guanai' || cell.type === 'lingmai' || cell.type === 'chuansong';
      if (f || special) {
        var ti = TERRAIN_KEYS.indexOf(cell.type);
        var tl = EN ? (TERRAIN_SHORT_EN[ti] || TERRAIN[cell.type].n) : ((f ? REALMS[cell.realm].n + ' · ' : '') + TERRAIN[cell.type].n);
        var lfs = 11.5 * pxW, tw;
        c.font = lfs + 'px ' + FONT; tw = c.measureText(tl).width;
        var maxW = (cell.w || 60) * 0.94;
        if (tw > maxW) { lfs = Math.max(7.5 * pxW, lfs * maxW / tw); c.font = lfs + 'px ' + FONT; }
        var ly = Math.min(nY + nfs * 0.5 + 4.5 * pxW + lfs * 0.55, cell.by1 - 6 * pxW);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (col) { c.lineWidth = 1.7 * pxW; c.strokeStyle = 'rgba(40,30,18,.55)'; c.strokeText(tl, x, ly); }
        c.fillStyle = col ? '#fff6dc' : 'rgba(60,50,38,.95)'; c.fillText(tl, x, ly);
      }
    }
    var fl = flashes[cell.gi];
    if (fl && fl > 0) { c.save(); c.globalAlpha = fl * 0.7; c.strokeStyle = '#fff4d4'; c.lineWidth = 3 * pxW; c.beginPath(); c.arc(x, y, (1 - fl) * 100 * pxW + 18 * pxW, 0, 6.283); c.stroke(); c.restore(); }
  }
  function drawGroup(c, g, pxW) {
    var ai = cellIdx[g.fromGi], bi = cellIdx[g.toGi]; if (ai == null || bi == null) return;
    var a = cells[ai].ctr, b = cells[bi].ctr;
    var f = FACTIONS[g.owner - 1] || FACTIONS[0];
    var col = f.c, light = f.light;
    var p = clamp(g.progress, 0, 1), arc = Math.min(96, 34 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.28);
    function fp(t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * arc]; }
    var ms = Math.max(0.9, 1.15 * pxW);
    var gx = a[0] + (b[0] - a[0]) * p, gy = a[1] + (b[1] - a[1]) * p;
    c.save(); c.globalAlpha = 0.20 * (1 - Math.sin(p * Math.PI) * 0.5); c.fillStyle = '#1c160f';
    c.beginPath(); c.ellipse(gx, gy, 14 * ms, 5 * ms, 0, 0, 6.283); c.fill(); c.restore();
    /* 云气拖尾 */
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    var t0 = Math.max(0, p - 0.26), q = fp(t0); c.beginPath(); c.moveTo(q[0], q[1]);
    for (var t = t0 + 0.04; t < p; t += 0.04) { q = fp(t); c.lineTo(q[0], q[1]); }
    q = fp(p); c.lineTo(q[0], q[1]);
    c.strokeStyle = col; c.globalAlpha = 0.34; c.lineWidth = 8 * ms; c.stroke();
    c.strokeStyle = '#fff4d4'; c.globalAlpha = 0.75; c.lineWidth = 2 * ms; c.stroke(); c.restore();
    /* 头部：光环 + 飞剑弟子编队 */
    var head = fp(p), n = Math.max(2, Math.min(6, Math.ceil(g.count / 12)));
    c.save(); c.translate(head[0], head[1]); c.scale(ms, ms);
    var halo = c.createRadialGradient(0, 0, 2, 0, 0, 32);
    halo.addColorStop(0, col); halo.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.32; c.fillStyle = halo; c.beginPath(); c.arc(0, 0, 32, 0, 6.283); c.fill();
    c.globalAlpha = 0.85; c.fillStyle = col;
    c.beginPath(); c.moveTo(-14, -2); c.lineTo(-30, -8); c.lineTo(-26, 4); c.closePath(); c.fill();
    c.globalAlpha = 1;
    for (var k = 0; k < n; k++) {
      var off = (k - (n - 1) / 2) * 10, bob = Math.sin(p * 22 + k * 1.4) * 3.6, px2 = off * 0.6, py2 = off * 0.24 + bob;
      c.save(); c.globalAlpha = 0.97; c.fillStyle = col; c.strokeStyle = '#fff4d4'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(px2, py2 - 11); c.lineTo(px2 + 4.5, py2 + 4); c.lineTo(px2 - 4.5, py2 + 4); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = light; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px2 + 4, py2 - 5); c.lineTo(px2 + 14, py2 - 13); c.stroke(); c.restore();
    }
    c.save(); c.globalAlpha = 0.42; c.fillStyle = '#fff8e6';
    for (var k2 = 0; k2 < 3; k2++) { var tt = Math.max(0, p - 0.08 - k2 * 0.05), cp = fp(tt); c.beginPath(); c.arc(cp[0] - head[0] + Math.sin(k2 * 2 + p * 9) * 6, cp[1] - head[1] + Math.cos(k2 * 2 + p * 7) * 4, 4.4 - k2 * 0.8, 0, 6.283); c.fill(); }
    c.restore();
    c.font = 'bold 18px ui-monospace,monospace'; c.textAlign = 'center'; c.fillStyle = '#fff4d4';
    c.shadowColor = 'rgba(30,24,16,.9)'; c.shadowBlur = 6; c.fillText(String(Math.ceil(g.count)), 0, -24); c.shadowBlur = 0;
    c.restore();
  }
  function drawBattle() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#14100b'; ctx.fillRect(0, 0, cv.width, cv.height);
    var sx = cv.width / W, sy = cv.height / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(staticLayer, 0, 0, W, H);

    var pxW = W / (cssW * cam.z);                  /* 1 CSS 像素对应的世界单位 */
    var EN = window.Arcade && Arcade.i18n && Arcade.i18n.getLang && Arcade.i18n.getLang() === 'en';
    var vx0 = cam.x - W / (2 * cam.z) - 26, vx1 = cam.x + W / (2 * cam.z) + 26;
    var vy0 = cam.y - H / (2 * cam.z) - 26, vy1 = cam.y + H / (2 * cam.z) + 26;
    var i, ce;

    /* 选中时的可派兵邻格提示 */
    if (drag && sel >= 0 && cells[sel]) {
      var nb = cells[sel].nbrs;
      for (var q = 0; q < nb.length; q++) {
        var qi = cellIdx[nb[q]]; if (qi == null || qi === dragTo) continue;
        var qc = cells[qi];
        ctx.save(); ctx.strokeStyle = 'rgba(255,240,200,.62)'; ctx.lineWidth = 2.4 * pxW;
        ctx.setLineDash([6 * pxW, 5 * pxW]); ctx.lineDashOffset = -lastTs / 60;
        ctx.beginPath(); ctx.arc(qc.ctr[0], qc.ctr[1], (16 + Math.sin(lastTs / 240) * 1.6) * pxW, 0, 6.283); ctx.stroke();
        ctx.restore();
      }
    }
    /* 拖拽连线 */
    if (drag && sel >= 0 && cells[sel] && cells[sel].owner === 1) {
      var sc1 = cells[sel], ex = mx, ey = my;
      if (dragTo >= 0) { ex = cells[dragTo].ctr[0]; ey = cells[dragTo].ctr[1]; }
      ctx.save();
      ctx.strokeStyle = dragTo >= 0 ? '#ffe08a' : 'rgba(255,240,200,.55)';
      ctx.lineWidth = 3.4 * pxW; ctx.lineCap = 'round';
      if (dragTo < 0) ctx.setLineDash([9 * pxW, 7 * pxW]);
      ctx.beginPath(); ctx.moveTo(sc1.ctr[0], sc1.ctr[1]); ctx.lineTo(ex, ey); ctx.stroke();
      if (dragTo >= 0) {
        var ang = Math.atan2(ey - sc1.ctr[1], ex - sc1.ctr[0]), ah = 10 * pxW;
        ctx.fillStyle = '#ffe08a'; ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(ang - 0.5) * ah, ey - Math.sin(ang - 0.5) * ah);
        ctx.lineTo(ex - Math.cos(ang + 0.5) * ah, ey - Math.sin(ang + 0.5) * ah);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    for (i = 0; i < cells.length; i++) {
      ce = cells[i];
      if (ce.bx1 < vx0 || ce.bx0 > vx1 || ce.by1 < vy0 || ce.by0 > vy1) continue;
      drawCell(ctx, ce, i, pxW, EN);
    }
    for (i = 0; i < moving.length; i++) drawGroup(ctx, moving[i], pxW);
    /* 粒子 */
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life) * 0.75; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.r * pxW), 0, 6.283); ctx.fill(); ctx.restore();
    }
    /* 浮动字 */
    for (i = 0; i < floaters.length; i++) {
      var ft = floaters[i], fa = Math.min(1, ft.life * 1.6);
      ctx.save(); ctx.globalAlpha = Math.max(0, fa);
      ctx.font = 'bold ' + (14 * pxW) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.6 * pxW; ctx.strokeStyle = 'rgba(30,22,12,.85)'; ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
    ctx.restore();
    drawBattleUI();
  }

  /* ---------------- 战斗 HUD（CSS 像素） ---------------- */
  function drawBattleUI() {
    uiBegin();
    var top = topInset(), bot = bottomInset(), L = leftInset(), R = rightInset();
    var bw = cssW - L - R, barH = 44;
    var barTop = Math.round(top + barH + 8) + 'px';
    if (barEl && barEl.style.top !== barTop) barEl.style.top = barTop;

    /* 顶部信息条 */
    panel(L, top, bw, barH, 13, 'rgba(42,36,30,.88)', 'rgba(201,162,39,.5)', 1.2);
    /* 暂停按钮（右侧） */
    var pr = 15, pcx = L + bw - 12 - pr - 2, pcy = top + barH / 2;
    hitUI.pause = { x: pcx - 22, y: pcy - 22, w: 44, h: 44, shape: 'circle' };
    ctx.save(); ctx.fillStyle = paused ? '#ffe08a' : CREAM;
    if (paused) { ctx.beginPath(); ctx.moveTo(pcx - 4, pcy - 7); ctx.lineTo(pcx + 7, pcy); ctx.lineTo(pcx - 4, pcy + 7); ctx.closePath(); ctx.fill(); }
    else { ctx.fillRect(pcx - 6, pcy - 7, 4.4, 14); ctx.fillRect(pcx + 1.6, pcy - 7, 4.4, 14); }
    ctx.restore();
    if (pressFx.id === 'pause' && performance.now() - pressFx.t < 130) { ctx.save(); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pcx, pcy, 17, 0, 6.283); ctx.stroke(); ctx.restore(); }
    /* 倒计时 */
    var tx = pcx - pr - 12;
    var tcol = GOLD;
    if (timeLeft < 15000 && !gameOver && !paused) tcol = Math.sin(performance.now() / 180) > 0 ? '#ffb3a4' : '#ff7f6a';
    txt2(fmtTime(timeLeft), tx, top + barH / 2 + 1, 17.5, tcol, 'right', 'bold');
    /* 标题（窄屏横握时用紧凑文案，避免与倒计时相撞） */
    var compact = cssW < 300;
    var title = (VIEW === 'grand' ? S('grandTitle') : REGION_NAMES[curRegion]) + (compact ? '' : ' · ' + cells.length + ' ' + S('outposts'));
    var maxTitleW = (tx - 42) - (L + 14);
    fitTxt(title, L + 14, top + barH / 2 + 1, maxTitleW, compact ? 13.5 : 15, CREAM, 'left', 'bold', 8.5);

    /* 缩放按钮组（右下，竖排） */
    var zb = compact ? 36 : 42, zg = compact ? 6 : 8, zx = cssW - R - zb;
    var fitY = cssH - bot - zb, outY = fitY - zb - zg, inY = outY - zb - zg;
    drawRoundBtn(zx, inY, zb, '＋', cam.z < ZMAX - 0.02, 'zoomIn');
    drawRoundBtn(zx, outY, zb, '－', cam.z > 1.01, 'zoomOut');
    drawRoundBtn(zx, fitY, zb, '⊙', true, 'fit');
    /* 音效按钮（左下） */
    var sy = cssH - bot - zb;
    drawRoundBtn(L, sy, zb, '♪', true, 'sound');
    if (audio.muted) {
      ctx.save(); ctx.strokeStyle = '#ff9d8a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(L + 9, sy + 33); ctx.lineTo(L + 33, sy + 9); ctx.stroke(); ctx.restore();
    }

    if (gameOver && result) drawResultUI();
    else if (paused) drawPauseUI();
  }
  function drawPauseUI() {
    ctx.fillStyle = 'rgba(10,8,6,.66)'; ctx.fillRect(0, 0, cssW, cssH);
    var mw = Math.min(cssW - 40, 300), mh = 152, mx = (cssW - mw) / 2, my = (cssH - mh) / 2 - 8;
    panel(mx, my, mw, mh, 18, 'rgba(42,36,30,.97)', 'rgba(201,162,39,.7)', 1.5);
    txt2(S('paused'), cssW / 2, my + 42, 22, CREAM, 'center', 'bold');
    txt2(S('pauseHint'), cssW / 2, my + 76, 12.5, DIM);
    var bx = mx + 32, by = my + 94, bw2 = mw - 64;
    panel(bx, by, bw2, 42, 12, 'rgba(201,162,39,.32)', '#c9a227', 1.4);
    txt2(S('resume'), cssW / 2, by + 22, 15.5, GOLD_L, 'center', 'bold');
    hitUI.resume = { x: bx, y: by, w: bw2, h: 42 };
    if (pressFx.id === 'resume' && performance.now() - pressFx.t < 130) { ctx.save(); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw2, 42); ctx.restore(); }
  }
  function drawResultUI() {
    ctx.fillStyle = 'rgba(10,8,6,.68)'; ctx.fillRect(0, 0, cssW, cssH);
    var r = result, acts = resultActions();
    var mw = Math.min(cssW - 36, 320), mh = 272, mx = (cssW - mw) / 2, my = (cssH - mh) / 2 - 12;
    panel(mx, my, mw, mh, 18, 'rgba(42,36,30,.97)', 'rgba(201,162,39,.75)', 1.6);
    var cx = mx + mw / 2, win = r.kind === 'win';
    var title = win ? (r.grand ? S('allWon') : S('regionWon')) : (r.kind === 'lose' ? S('lost') : S('timeUp'));
    txt2(title, cx, my + 42, 23, win ? GOLD_L : '#f0c8bd', 'center', 'bold');
    var ty = my + 92;
    if (win) {
      var lim = r.grand ? 300000 : timeForRegion(r.region), ratio = r.time / lim;
      drawStars(cx, my + 74, ratio <= 0.45 ? 3 : (ratio <= 0.72 ? 2 : 1));
      ty = my + 106;
    }
    txt2(S('resTime').replace('{t}', fmtTime(r.time)), cx, ty, 14, GOLD);
    var desc = win ? (r.grand ? S('resWinGrandD') : S('resWinRegionD')) : (r.kind === 'lose' ? S('resLoseD') : S('resTimeUpD'));
    wrapTxt(desc, cx, ty + 22, mw - 44, 12.5, DIM, 17);

    var primary = null, sec = [];
    acts.forEach(function (a) { if (a.primary) primary = a; else sec.push(a); });
    var bbw = mw - 44, bx = mx + 22;
    var y2 = my + mh - 16 - 38;
    var y1 = sec.length ? y2 - 8 - 46 : my + mh - 16 - 46;
    if (primary) {
      panel(bx, y1, bbw, 46, 13, 'rgba(201,162,39,.36)', '#d8b23a', 1.5);
      txt2(primary.label, cx, y1 + 24, 16, '#fff1c9', 'center', 'bold');
      hitUI['res_' + primary.id] = { x: bx, y: y1, w: bbw, h: 46 };
    }
    if (sec.length) {
      var gap = 10, sw = (bbw - (sec.length - 1) * gap) / sec.length;
      sec.forEach(function (a, i) {
        var ax = bx + i * (sw + gap);
        panel(ax, y2, sw, 38, 11, 'rgba(201,162,39,.12)', 'rgba(201,162,39,.5)', 1.1);
        fitTxt(a.label, ax + sw / 2, y2 + 20, sw - 10, 13.5, '#e8dcc0', 'center', '', 10.5);
        hitUI['res_' + a.id] = { x: ax, y: y2, w: sw, h: 38 };
      });
    }
  }

  /* ---------------- 主循环 ---------------- */
  function draw() {
    hitUI = {};
    if (VIEW === 'role') drawRole();
    else if (VIEW === 'world') drawWorld();
    else drawBattle();
  }
  function loop(ts) {
    var dt = lastTs ? Math.min(60, ts - lastTs) : 16.7;
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  /* ---------------- 调试 / QA 钩子（?qa=1） ---------------- */
  if (/[?&]qa=1/.test(location.search)) {
    window.__LM_QA = {
      state: function () {
        return {
          view: VIEW, role: ROLE, gameOver: gameOver, paused: paused,
          result: result ? { kind: result.kind, region: result.region, grand: result.grand, time: result.time } : null,
          cam: { x: cam.x, y: cam.y, z: cam.z }, css: { w: cssW, h: cssH, dpr: DPR }, logical: { W: W, H: H },
          moving: moving.map(function (g) { return { from: g.fromGi, to: g.toGi, count: g.count, progress: g.progress }; }),
          cells: cells.map(function (c, i) { return { i: i, gi: c.gi, owner: c.owner, troops: c.troops, realm: c.realm, ctr: c.ctr.slice(), type: c.type, region: c.region, nbrs: c.nbrs.slice() }; }),
          progress: { cleared: Object.keys(regionCleared).filter(function (k) { return regionCleared[k]; }), unlocked: Object.keys(regionUnlocked).filter(function (k) { return regionUnlocked[k]; }) },
          hit: Object.keys(hitUI), timeLeft: timeLeft, elapsed: elapsed, limit: limitMs, full: isFs(), safe: safe, audio: audio.muted
        };
      },
      screenOf: function (gi) { var ai = cellIdx[gi]; if (ai == null) return null; var s = w2s(cells[ai].ctr[0], cells[ai].ctr[1]); return { x: s[0], y: s[1] }; },
      hitOf: function (id) { var r = hitUI[id]; if (!r) return null; return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h }; },
      dragSend: function (a, b) { return send(a, b, cells[a].troops, 1); },
      startRegion: function (i) { ROLE = ROLE || 'xiushi'; VIEW = 'world'; startBattle(i); },
      startGrand: function () { ROLE = ROLE || 'xiushi'; startGrand(); },
      goWorld: function () { goWorld(); },
      enterFull: function () { enterFs(); },
      exitFull: function () { if (window.Arcade && Arcade.fullscreen && Arcade.fullscreen.exit) Arcade.fullscreen.exit(); else if (document.fullscreenElement) document.exitFullscreen(); },
      togglePause: togglePause,
      setTimeLeft: function (ms) { timeLeft = ms; },
      forceWin: function () { endBattle('win'); },
      forceLose: function () { endBattle('lose'); },
      clearProgress: function () { try { localStorage.removeItem(PROGRESS_KEY); } catch (e) {} loadProgress(); }
    };
  }

  window.GAME_RESTART = function () {
    drag = false; panning = false; pinch = null; sel = -1; dragTo = -1; panLast = null;
    moving = []; particles = []; floaters = []; flashes = {}; result = null; gameOver = false; paused = false; camTween = null;
    barUI('');
    if (window.Arcade && Arcade.ui && Arcade.ui.setGamePhase) { try { Arcade.ui.setGamePhase('playing'); } catch (e) {} }
    VIEW = ROLE ? 'world' : 'role';
    tip(S('restarted'));
  };

  /* ---------------- 启动 ---------------- */
  refreshSafe();
  if (!measureBasic()) { cssW = 390; cssH = 640; }
  H = computeH();
  loadProgress();
  buildPaper(); buildTex(); buildWorld(); buildStaticLayers();
  cam = { x: W / 2, y: H / 2, z: 1 };

  requestAnimationFrame(loop);
  setTimeout(function () { if (VIEW === 'role') tip(S('welcome')); }, 450);

  /* 首次进入自动弹玩法说明（kit 的钩子早于游戏脚本执行，这里补上） */
  setTimeout(function () {
    try {
      if (localStorage.getItem('arcade_tut_sectorsiege') === '1') return;
      if (!window.Arcade || !Arcade.tutorial || !Arcade.tutorial.show) return;
      Arcade.tutorial.show(window.GAME_TUTORIAL_STEPS, {
        title: (T('g.sectorsiege.t') || S('gameTitle')) + ' · ' + T('shell.help'),
        onStart: function () { try { localStorage.setItem('arcade_tut_sectorsiege', '1'); } catch (e) {} }
      });
    } catch (e) {}
  }, 900);
})();