/* 欢乐德州 Poker Duel —— 比牌计分版
   双方 2 张底牌 + 5 张公共牌，7 选 5 比牌型；换牌是唯一决策。
   无盲注 / 无买入 / 无筹码 / 无底池 / 无赔付 / 无破产。 */
window.GAME_TUTORIAL_STEPS = [
  { t: T('gs.poker.tut1t'), d: T('gs.poker.tut1') },
  { t: T('gs.poker.tut2t'), d: T('gs.poker.tut2') },
  { t: T('gs.poker.tut3t'), d: T('gs.poker.tut3') },
  { t: T('gs.poker.tut4t'), d: T('gs.poker.tut4') },
  { t: T('gs.poker.tut5t'), d: T('gs.poker.tut5') }
];

(function () {
  var root = document.getElementById('game-root');
  if (!root) return;

  var SUITS = ['♠', '♥', '♦', '♣'];
  var RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  var RV = {}; for (var ri = 0; ri < RANKS.length; ri++) RV[RANKS[ri]] = ri + 2;
  var MAX_HISTORY = 24;
  var MAX_HANDS = 10;
  var HAND_POINTS = [10, 20, 35, 55, 80, 110, 160, 240, 360];
  var uidSeq = 0;

  var LEVELS = [
    { id: 'easy', swapRate: 0.45, smart: 0.3 },
    { id: 'normal', swapRate: 0.75, smart: 0.62 },
    { id: 'pro', swapRate: 1, smart: 0.9 }
  ];
  var LEVEL_I18N = { easy: 'gs.poker.levelEasy', normal: 'gs.poker.levelNormal', pro: 'gs.poker.levelHard' };
  var LEVEL_D_I18N = { easy: 'gs.poker.levelEasyD', normal: 'gs.poker.levelNormalD', pro: 'gs.poker.levelHardD' };
  var ICON_LEVEL = {
    easy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/></svg>',
    normal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
    pro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 13h5l-1 9 8-11h-5z"/></svg>'
  };
  var SVG_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  var SVG_REPLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v6h6"/></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6l-12 12"/></svg>';
  var SVG_LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var SVG_RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  var level = LEVELS[1];
  var deck, playerCards, aiCards, boardCards;
  var handNo, score, aiScore, streak, winCount, loseCount, drawCount;
  var stage, selected, best, resultVisible, handHistory = [];
  var paused = false, replayOpen = false, replayIdx = -1, levelOpen = false;

  function tr(key, vars) {
    var s = T(key);
    if (vars) for (var k in vars) if (Object.prototype.hasOwnProperty.call(vars, k)) s = s.replace('{' + k + '}', vars[k]);
    return s;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function levelById(id) { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i]; return LEVELS[1]; }
  function levelName(l) { return T(LEVEL_I18N[(l || level).id] || LEVEL_I18N.normal); }
  function refreshBest() { best = (window.Arcade && Arcade.storage) ? (Arcade.storage.getBest('poker') || 0) : 0; }
  function submitRound() {
    if (window.Arcade && Arcade.shell) Arcade.shell.submitScore(score);
    refreshBest();
    if (score > best) best = score;
  }
  function writeSave() { if (window.Arcade && Arcade.savegame) Arcade.savegame.write(); }

  /* ---------- 牌组 ---------- */
  function buildDeck() {
    var d = [];
    for (var s = 0; s < SUITS.length; s++) {
      for (var r = 0; r < RANKS.length; r++) d.push({ s: SUITS[s], r: RANKS[r], uid: ++uidSeq });
    }
    for (var i = d.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = d[i]; d[i] = d[j]; d[j] = t;
    }
    return d;
  }
  function draw() { if (!deck || !deck.length) deck = buildDeck(); return deck.pop(); }
  function isRed(c) { return c.s === '♥' || c.s === '♦'; }
  function cardSafe(c) { return c && typeof c.s === 'string' && typeof c.r === 'string' && SUITS.indexOf(c.s) >= 0 && RANKS.indexOf(c.r) >= 0; }
  function cardsSafe(a) { if (!Array.isArray(a)) return false; for (var i = 0; i < a.length; i++) if (!cardSafe(a[i])) return false; return true; }
  function normCards(a) { return (Array.isArray(a) ? a : []).filter(cardSafe).map(function (c) { return { s: c.s, r: c.r, uid: ++uidSeq }; }); }

  /* ---------- 牌型评估：完整 7 选 5 ---------- */
  function ranksDesc(cards) { return cards.map(function (c) { return RV[c.r]; }).sort(function (a, b) { return b - a; }); }
  function straightHigh(uniq) {
    for (var i = 0; i + 4 < uniq.length; i++) if (uniq[i] - uniq[i + 4] === 4) return uniq[i];
    if (uniq.indexOf(14) >= 0 && uniq.indexOf(5) >= 0 && uniq.indexOf(4) >= 0 && uniq.indexOf(3) >= 0 && uniq.indexOf(2) >= 0) return 5;
    return 0;
  }
  function evalFive(cards) {
    var vals = ranksDesc(cards);
    var flush = true, firstSuit = cards[0].s;
    for (var f = 1; f < cards.length; f++) if (cards[f].s !== firstSuit) { flush = false; break; }
    var uniq = vals.filter(function (v, i) { return vals.indexOf(v) === i; });
    var sHigh = straightHigh(uniq);
    var cnt = {}, groups = [];
    vals.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
    for (var k in cnt) if (Object.prototype.hasOwnProperty.call(cnt, k)) groups.push({ v: Number(k), n: cnt[k] });
    groups.sort(function (a, b) { return b.n - a.n || b.v - a.v; });
    if (flush && sHigh) return [8, sHigh];
    if (groups[0].n === 4) return [7, groups[0].v, groups[1] ? groups[1].v : 0];
    if (groups[0].n === 3 && groups[1] && groups[1].n === 2) return [6, groups[0].v, groups[1].v];
    if (flush) return [5].concat(vals);
    if (sHigh) return [4, sHigh];
    if (groups[0].n === 3) {
      var kick = groups.filter(function (g) { return g.n === 1; }).map(function (g) { return g.v; });
      return [3, groups[0].v, kick[0] || 0, kick[1] || 0];
    }
    var pairs = groups.filter(function (g) { return g.n === 2; }).sort(function (a, b) { return b.v - a.v; });
    if (pairs.length >= 2) {
      var kick2 = groups.filter(function (g) { return g.n === 1; }).map(function (g) { return g.v; });
      return [2, pairs[0].v, pairs[1].v, kick2[0] || 0];
    }
    if (pairs.length === 1) {
      var kick3 = groups.filter(function (g) { return g.n === 1; }).map(function (g) { return g.v; });
      kick3.sort(function (a, b) { return b - a; });
      return [1, pairs[0].v, kick3[0] || 0, kick3[1] || 0, kick3[2] || 0];
    }
    return [0].concat(vals);
  }
  function cmpEv(a, b) {
    var n = Math.max(a.length, b.length);
    for (var i = 0; i < n; i++) { var x = a[i] || 0, y = b[i] || 0; if (x !== y) return x - y; }
    return 0;
  }
  function choose5(arr, k, start, cur, out) {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (var i = start; i <= arr.length - (k - cur.length); i++) { cur.push(arr[i]); choose5(arr, k, i + 1, cur, out); cur.pop(); }
  }
  function bestHand(cards) {
    if (!cards || cards.length < 5) return { ev: [0, 0, 0, 0, 0], cards: [], cat: 0 };
    if (cards.length === 5) { var ev5 = evalFive(cards); return { ev: ev5, cards: cards.slice(), cat: ev5[0] }; }
    var combos = []; choose5(cards, 5, 0, [], combos);
    var bestEv = null, bestCards = null;
    for (var i = 0; i < combos.length; i++) {
      var ev = evalFive(combos[i]);
      if (!bestEv || cmpEv(ev, bestEv) > 0) { bestEv = ev; bestCards = combos[i]; }
    }
    return { ev: bestEv, cards: bestCards, cat: bestEv[0] };
  }
  function handName(cat) { var n = Number(cat); if (!isFinite(n) || n < 0 || n > 8) n = 0; return T('gs.poker.hand' + n); }
  function handPoints(cat) { return HAND_POINTS[clamp(cat, 0, 8)]; }

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'pk-wrap';
  wrap.innerHTML =
    '<canvas class="pk-felt" id="pk-felt" aria-hidden="true"></canvas>' +
    '<div class="pk-hud">' +
    '  <span class="pk-hud-table" id="pk-table">--</span>' +
    '  <span>' + T('gs.poker.score') + ' <b class="pk-num" id="pk-score">0</b></span>' +
    '  <span>' + T('gs.poker.ai') + ' <b class="pk-num" id="pk-aiscore">0</b></span>' +
    '  <span id="pk-round"></span>' +
    '  <span>' + T('gs.poker.best') + ' <b class="pk-best" id="pk-best">0</b></span>' +
    '  <button class="pk-pause-btn" id="pk-pause" type="button" aria-label="' + T('gs.poker.pause') + '">' +
    '    <span class="pk-ico">' + SVG_PAUSE + '</span><span>' + T('gs.poker.pause') + '</span>' +
    '  </button>' +
    '</div>' +
    '<div class="pk-side ai" id="pk-ai-side"><div class="pk-label" id="pk-ailabel"></div><div class="pk-hand" id="pk-ai"></div></div>' +
    '<div class="pk-mid"><div class="pk-board" id="pk-board"></div>' +
    '  <div class="pk-winbox" id="pk-winbox"><span class="pk-winsic"></span>' + T('gs.poker.winLabel') + ' <b id="pk-win">0</b></div>' +
    '</div>' +
    '<div class="pk-side me" id="pk-me-side"><div class="pk-label">' + T('gs.poker.yourHand') + '</div><div class="pk-hand" id="pk-me"></div></div>' +
    '<div class="pk-msg" id="pk-msg"></div>' +
    '<div class="pk-controls">' +
    '  <button class="btn green" id="pk-a" type="button"></button>' +
    '  <button class="btn yellow" id="pk-b" type="button"></button>' +
    '  <button class="btn pink" id="pk-c" type="button"></button>' +
    '</div>' +
    '<div class="pk-controls pk-controls-sub">' +
    '  <button class="btn purple" id="pk-replay" type="button"><span class="pk-ico">' + SVG_REPLAY + '</span>' + T('gs.poker.replay') + '</button>' +
    '  <button class="btn" id="pk-restart" type="button">' + T('gs.poker.restart') + '</button>' +
    '</div>' +
    '<div class="pk-result" id="pk-result"><div class="pk-result-box">' +
    '  <div class="pk-result-title" id="pk-rtitle"></div>' +
    '  <div class="pk-result-sub" id="pk-rsub"></div>' +
    '  <div class="pk-result-stats" id="pk-rstats"></div>' +
    '  <div class="pk-result-btns">' +
    '    <button class="btn green" id="pk-next" type="button">' + T('gs.poker.btnNext') + '</button>' +
    '    <button class="btn green" id="pk-again" type="button" style="display:none">' + T('gs.poker.again') + '</button>' +
    '    <button class="btn purple" id="pk-replay-r" type="button">' + T('gs.poker.resultReplay') + '</button>' +
    '    <button class="btn yellow" id="pk-change" type="button">' + T('gs.poker.changeTableAgain') + '</button>' +
    '  </div>' +
    '</div></div>' +
    '<div class="pk-overlay" id="pk-select" role="dialog" aria-modal="true" aria-labelledby="pk-select-title">' +
    '  <div class="pk-panel pk-panel-wide">' +
    '    <div class="pk-panel-kicker">' + T('gs.poker.tableKicker') + '</div>' +
    '    <div class="pk-panel-title" id="pk-select-title">' + T('gs.poker.levelTitle') + '</div>' +
    '    <div class="pk-panel-sub">' + T('gs.poker.levelSub') + '</div>' +
    '    <div class="pk-tables" id="pk-tables"></div>' +
    '    <div class="pk-panel-foot">' + T('gs.poker.levelHint') + '</div>' +
    '  </div>' +
    '</div>' +
    '<div class="pk-overlay" id="pk-pause-panel" role="dialog" aria-modal="true" aria-labelledby="pk-pause-title">' +
    '  <div class="pk-panel pk-panel-sm">' +
    '    <div class="pk-panel-title" id="pk-pause-title">' + T('gs.poker.pauseTitle') + '</div>' +
    '    ' + '<div class="pk-panel-sub">' + T('gs.poker.pauseSub') + '</div>' +
    '    <div class="pk-panel-btns">' +
    '      <button class="btn green" id="pk-resume" type="button">' + T('gs.poker.resume') + '</button>' +
    '      <button class="btn purple" id="pk-p-replay" type="button">' + T('gs.poker.replay') + '</button>' +
    '      <button class="btn yellow" id="pk-p-table" type="button">' + T('gs.poker.changeLevel') + '</button>' +
    '      <button class="btn pink" id="pk-p-restart" type="button">' + T('gs.poker.restart') + '</button>' +
    '    </div><div class="pk-key-hint">' + T('gs.poker.keyHint') + '</div>' +
    '  </div>' +
    '</div>' +
    '<div class="pk-overlay pk-overlay-replay" id="pk-replay-panel" role="dialog" aria-modal="true" aria-labelledby="pk-replay-title">' +
    '  <div class="pk-panel pk-panel-wide">' +
    '    <div class="pk-panel-head"><div>' +
    '      <div class="pk-panel-title" id="pk-replay-title">' + T('gs.poker.replayTitle') + '</div>' +
    '      <div class="pk-panel-sub" id="pk-replay-sub"></div></div>' +
    '      <button class="pk-icon-btn" id="pk-replay-close" type="button" aria-label="' + T('gs.poker.replayClose') + '">' + SVG_CLOSE + '</button>' +
    '    </div>' +
    '    <div class="pk-replay-body">' +
    '      <div class="pk-replay-side"><div class="pk-replay-list" id="pk-replay-list"></div>' +
    '        <div class="pk-replay-nav">' +
    '          <button class="pk-icon-btn" id="pk-replay-prev" type="button" aria-label="' + T('gs.poker.replayPrev') + '">' + SVG_LEFT + '</button>' +
    '          <button class="pk-icon-btn" id="pk-replay-next" type="button" aria-label="' + T('gs.poker.replayNext') + '">' + SVG_RIGHT + '</button>' +
    '        </div></div>' +
    '      <div class="pk-replay-detail" id="pk-replay-detail"></div>' +
    '    </div>' +
    '  </div>' +
    '</div>';
  root.appendChild(wrap);

  var $ = function (id) { return wrap.querySelector('#' + id) || document.getElementById(id); };
  var chipsEl = $('pk-score'), aiChipsEl = $('pk-aiscore'), bestEl = $('pk-best'),
      tableEl = $('pk-table'), roundEl = $('pk-round'),
      aiEl = $('pk-ai'), meEl = $('pk-me'), boardEl = $('pk-board'),
      aiLabel = $('pk-ailabel'), potEl = $('pk-win'), potBox = $('pk-winbox'),
      msg = $('pk-msg'), aBtn = $('pk-a'), bBtn = $('pk-b'), cBtn = $('pk-c'),
      restartBtn = $('pk-restart'), replayBtn = $('pk-replay'), pauseBtn = $('pk-pause'),
      resultEl = $('pk-result'), rTitle = $('pk-rtitle'), rSub = $('pk-rsub'),
      rStats = $('pk-rstats'), nextBtn = $('pk-next'), againBtn = $('pk-again'),
      replayRBtn = $('pk-replay-r'), changeBtn = $('pk-change'),
      selectEl = $('pk-select'), tablesEl = $('pk-tables'),
      pauseEl = $('pk-pause-panel'), resumeBtn = $('pk-resume'),
      pReplayBtn = $('pk-p-replay'), pTableBtn = $('pk-p-table'), pRestartBtn = $('pk-p-restart'),
      replayEl = $('pk-replay-panel'), replaySub = $('pk-replay-sub'),
      replayList = $('pk-replay-list'), replayDetail = $('pk-replay-detail'),
      replayCloseBtn = $('pk-replay-close'), replayPrevBtn = $('pk-replay-prev'), replayNextBtn = $('pk-replay-next');
  var feltCanvas = $('pk-felt'), fctx = feltCanvas ? feltCanvas.getContext('2d') : null;

  if (document.body) { document.body.appendChild(selectEl); document.body.appendChild(pauseEl); document.body.appendChild(replayEl); }
  function syncOverlayTop() {
    var header = document.querySelector('.shell-header');
    var offset = header ? Math.max(0, Math.round(header.getBoundingClientRect().height)) : 0;
    [selectEl, pauseEl, replayEl].forEach(function (el) { if (el) el.style.top = offset + 'px'; });
  }
  function setMsg(text, color) { msg.textContent = text; msg.style.color = color || ''; }
  function bump(el) { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  /* ---------- 卡牌渲染 ---------- */
  function cardMarkup(c, up, cls) {
    if (!c) return '<span class="pk-card empty"></span>';
    var k = 'pk-card' + (isRed(c) ? ' red' : '') + (up ? '' : ' down') + (cls ? ' ' + cls : '');
    return '<span class="' + k + '" aria-label="' + (up ? c.r + c.s : 'back') + '">' +
      '<span class="pk-inner"><span class="pk-face">' +
      '<span class="pk-r tl">' + c.r + '</span><span class="pk-s">' + c.s + '</span>' +
      '<span class="pk-r br">' + c.r + '</span>' +
      '</span><span class="pk-back"><span>✦</span></span></span></span>';
  }
  function renderCards(container, cards, opts) {
    opts = opts || {};
    var html = '';
    var i;
    for (i = 0; i < cards.length; i++) {
      var cls = (opts.swap && selected.indexOf(i) >= 0) ? 'sel' : '';
      html += cardMarkup(cards[i], opts.up !== false, cls);
    }
    var slots = opts.slots || 0;
    for (i = cards.length; i < slots; i++) html += '<span class="pk-card empty"></span>';
    container.innerHTML = html;
    if (opts.swap) {
      Array.prototype.forEach.call(container.querySelectorAll('.pk-card'), function (el, idx) {
        if (idx >= cards.length) return;
        el.style.cursor = 'pointer';
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-pressed', selected.indexOf(idx) >= 0 ? 'true' : 'false');
        el.addEventListener('click', function () { toggleSwap(idx); });
        el.addEventListener('keydown', function (e) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); toggleSwap(idx); } });
      });
    }
  }
  function toggleSwap(idx) {
    if (stage !== 'swap') return;
    var at = selected.indexOf(idx);
    if (at >= 0) selected.splice(at, 1);
    else if (selected.length < 2) selected.push(idx);
    else { setMsg(T('gs.poker.swapHint').replace('{n}', '2')); return; }
    renderCards(meEl, playerCards, { swap: true, slots: 2 });
    setMsg(tr('gs.poker.swapHint', { n: selected.length }));
    if (window.Arcade && Arcade.audio) Arcade.audio.play('ui');
  }

  /* ---------- 牌桌底纹 ---------- */
  function drawFelt() {
    if (!feltCanvas || !fctx) return;
    var r = wrap.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (feltCanvas.width !== w || feltCanvas.height !== h) { feltCanvas.width = w; feltCanvas.height = h; }
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var W = r.width, H = r.height;
    var g = fctx.createRadialGradient(W / 2, H / 3, 10, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#16463a'); g.addColorStop(0.55, '#0c3228'); g.addColorStop(1, '#061d17');
    fctx.fillStyle = g; fctx.fillRect(0, 0, W, H);
    fctx.strokeStyle = 'rgba(216,178,106,.18)'; fctx.lineWidth = 1;
    var inset = 7, rad = 16;
    fctx.beginPath();
    fctx.moveTo(inset + rad, inset); fctx.lineTo(W - inset - rad, inset);
    fctx.quadraticCurveTo(W - inset, inset, W - inset, inset + rad);
    fctx.lineTo(W - inset, H - inset - rad); fctx.quadraticCurveTo(W - inset, H - inset, W - inset - rad, H - inset);
    fctx.lineTo(inset + rad, H - inset); fctx.quadraticCurveTo(inset, H - inset, inset, H - inset - rad);
    fctx.lineTo(inset, inset + rad); fctx.quadraticCurveTo(inset, inset, inset + rad, inset);
    fctx.closePath(); fctx.stroke();
  }

  /* ---------- 渲染 ---------- */
  function render() {
    chipsEl.textContent = String(score);
    aiChipsEl.textContent = String(aiScore);
    bestEl.textContent = String(best);
    potEl.textContent = String(playerCards && playerCards.length === 2 ? handPoints(bestHand(playerCards.concat(boardCards || [])).cat) : 0);
    tableEl.textContent = levelName();
    roundEl.textContent = tr('gs.poker.round', { n: Math.min(handNo, MAX_HANDS) });
    aiLabel.textContent = T('gs.poker.aiLabel') + (stage === 'done' ? '' : ' · ' + (aiCards ? aiCards.length : 0));
    renderCards(aiEl, aiCards || [], { up: stage === 'done', slots: 2 });
    renderCards(meEl, playerCards || [], { swap: stage === 'swap', slots: 2 });
    var boardSlots = [0, 3, 4, 5, 2][stage === 'swap' ? 0 : (stage === 'flop' ? 1 : stage === 'turn' ? 2 : stage === 'river' || stage === 'done' ? 3 : 0)];
    renderCards(boardEl, boardCards || [], { slots: boardSlots });
    renderControls();
    drawFelt();
  }
  function renderControls() {
    var list = [];
    if (stage === 'swap') {
      list.push({ id: 'a', label: tr('gs.poker.btnSwap', { n: selected.length }), cls: 'green', act: doSwap });
      list.push({ id: 'b', label: T('gs.poker.btnSkip'), cls: 'yellow', act: function () { selected = []; doSwap(); } });
    } else if (stage === 'flop') {
      list.push({ id: 'a', label: T('gs.poker.btnTurn'), cls: 'green', act: advance });
    } else if (stage === 'turn') {
      list.push({ id: 'a', label: T('gs.poker.btnRiver'), cls: 'green', act: advance });
    } else if (stage === 'river') {
      list.push({ id: 'a', label: T('gs.poker.btnShow'), cls: 'yellow', act: showdown });
    } else if (stage === 'done') {
      list.push({ id: 'a', label: T('gs.poker.btnNext'), cls: 'green', act: nextHand });
    }
    [[aBtn, 'a'], [bBtn, 'b'], [cBtn, 'c']].forEach(function (pair) {
      var el = pair[0], key = pair[1], cfg = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === key) cfg = list[i];
      if (!cfg) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.textContent = cfg.label;
      el.className = 'btn ' + (cfg.cls || '');
      el.disabled = !!cfg.disabled;
      el.onclick = cfg.act;
    });
  }

  /* ---------- 流程 ---------- */
  function startNewHand() {
    deck = buildDeck();
    playerCards = [draw(), draw()];
    aiCards = [draw(), draw()];
    boardCards = [];
    stage = 'swap';
    selected = [];
    resultVisible = false;
    resultEl.classList.remove('show');
    hideReplay();
    setMsg(T('gs.poker.handStart'));
    render();
    writeSave();
  }
  function doSwap() {
    if (stage !== 'swap') return;
    var swapped = selected.slice();
    for (var i = 0; i < swapped.length; i++) {
      var idx = swapped[i];
      var nv = draw();
      var old = playerCards[idx];
      playerCards[idx] = nv;
      deck.push({ s: old.s, r: old.r, uid: ++uidSeq });
    }
    aiSwap();
    selected = [];
    stage = 'flop';
    boardCards = [draw(), draw(), draw()];
    setMsg(T('gs.poker.flopMsg'));
    if (window.Arcade && Arcade.audio) Arcade.audio.play('rotate');
    render();
    writeSave();
  }
  function aiSwap() {
    var rate = level.swapRate, smart = level.smart;
    var counts = {};
    aiCards.forEach(function (c) { counts[c.r] = (counts[c.r] || 0) + 1; });
    var hasPair = false;
    for (var k in counts) if (counts[k] >= 2) hasPair = true;
    var want = 0;
    if (!hasPair) want = Math.random() < rate ? (smart > 0.6 ? 2 : 1) : 1;
    else if (Math.random() > smart) want = 1;
    want = clamp(want, 0, 2);
    for (var i = 0; i < want; i++) {
      var idx = Math.floor(Math.random() * 2);
      var nv = draw(), old = aiCards[idx];
      aiCards[idx] = nv;
      deck.push({ s: old.s, r: old.r, uid: ++uidSeq });
    }
  }
  function advance() {
    if (stage !== 'flop' && stage !== 'turn') return;
    boardCards.push(draw());
    if (stage === 'flop') { stage = 'turn'; setMsg(T('gs.poker.turnMsg')); }
    else { stage = 'river'; setMsg(T('gs.poker.riverMsg')); }
    if (window.Arcade && Arcade.audio) Arcade.audio.play('ui');
    render();
    writeSave();
  }
  function showdown() {
    if (stage !== 'river') return;
    stage = 'done';
    var p = bestHand(playerCards.concat(boardCards));
    var a = bestHand(aiCards.concat(boardCards));
    var cmp = cmpEv(p.ev, a.ev);
    var gain = 0, tag = 'draw';
    if (cmp > 0) { gain = handPoints(p.cat); winCount++; streak++; tag = 'win'; }
    else if (cmp < 0) { gain = Math.max(4, Math.floor(handPoints(a.cat) / 5)); loseCount++; streak = 0; tag = 'lose'; }
    else { gain = Math.floor(handPoints(p.cat) / 2); drawCount++; streak = 0; tag = 'draw'; }
    var combo = 0;
    if (tag === 'win' && streak >= 2) { combo = Math.min(50, (streak - 1) * 10); gain += combo; }
    score += gain;
    if (tag === 'win') aiScore += Math.max(4, Math.floor(handPoints(a.cat) / 5));
    else if (tag === 'lose') aiScore += handPoints(a.cat);
    else aiScore += Math.floor(handPoints(a.cat) / 2);

    var rec = {
      n: handNo, t: levelName(), tag: tag, gain: gain,
      p: playerCards.map(function (c) { return { s: c.s, r: c.r }; }),
      a: aiCards.map(function (c) { return { s: c.s, r: c.r }; }),
      b: boardCards.map(function (c) { return { s: c.s, r: c.r }; }),
      pc: p.cat, ac: a.cat, combo: combo
    };
    handHistory.push(rec);
    if (handHistory.length > MAX_HISTORY) handHistory.shift();

    rTitle.textContent = tag === 'win' ? T('gs.poker.win') : (tag === 'lose' ? T('gs.poker.lose') : T('gs.poker.draw'));
    rTitle.style.color = tag === 'win' ? 'var(--neon-yellow)' : (tag === 'lose' ? 'var(--neon-pink)' : 'var(--neon-cyan)');
    rSub.innerHTML = tr('gs.poker.yourBest', { h: handName(p.cat) }) + '<br>' + tr('gs.poker.aiBest', { h: handName(a.cat) }) +
      '<br><b style="color:var(--neon-yellow)">' + tr('gs.poker.gain', { n: gain }) + '</b>' +
      (combo ? '<br>' + tr('gs.poker.comboBonus', { n: streak, p: combo }) : '');
    rStats.innerHTML = '<span>' + tr('gs.poker.statScore', { n: score }) + '</span>' +
      '<span>' + tr('gs.poker.statTable', { t: levelName() }) + '</span>';
    render();
    resultEl.classList.add('show');
    resultVisible = true;
    if (window.Arcade && Arcade.audio) Arcade.audio.play(tag === 'win' ? 'win' : (tag === 'lose' ? 'back' : 'coin'));
    if (window.Arcade && Arcade.fx && tag === 'win') Arcade.fx.centerBurst('var(--neon-yellow)', 22);
    writeSave();
  }
  function nextHand() {
    if (handNo >= MAX_HANDS) { finish(); return; }
    handNo++;
    startNewHand();
  }
  function finish() {
    stage = 'over';
    submitRound();
    rTitle.textContent = T('gs.poker.resultTitle');
    rTitle.style.color = 'var(--neon-yellow)';
    rSub.textContent = tr('gs.poker.resultSub', { n: score });
    rStats.innerHTML = '<span>' + tr('gs.poker.statScore', { n: score }) + '</span>' +
      '<span>' + tr('gs.poker.statHands', { n: MAX_HANDS }) + '</span>' +
      '<span>' + tr('gs.poker.statWin', { w: winCount, l: loseCount, d: drawCount }) + '</span>' +
      '<span>' + tr('gs.poker.statTable', { t: levelName() }) + '</span>';
    nextBtn.style.display = 'none';
    againBtn.style.display = '';
    resultEl.classList.add('show');
    resultVisible = true;
    if (window.Arcade && Arcade.audio) Arcade.audio.play('win');
    if (window.Arcade && Arcade.fx) Arcade.fx.centerBurst('var(--neon-yellow)', 40);
    clearSave();
  }
  function clearSave() { if (window.Arcade && Arcade.savegame) Arcade.savegame.clear(); }
  function resetMatch(l) {
    level = l || level;
    score = 0; aiScore = 0; streak = 0; winCount = 0; loseCount = 0; drawCount = 0;
    handNo = 1; handHistory = []; replayIdx = -1;
    nextBtn.style.display = '';
    againBtn.style.display = 'none';
    resultEl.classList.remove('show');
    resultVisible = false;
    startNewHand();
  }
  function openLevel() { levelOpen = true; renderLevelCards(); selectEl.classList.add("show"); }
  function closeLevel() { levelOpen = false; selectEl.classList.remove("show"); }
  function renderLevelCards() {
    tablesEl.innerHTML = LEVELS.map(function (l, i) {
      return '<button type="button" class="pk-table-card tier-' + l.id + '" data-level="' + l.id + '">' +
        '<span class="pk-table-ico">' + ICON_LEVEL[l.id] + '</span>' +
        '<b>' + T(LEVEL_I18N[l.id]) + '</b>' +
        '<small>' + T(LEVEL_D_I18N[l.id]) + '</small></button>';
    }).join('');
    Array.prototype.forEach.call(tablesEl.querySelectorAll('.pk-table-card'), function (b) {
      b.addEventListener('click', function () { closeLevel(); resetMatch(levelById(b.getAttribute('data-level'))); });
    });
  }
  function openPause() { pauseEl.classList.add("show"); paused = true; }
  function closePause() { pauseEl.classList.remove("show"); paused = false; }

  /* ---------- 复盘 ---------- */
  function renderReplayList() {
    if (!handHistory.length) { replayList.innerHTML = '<div class="pk-replay-empty">' + T('gs.poker.replayEmpty') + '</div>'; replayDetail.innerHTML = ''; return; }
    replayList.innerHTML = handHistory.map(function (r, i) {
      var tag = r.tag === 'win' ? T('gs.poker.replayTagWin') : (r.tag === 'lose' ? T('gs.poker.replayTagLose') : T('gs.poker.replayTagDraw'));
      return '<button type="button" class="pk-replay-hand ' + r.tag + (i === replayIdx ? ' on' : '') + '" data-i="' + i + '">' +
        '<b>#' + r.n + ' · ' + tag + '</b><span>+' + r.gain + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(replayList.querySelectorAll('.pk-replay-hand'), function (b) {
      b.addEventListener('click', function () { replayIdx = parseInt(b.getAttribute('data-i'), 10); renderReplayList(); });
    });
    var r = handHistory[replayIdx];
    if (!r) { replayDetail.innerHTML = ''; return; }
    var tag = r.tag === 'win' ? T('gs.poker.replayTagWin') : (r.tag === 'lose' ? T('gs.poker.replayTagLose') : T('gs.poker.replayTagDraw'));
    replayDetail.innerHTML =
      '<div class="pk-rp-meta">' + tr('gs.poker.replayMeta', { n: r.n, s: r.gain, t: r.t }) + '</div>' +
      '<div class="pk-rp-row"><span>' + T('gs.poker.yourHand') + '</span><div class="pk-rp-hand">' +
        r.p.map(function (c) { return cardMarkup(c, true); }).join('') + '</div></div>' +
      '<div class="pk-rp-row"><span>' + T('gs.poker.board') + '</span><div class="pk-rp-hand">' +
        r.b.map(function (c) { return cardMarkup(c, true); }).join('') + '</div></div>' +
      '<div class="pk-rp-row"><span>' + T('gs.poker.aiLabel') + '</span><div class="pk-rp-hand">' +
        r.a.map(function (c) { return cardMarkup(c, true); }).join('') + '</div></div>' +
      '<div class="pk-rp-result">' + T('gs.poker.replayResult') + '：' + tag + ' · ' + handName(r.pc) + ' vs ' + handName(r.ac) + '</div>';
  }
  function showReplay(fromPause) {
    replayFromPause = !!fromPause;
    replayIdx = handHistory.length - 1;
    replaySub.textContent = tr('gs.poker.replaySub', { n: handHistory.length });
    renderReplayList();
    replayEl.classList.add("show");
    replayOpen = true;
  }
  function hideReplay() { replayEl.classList.remove("show"); replayOpen = false; }

  /* ---------- 存档 ---------- */
  if (window.Arcade && Arcade.savegame) {
    Arcade.savegame.setup({
      id: 'poker',
      collect: function () {
        if (stage === 'over') return null;
        return { v: 5, level: level.id, score: score, aiScore: aiScore, streak: streak,
          win: winCount, lose: loseCount, draw: drawCount, handNo: handNo,
          stage: stage, deck: deck, player: playerCards, ai: aiCards, board: boardCards,
          history: handHistory };
      },
      apply: function (s) {
        if (!s || typeof s !== 'object' || s.v !== 5) return false;
        if (!cardsSafe(s.player) || s.player.length !== 2) return false;
        if (!cardsSafe(s.ai) || s.ai.length !== 2) return false;
        if (!cardsSafe(s.board) || s.board.length > 5) return false;
        level = levelById(s.level);
        score = Math.max(0, Math.floor(s.score) || 0);
        aiScore = Math.max(0, Math.floor(s.aiScore) || 0);
        streak = Math.max(0, Math.floor(s.streak) || 0);
        winCount = Math.max(0, Math.floor(s.win) || 0);
        loseCount = Math.max(0, Math.floor(s.lose) || 0);
        drawCount = Math.max(0, Math.floor(s.draw) || 0);
        handNo = clamp(Math.floor(s.handNo) || 1, 1, MAX_HANDS);
        stage = ['swap', 'flop', 'turn', 'river', 'done'].indexOf(s.stage) >= 0 ? s.stage : 'swap';
        deck = Array.isArray(s.deck) && cardsSafe(s.deck) ? normCards(s.deck) : buildDeck();
        playerCards = normCards(s.player); aiCards = normCards(s.ai); boardCards = normCards(s.board);
        handHistory = Array.isArray(s.history) ? s.history.slice(-MAX_HISTORY) : [];
        selected = []; resultVisible = false;
        resultEl.classList.remove('show');
        refreshBest();
        setMsg(T('gs.poker.resumeMsg'));
        render();
        return true;
      }
    });
  }

  /* ---------- 交互 ---------- */
  pauseBtn.addEventListener('click', openPause);
  resumeBtn.addEventListener('click', closePause);
  pReplayBtn.addEventListener('click', function () { closePause(); showReplay(true); });
  pTableBtn.addEventListener('click', function () { closePause(); openLevel(); });
  pRestartBtn.addEventListener('click', function () { closePause(); resetMatch(); });
  restartBtn.addEventListener('click', function () { resetMatch(); });
  replayBtn.addEventListener('click', function () { showReplay(false); });
  replayRBtn.addEventListener('click', function () { showReplay(false); });
  changeBtn.addEventListener('click', function () { openLevel(); });
  replayCloseBtn.addEventListener('click', function () {
    hideReplay();
    if (replayFromPause) { replayFromPause = false; openPause(); }
  });
  replayPrevBtn.addEventListener('click', function () { replayIdx = clamp(replayIdx - 1, 0, handHistory.length - 1); renderReplayList(); });
  replayNextBtn.addEventListener('click', function () { replayIdx = clamp(replayIdx + 1, 0, handHistory.length - 1); renderReplayList(); });

  function onKey(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (document.querySelector('.tut-overlay')) return;
    if (e.code === 'Escape') {
      if (replayOpen) { replayCloseBtn.click(); return; }
      if (levelOpen) { closeLevel(); return; }
      if (resultVisible) return;
      if (paused) closePause(); else openPause();
      return;
    }
    if (levelOpen) {
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
        var idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
        closeLevel(); resetMatch(LEVELS[idx]);
      }
      return;
    }
    if (paused || replayOpen) return;
    if (e.code === 'Digit1' || e.code === 'Digit2') { e.preventDefault(); toggleSwap(e.code === 'Digit1' ? 0 : 1); return; }
    if (e.code === 'Space') {
      e.preventDefault();
      if (stage === 'swap') doSwap(); else if (stage === 'flop' || stage === 'turn') advance(); else if (stage === 'river') showdown(); else if (stage === 'done') nextHand();
      return;
    }
    if (e.code === 'KeyS') { e.preventDefault(); if (stage === 'river') showdown(); return; }
    if (e.code === 'KeyN') { e.preventDefault(); if (stage === 'done') nextHand(); }
  }
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', drawFelt);
  window.GAME_RESTART = function () { resetMatch(); };

  /* QA 钩子 */
  if (/(?:^|[?&])qa=1(?:&|$)/.test(location.search)) {
    window.__qa = {
      state: function () { return { level: level.id, stage: stage, handNo: handNo, score: score, aiScore: aiScore,
        p: playerCards.map(function (c) { return c.r + c.s; }), a: aiCards.map(function (c) { return c.r + c.s; }),
        board: boardCards.map(function (c) { return c.r + c.s; }), win: winCount, lose: loseCount, draw: drawCount,
        history: handHistory.length, best: best }; },
      start: function (lv) { closeLevel(); resetMatch(lv ? levelById(lv) : level); return this.state(); },
      select: function (i) { toggleSwap(i); return this.state(); },
      act: function () {
        if (stage === 'swap') doSwap(); else if (stage === 'flop' || stage === 'turn') advance();
        else if (stage === 'river') showdown(); else if (stage === 'done') nextHand();
        return this.state();
      },
      show: function () { showdown(); return this.state(); },
      next: function () { nextHand(); return this.state(); },
      setCards: function (p, a, b) {
        playerCards = normCards(p); aiCards = normCards(a); boardCards = normCards(b);
        stage = 'river'; render(); return this.state();
      }
    };
  }

  /* 启动 */
  refreshBest();
  syncOverlayTop();
  openLevel();
  render();
})();
