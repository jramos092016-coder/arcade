(function () {
  var C = SSCore, L = SS_LEVELS, T = SS_TEXT, A = SSArt;
  var cv = document.getElementById("c"), g = cv.getContext("2d", { alpha: false });
  var $ = function (id) { return document.getElementById(id); };
  var S = { lvl: 0, lang: "en", garden: [], hints: 0, mute: false, reduce: matchMedia("(prefers-reduced-motion: reduce)").matches };
  try { Object.assign(S, JSON.parse(localStorage.ssort || "{}")); } catch (e) {}
  if (!Array.isArray(S.garden)) S.garden = [];
  if (typeof S.lvl !== "number" || S.lvl < 0 || S.lvl >= L.length) S.lvl = 0;
  if (S.lang !== "en" && S.lang !== "es") S.lang = "en";
  if (typeof S.streak !== "number") S.streak = 0;
  if (!S.stars || typeof S.stars !== "object" || Array.isArray(S.stars)) S.stars = {};
  if (!Array.isArray(S.garden)) S.garden = [];
  S.garden.forEach(function (idx) { if (!S.stars[idx + 1]) S.stars[idx + 1] = 3; });
  if (!S.ghStars || typeof S.ghStars !== "object") S.ghStars = {};
  if (!Array.isArray(S.seen)) { S.seen = S.garden.slice(); save(); }
  var E = {
    outCubic: function (t) { return 1 - Math.pow(1 - t, 3); },
    inCubic: function (t) { return t * t * t; },
    inOutCubic: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    outBack: function (t) { var s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); }
  };
  function save() { try { localStorage.ssort = JSON.stringify(S); } catch (e) {} }
  var hidden = [], tubes = [], hist = [], sel = -1, won = false, view = "title", hintMv = null, W = 1, H = 1, dpr = 1;
  var gardenFrom = "title", lastFresh = false, anim = null, raf = 0, shakes = {}, redAt = {};
  var playingDaily = false, dailyPar = 6, grows = {}, wob = [], bloomAt = {}, goldAt = {};
  var chapter = "base", rules = null, ghLvl = 0, endlessN = 0, endlessLevel = null, dailyLevel = null;
  var GH_ID = "sunnyside.sunnysort.greenhouse", POT_ID = "sunnyside.sunnysort.pots", SUP_ID = "sunnyside.sunnysort.supporter";
  var potsDone = 0, undos = 0, hintOffered = false, idleSince = 0, hintReveal = null;
  var lift = { from: 0, to: 0, t0: 0, dur: 1, ease: "outCubic" };
  var winT0 = 0, winSkip = false, cardOn = false, didPunch = false, flyMs = 0, cardAt = 0, readyAt = 400, flight = null, winAfter = 0, pendingBloom = null;
  var lastTs = 0, lastJuice = 0, combo = 0;
  var POOL = new Array(300);
  for (var pi = 0; pi < 300; pi++) POOL[pi] = { on: false };
  var t = function (k) { return (T[S.lang] && T[S.lang][k]) || T.en[k] || k; };
  function reduced() { return !!S.reduce; }

  function resetBoard() {
    if (typeof hideFail === "function") hideFail();
    hist = []; sel = -1; won = false; hintMv = null; anim = null;
    shakes = {}; redAt = {}; bloomAt = {}; goldAt = {}; wob = [];
    potsDone = 0; undos = 0; hintOffered = false; hintReveal = null; combo = 0;
    cardOn = false; winSkip = false; didPunch = false; flight = null; winAfter = 0; pendingBloom = null;
    lift = { from: 0, to: 0, t0: 0, dur: 1, ease: "outCubic" };
    clearPool();
    idleSince = performance.now();
    var btn = $("bNext"); if (btn) btn.disabled = false;
    var gbtn = $("bGarden"); if (gbtn) gbtn.classList.remove("punch");
  }
  function load(i) {
    if (!canPlay(i + 1)) { showGate(i + 1); return; }
    chapter = "base"; playingDaily = false; useLevel(L[S.lvl]); funnel("1", "starts");
    S.lvl = Math.min(Math.max(0, i), L.length - 1);
    useLevel(L[S.lvl]);
    resetBoard();
    funnel(levelKey(), "starts");
    if (!sessionT0) sessionT0 = performance.now();
    if (window.SunnyAnalytics) SunnyAnalytics.level("start", levelKey());
    view = "play"; won = false; cardOn = false;
    save(); sync(); draw();
  }

  function labels() {
    var set = function (id, key) { var n = $(id); if (n) n.textContent = t(key); };
    set("lUndo", "undo"); set("lReset", "reset"); set("lHint", "hint");
    set("lGarden", "garden"); set("lBack", "back"); set("lPlay", "play");
    set("lTitleGarden", "garden"); set("lNext", "continue");
    set("adT", "adT"); set("adP", "adP");
    set("shT", "shT"); set("shN", "shN"); set("shX", "close");
    set("howTo", "how"); set("tagline", "tagline");
    set("lDaily", S.dailyDone === ymd(new Date()) ? "dailyDone" : "daily");
    set("lMap", "map"); set("lShop", "shop"); set("mapT", "map"); set("mapX", "close");
    set("gateOk", "close"); set("shopTitle", "shop"); set("bRestore", "restore"); set("bRedeem", "redeem"); set("shopX", "close");
    var badge = $("badge"); if (badge) badge.textContent = t("badge");
    set("lAdYes", "adYes"); set("lAdNo", "adNo");
    set("privacy", "privacy"); set("setX", "close");
    var bOpt = $("bOpt");
    if (bOpt) bOpt.textContent = (window.SunnyAnalytics && SunnyAnalytics.optedOut()) ? t("statsOn") : t("statsOff");
    var st = $("streak"); if (st) st.textContent = t("streak") + " " + (S.streak || 0);
    $("bLang").textContent = S.lang === "en" ? "ES" : "EN";
    document.documentElement.lang = S.lang;
    $("shL").innerHTML = ["shop1", "shop2", "shop3"].map(function (k) { return "<li>" + t(k) + "</li>"; }).join("");
    toggles(); sync();
  }
  function toggles() {
    var bS = $("bSound"), bM = $("bMotion");
    bS.classList.toggle("is-on", !S.mute && !portalMuted());
    bS.disabled = portalMuted();
    bS.setAttribute("aria-label", t("sound"));
    bS.setAttribute("aria-pressed", String(!S.mute && !portalMuted()));
    bM.classList.toggle("is-on", !S.reduce);
    bM.setAttribute("aria-label", t("motion"));
    bM.setAttribute("aria-pressed", String(!!S.reduce));
    document.documentElement.classList.toggle("reduce", !!S.reduce);
  }
  function sync() {
    var winShow = won && cardOn && view === "play";
    document.body.classList.remove("view-title", "view-play", "view-garden", "view-win");
    document.body.classList.add(winShow ? "view-win" : "view-" + view);
    $("title").hidden = view !== "title";
    $("hud").hidden = view !== "play";
    $("gardenHud").hidden = view !== "garden";
    $("winCard").hidden = !winShow;
    if (view === "play") {
      var colorsN = (activeLevel() && activeLevel().colors) || 1;
      var doneN = 0;
      for (var pi = 0; pi < tubes.length; pi++) {
        var pot = tubes[pi];
        if (pot.length >= 4 && pot.every(function (c) { return c === pot[0]; })) doneN++;
      }
      var levelName = chapter === "greenhouse" ? t("greenhouse") + " " + (ghLvl + 1) : chapter === "endless" ? t("endless") + " " + endlessN : playingDaily ? t("daily") : t("level") + " " + (S.lvl + 1);
      $("hudLevel").textContent = levelName + " · " + doneN + "/" + colorsN + " " + line("cups");
      var parHud = (chapter === "daily" || chapter === "endless") ? dailyPar : ((activeLevel() && activeLevel().par) || 99);
      var nowStars = starCount(Math.max(1, hist.length), parHud);
      var hs = $("hudStars"); if (hs) { hs.innerHTML = "<b>" + "★★★".slice(0, nowStars) + "</b><i>" + "★★★".slice(0, 3 - nowStars) + "</i>"; hs.title = line("moves") + " " + hist.length + "/" + parHud; }
      var fill = $("progressFill");
      if (fill) fill.style.width = Math.max(0, Math.min(100, Math.round(doneN / colorsN * 100))) + "%";
      var comboEl = $("combo");
      if (comboEl) {
        comboEl.hidden = combo < 2;
        comboEl.textContent = line("combo") + " " + combo;
      }
      $("hudTip").hidden = true;
      $("hudTip").textContent = "";
    }
    var returning = S.lvl > 0 || (S.garden && S.garden.length) || totalStars() > 0;
    var welcome = $("welcome");
    if (welcome) {
      welcome.hidden = !(view === "title" && returning);
      if (returning) welcome.textContent = t("welcome") + " · " + t("level") + " " + (S.lvl + 1);
    }
    if (view === "garden") {
      $("gTitle").textContent = t("gardenT");
      $("gCount").textContent = S.garden.length + "/" + L.length;
      $("gDone").hidden = S.garden.length < L.length;
      $("gDone").textContent = t("done");
    }
    if (winShow) {
      var parN = (chapter === "daily" || chapter === "endless") ? dailyPar : ((activeLevel() && activeLevel().par) || hist.length);
      $("winT").textContent = t("win");
      $("winSub").textContent = playingDaily ? t("daily") : t("level") + " " + (S.lvl + 1);
      $("winMoves").textContent = t("moves") + ": " + hist.length + "  ·  " + t("par") + " " + parN;
      $("winNew").hidden = playingDaily ? false : !lastFresh;
      $("winNew").textContent = playingDaily ? (t("streak") + " " + (S.streak || 0)) : t("planted");
      $("winGarden").textContent = t("gardenT") + " " + S.garden.length + "/" + L.length;
      if ($("winLock")) $("winLock").hidden = true;
      if ($("winNew")) $("winNew").hidden = true;
      if ($("winGarden")) $("winGarden").hidden = true;
      var nxt2 = (chapter === "base" && !playingDaily && S.lvl < L.length - 1) ? (S.lvl + 2) : 0;
      if ($("lNext")) $("lNext").textContent = nxt2 ? line("next") + ": " + t("level") + " " + nxt2 + " ▶" : line("next") + " ▶";
      $("winSub").textContent = playingDaily ? t("daily") : t("level") + " " + (S.lvl + 1) + " " + line("cleared") + " · " + (S.lvl + 1) + "/" + L.length;
    }
    var screenName = winShow ? "win" : view;
    if (screenName !== lastScreen) {
      lastScreen = screenName;
      if (window.SunnyAnalytics) SunnyAnalytics.screen(screenName);
    }
    maybeCoach();
  }
  var lastScreen = "";
  var sessionT0 = 0;

  var barSpace = 84;
  function insets() {
    var side = Math.max(14, Math.min(28, W * 0.02));
    var top = 16, bottom = 16;
    if (view === "play") {
      var hud = $("hud");
      if (hud && !hud.hidden) top = Math.max(top, hud.getBoundingClientRect().bottom + 8);
      if (tutor || coach) bottom += 108;
      var tip = $("hudTip");
      if (tip && !tip.hidden) top = Math.max(top, tip.getBoundingClientRect().bottom + 8);
      var bar = $("bar");
      if (bar && getComputedStyle(bar).display !== "none") barSpace = H - bar.getBoundingClientRect().top + 10;
      bottom = Math.max(bottom, barSpace);
    }
    return { top: top, bottom: bottom, side: side };
  }
  function layout() {
    var n = tubes.length;
    var ins = insets();
    var wide = W >= 1000;
    var edge = wide ? 48 : 20;
    var availH = Math.max(160, H - ins.top - ins.bottom);
    var availW = Math.max(160, W - edge * 2);
    var phone = W < 700;
    var best = null;
    var colStart = 1;
    var colEnd = Math.min(n, phone ? 4 : 8);
    for (var cols = colStart; cols <= colEnd; cols++) {
      var rows = Math.ceil(n / cols);
      if (rows > 4) continue;
      var gapY = Math.round(Math.max(14, Math.min(wide ? 30 : 20, availH * 0.03)));
      var gapX = Math.round(Math.max(10, Math.min(wide ? 40 : 14, availW * 0.02)));
      var cellH = (availH - gapY * (rows - 1)) / rows;
      var cellW = (availW - gapX * (cols - 1)) / cols;
      var tw = Math.min(cellW, wide ? 230 : 200), th = cellH;
      if (th > tw * 2.45) th = tw * 2.45;
      if (th < tw * 2.05) tw = th / 2.05;
      if (tw < 40 || th < 80) continue;
      var rad = Math.min(tw * 0.4 * 0.68, th * 0.86 / 4 * 0.5);
      var score = rad - rows * 0.5;
      if (!best || score > best.score) best = { cols: cols, tw: tw, th: th, gapX: gapX, gapY: gapY, score: score };
    }
    if (!best) best = { cols: Math.min(n, 2), tw: 120, th: 96, gapX: 18, gapY: 12 };
    var cols = best.cols, tw = best.tw, th = best.th, gapX = best.gapX, gapY = best.gapY;
    var rows = Math.ceil(n / cols);
    var usedH = rows * th + (rows - 1) * gapY;
    var y0 = ins.top + Math.max(0, (availH - usedH) / 2);
    var P = [];
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), c = i % cols;
      var cnt = Math.min(cols, n - r * cols);
      var rowW = cnt * tw + (cnt - 1) * gapX;
      var rowLeft = (W - rowW) / 2;
      P.push({
        x: rowLeft + tw / 2 + c * (tw + gapX),
        y: y0 + r * (th + gapY),
        w: tw, h: th
      });
    }
    return P;
  }

  var AC = null;
  function portalMuted() { return !!window.__cgMuteAudio; }
  function ac() {
    if (S.mute || portalMuted() || window.__portalMuted) return null;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume().catch(function () {});
      return AC;
    } catch (e) { return null; }
  }
  function tone(f, d, v, type, at) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), gn = a.createGain(), t0 = a.currentTime + (at || 0);
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t0);
    gn.gain.setValueAtTime(0, t0);
    gn.gain.linearRampToValueAtTime(v, t0 + 0.015);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(gn).connect(a.destination);
    o.start(t0); o.stop(t0 + d + 0.02);
  }
  var SFX = {
    sel: function () { tone(660, 0.12, 0.05); },
    pour: function (n) { for (var k = 0; k < n; k++) tone(520 + k * 70, 0.12, 0.05, "triangle", k * 0.05); },
    thup: function () { tone(128, 0.07, 0.07, "triangle"); },
    bloom: function () { tone(988, 0.22, 0.03, "sine"); },
    chime: function () {
      var f = 523 * Math.pow(2, (potsDone * 2) / 12);
      potsDone++;
      tone(f, 0.28, 0.05, "sine");
      tone(f * 2, 0.36, 0.028, "triangle", 0.05);
    },
    win: function () { [523, 659, 784, 1047].forEach(function (f, k) { tone(f, 0.4, 0.05, "triangle", k * 0.09); }); }
  };
  function clearPool() { for (var i = 0; i < POOL.length; i++) POOL[i].on = false; }
  function burst(x, y, n, col, spd, life, grav, full) {
    if (reduced()) { if (full || n <= 16) return; n = Math.ceil(n / 3); }
    for (var i = 0; i < POOL.length && n > 0; i++) {
      var p = POOL[i];
      if (p.on) continue;
      var a = Math.random() * Math.PI * 2, v = spd * (0.45 + Math.random() * 0.55);
      p.on = true; p.x = x; p.y = y;
      p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - spd * 0.35;
      p.t = 0; p.life = life; p.col = col; p.grav = grav;
      p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 6; p.w = 3 + Math.random() * 3.5;
      n--;
    }
  }
  function stepPool(dt) {
    var s = dt / 1000, any = false;
    for (var i = 0; i < POOL.length; i++) {
      var p = POOL[i];
      if (!p.on) continue;
      any = true;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; continue; }
      p.vy += p.grav * s; p.x += p.vx * s; p.y += p.vy * s; p.rot += p.vr * s;
    }
    return any;
  }
  function drawPool() {
    for (var i = 0; i < POOL.length; i++) {
      var p = POOL[i];
      if (!p.on) continue;
      var u = p.t / p.life, fade = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1, sc = u > 0.6 ? 1 - 0.45 * ((u - 0.6) / 0.4) : 1;
      g.save();
      g.globalAlpha = Math.max(0, fade);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.col;
      g.beginPath();
      g.ellipse(0, 0, Math.max(0.5, p.w * sc), Math.max(0.4, p.w * 0.62 * sc), 0, 0, 7);
      g.fill();
      g.restore();
    }
  }
  function stepWob(dt) {
    var s = dt / 1000;
    for (var i = 0; i < wob.length; i++) {
      var p = wob[i];
      if (!p) continue;
      p.v += ((0 - p.x) * 158 - p.v * 12) * s;
      p.x += p.v * s;
      if (Math.abs(p.x) < 0.0004 && Math.abs(p.v) < 0.002) wob[i] = null;
    }
  }
  function kickWob(i) {
    if (reduced()) return;
    if (!wob[i]) wob[i] = { x: 0, v: 0 };
    wob[i].x = 1.5 * Math.PI / 180;
    wob[i].v = 0;
  }
  function currentLift(ts) {
    var u = Math.min(1, (ts - lift.t0) / Math.max(1, lift.dur));
    var e = lift.ease === "outBack" ? E.outBack(u) : E.outCubic(u);
    return lift.from + (lift.to - lift.from) * e;
  }
  function aimLift(to, ease, dur) {
    var now = performance.now();
    if (reduced()) { lift = { from: to, to: to, t0: now, dur: 1, ease: ease }; return; }
    lift = { from: currentLift(now), to: to, t0: now, dur: dur, ease: ease };
  }
  function quad(a, b, c, t) { var u = 1 - t; return u * u * a + 2 * u * t * b + t * t * c; }
  function piecePose(pc, elapsed) {
    var t = elapsed - pc.delay;
    if (t <= 0) return { x: pc.sx, y: pc.sy, sx: 1, sy: 1, phase: "wait" };
    if (t < pc.liftMs) {
      var u = reduced() ? t / pc.liftMs : E.outBack(t / pc.liftMs);
      return { x: pc.sx + pc.nx * u, y: pc.sy - pc.liftPx * u, sx: 1, sy: 1, phase: "lift" };
    }
    t -= pc.liftMs;
    if (t < pc.travelMs) {
      var u2 = reduced() ? t / pc.travelMs : E.inOutCubic(t / pc.travelMs);
      var y0 = pc.sy - pc.liftPx;
      return {
        x: quad(pc.sx, pc.cx, pc.ex, u2) + pc.nx, y: quad(y0, pc.cy, pc.ey, u2) + pc.ny,
        sx: 1, sy: 1, phase: "travel"
      };
    }
    t -= pc.travelMs;
    if (!pc.landed) { pc.landed = true; kickWob(pc.pot); }
    if (t < 90) {
      var s = reduced() ? 0 : E.outCubic(t / 90);
      var fade = 1 - t / 90;
      return { x: pc.ex + pc.nx * fade, y: pc.ey + pc.ny * fade, sx: 1 + 0.15 * s, sy: 1 - 0.15 * s, phase: "squash" };
    }
    t -= 90;
    var s2 = reduced() ? 0 : 1 - E.outCubic(Math.min(1, t / 160));
    return { x: pc.ex, y: pc.ey, sx: 1 + 0.15 * s2, sy: 1 - 0.15 * s2, phase: "recover" };
  }

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function shakeX(i, ts) {
    var t0 = shakes[i];
    if (t0 == null) return 0;
    var q = (ts - t0) / 240;
    if (q >= 1) { delete shakes[i]; return 0; }
    return Math.max(-6, Math.min(6, Math.sin(q * Math.PI * 4) * (1 - q) * 6));
  }
  function badA(i, ts) {
    var t0 = redAt[i];
    if (t0 == null) return 0;
    var q = (ts - t0) / 200;
    if (q >= 1) { delete redAt[i]; return 0; }
    return 1 - q;
  }
  function bloomScale(i, j, ts) {
    var t0 = bloomAt[i];
    if (t0 == null || reduced()) return 1;
    var t = ts - t0 - j * 60;
    if (t < 0 || t > 240) return 1;
    if (t < 120) return 1 + 0.2 * E.outCubic(t / 120);
    return 1.2 - 0.2 * E.outCubic((t - 120) / 120);
  }
  function goldA(i, ts) {
    if (goldAt[i] == null) return 0;
    return Math.max(0, Math.min(1, (ts - goldAt[i]) / 300));
  }
  function growMap(ts) {
    var map = null;
    for (var id in grows) {
      if (!Object.prototype.hasOwnProperty.call(grows, id)) continue;
      var u = Math.min(1, Math.max(0, (ts - grows[id]) / 500));
      if (!map) map = {};
      map[id] = reduced() ? 1 : E.outBack(u);
      if (u >= 1) delete grows[id];
    }
    return map;
  }
  function paintBouquet() {
    var c = $("winArt"); if (!c) return;
    var ctx = c.getContext("2d");
    var pd = Math.min(2, window.devicePixelRatio || 1);
    var bw = 300, bh = 140;
    c.width = bw * pd; c.height = bh * pd;
    ctx.setTransform(pd, 0, 0, pd, 0, 0);
    ctx.clearRect(0, 0, bw, bh);
    var kinds = [];
    tubes.forEach(function (col) { col.forEach(function (k) { if (kinds.indexOf(k) < 0) kinds.push(k); }); });
    if (!kinds.length) kinds = [0, 3, 5];
    var show = kinds.slice(0, 5);
    show.forEach(function (k, i) {
      var x = bw / 2 + (i - (show.length - 1) / 2) * 52;
      ctx.strokeStyle = "#3d8c3a"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, bh - 6); ctx.quadraticCurveTo(x - 8, bh - 48, x, bh - 78); ctx.stroke();
      ctx.fillStyle = "#7dca63";
      ctx.beginPath(); ctx.ellipse(x + 12, bh - 46, 11, 4.5, -0.7, 0, 7); ctx.fill();
      A.piece(ctx, x, bh - 92, 20, k, false);
    });
  }

  function draw(ts) {
    if (ts === undefined) ts = performance.now();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineJoin = "round"; g.lineCap = "round";
    var mode = view === "garden" ? "garden" : (view === "title" ? "title" : "play");
    var starMap = null;
    if (mode === "garden") { starMap = {}; for (var si = 0; si < 30; si++) starMap[si] = S.stars[si + 1] || 0; }
    A.scene(g, W, H, ts, { mode: mode, reduce: reduced(), garden: S.garden, grow: mode === "garden" ? growMap(ts) : null, stars: starMap });
    if (view !== "play") { drawPool(); placeFinger(); return; }
    if (pendingBloom && ts >= pendingBloom.at) {
      var pb = pendingBloom; pendingBloom = null; beginBloom(pb.i, pb.c, ts);
    }
    var P = layout();
    var nowAnim = anim;
    if (nowAnim && ts - nowAnim.t0 >= nowAnim.dur) {
      var solvedPot = nowAnim.solvedPot, thenWin = nowAnim.thenWin, potI = nowAnim.b, colr = nowAnim.c;
      anim = nowAnim = null;
      if (solvedPot) pendingBloom = { i: potI, c: colr, at: ts + (reduced() ? 0 : 50) };
      if (thenWin) winAfter = ts + (reduced() ? 60 : 520);
    }
    var up = currentLift(ts);
    P.forEach(function (p, i) {
      var opt = {
        lift: i === sel ? up : 0,
        selected: i === sel,
        hint: !!(hintMv && (hintMv[0] === i || hintMv[1] === i)),
        shake: reduced() ? 0 : shakeX(i, ts),
        gold: goldA(i, ts),
        bad: badA(i, ts)
      };
      var skip = nowAnim && nowAnim.b === i ? nowAnim.n : 0;
      var col = tubes[i];
      var vis = potVis(p, i);
      var ang = wob[i] ? wob[i].x : 0;
      opt.theme = potTheme();
      opt.locked = !!(rules && C.isLocked(tubes, rules, i));
      opt.labelColor = rules && rules.label ? rules.label[i] : null;
      g.save();
      g.translate(opt.shake, 0);
      g.translate(vis.x, vis.y + vis.h);
      g.rotate(ang);
      g.translate(-vis.x, -(vis.y + vis.h));
      A.potBack(g, vis, opt);
      A.clipWindow(g, vis, opt.lift, function () {
        for (var j = 0; j < col.length - skip; j++) {
          var m = A.geom(vis, opt.lift);
          var y = m.slot(j);
          if (i === sel && j === col.length - 1 && !reduced()) y -= 3 * Math.sin((2 * Math.PI * ts) / 900);
          var sc = bloomScale(i, j, ts);
          g.save();
          g.translate(m.x, y);
          g.scale(sc, sc);
          A.piece(g, 0, 0, m.r, col[j], j < hidden[i]);
          g.restore();
        }
      });
      A.potFront(g, vis, opt);
      g.restore();
    });
    if (nowAnim) drawPour(P, nowAnim, ts);
    if (hintMv && P[hintMv[0]] && P[hintMv[1]]) {
      var prog = 1;
      if (hintReveal && !reduced()) prog = Math.min(1, (ts - hintReveal) / 400);
      A.hintArrow(g, P[hintMv[0]], P[hintMv[1]], ts, reduced(), prog);
    }
    if (flight && !winSkip) drawFlight(ts);
    if (cardOn) {
      g.fillStyle = "rgba(70, 42, 24, 0.28)";
      g.fillRect(0, 0, W, H);
    }
    drawPool();
    placeFinger();
  }
  function drawPour(P, An, ts) {
    var elapsed = ts - An.t0;
    for (var k = 0; k < An.pieces.length; k++) {
      var pose = piecePose(An.pieces[k], elapsed);
      g.save();
      g.translate(pose.x, pose.y);
      g.scale(pose.sx, Math.max(0.2, pose.sy));
      A.piece(g, 0, 0, An.r, An.c, An.pieces[k].bud);
      g.restore();
    }
  }
  function drawFlight(ts) {
    var u = Math.min(1, (ts - flight.t0) / flight.ms);
    var e = E.inCubic(u);
    var x = quad(flight.x0, (flight.x0 + flight.x1) / 2, flight.x1, e);
    var y = quad(flight.y0, Math.min(flight.y0, flight.y1) - 70, flight.y1, e);
    A.piece(g, x, y, 14, 3, false);
  }

  function startPour(from, to, n, color, fromHidden, levelClear) {
    var P = layout();
    var pa = P[from], pb = P[to];
    var ga = A.geom(pa, 0), gb = A.geom(pb, 0);
    var oldLen = tubes[from].length + n;
    var dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    var travel = reduced() ? 160 : Math.max(420, Math.min(640, 280 + dist * 0.55));
    var liftMs = reduced() ? 0 : 160;
    var liftPx = reduced() ? 0 : 56;
    var pieces = [];
    var dx = pb.x - pa.x, dy = (gb.slot(0) - ga.slot(0));
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len;
    for (var k = 0; k < n; k++) {
      var lane = (k - (n - 1) / 2) * 14;
      var sy = ga.slot(oldLen - 1 - k);
      var ey = gb.slot(tubes[to].length - n + k);
      var y0 = sy - liftPx;
      pieces.push({
        delay: k * (reduced() ? 0 : 50),
        liftMs: liftMs, liftPx: liftPx, travelMs: travel,
        sx: pa.x, sy: sy, ex: pb.x, ey: ey,
        cx: (pa.x + pb.x) / 2, cy: reduced() ? (sy + ey) / 2 : Math.min(y0, ey) - 110,
        nx: reduced() ? 0 : nx * lane, ny: reduced() ? 0 : ny * lane,
        bud: (oldLen - 1 - k) < fromHidden, pot: to, landed: false
      });
    }
    var last = pieces[pieces.length - 1];
    var dur = last.delay + last.liftMs + last.travelMs + (reduced() ? 0 : 90 + 160);
    var solvedPot = C.solved([tubes[to]]) && tubes[to].length > 0;
    if (!solvedPot) combo = 0;
    anim = { a: from, b: to, n: n, c: color, r: ga.r, pieces: pieces, t0: performance.now(), dur: Math.max(dur, reduced() ? 160 : dur), solvedPot: solvedPot, thenWin: levelClear };
    aimLift(0, "outCubic", 160);
    SFX.pour(n);
    lastJuice = performance.now();
    kick();
  }
  function beginBloom(i, color, ts) {
    combo += 1;
    bloomAt[i] = ts;
    goldAt[i] = ts;
    var P = layout(), p = P[i];
    if (p) burst(p.x, p.y + p.h * 0.35, 28, A.PAL[color % A.PAL.length], 180, 760, 520, false);
    SFX.chime();
    lastJuice = ts;
    document.body.classList.remove("bump");
    void document.body.offsetWidth;
    document.body.classList.add("bump");
  }
  function starCount(moves, par) { return SUNNY_PROGRESS.starCount(moves, par); }
  function owns(id) { return !!(window.SunnyStore && SunnyStore.owns(id)); }
  function potTheme() { return SUNNY_PROGRESS.themeAllowed(S.theme, owns(POT_ID)); }
  function totalStars() { var n = 0; for (var k in S.stars) n += (+S.stars[k] || 0); return n; }
  function frontier() { var f = 1; while (f <= L.length && (S.stars[f] || 0) > 0) f++; return f; }
  function canPlay(num) { return SUNNY_PROGRESS.bandOpen(num, totalStars()) && num <= frontier(); }
  function activeLevel() {
    if (chapter === "greenhouse") return SS_GREENHOUSE[ghLvl];
    if (chapter === "endless") return endlessLevel;
    if (chapter === "daily") return dailyLevel;
    return L[S.lvl];
  }
  function useLevel(level) { tubes = C.clone(level.tubes); hidden = C.initBuds(level); rules = C.rulesFrom(level); }
  function tubeCapAt(i) { return rules ? C.tubeCap(rules, i) : 4; }
  function potVis(p, i) {
    var cap = tubeCapAt(i);
    if (cap >= 4) { p.slots = 4; return p; }
    var h = p.h * (cap / 4);
    return { x: p.x, y: p.y + p.h - h, w: p.w, h: h, slots: cap };
  }
  function funnel(key, field) {
    try {
      var all = JSON.parse(localStorage.ssFunnel || "{}");
      var row = all[key] || { starts: 0, wins: 0, undos: 0, restarts: 0, hints: 0, moves: 0 };
      row[field] = (row[field] || 0) + 1;
      all[key] = row;
      localStorage.ssFunnel = JSON.stringify(all);
    } catch (e) {}
  }
  function levelKey() {
    if (chapter === "greenhouse") return "g" + (ghLvl + 1);
    if (chapter === "endless") return "e" + endlessN;
    if (chapter === "daily") return "d";
    return String(S.lvl + 1);
  }
  function paintStars(n, animate) {
    var box = $("winStars"); if (!box) return;
    var svgs = box.querySelectorAll("svg");
    box.hidden = false;
    for (var i = 0; i < svgs.length; i++) {
      svgs[i].classList.toggle("on", i < n);
      svgs[i].classList.remove("pop");
      if (animate && i < n) {
        svgs[i].style.animationDelay = (i * 180) + "ms";
        svgs[i].classList.add("pop");
      }
    }
  }
  function showCard() {
    cardOn = true;
    var par = (chapter === "daily" || chapter === "endless") ? dailyPar : ((activeLevel() && activeLevel().par) || hist.length);
    var n = starCount(hist.length, par);
    $("winT").textContent = t("win");
    $("winSub").textContent = playingDaily ? t("daily") : t("level") + " " + (S.lvl + 1);
    $("winMoves").textContent = t("moves") + ": " + hist.length + "  ·  " + t("par") + " " + par;
    $("winNew").hidden = true;
    $("winGarden").hidden = true;
    var nxt = (chapter === "base" && !playingDaily && S.lvl < L.length - 1) ? (S.lvl + 2) : 0;
    if ($("lNext")) $("lNext").textContent = nxt ? line("next") + ": " + t("level") + " " + nxt + " ▶" : line("next") + " ▶";
    $("winSub").textContent = playingDaily ? t("daily") : t("level") + " " + (S.lvl + 1) + " " + line("cleared") + " · " + (S.lvl + 1) + "/" + L.length;
    $("bNext").disabled = false;
    paintStars(n, !winSkip && !reduced());
    paintBouquet();
    if (!reduced()) {
      burst(W * 0.5, H * 0.38, 110, "#ffd36b", 260, 1100, 900, true);
      burst(W * 0.32, H * 0.55, 48, "#ff7eb6", 180, 800, 700, false);
      burst(W * 0.68, H * 0.55, 48, "#7ec8ff", 180, 800, 700, false);
    }
    document.body.classList.add("cleared");
    sync();
  }
  function beginWin() {
    Portal.gameplayStop();
    won = true; anim = null; cardOn = false; winSkip = false; didPunch = false;
    winT0 = performance.now();
    $("bNext").disabled = false;
    if (chapter === "base") {
      var earned = starCount(hist.length, (L[S.lvl] && L[S.lvl].par) || hist.length);
      S.stars[S.lvl + 1] = Math.max(S.stars[S.lvl + 1] || 0, earned);
      funnel(levelKey(), "wins");
    } else if (chapter === "greenhouse") {
      var ghe = starCount(hist.length, (SS_GREENHOUSE[ghLvl] && SS_GREENHOUSE[ghLvl].par) || hist.length);
      S.ghStars[ghLvl + 1] = Math.max(S.ghStars[ghLvl + 1] || 0, ghe);
      funnel(levelKey(), "wins");
    } else funnel(levelKey(), "wins");
    if (window.SunnyAnalytics) {
      var parNow = chapter === "greenhouse" ? ((SS_GREENHOUSE[ghLvl] && SS_GREENHOUSE[ghLvl].par) || hist.length) : ((playingDaily || chapter === "endless") ? dailyPar : ((L[S.lvl] && L[S.lvl].par) || hist.length));
      SunnyAnalytics.level("complete", levelKey(), starCount(hist.length, parNow));
      try {
        if (sessionT0 && !localStorage.sunnyFirstWin) {
          localStorage.sunnyFirstWin = "1";
          SunnyAnalytics.firstWin(Math.round(performance.now() - sessionT0));
        }
      } catch (e) {}
    }
    if (!playingDaily && chapter === "base") {
      lastFresh = S.garden.indexOf(S.lvl) < 0;
      if (lastFresh) S.garden.push(S.lvl);
      if (S.garden.length >= L.length && !S.happy) {
        S.happy = true;
        if (window.Portal && Portal.happytime) Portal.happytime();
      }
    } else {
      lastFresh = false;
      var today = ymd(new Date());
      var next = SUNNY_PROGRESS.nextStreak(today, S.dailyDone || "", S.streak || 0, !!S.graceUsed);
      S.streak = next.streak; S.graceUsed = next.graceUsed; S.dailyDone = today;
    }
    save();
    var stars = starCount(hist.length, playingDaily ? dailyPar : ((L[S.lvl] && L[S.lvl].par) || hist.length));
    flyMs = (!playingDaily && lastFresh && !reduced()) ? 500 : 0;
    cardAt = 0;
    readyAt = 0;
    if (flyMs) {
      var P = layout();
      var src = P[0];
      for (var i = 0; i < tubes.length; i++) if (tubes[i].length) src = P[i];
      var br = $("bGarden").getBoundingClientRect(), cr = cv.getBoundingClientRect();
      flight = { t0: winT0, ms: flyMs, x0: src.x, y0: src.y + 20, x1: br.left + br.width / 2 - cr.left, y1: br.top + br.height / 2 - cr.top };
    } else flight = null;
    SFX.win();
    sync(); kick();
  }
  function skipWin() {
    if (!won) return;
    winSkip = true; flight = null;
    if (!cardOn) showCard();
    $("bNext").disabled = false;
    $("bGarden").classList.remove("punch");
    sync();
  }
  function updateWin(ts) {
    if (winAfter && !won && ts >= winAfter && !anim && !pendingBloom) { winAfter = 0; beginWin(); }
    if (!won) return;
    var e = ts - winT0;
    if (!didPunch && flyMs && e >= flyMs) {
      didPunch = true;
      $("bGarden").classList.add("punch");
    }
    if (!cardOn && (winSkip || e >= cardAt)) showCard();
    if ($("bNext").disabled && (winSkip || e >= readyAt)) $("bNext").disabled = false;
  }
  function line(k) {
    var bag = window.SS_STRINGS || {};
    return bag[k] || k;
  }
  function hintBag() {
    try { return JSON.parse(localStorage.sunnyHints || "{}"); } catch (e) { return {}; }
  }
  function hintSeen(name) { return !!hintBag()[name]; }
  function markHint(name) {
    var bag = hintBag();
    bag[name] = 1;
    try { localStorage.sunnyHints = JSON.stringify(bag); } catch (e) {}
  }
  var tutor = null, coach = null;
  function tutorTarget() { return tutor.step === 0 ? tutor.src : tutor.dst; }
  function lessonPair() {
    var emptyI = -1, srcI = -1, gi;
    for (gi = 0; gi < tubes.length; gi++) if (!tubes[gi].length) { emptyI = gi; break; }
    for (gi = 0; gi < tubes.length; gi++) if (emptyI >= 0 && C.canPour(tubes, gi, emptyI, rules)) { srcI = gi; break; }
    return { src: srcI, dst: emptyI };
  }
  function showTutor() {
    var el = $("tutor");
    el.hidden = false;
    el.setAttribute("data-step", String(tutor.step + 1));
    $("tutorLine").textContent = line(tutor.step === 0 ? "tutorTap" : "tutorPour");
    $("tutorSkip").textContent = line("tutorSkip");
    $("coach").hidden = true;
  }
  function beginTutorial(replay) {
    if (tutor) return;
    var snap = null;
    if (replay) {
      snap = { tubes: tubes, hidden: hidden, hist: hist, sel: sel, won: won, chapter: chapter, rules: rules, playingDaily: playingDaily, view: view };
      chapter = "base"; playingDaily = false; won = false; cardOn = false;
      useLevel(L[0]);
      resetBoard();
      view = "play";
      if (window.Portal) Portal.gameplayStart();
    } else resetBoard();
    var pair = lessonPair();
    if (pair.src < 0) return;
    coach = null;
    tutor = { step: 0, src: pair.src, dst: pair.dst, replay: !!replay, snap: snap, t0: performance.now() };
    showTutor();
    sync(); kick(); draw();
  }
  function endTutorial(kind) {
    if (!tutor) return;
    window.__tutorMs = Math.round(performance.now() - tutor.t0);
    try { localStorage.sunnyTutorial = "1"; } catch (e) {}
    if (window.SunnyAnalytics && SunnyAnalytics.design) SunnyAnalytics.design("tutorial_" + kind);
    var snap = tutor.snap;
    tutor = null;
    $("tutor").hidden = true;
    $("tutor").removeAttribute("data-step");
    if (snap) {
      tubes = snap.tubes; hidden = snap.hidden; hist = snap.hist; sel = snap.sel; won = snap.won;
      chapter = snap.chapter; rules = snap.rules; playingDaily = snap.playingDaily; view = snap.view;
      if (view !== "play" && window.Portal) Portal.gameplayStop();
    }
    sync(); kick(); draw();
  }
  function maybeCoach() {
    if (tutor || coach || view !== "play" || won) return;
    var found = null;
    if (rules && rules.locked && rules.locked.some(Boolean) && !hintSeen("lock")) found = ["lock", rules.locked.findIndex(Boolean), "hintLock"];
    else if (rules && rules.label && rules.label.some(function (v) { return v != null; }) && !hintSeen("label")) found = ["label", rules.label.findIndex(function (v) { return v != null; }), "hintLabel"];
    else if (rules && rules.cap && rules.cap.some(function (c) { return c < 4; }) && !hintSeen("short")) found = ["short", rules.cap.findIndex(function (c) { return c < 4; }), "hintShort"];
    else if (hidden.some(function (h) { return h > 0; }) && !hintSeen("buds")) found = ["buds", hidden.findIndex(function (h) { return h > 0; }), "hintBuds"];
    if (!found || found[1] < 0) return;
    coach = { name: found[0], pot: found[1] };
    $("coach").hidden = false;
    $("coach").textContent = line(found[2]);
  }
  function dismissCoach() {
    if (!coach) return;
    markHint(coach.name);
    coach = null;
    $("coach").hidden = true;
  }
  function placeFinger() {
    var finger = $("finger");
    var pot = -1;
    if (tutor && view === "play") pot = tutorTarget();
    else if (coach && view === "play") pot = coach.pot;
    if (pot < 0) { finger.hidden = true; return; }
    var P = layout();
    var p = P[pot];
    if (!p) { finger.hidden = true; return; }
    finger.hidden = false;
    finger.style.left = p.x + "px";
    finger.style.top = (p.y + p.h * 0.42) + "px";
    var line = tutor ? $("tutor") : $("coach");
    if (!line || line.hidden) return;
    var lowest = 0;
    for (var i = 0; i < P.length; i++) lowest = Math.max(lowest, P[i].y + P[i].h);
    var bar = $("bar").getBoundingClientRect();
    var bubbleH = line.offsetHeight || 48;
    var y = bar.top - bubbleH - 10;
    if (y < lowest + 18) y = lowest + 18;
    line.style.top = y + "px";
  }
  function tapPot(i) {
    if (won || anim) return;
    if (coach) dismissCoach();
    if (tutor && i !== tutorTarget()) return;
    hintMv = null; hintReveal = null;
    if (sel < 0) {
      if (tubes[i].length) {
        sel = i; aimLift(10, "outBack", 140); SFX.sel();
        if (tutor && tutor.step === 0 && sel === tutor.src) { tutor.step = 1; showTutor(); }
      }
    } else if (sel === i) { sel = -1; aimLift(0, "outCubic", 160); }
    else {
      var before = [C.clone(tubes), hidden.slice()];
      var from = sel, color = tubes[sel][tubes[sel].length - 1];
      var fromHidden = hidden[sel];
      if (rules && C.isLocked(tubes, rules, i)) { SFX.thup(); return; }
      var n = C.pour(tubes, sel, i, rules);
      if (n) {
        hist.push(before); sel = -1; aimLift(0, "outCubic", 140);
        funnel(levelKey(), "moves");
        if (tutor && i === tutor.dst) {
          var back = !!tutor.snap;
          endTutorial("complete");
          if (back) { draw(); return; }
        }
        var levelClear = C.solved(tubes, rules);
        if (reduced()) {
          anim = null;
          if (C.bloom(tubes, hidden)) SFX.bloom();
          if (C.solved([tubes[i]]) && tubes[i].length) beginBloom(i, color, performance.now());
          if (levelClear) winAfter = performance.now() + 80;
          kick();
        } else {
          if (C.bloom(tubes, hidden)) setTimeout(SFX.bloom, 180);
          startPour(from, i, n, color, fromHidden, levelClear);
        }
        idleSince = performance.now();
        sync();
      } else {
        SFX.thup();
        if (reduced()) redAt[i] = performance.now();
        else shakes[i] = performance.now();
        sel = tubes[i].length ? i : -1;
        aimLift(sel >= 0 ? 10 : 0, sel >= 0 ? "outBack" : "outCubic", sel >= 0 ? 140 : 160);
        kick();
      }
    }
    draw();
  }
  function ymd(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function dayIndex(d) {
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }
  function startDaily() {
    var made = C.makeLevel(dayIndex(new Date()) % 24);
    dailyLevel = { id: 3, colors: made.colors, tubes: made.tubes, par: made.par };
    dailyPar = made.par || 12;
    chapter = "daily"; playingDaily = true;
    useLevel(dailyLevel);
    resetBoard();
    funnel("d", "starts");
    if (!sessionT0) sessionT0 = performance.now();
    if (window.SunnyAnalytics) SunnyAnalytics.level("start", "d");
    view = "play"; won = false;
    Portal.gameplayStart();
    sync(); kick(); draw();
  }
  function startGreenhouse(i) {
    if (!owns(GH_ID)) return;
    chapter = "greenhouse"; playingDaily = false; ghLvl = i;
    useLevel(SS_GREENHOUSE[i]);
    resetBoard();
    funnel(levelKey(), "starts");
    if (!sessionT0) sessionT0 = performance.now();
    if (window.SunnyAnalytics) SunnyAnalytics.level("start", levelKey());
    view = "play"; won = false;
    Portal.gameplayStart();
    sync(); kick(); draw();
  }
  function startEndless(n) {
    chapter = "endless"; playingDaily = false; endlessN = n; S.endless = n;
    var made = C.makeLevel(40 + n);
    endlessLevel = { id: 3, colors: made.colors, tubes: made.tubes, par: made.par };
    dailyPar = made.par;
    useLevel(endlessLevel);
    resetBoard();
    funnel(levelKey(), "starts");
    if (!sessionT0) sessionT0 = performance.now();
    if (window.SunnyAnalytics) SunnyAnalytics.level("start", levelKey());
    view = "play"; won = false;
    Portal.gameplayStart();
    save(); sync(); kick(); draw();
  }
  function showGate(num) {
    var need = SUNNY_PROGRESS.gateNeed(num);
    $("gateT").textContent = t("gateT");
    if (num > frontier()) { $("gateT").textContent = line("lockedT"); $("gateP").textContent = line("beatFirst") + " " + t("level") + " " + frontier(); }
    else $("gateP").textContent = t("gateP") + " " + totalStars() + " / " + need;
    $("gateCard").hidden = false;
  }
  function openMap() {
    var box = $("mapList");
    box.innerHTML = "";
    SUNNY_PROGRESS.PROG.bands.forEach(function (b) {
      var h = document.createElement("h3");
      var bs = 0; for (var q = b.from; q <= b.to; q++) bs += (S.stars[q] || 0);
      h.textContent = (line("garden" + b.id) !== "garden" + b.id ? line("garden" + b.id) : t("band") + " " + b.id) + "  ·  ★ " + bs + "/" + ((b.to - b.from + 1) * 3);
      box.appendChild(h);
      var row = document.createElement("div");
      row.className = "map-row";
      for (var n = b.from; n <= b.to; n++) {
        var btn = document.createElement("button");
        btn.type = "button";
        var open = canPlay(n);
        btn.innerHTML = n + "<small>" + (S.stars[n] ? "★★★".slice(0, S.stars[n]) : (open ? "▶" : "🔒")) + "</small>";
        if (open && !S.stars[n]) btn.className = "cur";
        btn.disabled = !open;
        btn.setAttribute("data-level", String(n));
        if (!SUNNY_PROGRESS.bandOpen(n, totalStars())) btn.title = t("gateT");
        (function (num, ok) {
          btn.onclick = function () { if (!ok) { showGate(num); return; } $("map").hidden = true; load(num - 1); view = "play"; Portal.gameplayStart(); };
        })(n, open);
        row.appendChild(btn);
      }
      box.appendChild(row);
    });
    if (owns(GH_ID)) {
      var hg = document.createElement("h3"); hg.textContent = t("greenhouse"); box.appendChild(hg);
      var grow = document.createElement("div"); grow.className = "map-row";
      var gb = document.createElement("button"); gb.type = "button"; gb.textContent = t("greenhouse");
      gb.onclick = function () { $("map").hidden = true; startGreenhouse(0); };
      grow.appendChild(gb); box.appendChild(grow);
    }
    if ((S.stars[30] || 0) > 0) {
      var he = document.createElement("h3"); he.textContent = t("endless"); box.appendChild(he);
      var er = document.createElement("div"); er.className = "map-row";
      var eb = document.createElement("button"); eb.type = "button"; eb.textContent = t("endless");
      eb.onclick = function () { $("map").hidden = true; startEndless((S.endless || 0) + 1); };
      er.appendChild(eb); box.appendChild(er);
    }
    var stars = document.createElement("p");
    stars.textContent = "★ " + totalStars() + " / " + (L.length * 3);
    box.appendChild(stars);
    $("map").hidden = false;
  }
  function enterGarden(from) {
    gardenFrom = from;
    view = "garden";
    if (from === "play") Portal.gameplayStop();
    var now = performance.now(), delay = 0;
    S.garden.forEach(function (id) {
      if (S.seen.indexOf(id) < 0) { grows[id] = now + delay; delay += 80; S.seen.push(id); }
    });
    if (S.garden.length >= L.length && !S.happy) {
      S.happy = true;
      if (window.Portal && Portal.happytime) Portal.happytime();
    }
    save(); sync(); kick(); draw();
  }
  function buildThemes() {
    var box = $("themes"); if (!box) return;
    box.innerHTML = "";
    Object.keys(A.THEMES).forEach(function (name) {
      if (name === "terracotta") return;
      var b = document.createElement("button");
      b.type = "button"; b.textContent = name;
      b.style.background = A.THEMES[name][2];
      b.onclick = function () { if (!owns(POT_ID)) return; S.theme = name; save(); draw(); };
      box.appendChild(b);
    });
  }
  function renderShop() {
    var list = $("shopList"); if (!list || !window.SunnyStore) return;
    list.innerHTML = "";
    var names = {
      "sunnyside.sunnysort.greenhouse": ["ghName", "ghBlurb"],
      "sunnyside.sunnysort.pots": ["potName", "potBlurb"],
      "sunnyside.sunnysort.supporter": ["supName", "supBlurb"]
    };
    SunnyStore.list().forEach(function (row) {
      var p = document.createElement("p");
      var keys = names[row.id] || [];
      var title = keys[0] ? t(keys[0]) : row.title;
      var blurb = keys[1] ? t(keys[1]) : row.blurb;
      var price = row.owned ? t("owned") : (row.price || "");
      p.textContent = title + " — " + blurb + (price ? " — " + price : "");
      list.appendChild(p);
      if (!row.owned && row.purchasable) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = t("buy");
        b.onclick = function () { SunnyStore.buy(row.id).then(function (res) { if (res && res.url) window.open(res.url, "_blank", "noopener"); }); };
        list.appendChild(b);
      }
    });
  }
  function offerHint() {
    if (hintOffered || won || view !== "play" || anim) return;
    hintOffered = true;
    $("adCard").hidden = false;
    Portal.gameplayStop();
  }
  function maybeOffer(ts) {
    if (hintOffered || won || view !== "play" || anim || !$("adCard").hidden) return;
    if (undos >= SUNNY_PROGRESS.PROG.hintUndos || (idleSince && ts - idleSince > SUNNY_PROGRESS.PROG.hintIdleMs)) offerHint();
  }
  function next() {
    if ($("bNext").disabled) return;
    if (window.__adBusy) return;
    window.__adBusy = true;
    if (playingDaily) { window.__adBusy = false; _next0(); return; }
    Portal.ad("midgame", function () { window.__adBusy = false; _next0(); });
  }
  function _next0() {
    won = false; cardOn = false; lastFresh = false; clearPool();
    $("bNext").disabled = false;
    if (playingDaily) {
      playingDaily = false; view = "title";
      Portal.gameplayStop();
      sync(); draw(); return;
    }
    if (chapter === "greenhouse") {
      if (ghLvl < SS_GREENHOUSE.length - 1) startGreenhouse(ghLvl + 1);
      else { chapter = "base"; enterGarden("play"); }
      return;
    }
    if (chapter === "endless") { startEndless(endlessN + 1); return; }
    if (S.lvl < L.length - 1) {
      var nxt = S.lvl + 2;
      if (!SUNNY_PROGRESS.bandOpen(nxt, totalStars())) { showGate(nxt); view = "play"; return; }
      load(S.lvl + 1); view = "play"; Portal.gameplayStart();
    } else if ((S.stars[L.length] || 0) > 0) startEndless((S.endless || 0) + 1);
    else enterGarden("play");
  }
  function frame(ts) {
    raf = 0;
    var dt = lastTs ? Math.min(50, ts - lastTs) : 16.7;
    lastTs = ts;
    stepWob(dt);
    stepPool(dt);
    draw(ts);
    updateWin(ts);
    if (view === "play" && !won && !anim && ts - lastJuice > 2000) {
      lastJuice = ts;
      var pots = layout();
      if (pots.length) {
        var pi = Math.floor(ts / 500) % pots.length;
        burst(pots[pi].x, pots[pi].y + pots[pi].h * 0.28, 10, "#fff4c2", 90, 460, 320, false);
        tone(760, 0.05, 0.02, "sine");
      }
    }
    maybeOffer(ts);
    checkStuck();
    var hintBusy = hintReveal && (ts - hintReveal) < 420;
    if (!document.hidden && (anim || won || winAfter || pendingBloom || hintBusy || !reduced())) kick();
  }
  var failOn = false;
  function checkStuck() {
    if (view !== "play" || won || anim || winAfter || pendingBloom || tutor || failOn) return;
    if (C.solved(tubes, rules) || C.moves(tubes, rules).length) return;
    failOn = true;
    $("failT").textContent = line("stuckT");
    $("failWhy").textContent = line("stuckWhy");
    $("failTip").textContent = line("stuckTip");
    $("failUndo").textContent = t("undo");
    $("failRetry").textContent = line("retry");
    $("failCard").hidden = false;
    SFX.thup();
    if (window.SunnyAnalytics) SunnyAnalytics.level("fail", levelKey());
  }
  function hideFail() { failOn = false; $("failCard").hidden = true; }
  $("failUndo").onclick = function () { hideFail(); $("bUndo").click(); };
  $("failRetry").onclick = function () { hideFail(); $("bReset").click(); };
  function hit(x, y) {
    var P = layout(), i;
    for (i = P.length - 1; i >= 0; i--) {
      var p = potVis(P[i], i);
      if (x > p.x - p.w / 2 - 8 && x < p.x + p.w / 2 + 8 && y > p.y - 28 && y < p.y + p.h + 14) return i;
    }
    return -1;
  }

  cv.addEventListener("pointerdown", function (e) {
    ac();
    if (won) { if ($("bNext").disabled) skipWin(); return; }
    if (view !== "play") return;
    var r = cv.getBoundingClientRect();
    var i = hit(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) tapPot(i);
  });
  $("winCard").addEventListener("pointerdown", function (e) {
    if (e.target.closest && e.target.closest("button")) return;
    if (!won) return;
    if ($("bNext").disabled) skipWin();
    else if (e.target === $("winCard")) next();
  });
  function startPlay() {
    chapter = "base"; playingDaily = false; useLevel(L[Math.min(S.lvl, L.length - 1)]);
    view = "play"; won = false; cardOn = false;
    idleSince = performance.now();
    funnel(levelKey(), "starts");
    if (!sessionT0) sessionT0 = performance.now();
    if (window.SunnyAnalytics) SunnyAnalytics.level("start", levelKey());
    Portal.gameplayStart();
    sync(); kick(); draw();
    if (!localStorage.sunnyTutorial && S.lvl === 0 && chapter === "base") beginTutorial(false);
  }
  $("bPlay").onclick = startPlay;
  $("bDaily").onclick = function () { startDaily(); };
  $("bMap").onclick = function () { openMap(); };
  $("mapX").onclick = function () { $("map").hidden = true; };
  $("gateOk").onclick = function () { $("gateCard").hidden = true; };
  $("bShopOpen").onclick = function () { renderShop(); $("shop").hidden = false; };
  $("shopX").onclick = function () { $("shop").hidden = true; };
  $("bRestore").onclick = function () { SunnyStore.restore().then(function () { renderShop(); SunnyStore.applyVisibility(document); }); };
  $("bRedeem").onclick = function () {
    SunnyStore.redeem($("codeIn").value).then(function (r) {
      $("codeMsg").textContent = r.ok ? t("owned") : t("code");
      renderShop(); SunnyStore.applyVisibility(document); sync();
    });
  };
  buildThemes();
  $("bTitleGarden").onclick = function () { enterGarden("title"); };
  $("bGarden").onclick = function () { if (!won) enterGarden("play"); };
  $("bBack").onclick = function () {
    if (gardenFrom === "play") { view = "play"; Portal.gameplayStart(); }
    else view = "title";
    sync(); kick(); draw();
  };
  $("bUndo").onclick = function () {
    if (tutor) return;
    if (hist.length && !won && !anim) {
      var pair = hist.pop(); tubes = pair[0]; hidden = pair[1]; sel = -1; anim = null; aimLift(0, "outCubic", 120);
      undos++; funnel(levelKey(), "undos");
      for (var i = 0; i < tubes.length; i++) if (!(C.solved([tubes[i]]) && tubes[i].length)) { delete goldAt[i]; delete bloomAt[i]; }
      sync(); draw();
    }
  };
  $("bReset").onclick = function () { if (tutor) return; if (!won) { funnel(levelKey(), "restarts"); if (window.SunnyAnalytics) SunnyAnalytics.level("fail", levelKey()); if (playingDaily) startDaily(); else if (chapter === "greenhouse") startGreenhouse(ghLvl); else if (chapter === "endless") startEndless(endlessN); else load(S.lvl); } };
  $("bHint").onclick = function () { if (tutor) return; if (!won && view === "play" && !anim) offerHint(); };
  $("tutorSkip").onclick = function () { endTutorial("skip"); };
  $("bHow").onclick = function () { $("settings").hidden = true; beginTutorial(true); };
  $("adNo").onclick = function () { $("adCard").hidden = true; if (view === "play" && !won) Portal.gameplayStart(); };
  $("adYes").onclick = function () {
    $("adCard").hidden = true;
    Portal.ad("rewarded", function (ok) { if (ok) hintNow(); else if (view === "play" && !won) Portal.gameplayStart(); });
  };
  function hintNow() {
    $("adCard").hidden = true;
    S.hints++; funnel(levelKey(), "hints");
    var s = C.solve(tubes);
    hintMv = s && s.moves[0] || null;
    hintReveal = performance.now();
    if (!s) { hintMv = null; hintReveal = null; if (hist.length) { var pair = hist.pop(); tubes = pair[0]; hidden = pair[1]; } }
    if (view === "play" && !won) Portal.gameplayStart();
    save(); kick(); draw();
  }
  $("bSound").onclick = function () { if (portalMuted()) return; S.mute = !S.mute; save(); toggles(); if (!S.mute) SFX.sel(); };
  $("bSettings").onclick = function () {
    if ($("pauseT")) $("pauseT").textContent = line("howToPlay");
    if ($("how1")) $("how1").textContent = line("howTap");
    if ($("how2")) $("how2").textContent = line("howPour");
    if ($("how3")) $("how3").textContent = line("howMatch");
    $("settings").hidden = false;
    labels();
  };
  $("setX").onclick = function () { $("settings").hidden = true; };
  $("bOpt").onclick = function () {
    if (window.SunnyAnalytics) SunnyAnalytics.setOptOut(!SunnyAnalytics.optedOut());
    labels();
  };
  $("bMotion").onclick = function () {
    S.reduce = !S.reduce; anim = null; shakes = {}; redAt = {}; clearPool(); flight = null;
    save(); toggles(); sync(); kick(); draw();
  };
  $("bShop").hidden = true;
  $("bShop").textContent = t("shop");
  if (window.Portal && Portal.noShop) { $("bShop").onclick = null; $("shopCard").hidden = true; }
  $("shX").onclick = function () { $("shopCard").hidden = true; };
  $("bLang").onclick = function () { S.lang = S.lang === "en" ? "es" : "en"; save(); labels(); draw(); };
  $("bNext").onclick = function () { next(); };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    lastTs = 0;
    draw();
    kick();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; lastTs = 0; }
    else { lastTs = 0; kick(); }
  });
  window.addEventListener("resize", resize);

  function onPortalReady() { startPlay(); }
  window.SS = {
    get state() {
      return {
        lvl: S.lvl, tubes: tubes, won: won, view: view, garden: S.garden.length, lang: S.lang,
        moves: hist.length, hint: hintMv, hidden: hidden.slice(), mute: !!S.mute, reduce: !!S.reduce, animating: !!anim, daily: !!playingDaily, streak: S.streak || 0
      };
    },
    layout: function () { return layout(); },
    load: load,
    openMap: function () { openMap(); },
    stuck: function () { return failOn; },
    next: next,
    onPortalReady: onPortalReady,
    onPortalMute: function () {
      toggles();
      if (portalMuted() && AC && AC.state === "running") AC.suspend().catch(function () {});
    }
  };
  useLevel(L[Math.min(S.lvl, L.length - 1)]);
  if (window.SunnyStore) {
    var onPortal = !!(window.Portal && (Portal.noShop || Portal.enabled));
    SunnyStore.init({ gameId: "sunnysort", catalog: window.SUNNY_CATALOG, enableWeb: !onPortal, buyUrls: {} }).then(function () {
      SunnyStore.applyVisibility(document);
    });
    SunnyStore.on(function () { SunnyStore.applyVisibility(document); sync(); });
  }
  labels();
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });
})();
