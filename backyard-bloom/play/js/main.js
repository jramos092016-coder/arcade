/**
 * Backyard Bloom
 * A cozy Florida idle garden by Sunny Side Studios (MOA RAMOS INC).
 * Original game. No accounts, no network calls, no real-money shop.
 */

import {
  ACHIEVEMENTS,
  BASKET,
  DECOR,
  HELPERS,
  PLANTS,
  PLANTS_BY_ID,
  PLANT_IDS,
  PLOT_COSTS,
  helperUpgradeCost,
  pendingAchievements,
} from "./data.js";
import { LANAI_DECOR, ORCHID_BY_ID, ORCHID_PACK, PACK_IDS, catalogPlants, isBonusPlant } from "./content.js";
import { PROGRESSION } from "./progression.js";
import {
  canStartSeason,
  heirloomCount,
  isHeirloom,
  nextGoal,
  pendingMilestones,
  plantUnlockPrice,
  seasonGrowthMultiplier,
} from "./progression.js";
import {
  MIN_AWAY_SECONDS,
  dayLabel,
  formatCoins,
  growthPerSecond,
  harvestPayout,
  isNightPhase,
  masteryStars,
  phaseFromGameTime,
  purchase,
  waterDuration,
} from "./economy.js";
import {
  VISITORS,
  countArrivals,
  describeAway,
  simulateOffline,
  visitorActive,
  visitorEvery,
} from "./offline.js";
import { createAudio } from "./audio.js";
import { createRenderer } from "./render.js";
import { createSdk, effectiveMuted } from "./sdk.js";
import { SunnyAnalytics } from "./sunny-analytics.js";
import strings from "../strings-en.json" with { type: "json" };
import {
  TUTORIAL_KEY,
  allowsTap,
  openingStep,
  readTutorialFlag,
  reduceTutorial,
  targetIndex,
  tutorialLineKey,
  writeTutorialFlag,
} from "./tutorial.js";
import { dayKey, takeDailyGift } from "./progression.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const record = params.has("record");
const cgpreview = params.has("cgpreview");
const cgcover = params.has("cgcover");
const preview = Boolean(shot || record || cgpreview || cgcover || params.has("debug"));
const SAVE_KEY = preview ? "backyard-bloom-v1-preview" : "backyard-bloom-v1";

const canvas = document.getElementById("garden");
const app = document.getElementById("app");
const renderer = createRenderer(canvas);
const audio = createAudio();
const sdk = createSdk();

const els = {
  coins: document.getElementById("coin-amt"),
  coinPill: document.getElementById("coin-pill"),
  clock: document.getElementById("clock"),
  weather: document.getElementById("weather"),
  mute: document.getElementById("mute"),
  titleMute: document.getElementById("title-mute"),
  muteIcon: document.getElementById("mute-icon"),
  detail: document.getElementById("detail"),
  bar: document.getElementById("detail-bar"),
  seeds: document.getElementById("seeds"),
  harvest: document.getElementById("harvest-ready"),
  water: document.getElementById("water-all"),
  coach: document.getElementById("coach"),
  coachText: document.getElementById("coach-text"),
  modal: document.getElementById("modal"),
  modalTitle: document.getElementById("modal-title"),
  modalBody: document.getElementById("modal-body"),
  modalClose: document.getElementById("modal-close"),
  toast: document.getElementById("toast"),
  boost: document.getElementById("boost"),
};

const runtime = {
  mode: "title",
  tutorial: null,
  time: 0,
  timeScale: record ? 5 : 1,
  freezeGrowth: Boolean(shot),
  particles: [],
  selected: null,
  pendingReplace: null,
  gecko: { x: 80, y: 200, visible: false },
  geckoTarget: null,
  geckoTimer: 1,
  geckoIndex: 0,
  humTimer: 8,
  humIndex: 0,
  rainAmount: 0,
  rainbow: 0,
  wasRain: false,
  forceRainUntil: 0,
  chirp: 4,
  saveIn: 2,
  boostUntil: 0,
  reduce: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  burstOnce: shot === "harvest",
};

let state = loadState();
let toastTimer = 0;
let shopPaint = null;

function freshState() {
  return {
    v: 1,
    coins: 20,
    gameTime: 48,
    lastWall: Date.now(),
    unlockedPlots: 4,
    plots: Array.from({ length: 4 }, () => ({ plantId: null, growth: 0, waterSeconds: 0 })),
    unlockedPlants: { basil: true },
    selectedSeed: "basil",
    decor: { flamingo: false, hammock: false, birdbath: false, torches: false },
    helpers: { gecko: 0, butterfly: 0, hummingbird: 0 },
    basket: false,
    tutorialStep: 0,
    mintGift: true,
    giftSeen: false,
    season: 0,
    milestones: {},
    lastGiftDay: "",
    settings: { muted: false, analyticsOptOut: false },
    achievements: {},
    stats: {
      planted: 0,
      harvested: 0,
      earned: 0,
      spent: 0,
      harvests: {},
      nightHarvests: 0,
      rainHarvests: 0,
      awayVisits: 0,
      playSeconds: 0,
      visitors: { heron: 0, iguana: 0, manatee: 0 },
      firstWinMs: 0,
    },
  };
}

function loadState() {
  if (preview) return freshState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshState();
    return normalize(JSON.parse(raw));
  } catch (err) {
    return freshState();
  }
}

function normalize(raw) {
  const base = freshState();
  if (!raw || typeof raw !== "object") return base;
  const next = base;
  next.coins = Math.max(0, Math.floor(Number(raw.coins) || 0));
  next.gameTime = Math.max(0, Number(raw.gameTime) || 0);
  next.lastWall = Number(raw.lastWall) || Date.now();
  next.basket = !!raw.basket;
  next.tutorialStep = Math.max(0, Math.min(4, Math.floor(Number(raw.tutorialStep) || 0)));
  next.mintGift = raw.mintGift === true;
  next.giftSeen = raw.giftSeen !== false;
  next.season = Math.max(0, Math.floor(Number(raw.season) || 0));
  next.milestones = { ...(raw.milestones || {}) };
  next.lastGiftDay = typeof raw.lastGiftDay === "string" ? raw.lastGiftDay : "";
  next.settings.analyticsOptOut = !!raw.settings?.analyticsOptOut;
  next.settings.muted = !!raw.settings?.muted;
  next.decor = {
    flamingo: !!raw.decor?.flamingo,
    hammock: !!raw.decor?.hammock,
    birdbath: !!raw.decor?.birdbath,
    torches: !!raw.decor?.torches,
  };
  next.helpers = {
    gecko: clampLevel(raw.helpers?.gecko),
    butterfly: clampLevel(raw.helpers?.butterfly),
    hummingbird: clampLevel(raw.helpers?.hummingbird),
  };
  next.unlockedPlants = { basil: true };
  if (raw.unlockedPlants) {
    for (const id of Object.keys(raw.unlockedPlants)) {
      if ((PLANTS_BY_ID[id] || ORCHID_BY_ID[id]) && raw.unlockedPlants[id]) next.unlockedPlants[id] = true;
    }
  }
  next.selectedSeed = next.unlockedPlants[raw.selectedSeed] ? raw.selectedSeed : "basil";
  next.achievements = {};
  if (raw.achievements) {
    for (const id of Object.keys(raw.achievements)) {
      if (raw.achievements[id]) next.achievements[id] = true;
    }
  }
  next.stats = {
    ...base.stats,
    ...(raw.stats || {}),
    harvests: { ...(raw.stats?.harvests || {}) },
    visitors: { ...base.stats.visitors, ...(raw.stats?.visitors || {}) },
  };
  next.stats.planted = Math.max(0, Math.floor(Number(next.stats.planted) || 0));
  next.stats.harvested = Math.max(0, Math.floor(Number(next.stats.harvested) || 0));
  next.stats.earned = Math.max(0, Math.floor(Number(next.stats.earned) || 0));
  const plots = Array.isArray(raw.plots)
    ? raw.plots.map((p) => ({
        plantId: p && plantRecord(p.plantId) ? p.plantId : null,
        growth: Math.max(0, Math.min(1, Number(p?.growth) || 0)),
        waterSeconds: Math.max(0, Number(p?.waterSeconds) || 0),
      }))
    : [];
  next.unlockedPlots = Math.max(4, Math.min(20, Math.floor(Number(raw.unlockedPlots) || plots.length || 4)));
  while (plots.length < next.unlockedPlots) plots.push({ plantId: null, growth: 0, waterSeconds: 0 });
  next.plots = plots.slice(0, next.unlockedPlots);
  return next;
}

