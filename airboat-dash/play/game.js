/* Airboat Dash visuals. Mechanics, scoring, and ad_best live in sim.js. */
(function () {
  "use strict";

  const A = window.AD;
  if (!A) return;

  const cv = document.getElementById("c");
  const ctx = cv.getContext("2d", { alpha: false });
  const FONT = 'Fredoka, "Trebuchet MS", "Segoe UI", sans-serif';
  const PI2 = Math.PI * 2;

  let cssW = 0, cssH = 0, dpr = 1, scale = 1;
  let viewX = 0, viewY = 0, viewWorldW = A.W, viewWorldH = A.H;
  let st = null;
  let best = 0;
  let newBest = false;
  try { best = +localStorage.getItem("ad_best") || 0; } catch (e) { best = 0; }
  let userMuted = false;
  try { userMuted = localStorage.getItem("ad_mute") === "1"; } catch (e) { userMuted = false; }

  let mode = "menu";
  let last = performance.now();
  let time = 0;
  let scroll = 0;
  let cruise = 60;
  let frameFlow = 60;
  let fanAngle = 0;
  let shake = 0;
  let flash = 0;
  let crashT = 0;
  let pop = 0;
  let scorePop = 0;
  let lastScore = -1;
  let wakeAcc = 0;
  let hoverBtn = false;

  const particles = [];
  const floaters = [];
  const shocks = [];

  let bankTile = null, grainTile = null, bankPat = null, grainPat = null;
  let actx = null, master = null, engineGain = null, engineFilter = null, engineOsc = null;
  let engLevel = 0;
  let lastTick = 0;

  const STEP = 1 / 60;
  const BANK_RAD = 10 * Math.PI / 180;
  let acc = 0;
  let hidden = false;
  let slowAcc = 0;
  let dprCap = 2;
  let runBest = 0;
  let passedMark = false;
  let ribbonT = 0;
  let secondWindUsed = false;
  let windDeclined = false;
  let adNote = "";
  let invuln = 0;
  let hitStop = 0;
  let crashAge = 0;
  let crashSpinT = 0;
  let countP = 1;
  let panelT = 1;
  let finalScore = 0;
  let finalDist = 0;
  let slide = null;
  let bankTarget = 0;
  const bankSpring = { x: 0, v: 0, k: 632, c: 25 };
  let trauma = 0;
  let mangoPop = 0;
  let chainN = 0;
  let chainAt = 0;
  let bankMango = 0;
  let activeSkin = "classic";
  let ownedSkins = ["classic"];
  let reduced = false;
  let heldId = "";
  const uiHits = [];
  const POOL = [];
  for (let pi = 0; pi < 300; pi++) {
    POOL.push({ on: false, kind: "foam", x: 0, y: 0, vx: 0, vy: 0, flow: 0, grav: 0, life: 0, max: 1, size: 3, color: "#fff" });
  }
  const FLIGHTS = [];
  for (let fi = 0; fi < 8; fi++) FLIGHTS.push({ on: false, x: 0, y: 0, t: 0 });
  let stars = 0;
  let doneMissions = [];
  let riverId = "day";
  let riverPref = "day";
  let wakeId = "foam";
  let funnel = { runs: [], bins: {} };
  let laneMark = 0;
  let boostsThisRun = 0;
  let hintsOn = true;
  let firstWinSent = false;
  let tutorialSeen = false;
  let hintRamp = false;
  let hintGator = false;
  let hintNight = false;
  let tutorial = null;
  let forceTutorial = false;
  let hintLeft = 0;
  let hintKey = "";
  const STRINGS = {
    "tutorial.steer": "Tap this side",
    "tutorial.mango": "Tap to grab it",
    "tutorial.dodge": "Tap away from it",
    "tutorial.skip": "Skip",
    "tutorial.how": "How to play",
    "tutorial.steerCard": "Tap a side to steer",
    "tutorial.mangoCard": "Grab the mangos",
    "tutorial.dodgeCard": "Dodge logs and gators",
    "tutorial.rampCard": "Ramps give a boost",
    "hint.ramp": "Ramps give a boost",
    "hint.gator": "Steer off the gator",
    "hint.night": "Night obstacles stop you",
    "pause.title": "Paused",
    "pause.resume": "Resume"
  };
  try {
    firstWinSent = localStorage.getItem("ad_first_win") === "1";
    tutorialSeen = localStorage.getItem("ad_tutorial") === "1";
    hintRamp = localStorage.getItem("ad_hint_ramp") === "1";
    hintGator = localStorage.getItem("ad_hint_gator") === "1";
    hintNight = localStorage.getItem("ad_hint_night") === "1";
  } catch (e) { firstWinSent = false; }
  fetch("strings-en.json").then(function (r) { return r.json(); }).then(function (data) {
    if (data && typeof data === "object") {
      Object.keys(STRINGS).forEach(function (k) { if (typeof data[k] === "string") STRINGS[k] = data[k]; });
    }
  }).catch(function () {});
  function tr(key) { return STRINGS[key] || key; }
  const PAL = {
    classic: { a: "#ddd4c4", b: "#fffaf3", c: "#cfc6b6", stripe: "#ef5b4c", deck: "#f6f0e4", cap: "#f0c14a", brim: "#ef5b4c", seat: "#2a7494" },
    swamp: { a: "#b7c99a", b: "#e7f2cc", c: "#8eaa72", stripe: "#2f6b3a", deck: "#d7e6b4", cap: "#7ea24e", brim: "#2f6b3a", seat: "#3d5c38" },
    flamingo: { a: "#ffd0dc", b: "#fff1f5", c: "#f0a8bc", stripe: "#ef5b8a", deck: "#ffe4ec", cap: "#ff8fb3", brim: "#ef5b8a", seat: "#d45d86" },
    police: { a: "#f3f6fb", b: "#ffffff", c: "#d5dde8", stripe: "#1d4e89", deck: "#f7f9fc", cap: "#1d4e89", brim: "#f0c14a", seat: "#163a66" },
    reed: { a: "#d5e2b8", b: "#f3f8e4", c: "#a9c48a", stripe: "#3f6b32", deck: "#e4efcc", cap: "#6e8f45", brim: "#3f6b32", seat: "#355c30" },
    sunset: { a: "#ffd0a8", b: "#fff0dc", c: "#e8a070", stripe: "#e36b3a", deck: "#ffe4c8", cap: "#f0a060", brim: "#c45a28", seat: "#a84830" },
    heron: { a: "#d5dde6", b: "#f4f7fb", c: "#b7c3d0", stripe: "#5c6b7a", deck: "#e7edf3", cap: "#8aa0b4", brim: "#3d4c5c", seat: "#3d4c5c" },
    lantern: { a: "#2a241c", b: "#4a3b2a", c: "#1c1612", stripe: "#e7a23a", deck: "#3a2e22", cap: "#ffd56a", brim: "#c47a22", seat: "#6b4a20" },
    ivory: { a: "#f7f1e4", b: "#fffaf3", c: "#e6dcc8", stripe: "#c4a574", deck: "#fffaf3", cap: "#f0e2c4", brim: "#b8956a", seat: "#8d7352" },
    violet: { a: "#d9c4ea", b: "#f3e8fb", c: "#b894d4", stripe: "#6a3d8f", deck: "#eadcf6", cap: "#b07ad4", brim: "#5a2e80", seat: "#4a2870" },
    gold: { a: "#f0d78a", b: "#fff3c4", c: "#d4b15a", stripe: "#a87820", deck: "#ffe9a8", cap: "#f0c14a", brim: "#8a6418", seat: "#7a5a18" },
    coral: { a: "#ffc8bc", b: "#ffe4dc", c: "#e8a090", stripe: "#d45a48", deck: "#ffd8ce", cap: "#f09888", brim: "#c44838", seat: "#a84840" },
    moss: { a: "#8eaa78", b: "#c5d6a8", c: "#6d8858", stripe: "#2c4a28", deck: "#d5e4bc", cap: "#6d8858", brim: "#243c20", seat: "#2c4a28" }
  };

  function loadStore() {
    try {
      bankMango = +localStorage.getItem("ad_bank") || 0;
      const skin = localStorage.getItem("ad_skin");
      const owned = localStorage.getItem("ad_owned");
      if (owned) ownedSkins = owned.split(",");
      if (ownedSkins.indexOf("classic") < 0) ownedSkins.unshift("classic");
      stars = +localStorage.getItem("ad_stars") || 0;
      doneMissions = (localStorage.getItem("ad_missions") || "").split(",").filter(Boolean);
      riverPref = localStorage.getItem("ad_river") === "night" ? "night" : "day";
      riverId = "day";
      wakeId = localStorage.getItem("ad_wake") || "foam";
      const rawFunnel = localStorage.getItem("ad_funnel");
      if (rawFunnel) funnel = JSON.parse(rawFunnel);
      if (skin && skinUnlocked(skin)) activeSkin = skin;
      reduced = localStorage.getItem("ad_reduce") === "1";
    } catch (e) { /* private mode */ }
    loadBest();
  }
  loadStore();

  function saveStore() {
    try {
      localStorage.setItem("ad_bank", bankMango);
      localStorage.setItem("ad_skin", activeSkin);
      localStorage.setItem("ad_owned", ownedSkins.join(","));
      localStorage.setItem("ad_reduce", reduced ? "1" : "0");
      localStorage.setItem("ad_stars", stars);
      localStorage.setItem("ad_missions", doneMissions.join(","));
      localStorage.setItem("ad_river", riverId);
      localStorage.setItem("ad_wake", wakeId);
      localStorage.setItem("ad_funnel", JSON.stringify(funnel));
    } catch (e) { /* private mode */ }
  }

  function ownsPack(id) {
    return !!(window.SunnyStore && SunnyStore.owns && SunnyStore.owns(id));
  }
  function ownsNight() { return ownsPack("sunnyside.airboat.nightriver"); }
  function ownsBoats() { return ownsPack("sunnyside.airboat.boats"); }
  function ownsSupporter() { return ownsPack("sunnyside.airboat.supporter"); }
  function isNight() { return riverId === "night" && ownsNight(); }
  function bestStorageKey() { return isNight() ? "ad_best_night" : "ad_best"; }
  function loadBest() {
    try { best = +localStorage.getItem(bestStorageKey()) || 0; } catch (e) { best = 0; }
  }
  function topSpeed() {
    return (window.ADProgress && ADProgress.cfg.speed.cap) || 520;
  }
  function skinUnlocked(id) {
    if (id === "classic" || ownedSkins.indexOf(id) >= 0) return true;
    const rank = (window.ADProgress ? ADProgress.cfg.rankSkins : []).filter(function (s) { return s.id === id; })[0];
    if (rank) return stars >= rank.stars;
    const paid = (window.ADProgress ? ADProgress.cfg.paidSkins : []).filter(function (s) { return s.id === id; })[0];
    return !!(paid && ownsBoats());
  }
  function pickerSkins() {
    const P = window.ADProgress;
    const list = [{ id: "classic", name: "Classic", cost: 0, earn: "free" }];
    (P ? P.cfg.mangoSkins : []).forEach(function (s) { list.push({ id: s.id, name: s.name, cost: s.cost, earn: "mango" }); });
    (P ? P.cfg.rankSkins : []).forEach(function (s) { list.push({ id: s.id, name: s.name, cost: 0, earn: "rank", stars: s.stars }); });
    if (ownsBoats()) (P ? P.cfg.paidSkins : []).forEach(function (s) { list.push({ id: s.id, name: s.name, cost: 0, earn: "pack" }); });
    return list;
  }

  function motionOff() {
    let os = false;
    try { os = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { os = false; }
    return reduced || os;
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { return t * t * t; }
  function easeOutBack(t) {
    const s = 1.2;
    return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  }

  function springStep(p, target, dt) {
    p.v += ((target - p.x) * p.k - p.v * p.c) * dt;
    p.x += p.v * dt;
  }

  function noise1(x) {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    const h = function (n) {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return (s - Math.floor(s)) * 2 - 1;
    };
    return h(i) * (1 - u) + h(i + 1) * u;
  }

  function addTrauma(a) {
    if (motionOff()) return;
    trauma = Math.min(1, trauma + a);
  }

  function sampleShake() {
    if (motionOff() || trauma <= 0) return { x: 0, y: 0 };
    const s = trauma * trauma;
    const f = time * 1000 * 0.03;
    return { x: 10 * s * noise1(f), y: 10 * s * noise1(f + 99) };
  }

  function palette() { return PAL[activeSkin] || PAL.classic; }

  function pushHit(id, r) { uiHits.push({ id: id, x: r.x, y: r.y, w: r.w, h: r.h }); }

  function windAvailable() {
    return mode === "over" && !!st && !secondWindUsed && !windDeclined && runBest > 0 && st.score > runBest * 0.5;
  }

  function riverLeft() { return A.X0; }
  function riverRight() { return A.X0 + A.LW * A.LANES; }
  function riverMid() { return A.X0 + (A.LW * A.LANES) / 2; }
  function layerScroll(mult) { return motionOff() ? scroll : scroll * mult; }
  function TX(wx) { return (wx - viewX) * scale; }
  function TY(wy) { return (wy - viewY) * scale; }

  function chooseDpr(w, h) {
    const raw = window.devicePixelRatio || 1;
    return Math.max(1, Math.min(raw, dprCap));
  }

  function resize() {
    const w = Math.round(window.innerWidth);
    const h = Math.round(window.innerHeight);
    if (w < 2 || h < 2) return;
    const next = chooseDpr(w, h);
    const bw = Math.round(w * next);
    const bh = Math.round(h * next);
    cssW = w;
    cssH = h;
    dpr = next;
    cv.style.width = w + "px";
    cv.style.height = h + "px";
    if (cv.width !== bw || cv.height !== bh) {
      cv.width = bw;
      cv.height = bh;
      bankPat = null;
      grainPat = null;
    }
    scale = Math.min(w / A.W, h / A.H);
    viewWorldW = w / scale;
    viewWorldH = h / scale;
    viewX = (A.W - viewWorldW) / 2;
    viewY = (A.H - viewWorldH) / 2;
    const boatScreen = (A.BOAT_Y - viewY) * scale;
    const want = h * 0.82;
    viewY -= (want - boatScreen) / scale;
  }

  function syncSize() {
    const w = Math.round(window.innerWidth);
    const h = Math.round(window.innerHeight);
    const next = chooseDpr(w, h);
    if (w !== cssW || h !== cssH || next !== dpr) resize();
  }

  function hash(n) {
    let x = Math.imul(n | 0, 0x9e3779b1) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function eachSlot(period, scrollValue, margin, fn) {
    const top = viewY - margin * period;
    const bot = viewY + viewWorldH + margin * period;
    const minI = Math.floor((top - scrollValue) / period);
    const maxI = Math.ceil((bot - scrollValue) / period);
    for (let i = minI; i <= maxI; i++) fn(i, i * period + scrollValue);
  }

  function pathRound(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function text(g, str, x, y, weight, size, color, stroke, sw) {
    g.font = weight + " " + size + "px " + FONT;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (stroke) {
      g.lineWidth = sw;
      g.strokeStyle = stroke;
      g.strokeText(str, x, y);
    }
    g.fillStyle = color;
    g.fillText(str, x, y);
  }

  function fmt(n) {
    return String(Math.max(0, Math.floor(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function makeBankTile() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext("2d");
    g.fillStyle = "#2b7340";
    g.fillRect(0, 0, 1024, 1024);
    const greens = ["#1d5830", "#317848", "#3d8c50", "#214f30", "#4b9a5c", "#163f28", "#5aaa68"];
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.16 + (i % 5) * 0.03;
      g.fillStyle = greens[i % greens.length];
      g.beginPath();
      g.ellipse(Math.random() * 1024, Math.random() * 1024, 90 + Math.random() * 240, 60 + Math.random() * 160, Math.random() * Math.PI, 0, PI2);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 220; i++) {
      g.fillStyle = i % 3 === 0 ? "rgba(150, 92, 52, 0.13)" : "rgba(8, 36, 16, 0.12)";
      g.beginPath();
      g.ellipse(Math.random() * 1024, Math.random() * 1024, 10 + Math.random() * 28, 6 + Math.random() * 16, Math.random() * 2, 0, PI2);
      g.fill();
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = Math.random() > 0.45 ? "rgba(186, 220, 110, 0.14)" : "rgba(20, 70, 30, 0.16)";
      g.beginPath();
      g.ellipse(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 6, 1.4 + Math.random() * 3, Math.random() * 3, 0, PI2);
      g.fill();
    }
    return c;
  }

  function makeGrain() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    const im = g.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) {
      const spark = Math.random() > 0.9;
      im.data[i * 4] = 255;
      im.data[i * 4 + 1] = 255;
      im.data[i * 4 + 2] = 255;
      im.data[i * 4 + 3] = spark ? 40 + Math.random() * 90 : 0;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  function ensureTiles() {
    if (!bankTile) bankTile = makeBankTile();
    if (!grainTile) grainTile = makeGrain();
    if (!bankPat) bankPat = ctx.createPattern(bankTile, "repeat");
    if (!grainPat) grainPat = ctx.createPattern(grainTile, "repeat");
  }

  function layout() {
    const over = mode === "over";
    const pause = mode === "pause";
    const rows = Math.max(1, Math.ceil(pickerSkins().length / 4));
    const cardH = Math.min(pause ? 400 : over ? (windAvailable() ? 438 : 400) : 504 + rows * 36, Math.max(300, cssH - 16));
    const cardW = Math.round(Math.min(400, Math.max(260, cssW - 20)));
    let cardY = Math.max(12, Math.round(cssH * 0.035));
    if (cardY + cardH > cssH - 8) cardY = Math.max(8, cssH - 8 - cardH);
    const cardX = Math.round((cssW - cardW) / 2);
    const btnW = Math.round(Math.min(240, cardW - 48));
    const btnH = 56;
    const btnX = Math.round(cardX + (cardW - btnW) / 2);
    const foot = (over || pause) ? 36 : 64;
    const btnY = Math.round(cardY + cardH - foot - btnH);
    const hudW = Math.round(Math.min(228, cssW - 88));
    const hudH = 46;
    const hudX = Math.round((cssW - hudW) / 2);
    const hudY = 12;
    const muteX = Math.round(Math.min(cssW - 54, hudX + hudW + 8));
    return { cardX, cardY, cardW, cardH, btnX, btnY, btnW, btnH, hudX, hudY, hudW, hudH, muteX, muteY: 12 };
  }

  function muteRect(L) {
    if (mode === "play") return { x: L.muteX, y: L.muteY, w: 44, h: 44 };
    return { x: L.cardX + L.cardW - 56, y: L.cardY + 12, w: 44, h: 44 };
  }

  function hit(r, x, y) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function screenToWorld(sx, sy) {
    return { x: sx / scale + viewX, y: sy / scale + viewY };
  }

  function spawnParticle(spec) {
    for (let i = 0; i < POOL.length; i++) {
      const p = POOL[i];
      if (p.on) continue;
      p.on = true;
      p.kind = spec.kind;
      p.x = spec.x;
      p.y = spec.y;
      p.vx = spec.vx;
      p.vy = spec.vy;
      p.flow = spec.flow || 0;
      p.grav = spec.grav || 0;
      p.life = spec.life;
      p.max = spec.max || spec.life;
      p.size = spec.size || 3;
      p.color = spec.color || "#fff";
      return;
    }
  }

  function spawnFloater(str, x, y, color) {
    floaters.push({ text: str, x: x, y: y, vy: -46, life: 0.85, max: 0.85, color: color });
    if (floaters.length > 12) floaters.shift();
  }

  function addShake(n) { shake = Math.min(6, Math.max(shake, n)); }

  function burst(x, y, n, kind, color, speed) {
    if (motionOff()) {
      if (n <= 16) return;
      n = Math.ceil(n / 3);
    }
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI2;
      const sp = speed * (0.35 + Math.random());
      spawnParticle({
        kind: kind,
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        flow: kind === "foam" ? 0.55 : 0.2,
        grav: kind === "drop" ? 50 : 18,
        life: 0.45 + Math.random() * 0.4,
        max: 0.85,
        size: 2.2 + Math.random() * 3.4,
        color: color
      });
    }
  }

  function paintCypress(g) {
    g.fillStyle = "rgba(16, 40, 24, 0.28)";
    g.beginPath();
    g.ellipse(0, 6, 24, 8, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#6d4c34";
    g.beginPath();
    g.moveTo(-5, 8);
    g.quadraticCurveTo(-4, -24, -2, -48);
    g.lineTo(3, -46);
    g.quadraticCurveTo(5, -18, 6, 8);
    g.fill();
    g.fillStyle = "#7b5640";
    g.beginPath();
    g.ellipse(-14, 3, 4, 8, -0.5, 0, PI2);
    g.fill();
    g.beginPath();
    g.ellipse(13, 5, 3.2, 6, 0.4, 0, PI2);
    g.fill();
    g.fillStyle = "#1c5c30";
    g.beginPath();
    g.ellipse(0, -62, 22, 34, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#26753c";
    g.beginPath();
    g.ellipse(-8, -70, 15, 24, -0.25, 0, PI2);
    g.fill();
    g.fillStyle = "#3c9a4e";
    g.beginPath();
    g.ellipse(7, -76, 11, 16, 0.3, 0, PI2);
    g.fill();
    g.fillStyle = "rgba(210, 236, 150, 0.45)";
    g.beginPath();
    g.ellipse(-4, -84, 6, 8, -0.4, 0, PI2);
    g.fill();
    g.strokeStyle = "#a8b872";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-12, -48);
    g.quadraticCurveTo(-16, -30, -8, -14);
    g.moveTo(9, -44);
    g.quadraticCurveTo(14, -26, 7, -10);
    g.moveTo(-1, -36);
    g.quadraticCurveTo(3, -22, -2, -8);
    g.stroke();
  }

  function paintPalm(g) {
    g.fillStyle = "rgba(16, 40, 24, 0.25)";
    g.beginPath();
    g.ellipse(6, 6, 18, 7, 0, 0, PI2);
    g.fill();
    g.strokeStyle = "#8d5a36";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(0, 6);
    g.quadraticCurveTo(14, -16, 3, -54);
    g.stroke();
    g.strokeStyle = "#d39a68";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(-2, 4);
    g.quadraticCurveTo(10, -16, 1, -52);
    g.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.42;
      g.strokeStyle = i % 2 ? "#2c8440" : "#49ad58";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(3, -54);
      g.quadraticCurveTo(3 + Math.cos(a) * 16, -54 + Math.sin(a) * 8, 3 + Math.cos(a) * 30, -54 + Math.sin(a) * 18);
      g.stroke();
    }
    g.fillStyle = "#6b4228";
    g.beginPath();
    g.arc(1, -50, 3, 0, PI2);
    g.arc(6, -48, 2.3, 0, PI2);
    g.fill();
  }

  function paintBush(g) {
    g.fillStyle = "rgba(16, 40, 24, 0.22)";
    g.beginPath();
    g.ellipse(0, 6, 16, 6, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#1d6434";
    g.beginPath();
    g.arc(0, -4, 15, 0, PI2);
    g.fill();
    g.fillStyle = "#2f8744";
    g.beginPath();
    g.arc(-7, -8, 10, 0, PI2);
    g.fill();
    g.fillStyle = "#8fd16a";
    g.beginPath();
    g.arc(-4, -12, 5, 0, PI2);
    g.fill();
    g.strokeStyle = "#14381c";
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(0, -4, 15, 0, PI2);
    g.stroke();
  }

  function paintTree(kind) {
    ctx.save();
    if (kind < 0.58) paintCypress(ctx);
    else if (kind < 0.82) paintPalm(ctx);
    else paintBush(ctx);
    ctx.restore();
  }

  function paintSaw(g, h, dir) {
    g.save();
    g.scale(dir, 1);
    g.lineWidth = 1.35;
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = i % 2 ? "#d2ec78" : "#7fbf4e";
      g.beginPath();
      g.moveTo(i * 2.1, 0);
      g.quadraticCurveTo(4 + i * 2, -h * 0.55, 2 + i * 1.6, -h - i * 1.4);
      g.stroke();
    }
    g.restore();
  }

  function paintCattail(g) {
    g.strokeStyle = "#3d6a34";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, 4);
    g.quadraticCurveTo(1, -8, 0, -24);
    g.moveTo(6, 4);
    g.quadraticCurveTo(7, -6, 5, -16);
    g.stroke();
    g.fillStyle = "#7a4030";
    g.beginPath();
    g.ellipse(0, -16, 2.3, 6, 0.15, 0, PI2);
    g.fill();
    g.fillStyle = "#8fbf55";
    g.beginPath();
    g.ellipse(7, -12, 2.2, 5, 0.8, 0, PI2);
    g.fill();
  }

  function paintLily(g, flower) {
    g.fillStyle = "rgba(8, 30, 24, 0.18)";
    g.beginPath();
    g.ellipse(1, 3, 12, 5, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#2e9a48";
    g.beginPath();
    g.arc(0, 0, 11, 0.45, PI2 - 0.15);
    g.lineTo(0, 0);
    g.closePath();
    g.fill();
    g.fillStyle = "#5ec072";
    g.beginPath();
    g.arc(-3, -3, 6, 0, PI2);
    g.fill();
    g.strokeStyle = "#1d5a30";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(0, 0, 11, 0.45, PI2 - 0.15);
    g.stroke();
    if (flower) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI2;
        g.fillStyle = i % 2 ? "#fff4c8" : "#ffd56a";
        g.beginPath();
        g.ellipse(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 1.6, 2.6, a, 0, PI2);
        g.fill();
      }
      g.fillStyle = "#ef8a4c";
      g.beginPath();
      g.arc(0, 0, 1.5, 0, PI2);
      g.fill();
    }
  }

  function paintFlower(g) {
    g.fillStyle = "#ffe08a";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI2;
      g.beginPath();
      g.arc(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 1.7, 0, PI2);
      g.fill();
    }
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, 0, 1.15, 0, PI2);
    g.fill();
  }

  function paintHeron(g) {
    g.strokeStyle = "#ece7dc";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-2, 2);
    g.lineTo(-2, -16);
    g.moveTo(2, 2);
    g.lineTo(2, -16);
    g.stroke();
    g.fillStyle = "#f4f1e8";
    g.beginPath();
    g.ellipse(0, -22, 5.5, 9, 0, 0, PI2);
    g.fill();
    g.strokeStyle = "#f4f1e8";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(1, -28);
    g.quadraticCurveTo(8, -36, 6, -42);
    g.stroke();
    g.strokeStyle = "#e0a24a";
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(6, -42);
    g.lineTo(16, -41);
    g.stroke();
  }

  function paintLeg(g, x, y, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = "#2f7a34";
    g.strokeStyle = "#14381c";
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(0, 0, 4.2, 6.2, 0, 0, PI2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-3, 5);
    g.lineTo(-5, 9);
    g.moveTo(0, 6);
    g.lineTo(0, 10);
    g.moveTo(3, 5);
    g.lineTo(5, 9);
    g.stroke();
    g.restore();
  }

  function paintGator(g, t) {
    g.save();
    const wag = Math.sin(t * 5.2) * 0.42;
    const step = Math.sin(t * 6.2);
    g.fillStyle = "rgba(8, 30, 20, 0.22)";
    g.beginPath();
    g.ellipse(0, 8, 13, 24, 0, 0, PI2);
    g.fill();

    g.save();
    g.translate(0, -18);
    g.rotate(wag);
    g.fillStyle = "#2c7432";
    g.strokeStyle = "#14381c";
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(-6, 6);
    g.quadraticCurveTo(-9, -10, 0, -30);
    g.quadraticCurveTo(8, -12, 6, 6);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#1f5a28";
    for (let i = 0; i < 4; i++) {
      const yy = -1 - i * 6.5;
      g.beginPath();
      g.moveTo(0, yy);
      g.lineTo(5, yy - 3);
      g.lineTo(0, yy - 5.5);
      g.closePath();
      g.fill();
    }
    g.restore();

    paintLeg(g, -13, -4 + step, -0.7);
    paintLeg(g, 13, -4 - step, 0.7);

    g.fillStyle = "#3fa843";
    g.strokeStyle = "#14381c";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, 0, 12.5, 18, 0, 0, PI2);
    g.fill();
    g.stroke();
    g.strokeStyle = "#246b2e";
    g.lineWidth = 2.2;
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(-11, i * 7);
      g.quadraticCurveTo(0, i * 7 + 3, 11, i * 7);
      g.stroke();
    }
    g.fillStyle = "#e4f0a8";
    g.beginPath();
    g.ellipse(0, 3, 7, 12, 0, 0, PI2);
    g.fill();

    paintLeg(g, -12, 12 - step, -1);
    paintLeg(g, 12, 12 + step, 1);

    g.fillStyle = "#49b14c";
    g.strokeStyle = "#14381c";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, 20, 11.5, 10, 0, 0, PI2);
    g.fill();
    g.stroke();
    g.fillStyle = "#2f7a32";
    g.beginPath();
    g.ellipse(-6.2, 14, 4.2, 2.4, 0, 0, PI2);
    g.ellipse(6.2, 14, 4.2, 2.4, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#5dc25a";
    g.beginPath();
    g.moveTo(-8, 24);
    g.quadraticCurveTo(-6, 38, 0, 40);
    g.quadraticCurveTo(6, 38, 8, 24);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#14381c";
    g.beginPath();
    g.arc(-2.4, 35, 1.05, 0, PI2);
    g.arc(2.4, 35, 1.05, 0, PI2);
    g.fill();

    [-6.2, 6.2].forEach(function (sx) {
      g.fillStyle = "#f7f8f2";
      g.beginPath();
      g.arc(sx, 14.2, 3.5, 0, PI2);
      g.fill();
      g.strokeStyle = "#14381c";
      g.lineWidth = 1.3;
      g.stroke();
      g.fillStyle = "#f0d34a";
      g.beginPath();
      g.arc(sx, 14.6, 2.15, 0, PI2);
      g.fill();
      g.fillStyle = "#1a1a1a";
      g.beginPath();
      g.arc(sx, 15.2, 1.15, 0, PI2);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(sx - 0.45, 14.5, 0.48, 0, PI2);
      g.fill();
    });

    g.strokeStyle = "#14381c";
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(-5, 28);
    g.quadraticCurveTo(0, 31, 5, 28);
    g.stroke();
    g.fillStyle = "#fffaf2";
    g.beginPath();
    g.moveTo(-3.2, 28);
    g.lineTo(-2.2, 30.2);
    g.lineTo(-1.1, 28);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(1.1, 28);
    g.lineTo(2.2, 30.2);
    g.lineTo(3.2, 28);
    g.closePath();
    g.fill();
    g.restore();
  }

  function paintLog(g, t) {
    g.save();
    g.translate(0, Math.sin(t * 2.1) * 1.2);
    g.rotate(-0.08);
    g.fillStyle = "rgba(8, 30, 20, 0.2)";
    g.beginPath();
    g.ellipse(0, 12, 26, 6, 0, 0, PI2);
    g.fill();
    const grd = g.createLinearGradient(0, -12, 0, 12);
    grd.addColorStop(0, "#e0b07a");
    grd.addColorStop(0.42, "#a86b3c");
    grd.addColorStop(1, "#5c381f");
    g.fillStyle = grd;
    pathRound(g, -26, -11, 52, 22, 11);
    g.fill();
    g.strokeStyle = "#3a2414";
    g.lineWidth = 1.8;
    g.stroke();
    g.strokeStyle = "rgba(70, 36, 16, 0.45)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-18, -4);
    g.quadraticCurveTo(0, -1, 16, -5);
    g.moveTo(-16, 3);
    g.quadraticCurveTo(2, 1, 14, 4);
    g.stroke();
    g.fillStyle = "#6f8f48";
    g.beginPath();
    g.ellipse(-8, -6, 8, 3.4, -0.2, 0, PI2);
    g.fill();
    g.fillStyle = "#f0d2aa";
    g.beginPath();
    g.ellipse(24, 0, 5.5, 10, 0, 0, PI2);
    g.fill();
    g.strokeStyle = "#8a5a32";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(24, 0, 3.4, 0, PI2);
    g.stroke();
    g.beginPath();
    g.arc(24, 0, 1.5, 0, PI2);
    g.stroke();
    g.fillStyle = "#6a4124";
    g.beginPath();
    g.ellipse(-24, 0, 4.2, 9, 0, 0, PI2);
    g.fill();
    g.strokeStyle = "#5c381f";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(2, -10);
    g.quadraticCurveTo(8, -18, 5, -23);
    g.stroke();
    g.restore();
  }

  function paintMango(g, t) {
    g.save();
    g.translate(0, Math.sin(t * 3) * 1.4);
    g.rotate(-0.45);
    g.fillStyle = "rgba(8, 30, 20, 0.18)";
    g.beginPath();
    g.ellipse(2, 16, 8, 3.2, 0.4, 0, PI2);
    g.fill();
    const grd = g.createLinearGradient(-10, -14, 10, 14);
    grd.addColorStop(0, "#ffe7a0");
    grd.addColorStop(0.42, "#ffb703");
    grd.addColorStop(1, "#ef6a12");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(-1, -15);
    g.bezierCurveTo(12, -16, 16, -2, 8, 12);
    g.bezierCurveTo(4, 18, -6, 16, -11, 8);
    g.bezierCurveTo(-16, -1, -14, -12, -5, -15);
    g.closePath();
    g.fill();
    g.strokeStyle = "#a33c0e";
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = "rgba(232, 90, 70, 0.5)";
    g.beginPath();
    g.ellipse(4, 5, 3.6, 5.5, 0.4, 0, PI2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.65)";
    g.beginPath();
    g.ellipse(-4, -7, 2, 3.6, -0.6, 0, PI2);
    g.fill();
    g.fillStyle = "#2d6a4f";
    g.beginPath();
    g.ellipse(-1, -17, 7, 3, -0.7, 0, PI2);
    g.fill();
    g.strokeStyle = "#1e4634";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-7, -18);
    g.quadraticCurveTo(-1, -16.5, 5, -15);
    g.stroke();
    g.strokeStyle = "#6b4428";
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(0, -14);
    g.quadraticCurveTo(2, -19, 1, -22);
    g.stroke();
    g.restore();
  }

  function paintRamp(g, t) {
    g.save();
    const pulse = 0.16 + Math.sin(t * 5) * 0.07;
    g.fillStyle = "rgba(255, 214, 90, " + pulse + ")";
    g.beginPath();
    g.ellipse(0, 2, 30, 18, 0, 0, PI2);
    g.fill();
    g.fillStyle = "rgba(8, 30, 20, 0.2)";
    g.beginPath();
    g.ellipse(0, 16, 20, 6, 0, 0, PI2);
    g.fill();
    const grd = g.createLinearGradient(0, -18, 0, 16);
    grd.addColorStop(0, "#fff0b0");
    grd.addColorStop(1, "#e39a2a");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(-18, 15);
    g.lineTo(18, 15);
    g.lineTo(11, -15);
    g.lineTo(-11, -15);
    g.closePath();
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = "rgba(140, 84, 24, 0.35)";
    g.lineWidth = 1;
    for (let i = -1; i <= 2; i++) {
      g.beginPath();
      g.moveTo(-20, i * 8);
      g.lineTo(20, i * 8);
      g.stroke();
    }
    const shift = (t * 26) % 14;
    g.fillStyle = "#fffaf0";
    for (let i = 0; i < 3; i++) {
      const y = 12 - i * 12 + shift;
      g.beginPath();
      g.moveTo(0, y - 8);
      g.lineTo(7, y);
      g.lineTo(0, y - 2.5);
      g.lineTo(-7, y);
      g.closePath();
      g.fill();
    }
    g.restore();
    g.strokeStyle = "#8a5a18";
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(-18, 15);
    g.lineTo(18, 15);
    g.lineTo(11, -15);
    g.lineTo(-11, -15);
    g.closePath();
    g.stroke();
    g.fillStyle = "#8a5324";
    g.beginPath();
    g.moveTo(-22, 16);
    g.lineTo(-14, -14);
    g.lineTo(-9, -12);
    g.lineTo(-16, 17);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(22, 16);
    g.lineTo(14, -14);
    g.lineTo(9, -12);
    g.lineTo(16, 17);
    g.closePath();
    g.fill();
    g.restore();
  }

  function paintBoat(g, angle, boosting, crash, showWake) {
    g.save();
    g.fillStyle = "rgba(6, 32, 36, 0.28)";
    g.beginPath();
    g.ellipse(0, 10, 15, 30, 0, 0, PI2);
    g.fill();
    const wakeLen = boosting ? 78 : 52;
    if (showWake === false) {
      /* logo mark stays compact */
    } else {
    g.strokeStyle = boosting ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.7)";
    g.lineWidth = boosting ? 4.2 : 2.8;
    g.beginPath();
    g.moveTo(-7, 32);
    g.quadraticCurveTo(-20, 32 + wakeLen * 0.45, -9, 32 + wakeLen);
    g.moveTo(7, 32);
    g.quadraticCurveTo(20, 32 + wakeLen * 0.45, 9, 32 + wakeLen);
    g.stroke();
    g.fillStyle = boosting ? "rgba(255,244,210,0.55)" : "rgba(255,255,255,0.5)";
    for (let i = 0; i < 4; i++) {
      const yy = 40 + i * (boosting ? 16 : 11);
      const spread = 7 + i * 4.5;
      g.beginPath();
      g.ellipse(-spread, yy, 4.2 + i * 0.6, 2.3, -0.2, 0, PI2);
      g.ellipse(spread, yy, 4.2 + i * 0.6, 2.3, 0.2, 0, PI2);
      g.fill();
    }
    if (boosting) {
      const h = 40;
      const spray = g.createLinearGradient(0, 28, 0, 28 + h);
      spray.addColorStop(0, "rgba(255,255,255,0.8)");
      spray.addColorStop(0.45, "rgba(255, 220, 140, 0.35)");
      spray.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = spray;
      g.beginPath();
      g.moveTo(-7, 30);
      g.quadraticCurveTo(-18, 30 + h * 0.55, -3, 30 + h);
      g.lineTo(3, 30 + h);
      g.quadraticCurveTo(18, 30 + h * 0.55, 7, 30);
      g.fill();
    }
    }
    if (crash > 0) {
      g.rotate(Math.min(crash, 1) * 0.55);
      g.globalAlpha = Math.max(0.6, 1 - crash * 0.18);
    }
    const pal = palette();
    const hull = g.createLinearGradient(-18, 0, 18, 0);
    hull.addColorStop(0, pal.a);
    hull.addColorStop(0.38, pal.b);
    hull.addColorStop(1, pal.c);
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(0, -36);
    g.bezierCurveTo(20, -24, 19, 2, 16, 18);
    g.lineTo(-16, 18);
    g.bezierCurveTo(-19, 2, -20, -24, 0, -36);
    g.closePath();
    g.fill();
    g.lineWidth = 3.5;
    g.strokeStyle = "rgba(255,255,255,0.45)";
    g.stroke();
    g.lineWidth = 1.8;
    g.strokeStyle = "#24302c";
    g.stroke();
    g.fillStyle = pal.stripe;
    g.beginPath();
    g.moveTo(-13, -2);
    g.lineTo(13, -2);
    g.lineTo(12, 6);
    g.lineTo(-12, 6);
    g.closePath();
    g.fill();
    if (activeSkin === "police") {
      g.fillStyle = "#f0c14a";
      g.fillRect(-10, 1.2, 20, 2);
    }
    g.fillStyle = pal.deck;
    g.beginPath();
    g.moveTo(0, -28);
    g.bezierCurveTo(11, -18, 11, 0, 9, 12);
    g.lineTo(-9, 12);
    g.bezierCurveTo(-11, 0, -11, -18, 0, -28);
    g.fill();
    g.fillStyle = pal.seat;
    pathRound(g, -7, -2, 14, 11, 3);
    g.fill();
    g.strokeStyle = "#6b5344";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 4);
    g.lineTo(0, 14);
    g.stroke();
    g.fillStyle = pal.cap;
    g.beginPath();
    g.arc(0, -10, 5.2, 0, PI2);
    g.fill();
    g.fillStyle = pal.brim;
    g.fillRect(-6, -8.2, 12, 2.4);
    g.fillStyle = "#f3c2a4";
    g.beginPath();
    g.arc(0, -6.2, 3.2, 0, PI2);
    g.fill();
    g.fillStyle = "#f0c14a";
    g.beginPath();
    g.ellipse(0, 1, 4.6, 3.4, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, -30, 1.7, 0, PI2);
    g.fill();

    g.fillStyle = "#3c464e";
    g.beginPath();
    g.arc(0, 24, 14.5, 0, PI2);
    g.fill();
    g.save();
    g.translate(0, 24);
    if (boosting) {
      g.fillStyle = "rgba(232, 238, 242, 0.55)";
      g.beginPath();
      g.arc(0, 0, 11, 0, PI2);
      g.fill();
    }
    g.rotate(angle);
    const nBlades = boosting ? 6 : 4;
    for (let i = 0; i < nBlades; i++) {
      g.rotate(PI2 / nBlades);
      g.fillStyle = boosting ? "rgba(240,244,247,0.8)" : "#e7edf1";
      g.beginPath();
      g.ellipse(6.5, 0, 6.4, boosting ? 1.8 : 2.8, 0, 0, PI2);
      g.fill();
    }
    g.restore();
    g.strokeStyle = "#2a3238";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 24, 14.5, 0, PI2);
    g.stroke();
    g.strokeStyle = "#66727a";
    g.lineWidth = 1.25;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      g.beginPath();
      g.moveTo(Math.cos(a) * 4, 24 + Math.sin(a) * 4);
      g.lineTo(Math.cos(a) * 14.5, 24 + Math.sin(a) * 14.5);
      g.stroke();
    }
    g.fillStyle = "#ef5b4c";
    g.beginPath();
    g.arc(0, 24, 3.1, 0, PI2);
    g.fill();
    g.strokeStyle = "#24302c";
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = "#d4534a";
    g.fillRect(-7, 36, 3, 7);
    g.fillRect(4, 36, 3, 7);
    g.restore();
  }

  function worldSprite(x, y, fn) {
    const sy = TY(y);
    if (sy < -120 || sy > cssH + 140) return;
    ctx.save();
    ctx.translate(TX(x), sy);
    ctx.scale(scale, scale);
    fn(ctx);
    ctx.restore();
  }

  function drawActor(kind, x, y) {
    worldSprite(x, y, function (g) {
      if (kind === "gator") {
        const amp = motionOff() ? 0.008 : 0.02;
        const s = Math.sin(time * (PI2 / 2.4) + y * 0.01);
        g.scale(1 - amp * 0.5 * s, 1 + amp * s);
        paintGator(g, time + y * 0.01);
      } else if (kind === "log") paintLog(g, time + x * 0.01);
      else if (kind === "mango") paintMango(g, time + y * 0.02);
      else if (kind === "lantern") paintLantern(g);
      else if (kind === "stump") paintStump(g);
      else paintRamp(g, time);
    });
  }

  function boatState() {
    if (mode === "menu" || !st) {
      return { x: riverMid(), y: A.BOAT_Y, lean: motionOff() ? 0 : Math.sin(time * 0.8) * 0.04, boost: false, sc: 1, spin: 0, fade: 1, jitter: 0 };
    }
    const sc = 1 + Math.sin(Math.min(1, pop) * Math.PI) * 0.07;
    let spin = 0;
    let fade = 1;
    if (crashSpinT > 0) {
      const u = Math.min(1, crashSpinT / 0.5);
      if (motionOff()) fade = 1 - 0.45 * easeOutCubic(u);
      else spin = easeOutCubic(u) * PI2;
    }
    let blink = 1;
    if (invuln > 0) blink = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.5 * PI2));
    return {
      x: st.x,
      y: A.BOAT_Y,
      lean: bankSpring.x,
      boost: mode === "play" && st.boost > 0 && st.alive,
      sc: sc,
      spin: spin,
      fade: fade * blink,
      jitter: hitStop > 0 && !motionOff() ? noise1(time * 80) * 2.5 : 0
    };
  }

  function drawBoat(b) {
    const amp = motionOff() ? 0.01 : 0.02;
    const ph = Math.sin(time * (PI2 / 0.9));
    const sy = 1 + amp * ph;
    const sx = 1 - amp * 0.5 * ph;
    ctx.save();
    ctx.translate(TX(b.x) + b.jitter, TY(b.y));
    ctx.rotate(b.lean + b.spin);
    ctx.scale(scale * b.sc * sx, scale * b.sc * sy);
    ctx.globalAlpha = Math.max(0.25, b.fade);
    paintBoat(ctx, fanAngle, b.boost, 0, motionOff() ? false : true);
    ctx.restore();
  }

  function fillBank(x, w, phase) {
    if (w <= 0 || !bankPat) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, w, cssH);
    ctx.clip();
    const py = (scroll * scale + phase) % 1024;
    ctx.translate(0, py);
    ctx.fillStyle = bankPat;
    ctx.fillRect(x - 4, -1024, w + 8, cssH + 2048);
    ctx.restore();
  }

  function drawBanks() {
    const left = TX(riverLeft());
    const right = TX(riverRight());
    ctx.fillStyle = "#1c5c30";
    ctx.fillRect(0, 0, cssW, cssH);
    fillBank(0, left, 0);
    fillBank(right, cssW - right, 90);
    const mudL = ctx.createLinearGradient(left - 20, 0, left + 16, 0);
    mudL.addColorStop(0, "rgba(110, 74, 46, 0)");
    mudL.addColorStop(0.55, "rgba(122, 82, 52, 0.9)");
    mudL.addColorStop(1, "rgba(122, 82, 52, 0)");
    ctx.fillStyle = mudL;
    ctx.fillRect(left - 22, 0, 40, cssH);
    const mudR = ctx.createLinearGradient(right - 16, 0, right + 20, 0);
    mudR.addColorStop(0, "rgba(122, 82, 52, 0)");
    mudR.addColorStop(0.45, "rgba(122, 82, 52, 0.9)");
    mudR.addColorStop(1, "rgba(122, 82, 52, 0)");
    ctx.fillStyle = mudR;
    ctx.fillRect(right - 18, 0, 40, cssH);
  }

  function paintLantern(g) {
    g.fillStyle = "#3a2a22";
    g.fillRect(-3, -4, 6, 26);
    g.fillStyle = "#ffd56a";
    g.beginPath();
    g.arc(0, -10, 8, 0, PI2);
    g.fill();
    g.fillStyle = "rgba(255, 210, 90, 0.35)";
    g.beginPath();
    g.arc(0, -10, 16, 0, PI2);
    g.fill();
    g.strokeStyle = "#6b4a20";
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(0, -10, 8, 0, PI2);
    g.stroke();
  }

  function paintStump(g) {
    g.fillStyle = "rgba(8, 20, 16, 0.25)";
    g.beginPath();
    g.ellipse(0, 8, 16, 6, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#5a3a28";
    g.beginPath();
    g.ellipse(0, 2, 14, 9, 0, 0, PI2);
    g.fill();
    g.fillStyle = "#7a5340";
    g.beginPath();
    g.ellipse(-7, -4, 5, 7, -0.5, 0, PI2);
    g.ellipse(6, -2, 4, 6, 0.4, 0, PI2);
    g.fill();
    g.strokeStyle = "#3a2418";
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(0, 2, 14, 9, 0, 0, PI2);
    g.stroke();
  }

  function drawWater() {
    const x = TX(riverLeft());
    const w = (riverRight() - riverLeft()) * scale;
    const night = isNight();
    const grd = ctx.createLinearGradient(x, 0, x + w, 0);
    if (night) {
      grd.addColorStop(0, "#1d4a55");
      grd.addColorStop(0.12, "#123844");
      grd.addColorStop(0.5, "#0c2430");
      grd.addColorStop(0.88, "#123844");
      grd.addColorStop(1, "#1d4a55");
    } else {
      grd.addColorStop(0, "#7dcb8c");
      grd.addColorStop(0.08, "#2f9e86");
      grd.addColorStop(0.22, "#187f8c");
      grd.addColorStop(0.5, "#126c80");
      grd.addColorStop(0.78, "#187f8c");
      grd.addColorStop(0.92, "#2f9e86");
      grd.addColorStop(1, "#7dcb8c");
    }
    ctx.fillStyle = grd;
    ctx.fillRect(x, 0, w, cssH);

    for (let i = 0; i < A.LANES; i++) {
      const lx = TX(A.laneX(i) - A.LW / 2);
      ctx.fillStyle = i % 2 === 0 ? "rgba(0, 28, 36, 0.07)" : "rgba(255,255,255,0.035)";
      ctx.fillRect(lx, 0, A.LW * scale, cssH);
    }
    if (mode === "play" && st) {
      const lx = TX(A.laneX(st.lane) - A.LW / 2);
      ctx.fillStyle = st.boost > 0 ? "rgba(255, 210, 110, 0.1)" : "rgba(255, 226, 150, 0.06)";
      ctx.fillRect(lx, 0, A.LW * scale, cssH);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, w, cssH);
    ctx.clip();
    if (grainPat) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      const gy = (scroll * scale * 1.05) % 128;
      ctx.translate(0, gy);
      ctx.fillStyle = grainPat;
      ctx.fillRect(x - 8, -128, w + 16, cssH + 256);
      ctx.restore();
    }
    const layers = [
      { period: 54, alpha: 0.14, amp: 2.1, speed: 1, phase: 0 },
      { period: 92, alpha: 0.08, amp: 3.2, speed: 0.7, phase: 1.7 }
    ];
    layers.forEach(function (layer) {
      ctx.strokeStyle = "rgba(255,255,255," + layer.alpha + ")";
      ctx.lineWidth = 1.6;
      const off = (scroll * layer.speed) % layer.period;
      for (let wy = viewY - layer.period; wy < viewY + viewWorldH + layer.period; wy += layer.period) {
        const y = TY(wy + off);
        ctx.beginPath();
        for (let sx = x; sx <= x + w + 0.1; sx += 6) {
          const wx = sx / scale + viewX;
          const yy = y + Math.sin(wx * 0.055 + time * 1.3 + layer.phase) * layer.amp * scale;
          if (sx === x) ctx.moveTo(sx, yy);
          else ctx.lineTo(sx, yy);
        }
        ctx.stroke();
      }
    });
    for (let i = 0; i < 12; i++) {
      const wx = riverLeft() + 16 + hash(i + 21) * (riverRight() - riverLeft() - 32);
      const span = viewWorldH + 90;
      const wy = viewY + ((hash(i + 80) * span + scroll * (0.8 + hash(i) * 0.35)) % span) - 30;
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.beginPath();
      ctx.ellipse(TX(wx), TY(wy), (8 + hash(i + 4) * 16) * scale, 2.1 * scale, 0, 0, PI2);
      ctx.fill();
    }
    if (mode === "play" && st && (st.boost > 0 || st.speed > topSpeed() * 0.8)) {
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const wx = riverLeft() + 24 + i * 38;
        const span = viewWorldH + 80;
        const wy = viewY + ((scroll * 2.4 + i * 110) % span);
        ctx.beginPath();
        ctx.moveTo(TX(wx), TY(wy));
        ctx.lineTo(TX(wx + 1), TY(wy + 36));
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    [1, -1].forEach(function (dir, idx) {
      const edge = idx === 0 ? x + 1 : x + w - 1;
      ctx.beginPath();
      for (let sy = 0; sy <= cssH; sy += 8) {
        const yy = sy + Math.sin(sy * 0.04 + scroll * 0.02) * 1.6;
        const xx = edge + dir * Math.sin(sy * 0.03 + time) * 1.2;
        if (sy === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    });
  }

  function placeTree(i, y, bankStart, bankEnd, salt, scMul) {
    const s = (0.62 + hash(i + salt) * 0.7) * scMul;
    const reach = 24 * s;
    const dir = Math.sign(bankEnd - bankStart) || 1;
    const inner = bankStart + dir * (reach + 12);
    const outer = bankEnd - dir * (reach * 0.25 + 8);
    const lo = Math.min(inner, outer);
    const hi = Math.max(inner, outer);
    if (hi - lo < 10) return;
    const x = lo + hash(i + salt + 1) * (hi - lo);
    const sy = TY(y);
    if (sy < -160 || sy > cssH + 80) return;
    ctx.save();
    ctx.translate(TX(x), sy);
    ctx.scale(scale * s, scale * s);
    paintTree(hash(i + salt + 2));
    ctx.restore();
  }

  function drawForests() {
    const leftOuter = viewX;
    const rightOuter = viewX + viewWorldW;
    const left = riverLeft();
    const right = riverRight();
    const leftW = left - leftOuter;
    ctx.save();
    ctx.globalAlpha = 0.92;
    if (leftW > 110) {
      eachSlot(168, layerScroll(0.55), 1, function (i, y) {
        placeTree(i, y, left - 28, leftOuter + 12, 11, 0.78);
        placeTree(i, y, right + 28, rightOuter - 12, 29, 0.78);
      });
    }
    ctx.restore();
    if (leftW > 90) {
      eachSlot(124, layerScroll(0.55), 1, function (i, y) {
        placeTree(i, y, left, leftOuter, 3, 1);
        placeTree(i, y, right, rightOuter, 17, 1);
      });
    } else {
      eachSlot(78, layerScroll(0.55), 1, function (i, y) {
        worldSprite(left - 14, y, function () { ctx.scale(0.42, 0.42); paintBush(ctx); });
        worldSprite(right + 14, y, function () { ctx.scale(0.42, 0.42); paintBush(ctx); });
      });
    }
  }

  function drawShoreLife() {
    const left = riverLeft();
    const right = riverRight();
    const leftW = left - viewX;
    eachSlot(24, layerScroll(0.55), 1, function (i, y) {
      const h = 12 + hash(i) * 16;
      worldSprite(left - 1, y, function (g) { paintSaw(g, h, -1); });
      worldSprite(right + 1, y, function (g) { paintSaw(g, 12 + hash(i + 3) * 16, 1); });
    });
    eachSlot(52, layerScroll(0.55), 1, function (i, y) {
      if (hash(i + 5) > 0.38) worldSprite(left - 8, y, paintCattail);
      if (hash(i + 8) > 0.38) worldSprite(right + 8, y, paintCattail);
    });
    eachSlot(96, layerScroll(0.78), 1, function (i, y) {
      if (hash(i + 12) > 0.32) {
        worldSprite(left + 14 + hash(i) * 6, y, function (g) { paintLily(g, hash(i + 2) > 0.45); });
      }
      if (hash(i + 15) > 0.32) {
        worldSprite(right - 14 - hash(i + 3) * 6, y + 28, function (g) { paintLily(g, hash(i + 4) > 0.5); });
      }
    });
    if (leftW > 80) {
      eachSlot(70, layerScroll(0.55), 1, function (i, y) {
        if (hash(i + 19) > 0.72) worldSprite(left - 18 - hash(i) * Math.min(40, leftW * 0.25), y, paintFlower);
        if (hash(i + 23) > 0.72) worldSprite(right + 18 + hash(i + 1) * Math.min(40, leftW * 0.25), y, paintFlower);
      });
    }
    if (leftW > 170) {
      eachSlot(240, layerScroll(0.55), 1, function (i, y) {
        if (hash(i + 6) < 0.72) return;
        const pond = function (cx, side) {
          const r = 14 + hash(i + side) * 12;
          ctx.save();
          ctx.translate(TX(cx), TY(y));
          ctx.scale(scale, scale);
          ctx.fillStyle = "rgba(12, 70, 78, 0.85)";
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.62, 0, 0, PI2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.beginPath();
          ctx.ellipse(-r * 0.2, -r * 0.15, r * 0.35, r * 0.12, -0.4, 0, PI2);
          ctx.fill();
          ctx.restore();
        };
        const inset = 50 + hash(i) * Math.min(80, leftW * 0.25);
        pond(left - inset, 1);
        pond(right + inset, 2);
      });
      eachSlot(300, layerScroll(0.55), 1, function (i, y) {
        if (hash(i + 9) < 0.84) return;
        worldSprite(left - 46 - hash(i) * 30, y, paintHeron);
        if (hash(i + 14) > 0.5) worldSprite(right + 50 + hash(i + 2) * 24, y + 40, paintHeron);
      });
    }
  }

  function drawHaze() {
    const left = TX(riverLeft());
    const right = TX(riverRight());
    if (left > 30) {
      const g = ctx.createLinearGradient(0, 0, Math.min(160, left), 0);
      g.addColorStop(0, "rgba(214, 228, 206, 0.2)");
      g.addColorStop(1, "rgba(214, 228, 206, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, left, cssH);
    }
    if (cssW - right > 30) {
      const g = ctx.createLinearGradient(cssW, 0, Math.max(right, cssW - 160), 0);
      g.addColorStop(0, "rgba(214, 228, 206, 0.2)");
      g.addColorStop(1, "rgba(214, 228, 206, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(right, 0, cssW - right, cssH);
    }
  }

  function drawParticles(front) {
    for (let i = 0; i < POOL.length; i++) {
      const p = POOL[i];
      if (!p.on) continue;
      const isFront = p.kind !== "foam";
      if (isFront !== front) continue;
      const lifeU = Math.max(0, p.life / p.max);
      const a = lifeU > 0.4 ? 1 : lifeU / 0.4;
      const x = TX(p.x);
      const y = TY(p.y);
      if (p.kind === "foam") {
        const grow = 1 + (1 - a) * 0.7;
        ctx.fillStyle = "rgba(255,255,255," + (0.42 * a) + ")";
        ctx.beginPath();
        ctx.ellipse(x, y, p.size * grow * scale, p.size * 0.5 * scale, 0, 0, PI2);
        ctx.fill();
      } else if (p.kind === "drop") {
        ctx.fillStyle = "rgba(186, 230, 228, " + (0.85 * a) + ")";
        ctx.beginPath();
        ctx.arc(x, y, p.size * a * scale, 0, PI2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255," + (0.7 * a) + ")";
        ctx.beginPath();
        ctx.arc(x - scale, y - scale, Math.max(0.6, p.size * 0.3 * scale), 0, PI2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 2 + i);
        ctx.fillStyle = p.color || "#ffd56a";
        ctx.globalAlpha = a;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = k * Math.PI / 4;
          const rad = k % 2 === 0 ? p.size * scale : p.size * 0.35 * scale;
          ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawShocks() {
    for (let i = 0; i < shocks.length; i++) {
      const s = shocks[i];
      const a = Math.max(0, s.life / s.max);
      ctx.strokeStyle = "rgba(" + s.color + "," + a + ")";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(TX(s.x), TY(s.y), s.r * scale, s.r * 0.55 * scale, 0, 0, PI2);
      ctx.stroke();
    }
  }

  function drawFloaters() {
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      ctx.save();
      ctx.translate(TX(f.x), TY(f.y));
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      text(ctx, f.text, 0, 0, 700, 16, f.color, "#1c332c", 3);
      ctx.restore();
    }
  }

  function drawEntities() {
    const actors = [];
    if (mode === "menu") {
      actors.push({ k: "ramp", x: A.laneX(3), y: 430 });
      actors.push({ k: "gator", x: A.laneX(0), y: 470 });
      actors.push({ k: "mango", x: A.laneX(3), y: 520 });
      actors.push({ k: "log", x: A.laneX(0), y: 590 });
    } else if (st) {
      for (let i = 0; i < st.objs.length; i++) {
        const o = st.objs[i];
        actors.push({ k: o.k, x: A.laneX(o.l), y: o.y });
      }
    }
    const b = boatState();
    actors.push({ k: "boat", x: b.x, y: b.y, boat: b });
    actors.sort(function (a, c) { return a.y - c.y; });
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (a.k === "boat") drawBoat(a.boat);
      else drawActor(a.k, a.x, a.y);
    }
  }

  function drawDragonfly(x, y, t) {
    const flap = 0.45 + Math.abs(Math.sin(t * 22)) * 0.7;
    ctx.strokeStyle = "rgba(210, 236, 255, 0.85)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x - 7, y, 7, 2.4 * flap, -0.5, 0, PI2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + 7, y, 7, 2.4 * flap, 0.5, 0, PI2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(x - 7, y - 3, 5, 1.6 * flap, -0.5, 0, PI2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + 7, y - 3, 5, 1.6 * flap, 0.5, 0, PI2);
    ctx.stroke();
    ctx.fillStyle = "#2f7494";
    ctx.beginPath();
    ctx.ellipse(x, y, 1.6, 6, 0, 0, PI2);
    ctx.fill();
  }

  function drawCritters() {
    const left = TX(riverLeft());
    const right = TX(riverRight());
    if (left < 100) return;
    const flies = [
      { x: left * 0.42 + Math.sin(time * 0.8) * 36, y: cssH * 0.2 + Math.cos(time * 0.6) * 24, p: 0 },
      { x: left * 0.72 + Math.cos(time * 0.55) * 20, y: cssH * 0.58 + Math.sin(time * 0.7) * 18, p: 1.4 },
      { x: right + (cssW - right) * 0.35 + Math.sin(time * 0.9) * 30, y: cssH * 0.28, p: 2.1 },
      { x: right + (cssW - right) * 0.62, y: cssH * 0.66 + Math.cos(time * 0.5) * 20, p: 2.8 }
    ];
    for (let i = 0; i < flies.length; i++) {
      const f = flies[i];
      if (f.x > left - 8 && f.x < right + 8) continue;
      drawDragonfly(f.x, f.y, time + f.p);
    }
  }

  function drawVignette() {
    const inner = Math.min(cssW, cssH) * 0.42;
    const outer = Math.max(cssW, cssH) * 0.72;
    const g = ctx.createRadialGradient(cssW / 2, cssH / 2, inner, cssW / 2, cssH / 2, outer);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, mode === "play" ? "rgba(6, 20, 16, 0.16)" : "rgba(6, 20, 16, 0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, cssH);
  }

  function iconMango(g, x, y) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.6);
    g.fillStyle = "#ffb703";
    g.beginPath();
    g.moveTo(0, -8);
    g.bezierCurveTo(7, -7, 8, 0, 3, 7);
    g.bezierCurveTo(1, 9, -4, 8, -6, 3);
    g.bezierCurveTo(-9, -2, -7, -7, -2, -8);
    g.closePath();
    g.fill();
    g.fillStyle = "#2d6a4f";
    g.beginPath();
    g.ellipse(-1, -9, 4.2, 2.1, -0.6, 0, PI2);
    g.fill();
    g.restore();
  }

  function iconArrows(g, x, y) {
    g.fillStyle = "#1c332c";
    g.beginPath();
    g.moveTo(x - 18, y);
    g.lineTo(x - 7, y - 8);
    g.lineTo(x - 7, y + 8);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(x + 18, y);
    g.lineTo(x + 7, y - 8);
    g.lineTo(x + 7, y + 8);
    g.closePath();
    g.fill();
  }

  function iconRamp(g, x, y) {
    g.save();
    g.translate(x, y);
    g.fillStyle = "#f0c14a";
    g.strokeStyle = "#8a5a18";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-16, 10);
    g.lineTo(16, 10);
    g.lineTo(9, -10);
    g.lineTo(-9, -10);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.moveTo(0, -6);
    g.lineTo(6, 3);
    g.lineTo(0, -1);
    g.lineTo(-6, 3);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawSpeaker(g, x, y, muted, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - 5, y - 3);
    g.lineTo(x - 1, y - 3);
    g.lineTo(x + 4, y - 8);
    g.lineTo(x + 4, y + 8);
    g.lineTo(x - 1, y + 3);
    g.lineTo(x - 5, y + 3);
    g.closePath();
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 1.8;
    if (muted) {
      g.beginPath();
      g.moveTo(x + 7, y - 5);
      g.lineTo(x + 14, y + 5);
      g.moveTo(x + 14, y - 5);
      g.lineTo(x + 7, y + 5);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(x + 5, y, 4.5, -0.9, 0.9);
      g.stroke();
      g.beginPath();
      g.arc(x + 5, y, 7.5, -0.75, 0.75);
      g.stroke();
    }
  }

  function drawMute(L) {
    const r = muteRect(L);
    const onCard = mode !== "play";
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, PI2);
    ctx.fillStyle = onCard ? "rgba(28, 51, 44, 0.08)" : "rgba(10, 28, 26, 0.78)";
    ctx.fill();
    if (!onCard) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.stroke();
    }
    drawSpeaker(ctx, r.x + r.w / 2 - 4, r.y + r.h / 2, shownMuted(), onCard ? "#1c332c" : "#fff");
  }

  function drawHUD(L) {
    if (!st) return;
    const x = L.hudX, y = L.hudY, w = L.hudW, h = L.hudH;
    ctx.fillStyle = "rgba(10, 28, 26, 0.78)";
    pathRound(ctx, x, y, w, h, 23);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = st.boost > 0 ? "rgba(255, 213, 106, 0.85)" : "rgba(255,255,255,0.2)";
    ctx.stroke();
    const split = x + w * 0.58;
    const popS = 1 + scorePop * 0.16;
    ctx.save();
    ctx.translate((x + split) / 2, y + h / 2 + 1);
    ctx.scale(popS, popS);
    text(ctx, fmt(st.score), 0, 0, 700, 22, "#fff");
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(split, y + 10);
    ctx.lineTo(split, y + h - 10);
    ctx.stroke();
    const mp = 1 + Math.sin(Math.min(1, mangoPop) * Math.PI) * 0.25;
    ctx.save();
    ctx.translate(split + 24, y + h / 2 + 1);
    ctx.scale(mp, mp);
    iconMango(ctx, 0, 0);
    ctx.restore();
    text(ctx, String(st.mangos), split + (w - (split - x)) * 0.62, y + h / 2 + 1, 700, 20, mangoPop > 0.05 ? "#ffe08a" : "#fff");
    if (st.boost > 0) {
      const bw = Math.max(10, w * Math.max(0, Math.min(1, st.boost / 1.5)));
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      pathRound(ctx, x, y + h + 6, w, 8, 4);
      ctx.fill();
      ctx.fillStyle = "#ffd56a";
      pathRound(ctx, x, y + h + 6, bw, 8, 4);
      ctx.fill();
    }
  }

  function drawPanel(L) {
    ctx.fillStyle = "rgba(16, 32, 28, 0.28)";
    pathRound(ctx, L.cardX + 3, L.cardY + 8, L.cardW, L.cardH, 28);
    ctx.fill();
    ctx.fillStyle = "#fff8ef";
    pathRound(ctx, L.cardX, L.cardY, L.cardW, L.cardH, 26);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1c332c";
    ctx.stroke();
    ctx.save();
    pathRound(ctx, L.cardX, L.cardY, L.cardW, L.cardH, 26);
    ctx.clip();
    const wash = ctx.createLinearGradient(0, L.cardY, 0, L.cardY + 86);
    wash.addColorStop(0, "rgba(255, 236, 196, 0.85)");
    wash.addColorStop(1, "rgba(255, 236, 196, 0)");
    ctx.fillStyle = wash;
    ctx.fillRect(L.cardX, L.cardY, L.cardW, 90);
    ctx.restore();
  }

  function drawButton(L, label, id) {
    const pressed = heldId === id;
    const y = L.btnY + (pressed ? 2 : 0);
    if (id) pushHit(id, { x: L.btnX, y: L.btnY, w: L.btnW, h: L.btnH });
    ctx.save();
    if (pressed) {
      ctx.translate(L.btnX + L.btnW / 2, y + L.btnH / 2);
      ctx.scale(0.94, 0.94);
      ctx.translate(-(L.btnX + L.btnW / 2), -(y + L.btnH / 2));
    }
    if (!pressed) {
      ctx.fillStyle = "#c44538";
      pathRound(ctx, L.btnX, L.btnY + 4, L.btnW, L.btnH, 16);
      ctx.fill();
    }
    const grd = ctx.createLinearGradient(0, y, 0, y + L.btnH);
    grd.addColorStop(0, hoverBtn ? "#ff907e" : "#ff7a68");
    grd.addColorStop(1, "#ef5b4c");
    ctx.fillStyle = grd;
    pathRound(ctx, L.btnX, y, L.btnW, L.btnH, 16);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#9d3228";
    ctx.stroke();
    ctx.save();
    pathRound(ctx, L.btnX, y, L.btnW, L.btnH, 16);
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.fillRect(L.btnX, y, L.btnW, L.btnH * 0.42);
    ctx.restore();
    text(ctx, label, L.btnX + L.btnW / 2, y + L.btnH / 2 + 1, 700, 22, "#fff");
    ctx.restore();
  }

  function drawButtonAt(x, y, w, h, label, id) {
    const pressed = heldId === id;
    const yy = y + (pressed ? 2 : 0);
    pushHit(id, { x: x, y: y, w: w, h: h });
    ctx.save();
    ctx.translate(x + w / 2, yy + h / 2);
    ctx.scale(pressed ? 0.94 : 1, pressed ? 0.94 : 1);
    ctx.translate(-(x + w / 2), -(yy + h / 2));
    if (!pressed) {
      ctx.fillStyle = "#c44538";
      pathRound(ctx, x, y + 4, w, h, 14);
      ctx.fill();
    }
    const grd = ctx.createLinearGradient(0, yy, 0, yy + h);
    grd.addColorStop(0, "#ff7a68");
    grd.addColorStop(1, "#ef5b4c");
    ctx.fillStyle = grd;
    pathRound(ctx, x, yy, w, h, 14);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#9d3228";
    ctx.stroke();
    text(ctx, label, x + w / 2, yy + h / 2 + 1, 700, 16, "#fff");
    ctx.restore();
  }

  let pressUntil = 0;

  function drawTitle(L) {
    const cx = L.cardX + L.cardW / 2;
    ctx.fillStyle = "#ffd56a";
    ctx.beginPath();
    ctx.arc(cx, L.cardY + 2, 26, 0, PI2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 213, 106, 0.45)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, L.cardY + 2, 36, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    drawPanel(L);
    const top = L.cardY;
    ctx.letterSpacing = "1.8px";
    text(ctx, "SUNNY SIDE STUDIOS", cx, top + 40, 600, 12, "#5e7168");
    ctx.letterSpacing = "0px";
    ctx.save();
    ctx.translate(cx, top + 96);
    ctx.scale(0.74, 0.74);
    paintBoat(ctx, fanAngle, false, 0, false);
    ctx.restore();
    text(ctx, "AIRBOAT", cx, top + 154, 700, 40, "#1c332c");
    text(ctx, "DASH", cx + 1.5, top + 198, 700, 46, "rgba(180, 60, 48, 0.18)");
    text(ctx, "DASH", cx, top + 196, 700, 46, "#ef5b4c");
    ctx.strokeStyle = "#f0c14a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 58, top + 220);
    ctx.quadraticCurveTo(cx, top + 230, cx + 62, top + 216);
    ctx.stroke();
    text(ctx, "Dodge the swamp. Grab the mangos.", cx, top + 246, 500, 15, "#3d5348");
    if (funnel.runs && funnel.runs.length) {
      const last = funnel.runs[funnel.runs.length - 1];
      text(ctx, "Welcome back. " + last.distance + " m, " + (last.cause || "crash") + ".", cx, top + 268, 500, 12, "#5e7168");
    }
    const hintY = top + 292;
    const col = L.cardW / 3.3;
    iconArrows(ctx, cx - col, hintY);
    iconMango(ctx, cx, hintY);
    iconRamp(ctx, cx + col, hintY);
    text(ctx, "Dodge", cx - col, hintY + 28, 600, 13, "#1c332c");
    text(ctx, "Grab", cx, hintY + 28, 600, 13, "#1c332c");
    text(ctx, "Boost", cx + col, hintY + 28, 600, 13, "#1c332c");
    if (best > 0) {
      const label = "Best " + fmt(best);
      ctx.font = "600 14px " + FONT;
      const tw = ctx.measureText(label).width + 28;
      ctx.fillStyle = "#fff1cc";
      pathRound(ctx, cx - tw / 2, top + 336, tw, 28, 14);
      ctx.fill();
      ctx.strokeStyle = "#e0b15a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, label, cx, top + 350, 600, 14, "#8a5a18");
    }
    drawShop(cx, L.btnY - 56, L.cardW - 36);
    drawButton(L, "Play", "play");
    text(ctx, "A MOA RAMOS INC brand", cx, L.btnY + L.btnH + 16, 500, 11, "#7d8d84");
    drawStats(L);
    if (ownsSupporter()) {
      ctx.fillStyle = "#f0c14a";
      ctx.beginPath();
      ctx.arc(cx + 78, top + 96, 10, 0, PI2);
      ctx.fill();
      ctx.strokeStyle = "#8a6418";
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, "★", cx + 78, top + 96, 700, 12, "#8a6418");
    }
    const motion = motionOff();
    text(ctx, motion ? "Motion off" : "Motion on", L.cardX + 62, L.cardY + 28, 600, 12, "#5e7168");
    pushHit("motion", { x: L.cardX + 16, y: L.cardY + 14, w: 92, h: 28 });
  }

  function drawStats(L) {
    const off = !!(window.SunnyAnalytics && SunnyAnalytics.optedOut && SunnyAnalytics.optedOut());
    const label = off ? "Stats off" : "Stats on";
    const y = L.btnY + L.btnH + 38;
    const x = L.cardX + 20;
    ctx.fillStyle = off ? "#efe8df" : "#fff1cc";
    pathRound(ctx, x, y - 12, 86, 24, 12);
    ctx.fill();
    ctx.strokeStyle = "#e0b15a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, label, x + 43, y, 700, 11, "#1c332c");
    pushHit("stats", { x: x, y: y - 12, w: 86, h: 24 });
    text(ctx, "A random id is sent only if stats are on.", x + 86 + (L.cardW - 126) / 2, y, 500, 11, "#5e7168");
  }

  function drawShop(cx, y, width) {
    const list = pickerSkins();
    const cols = Math.min(4, list.length);
    const gap = 6;
    const w = Math.min(78, (width - gap * (cols - 1)) / cols);
    const rows = Math.ceil(list.length / cols);
    const gridW = cols * w + (cols - 1) * gap;
    const x0 = cx - gridW / 2;
    const top = y - (rows - 1) * 42;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = x0 + col * (w + gap);
      const yy = top + row * 42;
      const have = skinUnlocked(s.id);
      const on = activeSkin === s.id;
      ctx.fillStyle = on ? "#fff1cc" : "#fff";
      pathRound(ctx, x, yy, w, 36, 10);
      ctx.fill();
      ctx.lineWidth = on ? 2.5 : 1.5;
      ctx.strokeStyle = on ? "#e0a045" : "#c9bfb2";
      ctx.stroke();
      ctx.fillStyle = (PAL[s.id] || PAL.classic).stripe;
      ctx.beginPath();
      ctx.arc(x + 14, yy + 18, 7, 0, PI2);
      ctx.fill();
      const label = !have && s.earn === "rank" ? (s.stars + " stars") : (have ? (on ? "On" : s.name) : String(s.cost));
      text(ctx, label, x + w * 0.62, yy + 18, 600, 11, have ? "#1c332c" : "#8a5a18");
      pushHit("skin:" + s.id, { x: x, y: yy, w: w, h: 36 });
    }
  }

  function drawOver(L) {
    const cx = L.cardX + L.cardW / 2;
    drawPanel(L);
    const top = L.cardY;
    ctx.fillStyle = "#7ec8d4";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * 18, top + 36, 4.2, 6.5, i * 0.15, 0, PI2);
      ctx.fill();
    }
    const CI = window.ADClarity ? ADClarity.crashInfo(st) : { title: "Splash!", tip: "", line: "", frac: 0 };
    text(ctx, CI.title, cx + 2, top + 70, 700, 36, "rgba(16, 70, 80, 0.15)");
    text(ctx, CI.title, cx, top + 68, 700, 36, "#c0392b");
    const shown = Math.round(finalScore * easeOutCubic(Math.min(1, countP)));
    const shownDist = Math.round(finalDist * easeOutCubic(Math.min(1, countP)));
    text(ctx, fmt(shown), cx, top + 118, 700, 42, "#1c332c");
    text(ctx, shownDist + " m", cx, top + 148, 500, 14, "#5e7168");
    if (newBest) text(ctx, "New best!", cx, top + 170, 700, 16, "#ef5b4c");
    const rowY = top + (newBest ? 206 : 190);
    const pills = [
      { label: "Best " + fmt(best), icon: false },
      { label: st ? String(st.mangos) : "0", icon: true }
    ];
    const pw = Math.min(150, (L.cardW - 56) / 2);
    if (CI.line) text(ctx, "Best " + fmt(best) + "  ·  Mangos " + (st ? st.mangos : 0), cx, rowY + 4, 600, 14, "#1c332c");
    if (!CI.line) pills.forEach(function (p, i) {
      const px = cx + (i === 0 ? -pw - 8 : 8);
      ctx.fillStyle = "#fff1cc";
      pathRound(ctx, px, rowY, pw, 40, 14);
      ctx.fill();
      if (p.icon) {
        iconMango(ctx, px + 28, rowY + 20);
        text(ctx, p.label, px + pw * 0.62, rowY + 20, 700, 18, "#1c332c");
      } else {
        text(ctx, p.label, px + pw / 2, rowY + 20, 600, 15, "#1c332c");
      }
    });
    if (CI.line) {
      const lw = L.cardW - 64, lx = L.cardX + 32, ly = L.btnY - 74;
      text(ctx, CI.line, cx, ly - 10, 700, 14, "#1c332c");
      ctx.fillStyle = "rgba(20,60,50,0.18)"; pathRound(ctx, lx, ly + 2, lw, 10, 5); ctx.fill();
      ctx.fillStyle = "#3cc45a"; pathRound(ctx, lx, ly + 2, Math.max(10, lw * CI.frac), 10, 5); ctx.fill();
    }
    text(ctx, adNote || ("Tip: " + (CI.tip || "Tap early to change lanes.")), cx, L.btnY - 28, 600, 13, "#7a3c00");
    if (windAvailable()) {
      const gap = 10;
      const bw = (L.cardW - 48 - gap) / 2;
      const x0 = L.cardX + 24;
      drawButtonAt(x0, L.btnY, bw, L.btnH, "Second Wind", "wind");
      drawFilm(x0 + 16, L.btnY + L.btnH / 2);
      drawButtonAt(x0 + bw + gap, L.btnY, bw, L.btnH, "No thanks", "nothanks");
    } else drawButton(L, "Retry", "retry");
  }

  function drawFilm(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#fff";
    pathRound(ctx, -6, -8, 12, 16, 2);
    ctx.fill();
    ctx.fillStyle = "#ef5b4c";
    ctx.fillRect(-2.2, -5, 4.4, 10);
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(-5.2, i * 5 - 1, 1.6, 2);
      ctx.fillRect(3.6, i * 5 - 1, 1.6, 2);
    }
    ctx.restore();
  }

  function drawBuoy() {
    if (!st || mode !== "play" || runBest <= 0 || passedMark) return;
    const y = A.BOAT_Y - (runBest * 10 - st.dist);
    worldSprite(riverRight() - 18, y, function (g) {
      g.fillStyle = "#ef5b4c";
      g.beginPath();
      g.arc(0, 0, 7, 0, PI2);
      g.fill();
      g.fillStyle = "#fff";
      g.fillRect(-7, -1.4, 14, 2.8);
      g.strokeStyle = "#1c332c";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, -7);
      g.lineTo(0, -16);
      g.stroke();
      g.fillStyle = "#ffd56a";
      g.beginPath();
      g.moveTo(0, -16);
      g.lineTo(10, -13);
      g.lineTo(0, -10);
      g.fill();
    });
  }

  function helpRect() {
    return { x: 14, y: cssH - 62, w: 48, h: 48 };
  }

  function pauseRect() {
    if (mode !== "play") return null;
    return { x: 14, y: 14, w: 48, h: 48 };
  }

  function fingerPoint() {
    const dir = tutorial && tutorial.dir < 0 ? -1 : 1;
    const lane = st ? Math.max(0, Math.min(A.LANES - 1, st.lane + dir)) : (dir < 0 ? 0 : 2);
    let x = TX(A.laneX(lane));
    const left = TX(12);
    const right = TX(A.W - 12);
    if (dir > 0) x = Math.min(Math.max(x, cssW / 2 + 28), right - 16);
    else x = Math.max(Math.min(x, cssW / 2 - 28), left + 16);
    return { x: x, y: Math.min(cssH * 0.5, cssH - 160) };
  }

  function rememberFlag(key) {
    try { localStorage.setItem(key, "1"); } catch (e) {}
  }

  function armTutorial() {
    if (!tutorial || !st) return;
    st.objs = st.objs.filter(function (o) { return !o.tut; });
    tutorial.hold = true;
    tutorial.show = 0;
    if (tutorial.step === 0) {
      tutorial.dir = st.lane < A.LANES - 1 ? 1 : -1;
      tutorial.need = 0.45;
    } else if (tutorial.step === 1) {
      tutorial.dir = st.lane > 0 ? -1 : 1;
      tutorial.need = 1.1;
      st.objs.push({ k: "mango", l: st.lane + tutorial.dir, y: A.BOAT_Y - 180, tut: 1 });
    } else {
      tutorial.dir = st.lane > 0 ? -1 : 1;
      tutorial.need = 1.1;
      st.objs.push({ k: "log", l: st.lane, y: A.BOAT_Y - 200, tut: 1 });
    }
  }

  function beginTutorial() {
    tutorial = { step: 0, hold: true, dir: 1, show: 0, need: 0.45 };
    hintsOn = false;
    armTutorial();
  }

  function finishTutorial(completed) {
    if (st) st.objs = st.objs.filter(function (o) { return !o.tut; });
    tutorial = null;
    hintsOn = false;
    tutorialSeen = true;
    rememberFlag("ad_tutorial");
    if (window.SunnyAnalytics && SunnyAnalytics.design) {
      SunnyAnalytics.design(completed ? "tutorial:complete" : "tutorial:skip");
    }
  }

  function advanceTutorial() {
    if (!tutorial) return;
    if (tutorial.step >= 2) { finishTutorial(true); return; }
    tutorial.step += 1;
    armTutorial();
  }

  function replayTutorial() {
    forceTutorial = true;
    if (mode === "pause") Portal.gameplayStart();
    if (mode === "menu") { start(); return; }
    const playing = mode === "play";
    _start0();
    if (!playing) Portal.gameplayStart();
  }

  function togglePause() {
    if (mode !== "play") return;
    mode = "pause";
    Portal.gameplayStop();
  }

  function resumePlay() {
    if (mode !== "pause") return;
    mode = "play";
    Portal.gameplayStart();
  }

  function showHint(key, flag) {
    hintKey = key;
    hintLeft = 2.6;
    rememberFlag(flag);
  }

  function watchHints() {
    if (tutorial || !st) return;
    for (let i = 0; i < st.objs.length; i++) {
      const k = st.objs[i].k;
      if (k === "ramp" && !hintRamp) { hintRamp = true; showHint("hint.ramp", "ad_hint_ramp"); }
      else if (k === "gator" && !hintGator) { hintGator = true; showHint("hint.gator", "ad_hint_gator"); }
      else if ((k === "lantern" || k === "stump") && !hintNight) { hintNight = true; showHint("hint.night", "ad_hint_night"); }
    }
  }

  function drawFinger(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#fff6e8";
    ctx.strokeStyle = "#1c332c";
    ctx.lineWidth = 3;
    pathRound(ctx, -8, -36, 16, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 6, 18, 20, 0, 0, PI2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTutorial() {
    if (mode !== "play" || !tutorial) return;
    if (tutorial.hold) {
      ctx.fillStyle = tutorial.dir < 0 ? "rgba(255, 213, 106, 0.1)" : "rgba(255, 213, 106, 0)";
      ctx.fillRect(0, 0, cssW / 2, cssH);
      ctx.fillStyle = tutorial.dir > 0 ? "rgba(255, 213, 106, 0.1)" : "rgba(255, 213, 106, 0)";
      ctx.fillRect(cssW / 2, 0, cssW / 2, cssH);
      const fp = fingerPoint();
      const bob = motionOff() ? 0 : Math.sin(time * 5.5) * 10;
      drawFinger(fp.x, fp.y + bob);
      const key = tutorial.step === 0 ? "tutorial.steer" : tutorial.step === 1 ? "tutorial.mango" : "tutorial.dodge";
      text(ctx, tr(key), fp.x, fp.y + 56, 700, 18, "#fff", "#1c332c", 4);
    }
    const sw = 88;
    const sh = 40;
    const sx = cssW - sw - 16;
    const sy = cssH - 62;
    ctx.fillStyle = "rgba(10, 28, 26, 0.82)";
    pathRound(ctx, sx, sy, sw, sh, 14);
    ctx.fill();
    text(ctx, tr("tutorial.skip"), sx + sw / 2, sy + sh / 2, 700, 15, "#fff");
    pushHit("tutskip", { x: sx, y: sy, w: sw, h: sh });
  }

  function drawHintLine() {
    if (hintLeft <= 0 || !hintKey || mode !== "play") return;
    text(ctx, tr(hintKey), cssW / 2, 128, 700, 16, "#fff", "#1c332c", 4);
  }

  function drawHelp() {
    const r = helpRect();
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, PI2);
    ctx.fillStyle = "rgba(10, 28, 26, 0.82)";
    ctx.fill();
    text(ctx, "?", r.x + r.w / 2, r.y + r.h / 2 + 1, 700, 22, "#fff");
  }

  function drawPauseButton() {
    const r = pauseRect();
    if (!r) return;
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, PI2);
    ctx.fillStyle = "rgba(10, 28, 26, 0.82)";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(r.x + 16, r.y + 14, 5, 20);
    ctx.fillRect(r.x + 27, r.y + 14, 5, 20);
  }

  function drawLogIcon(g, x, y) {
    g.save();
    g.translate(x, y);
    g.fillStyle = "#8a5a32";
    g.strokeStyle = "#5c3b22";
    g.lineWidth = 2;
    pathRound(g, -16, -7, 32, 14, 7);
    g.fill();
    g.stroke();
    g.restore();
  }

  function drawPause(L) {
    ctx.fillStyle = "rgba(8, 20, 16, 0.55)";
    ctx.fillRect(0, 0, cssW, cssH);
    drawPanel(L);
    const cx = L.cardX + L.cardW / 2;
    const top = L.cardY;
    text(ctx, tr("pause.title"), cx, top + 28, 600, 13, "#5e7168");
    text(ctx, tr("tutorial.how"), cx, top + 54, 700, 26, "#1c332c");
    const items = [
      { icon: "steer", label: "tutorial.steerCard" },
      { icon: "mango", label: "tutorial.mangoCard" },
      { icon: "log", label: "tutorial.dodgeCard" },
      { icon: "ramp", label: "tutorial.rampCard" }
    ];
    const colW = L.cardW / 2;
    items.forEach(function (item, i) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = L.cardX + col * colW + colW / 2;
      const y = top + 108 + row * 78;
      if (item.icon === "steer") iconArrows(ctx, x, y);
      else if (item.icon === "mango") iconMango(ctx, x, y);
      else if (item.icon === "log") drawLogIcon(ctx, x, y);
      else iconRamp(ctx, x, y);
      text(ctx, tr(item.label), x, y + 28, 600, 13, "#1c332c");
    });
    drawButton(L, tr("pause.resume"), "resume");
  }

  function drawLaneHints() {
    if (mode !== "play" || !st || !hintsOn || tutorial || tutorialSeen || st.t >= 10) return;
    const pulse = 1 + (motionOff() ? 0 : 0.06 * (0.5 + 0.5 * Math.sin(time * (PI2 / 1.2))));
    const y = TY(A.BOAT_Y);
    const x = TX(st.x);
    function arrow(ax, dir) {
      ctx.save();
      ctx.translate(ax, y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#1c332c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dir * 16, 0);
      ctx.lineTo(dir * 2, -10);
      ctx.lineTo(dir * 2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    arrow(x - 70, -1);
    arrow(x + 70, 1);
    text(ctx, "Tap left", x - 70, y + 26, 700, 13, "#fff", "#1c332c", 3);
    text(ctx, "Tap right", x + 70, y + 26, 700, 13, "#fff", "#1c332c", 3);
  }

  function drawFlights(L) {
    const endX = L.hudX + L.hudW * 0.72;
    const endY = L.hudY + L.hudH / 2;
    for (let i = 0; i < FLIGHTS.length; i++) {
      const f = FLIGHTS[i];
      if (!f.on) continue;
      const k = easeInCubic(Math.min(1, f.t / 450));
      const mx = (f.x + endX) / 2;
      const my = Math.min(f.y, endY) - Math.hypot(endX - f.x, endY - f.y) * 0.32;
      const u = 1 - k;
      const x = u * u * f.x + 2 * u * k * mx + k * k * endX;
      const y = u * u * f.y + 2 * u * k * my + k * k * endY;
      iconMango(ctx, x, y);
    }
  }

  function drawRibbon() {
    if (ribbonT <= 0) return;
    const a = Math.min(1, ribbonT / 0.25);
    ctx.save();
    ctx.globalAlpha = a;
    const w = 220;
    const x = (cssW - w) / 2;
    const y = cssH * 0.22;
    ctx.fillStyle = "#ef5b4c";
    pathRound(ctx, x, y, w, 36, 18);
    ctx.fill();
    text(ctx, "NEW BEST", cssW / 2, y + 18, 700, 16, "#fff");
    ctx.restore();
  }

  function shownMuted() {
    return userMuted || window.__cgMute === true;
  }

  function audioBlocked() {
    return shownMuted() || !!window.__portalMuted;
  }

  function syncMute() {
    if (!master || !actx) return;
    master.gain.value = audioBlocked() ? 0 : 0.9;
  }
  window.__syncGameMute = syncMute;

  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!actx) {
      try { actx = new AC(); } catch (e) { return; }
      master = actx.createGain();
      master.gain.value = 0.9;
      master.connect(actx.destination);
      const frames = Math.max(1, Math.floor(actx.sampleRate));
      const buf = actx.createBuffer(1, frames, actx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
      const src = actx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      engineFilter = actx.createBiquadFilter();
      engineFilter.type = "lowpass";
      engineFilter.frequency.value = 420;
      engineGain = actx.createGain();
      engineGain.gain.value = 0;
      src.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      src.start();
      engineOsc = actx.createOscillator();
      engineOsc.type = "triangle";
      engineOsc.frequency.value = 74;
      const og = actx.createGain();
      og.gain.value = 0.09;
      engineOsc.connect(og);
      og.connect(engineGain);
      engineOsc.start();
    }
    if (actx.state === "suspended") actx.resume();
    syncMute();
  }

  function tone(freq, dur, type, vol, freq2, delay) {
    if (!actx || audioBlocked()) return;
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    if (freq2) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq2), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noiseBurst(duration, freq, vol) {
    if (!actx || audioBlocked()) return;
    const frames = Math.max(1, Math.floor(actx.sampleRate * duration));
    const buf = actx.createBuffer(1, frames, actx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = actx.createBufferSource();
    src.buffer = buf;
    const filter = actx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const g = actx.createGain();
    const t0 = actx.currentTime;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
  }

  function toggleMute() {
    if (window.__cgMute === true) return;
    userMuted = !userMuted;
    try { localStorage.setItem("ad_mute", userMuted ? "1" : "0"); } catch (e) {}
    unlockAudio();
    syncMute();
    if (!audioBlocked()) tone(620, 0.07, "sine", 0.05);
  }

  function onSteer() {
    const now = performance.now();
    if (now - lastTick > 90) {
      lastTick = now;
      tone(460, 0.04, "triangle", 0.025);
    }
  }

  function playChain() {
    const now = performance.now();
    if (now - chainAt > 1500) chainN = 0;
    const freq = 523.25 * Math.pow(2, chainN / 12);
    chainN += 1;
    chainAt = now;
    tone(freq, 0.12, "sine", 0.07);
  }

  function mangoArrive() {
    mangoPop = 1;
    bankMango += 1;
    saveStore();
    playChain();
  }

  function launchMango(wx, wy) {
    if (motionOff()) { mangoArrive(); return; }
    for (let i = 0; i < FLIGHTS.length; i++) {
      const f = FLIGHTS[i];
      if (f.on) continue;
      f.on = true;
      f.x = TX(wx);
      f.y = TY(wy);
      f.t = 0;
      return;
    }
    mangoArrive();
  }

  function onMango(n) {
    pop = 1;
    burst(st.x, A.BOAT_Y, 8, "spark", "#ffd56a", 90);
    for (let k = 0; k < n; k++) launchMango(st.x, A.BOAT_Y - k * 6);
  }

  function steerDir(dir) {
    if (!st || mode !== "play" || !st.alive || hitStop > 0) return;
    if (tutorial && tutorial.hold && dir !== tutorial.dir) return;
    if (tutorial && tutorial.hold) {
      tutorial.hold = false;
      tutorial.show = 0;
    }
    hintsOn = false;
    const prev = st.lane;
    A.steer(st, dir);
    if (st.lane === prev) return;
    slide = { from: st.x, to: A.laneX(st.lane), t: 0 };
    laneMark = st.dist;
    bankTarget = Math.sign(st.lane - prev) * BANK_RAD;
    if (!motionOff()) {
      const sign = -Math.sign(st.lane - prev);
      for (let i = 0; i < 6; i++) {
        spawnParticle({
          kind: "foam",
          x: st.x + sign * 14,
          y: A.BOAT_Y + 6,
          vx: sign * (50 + Math.random() * 40),
          vy: 10 + Math.random() * 36,
          flow: 1,
          grav: 0,
          life: 0.42,
          size: 2.4 + Math.random() * 1.8
        });
      }
    }
    onSteer();
  }

  function updateSlide(dt) {
    if (slide) {
      slide.t += dt * 1000;
      const k = Math.min(1, slide.t / 140);
      st.x = slide.from + (slide.to - slide.from) * easeOutCubic(k);
      if (k >= 1) {
        st.x = slide.to;
        slide = null;
        bankTarget = 0;
      }
    } else bankTarget = 0;
    springStep(bankSpring, bankTarget, dt);
  }

  function beginCrash() {
    mode = "crash";
    crashAge = 0;
    crashSpinT = 0;
    hitStop = motionOff() ? 0 : 0.08;
    addTrauma(0.5);
    burst(st.x, A.BOAT_Y, 20, "drop", "#bfe8e4", 150);
    Portal.gameplayStop();
    const prevBest = best;
    newBest = st.score > prevBest && st.score > 0;
    if (st.score > best) best = st.score;
    try { localStorage.setItem(bestStorageKey(), best); } catch (e) {}
    const meters = Math.floor(st.dist / 10);
    const cause = st.cause || "unknown";
    const seconds = Math.round(st.t);
    funnel = window.ADProgress.recordDeath(funnel, meters, cause, seconds);
    funnel.runs = funnel.runs.slice(-40);
    saveStore();
    if (window.SunnyAnalytics) {
      SunnyAnalytics.level("fail", "crash_" + cause, meters);
      SunnyAnalytics.run(meters, cause, seconds);
    }
    noiseBurst(0.34, 480, 0.1);
    tone(180, 0.18, "sine", 0.06, 70, 0);
  }

  function openOver() {
    if (mode === "over") return;
    mode = "over";
    countP = 0;
    panelT = 0;
    finalScore = st ? st.score : 0;
    finalDist = st ? Math.floor(st.dist / 10) : 0;
    adNote = "";
    if (window.SunnyAnalytics) SunnyAnalytics.screen("gameover");
  }

  /* Second Wind: one continue per run, only after a run that beat half the
     previous best. With the CrazyGames SDK enabled, the continue is granted
     only when the rewarded ad finishes. When the SDK is absent (itch.io and
     offline), there is no ad to show, so the continue is granted directly.
     An enabled SDK that errors does not grant the continue. */
  function requestSecondWind() {
    if (secondWindUsed || !st) return;
    unlockAudio();
    if (!Portal.enabled) {
      adNote = "";
      revive();
      return;
    }
    window.__adBusy = true;
    Portal.ad("rewarded", function (ok) {
      window.__adBusy = false;
      if (ok) revive();
      else adNote = "Ad unavailable. You can still retry.";
    });
  }

  function revive() {
    if (!st) return;
    st.alive = true;
    st.xLock = true;
    invuln = 2;
    secondWindUsed = true;
    windDeclined = false;
    mode = "play";
    crashAge = 0;
    crashSpinT = 0;
    hitStop = 0;
    trauma = 0;
    for (let i = 0; i < st.objs.length; i++) {
      const o = st.objs[i];
      if (o.k !== "mango" && o.k !== "ramp" && Math.abs(o.y - A.BOAT_Y) < 48) o.hit = 1;
    }
    Portal.gameplayStart();
  }

  function checkBuoy() {
    if (passedMark || runBest <= 0 || !st) return;
    if (st.dist >= runBest * 10) {
      passedMark = true;
      ribbonT = 1.3;
      try { Portal.happytime(); } catch (e) {}
    }
  }

  function onRamp() {
    addTrauma(0.2);
    burst(st.x, A.BOAT_Y + 10, 10, "spark", "#fff6d0", 80);
    shocks.push({ x: st.x, y: A.BOAT_Y, r: 10, vr: 120, life: 0.28, max: 0.28, color: "255,240,200" });
    spawnFloater("BOOST", st.x, A.BOAT_Y - 30, "#fff");
    tone(220, 0.28, "sawtooth", 0.035, 680, 0);
    noiseBurst(0.22, 1400, 0.04);
  }

  function resetJuice() {
    for (let i = 0; i < POOL.length; i++) POOL[i].on = false;
    for (let i = 0; i < FLIGHTS.length; i++) FLIGHTS[i].on = false;
    floaters.length = 0;
    shocks.length = 0;
    shake = 0;
    trauma = 0;
    flash = 0;
    crashT = 0;
    crashAge = 0;
    crashSpinT = 0;
    pop = 0;
    wakeAcc = 0;
    newBest = false;
    slide = null;
    bankTarget = 0;
    bankSpring.x = 0;
    bankSpring.v = 0;
    hitStop = 0;
    invuln = 0;
    ribbonT = 0;
    adNote = "";
  }

  function start() {
    if (window.__adBusy) return;
    unlockAudio();
    tone(520, 0.06, "triangle", 0.05);
    if (mode === "over") {
      window.__adBusy = true;
      Portal.ad("midgame", function () {
        window.__adBusy = false;
        _start0();
        Portal.gameplayStart();
      });
      return;
    }
    _start0();
    Portal.gameplayStart();
  }

  function _start0() {
    st = A.make(Date.now() & 0xffff);
    st.xLock = true;
    st.river = isNight() ? "night" : "day";
    mode = "play";
    resetJuice();
    lastScore = 0;
    loadBest();
    runBest = best;
    passedMark = false;
    secondWindUsed = false;
    windDeclined = false;
    laneMark = 0;
    boostsThisRun = 0;
    hintsOn = true;
    if (forceTutorial || !tutorialSeen) {
      forceTutorial = false;
      beginTutorial();
    } else tutorial = null;
    if (window.SunnyAnalytics) SunnyAnalytics.level("start", "run");
  }

  function checkOpening() {
    if (firstWinSent || !st || !st.alive || st.t < 15) return;
    firstWinSent = true;
    try { localStorage.setItem("ad_first_win", "1"); } catch (e) {}
    if (!window.SunnyAnalytics) return;
    SunnyAnalytics.firstWin(Math.round(st.t * 1000));
    SunnyAnalytics.level("complete", "opening", Math.floor(st.dist / 10));
  }

  function tap(px, py) {
    if (mode !== "play") {
      if (py > 340 && py < 395) start();
      return;
    }
    steerDir(px < A.W / 2 ? -1 : 1);
  }

  function pointerPos(e) {
    const b = cv.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }

  function onPointer(e) {
    if (e.cancelable) e.preventDefault();
    const p = pointerPos(e);
    const L = layout();
    unlockAudio();
    if (hit(helpRect(), p.x, p.y)) {
      heldId = "help";
      replayTutorial();
      return;
    }
    if (pauseRect() && hit(pauseRect(), p.x, p.y)) {
      heldId = "pause";
      togglePause();
      return;
    }
    if (hit(muteRect(L), p.x, p.y)) {
      heldId = "mute";
      toggleMute();
      return;
    }
    for (let i = 0; i < uiHits.length; i++) {
      const h = uiHits[i];
      if (!hit(h, p.x, p.y)) continue;
      heldId = h.id;
      if (h.id === "motion") { toggleMotion(); return; }
      if (h.id === "stats") { toggleStats(); return; }
      if (h.id.indexOf("skin:") === 0) { chooseSkin(h.id.slice(5)); return; }
      if (h.id.indexOf("river:") === 0) { selectRiver(h.id.slice(6)); return; }
      if (h.id.indexOf("wake:") === 0) { if (ownsBoats()) { wakeId = h.id.slice(5); saveStore(); } return; }
      if (h.id === "wind") { requestSecondWind(); return; }
      if (h.id === "nothanks") { windDeclined = true; adNote = ""; return; }
      if (h.id === "skip") { countP = 1; panelT = 1; return; }
      if (h.id === "play" || h.id === "retry") { start(); return; }
      if (h.id === "tutskip") { finishTutorial(false); return; }
      if (h.id === "resume") { resumePlay(); return; }
    }
    if (mode === "over" && countP < 1) { countP = 1; panelT = 1; return; }
    if (mode !== "play") {
      const w = screenToWorld(p.x, p.y);
      tap(w.x, w.y);
      return;
    }
    const w = screenToWorld(p.x, p.y);
    tap(w.x, w.y);
  }

  function toggleMotion() {
    reduced = !reduced;
    saveStore();
  }

  function toggleStats() {
    if (!window.SunnyAnalytics || !SunnyAnalytics.setOptOut) return;
    SunnyAnalytics.setOptOut(!SunnyAnalytics.optedOut());
  }

  function chooseSkin(id) {
    const list = pickerSkins();
    let skin = null;
    for (let i = 0; i < list.length; i++) if (list[i].id === id) skin = list[i];
    if (!skin) return;
    if (!skinUnlocked(id)) {
      if (skin.earn !== "mango" || bankMango < skin.cost) return;
      bankMango -= skin.cost;
      ownedSkins.push(id);
    }
    activeSkin = id;
    saveStore();
    tone(640, 0.06, "triangle", 0.05);
  }

  function selectRiver(id) {
    if (id === "night" && !ownsNight()) return;
    riverPref = id === "night" ? "night" : "day";
    riverId = riverPref;
    saveStore();
    loadBest();
  }

  function checkMissions() {
    if (!st || !window.ADProgress) return;
    const active = ADProgress.activeMissions(doneMissions);
    let changed = false;
    for (let i = 0; i < active.length; i++) {
      const m = active[i];
      let value = 0;
      if (m.type === "distance") value = st.dist / 10;
      else if (m.type === "lane_hold") value = Math.max(0, (st.dist - laneMark) / 10);
      else if (m.type === "mangoes") value = st.mangos;
      else if (m.type === "boosts") value = boostsThisRun;
      if (value >= m.n && doneMissions.indexOf(m.id) < 0) {
        doneMissions.push(m.id);
        stars += 1;
        changed = true;
      }
    }
    if (changed) saveStore();
  }

  function onMove(e) {
    const p = pointerPos(e);
    const L = layout();
    hoverBtn = mode !== "play" && hit({ x: L.btnX, y: L.btnY, w: L.btnW, h: L.btnH }, p.x, p.y);
  }

  function updateEngine(dt) {
    if (!engineGain) return;
    let target = 0;
    if (mode === "play" && st && st.alive) {
      target = 0.02 + Math.min(1, st.speed / topSpeed()) * 0.028;
      if (st.boost > 0) target += 0.018;
    }
    engLevel += (target - engLevel) * Math.min(1, dt * 3);
    engineGain.gain.value = engLevel;
    if (engineFilter) engineFilter.frequency.value = (st && st.boost > 0 && mode === "play") ? 880 : 460;
    if (engineOsc && mode === "play" && st) {
      engineOsc.frequency.value = 68 + Math.min(topSpeed(), st.speed) * 0.07 + (st.boost > 0 ? 28 : 0);
    }
    syncMute();
  }

  function updateFx(dt) {
    const flow = frameFlow;
    for (let i = 0; i < POOL.length; i++) {
      const p = POOL[i];
      if (!p.on) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt + flow * dt * (p.flow || 0);
      p.vy += (p.grav || 0) * dt;
      p.life -= dt;
      if (p.life <= 0) p.on = false;
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].y += floaters[i].vy * dt;
      floaters[i].life -= dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
    for (let i = shocks.length - 1; i >= 0; i--) {
      shocks[i].r += shocks[i].vr * dt;
      shocks[i].life -= dt;
      if (shocks[i].life <= 0) shocks.splice(i, 1);
    }
    shake *= Math.exp(-dt * 5.5);
    if (shake < 0.15) shake = 0;
    flash *= Math.exp(-dt * 7);
    if (flash < 0.02) flash = 0;
    pop = Math.max(0, pop - dt * 2.2);
    scorePop = Math.max(0, scorePop - dt * 3.2);
    if (mode === "over") crashT = Math.min(1.3, crashT + dt);
  }

  function spawnWake(dt) {
    if (motionOff() || mode === "over") return;
    const b = boatState();
    wakeAcc += Math.max(20, frameFlow) * dt;
    const step = b.boost ? 6 : 11;
    while (wakeAcc > step) {
      wakeAcc -= step;
      spawnParticle({
        kind: "foam",
        x: b.x + (Math.random() * 2 - 1) * 10,
        y: b.y + 34,
        vx: (Math.random() * 2 - 1) * (b.boost ? 34 : 12),
        vy: 16 + Math.random() * (b.boost ? 60 : 24),
        flow: 1,
        life: b.boost ? 0.5 : 0.85,
        max: b.boost ? 0.5 : 0.85,
        size: b.boost ? 4.5 + Math.random() * 4 : 3.2 + Math.random() * 3.2
      });
      if (ownsBoats() && wakeId === "spark") {
        spawnParticle({ kind: "spark", x: b.x, y: b.y + 36, vx: (Math.random() * 2 - 1) * 20, vy: 24, flow: 0.6, life: 0.35, size: 3, color: "#fff3b0" });
      } else if (ownsBoats() && wakeId === "ribbon") {
        spawnParticle({ kind: "foam", x: b.x + (Math.random() < 0.5 ? -12 : 12), y: b.y + 40, vx: 0, vy: 10, flow: 1, life: 0.55, size: 5, color: "#fff" });
      } else if (ownsBoats() && wakeId === "ring" && Math.random() < 0.35) {
        shocks.push({ x: b.x, y: b.y + 30, r: 6, vr: 70, life: 0.28, max: 0.28, color: "255,255,255" });
      }
      if (b.boost) {
        spawnParticle({
          kind: "spark",
          x: b.x + (Math.random() * 2 - 1) * 5,
          y: b.y + 34,
          vx: (Math.random() * 2 - 1) * 16,
          vy: 30 + Math.random() * 40,
          flow: 0.4,
          life: 0.28,
          max: 0.28,
          size: 2.5 + Math.random() * 2,
          color: "#ffe7a0"
        });
      }
    }
  }

  function tick(dt) {
    time += dt;
    trauma = Math.max(0, trauma - dt);
    if (mangoPop > 0) mangoPop = Math.max(0, mangoPop - dt / 0.22);
    if (ribbonT > 0) ribbonT = Math.max(0, ribbonT - dt);
    scorePop = Math.max(0, scorePop - dt * 3.2);
    pop = Math.max(0, pop - dt * 2.2);
    if (mode === "over") {
      countP = Math.min(1, countP + dt / 0.64);
      panelT = Math.min(1, panelT + dt / 0.28);
    }
    for (let i = 0; i < FLIGHTS.length; i++) {
      const f = FLIGHTS[i];
      if (!f.on) continue;
      f.t += dt * 1000;
      if (f.t >= 450) { f.on = false; mangoArrive(); }
    }
    const throttle = mode === "play" && st ? Math.min(1.4, st.speed / topSpeed()) : 0.35;
    fanAngle = (fanAngle + dt * (7 + throttle * 20)) % PI2;
    if (mode === "pause") {
      frameFlow = 0;
    } else if (mode === "play" && st) {
      if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - dt);
        updateFx(dt);
        updateEngine(dt);
        return;
      }
      if (tutorial && tutorial.hold) {
        frameFlow = 0;
        updateFx(dt);
        updateEngine(dt);
        return;
      }
      updateSlide(dt);
      st.xLock = true;
      if (!slide) st.x = A.laneX(st.lane);
      const before = st.dist;
      const prevM = st.mangos;
      const prevB = st.boost;
      const prevA = st.alive;
      if (tutorial) invuln = Math.max(invuln, 0.5);
      A.step(st, dt);
      if (invuln > 0) {
        invuln = Math.max(0, invuln - dt);
        if (!st.alive) st.alive = true;
      }
      const dy = st.dist - before;
      scroll += dy;
      frameFlow = dy / Math.max(dt, 0.0001);
      cruise = st.speed;
      if (st.score !== lastScore) {
        if (lastScore >= 0) scorePop = 1;
        lastScore = st.score;
      }
      if (st.mangos > prevM) onMango(st.mangos - prevM);
      if (st.boost > prevB) { boostsThisRun += 1; onRamp(); }
      checkMissions();
      if (prevA && st.alive) checkOpening();
      if (prevA && !st.alive) beginCrash();
      checkBuoy();
      watchHints();
      if (hintLeft > 0) hintLeft = Math.max(0, hintLeft - dt);
      if (tutorial && !tutorial.hold) {
        tutorial.show += dt;
        if (tutorial.show >= tutorial.need) advanceTutorial();
      }
    } else if (mode === "crash") {
      crashAge += dt;
      if (hitStop > 0) hitStop = Math.max(0, hitStop - dt);
      else crashSpinT = Math.min(0.5, crashSpinT + dt);
      frameFlow = 0;
      if (crashAge >= 0.7) openOver();
    } else if (dt > 0) {
      cruise += (60 - cruise) * Math.min(1, dt * 1.3);
      frameFlow = cruise;
      scroll += cruise * dt;
    }
    updateFx(dt);
    if (mode !== "crash") spawnWake(dt);
    updateEngine(dt);
  }

  function frame(now) {
    if (document.hidden) { hidden = true; return; }
    syncSize();
    let frameDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (frameDt > 0.02) slowAcc += frameDt;
    else slowAcc = 0;
    if (slowAcc > 2 && dprCap > 1) { dprCap = 1; resize(); }
    acc += frameDt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      acc -= STEP;
      tick(STEP);
      steps += 1;
    }
    render();
    requestAnimationFrame(frame);
  }

  function drawNightWash() {
    ctx.fillStyle = "rgba(6, 14, 28, 0.28)";
    ctx.fillRect(0, 0, cssW, cssH);
  }

  function drawFireflies() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 10; i++) {
      const x = TX(viewX + hash(i + 3) * viewWorldW);
      const y = TY(viewY + ((hash(i + 9) * viewWorldH + scroll * 0.25) % viewWorldH));
      const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 3 + i));
      ctx.fillStyle = "rgba(255, 220, 120, " + a + ")";
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, PI2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMissions(L) {
    if (!window.ADProgress || mode !== "play") return;
    const list = ADProgress.activeMissions(doneMissions);
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      let value = 0;
      if (st) {
        if (m.type === "distance") value = st.dist / 10;
        else if (m.type === "lane_hold") value = Math.max(0, (st.dist - laneMark) / 10);
        else if (m.type === "mangoes") value = st.mangos;
        else if (m.type === "boosts") value = boostsThisRun;
      }
      text(ctx, m.text + "  " + Math.min(m.n, Math.floor(value)) + "/" + m.n, cssW / 2, L.hudY + L.hudH + 16 + i * 16, 600, 12, "#fff", "#1c332c", 3);
    }
  }

  function drawRiverPills() {
    const y = cssH - 54;
    const pills = [
      { id: "day", label: "Day", on: !isNight() },
      { id: "night", label: ownsNight() ? "Night" : "Night", on: isNight(), locked: !ownsNight() }
    ];
    pills.forEach(function (p, i) {
      const x = cssW / 2 + (i === 0 ? -78 : 8);
      ctx.fillStyle = p.on ? "#fff1cc" : "rgba(255,248,239,0.88)";
      pathRound(ctx, x, y, 70, 36, 12);
      ctx.fill();
      ctx.strokeStyle = p.locked ? "#8a8178" : "#1c332c";
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, p.locked ? "Locked" : p.label, x + 35, y + 18, 700, 13, p.locked ? "#8a8178" : "#1c332c");
      pushHit("river:" + p.id, { x: x, y: y, w: 70, h: 36 });
    });
  }

  function render() {
    const sh = sampleShake();
    ctx.setTransform(dpr, 0, 0, dpr, sh.x * dpr, sh.y * dpr);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.letterSpacing = "0px";
    ensureTiles();
    uiHits.length = 0;

    drawBanks();
    drawWater();
    drawForests();
    drawShoreLife();
    drawHaze();
    if (isNight()) drawNightWash();
    drawBuoy();
    drawParticles(false);
    drawEntities();
    if (mode !== "pause") drawLaneHints();
    drawParticles(true);
    drawShocks();
    drawFloaters();
    if (!motionOff()) drawCritters();
    if (isNight() && !motionOff()) drawFireflies();
    drawVignette();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    const L = layout();
    if (window.ADClarity) ADClarity.syncMode(mode);
    if (mode === "play" && window.ADClarity) ADClarity.tick(st, function () {
      burst(st.x, A.BOAT_Y - 30, 40, "drop", "#ffd56a", 220);
      addTrauma(0.25);
      tone(660, 0.12, "triangle", 0.07); setTimeout(function(){ tone(880, 0.16, "triangle", 0.07); }, 120);
    });
    if (mode === "play" || mode === "crash") {
      drawHUD(L);
      if (window.ADClarity) ADClarity.drawGoal(ctx, L, st, text, pathRound, iconMango, 1 / 60);
      if (mode !== "play" && mode !== "crash") drawMissions(L);
      drawHintLine();
    }
    if (mode === "menu") drawRiverPills();
    drawFlights(L);
    drawRibbon();
    if ((mode === "play" || mode === "crash") && window.ADClarity) ADClarity.drawBanner(ctx, cssW, cssH, text, pathRound, motionOff());
    if (mode === "over") {
      ctx.fillStyle = "rgba(8, 20, 16, " + (0.48 * Math.min(1, panelT * 1.4)) + ")";
      ctx.fillRect(0, 0, cssW, cssH);
      const sc = 0.92 + 0.08 * easeOutBack(Math.min(1, panelT));
      const cx = L.cardX + L.cardW / 2;
      const cy = L.cardY + L.cardH / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      ctx.globalAlpha = Math.min(1, panelT * 1.6);
      drawOver(L);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else if (mode === "pause") drawPause(L);
    else if (mode !== "play" && mode !== "crash") drawTitle(L);
    drawTutorial();
    drawPauseButton();
    drawHelp();
    drawMute(L);
    var shopBtn = document.getElementById("shopOpen");
    var shopPanel = document.getElementById("shopPanel");
    var shopOn = mode === "menu" && window.SunnyStore && SunnyStore.available();
    if (shopBtn) shopBtn.hidden = !shopOn;
    if (shopPanel && mode !== "menu") shopPanel.hidden = true;
  }

  cv.addEventListener("pointerdown", onPointer, { passive: false });
  cv.addEventListener("pointerup", function () { heldId = ""; });
  cv.addEventListener("pointercancel", function () { heldId = ""; });
  cv.addEventListener("pointermove", onMove);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) hidden = true;
    else if (hidden) {
      hidden = false;
      last = performance.now();
      acc = 0;
      requestAnimationFrame(frame);
    }
  });
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  addEventListener("keydown", function (e) {
    if (e.key === "m" || e.key === "M") {
      toggleMute();
      e.preventDefault();
      return;
    }
    if (mode === "pause") {
      if (e.key === " " || e.key === "Enter" || e.key === "Escape") { resumePlay(); e.preventDefault(); }
      return;
    }
    if (mode === "play") {
      if (e.key === "ArrowLeft") { tap(0, 0); e.preventDefault(); }
      else if (e.key === "ArrowRight") { tap(A.W, 0); e.preventDefault(); }
      else if (e.key === "Escape") { togglePause(); e.preventDefault(); }
    } else if (e.key === " " || e.key === "Enter") {
      start();
      e.preventDefault();
    }
  });
  addEventListener("resize", resize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  if (document.fonts && document.fonts.load) {
    document.fonts.load("700 64px Fredoka");
    document.fonts.load("500 16px Fredoka");
  }

  window.__game = {
    get st() { return st; },
    get mode() { return mode; },
    get audioBlocked() { return audioBlocked(); },
    get tutorial() { return tutorial ? tutorial.step : null; },
    get tutorialDir() { return tutorial ? tutorial.dir : 0; },
    get tutorialHold() { return !!(tutorial && tutorial.hold); },
    finger: fingerPoint,
    tap: tap
  };

  if (window.SunnyAnalytics) SunnyAnalytics.screen("title");

  var onPortal = !!(window.Portal && (window.Portal.noShop || window.Portal.enabled));
  if (window.SunnyStore) {
    SunnyStore.init({
      gameId: "airboat",
      catalog: window.SUNNY_CATALOG || [],
      enableWeb: !onPortal,
      buyUrls: {},
      onGrant: null
    }).then(function () {
      SunnyStore.applyVisibility(document);
      if (riverPref === "night" && ownsNight()) riverId = "night";
      if (!ownsBoats() && wakeId !== "foam") wakeId = "foam";
      if (!skinUnlocked(activeSkin)) activeSkin = "classic";
      loadBest();
      buildShop();
    });
    SunnyStore.on(function () {
      SunnyStore.applyVisibility(document);
      buildShop();
    });
  }

  function buildShop() {
    var panel = document.getElementById("shopRows");
    if (!panel || !window.SunnyStore || !SunnyStore.available()) return;
    var rows = SunnyStore.list();
    panel.textContent = "";
    rows.forEach(function (row) {
      var line = document.createElement("div");
      line.className = "shopRow";
      var name = document.createElement("strong");
      name.textContent = row.title;
      var blurb = document.createElement("p");
      blurb.textContent = row.blurb;
      line.appendChild(name);
      line.appendChild(blurb);
      if (row.owned) {
        var owned = document.createElement("span");
        owned.textContent = "Owned";
        line.appendChild(owned);
      } else if (row.price) {
        var buy = document.createElement("button");
        buy.type = "button";
        buy.textContent = "Buy " + row.price;
        buy.addEventListener("click", function () {
          SunnyStore.buy(row.id).then(function (res) {
            if (res && res.url) window.open(res.url, "_blank", "noopener");
          });
        });
        line.appendChild(buy);
      }
      panel.appendChild(line);
    });
  }

  var shopClose = document.getElementById("shopClose");
  if (shopClose) shopClose.addEventListener("click", function () {
    var panel = document.getElementById("shopPanel");
    if (panel) panel.hidden = true;
  });
  var shopOpen = document.getElementById("shopOpen");
  if (shopOpen) shopOpen.addEventListener("click", function () {
    if (!window.SunnyStore || !SunnyStore.available()) return;
    buildShop();
    var panel = document.getElementById("shopPanel");
    if (panel) panel.hidden = false;
  });
  var shopCode = document.getElementById("shopCode");
  if (shopCode) shopCode.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = document.getElementById("shopCodeInput");
    var note = document.getElementById("shopNote");
    if (!window.SunnyStore || !input) return;
    SunnyStore.redeem(input.value).then(function (res) {
      if (!note) return;
      note.textContent = res && res.ok ? "Code accepted." : "That code did not work.";
      buildShop();
    });
  });

  resize();
  requestAnimationFrame(frame);
})();
