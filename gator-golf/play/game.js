/* Gator Golf presentation. Physics constants live in sim.js and step at a fixed 60 Hz.
   Save key: localStorage "gg" -> { best, snd, reduceMotion, skin, taught, streak, streakDay, dailyDay, happy, tut }. */
const course = document.getElementById("c");
const world = document.getElementById("world");
const mascot = document.getElementById("mascot");
const ov = document.getElementById("ov");
const ctx = course.getContext("2d", { alpha: false });
const worldCtx = world.getContext("2d", { alpha: false });
const mascotCtx = mascot.getContext("2d");

const STEP = 1000 / 60;
const SKIN_NEED = [0, 10, 20, 30, 40];
const SKIN_NAME = ["Classic", "Orange", "Flamingo", "Gator", "Sunny", "River", "Dusk", "Clay", "Mint", "Coral", "Sand", "Night", "Lime"];
const IDS = {
  cove: "sunnyside.gator.cypresscove",
  balls: "sunnyside.gator.balls",
  supporter: "sunnyside.gator.supporter"
};
const TRAIL_NAMES = ["Classic", "Dots", "Ribbon", "Spark"];
const MAX_DRAG = GG.MAXP / 0.12;

let save = { best: {} };
try { save = JSON.parse(localStorage.getItem("gg")) || save; } catch (e) {}
if (!save.best || typeof save.best !== "object") save.best = {};
if (window.SunnyAnalytics) SunnyAnalytics.setOptOut(save.statsOff === true);
let sound = save.snd !== false;
const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
let reduced = !!(motionQuery.matches || save.reduceMotion);
let st, drag = null, decor = [], trail = [], rot = 0;
let ac = null, holeLayer = null, holeKey = "", worldStatic = null, scene = null, layoutKey = "";
let acc = 0, last = 0, paused = false, dprCap = 2, slowMs = 0;
let coaching = false, coachStep = "drag", hold = false;
let STR = null;
const stringsReady = fetch("strings-en.json").then(function (r) { return r.json(); }).then(function (d) {
  STR = d || {};
  applyStrings();
}).catch(function () { STR = {}; });
let mulliganUsed = false, chompOffer = 0, hitStop = 0, popUntil = 0;
let sinkAt = 0, celebrated = false, flagWave = 0;
let squash = null, kick = null;
let ballJitter = 0;
const mqHandler = function () { applyMotion(); };
if (motionQuery.addEventListener) motionQuery.addEventListener("change", mqHandler);

function persist() {
  try { localStorage.setItem("gg", JSON.stringify(save)); } catch (e) {}
}
function applyMotion() {
  reduced = !!(motionQuery.matches || save.reduceMotion);
  Art.setReduced(reduced);
  Juice.setReduced(reduced);
  document.body.classList.toggle("reduced", reduced);
}
function audioCtx() {
  if (!sound || window.__portalMuted || window.__cgMuteAudio) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = ac || new AC();
    if (ac.state === "suspended") ac.resume();
    return ac;
  } catch (e) { return null; }
}
function tone(freq, dur, type, vol, slide) {
  const a = audioCtx();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur + 0.02);
}
function noise(dur, vol, freq) {
  const a = audioCtx();
  if (!a) return;
  const n = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, n, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = freq || 900;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(filter);
  filter.connect(g);
  g.connect(a.destination);
  src.start();
}

function today() { return Math.floor(Date.now() / 86400000); }
function totalStars() {
  let n = 0;
  for (let i = 0; i < GG.LEVELS.length; i++) {
    if (save.best[i] != null) n += GG.stars(save.best[i], GG.LEVELS[i].par);
  }
  return n;
}
function ownsPack(id) { return !!(window.SunnyStore && SunnyStore.owns && SunnyStore.owns(id)); }
function skinUnlocked(id) {
  if (id >= SKIN_NEED.length) return ownsPack(IDS.balls);
  return totalStars() >= SKIN_NEED[id];
}
function trailStyle() {
  if (reduced) return "off";
  const t = save.trail || 0;
  if (t > 0 && !ownsPack(IDS.balls)) return "classic";
  return t === 1 ? "dots" : t === 2 ? "ribbon" : t === 3 ? "spark" : "classic";
}
function funnelFor(course, index) {
  if (!save.funnel) save.funnel = {};
  const id = (course === "cove" ? "c" : "") + index;
  if (!save.funnel[id]) save.funnel[id] = Progress.emptyFunnel();
  return save.funnel[id];
}
function mirrorLevel(level) {
  const W = GG.W;
  return {
    n: level.n + " · Daily",
    par: level.par,
    s: [W - level.s[0], level.s[1]],
    h: [W - level.h[0], level.h[1]],
    w: level.w.map(function (w) { return [W - w[0] - w[2], w[1], w[2], w[3]]; }),
    sd: level.sd.map(function (s) { return [W - s[0] - s[2], s[1], s[2], s[3]]; }),
    g: level.g.map(function (g) { return [W - g[0], g[1], g[2], g[3] ? -g[3] : 0, g[4], g[5]]; })
  };
}
function unlocked(i) { return Progress.holeOpen(i, save.best, totalStars()); }
function hud() {
  const tag = st && st.daily ? "Daily · " : "";
  document.getElementById("lvl").textContent = tag + "Hole " + (st.i + 1) + "  ·  " + st.l.n.replace(" · Daily", "");
  document.getElementById("score").textContent = "Par " + st.l.par + "  ·  Strokes " + st.strokes;
}
function updateBadge() {
  const b = document.getElementById("starBadge");
  if (b) b.textContent = String(totalStars());
}
function paintSound() {
  const use = document.querySelector("#snd use");
  use.setAttribute("href", sound ? "#i-sound" : "#i-mute");
  const btn = document.getElementById("snd");
  btn.setAttribute("aria-label", sound ? "Mute sound" : "Turn sound on");
  btn.setAttribute("aria-pressed", sound ? "false" : "true");
}
function paintStreak() {
  const el = document.getElementById("streak");
  if (!el) return;
  const n = save.streak || 0;
  const done = save.dailyDay === today();
  el.textContent = "Daily streak " + n + (done ? " · done today" : "");
  const back = document.getElementById("welcome");
  if (back) {
    const played = Object.keys(save.best).length > 0 || save.taught;
    if (!played) back.hidden = true;
    else {
      let i = 0;
      while (i < 19 && Progress.holeOpen(i + 1, save.best, totalStars())) i++;
      back.hidden = false;
      back.textContent = "Welcome back. Hole " + (i + 1) + " is ready.";
    }
  }
  const under = document.getElementById("underBadge");
  if (under) under.hidden = !underParSweep();
  const putter = document.getElementById("putterBadge");
  if (putter) putter.hidden = !ownsPack(IDS.supporter);
  const trails = document.getElementById("trailPick");
  if (trails) {
    const owned = ownsPack(IDS.balls);
    for (let i = 1; i < trails.options.length; i++) trails.options[i].disabled = !owned;
  }
}