function clampLevel(n) {
  return Math.max(0, Math.min(3, Math.floor(Number(n) || 0)));
}

function save() {
  state.lastWall = state.lastWall || Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (err) {
    /* Private mode can refuse storage. The garden still plays. */
  }
}

function offlineInput(now) {
  return {
    nowMs: now,
    lastMs: state.lastWall,
    gameTime: state.gameTime,
    hammock: state.decor.hammock,
    gecko: state.helpers.gecko > 0,
    basket: state.basket,
    torches: state.decor.torches,
    flamingo: state.decor.flamingo,
    hummingbirdLevel: state.helpers.hummingbird,
    butterflyLevel: state.helpers.butterfly,
    birdBath: state.decor.birdbath,
    plots: state.plots,
    plantsById: PLANTS_BY_ID,
    allowVisitorGifts: state.stats.planted >= 1,
  };
}

function applyAway(result) {
  state.coins += result.coins;
  state.stats.earned += result.coins;
  state.gameTime = result.gameTime;
  state.plots = result.plots.map((p) => ({ ...p }));
  state.unlockedPlots = state.plots.length;
  for (const [id, n] of Object.entries(result.harvestsByPlant)) {
    state.stats.harvests[id] = (state.stats.harvests[id] || 0) + n;
    state.stats.harvested += n;
  }
  for (const kind of ["heron", "iguana", "manatee"]) {
    state.stats.visitors[kind] += result.visits[kind] || 0;
  }
  if (result.rawElapsed >= MIN_AWAY_SECONDS) state.stats.awayVisits += 1;
  state.lastWall = Date.now();
  grantAchievements(false);
}

function payoutMods(extra = {}) {
  const phase = phaseFromGameTime(state.gameTime);
  return {
    raining: isRaining(),
    isNight: isNightPhase(phase),
    torches: state.decor.torches,
    butterflyLevel: state.helpers.butterfly,
    birdBath: state.decor.birdbath,
    hummingbirdLevel: state.helpers.hummingbird,
    flamingo: state.decor.flamingo,
    boost: Date.now() < runtime.boostUntil,
    extraMult: seasonGrowthMultiplier(state.season, state.stats.earned),
    ...extra,
  };
}

function plantRecord(id) {
  return PLANTS_BY_ID[id] || ORCHID_BY_ID[id] || null;
}

function packs() {
  const store = window.SunnyStore;
  if (!store || typeof store.owns !== "function") return { orchids: false, lanai: false, supporter: false };
  return {
    orchids: store.owns(PACK_IDS.orchids),
    lanai: store.owns(PACK_IDS.lanai),
    supporter: store.owns(PACK_IDS.supporter),
  };
}

function syncPacks() {
  const owned = packs();
  document.body.classList.toggle("supporter-can", owned.supporter);
  for (const plant of ORCHID_PACK) {
    if (owned.orchids) state.unlockedPlants[plant.id] = true;
    else delete state.unlockedPlants[plant.id];
  }
  if (!owned.orchids) {
    for (const plot of state.plots) {
      if (isBonusPlant(plot.plantId)) plot.plantId = null;
    }
  }
  if (state.selectedSeed && isBonusPlant(state.selectedSeed) && !owned.orchids) state.selectedSeed = "basil";
  renderSeeds();
}

function noteMilestones() {
  const fresh = pendingMilestones(state, PLANT_IDS);
  if (!fresh.length) return;
  for (const item of fresh) state.milestones[item.id] = true;
  toast(`${fresh[0].guest} stopped by to see the yard.`);
}

