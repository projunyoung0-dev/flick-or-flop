/* ============================================================================
 * FLICK OR FLOP — 60-second booth arcade
 * Original game. No external assets, no network calls, no tracking.
 * Everything (art, audio, leaderboard) is generated locally in the browser.
 * ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ config */
  var CFG = {
    ROUND_MS: 60000,
    RUSH_MS: 10000,            // last 10 s = FINAL RUSH
    COUNT_STEP: 620,           // 3 - 2 - 1 - GO interval (ms)
    ATTRACT_IDLE_RESET: 25,    // seconds on the result screen before auto reset
    LB_KEY: 'flickOrFlop.leaderboard.v1',
    NAME_KEY: 'flickOrFlop.lastName.v1',
    MUTE_KEY: 'flickOrFlop.muted.v1',
    MAX_BOARD: 10,
    MAX_STORED: 24
  };

  var TIERS = [
    {
      min: 0, rank: 'CERTIFIED FLOP', color: '#8b96c2',
      lines: [
        'Was that your warm-up, or did the mouse take the day off?',
        'Even my coffee mug flicks faster than that.',
        'Bronze hands. Diamond confidence. Classic.',
        'The targets called. They want their clicks back.'
      ]
    },
    {
      min: 1500, rank: 'WARM-UP WARRIOR', color: '#22e6ff',
      lines: [
        'You found the mouse. Now find the timing.',
        'Swing, whiff, repeat — bold strategy, champ.',
        'That was a journey. Not a good one, but a journey.'
      ]
    },
    {
      min: 4000, rank: 'MID-LADDER MENACE', color: '#8dff5a',
      lines: [
        'Not bad. Not scary either. Yet.',
        "You're halfway to dangerous. Keep clicking.",
        "The leaderboard noticed you. It's not worried yet."
      ]
    },
    {
      min: 7500, rank: 'FLICK DEALER', color: '#ffd23f',
      lines: [
        'Okay, that was a little scary.',
        'Your wrist just got promoted to team starter.',
        'The targets are filing a formal complaint about you.'
      ]
    },
    {
      min: 12500, rank: 'PIXEL SNIPER', color: '#ff9f1c',
      lines: [
        'Who let the aim demon out of the practice range?',
        'Finger blisters incoming. Worth it.',
        'We ran out of excuses for you. Well played.'
      ]
    },
    {
      min: 20000, rank: 'CLICK GREMLIN', color: '#ff2e88',
      lines: [
        "Certified click gremlin. Touch grass after your shift.",
        'The leaderboard would like a word with you. Immediately.',
        "Absolute menace. We're calling security — to play next."
      ]
    }
  ];

  /* ------------------------------------------------------------------- dom */
  function $(id) { return document.getElementById(id); }
  var app = $('app'), canvas = $('fx'), ctx = canvas.getContext('2d');
  var elScore = $('score'), elCombo = $('combo'), elTimeText = $('timeText');
  var elTimerFill = $('timerFill');
  var elAttract = $('attract'), elCountdown = $('countdown'), elCountNum = $('countNum');
  var elResult = $('result'), elBoardMode = $('boardMode');
  var elResTier = $('resTier'), elResRank = $('resRank'), elResScore = $('resScore'),
      elResBest = $('resBest'), elResTaunt = $('resTaunt'), elResHits = $('resHits'),
      elResAcc = $('resAcc'), elResCombo = $('resCombo'), elResFlopped = $('resFlopped');
  var elNameInput = $('nameInput'), elAutoReset = $('autoReset');
  var elAttractBoard = $('attractBoard'), elResultBoard = $('resultBoard'), elBoothBoard = $('boothBoard');
  var elToast = $('toast'), elFlash = $('flash'), elMutedChip = $('mutedChip');
  var elMuteBtnTop = $('muteBtnTop'), elFsBtn = $('fsBtn'), elStartBtn = $('startBtn'),
      elAgainBtn = $('againBtn'), elResetBtn = $('resetBtn'), elBoothCount = $('boothCount');

  /* ---------------------------------------------------------------- storage */
  var memStore = {};
  function storeGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return key in memStore ? memStore[key] : fallback; }
  }
  function storeSet(key, value) {
    memStore[key] = value;
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }

  function loadBoard() {
    var list = storeGet(CFG.LB_KEY, []);
    if (!Array.isArray(list)) list = [];
    return list.filter(function (e) { return e && typeof e.score === 'number'; })
               .sort(function (a, b) { return b.score - a.score; });
  }
  function saveBoard(list) {
    storeSet(CFG.LB_KEY, list.slice(0, CFG.MAX_STORED));
  }

  /* ------------------------------------------------------------------ audio */
  var AudioSys = (function () {
    var ctxA = null, master = null, muted = storeGet(CFG.MUTE_KEY, false) === true;
    var noiseBuf = null;

    function ensure() {
      if (ctxA) { if (ctxA.state === 'suspended') { try { ctxA.resume(); } catch (e) {} } return true; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ctxA = new AC();
        master = ctxA.createGain();
        master.gain.value = muted ? 0 : 0.5;
        master.connect(ctxA.destination);
        // 1s of white noise for impact / whoosh layers
        noiseBuf = ctxA.createBuffer(1, ctxA.sampleRate, ctxA.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { ctxA = null; return false; }
      return true;
    }

    function tone(freq, dur, opts) {
      if (!ensure() || muted) return;
      opts = opts || {};
      var t0 = ctxA.currentTime + (opts.delay || 0);
      var osc = ctxA.createOscillator(), g = ctxA.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
      var vol = opts.vol === undefined ? 0.3 : opts.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, opts) {
      if (!ensure() || muted) return;
      opts = opts || {};
      var t0 = ctxA.currentTime + (opts.delay || 0);
      var src = ctxA.createBufferSource(); src.buffer = noiseBuf;
      var f = ctxA.createBiquadFilter(); f.type = opts.filter || 'highpass';
      f.frequency.setValueAtTime(opts.freq || 1200, t0);
      if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
      var g = ctxA.createGain();
      var vol = opts.vol === undefined ? 0.25 : opts.vol;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    }

    return {
      unlock: ensure,
      isMuted: function () { return muted; },
      toggleMute: function () {
        muted = !muted; storeSet(CFG.MUTE_KEY, muted);
        if (master) master.gain.value = muted ? 0 : 0.5;
        return muted;
      },
      // rising pitch with the combo — the longer the streak, the sharper the ping
      hit: function (combo) {
        var step = Math.min(combo, 24);
        var f = 520 * Math.pow(2, step / 18);
        tone(f, 0.075, { type: 'triangle', vol: 0.34, to: f * 1.6 });
        tone(f * 2, 0.05, { type: 'square', vol: 0.1 });
        noise(0.045, { filter: 'highpass', freq: 3200, vol: 0.16 });
      },
      decoy: function () {
        tone(180, 0.28, { type: 'sawtooth', vol: 0.4, to: 55 });
        noise(0.22, { filter: 'lowpass', freq: 900, vol: 0.35 });
      },
      whiff: function () {
        tone(140, 0.09, { type: 'sine', vol: 0.22, to: 80 });
        noise(0.05, { filter: 'bandpass', freq: 600, vol: 0.12 });
      },
      missed: function () {
        tone(230, 0.12, { type: 'triangle', vol: 0.18, to: 140 });
      },
      milestone: function (level) {
        var base = 660 * Math.pow(2, Math.min(level, 6) / 12);
        [1, 1.25, 1.5, 2].forEach(function (m, i) {
          tone(base * m, 0.11, { type: 'square', vol: 0.16, delay: i * 0.055 });
        });
      },
      tick: function (urgent) {
        tone(urgent ? 1150 : 880, 0.05, { type: 'square', vol: urgent ? 0.18 : 0.1 });
      },
      siren: function () {
        tone(500, 0.5, { type: 'sawtooth', vol: 0.16, to: 1250 });
        tone(500, 0.5, { type: 'sawtooth', vol: 0.12, to: 1250, delay: 0.5 });
      },
      count: function (go) {
        tone(go ? 880 : 520, go ? 0.3 : 0.14, { type: 'square', vol: 0.22 });
      },
      win: function () {
        [523, 659, 784, 1047, 1319].forEach(function (f, i) {
          tone(f, 0.2, { type: 'triangle', vol: 0.22, delay: i * 0.09 });
        });
      },
      flop: function () {
        [330, 294, 262, 196].forEach(function (f, i) {
          tone(f, 0.24, { type: 'sawtooth', vol: 0.16, delay: i * 0.16, to: f * 0.94 });
        });
      },
      ui: function () { tone(700, 0.045, { type: 'triangle', vol: 0.14 }); }
    };
  })();

  /* -------------------------------------------------------------- game state */
  var G = {
    screen: 'attract',
    score: 0, combo: 0, maxCombo: 0, hits: 0, whiffs: 0, minesHit: 0, missed: 0,
    startAt: 0, elapsed: 0, pausedAt: 0,
    targets: [], particles: [], rings: [], floaters: [],
    shake: 0, hitstopUntil: 0, flashUntil: 0,
    spawnTimer: 0, nextSpawn: 600,
    rushAnnounced: false, lastTickSec: -1,
    resultTimer: null, autoResetAt: 0, autoResetLeft: CFG.ATTRACT_IDLE_RESET,
    currentEntryId: null,
    lastTier: TIERS[0],
    time: 0
  };

  var W = 0, H = 0, DPR = 1, bgCanvas = null;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildBackground();
  }

  function buildBackground() {
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.max(1, Math.round(W)); bgCanvas.height = Math.max(1, Math.round(H));
    var g = bgCanvas.getContext('2d');
    // deep gradient
    var grad = g.createLinearGradient(0, 0, W * .4, H);
    grad.addColorStop(0, '#050816'); grad.addColorStop(.6, '#0a1030'); grad.addColorStop(1, '#100a26');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    // perspective-ish grid
    var step = Math.max(46, Math.round(Math.min(W, H) / 16));
    g.strokeStyle = 'rgba(90, 140, 255, 0.07)'; g.lineWidth = 1;
    for (var x = (W % step) / 2; x < W; x += step) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (var y = (H % step) / 2; y < H; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // two soft arena glows
    var rg = g.createRadialGradient(W * .82, H * .1, 0, W * .82, H * .1, Math.max(W, H) * .6);
    rg.addColorStop(0, 'rgba(255,46,136,.10)'); rg.addColorStop(1, 'transparent');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    var rg2 = g.createRadialGradient(W * .1, H * .95, 0, W * .1, H * .95, Math.max(W, H) * .6);
    rg2.addColorStop(0, 'rgba(34,230,255,.10)'); rg2.addColorStop(1, 'transparent');
    g.fillStyle = rg2; g.fillRect(0, 0, W, H);
  }

  /* ------------------------------------------------------------------ helpers */
  function now() { return performance.now(); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function tierFor(score) {
    var t = TIERS[0];
    for (var i = 0; i < TIERS.length; i++) if (score >= TIERS[i].min) t = TIERS[i];
    return t;
  }

  function accuracyPct() {
    var total = G.hits + G.whiffs + G.minesHit;
    return total === 0 ? 0 : Math.round((G.hits / total) * 100);
  }

  /* -------------------------------------------------------------------- toast */
  var toastTimer = 0;
  function toast(text, kind, ms) {
    elToast.textContent = text;
    elToast.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.className = 'toast'; }, ms || 900);
  }

  /* ------------------------------------------------------------------ screens */
  function showScreen(name) {
    G.screen = name;
    app.setAttribute('data-screen', name);
    elAttract.classList.toggle('hidden', name !== 'attract');
    elResult.classList.toggle('hidden', name !== 'result');
    elBoardMode.classList.toggle('hidden', name !== 'board');
    elCountdown.classList.toggle('hidden', name !== 'countdown');
    app.classList.toggle('in-round', name === 'playing' || name === 'countdown');
  }

  /* ----------------------------------------------------------------- start round */
  function clearRound() {
    G.targets.length = 0; G.particles.length = 0; G.rings.length = 0; G.floaters.length = 0;
    G.score = 0; G.combo = 0; G.maxCombo = 0; G.hits = 0; G.whiffs = 0; G.minesHit = 0; G.missed = 0;
    G.shake = 0; G.hitstopUntil = 0; G.flashUntil = 0;
    G.spawnTimer = 0; G.nextSpawn = 500; G.rushAnnounced = false; G.lastTickSec = -1;
    G.elapsed = 0; G.currentEntryId = null;
    elScore.textContent = '0'; elCombo.textContent = '×0'; elCombo.classList.remove('hot');
    elTimerFill.style.width = '100%'; elTimerFill.className = '';
    elTimeText.textContent = '60.0';
  }

  function startCountdown() {
    AudioSys.unlock();
    clearRound();
    showScreen('countdown');
    var n = 3;
    elCountNum.textContent = '3'; elCountNum.className = '';
    AudioSys.count(false);
    var step = function () {
      n -= 1;
      if (n > 0) {
        elCountNum.textContent = String(n);
        elCountNum.className = '';
        // restart pop animation
        void elCountNum.offsetWidth; elCountNum.style.animation = 'none'; void elCountNum.offsetWidth; elCountNum.style.animation = '';
        AudioSys.count(false);
        setTimeout(step, CFG.COUNT_STEP);
      } else {
        elCountNum.textContent = 'GO!';
        elCountNum.className = 'go';
        AudioSys.count(true);
        setTimeout(beginRound, 420);
      }
    };
    setTimeout(step, CFG.COUNT_STEP);
  }

  function beginRound() {
    clearRound();
    showScreen('playing');
    G.startAt = now();
    G.elapsed = 0;
    G.pausedAt = 0;
    G.nextSpawn = 250; // first target appears fast
  }

  /* ------------------------------------------------------------------ spawning */
  function difficulty() {
    var p = clamp(G.elapsed / CFG.ROUND_MS, 0, 1);      // 0 → 1
    var rush = G.elapsed >= CFG.ROUND_MS - CFG.RUSH_MS;
    return {
      p: p,
      interval: rush ? rand(210, 320) : rand(760 - 430 * p, 900 - 430 * p),
      life: rush ? rand(620, 900) : rand(1500 - 760 * p, 1850 - 800 * p),
      radius: (rush ? rand(30, 42) : rand(46 - 14 * p, 60 - 16 * p)) * clamp(Math.min(W, H) / 820, .72, 1.25),
      decoyChance: rush ? rand(.30, .42) : 0.10 + 0.24 * p
    };
  }

  function spawnTarget() {
    var d = difficulty();
    var isDecoy = Math.random() < d.decoyChance && G.targets.length >= 1;
    var margin = d.radius + 26;
    var topPad = 96, botPad = 40;
    var x, y, ok, tries = 0;
    do {
      x = rand(margin, Math.max(margin + 1, W - margin));
      y = rand(topPad + margin, Math.max(topPad + margin + 1, H - botPad - margin));
      ok = true;
      for (var i = 0; i < G.targets.length; i++) {
        var t = G.targets[i];
        var dx = t.x - x, dy = t.y - y;
        if (dx * dx + dy * dy < Math.pow(t.r + d.radius + 12, 2)) { ok = false; break; }
      }
    } while (!ok && ++tries < 12);

    G.targets.push({
      x: x, y: y, r: d.radius, born: now(), life: d.life,
      decoy: isDecoy, rot: rand(0, Math.PI * 2), wob: rand(0, 6.28), dead: false,
      pop: 0
    });
  }

  /* ------------------------------------------------------------------ scoring */
  function addScore(pts) {
    G.score = Math.max(0, G.score + pts);
    elScore.textContent = String(G.score);
    elScore.classList.remove('bump'); void elScore.offsetWidth; elScore.classList.add('bump');
  }

  function updateComboUI() {
    elCombo.textContent = '×' + G.combo;
    elCombo.classList.toggle('hot', G.combo >= 10);
    elCombo.classList.remove('pop'); void elCombo.offsetWidth; elCombo.classList.add('pop');
  }

  function floater(x, y, text, color, size) {
    G.floaters.push({ x: x, y: y, text: text, color: color || '#ffffff', size: size || 26, born: now(), life: 700 });
  }

  function burst(x, y, color, n, power) {
    for (var i = 0; i < n; i++) {
      var a = rand(0, Math.PI * 2), sp = rand(.3, 1) * (power || 320);
      G.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(280, 620), born: now(), color: color, size: rand(2, 5.5)
      });
    }
    G.rings.push({ x: x, y: y, r: 8, maxR: (power || 320) * .33, born: now(), life: 320, color: color });
  }

  function flash(kind, x, y) {
    elFlash.style.setProperty('--fx', ((x || W / 2) / W * 100) + '%');
    elFlash.style.setProperty('--fy', ((y || H / 2) / H * 100) + '%');
    elFlash.className = 'flash ' + kind;
    clearTimeout(flash._t);
    flash._t = setTimeout(function () { elFlash.className = 'flash'; }, 70);
  }

  function onHitTarget(t, clickX, clickY) {
    var tNow = now();
    var frac = clamp(1 - (tNow - t.born) / t.life, 0, 1);   // 1 = instant, 0 = last ms
    G.hits += 1;
    G.combo += 1;
    G.maxCombo = Math.max(G.maxCombo, G.combo);
    var base = 100;
    var speedBonus = Math.round(90 * frac);
    var comboBonus = Math.min(G.combo - 1, 30) * 10;
    var pts = base + speedBonus + comboBonus;
    addScore(pts);
    updateComboUI();
    t.dead = true;

    burst(t.x, t.y, t.r > 40 ? '#22e6ff' : '#8dff5a', 16, 360);
    G.rings.push({ x: t.x, y: t.y, r: t.r * .5, maxR: t.r * 2.4, born: tNow, life: 300, color: '#22e6ff' });
    floater(t.x, t.y - t.r * .6, '+' + pts, frac > .55 ? '#ffd23f' : '#22e6ff', frac > .55 ? 32 : 26);

    G.shake = Math.max(G.shake, 5 + Math.min(G.combo, 20) * .25);
    G.hitstopUntil = tNow + 26; // tiny hit-stop for crunchy feel

    AudioSys.hit(G.combo);
    flash('hit-cyan', t.x, t.y);

    if (G.combo > 0 && G.combo % 5 === 0) {
      var lvl = G.combo / 5;
      AudioSys.milestone(lvl);
      toast('COMBO ×' + G.combo + '!', 'cool', 700);
      G.rings.push({ x: t.x, y: t.y, r: 20, maxR: Math.max(W, H) * .35, born: tNow, life: 420, color: '#ffd23f' });
      G.shake = Math.max(G.shake, 10);
    }
  }

  function onDecoy(t) {
    var tNow = now();
    t.dead = true;
    G.minesHit += 1;
    G.combo = 0;
    addScore(-150);
    updateComboUI();
    G.shake = 20; G.hitstopUntil = tNow + 110;
    burst(t.x, t.y, '#ff2e88', 26, 460);
    G.rings.push({ x: t.x, y: t.y, r: t.r * .4, maxR: t.r * 3, born: tNow, life: 380, color: '#ff2e88' });
    floater(t.x, t.y - t.r, 'FLOP! −150', '#ff2e88', 34);
    AudioSys.decoy();
    flash('hit-red', t.x, t.y);
    toast('FLOP! COMBO BROKEN', 'danger', 750);
  }

  function onWhiff(x, y) {
    G.whiffs += 1;
    G.combo = 0;
    updateComboUI();
    addScore(-20);
    G.shake = Math.max(G.shake, 4);
    floater(x, y - 10, 'whiff', '#8b96c2', 20);
    AudioSys.whiff();
  }

  function onTargetExpired(t) {
    if (t.decoy) return;            // letting a mine fade is the correct move
    G.missed += 1;
    if (G.combo > 0) {
      G.combo = 0;
      updateComboUI();
    }
    AudioSys.missed();
    floater(t.x, t.y, 'missed', '#8b96c2', 18);
  }

  /* ------------------------------------------------------------------ pointer */
  function pointerPos(ev) {
    var r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function handlePointerDown(ev) {
    if (G.screen === 'attract') {
      AudioSys.unlock(); AudioSys.ui();
      startCountdown();
      return;
    }
    if (G.screen === 'result') {
      AudioSys.ui();
      startCountdown();
      return;
    }
    if (G.screen !== 'playing') return;
    var p = pointerPos(ev);
    var tNow = now();
    // topmost target under the cursor (small targets drawn later = on top)
    var best = null;
    for (var i = 0; i < G.targets.length; i++) {
      var t = G.targets[i];
      if (t.dead) continue;
      var dx = p.x - t.x, dy = p.y - t.y;
      if (dx * dx + dy * dy <= Math.pow(t.r + 8, 2)) { best = t; }
    }
    if (best) {
      if (best.decoy) onDecoy(best); else onHitTarget(best, p.x, p.y);
    } else {
      onWhiff(p.x, p.y);
    }
  }

  /* ------------------------------------------------------------------- ending */
  function endRound() {
    if (G.screen !== 'playing') return;
    showScreen('result');
    var tier = tierFor(G.score);
    G.lastTier = tier;

    // save into the local leaderboard immediately
    var board = loadBoard();
    var prevBest = board.length ? board[0].score : 0;
    var entry = {
      id: 'r' + Date.now() + Math.floor(Math.random() * 1e5),
      name: (elNameInput.value || 'YOU').trim().toUpperCase().slice(0, 10) || 'YOU',
      score: G.score, combo: G.maxCombo,
      acc: accuracyPct(), hits: G.hits, mines: G.minesHit,
      at: Date.now()
    };
    board.push(entry);
    board.sort(function (a, b) { return b.score - a.score; });
    board = board.slice(0, CFG.MAX_STORED);
    saveBoard(board);
    G.currentEntryId = entry.id;

    var rank = 0;
    for (var i = 0; i < board.length; i++) {
      if (board[i].id === entry.id) { rank = i + 1; break; }
    }
    var isRecord = G.score > 0 && G.score > prevBest;

    elResTier.textContent = tier.rank;
    elResTier.style.color = tier.color;
    elResTier.style.textShadow = '0 0 24px ' + hexToRgba(tier.color, .45);
    elResRank.textContent = rank > 0 && rank <= CFG.MAX_BOARD ? 'BOARD #' + rank : 'OFF THE BOARD';
    elResScore.textContent = String(G.score);
    elResBest.classList.toggle('hidden', !isRecord);
    elResTaunt.textContent = tier.lines[Math.floor(Math.random() * tier.lines.length)];
    elResHits.textContent = String(G.hits);
    elResAcc.textContent = accuracyPct() + '%';
    elResCombo.textContent = '×' + G.maxCombo;
    elResFlopped.textContent = String(G.minesHit);

    renderBoards();
    scheduleAutoReset();

    if (tier.rank === 'CERTIFIED FLOP' || tier.rank === 'WARM-UP WARRIOR') AudioSys.flop(); else AudioSys.win();
    if (isRecord) toast('NEW LOCAL RECORD!', 'cool', 1400);
  }

  function hexToRgba(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function scheduleAutoReset() {
    clearInterval(G.resultTimer);
    G.autoResetLeft = CFG.ATTRACT_IDLE_RESET;
    elAutoReset.textContent = String(G.autoResetLeft);
    G.resultTimer = setInterval(function () {
      if (G.screen !== 'result') { clearInterval(G.resultTimer); return; }
      if (document.activeElement === elNameInput) return;      // don't yank the input while typing
      G.autoResetLeft -= 1;
      elAutoReset.textContent = String(Math.max(0, G.autoResetLeft));
      if (G.autoResetLeft <= 0) { clearInterval(G.resultTimer); goAttract(); }
    }, 1000);
  }

  function goAttract() {
    clearInterval(G.resultTimer);
    clearRound();
    renderBoards();
    showScreen('attract');
  }

  /* ------------------------------------------------------------------- boards */
  function boardRow(e, i, compact) {
    var li = document.createElement('li');
    var r = document.createElement('span'); r.className = 'r'; r.textContent = '#' + (i + 1);
    var n = document.createElement('span'); n.className = 'n'; n.textContent = e.name || 'YOU';
    var s = document.createElement('span'); s.className = 's'; s.textContent = Number(e.score).toLocaleString('en-US');
    li.appendChild(r); li.appendChild(n); li.appendChild(s);
    return li;
  }

  function renderBoards() {
    var board = loadBoard().slice(0, CFG.MAX_BOARD);
    [elAttractBoard, elResultBoard].forEach(function (ol) {
      if (!ol) return;
      ol.innerHTML = '';
      if (!board.length) {
        var li = document.createElement('li'); li.className = 'empty';
        li.innerHTML = '<span class="r">—</span><span>No scores yet. Be the first name on the wall.</span>';
        ol.appendChild(li); return;
      }
      var lim = ol === elResultBoard ? 5 : CFG.MAX_BOARD;
      board.slice(0, lim).forEach(function (e, i) {
        var li = boardRow(e, i);
        if (e.id && e.id === G.currentEntryId) li.style.outline = '1px solid rgba(255,210,63,.6)';
        ol.appendChild(li);
      });
    });
    // booth board
    if (elBoothBoard) {
      elBoothBoard.innerHTML = '';
      var all = loadBoard();
      if (!all.length) {
        var li2 = document.createElement('li'); li2.className = 'empty';
        li2.textContent = 'No runs yet — step up to the booth and flick something.';
        elBoothBoard.appendChild(li2);
      } else {
        all.slice(0, CFG.MAX_BOARD).forEach(function (e, i) {
          var li = document.createElement('li');
          var r = document.createElement('span'); r.className = 'r'; r.textContent = '#' + (i + 1);
          var n = document.createElement('span'); n.className = 'n'; n.textContent = e.name || 'YOU';
          var s = document.createElement('span'); s.className = 's'; s.textContent = Number(e.score).toLocaleString('en-US');
          var c = document.createElement('span'); c.className = 'c'; c.textContent = '×' + (e.combo || 0) + ' combo · ' + (e.acc || 0) + '%';
          li.appendChild(r); li.appendChild(n); li.appendChild(s); li.appendChild(c);
          elBoothBoard.appendChild(li);
        });
      }
      if (elBoothCount) elBoothCount.textContent = String(all.length);
    }
  }

  /* ------------------------------------------------------------------- update */
  var lastFrame = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(50, t - lastFrame || 16); lastFrame = t;
    G.time = t;
    if (G.screen === 'board') { boardModeLoop(); return; }
    if (G.screen === 'attract' || G.screen === 'result') { drawAmbient(t); return; }
    if (G.screen === 'countdown') { drawAmbient(t); return; }
    if (G.screen === 'playing') updatePlaying(dt, t);
  }

  function updatePlaying(dt, t) {
    // hit-stop freeze
    if (t < G.hitstopUntil) { drawPlaying(t, 0); return; }

    // pause when tab hidden: (visibilitychange handler re-bases startAt)
    G.elapsed = Math.max(0, t - G.startAt);
    var left = Math.max(0, CFG.ROUND_MS - G.elapsed);

    // hud timer
    elTimeText.textContent = (left / 1000).toFixed(1);
    var pct = left / CFG.ROUND_MS * 100;
    elTimerFill.style.width = pct.toFixed(1) + '%';
    var rush = left <= CFG.RUSH_MS;
    elTimerFill.className = rush ? 'rush' : (left <= 15000 ? 'warn' : '');

    // ticking in the last 5 seconds
    var secLeft = Math.ceil(left / 1000);
    if (secLeft <= 5 && secLeft !== G.lastTickSec) { G.lastTickSec = secLeft; AudioSys.tick(secLeft <= 3); }

    if (rush && !G.rushAnnounced) {
      G.rushAnnounced = true;
      toast('⚡ FINAL RUSH ⚡', 'danger', 1300);
      AudioSys.siren();
      G.shake = 12;
    }

    // spawning
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) {
      spawnTarget();
      var d = difficulty();
      G.spawnTimer = d.interval;
      // occasional double-spawn later in the round
      if (G.elapsed > CFG.ROUND_MS * .45 && Math.random() < .22 && G.targets.length < 3) {
        setTimeout(function () { if (G.screen === 'playing') spawnTarget(); }, 130);
      }
    }

    // expire targets
    for (var i = 0; i < G.targets.length; i++) {
      var tg = G.targets[i];
      if (!tg.dead && t - tg.born > tg.life) { tg.dead = true; onTargetExpired(tg); }
    }
    G.targets = G.targets.filter(function (x) { return !x.dead; });

    // fx decay
    decayFx(t, dt);

    if (left <= 0) { endRound(); return; }
    drawPlaying(t, dt);
  }

  function decayFx(t, dt) {
    var k = dt / 16.7;
    G.shake = Math.max(0, G.shake - .9 * k);
    for (var i = G.particles.length - 1; i >= 0; i--) {
      var p = G.particles[i];
      if (t - p.born > p.life) { G.particles.splice(i, 1); continue; }
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      p.vx *= Math.pow(.0025, dt / 1000); p.vy *= Math.pow(.0025, dt / 1000);
    }
    for (var j = G.rings.length - 1; j >= 0; j--) if (t - G.rings[j].born > G.rings[j].life) G.rings.splice(j, 1);
    for (var f = G.floaters.length - 1; f >= 0; f--) if (t - G.floaters[f].born > G.floaters[f].life) G.floaters.splice(f, 1);
  }

  /* ------------------------------------------------------------------ drawing */
  function drawAmbient(t) {
    ctx.clearRect(0, 0, W, H);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
    // slow drifting motes so the title screen feels alive
    var n = 26;
    for (var i = 0; i < n; i++) {
      var seed = i * 137.5;
      var x = ((seed * 7.3 + t * (0.006 + (i % 5) * .002)) % (W + 80)) - 40;
      var y = ((seed * 3.1 - t * (0.004 + (i % 3) * .002)) % (H + 80) + H + 80) % (H + 80) - 40;
      var r = 1 + (i % 4) * .8;
      ctx.beginPath();
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,46,136,.35)' : 'rgba(34,230,255,.32)';
      ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // if attract: giant faint target ring behind the logo
    if (G.screen === 'attract') {
      var cx = W * .27, cy = H * .50, R = Math.min(W, H) * .30;
      var pulse = (Math.sin(t / 700) + 1) / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(34,230,255,' + (0.10 + pulse * 0.10) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R * (1 + pulse * .08), 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R * .72, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlaying(t, dt) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (G.shake > .2) {
      ctx.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
    }
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);

    // rings (shockwaves)
    for (var i = 0; i < G.rings.length; i++) {
      var rg = G.rings[i];
      var k = clamp((t - rg.born) / rg.life, 0, 1);
      var rr = rg.r + (rg.maxR - rg.r) * easeOut(k);
      ctx.beginPath();
      ctx.strokeStyle = hexToRgba(rg.color, (1 - k) * .85);
      ctx.lineWidth = Math.max(1.5, 6 * (1 - k));
      ctx.arc(rg.x, rg.y, rr, 0, Math.PI * 2); ctx.stroke();
    }

    // targets
    for (var j = 0; j < G.targets.length; j++) drawTarget(G.targets[j], t);

    // particles
    for (var p = 0; p < G.particles.length; p++) {
      var pt = G.particles[p];
      var pk = 1 - (t - pt.born) / pt.life;
      ctx.globalAlpha = Math.max(0, pk);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * pk + .5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // floaters
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var f = 0; f < G.floaters.length; f++) {
      var fl = G.floaters[f];
      var fk = clamp((t - fl.born) / fl.life, 0, 1);
      ctx.globalAlpha = 1 - fk;
      ctx.font = '400 ' + fl.size + 'px Bungee, Impact, "Arial Black", sans-serif';
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y - 46 * easeOut(fk));
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawTarget(tg, t) {
    var age = t - tg.born;
    var k = clamp(age / tg.life, 0, 1);         // 0 → 1 (time used)
    var remain = 1 - k;
    var pop = clamp(age / 110, 0, 1);
    var scale = pop < 1 ? (.6 + .4 * easeOut(pop)) + (1 - pop) * .12 * Math.sin(pop * Math.PI) : 1;
    var r = tg.r * scale;
    var x = tg.x, y = tg.y;

    if (tg.decoy) {
      // ---- red mine: spinning diamond with spikes
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tg.rot + t / 300);
      var pulse = .85 + .15 * Math.sin(t / 90 + tg.wob);
      var R = r * pulse;
      // glow
      ctx.shadowColor = '#ff2e88'; ctx.shadowBlur = 26;
      ctx.fillStyle = 'rgba(255,46,136,.16)';
      ctx.beginPath();
      for (var s = 0; s < 8; s++) {
        var a = (s / 8) * Math.PI * 2;
        var rad = s % 2 === 0 ? R * 1.28 : R * .86;
        var px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = Math.max(2, R * .11); ctx.stroke();
      ctx.shadowBlur = 0;
      // inner core
      ctx.fillStyle = '#ff2e88';
      ctx.beginPath(); ctx.arc(0, 0, R * .34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b0517';
      ctx.font = '400 ' + Math.round(R * .52) + 'px Bungee, Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.rotate(-(tg.rot + t / 300));
      ctx.fillText('×', 0, 0);
      ctx.restore();
      // expiry ring
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,46,136,.55)';
      ctx.lineWidth = 3;
      ctx.arc(x, y, tg.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
      ctx.stroke();
    } else {
      // ---- cyan orb
      ctx.save();
      ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 24;
      // outer soft disc
      var g = ctx.createRadialGradient(x - r * .25, y - r * .3, r * .1, x, y, r);
      g.addColorStop(0, '#eaffff'); g.addColorStop(.45, '#22e6ff'); g.addColorStop(1, '#0b6b8a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      // inner target rings
      ctx.strokeStyle = 'rgba(5, 8, 22, .55)'; ctx.lineWidth = Math.max(2, r * .1);
      ctx.beginPath(); ctx.arc(x, y, r * .66, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#05141c';
      ctx.beginPath(); ctx.arc(x, y, r * .24, 0, Math.PI * 2); ctx.fill();
      // rotating tick marks
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(2, r * .07);
      for (var m = 0; m < 4; m++) {
        var ang = tg.rot + t / 700 + m * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * r * .76, y + Math.sin(ang) * r * .76);
        ctx.lineTo(x + Math.cos(ang) * r * .92, y + Math.sin(ang) * r * .92);
        ctx.stroke();
      }
      ctx.restore();
      // shrinking life ring (outer) — clearly shows time left
      ctx.beginPath();
      ctx.strokeStyle = remain > .45 ? '#8dff5a' : (remain > .22 ? '#ffd23f' : '#ff2e88');
      ctx.lineWidth = Math.max(3, r * .10);
      ctx.arc(x, y, tg.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
      ctx.stroke();
      // faint full track
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 2;
      ctx.arc(x, y, tg.r + 9, 0, Math.PI * 2); ctx.stroke();
    }
  }

  /* ------------------------------------------------------------------ board mode */
  var boardTick = 0;
  function boardModeLoop() {
    var t = now();
    if (t - boardTick > 800) { boardTick = t; renderBoards(); }
  }

  /* -------------------------------------------------------------------- events */
  window.addEventListener('pointerdown', function (ev) {
    if (ev.button !== undefined && ev.button !== 0) return;   // left click / primary touch only
    // buttons, links and inputs have their own handlers — don't double-fire or hide them mid-click
    if (ev.target && ev.target.closest && ev.target.closest('button, a, input, label')) return;
    handlePointerDown(ev);
  }, true);

  window.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (G.screen === 'result' && document.activeElement === elNameInput) {
      if (k === 'Enter') { elNameInput.blur(); AudioSys.ui(); startCountdown(); }
      return;
    }
    if (k === ' ' || k === 'Enter') {
      if (G.screen === 'attract' || G.screen === 'result') { ev.preventDefault(); startCountdown(); }
    } else if (k === 'm' || k === 'M') {
      toggleMute();
    } else if (k === 'f' || k === 'F') {
      toggleFullscreen();
    } else if (k === 'r' || k === 'R') {
      if (G.screen === 'playing' || G.screen === 'countdown') { goAttract(); toast('ROUND RESET', 'cool', 700); }
    } else if (k === 'Escape') {
      if (G.screen === 'playing') { goAttract(); }
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      G.pausedAt = now();
    } else if (G.screen === 'playing' && G.pausedAt) {
      G.startAt += now() - G.pausedAt;   // don't punish a booth visitor whose tab was covered
      G.pausedAt = 0;
    }
  });

  elNameInput.addEventListener('input', function () {
    var nm = (elNameInput.value || 'YOU').trim().toUpperCase().slice(0, 10);
    storeSet(CFG.NAME_KEY, nm || 'YOU');
    if (G.currentEntryId) renameEntry(G.currentEntryId, nm || 'YOU');
    renderBoards();
  });
  elNameInput.addEventListener('focus', function () { elNameInput.select(); });
  elNameInput.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
  elNameInput.addEventListener('keydown', function (ev) { ev.stopPropagation(); });

  function renameEntry(id, name) {
    var list = loadBoard();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { list[i].name = name; break; }
    saveBoard(list);
  }

  elStartBtn.addEventListener('click', function (ev) { ev.stopPropagation(); AudioSys.unlock(); AudioSys.ui(); startCountdown(); });
  elAgainBtn.addEventListener('click', function (ev) { ev.stopPropagation(); AudioSys.ui(); startCountdown(); });
  elResetBtn.addEventListener('click', function (ev) {
    ev.stopPropagation(); AudioSys.ui();
    storeSet(CFG.NAME_KEY, 'YOU'); elNameInput.value = 'YOU';
    startCountdown();
  });
  elMuteBtnTop.addEventListener('click', function (ev) { ev.stopPropagation(); toggleMute(); });
  elMutedChip.addEventListener('click', function (ev) { ev.stopPropagation(); toggleMute(); });
  elFsBtn.addEventListener('click', function (ev) { ev.stopPropagation(); toggleFullscreen(); });

  function toggleMute() {
    var m = AudioSys.toggleMute();
    elMuteBtnTop.textContent = m ? '🔇 SOUND OFF' : '🔊 SOUND ON';
    elMutedChip.classList.toggle('hidden', !m);
    if (!m) AudioSys.ui();
  }
  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) (document.documentElement.requestFullscreen || function () {}).call(document.documentElement);
      else document.exitFullscreen();
    } catch (e) {}
  }

  window.addEventListener('storage', function (ev) {
    if (ev.key === CFG.LB_KEY) renderBoards();
  });

  window.addEventListener('resize', resize);

  /* --------------------------------------------------------------------- init */
  function init() {
    resize();
    var isBoard = /[?&]board=1(?:&|$)/.test(location.search);
    elNameInput.value = storeGet(CFG.NAME_KEY, 'YOU') || 'YOU';
    elMuteBtnTop.textContent = AudioSys.isMuted() ? '🔇 SOUND OFF' : '🔊 SOUND ON';
    elMutedChip.classList.toggle('hidden', !AudioSys.isMuted());
    renderBoards();
    if (isBoard) showScreen('board'); else showScreen('attract');
    requestAnimationFrame(frame);
  }

  /* debug / test hooks (harmless in production) */
  window.__flick = {
    state: G, cfg: CFG, tiers: TIERS,
    startCountdown: startCountdown, beginRound: beginRound, endRound: endRound, goAttract: goAttract,
    spawnTarget: spawnTarget, tierFor: tierFor, loadBoard: loadBoard,
    snapshot: function () {
      return {
        screen: G.screen, score: G.score, combo: G.combo, maxCombo: G.maxCombo, hits: G.hits,
        whiffs: G.whiffs, mines: G.minesHit, elapsed: G.elapsed,
        targets: G.targets.map(function (t) { return { x: t.x, y: t.y, r: t.r, decoy: t.decoy, remain: 1 - (now() - t.born) / t.life }; })
      };
    }
  };

  init();
})();
