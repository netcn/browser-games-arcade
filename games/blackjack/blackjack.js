/* 21点 Blackjack —— 比点计分版
   无下注 / 无筹码 / 无赔付 / 无保险 / 无边注 / 无锦标赛筹码排名。
   保留：要牌/停牌/加倍/分牌、算牌训练、基本策略提示。 */
window.GAME_TUTORIAL_STEPS = [
  { t: T('gs.blackjack.tut1t'), d: T('gs.blackjack.tut1') },
  { t: T('gs.blackjack.tut2t'), d: T('gs.blackjack.tut2') },
  { t: T('gs.blackjack.tut3t'), d: T('gs.blackjack.tut3') },
  { t: T('gs.blackjack.tut4t'), d: T('gs.blackjack.tut4') }
];

(function () {
  var root = document.getElementById('game-root');
  if (!root) return;

  var SUITS = ['♠', '♥', '♦', '♣'];
  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var DECKS = 4;
  var MAX_HANDS = 10;
  var POINTS = { win: 15, blackjack: 25, push: 8, lose: 3 };
  var MODE_NORMAL = 'normal', MODE_TRAIN = 'training', MODE_COUNT = 'counting';
  var uidSeq = 0;

  function rankNum(r) { if (r === 'A') return 11; if (r === 'J' || r === 'Q' || r === 'K') return 10; return parseInt(r, 10); }
  function handValue(cards) {
    var sum = 0, aces = 0;
    for (var i = 0; i < (cards ? cards.length : 0); i++) {
      if (cards[i].r === 'A') { aces++; sum += 1; } else sum += rankNum(cards[i].r);
    }
    if (aces && sum + 10 <= 21) return { v: sum + 10, soft: true };
    return { v: sum, soft: false };
  }
  function isRed(c) { return c && (c.s === '♥' || c.s === '♦'); }
  function isPair(cards) { return !!(cards && cards.length === 2 && cards[0].r === cards[1].r); }
  function cardSafe(c) { return c && typeof c.s === 'string' && typeof c.r === 'string' && SUITS.indexOf(c.s) >= 0 && RANKS.indexOf(c.r) >= 0; }
  function cardsSafe(a) { if (!Array.isArray(a)) return false; for (var i = 0; i < a.length; i++) if (!cardSafe(a[i])) return false; return true; }
  function normCards(a) { return (Array.isArray(a) ? a : []).filter(cardSafe).map(function (c) { return { s: c.s, r: c.r, uid: ++uidSeq }; }); }
  function hiLoValue(c) {
    if (!c) return 0;
    var r = c.r;
    if (r === 'A' || r === '10' || r === 'J' || r === 'Q' || r === 'K') return -1;
    var n = parseInt(r, 10);
    return (n >= 2 && n <= 6) ? 1 : 0;
  }

  /* 简化基本策略 */
  function basicAction(cards, dealerUp, canDouble, canSplit) {
    if (!cards || !cards.length || !dealerUp) return 'stand';
    if (canSplit && isPair(cards)) {
      var pr = rankNum(cards[0].r);
      if (pr === 8 || pr === 11) return 'split';
      if (pr === 9 && dealerUp.r !== '7' && dealerUp.r !== 'A' && rankNum(dealerUp.r) < 10) return 'split';
    }
    var hv = handValue(cards), d = rankNum(dealerUp.r);
    if (hv.soft) {
      if (hv.v >= 19) return 'stand';
      if (hv.v === 18) return d >= 9 ? 'hit' : 'stand';
      return 'hit';
    }
    if (hv.v >= 17) return 'stand';
    if (hv.v >= 13 && hv.v <= 16) return d <= 6 ? 'stand' : 'hit';
    if (hv.v === 12) return (d >= 4 && d <= 6) ? 'stand' : 'hit';
    if (hv.v === 11) return canDouble ? 'double' : 'hit';
    if (hv.v === 10) return canDouble ? 'double' : 'hit';
    if (hv.v === 9) return (d >= 3 && d <= 6) ? (canDouble ? 'double' : 'hit') : 'hit';
    return 'hit';
  }

  var mode = MODE_NORMAL;
  var deck, dealer, hands, handIndex, hidden;
  var runningCount, handNo, score, winCount, loseCount, drawCount, phase;
  var busy = false, paused = false, resultVisible = false;
  var trainStats = { total: 0, correct: 0 };
  var roundToken = 0, timers = [];

  function tr(key, vars) {
    var s = T(key);
    if (vars) for (var k in vars) if (Object.prototype.hasOwnProperty.call(vars, k)) s = s.replace('{' + k + '}', vars[k]);
    return s;
  }
  function audio(n) { if (window.Arcade && Arcade.audio) Arcade.audio.play(n); }
  function refreshBest() { return (window.Arcade && Arcade.storage) ? (Arcade.storage.getBest('blackjack') || 0) : 0; }
  function submit() { if (window.Arcade && Arcade.shell) Arcade.shell.submitScore(score); }
  function later(fn, delay) { var t = setTimeout(fn, delay); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function currentHand() { return hands && hands[handIndex]; }

  function buildDeck() {
    var d = [];
    for (var i = 0; i < DECKS; i++) for (var s = 0; s < SUITS.length; s++) for (var r = 0; r < RANKS.length; r++) d.push({ s: SUITS[s], r: RANKS[r], uid: ++uidSeq });
    for (var j = d.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)); var x = d[j]; d[j] = d[k]; d[k] = x; }
    return d;
  }
  function draw() { if (!deck || !deck.length) deck = buildDeck(); return deck.pop(); }

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'bj-wrap';
  wrap.innerHTML =
    '<div class="bj-stats">' +
    '  <span>' + T('gs.blackjack.scoreLabel') + ' <b class="bj-chips" id="bj-score">0</b></span>' +
    '  <span>' + T('gs.blackjack.best') + ' <b class="bj-best" id="bj-best">0</b></span>' +
    '  <span class="bj-goal-wrap">' + T('gs.blackjack.goal') + ' <b id="bj-round">1 / 10</b></span>' +
    '  <button type="button" class="bj-mini bj-pausebtn" id="bj-pause-btn">' + T('gs.blackjack.pause') + '</button>' +
    '</div>' +
    '<div class="bj-modes" id="bj-modes">' +
    '  <button type="button" class="bj-mode active" data-mode="' + MODE_NORMAL + '">' + T('gs.blackjack.modeNormal') + '<small>' + T('gs.blackjack.modeNormalD') + '</small></button>' +
    '  <button type="button" class="bj-mode" data-mode="' + MODE_TRAIN + '">' + T('gs.blackjack.modeTraining') + '<small>' + T('gs.blackjack.modeTrainingD') + '</small></button>' +
    '  <button type="button" class="bj-mode" data-mode="' + MODE_COUNT + '">' + T('gs.blackjack.modeTournament') + '<small>' + T('gs.blackjack.modeTournamentD') + '</small></button>' +
    '</div>' +
    '<div class="bj-count hidden" id="bj-count"></div>' +
    '<div class="bj-table" id="bj-table">' +
    '  <canvas class="bj-felt" id="bj-felt" aria-hidden="true"></canvas>' +
    '  <div class="bj-table-in">' +
    '    <div class="bj-side dealer"><div class="bj-side-head"><span>' + T('gs.blackjack.dealer') + '</span><b id="bj-dv">--</b></div>' +
    '      <div class="bj-cards" id="bj-dealer"></div></div>' +
    '    <div class="bj-side player"><div class="bj-side-head"><span>' + T('gs.blackjack.you') + '</span><b id="bj-pv">--</b></div>' +
    '      <div class="bj-cards" id="bj-player"></div></div>' +
    '  </div>' +
    '</div>' +
    '<div class="bj-msg" id="bj-msg" aria-live="polite"></div>' +
    '<div class="bj-hint hidden" id="bj-hint"></div>' +
    '<div class="bj-actions" id="bj-actions">' +
    '  <button type="button" class="btn green" id="bj-hit">' + T('gs.blackjack.hit') + '</button>' +
    '  <button type="button" class="btn yellow" id="bj-stand">' + T('gs.blackjack.stand') + '</button>' +
    '  <button type="button" class="btn" id="bj-double">' + T('gs.blackjack.double') + '</button>' +
    '  <button type="button" class="btn" id="bj-split">' + T('gs.blackjack.split') + '</button>' +
    '  <button type="button" class="btn green" id="bj-deal">' + T('gs.blackjack.replay') + '</button>' +
    '</div>' +
    '<div class="bj-result" id="bj-result"><div class="bj-result-box">' +
    '  <div class="bj-result-title" id="bj-rtitle"></div>' +
    '  <div class="bj-result-sub" id="bj-rsub"></div>' +
    '  <div class="bj-result-btns"><button type="button" class="btn green" id="bj-next">' + T('gs.blackjack.next') + '</button>' +
    '  <button type="button" class="btn yellow" id="bj-again" style="display:none">' + T('gs.blackjack.playAgain') + '</button></div>' +
    '</div></div>' +
    '<div class="bj-overlay" id="bj-pause-panel"><div class="bj-panel">' +
    '  <div class="bj-panel-title">' + T('gs.blackjack.pauseTitle') + '</div>' +
    '  <div class="bj-panel-sub">' + T('gs.blackjack.pauseSub') + '</div>' +
    '  <button type="button" class="btn green" id="bj-resume">' + T('gs.blackjack.resume') + '</button>' +
    '  <button type="button" class="btn pink" id="bj-restart">' + T('gs.blackjack.restart') + '</button>' +
    '  <div class="bj-key-hint">' + T('gs.blackjack.keyHint') + '</div>' +
    '</div></div>';
  root.appendChild(wrap);

  function $(id) { return wrap.querySelector('#' + id); }
  var scoreEl = $('bj-score'), bestEl = $('bj-best'), roundEl = $('bj-round'), countEl = $('bj-count'),
      dealerEl = $('bj-dealer'), playerEl = $('bj-player'), dvEl = $('bj-dv'), pvEl = $('bj-pv'),
      msg = $('bj-msg'), hintEl = $('bj-hint'), modesEl = $('bj-modes'),
      hitBtn = $('bj-hit'), standBtn = $('bj-stand'), doubleBtn = $('bj-double'), splitBtn = $('bj-split'), dealBtn = $('bj-deal'),
      resultEl = $('bj-result'), rTitle = $('bj-rtitle'), rSub = $('bj-rsub'), nextBtn = $('bj-next'), againBtn = $('bj-again'),
      pauseEl = $('bj-pause-panel'), resumeBtn = $('bj-resume'), restartBtn = $('bj-restart'), pauseBtn = $('bj-pause-btn'),
      felt = $('bj-felt'), fctx = felt ? felt.getContext('2d') : null;
  if (document.body) document.body.appendChild(pauseEl);

  function setMsg(text, color) { msg.textContent = text; msg.style.color = color || ''; }
  function show(el) { if (el) el.classList.remove('hidden'); }
  function hide(el) { if (el) el.classList.add('hidden'); }

  /* ---------- 渲染 ---------- */
  function cardMarkup(c, up) {
    if (!c) return '<span class="bj-card empty"></span>';
    return '<span class="bj-card' + (isRed(c) ? ' red' : '') + (up ? '' : ' down') + '">' +
      '<span class="bj-card-inner"><span class="bj-face"><span class="bj-rank tl">' + c.r + '</span>' +
      '<span class="bj-suit">' + c.s + '</span><span class="bj-rank br">' + c.r + '</span></span>' +
      '<span class="bj-back"><span>✦</span></span></span></span>';
  }
  function renderCards(el, cards, up) {
    if (!el) return;
    el.innerHTML = (cards || []).map(function (c) { return cardMarkup(c, up); }).join('');
  }
  function drawFelt() {
    if (!felt || !fctx) return;
    var r = wrap.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (felt.width !== w || felt.height !== h) { felt.width = w; felt.height = h; }
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var W = r.width, H = r.height;
    var g = fctx.createRadialGradient(W / 2, H / 3, 8, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#16483a'); g.addColorStop(0.6, '#0b3329'); g.addColorStop(1, '#061d17');
    fctx.fillStyle = g; fctx.fillRect(0, 0, W, H);
    fctx.strokeStyle = 'rgba(216,178,106,.2)'; fctx.lineWidth = 1;
    fctx.beginPath(); fctx.arc(W / 2, H / 2, Math.min(W, H) * 0.4, 0, Math.PI * 2); fctx.stroke();
  }
  function render() {
    scoreEl.textContent = String(score);
    bestEl.textContent = String(refreshBest());
    roundEl.textContent = Math.min(handNo, MAX_HANDS) + ' / ' + MAX_HANDS;
    renderCards(dealerEl, dealer, !hidden);
    renderCards(playerEl, currentHand() ? currentHand().cards : [], true);
    dvEl.textContent = (!dealer || !dealer.length) ? '--' : (hidden ? rankNum(dealer[0].r) + '+' : String(handValue(dealer).v));
    var h = currentHand();
    pvEl.textContent = h ? handValue(h.cards).v : '--';
    if (mode === MODE_COUNT) {
      show(countEl);
      var decksLeft = deck ? Math.max(1, deck.length / 52) : DECKS;
      countEl.textContent = T('gs.blackjack.countLabel') + ' ' + runningCount + ' · ' +
        tr('gs.blackjack.trueCount', { n: Math.round(runningCount / decksLeft * 10) / 10 });
    } else hide(countEl);
    if (mode === MODE_TRAIN && h && phase === 'player') {
      show(hintEl);
      var act = basicAction(h.cards, dealer && dealer[0], h.cards.length === 2 && !h.doubled, isPair(h.cards) && hands.length < 3);
      var label = T('gs.blackjack.hint' + act.charAt(0).toUpperCase() + act.slice(1));
      hintEl.textContent = tr('gs.blackjack.hintBest', { a: label }) + ' · ' +
        tr('gs.blackjack.accuracy', { c: trainStats.correct, t: trainStats.total, p: trainStats.total ? Math.round(trainStats.correct / trainStats.total * 100) : 0 });
    } else hide(hintEl);
    Array.prototype.forEach.call(modesEl.querySelectorAll('.bj-mode'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    renderButtons();
    drawFelt();
  }
  function renderButtons() {
    var h = currentHand();
    var active = phase === 'player' && !!h && !busy && !h.done;
    hitBtn.disabled = !active;
    standBtn.disabled = !active;
    doubleBtn.disabled = !active || !h || h.cards.length !== 2;
    splitBtn.disabled = !active || !h || !isPair(h.cards) || hands.length >= 3;
    dealBtn.textContent = T('gs.blackjack.deal');
    dealBtn.disabled = phase !== 'bet' || busy;
  }

  /* ---------- 流程 ---------- */
  function newHand() {
    clearTimers();
    phase = 'bet';
    busy = false;
    hidden = false;
    hands = [];
    handIndex = 0;
    dealer = [];
    resultVisible = false;
    resultEl.classList.remove('show');
    setMsg(T('gs.blackjack.msgStart'));
    render();
    if (window.Arcade && Arcade.savegame) Arcade.savegame.write();
  }
  function startRound() {
    if (phase !== 'bet' || busy) return;
    if (!deck || deck.length < 30) deck = buildDeck();
    dealer = [draw(), draw()];
    hands = [{ cards: [draw(), draw()], done: false, doubled: false, busted: false }];
    handIndex = 0;
    hidden = true;
    phase = 'player';
    runningCount += dealer.reduce(function (s, c) { return s + hiLoValue(c); }, 0);
    hands[0].cards.forEach(function (c) { runningCount += hiLoValue(c); });
    audio('rotate');
    setMsg(tr('gs.blackjack.msgRound', { n: handNo }));
    render();
    if (window.Arcade && Arcade.savegame) Arcade.savegame.write();
  }
  function grade(action) {
    if (mode !== MODE_TRAIN || !currentHand()) return;
    var h = currentHand();
    var bestAct = basicAction(h.cards, dealer[0], h.cards.length === 2 && !h.doubled, isPair(h.cards) && hands.length < 3);
    trainStats.total++;
    if (action === bestAct) trainStats.correct++;
  }
  function hit() {
    if (phase !== 'player' || busy) return;
    var h = currentHand();
    if (!h || h.done) return;
    grade('hit');
    var c = draw();
    h.cards.push(c);
    runningCount += hiLoValue(c);
    audio('card');
    var v = handValue(h.cards);
    if (v.v > 21) {
      h.busted = true; h.done = true;
      setMsg(T('gs.blackjack.msgBust'), 'var(--neon-pink)');
      advanceHand();
    } else {
      setMsg(tr('gs.blackjack.msgHit', { c: c.r + c.s }));
    }
    render();
    if (window.Arcade && Arcade.savegame) Arcade.savegame.write();
  }
  function stand() {
    if (phase !== 'player' || busy) return;
    grade('stand');
    var h = currentHand();
    if (h) h.done = true;
    setMsg(T('gs.blackjack.msgStand'));
    advanceHand();
  }
  function doubleDown() {
    var h = currentHand();
    if (phase !== 'player' || busy || !h || h.cards.length !== 2) return;
    grade('double');
    h.doubled = true;
    var c = draw();
    h.cards.push(c);
    runningCount += hiLoValue(c);
    h.done = true;
    audio('card');
    if (handValue(h.cards).v > 21) h.busted = true;
    advanceHand();
  }
  function split() {
    var h = currentHand();
    if (phase !== 'player' || busy || !h || !isPair(h.cards) || hands.length >= 3) return;
    grade('split');
    var c1 = draw(), c2 = draw();
    runningCount += hiLoValue(c1) + hiLoValue(c2);
    var newCards = [h.cards.pop(), c2];
    h.cards.push(c1);
    hands.splice(handIndex + 1, 0, { cards: newCards, done: false, doubled: false, busted: false });
    audio('rotate');
    setMsg(T('gs.blackjack.hintSplit'));
    render();
    if (window.Arcade && Arcade.savegame) Arcade.savegame.write();
  }
  function advanceHand() {
    var next = -1;
    for (var i = 0; i < hands.length; i++) if (!hands[i].done) { next = i; break; }
    if (next >= 0) { handIndex = next; render(); return; }
    dealerTurn();
  }
  function dealerTurn() {
    phase = 'dealer';
    busy = true;
    hidden = false;
    render();
    var tok = ++roundToken;
    function step() {
      if (tok !== roundToken) return;
      var hv = handValue(dealer), dv = hv.v;
      if (dv < 17 || (dv === 17 && hv.soft)) {
        var c = draw();
        dealer.push(c);
        runningCount += hiLoValue(c);
        audio('card');
        render();
        later(step, 360);
      } else settle();
    }
    later(step, 320);
  }
  function settle() {
    phase = 'result';
    busy = false;
    var dv = handValue(dealer).v;
    var dealerBust = dv > 21;
    var totalGain = 0, results = [];
    for (var i = 0; i < hands.length; i++) {
      var h = hands[i], pv = handValue(h.cards).v, gain = 0, kind;
      var natural = h.cards.length === 2 && pv === 21;
      if (h.busted || (!dealerBust && pv < dv)) { gain = POINTS.lose; kind = 'lose'; loseCount++; }
      else if (dealerBust || pv > dv) {
        gain = natural ? POINTS.blackjack : POINTS.win;
        kind = natural ? 'blackjack' : 'win'; winCount++;
      } else { gain = POINTS.push; kind = 'push'; drawCount++; }
      totalGain += gain;
      results.push({ kind: kind, gain: gain, pv: pv });
    }
    score += totalGain;
    var last = results[0];
    if (handNo >= MAX_HANDS) {
      nextBtn.style.display = 'none';
      againBtn.style.display = '';
      rTitle.textContent = T('gs.blackjack.finalTitle');
      rSub.innerHTML = tr('gs.blackjack.resultTotal', { n: score }) + '<br>' +
        tr('gs.blackjack.resultStats', { w: winCount, d: drawCount, l: loseCount }) +
        (score >= refreshBest() ? '<br>' + T('gs.blackjack.newRecord') : '');
      submit();
    } else {
      nextBtn.style.display = '';
      againBtn.style.display = 'none';
      rTitle.textContent = last.kind === 'blackjack' ? tr('gs.blackjack.msgBlackjack', { n: last.gain })
        : (last.kind === 'win' ? tr('gs.blackjack.msgWin', { n: last.gain })
        : (last.kind === 'push' ? tr('gs.blackjack.msgPush', { n: last.gain })
        : tr('gs.blackjack.msgLose', { n: last.gain })));
      rSub.innerHTML = tr('gs.blackjack.msgRound', { n: handNo }) + '<br>' +
        tr('gs.blackjack.resultStats', { w: winCount, d: drawCount, l: loseCount }) + '<br>' +
        tr('gs.blackjack.score', { n: totalGain });
    }
    rTitle.style.color = last.kind === 'win' || last.kind === 'blackjack' ? 'var(--neon-yellow)' : (last.kind === 'push' ? 'var(--neon-cyan)' : 'var(--neon-pink)');
    resultEl.classList.add('show');
    resultVisible = true;
    audio(last.kind === 'win' || last.kind === 'blackjack' ? 'win' : 'coin');
    render();
    if (window.Arcade && Arcade.savegame) Arcade.savegame.clear();
  }
  function nextHand() {
    if (handNo >= MAX_HANDS) { resetMatch(); return; }
    handNo++;
    newHand();
  }
  function resetMatch() {
    clearTimers();
    score = 0; winCount = 0; loseCount = 0; drawCount = 0;
    handNo = 1; trainStats = { total: 0, correct: 0 };
    deck = buildDeck(); runningCount = 0;
    resultEl.classList.remove('show');
    resultVisible = false;
    newHand();
  }
  function selectMode(m) {
    if (m === mode) return;
    mode = m;
    resetMatch();
    audio('ui');
  }

  /* ---------- 存档 ---------- */
  if (window.Arcade && Arcade.savegame) {
    Arcade.savegame.setup({
      id: 'blackjack',
      collect: function () {
        if (phase === 'result') return null;
        return { v: 4, mode: mode, score: score, handNo: handNo, win: winCount, lose: loseCount, draw: drawCount,
          runningCount: runningCount, train: trainStats, deck: deck, dealer: dealer, hands: hands,
          handIndex: handIndex, hidden: hidden, phase: phase };
      },
      apply: function (s) {
        if (!s || typeof s !== 'object' || s.v !== 4) return false;
        if (!cardsSafe(s.dealer) || !Array.isArray(s.hands)) return false;
        mode = [MODE_NORMAL, MODE_TRAIN, MODE_COUNT].indexOf(s.mode) >= 0 ? s.mode : MODE_NORMAL;
        score = Math.max(0, Math.floor(s.score) || 0);
        handNo = Math.max(1, Math.min(MAX_HANDS, Math.floor(s.handNo) || 1));
        winCount = Math.max(0, Math.floor(s.win) || 0);
        loseCount = Math.max(0, Math.floor(s.lose) || 0);
        drawCount = Math.max(0, Math.floor(s.draw) || 0);
        runningCount = Number(s.runningCount) || 0;
        trainStats = s.train && typeof s.train.total === 'number' ? { total: s.train.total, correct: s.train.correct || 0 } : { total: 0, correct: 0 };
        deck = cardsSafe(s.deck) ? normCards(s.deck) : buildDeck();
        dealer = normCards(s.dealer);
        hands = (s.hands || []).filter(function (h) { return h && cardsSafe(h.cards); }).map(function (h) {
          return { cards: normCards(h.cards), done: !!h.done, doubled: !!h.doubled, busted: !!h.busted };
        });
        if (!hands.length) return false;
        handIndex = Math.max(0, Math.min(hands.length - 1, Math.floor(s.handIndex) || 0));
        hidden = !!s.hidden;
        phase = ['bet', 'player', 'dealer'].indexOf(s.phase) >= 0 ? s.phase : 'player';
        busy = false;
        resultEl.classList.remove('show');
        resultVisible = false;
        setMsg(T('gs.blackjack.resumeMsg'));
        render();
        return true;
      }
    });
  }

  /* ---------- 交互 ---------- */
  Array.prototype.forEach.call(modesEl.querySelectorAll('.bj-mode'), function (b) {
    b.addEventListener('click', function () { selectMode(b.getAttribute('data-mode')); });
  });
  hitBtn.addEventListener('click', hit);
  standBtn.addEventListener('click', stand);
  doubleBtn.addEventListener('click', doubleDown);
  splitBtn.addEventListener('click', split);
  dealBtn.addEventListener('click', startRound);
  nextBtn.addEventListener('click', nextHand);
  againBtn.addEventListener('click', resetMatch);
  restartBtn.addEventListener('click', resetMatch);
  pauseBtn.addEventListener('click', function () { pauseEl.classList.remove('hidden'); paused = true; });
  resumeBtn.addEventListener('click', function () { pauseEl.classList.add('hidden'); paused = false; });

  function onKey(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (document.querySelector('.tut-overlay')) return;
    if (e.code === 'Escape') {
      if (paused) { pauseEl.classList.add('hidden'); paused = false; } else { pauseEl.classList.remove('hidden'); paused = true; }
      return;
    }
    if (paused || resultVisible) return;
    if (e.code === 'KeyH') { e.preventDefault(); hit(); }
    else if (e.code === 'KeyS') { e.preventDefault(); stand(); }
    else if (e.code === 'KeyD') { e.preventDefault(); doubleDown(); }
    else if (e.code === 'KeyP') { e.preventDefault(); split(); }
    else if (e.code === 'Space') { e.preventDefault(); if (phase === 'bet') startRound(); else if (phase === 'result') nextHand(); }
  }
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', drawFelt);
  window.GAME_RESTART = resetMatch;

  if (/(?:^|[?&])qa=1(?:&|$)/.test(location.search)) {
    window.__qa = {
      state: function () { return { mode: mode, phase: phase, handNo: handNo, score: score, win: winCount, lose: loseCount, draw: drawCount,
        dealer: dealer.map(function (c) { return c.r + c.s; }), hands: hands.map(function (h) { return h.cards.map(function (c) { return c.r + c.s; }); }),
        count: runningCount, result: resultVisible }; },
      start: function (m) { if (m) mode = m; resetMatch(); return this.state(); },
      deal: function () { startRound(); return this.state(); },
      hit: function () { hit(); return this.state(); },
      stand: function () { stand(); return this.state(); },
      double: function () { doubleDown(); return this.state(); },
      split: function () { split(); return this.state(); },
      next: function () { nextHand(); return this.state(); },
      settle: function () { if (phase === 'player') { hands.forEach(function (h) { h.done = true; }); dealerTurn(); } return this.state(); }
    };
  }

  mode = MODE_NORMAL;
  score = 0; winCount = 0; loseCount = 0; drawCount = 0;
  handNo = 1; runningCount = 0; trainStats = { total: 0, correct: 0 };
  deck = buildDeck();
  newHand();
})();