function logPlantUnlock(id) {
  if (isBonusPlant(id)) return;
  try {
    const key = preview ? "backyard-bloom-funnel-v1-preview" : "backyard-bloom-funnel-v1";
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    if (!data[id]) {
      data[id] = { at: Date.now(), playSeconds: Math.floor(state.stats.playSeconds || 0) };
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch (err) {
    /* Funnel notes are optional. */
  }
}

function showGift() {
  const mint = PLANTS_BY_ID.mint;
  const price = plantUnlockPrice(mint, true);
  openModal("Neighbor's seed packet", (body) => {
    const copy = document.createElement("p");
    copy.textContent = `A neighbor left mint seeds on the step. Mint is half price, ${formatCoins(price)} coins, just for this yard. The rest of the garden costs the same as always.`;
    body.append(copy);
  }, "Thanks");
}

function isRaining() {
  if (runtime.forceRainUntil && performance.now() < runtime.forceRainUntil) return true;
  const cycle = 96;
  const m = ((state.gameTime % cycle) + cycle) % cycle;
  return m >= 70 && m < 88;
}

function placeToast() {
  /* Keep the toast just above the dock, whatever height the dock has on this screen. */
  const dock = document.getElementById("dock");
  const app = els.toast.offsetParent || document.getElementById("app");
  if (!dock || !app || window.matchMedia("(min-width: 980px) and (min-height: 560px)").matches) { els.toast.style.bottom = ""; return; }
  const gap = app.getBoundingClientRect().bottom - dock.getBoundingClientRect().top;
  if (gap > 0) els.toast.style.bottom = Math.round(gap + 10) + "px";
}
function toast(msg) {
  els.toast.textContent = msg;
  placeToast();
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2400);
}

function refreshCoins(pop) {
  els.coins.textContent = formatCoins(state.coins);
  if (pop) {
    els.coins.classList.remove("pop");
    void els.coins.offsetWidth;
    els.coins.classList.add("pop");
  }
}

function refreshHud() {
  const phase = phaseFromGameTime(state.gameTime);
  const night = isNightPhase(phase);
  els.clock.textContent = dayLabel(phase);
  els.clock.classList.toggle("night", night);
  const wide = window.innerWidth > 700;
  const nightSky = isNightPhase(phase);
  els.weather.textContent = isRaining()
    ? (wide ? "Sun shower" : "Shower")
    : nightSky
      ? (wide ? "Starry" : "Stars")
      : (wide ? "Clear skies" : "Fair");
  refreshCoins(false);
  const ripe = state.plots.filter((p) => p.plantId && p.growth >= 1).length;
  if (ripe > 0) {
    els.harvest.hidden = false;
    els.harvest.textContent = ripe === 1 ? "Harvest 1 bloom" : `Harvest ${ripe} blooms`;
  } else {
    els.harvest.hidden = true;
  }
  updateDetail();
  paintNextGoal();
  updateCoach();
  paintMute();
  if (shopPaint) shopPaint();
}

function updateDetail() {
  const i = runtime.selected;
  const plot = i == null ? null : state.plots[i];
  if (!plot || !plot.plantId) {
    els.detail.textContent = "Tap a bed to plant, water, or pick.";
    els.bar.style.width = "0%";
    return;
  }
  const plant = plantRecord(plot.plantId);
  const pct = Math.floor(plot.growth * 100);
  let status = "Thirsty";
  if (plot.growth >= 1) status = "Ready to pick";
  else if (plot.waterSeconds > 0 || isRaining()) status = "Watered";
  els.detail.textContent = `${plant.name} · ${status} · ${pct}%`;
  els.bar.style.width = `${Math.min(100, pct)}%`;
}

function paintNextGoal() {
  const goal = nextGoal(state, {
    plants: PLANTS,
    helpers: HELPERS,
    plotCosts: PLOT_COSTS,
    helperCost: helperUpgradeCost,
    freeIds: PLANT_IDS,
  });
  const node = document.getElementById("next-goal");
  if (!node) return;
  node.textContent = goal ? `Next: ${shortName(goal.name)} · ${formatCoins(goal.cost)}` : "The yard is fully open";
}

function updateCoach() {
  els.coach.classList.add("hidden");
}

function t(key) {
  return strings[key] || key;
}

function loadTutorial() {
  try {
    return readTutorialFlag(localStorage.getItem(TUTORIAL_KEY));
  } catch (err) {
    return readTutorialFlag(null);
  }
}

function saveTutorial(flag) {
  try {
    localStorage.setItem(TUTORIAL_KEY, writeTutorialFlag(flag));
  } catch (err) {
    /* The lesson can still finish this visit. */
  }
}

let tutorialFlag = loadTutorial();

function guiding() {
  return runtime.tutorial && runtime.tutorial !== "done";
}

function paintTutorial() {
  const root = document.getElementById("tutorial");
  const dock = document.getElementById("dock");
  if (!root) return;
  const modalOpen = !els.modal.classList.contains("hidden");
  if (!guiding() || runtime.mode !== "play" || modalOpen) {
    root.hidden = true;
    dock?.classList.remove("tutorial-lock");
    return;
  }
  root.hidden = false;
  dock?.classList.add("tutorial-lock");
  const target = targetIndex(runtime.tutorial, state.plots);
  const plot = target >= 0 ? state.plots[target] : null;
  const text = document.getElementById("tutorial-text");
  const skip = document.getElementById("tutorial-skip");
  if (text) text.textContent = t(tutorialLineKey(runtime.tutorial, plot));
  if (skip) skip.textContent = t("tutorial.skip");
  const finger = document.getElementById("tutorial-finger");
  const layout = renderer.layout();
  const spot = layout?.plots?.[target];
  const canvasRect = canvas.getBoundingClientRect();
  const waiting = tutorialLineKey(runtime.tutorial, plot) === "tutorial.watch";
  if (!finger || !spot || !text) return;
  const x = canvasRect.left + spot.x;
  const y = canvasRect.top + spot.y - 8;
  finger.hidden = waiting;
  finger.style.left = `${x}px`;
  finger.style.top = `${y}px`;
  const textLeft = Math.min(window.innerWidth - 150, Math.max(12, x - 70));
  text.style.left = `${textLeft}px`;
  text.style.top = `${Math.max(58, y - 52)}px`;
}

function finishTutorial(kind) {
  if (!guiding()) return;
  runtime.tutorial = "done";
  tutorialFlag.done = true;
  saveTutorial(tutorialFlag);
  paintTutorial();
  SunnyAnalytics.design(kind === "skip" ? "tutorial:skip" : "tutorial:complete");
  if (kind === "complete") showHint("hint.shop");
}

function startTutorial() {
  runtime.tutorial = openingStep(state.plots);
  state.selectedSeed = "basil";
  renderSeeds();
  paintTutorial();
}

function showHint(key) {
  if (guiding()) return;
  if (tutorialFlag.hints[key]) return;
  tutorialFlag.hints[key] = true;
  saveTutorial(tutorialFlag);
  const hint = document.getElementById("hint");
  if (!hint) return;
  hint.textContent = t(key);
  hint.hidden = false;
  clearTimeout(showHint.timer);
  showHint.timer = setTimeout(() => {
    hint.hidden = true;
  }, 4200);
}

function noteContextualHints() {
  if (guiding() || preview) return;
  const growing = state.plots.filter((plot) => plot.plantId && plot.growth < 1).length;
  const ripe = state.plots.filter((plot) => plot.plantId && plot.growth >= 1).length;
  if (growing >= 2) showHint("hint.waterAll");
  if (ripe >= 2) showHint("hint.harvestAll");
  if (isRaining()) showHint("hint.rain");
  if (isNightPhase(phaseFromGameTime(state.gameTime))) showHint("hint.night");
  if (state.unlockedPlants.mint) showHint("hint.replant");
  if (canStartSeason(state)) showHint("hint.season");
}

function audioMuted() {
  return effectiveMuted(state.settings.muted, sdk.hostMuted);
}

function applyAudio() {
  audio.setMuted(audioMuted());
  paintMute();
}

function paintMute() {
  const muted = audioMuted();
  els.mute.setAttribute("aria-pressed", muted ? "true" : "false");
  els.mute.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
  els.titleMute.textContent = muted ? "Sound off" : "Sound on";
  els.muteIcon.innerHTML = muted
    ? '<path d="M3 7h3l4-3v10L6 11H3z" fill="#1c3b2e"/><path d="M12 7l4 4m0-4l-4 4" stroke="#1c3b2e" stroke-width="1.6"/>'
    : '<path d="M3 7h3l4-3v10L6 11H3z" fill="#1c3b2e"/><path d="M12 6c1.6 1.2 1.6 4.8 0 6" fill="none" stroke="#1c3b2e" stroke-width="1.4" stroke-linecap="round"/>';
}

function renderSeeds() {
  els.seeds.replaceChildren();
  for (const plant of catalogPlants(packs().orchids)) {
    if (!state.unlockedPlants[plant.id]) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "seed" + (state.selectedSeed === plant.id ? " selected" : "");
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", state.selectedSeed === plant.id ? "true" : "false");
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = plant.bloom || plant.fruit || plant.leaf;
    const name = document.createElement("span");
    name.textContent = shortName(plant.name);
    button.append(swatch, name);
    button.addEventListener("click", () => {
      state.selectedSeed = plant.id;
      runtime.pendingReplace = null;
      audio.click();
      renderSeeds();
      save();
    });
    els.seeds.append(button);
  }
}

function shortName(name) {
  return name.replace("Sweet ", "").replace("Canal ", "").replace("Moth ", "").replace("Royal ", "").replace("Star ", "");
}

function trySpend(cost) {
  const result = purchase(state.coins, cost);
  if (!result.ok) {
    toast("A few more harvests will cover it.");
    audio.click();
    return false;
  }
  state.coins = result.coins;
  state.stats.spent += cost;
  refreshCoins(true);
  audio.unlock();
  return true;
}

function plotPoint(i) {
  const layout = renderer.layout();
  const plot = layout?.plots?.[i];
  if (!plot) return { x: 120, y: 180 };
  return { x: plot.x, y: plot.y - 28 };
}

function pushParticle(p) {
  runtime.particles.push(p);
  if (runtime.particles.length > 220) runtime.particles.splice(0, runtime.particles.length - 220);
}

function burstHarvest(i, amount, color) {
  const p = plotPoint(i);
  for (let k = 0; k < 7; k++) {
    pushParticle({
      type: "coin",
      x: p.x,
      y: p.y,
      vx: -50 + Math.random() * 100,
      vy: -110 - Math.random() * 40,
      g: 260,
      life: 0.85,
      max: 0.85,
    });
  }
  for (let k = 0; k < 8; k++) {
    pushParticle({
      type: "petal",
      x: p.x,
      y: p.y,
      vx: -60 + Math.random() * 120,
      vy: -50 - Math.random() * 40,
      g: 50,
      life: 0.75,
      max: 0.75,
      color,
      rot: Math.random() * 3,
    });
  }
  pushParticle({
    type: "text",
    x: p.x,
    y: p.y - 10,
    vx: 0,
    vy: -26,
    g: 0,
    life: 1,
    max: 1,
    text: `+${formatCoins(amount)}`,
  });
}

function splash(i) {
  const p = plotPoint(i);
  for (let k = 0; k < 5; k++) {
    pushParticle({
      type: "drop",
      x: p.x,
      y: p.y + 10,
      vx: -30 + Math.random() * 60,
      vy: -70 - Math.random() * 20,
      g: 180,
      life: 0.45,
      max: 0.45,
    });
  }
}

function plantAt(i, id) {
  const plot = state.plots[i];
  const plant = plantRecord(id);
  if (!plot || !plant || !state.unlockedPlants[id]) return;
  if (plot.plantId && plot.plantId !== id) {
    if (plot.growth >= 1) harvestAt(i, true);
    else SunnyAnalytics.level("fail", plot.plantId);
  }
  runtime.pendingReplace = null;
  if (plot.plantId === id) {
    waterPlot(i, false);
    return;
  }
  state.plots[i] = { plantId: id, growth: 0, waterSeconds: 0 };
  state.stats.planted += 1;
  if (state.tutorialStep === 0) state.tutorialStep = 1;
  noteTutorial("planted");
  SunnyAnalytics.level("start", id);
  audio.plant();
  grantAchievements(true);
  save();
}

function waterPlot(i, silent) {
  const plot = state.plots[i];
  if (!plot?.plantId || plot.growth >= 1) return false;
  const plant = plantRecord(plot.plantId);
  plot.waterSeconds = waterDuration(plant.growSeconds);
  if (!silent) {
    splash(i);
    audio.water();
    if (state.tutorialStep === 1) state.tutorialStep = 2;
    noteTutorial("watered");
  }
  return true;
}

function waterAll() {
  if (guiding()) return;
  let n = 0;
  state.plots.forEach((plot, i) => {
    if (plot.plantId && plot.growth < 1) {
      if (waterPlot(i, true)) n += 1;
    }
  });
  if (n > 0) {
    audio.water();
    toast(n === 1 ? "One bed watered." : `Watered ${n} beds.`);
    if (state.tutorialStep === 1) state.tutorialStep = 2;
  } else {
    toast("Nothing needs water right now.");
  }
}

function harvestAt(i, quiet) {
  const plot = state.plots[i];
  if (!plot?.plantId || plot.growth < 1) return false;
  const plant = plantRecord(plot.plantId);
  const mods = payoutMods();
  const amount = harvestPayout(plant.sell, mods);
  state.coins += amount;
  state.stats.earned += amount;
  state.stats.harvested += 1;
  state.stats.harvests[plant.id] = (state.stats.harvests[plant.id] || 0) + 1;
  if (mods.isNight) state.stats.nightHarvests += 1;
  if (mods.raining) state.stats.rainHarvests += 1;
  plot.growth = 0;
  plot.waterSeconds = 0;
  if (!quiet) {
    burstHarvest(i, amount, plant.bloom || plant.fruit || plant.leaf);
    audio.harvest();
    refreshCoins(true);
  }
  if (state.tutorialStep === 2) state.tutorialStep = 3;
  noteTutorial("harvested");
  SunnyAnalytics.level("complete", plant.id, amount);
  noteFirstWin();
  if (state.mintGift && !state.giftSeen) {
    state.giftSeen = true;
    toast("Neighbor's mint is half price.");
  }
  grantAchievements(true);
  return true;
}

function noteFirstWin() {
  if (state.stats.firstWinMs || !runtime.playStartedAt) return;
  const ms = Math.max(0, Date.now() - runtime.playStartedAt);
  state.stats.firstWinMs = ms;
  SunnyAnalytics.firstWin(ms);
}

function noteTutorial(action) {
  if (!guiding()) return;
  const next = reduceTutorial(runtime.tutorial, action);
  if (next === "done") finishTutorial("complete");
  else if (next !== runtime.tutorial) {
    runtime.tutorial = next;
    paintTutorial();
  }
}

function harvestReady() {
  if (guiding()) return;
  let n = 0;
  let coins = 0;
  const mods = payoutMods();
  state.plots.forEach((plot, i) => {
    if (!plot.plantId || plot.growth < 1) return;
    const plant = plantRecord(plot.plantId);
    const amount = harvestPayout(plant.sell, mods);
    if (harvestAt(i, true)) {
      n += 1;
      coins += amount;
      burstHarvest(i, amount, plant.bloom || plant.fruit || plant.leaf);
    }
  });
  if (n > 0) {
    audio.harvest();
    refreshCoins(true);
    toast(`Picked ${n} for ${formatCoins(coins)} coins.`);
    save();
  }
}

function onPlot(i) {
  if (i == null) return;
  if (guiding()) {
    if (i >= state.plots.length) return;
    const target = targetIndex(runtime.tutorial, state.plots);
    if (!allowsTap(runtime.tutorial, state.plots[i], i, target)) return;
  }
  runtime.selected = i;
  if (i === state.unlockedPlots) {
    buyPlot();
    return;
  }
  if (i > state.unlockedPlots) return;
  const plot = state.plots[i];
  if (!plot.plantId) {
    plantAt(i, state.selectedSeed);
    return;
  }
  if (plot.growth >= 1) {
    harvestAt(i, false);
    save();
    return;
  }
  if (state.selectedSeed && state.selectedSeed !== plot.plantId) {
    plantAt(i, state.selectedSeed);
    return;
  }
  waterPlot(i, false);
}

function buyPlot() {
  if (state.unlockedPlots >= 20) return;
  const cost = PLOT_COSTS[state.unlockedPlots];
  if (!trySpend(cost)) return;
  state.plots.push({ plantId: null, growth: 0, waterSeconds: 0 });
  state.unlockedPlots += 1;
  noteMilestones();
  grantAchievements(true);
  toast("A new bed is open.");
  save();
}

function buyPlant(id) {
  if (state.unlockedPlants[id] || isBonusPlant(id)) return;
  const plant = plantRecord(id);
  if (!plant) return;
  const cost = plantUnlockPrice(plant, state.mintGift);
  if (!trySpend(cost)) return;
  state.unlockedPlants[id] = true;
  state.selectedSeed = id;
  logPlantUnlock(id);
  noteMilestones();
  renderSeeds();
  toast(`${plant.name} is in the tray.`);
  save();
}

function buyDecor(id) {
  if (state.decor[id]) return;
  const item = DECOR.find((d) => d.id === id);
  if (!trySpend(item.cost)) return;
  state.decor[id] = true;
  grantAchievements(true);
  toast(`${item.name} is in the yard.`);
  save();
}

function buyBasket() {
  if (state.basket) return;
  if (!trySpend(BASKET.cost)) return;
  state.basket = true;
  toast("The lanai basket will gather blooms while you are away.");
  save();
}

function buyHelper(id) {
  const level = state.helpers[id];
  const cost = helperUpgradeCost(id, level);
  if (cost == null) return;
  if (!trySpend(cost)) return;
  state.helpers[id] = level + 1;
  const helper = HELPERS.find((h) => h.id === id);
  grantAchievements(true);
  toast(level === 0 ? `${helper.name} is here.` : `${helper.name} settled in a little more.`);
  save();
}

function grantAchievements(announce) {
  const fresh = pendingAchievements(state);
  for (const item of fresh) state.achievements[item.id] = true;
  if (announce && fresh.length && runtime.mode === "play") {
    toast(fresh.length === 1 ? `Goal complete: ${fresh[0].name}` : `${fresh.length} goals complete`);
  }
}

function openModal(title, build, closeLabel) {
  els.modalTitle.textContent = title;
  els.modalBody.replaceChildren();
  build(els.modalBody);
  els.modalClose.textContent = closeLabel || "Close";
  els.modal.classList.remove("hidden");
  updateCoach();
}

function closeModal() {
  els.modal.classList.add("hidden");
  shopPaint = null;
  updateCoach();
}

function openShop() {
  showHint("hint.shop");
  SunnyAnalytics.screen("yard-shop");
  if (state.tutorialStep === 3) state.tutorialStep = 4;
  let tab = "seeds";
  openModal("Garden shop", (body) => {
    const coins = document.createElement("p");
    coins.className = "lede";
    const tabs = document.createElement("div");
    tabs.className = "tabs";
    const list = document.createElement("div");
    list.className = "shop-list";
    const names = [["seeds", "Seeds"], ["beds", "Beds"], ["yard", "Yard"], ["friends", "Friends"]];
    const buttons = {};
    for (const [id, label] of names) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        tab = id;
        paint();
      });
      tabs.append(button);
      buttons[id] = button;
    }
    body.append(coins, tabs, list);
    function paint() {
      coins.textContent = `${formatCoins(state.coins)} coins on the porch.`;
      for (const [id, button] of Object.entries(buttons)) button.classList.toggle("on", id === tab);
      list.replaceChildren();
      if (tab === "seeds") {
        for (const plant of PLANTS) {
          if (plant.unlockCost === 0 && state.unlockedPlants[plant.id]) continue;
          row(list, {
            title: state.unlockedPlants[plant.id] ? plant.name : plant.name,
            text: plant.blurb,
            label: state.unlockedPlants[plant.id] ? "In the tray" : formatCoins(plantUnlockPrice(plant, state.mintGift)),
            owned: !!state.unlockedPlants[plant.id],
            action: () => {
              buyPlant(plant.id);
              paint();
            },
          });
        }
      } else if (tab === "beds") {
        const open = state.unlockedPlots;
        if (open >= 20) {
          row(list, { title: "Every bed is open", text: "The yard has room for twenty plantings.", label: "Full", owned: true });
        } else {
          row(list, {
            title: `Garden bed ${open + 1}`,
            text: `${open} of 20 beds are open.`,
            label: formatCoins(PLOT_COSTS[open]),
            action: () => {
              buyPlot();
              paint();
            },
          });
        }
      } else if (tab === "yard") {
        for (const item of DECOR) {
          row(list, {
            title: item.name,
            text: `${item.blurb} ${item.effect}.`,
            label: state.decor[item.id] ? "In the yard" : formatCoins(item.cost),
            owned: !!state.decor[item.id],
            action: () => {
              buyDecor(item.id);
              paint();
            },
          });
        }
        row(list, {
          title: BASKET.name,
          text: BASKET.blurb,
          label: state.basket ? "On the lanai" : formatCoins(BASKET.cost),
          owned: state.basket,
          action: () => {
            buyBasket();
            paint();
          },
        });
      } else {
        for (const helper of HELPERS) {
          const level = state.helpers[helper.id];
          const cost = helperUpgradeCost(helper.id, level);
          const tier = level > 0 ? helper.tiers[Math.min(level, helper.tiers.length) - 1] : helper.blurb;
          row(list, {
            title: `${helper.name}${level ? ` · ${level}` : ""}`,
            text: cost == null ? `${tier} Fully settled.` : tier,
            label: cost == null ? "Home" : formatCoins(cost),
            owned: cost == null,
            action: () => {
              buyHelper(helper.id);
              paint();
            },
          });
        }
      }
    }
    shopPaint = paint;
    paint();
  });
}