function load(i, opts) {
  const cove = !!(opts && opts.cove);
  if (cove && !ownsPack(IDS.cove)) return;
  const list = cove ? GG.COVE : GG.LEVELS;
  i = Math.max(0, Math.min(list.length - 1, i | 0));
  if (!cove && !Progress.holeOpen(i, save.best, totalStars())) {
    if (st) return;
    i = 0;
  }
  const daily = opts && opts.daily && !cove;
  st = GG.make(i, cove ? GG.COVE[i] : undefined);
  st.course = cove ? "cove" : "base";
  if (daily) {
    st.l = mirrorLevel(GG.LEVELS[i]);
    st.x = st.l.s[0];
    st.y = st.l.s[1];
    st.daily = true;
  }
  funnelFor(st.course, st.i).attempts++;
  persist();
  if (!document.body.classList.contains("is-title")) trackStart();
  Art.setPalette(cove ? "cove" : "swamp");
  drag = null;
  trail = [];
  rot = 0;
  mulliganUsed = false;
  chompOffer = 0;
  hitStop = 0;
  popUntil = 0;
  sinkAt = 0;
  celebrated = false;
  flagWave = 0;
  squash = null;
  kick = null;
  Juice.clear();
  ov.style.display = "none";
  ov.className = "";
  hold = false;
  const pauseBox = document.getElementById("pause");
  if (pauseBox) pauseBox.hidden = true;
  holeKey = "";
  rebuildHole();
  hud();
  updateBadge();
  if (coaching && (cove || daily || st.i !== 0)) coaching = false;
  if (coaching) showCoach();
  else hideCoach();
  if (!coaching && !document.body.classList.contains("is-title")) maybeHint();
}
function levelId() {
  if (!st) return "none";
  const n = st.i + 1;
  if (st.daily) return "daily_" + n;
  if (st.course === "cove") return "cove_" + n;
  return "hole_" + n;
}
function markInput() { if (!t0) t0 = performance.now(); }
let t0 = 0;
let startedId = "";
function trackStart() {
  const id = levelId();
  if (!id || startedId === id) return;
  startedId = id;
  if (window.SunnyAnalytics) SunnyAnalytics.level("start", id);
}
function showTitle() {
  ov.style.display = "none";
  document.body.classList.add("is-title");
  closePause();
  hideCoach();
  hideTip();
  paintStreak();
  if (window.SunnyAnalytics) SunnyAnalytics.screen("title");
}
function startGame() {
  markInput();
  document.body.classList.remove("is-title");
  if (window.Portal) Portal.gameplayStart();
  trackStart();
  if (window.SunnyAnalytics) SunnyAnalytics.screen("play");
  tone(520, 0.06, "triangle", 0.06);
  if (shouldCoach()) {
    coaching = true;
    coachStep = "drag";
    if (!st || st.i !== 0 || st.daily || st.course === "cove" || st.strokes || st.moving || st.done) load(0);
    beginCoach();
  } else maybeHint();
  requestAnimationFrame(resize);
}
function playDaily() {
  document.body.classList.remove("is-title");
  load(today() % GG.LEVELS.length, { daily: true });
}