function row(parent, { title, text, label, owned, action }) {
  const el = document.createElement("div");
  el.className = "shop-row";
  const info = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  const copy = document.createElement("p");
  copy.textContent = text;
  info.append(heading, copy);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn small";
  button.textContent = label;
  button.disabled = !!owned;
  if (!owned) button.addEventListener("click", action);
  el.append(info, button);
  parent.append(el);
}

function openJournal() {
  showHint("hint.journal");
  SunnyAnalytics.screen("journal");
  openModal("Garden journal", (body) => {
    const found = PLANTS.filter((p) => (state.stats.harvests[p.id] || 0) >= 1).length;
    const lede = document.createElement("p");
    lede.className = "lede";
    const heirlooms = heirloomCount(state.stats.harvests, PLANT_IDS);
    lede.textContent = `${found} of 30 plants have bloomed here. Heirlooms ${heirlooms} of 30. Stars mark 1, 5, and 15 harvests.`;
    const meter = document.createElement("div");
    meter.className = "bar journal-meter";
    const fill = document.createElement("div");
    fill.id = "heirloom-bar";
    fill.style.width = `${Math.round((heirlooms / 30) * 100)}%`;
    meter.append(fill);
    body.append(lede, meter);
    for (const group of ["Herbs", "Blooms", "Vines", "Trees"]) {
      const heading = document.createElement("h3");
      heading.className = "group";
      heading.textContent = group;
      body.append(heading);
      const grid = document.createElement("div");
      grid.className = "journal-grid";
      for (const plant of PLANTS.filter((p) => p.group === group)) {
        const unlocked = !!state.unlockedPlants[plant.id];
        const n = state.stats.harvests[plant.id] || 0;
        const card = document.createElement("article");
        card.className = "jcard" + (unlocked ? "" : " locked");
        const name = document.createElement("strong");
        name.textContent = unlocked ? plant.name : "Unknown";
        const stars = document.createElement("div");
        stars.className = "stars";
        stars.textContent = `Stars ${masteryStars(n)} / 3`;
        const blurb = document.createElement("p");
        blurb.textContent = n > 0 ? plant.blurb : unlocked ? "In the tray, waiting on a first bloom." : "Still a mystery in the shop.";
        if (isHeirloom(n)) {
          const ribbon = document.createElement("div");
          ribbon.className = "stars";
          ribbon.textContent = "Heirloom";
          card.append(name, stars, ribbon, blurb);
        } else {
          card.append(name, stars, blurb);
        }
        grid.append(card);
      }
      body.append(grid);
    }
    if (packs().orchids || (window.SunnyStore && window.SunnyStore.available())) {
      const heading = document.createElement("h3");
      heading.className = "group";
      heading.textContent = "Orchid Collection (6)";
      body.append(heading);
      if (!packs().orchids) {
        const note = document.createElement("p");
        note.className = "lede";
        const link = document.createElement("button");
        link.type = "button";
        link.className = "btn";
        link.textContent = "Shop";
        link.addEventListener("click", () => {
          closeModal();
          openPackShop();
        });
        note.textContent = "Six extra orchids. Same growth and pay as free plants. ";
        note.append(link);
        body.append(note);
      } else {
        const grid = document.createElement("div");
        grid.className = "journal-grid";
        for (const plant of ORCHID_PACK) {
          const n = state.stats.harvests[plant.id] || 0;
          const card = document.createElement("article");
          card.className = "jcard";
          const name = document.createElement("strong");
          name.textContent = plant.name;
          const stars = document.createElement("div");
          stars.className = "stars";
          stars.textContent = `Stars ${masteryStars(n)} / 3`;
          const blurb = document.createElement("p");
          blurb.textContent = plant.blurb;
          card.append(name, stars, blurb);
          grid.append(card);
        }
        body.append(grid);
      }
    }
  });
}

function openGoals() {
  SunnyAnalytics.screen("goals");
  const done = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  openModal("Goals", (body) => {
    const lede = document.createElement("p");
    lede.className = "lede";
    lede.textContent = `${done} of ${ACHIEVEMENTS.length} complete. Coins earned ${formatCoins(state.stats.earned)}. Harvests ${state.stats.harvested}.`;
    const list = document.createElement("div");
    list.className = "goal-list";
    for (const item of ACHIEVEMENTS) {
      const el = document.createElement("div");
      el.className = "goal" + (state.achievements[item.id] ? " done" : "");
      const info = document.createElement("div");
      const heading = document.createElement("strong");
      heading.textContent = state.achievements[item.id] ? item.name : item.name;
      const copy = document.createElement("p");
      let extra = "";
      if (!state.achievements[item.id] && item.progress) {
        const [n, d] = item.progress(state);
        extra = ` ${formatCoins(n)} / ${formatCoins(d)}.`;
      }
      copy.textContent = item.desc + extra;
      info.append(heading, copy);
      const mark = document.createElement("span");
      mark.textContent = state.achievements[item.id] ? "Done" : "Ahead";
      el.append(info, mark);
      list.append(el);
    }
    body.append(lede, list);
    if (canStartSeason(state)) {
      const season = document.createElement("div");
      season.className = "shop-row";
      const info = document.createElement("div");
      const heading = document.createElement("strong");
      heading.textContent = `New season ${state.season + 1}`;
      const copy = document.createElement("p");
      const bonus = Math.round((seasonGrowthMultiplier(state.season + 1, state.stats.earned) - 1) * 100);
      copy.textContent = `Beds return to four empty plots. Plants, journal, and coins stay. Growth becomes ${bonus}% faster. This is optional.`;
      info.append(heading, copy);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn";
      button.textContent = "Start the season";
      button.addEventListener("click", () => {
        startSeason();
        closeModal();
      });
      season.append(info, button);
      body.append(season);
    }
  });
}

function startSeason() {
  if (!canStartSeason(state)) return;
  state.season += 1;
  SunnyAnalytics.level("start", `season-${state.season}`);
  state.unlockedPlots = 4;
  state.plots = Array.from({ length: 4 }, () => ({ plantId: null, growth: 0, waterSeconds: 0 }));
  toast("A new season. The beds are open soil again.");
  save();
  refreshHud();
}