function starsHTML(n) {
  let html = "";
  for (let i = 0; i < 3; i++) {
    html += '<svg class="star' + (i < n ? " on" : "") + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>';
  }
  return html;
}
function skinRow() {
  let html = '<div class="skins" role="group" aria-label="Ball color">';
  const extra = ownsPack(IDS.balls);
  const count = extra ? Art.BALLS.length : SKIN_NEED.length;
  for (let i = 0; i < count; i++) {
    const open = skinUnlocked(i);
    const on = (save.skin || 0) === i;
    const label = SKIN_NAME[i] || ("Ball " + (i + 1));
    const need = i < SKIN_NEED.length ? SKIN_NEED[i] : "";
    html += '<button type="button" class="skin' + (on ? " on" : "") + '" ' +
      (open ? 'onclick="pickSkin(' + i + ')"' : "disabled") +
      ' aria-label="' + label + (open ? "" : ", locked") + '">' +
      '<i style="background:' + Art.BALLS[i][1] + '"></i><span>' + (open ? label : need) + "</span></button>";
  }
  return html + "</div>";
}
function pickSkin(id) {
  if (!skinUnlocked(id)) return;
  save.skin = id;
  persist();
  const nodes = document.querySelectorAll(".skin");
  for (let i = 0; i < nodes.length; i++) nodes[i].classList.toggle("on", i === id);
}
let courseTab = "base";
function courseTabs() {
  const coveOn = courseTab === "cove" ? " on" : "";
  const baseOn = courseTab === "base" ? " on" : "";
  return '<div class="tabs" role="tablist"><button type="button" class="tab' + baseOn + '" onclick="setTab(\'base\')">Swamp</button>' +
    '<button type="button" class="tab' + coveOn + '" onclick="setTab(\'cove\')">Cypress Cove</button></div>';
}
function setTab(name) {
  courseTab = name === "cove" ? "cove" : "base";
  menu();
}
function noteQuit() {
  if (!st || st.done || st.quitNoted || st.strokes <= 0) return;
  st.quitNoted = true;
  funnelFor(st.course, st.i).quits++;
  persist();
  if (window.SunnyAnalytics) SunnyAnalytics.level("fail", levelId());
}
function menu() {
  noteQuit();
  if (window.SunnyAnalytics) SunnyAnalytics.screen("levels");
  let cards = "";
  const coveOwned = ownsPack(IDS.cove);
  if (courseTab === "cove" && !coveOwned) {
    cards = '<p class="hint">Cypress Cove is a separate course of 9 holes. The swamp course stays free.</p>';
  } else {
    const list = courseTab === "cove" ? GG.COVE : GG.LEVELS;
    const book = courseTab === "cove" ? save.best2 || {} : save.best;
    for (let i = 0; i < list.length; i++) {
      const reason = courseTab === "cove" ? (i > 0 && book[i - 1] == null ? "finish" : null) : Progress.lockReason(i, save.best, totalStars());
      const open = !reason;
      const best = book[i];
      const level = list[i];
      const need = reason === "stars" ? Progress.starsNeeded(i) : 0;
      const click = courseTab === "cove" ? 'load(' + i + ',{cove:true})' : 'load(' + i + ')';
      cards += '<button class="holecard" type="button" ' + (open ? 'onclick="' + click + '"' : "disabled") + ">" +
        '<span class="thumb"><img alt="" src="' + thumbURL(i, courseTab) + '">' +
        (open ? "" : '<span class="lock">' + (need ? need + " stars" : '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-lock"/></svg>') + "</span>") +
        "</span><span class=\"hn\"><b>" + (i + 1) + "</b> " + level.n + "</span>" +
        "<span class=\"hm\">Par " + level.par + (best != null ? " · Best " + best : "") + "</span>" +
        '<span class="hs">' + (best != null ? starsHTML(GG.stars(best, level.par)) : "") + "</span></button>";
    }
  }
  ov.className = "levels";
  ov.innerHTML = '<div class="panel"><div class="panelhead"><h2>Pick a Hole</h2><div class="panelactions">' +
    '<button class="btn tiny" type="button" onclick="scorecard()">Card</button>' +
    '<button class="btn tiny" type="button" onclick="showTitle()">Back</button></div></div>' +
    courseTabs() +
    '<p class="hint">Drag back from the ball, then let go to putt. Skip the sand and steer clear of the gators.</p>' +
    skinRow() + '<div id="grid">' + cards + "</div></div>";
  ov.style.display = "flex";
  document.body.classList.remove("is-title");
}
function scorecard() {
  if (window.SunnyAnalytics) SunnyAnalytics.screen("scorecard");
  let front = 0, back = 0, fc = 0, bc = 0, rows = "";
  for (let i = 0; i < GG.LEVELS.length; i++) {
    const b = save.best[i];
    const par = GG.LEVELS[i].par;
    if (b != null) {
      if (i < 10) { front += b; fc++; }
      else { back += b; bc++; }
    }
    const hot = b != null && Progress.funnelHot(funnelFor("base", i), par);
    rows += "<tr><td>" + (i + 1) + " " + GG.LEVELS[i].n + (hot ? " · tough" : "") + "</td><td>" + par + "</td><td>" + (b == null ? "—" : b) + "</td></tr>";
  }
  ov.className = "levels";
  ov.innerHTML = '<div class="panel scorecard"><div class="panelhead"><h2>Scorecard</h2>' +
    '<button class="btn tiny" type="button" onclick="menu()">Back</button></div>' +
    '<p class="totals">Front 10 <b id="frontSum">0</b> · Back 10 <b id="backSum">0</b></p>' +
    '<div class="sheet"><table><thead><tr><th>Hole</th><th>Par</th><th>Best</th></tr></thead><tbody>' +
    rows + "</tbody></table></div></div>";
  ov.style.display = "flex";
  const fe = document.getElementById("frontSum");
  const be = document.getElementById("backSum");
  if (fc === 10) countUp(fe, front); else fe.textContent = fc + "/10";
  if (bc === 10) countUp(be, back); else be.textContent = bc + "/10";
}
function countUp(el, to) {
  const start = performance.now();
  function frame(now) {
    const k = Math.min(1, (now - start) / 640);
    el.textContent = String(Math.round(to * Juice.E.outCubic(k)));
    if (k < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const thumbs = {};
function thumbURL(i, tab) {
  const key = (tab || "base") + i;
  if (thumbs[key]) return thumbs[key];
  const cv = document.createElement("canvas");
  cv.width = 120;
  cv.height = 186;
  const g = cv.getContext("2d");
  g.setTransform(120 / GG.W, 0, 0, 186 / GG.H, 0, 0);
  const prev = paletteName();
  if (tab === "cove") Art.setPalette("cove");
  const level = tab === "cove" ? GG.COVE[i] : GG.LEVELS[i];
  Art.paintCourseStatic(g, level, i, "mini");
  for (const s of level.sd) Art.drawSand(g, s);
  level.g.forEach(function (gator, k) { Art.drawPond(g, gator, 12, 20 + i * 5 + k); });
  for (const w of level.w) Art.drawWall(g, w);
  level.g.forEach(function (gator) { Art.drawGator(g, gator, 12, 0); });
  Art.drawCup(g, level.h[0], level.h[1], 8, 0);
  Art.drawBall(g, level.s[0], level.s[1], 0.4, 0);
  Art.setPalette(prev);
  thumbs[key] = cv.toDataURL("image/png");
  return thumbs[key];
}
function paletteName() { return st && st.course === "cove" ? "cove" : "swamp"; }

function win() {
  hud();
  const earned = GG.stars(st.strokes, st.l.par);
  const i = st.i;
  let gained = 0;
  let improved = false;
  const fin = funnelFor(st.course, i);
  fin.strokesList.push(st.strokes);
  if (window.SunnyAnalytics) {
    SunnyAnalytics.level("complete", levelId(), st.strokes);
    SunnyAnalytics.screen("complete");
    if (!save.hadWin && !Object.keys(save.best).length && st.course !== "cove") {
      save.hadWin = true;
      SunnyAnalytics.firstWin(Math.max(0, performance.now() - (t0 || performance.now())));
    } else save.hadWin = true;
  }
  if (!st.daily) {
    const book = st.course === "cove" ? (save.best2 || (save.best2 = {})) : save.best;
    const before = book[i] == null ? 0 : GG.stars(book[i], st.l.par);
    if (book[i] == null || st.strokes < book[i]) {
      improved = book[i] != null;
      Progress.recordBest(save, st.course, i, st.strokes);
    }
    if (st.course !== "cove") {
      const after = save.best[i] == null ? 0 : GG.stars(save.best[i], st.l.par);
      gained = Math.max(0, after - before);
    }
  } else if (save.dailyDay !== today()) {
    save.streak = save.streakDay === today() - 1 ? (save.streak || 0) + 1 : 1;
    save.streakDay = today();
    save.dailyDay = today();
  }
  let unlockedSkin = "";
  if (gained) {
    const stars = totalStars();
    for (let s = 1; s < SKIN_NEED.length; s++) {
      if (stars >= SKIN_NEED[s] && stars - gained < SKIN_NEED[s]) unlockedSkin = SKIN_NAME[s];
    }
  }
  if (!save.happy && underParSweep()) {
    save.happy = true;
    if (window.Portal && Portal.happytime) Portal.happytime();
  }
  persist();
  let headline = "Sunk it!";
  if (st.strokes === 1) headline = "Hole in one!";
  else if (st.strokes < st.l.par) headline = "Under par!";
  else if (st.strokes === st.l.par) headline = "Right on par!";
  else if (st.strokes === st.l.par + 1) headline = "Nice putt!";
  const listLen = st.course === "cove" ? GG.COVE.length : GG.LEVELS.length;
  const nextCall = st.course === "cove" ? "load(" + (i + 1) + ",{cove:true})" : "load(" + (i + 1) + (st.daily ? ",{daily:true}" : "") + ")";
  const next = i < listLen - 1
    ? '<button class="btn primary" type="button" data-next onclick="' + nextCall + '">Next hole</button>'
    : '<p class="champ">' + (st.course === "cove" ? "Cypress Cove is clear." : "You beat the swamp!") + "</p>";
  ov.className = "complete" + (reduced ? " reduced" : "");
  ov.innerHTML = '<div class="panel rise"><div class="flagmini" aria-hidden="true"></div><p class="holename">Hole ' +
    (i + 1) + " · " + st.l.n + "</p><h2>" + headline + "</h2>" +
    (improved ? '<p class="ribbon">New best</p>' : "") +
    '<div class="bigstars" aria-label="' + earned + ' stars">' + starsHTML(earned) + "</div>" +
    '<p class="result">' + st.strokes + (st.strokes === 1 ? " stroke" : " strokes") + " · par " + st.l.par + "</p>" +
    (unlockedSkin ? '<p class="ribbon">New ball: ' + unlockedSkin + "</p>" : "") +
    next + '<button class="btn" type="button" onclick="menu()">Levels</button></div>';
  ov.style.display = "flex";
  const stars = ov.querySelectorAll(".bigstars .star");
  const notes = [523, 659, 784];
  const nextBtn = ov.querySelector("[data-next]");
  if (nextBtn) nextBtn.disabled = true;
  function finish() {
    for (let s = 0; s < stars.length; s++) stars[s].classList.add("pop");
    if (nextBtn) nextBtn.disabled = false;
    if (gained && !reduced) flyStar(gained); else updateBadge();
  }
  if (reduced) {
    finish();
    for (let s = 0; s < earned && s < 3; s++) tone(notes[s], 0.12, "triangle", 0.08);
    return;
  }
  for (let s = 0; s < stars.length; s++) {
    (function (index) {
      setTimeout(function () {
        stars[index].classList.add("pop");
        if (index < earned) tone(notes[index], 0.14, "triangle", 0.09);
      }, 40 + index * 180);
    })(s);
  }
  if (nextBtn) setTimeout(function () { nextBtn.disabled = false; }, 400);
  if (gained) setTimeout(function () { flyStar(gained); }, 40 + earned * 180);
  else updateBadge();
}
function underParSweep() {
  for (let i = 0; i < GG.LEVELS.length; i++) {
    if (save.best[i] == null || save.best[i] > GG.LEVELS[i].par) return false;
  }
  return true;
}
function flyStar(n) {
  const badge = document.getElementById("starBadge");
  const from = ov.querySelector(".bigstars");
  if (!badge || !from) { updateBadge(); return; }
  const a = from.getBoundingClientRect();
  const b = badge.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "starfly";
  el.textContent = "+" + n;
  document.body.appendChild(el);
  const start = performance.now();
  function frame(now) {
    const k = Math.min(1, (now - start) / 560);
    const e = Juice.E.inCubic(k);
    const x = a.left + (b.left - a.left) * e;
    const y = a.top + (b.top - a.top) * e - Math.sin(k * Math.PI) * 36;
    el.style.transform = "translate(" + x + "px," + y + "px)";
    if (k < 1) requestAnimationFrame(frame);
    else {
      el.remove();
      updateBadge();
      badge.classList.add("punch");
      setTimeout(function () { badge.classList.remove("punch"); }, 220);
    }
  }
  requestAnimationFrame(frame);
}
function showMulligan() {
  if (mulliganUsed || !st || st.done) return;
  mulliganUsed = true;
  if (window.Portal) Portal.gameplayStop();
  if (window.SunnyAnalytics) SunnyAnalytics.screen("mulligan");
  ov.className = "mulligan";
  ov.innerHTML = '<div class="panel"><h2>The gator got it</h2>' +
    '<p class="hint">Take the lie you putted from, or walk back to the tee.</p>' +
    '<div class="split"><button class="btn film" type="button" onclick="grantMulligan()">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg>' +
    "Retry from where you were</button>" +
    '<button class="btn" type="button" onclick="backToTee()">Back to tee</button></div></div>';
  ov.style.display = "flex";
  if (!hintSeen("mulligan")) showTip("mulligan");
}
function grantMulligan() {
  if (!window.Portal) return;
  Portal.ad("rewarded", function (ok) {
    if (!ok || !st) return;
    st.strokes = Math.max(0, st.strokes - 1);
    ov.style.display = "none";
    hud();
    tone(660, 0.1, "triangle", 0.08);
    if (window.Portal) Portal.gameplayStart();
  });
}
function backToTee() {
  if (!st) return;
  st.x = st.l.s[0];
  st.y = st.l.s[1];
  st.vx = 0;
  st.vy = 0;
  ov.style.display = "none";
  hud();
  if (window.Portal) Portal.gameplayStart();
}

function resize() {
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, dprCap));
  const ww = window.innerWidth;
  const wh = window.innerHeight;
  const rect = course.getBoundingClientRect();
  const key = ww + "x" + wh + "@" + dpr + "@" + Math.round(rect.width) + "x" + Math.round(rect.height);
  const bw = Math.max(2, Math.round(ww * dpr));
  const bh = Math.max(2, Math.round(wh * dpr));
  const cw = Math.max(2, Math.round((rect.width || 1) * dpr));
  const ch = Math.max(2, Math.round((rect.height || 1) * dpr));
  if (world.width !== bw || world.height !== bh) {
    world.width = bw;
    world.height = bh;
    const painted = Art.paintWorld(bw, bh);
    worldStatic = painted.canvas;
    scene = painted.scene;
  }
  if (course.width !== cw || course.height !== ch) {
    course.width = cw;
    course.height = ch;
    holeKey = "";
  }
  const mrect = mascot.getBoundingClientRect();
  const mw = Math.max(2, Math.round((mrect.width || 320) * dpr));
  const mh = Math.max(2, Math.round((mrect.height || 150) * dpr));
  if (mascot.width !== mw || mascot.height !== mh) {
    mascot.width = mw;
    mascot.height = mh;
  }
  if (st && key !== layoutKey) rebuildHole();
  layoutKey = key;
}
function rebuildHole() {
  if (!st || course.width < 2) return;
  const key = (st.course || "base") + st.i + (st.daily ? "d" : "") + "@" + course.width + "x" + course.height;
  if (key === holeKey && holeLayer) return;
  const scale = course.width / GG.W;
  const layer = document.createElement("canvas");
  layer.width = course.width;
  layer.height = Math.max(2, Math.round(GG.H * scale));
  const g = layer.getContext("2d");
  g.setTransform(scale, 0, 0, scale, 0, 0);
  decor = Art.paintCourseStatic(g, st.l, st.i, scale < 1.2 ? "mini" : "full");
  holeLayer = layer;
  holeKey = key;
}

function mouthOpen(gator) {
  if (!st || !st.moving) return 0;
  const p = GG.gatorPos(gator, st.t);
  const d = Math.hypot(st.x - p[0], st.y - p[1]);
  const warn = gator[2] + 80;
  const contact = gator[2] + GG.R;
  if (d > warn) return 0;
  return Math.max(0, Math.min(1, (warn - d) / Math.max(8, warn - contact)));
}
function ballLook(now) {
  const opt = { skin: save.skin || 0, k: 0, ang: 0, scale: 1, alpha: 1, jx: ballJitter, jy: 0 };
  if (squash) {
    const age = now - squash.start;
    let k = squash.k;
    if (age < 90) k = squash.k * Juice.E.outCubic(age / 90);
    else if (age < 250) k = squash.k * (1 - Juice.E.outCubic((age - 90) / 160));
    else squash = null;
    if (squash) { opt.k = k; opt.ang = squash.ang; }
  }
  if (drag && st && !st.moving) {
    const dx = drag.x0 - drag.x;
    const dy = drag.y0 - drag.y;
    const m = Math.min(Math.hypot(dx, dy), MAX_DRAG);
    opt.k = Math.min(0.12, (m / MAX_DRAG) * 0.12);
    opt.ang = Math.atan2(-dy, -dx);
  }
  if (popUntil > now) {
    const k = 1 - (popUntil - now) / 240;
    opt.scale = Juice.E.outBack(Math.max(0, Math.min(1, k)), 2.2);
  }
  if (sinkAt) {
    const age = now - sinkAt;
    const k = Math.min(1, age / 260);
    const e = Juice.E.inCubic(k);
    opt.scale = 1 - 0.4 * e;
    opt.alpha = 1 - 0.7 * e;
    flagWave = Math.sin(Math.min(1, age / 500) * Math.PI);
  }
  return opt;
}

function drawWorld(now) {
  worldCtx.setTransform(1, 0, 0, 1, 0, 0);
  if (worldStatic) worldCtx.drawImage(worldStatic, 0, 0, world.width, world.height);
  Art.paintLife(worldCtx, scene, st ? st.t : 0, reduced);
  if (document.body.classList.contains("is-title")) {
    Art.drawMascot(mascotCtx, mascot.width, mascot.height, st ? st.t : 0);
  }
}
function drawCourse(now) {
  if (document.body.classList.contains("is-title") || !st) return;
  const scale = course.width / GG.W;
  const sh = reduced ? { x: 0, y: 0 } : Juice.shake(now, 16);
  let kx = 0, ky = 0;
  if (kick && !reduced) {
    const left = Math.max(0, kick.until - now);
    const u = left / 120;
    kx = kick.x * u;
    ky = kick.y * u;
    if (left <= 0) kick = null;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#5aaa48";
  ctx.fillRect(0, 0, course.width, course.height);
  ctx.setTransform(scale, 0, 0, scale, (sh.x + kx) * scale, (sh.y + ky) * scale);
  if (holeLayer) ctx.drawImage(holeLayer, 0, 0, GG.W, GG.H);
  Art.drawButterflies(ctx, decor, reduced ? 0 : st.t);
  for (const s of st.l.sd) Art.drawSand(ctx, s);
  st.l.g.forEach(function (gator, k) { Art.drawPond(ctx, gator, st.t, 30 + st.i * 8 + k); });
  for (const w of st.l.w) Art.drawWall(ctx, w);
  const hx = st.l.h[0], hy = st.l.h[1];
  Art.drawCup(ctx, hx, hy, st.t, flagWave);
  st.l.g.forEach(function (gator) { Art.drawGator(ctx, gator, st.t, mouthOpen(gator)); });
  Art.drawTrail(ctx, trail, trailStyle());
  if (st.strokes >= Progress.PROGRESS.hintAfterStrokes && !st.moving && !st.done && !drag) {
    ctx.save();
    ctx.setLineDash([2, 7]);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(st.x, st.y);
    ctx.lineTo(st.l.h[0], st.l.h[1]);
    ctx.stroke();
    ctx.restore();
  }
  const look = ballLook(now);
  const speed = Math.hypot(st.vx, st.vy);
  const lift = Math.min(2.4, speed * 0.18);
  if (!st.done && !st.moving && !drag && !sinkAt) Art.drawReady(ctx, st.x, st.y, st.t);
  if (!st.done || sinkAt) Art.drawBall(ctx, st.done ? hx : st.x, st.done ? hy : st.y, rot, st.done ? 0 : lift, look);
  if (coaching && st.i === 0 && !st.daily && st.strokes === 0 && !drag && !st.moving && !st.done) drawHand(now);
  if (drag && !st.moving && !st.done) Art.drawAim(ctx, st.x, st.y, drag.x0 - drag.x, drag.y0 - drag.y, MAX_DRAG, st.t);
  Juice.draw(ctx);
}
function drawHand(now) {
  const loop = 1100;
  const u = reduced ? 0.7 : (now % loop) / loop;
  const pull = reduced ? 52 : (u < 0.72 ? (u / 0.72) * 52 : 52);
  const hy = Math.min(st.y + 22 + pull * 0.55, GG.H - 22);
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.setLineDash([0.1, 8]);
  ctx.beginPath();
  ctx.moveTo(st.x, st.y + 10);
  ctx.lineTo(st.x, hy - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(st.x, hy + 2);
  ctx.lineTo(st.x - 8, hy - 10);
  ctx.lineTo(st.x + 8, hy - 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f4d7b0";
  ctx.beginPath();
  ctx.ellipse(st.x + 14, hy, 11, 13, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e7b98a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(st.x + 8, hy - 16);
  ctx.lineTo(st.x + 8, hy - 4);
  ctx.stroke();
  ctx.restore();
}

function simOnce(now) {
  const px = st.x, py = st.y, pvx = st.vx, pvy = st.vy;
  GG.step(st);
  const e = st.event;
  if (e === "bump") {
    tone(210, 0.035, "square", 0.04);
    const sp = st.bsp || 0;
    const k = Math.max(0.08, Math.min(0.25, sp * 0.03));
    squash = { k: k, ang: Math.atan2(st.bny || 0, st.bnx || 1), start: now };
    if (Juice.canBurst(false)) {
      Juice.emit({
        x: st.x, y: st.y, n: 4, kind: "chip", speed: 90, life: 420, gravity: 520,
        aim: Math.atan2(st.bny || -1, st.bnx || 0), spread: 1.1, lift: -30
      });
    }
    if (sp > GG.MAXP * 0.7) Juice.addTrauma(0.12);
  }
  if (e === "chomp") {
    const contact = splashPoint(px + pvx, py + pvy);
    if (contact && Juice.canBurst(false)) {
      Juice.emit({
        x: contact[0], y: contact[1], n: 26, kind: "drop", speed: 150, life: 560,
        gravity: 700, aim: -Math.PI / 2, spread: 1.5, lift: -20
      });
      Juice.emit({ x: contact[0], y: contact[1], n: 1, kind: "ring", life: 500, gravity: 0, r: 10, grow: 80, color: "#ffffff" });
    }
    tone(120, 0.22, "sawtooth", 0.07, 70);
    noise(0.12, 0.05, 500);
    if (!reduced) hitStop = 60;
    popUntil = now + 240;
    if (!mulliganUsed) chompOffer = now + 600;
    funnelFor(st.course, st.i).chomps++;
    persist();
    hud();
  }
  if (e === "sink") {
    sinkAt = now;
    if (!celebrated) {
      celebrated = true;
      Juice.canBurst(true);
      Juice.emit({ x: st.l.h[0], y: st.l.h[1], n: 72, kind: "confetti", speed: 170, life: 900, gravity: 720, lift: -90 });
      Juice.emit({ x: st.l.h[0], y: st.l.h[1], n: 12, kind: "star", speed: 130, life: 860, gravity: 240, lift: -70 });
      Juice.emit({ x: st.l.h[0], y: st.l.h[1], n: 1, kind: "ring", life: 700, gravity: 0, r: 8, grow: 80, color: "#fff6d0" });
      Juice.emit({ x: st.l.h[0], y: st.l.h[1], n: 1, kind: "ring", life: 900, gravity: 0, r: 4, grow: 100, color: "#ffd56a" });
    }
  }
  if (st.moving) {
    trail.push({ x: st.x, y: st.y });
    if (trail.length > 16) trail.shift();
    const sp = Math.hypot(st.vx, st.vy);
    rot += (sp / GG.R) * 0.35;
  } else if (trail.length) trail.shift();
}
function splashPoint(x, y) {
  let best = null, bestD = 1e9;
  for (const gator of st.l.g) {
    const p = GG.gatorPos(gator, st.t);
    const d = Math.hypot(x - p[0], y - p[1]);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
function advance(ms, now) {
  acc += ms;
  let n = 0;
  while (acc >= STEP && n < 5 && hitStop <= 0) {
    acc -= STEP;
    simOnce(now || performance.now());
    n++;
  }
  if (n >= 5) acc = 0;
}

function frame(now) {
  if (paused) { requestAnimationFrame(frame); return; }
  if (hold) {
    drawWorld(now);
    drawCourse(now);
    requestAnimationFrame(frame);
    return;
  }
  if (!last) { last = now; requestAnimationFrame(frame); return; }
  let dt = Math.min(50, now - last);
  last = now;
  if (dt > 20) slowMs += dt; else slowMs = Math.max(0, slowMs - dt);
  if (slowMs > 2000 && dprCap !== 1) { dprCap = 1; resize(); }
  if (hitStop > 0) {
    hitStop -= dt;
    ballJitter = Math.floor(now / 30) % 2 ? 2 : -2;
  } else {
    ballJitter = 0;
    advance(dt, now);
  }
  Juice.step(dt);
  if (sinkAt && !ov.classList.contains("complete") && now - sinkAt >= 900) win();
  if (chompOffer && now >= chompOffer && ov.style.display !== "flex") {
    chompOffer = 0;
    showMulligan();
  }
  Art.setReduced(reduced);
  drawWorld(now);
  drawCourse(now);
  requestAnimationFrame(frame);
}

function pt(e) {
  const r = course.getBoundingClientRect();
  const t = e.touches ? (e.touches[0] || e.changedTouches[0]) : e;
  return { x: (t.clientX - r.left) * GG.W / r.width, y: (t.clientY - r.top) * GG.H / r.height };
}
function aimingBlocked() {
  return document.body.classList.contains("is-title") || ov.style.display === "flex" || hold;
}
function down(e) {
  markInput();
  if (e.button !== undefined && e.button !== 0) return;
  if (ov.classList.contains("complete") && ov.style.display === "flex") {
    const stars = ov.querySelectorAll(".bigstars .star");
    for (let i = 0; i < stars.length; i++) stars[i].classList.add("pop");
    const nextBtn = ov.querySelector("[data-next]");
    if (nextBtn) nextBtn.disabled = false;
  }
  if (aimingBlocked() || !st || st.moving || st.done || sinkAt) return;
  const p = pt(e);
  drag = { x0: p.x, y0: p.y, x: p.x, y: p.y };
  if (course.setPointerCapture && e.pointerId != null) {
    try { course.setPointerCapture(e.pointerId); } catch (err) {}
  }
  e.preventDefault();
}
function move(e) {
  if (!drag) return;
  const p = pt(e);
  drag.x = p.x;
  drag.y = p.y;
  if (coaching) {
    const next = GG.tutorialShot(drag.x0 - drag.x, drag.y0 - drag.y) ? "release" : "drag";
    if (next !== coachStep) {
      coachStep = next;
      paintCoach();
    }
  }
  e.preventDefault();
}
function up(e) {
  if (!drag) return;
  const dx = drag.x0 - drag.x;
  const dy = drag.y0 - drag.y;
  drag = null;
  let sdx = dx, sdy = dy;
  if (coaching) {
    const assist = GG.tutorialShot(dx, dy);
    if (!assist) {
      coachStep = "drag";
      showCoach();
      return;
    }
    sdx = assist[0];
    sdy = assist[1];
    completeCoach();
  }
  if (GG.shoot(st, sdx, sdy)) {
    hideTip();
    save.taught = true;
    persist();
    const m = Math.hypot(dx, dy) || 1;
    if (!reduced) kick = { x: (dx / m) * 3, y: (dy / m) * 3, until: performance.now() + 120 };
    tone(190, 0.07, "triangle", 0.08);
    noise(0.05, 0.06, 420);
    hud();
  }
}

function t(key) { return (STR && STR[key]) || ""; }
function applyStrings() {
  const help = document.getElementById("help");
  if (help && t("help.label")) help.setAttribute("aria-label", t("help.label"));
  const holdBtn = document.getElementById("hold");
  if (holdBtn && t("pause.label")) holdBtn.setAttribute("aria-label", t("pause.label"));
  const pairs = [["pauseTitle", "pause.title"], ["howDrag", "howto.drag"], ["howSand", "howto.sand"], ["howGator", "howto.gator"], ["resume", "pause.resume"]];
  for (let i = 0; i < pairs.length; i++) {
    const el = document.getElementById(pairs[i][0]);
    if (el && t(pairs[i][1])) el.textContent = t(pairs[i][1]);
  }
  if (coaching) paintCoach();
}
function tutBag() {
  if (!save.tut || typeof save.tut !== "object") save.tut = {};
  return save.tut;
}
function hintSeen(key) { return !!(save.tut && save.tut[key]); }
function shouldCoach() {
  if (save.tut && save.tut.seen) return false;
  if (save.taught) return false;
  if (save.best && Object.keys(save.best).length) return false;
  return true;
}
function paintCoach() {
  const box = document.getElementById("coach");
  if (!box) return;
  box.dataset.step = coachStep;
  const key = coachStep === "release" ? "tut.release" : "tut.drag";
  const line = document.getElementById("coachLine");
  const skip = document.getElementById("coachSkip");
  if (line && t(key)) line.textContent = t(key);
  if (skip && t("tut.skip")) skip.textContent = t("tut.skip");
}
function showCoach() {
  const go = function () {
    paintCoach();
    const box = document.getElementById("coach");
    if (box) box.hidden = false;
  };
  if (t("tut.drag")) go();
  else stringsReady.then(go);
}
function hideCoach() {
  const box = document.getElementById("coach");
  if (box) box.hidden = true;
}
function beginCoach() {
  coaching = true;
  coachStep = "drag";
  hideTip();
  showCoach();
}
function finishCoach(kind) {
  coaching = false;
  coachStep = "drag";
  tutBag().seen = 1;
  persist();
  hideCoach();
  if (window.SunnyAnalytics) SunnyAnalytics.design(kind === "skip" ? "tutorial:skip" : "tutorial:complete");
}
function completeCoach() { finishCoach("complete"); }
function skipCoach() {
  drag = null;
  finishCoach("skip");
  maybeHint();
}
function showTip(key) {
  const paint = function () {
    const text = t("hint." + key);
    if (!text) return;
    tutBag()[key] = 1;
    persist();
    const line = document.getElementById("tipLine");
    const el = document.getElementById("tip");
    if (!line || !el) return;
    line.textContent = text;
    el.hidden = false;
  };
  if (t("hint." + key)) paint();
  else stringsReady.then(paint);
}
function hideTip() {
  const el = document.getElementById("tip");
  if (el) el.hidden = true;
}
function maybeHint() {
  if (!st || coaching || document.body.classList.contains("is-title")) return;
  const level = st.l;
  let key = "";
  if (level.w && level.w.length && !hintSeen("wall")) key = "wall";
  else if (level.sd && level.sd.length && !hintSeen("sand")) key = "sand";
  else if (level.g && level.g.some(function (g) { return g[5]; }) && !hintSeen("patrol")) key = "patrol";
  else if (level.g && level.g.length && !hintSeen("gator")) key = "gator";
  if (key) showTip(key);
  else hideTip();
}
function openPause() {
  if (document.body.classList.contains("is-title")) return;
  if (ov.style.display === "flex") return;
  hold = true;
  applyStrings();
  const box = document.getElementById("pause");
  if (box) box.hidden = false;
}
function closePause() {
  hold = false;
  last = 0;
  const box = document.getElementById("pause");
  if (box) box.hidden = true;
}
function replayLesson() {
  closePause();
  if (st && st.strokes > 0 && !st.done) noteQuit();
  coaching = true;
  coachStep = "drag";
  const onTitle = document.body.classList.contains("is-title");
  if (onTitle) {
    markInput();
    document.body.classList.remove("is-title");
    if (window.Portal) Portal.gameplayStart();
    if (window.SunnyAnalytics) SunnyAnalytics.screen("play");
  }
  load(0);
}

course.addEventListener("pointerdown", down);
window.addEventListener("pointermove", move);
window.addEventListener("pointerup", up);
window.addEventListener("pointercancel", up);
course.addEventListener("contextmenu", function (e) { e.preventDefault(); });
document.addEventListener("visibilitychange", function () {
  paused = document.hidden;
  last = 0;
});

document.getElementById("retry").onclick = function () {
  noteQuit();
  load(st.i, st && st.daily ? { daily: true } : (st && st.course === "cove" ? { cove: true } : null));
};
document.getElementById("menu").onclick = function () { menu(); };
document.getElementById("play").onclick = function () { startGame(); };
document.getElementById("help").onclick = function () { replayLesson(); };
document.getElementById("hold").onclick = function () { openPause(); };
document.getElementById("resume").onclick = function () { closePause(); };
document.getElementById("coachSkip").onclick = function () { skipCoach(); };
document.getElementById("tip").onclick = function () { hideTip(); };
document.getElementById("openLevels").onclick = function () { menu(); };
document.getElementById("daily").onclick = function () { playDaily(); };
document.getElementById("snd").onclick = function () {
  sound = !sound;
  save.snd = sound;
  persist();
  paintSound();
  if (sound) tone(660, 0.05, "sine", 0.06);
};
document.getElementById("gear").onclick = function () {
  const box = document.getElementById("settings");
  box.hidden = !box.hidden;
  if (!box.hidden && window.SunnyAnalytics) SunnyAnalytics.screen("settings");
};
const statsOpt = document.getElementById("statsOpt");
if (statsOpt) {
  statsOpt.checked = save.statsOff !== true;
  if (window.SunnyAnalytics) SunnyAnalytics.setOptOut(save.statsOff === true);
  statsOpt.onchange = function (e) {
    save.statsOff = !e.target.checked;
    persist();
    if (window.SunnyAnalytics) SunnyAnalytics.setOptOut(save.statsOff === true);
  };
}
function openShop() {
  if (!window.SunnyStore || !SunnyStore.available()) return;
  if (window.SunnyAnalytics) SunnyAnalytics.screen("shop");
  const rows = SunnyStore.list();
  let html = '<div class="panel shop"><div class="panelhead"><h2>Shop</h2><button class="btn tiny" type="button" onclick="closeShop()">Back</button></div>';
  html += '<p class="hint">Optional, one-time purchases. The swamp course and star rewards stay free.</p>';
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    html += '<div class="shoprow"><div><b>' + r.title + '</b><p>' + r.blurb + '</p></div><div>';
    if (r.owned) html += '<span class="owned">Owned</span>';
    else html += '<button class="btn" type="button" onclick="buyPack(\'' + r.id + '\')">' + (r.price || "Buy") + "</button>";
    html += "</div></div>";
  }
  html += '<div data-store-backend="code" class="codebox"><label>Have a code? <input id="codeInput" autocomplete="off"></label> <button class="btn tiny" type="button" onclick="redeemCode()">Redeem</button><p id="codeMsg"></p></div>';
  html += '<p data-store-backend="storekit"><button class="btn tiny" type="button" onclick="SunnyStore.restore().then(function(){openShop()})">Restore purchases</button></p>';
  html += '<p class="fine" data-store-backend="storekit">Purchases are handled by Apple. Refunds go through reportaproblem.apple.com.</p></div>';
  ov.className = "levels";
  ov.innerHTML = html;
  ov.style.display = "flex";
  document.body.classList.remove("is-title");
  SunnyStore.applyVisibility(ov);
}
function closeShop() { showTitle(); }
function buyPack(id) {
  SunnyStore.buy(id).then(function (r) {
    if (r && r.url) window.open(r.url, "_blank", "noopener");
    else if (r && r.status === "external") {
      const msg = document.getElementById("codeMsg");
      if (msg) msg.textContent = "The store page is not set up yet.";
    }
  });
}
function redeemCode() {
  const input = document.getElementById("codeInput");
  const msg = document.getElementById("codeMsg");
  SunnyStore.redeem(input ? input.value : "").then(function (r) {
    if (!msg) return;
    msg.textContent = r && r.ok ? "Unlocked." : "That code did not work.";
    if (r && r.ok) openShop();
  });
}
function initStore() {
  if (!window.SunnyStore || !window.SUNNY_CATALOG) return;
  const onPortal = !!(window.Portal && (Portal.noShop || Portal.enabled));
  SunnyStore.init({
    gameId: "gator",
    catalog: window.SUNNY_CATALOG,
    enableWeb: !onPortal,
    buyUrls: {},
    onGrant: null
  }).then(function () { SunnyStore.applyVisibility(document); paintStreak(); });
  SunnyStore.on(function () { SunnyStore.applyVisibility(document); paintStreak(); });
}
document.getElementById("openShop").onclick = function () { openShop(); };
document.getElementById("reduceMotion").checked = reduced;
document.getElementById("reduceMotion").onchange = function (e) {
  save.reduceMotion = e.target.checked;
  persist();
  applyMotion();
};
paintSound();
paintStreak();
applyMotion();
updateBadge();
initStore();
const trailPick = document.getElementById("trailPick");
if (trailPick) {
  trailPick.value = String(save.trail || 0);
  trailPick.onchange = function (e) {
    const v = +e.target.value || 0;
    if (v > 0 && !ownsPack(IDS.balls)) { e.target.value = "0"; return; }
    save.trail = v;
    persist();
  };
}

window.GGTest = {
  get st() { return st; },
  load: load,
  shoot: function (dx, dy) { return GG.shoot(st, dx, dy); },
  advance: function (ms) { advance(ms, performance.now()); },
  get reduced() { return reduced; }
};

function boot() {
  const q = +(location.hash.replace(/^#/, "") || 0);
  load(q ? q - 1 : 0);
  if (q) {
    document.body.classList.remove("is-title");
    drag = { x0: st.x, y0: st.y, x: st.x + 25, y: st.y + 60 };
  } else {
    document.body.classList.add("is-title");
  }
  resize();
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(document.getElementById("stage"));
  requestAnimationFrame(frame);
}
boot();