function openPackShop() {
  SunnyAnalytics.screen("packs");
  const store = window.SunnyStore;
  if (!store || !store.available()) return;
  openModal("Shop", (body) => {
    const rows = store.list();
    const supporter = rows.find((row) => row.id === PACK_IDS.supporter);
    const parts = [PACK_IDS.orchids, PACK_IDS.lanai]
      .map((id) => rows.find((row) => row.id === id))
      .filter(Boolean);
    const prices = parts.map((row) => Number(String(row.price || "").replace(/[^0-9.]/g, ""))).filter((n) => n > 0);
    const bundle = supporter ? Number(String(supporter.price || "").replace(/[^0-9.]/g, "")) : 0;
    const ordered = rows.slice().sort((a, b) => {
      if (prices.length === 2 && bundle > 0 && bundle < prices[0] + prices[1]) {
        if (a.id === PACK_IDS.supporter) return -1;
        if (b.id === PACK_IDS.supporter) return 1;
      }
      return 0;
    });
    for (const row of ordered) {
      const el = document.createElement("div");
      el.className = "shop-row";
      const info = document.createElement("div");
      const heading = document.createElement("strong");
      heading.textContent = row.title;
      const copy = document.createElement("p");
      copy.textContent = row.blurb;
      info.append(heading, copy);
      el.append(info);
      if (row.owned) {
        const owned = document.createElement("span");
        owned.textContent = "Owned";
        el.append(owned);
      } else {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn";
        button.textContent = row.price || "Buy";
        button.addEventListener("click", () => {
          store.buy(row.id).then((result) => {
            if (result.status === "external" && result.url) window.open(result.url, "_blank", "noopener");
            else if (result.status === "external") toast("This pack is not on sale in this build.");
            else if (!result.ok) toast("The purchase did not finish.");
            openPackShop();
          });
        });
        el.append(button);
      }
      body.append(el);
    }
    if (prices.length === 2 && bundle > 0 && bundle < prices[0] + prices[1]) {
      const save = document.createElement("p");
      save.className = "lede";
      save.textContent = `The supporter pack is $${(prices[0] + prices[1] - bundle).toFixed(2)} less than both packs.`;
      body.append(save);
    }
    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "btn";
    restore.textContent = "Restore purchases";
    restore.setAttribute("data-store-backend", "storekit");
    restore.addEventListener("click", () => {
      store.restore().then(() => {
        syncPacks();
        openPackShop();
      });
    });
    body.append(restore);
    const codeRow = document.createElement("form");
    codeRow.className = "code-row";
    codeRow.setAttribute("data-store-backend", "code");
    const field = document.createElement("input");
    field.type = "text";
    field.placeholder = "Have a code?";
    field.setAttribute("aria-label", "Unlock code");
    field.autocomplete = "off";
    const redeem = document.createElement("button");
    redeem.type = "submit";
    redeem.className = "btn";
    redeem.textContent = "Redeem";
    codeRow.append(field, redeem);
    codeRow.addEventListener("submit", (event) => {
      event.preventDefault();
      store.redeem(field.value).then((result) => {
        if (result.ok) {
          toast("Pack unlocked.");
          syncPacks();
          openPackShop();
        } else if (result.status === "invalid" || result.status === "bad_format") {
          toast("That code did not match.");
        } else if (result.status === "slow_down") {
          toast("Try again in a moment.");
        } else {
          toast("The code could not be checked.");
        }
      });
    });
    body.append(codeRow);
    const legal = document.createElement("p");
    legal.className = "lede";
    legal.textContent = "Purchases are handled by Apple; refunds via reportaproblem.apple.com.";
    body.append(legal);
    store.applyVisibility(body);
  });
}

function openHelp() {
  openModal("How the yard works", (body) => {
    const lines = [
      "Tap an empty bed to plant the selected seed. Tap a growing plant to water it. Tap a bloom to harvest.",
      "Watered plants grow faster. A sun shower waters the yard and speeds every bed for a short while.",
      "Nights are softer and a little slower, unless the tiki torches are lit.",
      "Pip the gecko waters while you are here and while you are away. Luna helps blooms along. Ruby makes harvests a little richer.",
      "The garden keeps growing for up to 8 hours away, or 12 with the hammock. A lanai basket gathers ripe plants and lets them grow again.",
      "The garden is free. Every bed, plant, and star can be earned with coins. If a pack shop is available, it only sells optional cosmetic packs at a fixed price. Nothing is random.",
      "If a 2× harvest boost appears, it is optional and never required.",
    ];
    for (const line of lines) {
      const p = document.createElement("p");
      p.textContent = line;
      body.append(p);
    }
    const privacy = document.createElement("p");
    privacy.textContent = "If analytics is turned on later, a random id may be sent. You can opt out.";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "btn";
    const paint = () => {
      toggle.textContent = SunnyAnalytics.optedOut ? "Analytics off" : "Analytics on";
      toggle.setAttribute("aria-pressed", SunnyAnalytics.optedOut ? "true" : "false");
    };
    paint();
    toggle.addEventListener("click", () => {
      const off = !SunnyAnalytics.optedOut;
      SunnyAnalytics.setOptOut(off);
      state.settings.analyticsOptOut = off;
      paint();
      save();
    });
    body.append(privacy, toggle);
  });
  SunnyAnalytics.screen("settings");
}

function showAway(result) {
  const described = describeAway(result, (id) => plantRecord(id)?.name || "A plant");
  openModal(described.headline, (body) => {
    const list = document.createElement("ul");
    list.className = "away-list";
    for (const line of described.lines) {
      const li = document.createElement("li");
      li.textContent = line;
      list.append(li);
    }
    if (state.pendingGiftLine) {
      const li = document.createElement("li");
      li.textContent = state.pendingGiftLine;
      list.append(li);
      state.pendingGiftLine = "";
    }
    body.append(list);
  }, "Tend the garden");
  SunnyAnalytics.screen("away");
}

function currentVisitors() {
  if (state.stats.planted < 1 && !preview) return [];
  const list = [];
  for (const kind of ["heron", "iguana", "manatee"]) {
    const every = visitorEvery(kind, state.decor.birdbath);
    if (visitorActive(state.gameTime, every, VISITORS[kind].stay)) list.push({ kind });
  }
  return list;
}

function scenePlots() {
  const plots = [];
  for (let i = 0; i < 20; i++) {
    if (i < state.unlockedPlots) {
      const plot = state.plots[i];
      plots.push({
        index: i,
        plant: plot.plantId ? plantRecord(plot.plantId) : null,
        growth: plot.growth,
        water: plot.waterSeconds,
        heirloom: !!(plot.plantId && isHeirloom(state.stats.harvests[plot.plantId])),
        forSale: false,
        hidden: false,
      });
    } else if (i === state.unlockedPlots) {
      plots.push({ index: i, plant: null, growth: 0, water: 0, forSale: true, cost: PLOT_COSTS[i], hidden: false });
    } else {
      plots.push({ index: i, hidden: true });
    }
  }
  return plots;
}

function update(dt) {
  const scaled = dt * runtime.timeScale;
  if (!runtime.freezeGrowth) {
    const prev = state.gameTime;
    state.gameTime += scaled;
    state.stats.playSeconds += dt;
    const raining = isRaining();
    const phase = phaseFromGameTime(state.gameTime);
    const night = isNightPhase(phase);
    for (const plot of state.plots) {
      if (!plot.plantId) continue;
      const plant = plantRecord(plot.plantId);
      if (raining) plot.waterSeconds = Math.max(plot.waterSeconds, waterDuration(plant.growSeconds));
      if (plot.growth >= 1) {
        if (!raining) plot.waterSeconds = Math.max(0, plot.waterSeconds - scaled);
        continue;
      }
      const before = plot.growth;
      const rate = growthPerSecond(plant.growSeconds, payoutMods({ watered: plot.waterSeconds > 0 || raining }));
      plot.growth = Math.min(1, plot.growth + rate * scaled);
      if (!raining) plot.waterSeconds = Math.max(0, plot.waterSeconds - scaled);
      if (before < 1 && plot.growth >= 1) {
        plot.growth = 1;
        audio.bloom();
        const p = plotPoint(state.plots.indexOf(plot));
        pushParticle({ type: "spark", x: p.x, y: p.y - 20, vx: 0, vy: -12, g: 0, life: 0.6, max: 0.6, color: "#fff6c8" });
      }
    }
    if (state.helpers.gecko > 0) {
      runtime.geckoTimer -= scaled;
      const level = state.helpers.gecko;
      if (runtime.geckoTimer <= 0) {
        runtime.geckoTimer = level >= 3 ? 3 : level === 2 ? 2.2 : 4.2;
        if (level >= 3) {
          state.plots.forEach((plot, i) => {
            if (plot.plantId && plot.growth < 1) waterPlot(i, true);
          });
        } else {
          const total = state.plots.length;
          for (let k = 0; k < total; k++) {
            const i = (runtime.geckoIndex + k) % total;
            const plot = state.plots[i];
            if (!plot.plantId || plot.growth >= 1) continue;
            const plant = plantRecord(plot.plantId);
            if (plot.waterSeconds < waterDuration(plant.growSeconds) * 0.5) {
              waterPlot(i, true);
              runtime.geckoIndex = i + 1;
              runtime.geckoTarget = plotPoint(i);
              break;
            }
          }
        }
      }
      const target = runtime.geckoTarget || plotPoint(Math.min(runtime.geckoIndex, state.plots.length - 1));
      runtime.gecko.x += (target.x - runtime.gecko.x) * Math.min(1, dt * 3);
      runtime.gecko.y += (target.y - 6 - runtime.gecko.y) * Math.min(1, dt * 3);
      runtime.gecko.visible = true;
    }
    if (state.helpers.hummingbird > 0) {
      runtime.humTimer -= scaled;
      if (runtime.humTimer <= 0) {
        runtime.humTimer = 26;
        const growing = state.plots.map((plot, i) => ({ plot, i })).filter((item) => item.plot.plantId && item.plot.growth < 1);
        if (growing.length) {
          const pick = growing[runtime.humIndex % growing.length];
          runtime.humIndex += 1;
          pick.plot.growth = Math.min(1, pick.plot.growth + 0.06 + 0.02 * (state.helpers.hummingbird - 1));
        }
      }
    }
    if (state.stats.planted >= 1) {
      for (const kind of ["heron", "iguana", "manatee"]) {
        const n = countArrivals(prev, scaled, visitorEvery(kind, state.decor.birdbath));
        if (n <= 0) continue;
        const gift = VISITORS[kind].gift * n;
        state.coins += gift;
        state.stats.earned += gift;
        state.stats.visitors[kind] += n;
        refreshCoins(true);
        toast(kind === "manatee" ? "The manatee drifted by the dock." : kind === "heron" ? "A heron paused in the shallows." : "The iguana sunned on the rock.");
        grantAchievements(true);
      }
    }
    state.lastWall = Date.now();
  }

  const raining = isRaining();
  if (raining) runtime.wasRain = true;
  else if (runtime.wasRain) {
    runtime.wasRain = false;
    runtime.rainbow = 1;
  }
  runtime.rainbow = Math.max(0, runtime.rainbow - dt / 14);
  runtime.rainAmount += ((raining ? 1 : 0) - runtime.rainAmount) * Math.min(1, dt * 2.5);
  audio.setWeather(raining && !state.settings.muted);

  for (const p of runtime.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.g || 0) * dt;
  }
  runtime.particles = runtime.particles.filter((p) => p.life > 0);

  if (!nightNow() && runtime.mode === "play") {
    runtime.chirp -= dt;
    if (runtime.chirp <= 0) {
      runtime.chirp = 7 + (state.gameTime % 5);
      audio.chirp();
    }
  }

  runtime.saveIn -= dt;
  if (runtime.saveIn <= 0) {
    runtime.saveIn = 5;
    save();
  }
}

function buildScene() {
  return {
    time: runtime.time,
    gameTime: state.gameTime,
    showcase: runtime.mode !== "play",
    raining: isRaining(),
    rainAmount: runtime.mode === "play" ? runtime.rainAmount : 0,
    rainbow: runtime.rainbow,
    reduceMotion: runtime.reduce,
    plots: scenePlots(),
    decor: state.decor,
    helpers: state.helpers,
    visitors: runtime.mode === "play" ? currentVisitors() : [],
    particles: runtime.particles,
    gecko: runtime.gecko,
    selected: runtime.selected,
    sunsetLanai: packs().lanai,
    lanai: packs().lanai,
    supporter: packs().supporter,
  };
}

function nightNow() {
  return isNightPhase(phaseFromGameTime(state.gameTime));
}

function frame(now) {
  const dt = Math.min(0.1, (now - (frame.last || now)) / 1000);
  frame.last = now;
  runtime.time += dt;
  renderer.resize();
  if (runtime.mode === "play" && !document.hidden) update(dt);
  const scene = buildScene();
  renderer.prepare(scene);
  if (state.helpers.gecko > 0 && renderer.layout()) {
    if (!runtime.gecko.placed) {
      const spot = plotPoint(0);
      runtime.gecko.x = spot.x + 16;
      runtime.gecko.y = spot.y + 12;
      runtime.gecko.visible = true;
      runtime.gecko.placed = true;
    }
  }
  if (runtime.burstOnce && renderer.layout()) {
    state.plots.forEach((plot, i) => {
      if (plot.growth >= 1) {
        const plant = plantRecord(plot.plantId);
        burstHarvest(i, harvestPayout(plant.sell, payoutMods()), plant.bloom || "#f2c14e");
      }
    });
    runtime.burstOnce = false;
  }
  renderer.render(buildScene());
  paintTutorial();
  noteContextualHints();
  if (runtime.mode === "play" && Math.floor(runtime.time * 4) !== frame.tick) {
    frame.tick = Math.floor(runtime.time * 4);
    refreshHud();
  }
  requestAnimationFrame(frame);
}

function applyDailyGift() {
  const today = dayKey(new Date());
  const gift = takeDailyGift(state.lastGiftDay, today, PROGRESSION.dailyGiftCoins);
  state.lastGiftDay = gift.day;
  if (!gift.grant) return gift;
  state.coins += gift.coins;
  state.stats.earned += gift.coins;
  state.pendingGiftLine = `A neighbor left ${formatCoins(gift.coins)} coins. Any day is fine.`;
  return gift;
}

function beginPlay() {
  if (!runtime.playStartedAt) runtime.playStartedAt = Date.now();
  let gift = { grant: false };
  if (!preview) {
    const away = simulateOffline(offlineInput(Date.now()));
    if (away.rawElapsed >= 2) applyAway(away);
    gift = applyDailyGift();
    state.lastWall = Date.now();
    if (away.rawElapsed >= MIN_AWAY_SECONDS) showAway(away);
    else if (gift.grant && state.pendingGiftLine) {
      toast(state.pendingGiftLine);
      state.pendingGiftLine = "";
    }
  }
  runtime.mode = "play";
  app.classList.add("playing");
  audio.resume();
  applyAudio();
  sdk.gameplayStart();
  SunnyAnalytics.screen("yard");
  renderSeeds();
  refreshHud();
  save();
  if (!preview && !tutorialFlag.done) startTutorial();
}

function toggleMute() {
  state.settings.muted = !state.settings.muted;
  applyAudio();
  if (!audioMuted()) audio.resume();
  save();
}

function openPause() {
  if (runtime.mode !== "play") return;
  SunnyAnalytics.screen("pause");
  openModal(t("pause.title"), (body) => {
    const card = document.createElement("div");
    card.className = "howto";
    const steps = [
      ["howto.plant", bedSvg()],
      ["howto.water", dropSvg()],
      ["howto.harvest", bloomSvg()],
    ];
    for (const [key, icon] of steps) {
      const article = document.createElement("article");
      article.append(icon);
      const label = document.createElement("div");
      label.textContent = t(key);
      article.append(label);
      card.append(article);
    }
    const resume = document.createElement("button");
    resume.type = "button";
    resume.className = "btn primary";
    resume.textContent = t("pause.resume");
    resume.addEventListener("click", closeModal);
    body.append(card, resume);
  });
}

function bedSvg() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 64 48");
  svg.innerHTML = "<rect x='6' y='30' width='52' height='12' rx='4' fill='#7a4e34'/><path d='M32 30c-2-10-1-16 0-22' stroke='#2f7a45' stroke-width='3' fill='none'/><ellipse cx='26' cy='16' rx='7' ry='4' fill='#3e9a45'/>";
  return svg;
}

function dropSvg() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 64 48");
  svg.innerHTML = "<path d='M32 6c8 10 14 16 14 24a14 14 0 1 1-28 0c0-8 6-14 14-24z' fill='#7ec8e3'/>";
  return svg;
}

function bloomSvg() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 64 48");
  svg.innerHTML = "<circle cx='32' cy='24' r='8' fill='#e4376a'/><circle cx='32' cy='24' r='3' fill='#ffd23f'/>";
  return svg;
}

function bind() {
  document.getElementById("play").addEventListener("click", beginPlay);
  els.water.addEventListener("click", waterAll);
  els.harvest.addEventListener("click", harvestReady);
  document.getElementById("open-shop").addEventListener("click", openShop);
  document.getElementById("open-packs").addEventListener("click", openPackShop);
  document.getElementById("open-journal").addEventListener("click", openJournal);
  document.getElementById("open-goals").addEventListener("click", openGoals);
  const replayTutorial = () => {
    closeModal();
    if (runtime.mode !== "play") beginPlay();
    startTutorial();
  };
  document.getElementById("help").addEventListener("click", replayTutorial);
  document.getElementById("title-help").addEventListener("click", replayTutorial);
  document.getElementById("pause").addEventListener("click", openPause);
  document.getElementById("tutorial-skip").addEventListener("click", () => finishTutorial("skip"));
  els.modalClose.addEventListener("click", closeModal);
  els.modal.addEventListener("pointerdown", (event) => {
    if (event.target === els.modal) closeModal();
  });
  document.getElementById("coach-skip").addEventListener("click", () => {
    state.tutorialStep = 4;
    updateCoach();
    save();
  });
  els.mute.addEventListener("click", toggleMute);
  els.titleMute.addEventListener("click", toggleMute);
  els.boost.addEventListener("click", () => {
    sdk.requestRewarded(
      () => {
        runtime.boostUntil = Date.now() + 60_000;
        toast("Harvests pay double for one minute.");
      },
      () => toast("No boost this time. The yard is fine either way.")
    );
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (runtime.mode !== "play") return;
    if (!els.modal.classList.contains("hidden")) return;
    audio.resume();
    const rect = canvas.getBoundingClientRect();
    const index = renderer.hit(event.clientX - rect.left, event.clientY - rect.top);
    if (index != null) onPlot(index);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
    if (runtime.mode !== "play") return;
    if (event.key === "m" || event.key === "M") toggleMute();
    if (event.key === " " || event.key === "w" || event.key === "W") {
      event.preventDefault();
      waterAll();
    }
    if (event.key === "j" || event.key === "J") openJournal();
    const digit = Number(event.key);
    if (digit >= 1 && digit <= 9) {
      const unlocked = PLANTS.filter((p) => state.unlockedPlants[p.id]);
      if (unlocked[digit - 1]) {
        state.selectedSeed = unlocked[digit - 1].id;
        renderSeeds();
      }
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      save();
      sdk.gameplayStop();
      return;
    }
    if (runtime.mode === "play") {
      sdk.gameplayStart();
      if (!preview) {
        const away = simulateOffline(offlineInput(Date.now()));
        if (away.rawElapsed >= 2) applyAway(away);
        state.lastWall = Date.now();
        if (away.rawElapsed >= MIN_AWAY_SECONDS) showAway(away);
        refreshHud();
      }
    }
  });
  window.addEventListener("pagehide", () => {
    SunnyAnalytics.screen("quit");
    save();
  });
  window.addEventListener("resize", () => renderer.resize());
}

function plantSetup(list, extras = {}) {
  const ids = new Set(["basil"]);
  list.forEach(([id]) => {
    if (id) ids.add(id);
  });
  state.unlockedPlants = {};
  ids.forEach((id) => {
    state.unlockedPlants[id] = true;
  });
  state.unlockedPlots = Math.max(4, list.length);
  state.plots = list.map(([id, growth]) => ({
    plantId: id,
    growth,
    waterSeconds: growth > 0 && growth < 1 ? 20 : 0,
  }));
  state.coins = extras.coins ?? 860;
  state.gameTime = extras.gameTime ?? 50;
  state.tutorialStep = 4;
  state.giftSeen = true;
  state.mintGift = false;
  state.decor = { flamingo: false, hammock: false, birdbath: false, torches: false, ...(extras.decor || {}) };
  state.helpers = { gecko: 0, butterfly: 0, hummingbird: 0, ...(extras.helpers || {}) };
  state.selectedSeed = extras.seed || "sunflower";
  state.stats.planted = list.filter(([id]) => id).length;
  if (extras.harvests) state.stats.harvests = { ...extras.harvests };
  state.lastWall = Date.now();
}

function applyShot(name) {
  if (name === "cover") app.classList.add("cover-shot");
  if (name === "title" || name === "cover") return;
  const day = [
    ["hibiscus", 0.86], ["sunflower", 0.55], ["basil", 0.3], ["marigold", 1],
    ["mint", 0.42], ["pentas", 0.7], ["rosemary", 0.2], ["aloe", 0.64],
    ["ixora", 0.9], ["croton", 1],
  ];
  if (name === "day" || name === "harvest" || name === "journal") {
    plantSetup(day, { coins: 2480, gameTime: 50, decor: { flamingo: true }, helpers: { gecko: 1 } });
  }
  if (name === "rain") {
    plantSetup(day, { coins: 2480, gameTime: 76, decor: { flamingo: true, birdbath: true }, helpers: { gecko: 1, butterfly: 1 } });
    runtime.rainAmount = 1;
    runtime.wasRain = true;
  }
  if (name === "night") {
    plantSetup(
      [["hibiscus", 1], ["jasmine", 0.8], ["plumeria", 1], ["gardenia", 0.7], ["orchid", 0.95], ["mango", 0.4], ["firebush", 1], ["bird", 0.6], ["keylime", 0.88], ["bougainvillea", 1]],
      { coins: 18400, gameTime: 155, decor: { flamingo: true, hammock: true, torches: true, birdbath: true }, helpers: { gecko: 2, butterfly: 1, hummingbird: 1 } }
    );
  }
  if (name === "away") {
    plantSetup(day, { coins: 900, gameTime: 60, decor: { flamingo: true } });
  }
  if (name === "journal") {
    state.stats.harvests = { basil: 16, mint: 6, marigold: 2, sunflower: 1, hibiscus: 5 };
    state.achievements["first-harvest"] = true;
  }
}

function boot() {
  if (cgcover) {
    document.body.classList.add("cg-cover");
  } else if (cgpreview) {
    plantSetup(
      [["basil", 1], ["sunflower", 0.55], ["marigold", 0.25], [null, 0]],
      { coins: 24, gameTime: 50, seed: "basil", decor: { flamingo: true } }
    );
    setTimeout(() => beginPlay(), 40);
    setTimeout(() => harvestAt(0, false), 350);
    setTimeout(() => onPlot(3), 2400);
    setTimeout(() => waterPlot(3, false), 3200);
  } else if (record) {
    plantSetup(
      [["hibiscus", 0.9], ["sunflower", 0.62], ["basil", 0.25], ["marigold", 1], ["mint", 0.48], ["pentas", 0.15], [null, 0], ["rosemary", 0.35]],
      { coins: 860, gameTime: 50, decor: { flamingo: true, torches: true }, helpers: { gecko: 1 }, seed: "sunflower" }
    );
    state.unlockedPlants.sunflower = true;
    state.plots[6] = { plantId: null, growth: 0, waterSeconds: 0 };
    setTimeout(() => document.getElementById("play").click(), 1600);
    setTimeout(() => waterAll(), 2800);
    setTimeout(() => onPlot(6), 3600);
    setTimeout(() => harvestReady(), 5200);
    setTimeout(() => {
      runtime.forceRainUntil = performance.now() + 7000;
    }, 6200);
    setTimeout(() => harvestReady(), 11000);
    setTimeout(() => {
      state.gameTime = 170;
    }, 17500);
    setTimeout(() => harvestReady(), 21000);
  } else if (shot) {
    applyShot(shot);
  }
  bind();
  sdk.onHostMute(() => applyAudio());
  if (state.settings.analyticsOptOut) SunnyAnalytics.setOptOut(true);
  SunnyAnalytics.screen(cgpreview ? "yard" : "title");
  applyAudio();
  renderer.resize();
  if (shot && shot !== "title" && shot !== "cover") {
    beginPlay();
    if (shot === "journal") openJournal();
    if (shot === "away") {
      showAway({
        rawElapsed: 5400,
        elapsed: 5400,
        capped: false,
        coins: 128,
        plantCoins: 96,
        visitorCoins: 32,
        harvestsByPlant: {},
        visits: { heron: 1, iguana: 0, manatee: 1 },
        ripeWaiting: 4,
        gecko: true,
        basket: false,
        hammock: false,
      });
    }
  }
  sdk.init().then(() => {
    if (sdk.available) {
      window.Portal = { noShop: true, enabled: true };
      els.boost.hidden = false;
      if (runtime.mode === "play") sdk.gameplayStart();
    }
    const portal = !!(window.Portal && (window.Portal.noShop || window.Portal.enabled));
    return window.SunnyStore.init({
      gameId: "bloom",
      catalog: window.SUNNY_CATALOG,
      enableWeb: !portal,
      buyUrls: {},
      onGrant: null,
    });
  }).then(() => {
    window.SunnyStore.applyVisibility(document);
    window.SunnyStore.on(() => {
      window.SunnyStore.applyVisibility(document);
      syncPacks();
      refreshHud();
    });
    syncPacks();
  });
  window.__BLOOM_READY = true;
  window.__BLOOM__ = {
    state,
    beginPlay,
    plantAt,
    harvestAt,
    waterAll,
    buyPlot,
    get errors() {
      return window.__BLOOM_ERRORS;
    },
  };
  requestAnimationFrame(frame);
}

boot();
