import { BIT, FACE, TERRAIN, evaluatePath, isOrtho, puzzleView } from './board.js';
import { solve } from './solver.js';
import { generate } from './generator.js';
import { LESSONS } from './tutorial.js';
import { createGuide, openingSteps } from './guide.js';
import { nextCue } from './hints.js';
import {
  activeStreak,
  archiveBoard,
  createDailyBoard,
  formatClock,
  localDateKey,
  prettyDate,
  shareText,
  shiftDateKey,
} from './daily.js';
import {
  PRODUCT_IDS,
  grantStars,
  ladderState,
  lessonFlagged,
  noteDailyClear,
  noteFunnel,
  starCount,
  starTotal,
  streakLabel,
} from './progress.js';
import { availableThemes, themeById } from './themes.js';
import { CATALOG, shopRows } from '../store/catalog.js';
import '../store/sunny-store.js';
import { createPlatform } from './crazygames.js';
import { createAudio } from './audio.js';
import { audioMuted } from './crazygames.js';
import { SunnyAnalytics } from './sunny-analytics.js';
import { levelId, openingSound, welcomeLine } from './session.js';
import { loadSave, writeSave } from './storage.js';
import {
  burst,
  cellBox,
  drawBoard,
  drawTitle,
  hitTest,
  stepParticles,
} from './render.js';

const copy = await fetch(new URL('../strings-en.json', import.meta.url)).then((res) => {
  if (!res.ok) throw new Error('strings');
  return res.json();
});

function line(key) {
  const text = copy[key];
  return typeof text === 'string' ? text : '';
}

const STANDING = 'Sound a dark pocket, then paddle the oysters to the dock.';

const state = {
  screen: 'title',
  mode: null,
  board: null,
  player: null,
  inspected: -1,
  hover: -1,
  press: null,
  pointer: null,
  dragCell: -1,
  particles: [],
  startle: null,
  winAnim: null,
  modalShown: false,
  layout: null,
  reduced: false,
  leavesSpawned: false,
  dockWarn: -1,
  freeHintsUsed: 0,
  lastMove: 0,
  hostMuted: false,
  protectFirstSound: false,
  attemptClosed: false,
  coachHidden: false,
  guide: null,
  guideEvent: null,
  hint: null,
  paused: false,
  forceGuide: false,
  hintBusy: false,
  save: loadSave(),
};

const audio = createAudio();
const platform = createPlatform();
let banked = 0;
let stamp = 0;
let lastFrame = 0;
let toastTimer = 0;
let longTimer = 0;

const scene = document.getElementById('scene');
const boardCanvas = document.getElementById('board');
const sceneCtx = scene.getContext('2d');
const boardCtx = boardCanvas.getContext('2d');

if (new URLSearchParams(location.search).get('cover') === 'title') {
  document.body.dataset.cover = 'title';
}
audio.setMuted(audioMuted(false, state.save.sound));
updateMute();
wire();
platform.init().then(() => {
  platform.bindMute((muted) => {
    state.hostMuted = muted;
    applyAudioMute();
  });
}).catch(() => {});
if (/[?&](portal=|nostore)/.test(location.search)) {
  window.Portal = { noShop: true, enabled: true };
}
window.SUNNY_CATALOG = CATALOG;
window.SunnyStore.init({
  gameId: 'mangrove',
  catalog: CATALOG,
  enableWeb: !(window.Portal && (window.Portal.noShop || window.Portal.enabled)),
  buyUrls: {},
}).then(() => refreshMenus());
window.SunnyStore.on(() => window.SunnyStore.applyVisibility(document));
requestAnimationFrame(frame);
refreshMenus();

function applyCopy() {
  document.getElementById('btn-how').setAttribute('aria-label', line('tutorial.how'));
  document.getElementById('btn-pause').setAttribute('aria-label', line('tutorial.pause'));
  document.getElementById('pause-title').textContent = line('tutorial.how');
  document.getElementById('howto-sound').textContent = line('howto.sound');
  document.getElementById('howto-gauge').textContent = line('howto.gauge');
  document.getElementById('howto-wake').textContent = line('howto.wake');
  document.getElementById('btn-resume').textContent = line('tutorial.resume');
}

function wire() {
  applyCopy();
  document.getElementById('btn-how').addEventListener('click', replayTutorial);
  document.getElementById('btn-pause').addEventListener('click', openPause);
  document.getElementById('btn-resume').addEventListener('click', closePause);
  document.getElementById('btn-daily').addEventListener('click', () => {
    if (!state.save.firstSessionDone) playLesson(1);
    else void playDaily();
  });
  document.getElementById('btn-practice').addEventListener('click', () => { show('practice'); refreshMenus(); });
  document.getElementById('btn-lessons').addEventListener('click', () => { show('lessons'); refreshMenus(); });
  document.getElementById('btn-guide').addEventListener('click', () => openGuide(false));
  document.getElementById('btn-guide-back').addEventListener('click', closeGuide);
  document.getElementById('btn-practice-back').addEventListener('click', () => show('title'));
  document.getElementById('btn-lessons-back').addEventListener('click', () => show('title'));
  for (const diff of ['easy', 'medium', 'hard', 'expert']) {
    document.getElementById(`btn-${diff}`).addEventListener('click', () => { void playPractice(diff); });
  }
  document.getElementById('btn-settings').addEventListener('click', () => { show('settings'); refreshMenus(); });
  document.getElementById('btn-settings-back').addEventListener('click', () => show('title'));
  document.getElementById('btn-open-shop').addEventListener('click', () => { show('shop'); refreshMenus(); });
  document.getElementById('btn-shop-back').addEventListener('click', () => show('settings'));
  document.getElementById('btn-archive').addEventListener('click', () => { show('archive'); renderArchive(); });
  document.getElementById('btn-archive-back').addEventListener('click', () => show('title'));
  document.getElementById('btn-safe').addEventListener('click', revealSafe);
  document.getElementById('btn-restart').addEventListener('click', restartAttempt);
  document.getElementById('btn-coach-skip').addEventListener('click', onCoachAction);
  const analyticsOpt = document.getElementById('analytics-opt');
  analyticsOpt.checked = !SunnyAnalytics.optedOut();
  analyticsOpt.addEventListener('change', () => {
    SunnyAnalytics.setOptOut(!analyticsOpt.checked);
  });
  document.getElementById('redeem-form').addEventListener('submit', (e) => { e.preventDefault(); void onRedeem(); });
  document.getElementById('btn-restore').addEventListener('click', () => { void onRestore(); });
  document.getElementById('btn-back').addEventListener('click', backToShore);
  document.getElementById('btn-undo').addEventListener('click', undo);
  document.getElementById('btn-clear').addEventListener('click', clearWake);
  document.getElementById('btn-hint').addEventListener('click', () => { void onHint(); });
  document.getElementById('btn-mute').addEventListener('click', toggleMute);
  document.getElementById('btn-share').addEventListener('click', () => { void onShare(); });
  document.getElementById('btn-replay').addEventListener('click', replay);
  document.getElementById('btn-next').addEventListener('click', onNext);
  document.getElementById('btn-rules').addEventListener('click', () => openGuide(true));

  boardCanvas.addEventListener('pointerdown', onPointerDown);
  boardCanvas.addEventListener('pointermove', onPointerMove);
  boardCanvas.addEventListener('pointerup', onPointerUp);
  boardCanvas.addEventListener('pointercancel', onPointerUp);
  boardCanvas.addEventListener('pointerleave', () => { state.hover = -1; });
  boardCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => {});
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  state.reduced = motion.matches;
  motion.addEventListener?.('change', () => { state.reduced = motion.matches; });

  if (new URLSearchParams(location.search).has('debug')) {
    window.__mss = {
      cellClient(r, c) {
        const rect = boardCanvas.getBoundingClientRect();
        const layout = state.layout;
        if (!layout || !state.board) return null;
        const i = r * state.board.w + c;
        const box = cellBox(layout, i);
        return { x: rect.left + box.x + box.s / 2, y: rect.top + box.y + box.s / 2 };
      },
      screen: () => state.screen,
      won: () => !!state.player?.won,
      mistakes: () => state.player?.mistakes || 0,
      mode: () => state.mode,
      guide: () => state.guide?.status() || 'off',
      step: () => state.guide?.step()?.id || '',
      events: [],
      target() {
        const step = state.guide?.step();
        if (!step || !state.board) return null;
        return this.cellClient(Math.floor(step.index / state.board.w), step.index % state.board.w);
      },
    };
  }
}

function show(name) {
  if (state.screen === 'play' && name !== 'play') closeAttempt('fail');
  state.screen = name;
  document.body.dataset.screen = name;
  for (const id of ['title', 'guide', 'practice', 'lessons', 'settings', 'shop', 'archive', 'play']) {
    document.getElementById(id).hidden = id !== name;
  }
  if (name !== 'play') {
    platform.gameplayStop();
    pauseClock();
    SunnyAnalytics.screen(name);
  }
}

function openGuide(fromPlay) {
  state.guideReturn = fromPlay ? 'play' : 'title';
  if (fromPlay) pauseClock();
  show('guide');
  document.getElementById('btn-guide-back').textContent = fromPlay ? 'Back to the paddle' : 'Back to shore';
}

function closeGuide() {
  const back = state.guideReturn === 'play' && state.board ? 'play' : 'title';
  show(back);
  if (back === 'play' && state.player && !state.player.won) {
    platform.gameplayStart();
    startClock();
  }
}

function refreshMenus() {
  const today = localDateKey();
  const first = !state.save.firstSessionDone;
  document.body.dataset.first = first ? '1' : '0';
  const dailyLabel = document.getElementById('daily-label');
  if (dailyLabel) dailyLabel.textContent = first ? 'Paddle' : 'Today’s paddle';
  const welcome = document.getElementById('welcome-back');
  const line = welcomeLine(state.save);
  if (welcome) {
    welcome.hidden = !line;
    welcome.textContent = line;
  }
  const streakEl = document.getElementById('title-streak');
  streakEl.textContent = first
    ? 'One short creek. One decision.'
    : `${streakLabel(state.save, today, shiftDateKey)} · ${starTotal(state.save.starBook)} stars`;
  const slot = state.save.daily[today];
  const dailyBtn = document.getElementById('btn-daily');
  const note = document.getElementById('daily-note');
  note.textContent = slot?.record
    ? `Cleared in ${formatClock(slot.record.ms)}. Paddle it again any time.`
    : prettyDate(today);
  dailyBtn.setAttribute('aria-label', `Today's paddle, ${note.textContent}`);
  renderPractice();
  renderLessons();
  renderThemes();
  renderShop();
  if (window.SunnyStore) window.SunnyStore.applyVisibility(document);
}

function renderPractice() {
  const ladder = ladderState(state.save.practiceClears);
  const blurbs = {
    easy: 'Shorter chart, extra gauges.',
    medium: 'Same creek size, a longer read.',
    hard: 'Same size, deeper deductions.',
    expert: 'A wider 10 by 10 chart.',
  };
  for (const diff of ['easy', 'medium', 'hard', 'expert']) {
    const btn = document.getElementById(`btn-${diff}`);
    const el = document.getElementById(`best-${diff}`);
    if (!btn || !el) continue;
    const best = state.save.practiceBest[diff];
    const record = best == null ? 'No clear yet.' : `Best ${formatClock(best)}.`;
    const gate = ladder[diff];
    btn.disabled = !gate.open;
    el.textContent = gate.open ? `${blurbs[diff]} ${record}` : gate.label;
  }
}

function renderLessons() {
  const list = document.getElementById('lesson-list');
  if (!list) return;
  list.replaceChildren();
  LESSONS.forEach((lesson, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn lesson';
    const stats = state.save.funnel?.lessons?.[lesson.lesson];
    const flag = lessonFlagged(stats) ? ' · needs a kinder read' : '';
    const small = document.createElement('small');
    small.textContent = `${state.save.lessons[i] ? 'Cleared' : 'New'}${flag}`;
    btn.append(document.createTextNode(`${lesson.lesson} · ${lesson.title} `), small);
    btn.addEventListener('click', () => playLesson(lesson.lesson));
    list.appendChild(btn);
  });
}

function renderThemes() {
  const list = document.getElementById('theme-list');
  if (!list || !window.SunnyStore) return;
  const ownsTides = window.SunnyStore.owns(PRODUCT_IDS.tides);
  const shop = window.SunnyStore.available();
  list.replaceChildren();
  for (const theme of availableThemes(starTotal(state.save.starBook), ownsTides)) {
    if (theme.access === 'tides' && !theme.unlocked && !shop) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn theme-btn';
    btn.disabled = !theme.unlocked && theme.access !== 'tides';
    const mark = theme.id === state.save.theme ? 'In use. ' : '';
    const lock = theme.unlocked ? '' : theme.reason;
    btn.textContent = `${mark}${theme.title}${lock ? ` · ${lock}` : ''}`;
    btn.addEventListener('click', () => {
      if (theme.unlocked) {
        state.save.theme = theme.id;
        writeSave(state.save);
        renderThemes();
        return;
      }
      if (theme.access === 'tides' && shop) show('shop');
    });
    list.appendChild(btn);
  }
  const stars = document.getElementById('star-line');
  if (stars) stars.textContent = `${starTotal(state.save.starBook)} stars. Themes from play stay free.`;
}

function renderShop() {
  const box = document.getElementById('shop-rows');
  if (!box || !window.SunnyStore?.available()) return;
  box.replaceChildren();
  for (const row of shopRows(window.SunnyStore.list())) {
    const line = document.createElement('div');
    line.className = 'shop-row';
    const title = document.createElement('strong');
    title.textContent = row.title;
    const blurb = document.createElement('p');
    blurb.textContent = row.blurb;
    line.append(title, blurb);
    if (row.saves) {
      const save = document.createElement('p');
      save.textContent = `You save $${row.saves}.`;
      line.append(save);
    }
    if (row.owned) {
      const owned = document.createElement('p');
      owned.textContent = 'Owned';
      line.append(owned);
    } else {
      const buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'btn primary';
      buy.textContent = row.price ? `Buy ${row.price}` : 'Buy';
      buy.addEventListener('click', () => { void onBuy(row.id); });
      line.append(buy);
    }
    box.appendChild(line);
  }
}

function renderArchive() {
  const grid = document.getElementById('archive-grid');
  if (!grid) return;
  grid.replaceChildren();
  if (!window.SunnyStore?.owns(PRODUCT_IDS.archive)) return;
  const today = localDateKey();
  const cursor = new Date();
  const label = document.createElement('p');
  label.textContent = prettyDate(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-01`).replace(/ \d+,/, '');
  grid.appendChild(label);
  const wrap = document.createElement('div');
  wrap.className = 'cal';
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= days; day++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn cal-day';
    btn.textContent = String(day);
    const board = archiveBoard(key, today);
    btn.disabled = !board;
    if (state.save.archive[key]?.record) btn.textContent += ' ·';
    btn.addEventListener('click', () => { if (board) playArchive(key); });
    wrap.appendChild(btn);
  }
  grid.appendChild(wrap);
}

async function onBuy(id) {
  const result = await window.SunnyStore.buy(id);
  if (result.status === 'external' && result.url) window.open(result.url, '_blank', 'noopener');
  else if (result.status === 'external') toast('The pack page is not set up yet.');
  else if (!result.ok && result.status !== 'unavailable') toast('That purchase did not go through.');
  refreshMenus();
}

async function onRestore() {
  await window.SunnyStore.restore();
  refreshMenus();
  toast('Purchases checked.');
}

async function onRedeem() {
  const input = document.getElementById('redeem-code');
  const result = await window.SunnyStore.redeem(input.value);
  if (result.ok) {
    input.value = '';
    toast('Code accepted.');
  } else if (result.status === 'invalid' || result.status === 'bad_format') toast('That code did not match.');
  else if (result.status === 'slow_down') toast('Too many tries. Wait a moment.');
  else toast('Codes are not used here.');
  refreshMenus();
}

function newPlayer(board) {
  const n = board.w * board.h;
  return { open: new Uint8Array(n), flags: new Uint8Array(n), path: [], mistakes: 0, won: false };
}

function elapsed() {
  return banked + (stamp ? performance.now() - stamp : 0);
}

function startClock() {
  if (!stamp && state.player && !state.player.won) stamp = performance.now();
}

function pauseClock() {
  if (!stamp) return;
  banked += performance.now() - stamp;
  stamp = 0;
}

async function nextFrame() {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

function showLoading(on) {
  document.getElementById('loading').hidden = !on;
}

async function playDaily() {
  showLoading(true);
  await nextFrame();
  let board;
  try {
    board = createDailyBoard(new Date());
  } catch {
    showLoading(false);
    toast('Today’s chart would not settle. Try again in a moment.');
    return;
  }
  showLoading(false);
  const today = board.dateKey;
  const slot = state.save.daily[today];
  begin(board, 'daily', slot?.run || null);
  if (slot?.record && state.player.won) openModal();
}

async function playPractice(diff, seed) {
  if (!ladderState(state.save.practiceClears)[diff]?.open) return;
  const saveRun = state.save.practiceRun;
  const resume = !seed && saveRun && saveRun.difficulty === diff && !saveRun.won ? saveRun : null;
  const useSeed = resume ? resume.seed : (seed ?? freshSeed());
  showLoading(true);
  await nextFrame();
  let board;
  try {
    board = generate(diff, useSeed >>> 0);
  } catch {
    showLoading(false);
    toast('That creek would not settle. Trying another.');
    if (seed == null) void playPractice(diff, freshSeed());
    return;
  }
  showLoading(false);
  begin(board, 'practice', resume);
}

function playLesson(n) {
  state.save.funnel = noteFunnel(state.save.funnel, { kind: 'lesson', id: n, phase: 'start', t: Date.now() });
  writeSave(state.save);
  begin(LESSONS[n - 1], 'lesson', null);
}

function playArchive(dateKey) {
  if (!window.SunnyStore?.owns(PRODUCT_IDS.archive)) return;
  const board = archiveBoard(dateKey);
  if (!board) return;
  begin(board, 'archive', state.save.archive[dateKey]?.run || null);
}

function freshSeed() {
  try {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0];
  } catch {
    return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  }
}

function begin(board, mode, run) {
  state.board = board;
  state.mode = mode;
  state.player = newPlayer(board);
  state.inspected = -1;
  state.hover = -1;
  state.particles = [];
  state.startle = null;
  state.winAnim = null;
  state.modalShown = false;
  state.leavesSpawned = false;
  state.dockWarn = -1;
  banked = 0;
  stamp = 0;
  state.freeHintsUsed = 0;
  state.lastMove = performance.now();
  state.coachHidden = false;
  state.paused = false;
  state.guideEvent = null;
  state.hint = null;
  document.getElementById('pause').hidden = true;
  const guided = state.forceGuide || (
    mode === 'lesson' && board.lesson === 1 && !state.save.tutorial.done && !state.save.firstSessionDone
  );
  state.forceGuide = false;
  state.guide = guided ? createGuide(openingSteps(board)) : null;
  state.protectFirstSound = !state.save.firstSessionDone && mode === 'lesson' && board.lesson === 1;
  state.attemptClosed = false;
  if (run) restore(run);
  show('play');
  hideModal();
  document.getElementById('btn-hint').hidden = !platform.hasRewarded();
  updateCoach();
  offerHint();
  syncFinger();
  updateHud();
  if (!state.player.won) {
    platform.gameplayStart();
    startClock();
    SunnyAnalytics.level('start', levelId(mode, board));
  }
}

function closeAttempt(kind) {
  if (state.screen !== 'play' || !state.player || state.player.won || state.attemptClosed) return;
  state.attemptClosed = true;
  if (kind === 'fail') SunnyAnalytics.level('fail', levelId(state.mode, state.board));
}

function restartAttempt() {
  if (!state.board || state.player?.won) return;
  closeAttempt('fail');
  const board = state.board;
  const mode = state.mode;
  begin(board, mode, null);
}

function restore(run) {
  const board = state.board;
  const player = state.player;
  banked = run.ms || 0;
  player.mistakes = run.mistakes || 0;
  player.won = !!run.won;
  const n = player.open.length;
  for (const i of run.open || []) {
    if (i >= 0 && i < n && board.solution[i] !== BIT.GATOR) player.open[i] = 1;
  }
  for (const i of run.flags || []) {
    if (i >= 0 && i < n) player.flags[i] = 1;
  }
  const path = Array.isArray(run.path) ? run.path.filter((i) => Number.isInteger(i)) : [];
  const status = path.length ? evaluatePath(board, path) : 'empty';
  if (status !== 'invalid') player.path = path;
}

function snapshot() {
  const player = state.player;
  const open = [];
  const flags = [];
  for (let i = 0; i < player.open.length; i++) {
    if (player.open[i]) open.push(i);
    if (player.flags[i]) flags.push(i);
  }
  return {
    ms: Math.round(elapsed()),
    mistakes: player.mistakes,
    open,
    flags,
    path: player.path.slice(),
    won: player.won,
    seed: state.board.seed,
    difficulty: state.board.difficulty,
  };
}

function saveRun() {
  if (!state.board || !state.player || state.mode === 'lesson') return;
  const run = snapshot();
  if (state.mode === 'daily') {
    const key = state.board.dateKey;
    const slot = state.save.daily[key] || {};
    slot.run = run;
    state.save.daily[key] = slot;
  } else if (state.mode === 'practice') {
    state.save.practiceRun = run;
  }
  writeSave(state.save);
}

function backToShore() {
  pauseClock();
  saveRun();
  hideModal();
  if (state.save.firstSessionDone) {
    state.save.lastSummary = state.player?.won ? 'The last creek is cleared.' : 'The shore is open.';
    writeSave(state.save);
  }
  show('title');
  refreshMenus();
}

function onKey(e) {
  if (e.key === 'm' || e.key === 'M') {
    toggleMute();
    return;
  }
  if (state.paused) {
    if (e.key === 'Escape') closePause();
    return;
  }
  if (state.screen !== 'play') {
    if (e.key === 'Escape') show('title');
    return;
  }
  if (e.key === 'Escape') backToShore();
  if (e.key === 'Backspace') {
    e.preventDefault();
    undo();
  }
}

function applyAudioMute() {
  audio.setMuted(audioMuted(state.hostMuted, state.save.sound));
  updateMute();
}

function toggleMute() {
  if (state.hostMuted) return;
  state.save.sound = !state.save.sound;
  writeSave(state.save);
  applyAudioMute();
}

function updateMute() {
  const btn = document.getElementById('btn-mute');
  const muted = audioMuted(state.hostMuted, state.save.sound);
  btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  btn.setAttribute('aria-label', state.hostMuted ? 'Muted by the portal' : (muted ? 'Unmute sound' : 'Mute sound'));
  btn.classList.toggle('is-muted', muted);
}

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}

function guiding() {
  return state.guide?.status() === 'active';
}

function onCoachAction() {
  if (guiding()) {
    state.guide.skip();
    finishTutorial('skip');
    return;
  }
  if (state.hint) {
    state.hint = null;
    updateCoach();
    return;
  }
  state.coachHidden = true;
  updateCoach();
}

function finishTutorial(kind) {
  if (state.guideEvent) return;
  state.guideEvent = kind;
  if (kind === 'complete') state.coachHidden = true;
  state.save.tutorial.done = true;
  state.save.firstSessionDone = true;
  state.save.lastSummary = 'The shore is open.';
  writeSave(state.save);
  const eventName = kind === 'skip' ? 'tutorial:skip' : 'tutorial:complete';
  window.__mss?.events?.push(eventName);
  SunnyAnalytics.design(eventName);
  if (kind === 'skip') offerHint();
  syncFinger();
  updateCoach();
}

function offerHint() {
  if (guiding() || !state.board) return;
  const id = nextCue(state.board, state.save.tutorial.hints);
  state.hint = id;
  if (!id) return;
  state.save.tutorial.hints[id] = true;
  state.coachHidden = false;
  writeSave(state.save);
  updateCoach();
}

function openPause() {
  if (state.screen !== 'play' || !state.player || state.player.won) return;
  state.paused = true;
  pauseClock();
  document.getElementById('pause').hidden = false;
  syncFinger();
}

function closePause() {
  if (!state.paused) return;
  state.paused = false;
  document.getElementById('pause').hidden = true;
  if (state.screen === 'play' && state.player && !state.player.won) startClock();
  syncFinger();
}

function replayTutorial() {
  closePause();
  if (state.screen === 'play' && state.player && !state.player.won) {
    if (state.mode !== 'lesson') saveRun();
    closeAttempt('fail');
  }
  state.forceGuide = true;
  playLesson(1);
}

function syncFinger() {
  const finger = document.getElementById('finger');
  if (!finger) return;
  const step = guiding() && !state.paused && state.screen === 'play' ? state.guide.step() : null;
  document.body.dataset.guide = state.guide?.status() || 'off';
  if (!step || !state.layout || !state.board) {
    finger.hidden = true;
    finger.removeAttribute('data-step');
    return;
  }
  const rect = boardCanvas.getBoundingClientRect();
  const box = cellBox(state.layout, step.index);
  finger.hidden = false;
  finger.dataset.step = step.id;
  finger.style.left = `${rect.left + box.x + box.s / 2}px`;
  finger.style.top = `${rect.top + box.y + box.s / 2 - 62}px`;
}

function noteGuide(i) {
  if (!guiding() || !state.guide.allows(i)) return;
  const result = state.guide.act(i);
  syncFinger();
  updateCoach();
  if (result === 'complete') finishTutorial('complete');
}

function updateCoach() {
  const el = document.getElementById('coach-text');
  const bar = document.getElementById('coach');
  const button = document.getElementById('btn-coach-skip');
  if (!el || !bar) return;
  if (!state.board || (state.coachHidden && !guiding() && !state.hint)) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  if (guiding()) {
    el.textContent = line(`tutorial.${state.guide.step().id}`);
    if (button) button.textContent = line('tutorial.skip');
    return;
  }
  if (state.hint) {
    el.textContent = line(`hint.${state.hint}`);
    if (button) button.textContent = line('tutorial.ok');
    return;
  }
  if (button) button.textContent = line('tutorial.skip');
  if (state.mode === 'lesson' && state.board.lesson === 1) {
    el.textContent = line('tutorial.free');
  } else {
    el.textContent = state.mode === 'lesson' ? state.board.coach : STANDING;
  }
}

function updateHud() {
  const board = state.board;
  const player = state.player;
  if (!board || !player) return;
  document.getElementById('hud-title').textContent = state.mode === 'daily'
    ? prettyDate(board.dateKey)
    : board.title;
  document.getElementById('stat-gators').textContent = String(board.gatorTotal);
  const onWake = oystersOnWake();
  document.getElementById('stat-oysters').textContent = `${onWake}/${board.oysterTotal}`;
  const strokes = Math.max(0, player.path.length - 1);
  document.getElementById('stat-wake').textContent = String(strokes);
  document.getElementById('stat-misreads').textContent = String(player.mistakes);
  document.getElementById('stat-chart').textContent = String(board.shortStrokes);
  const clock = document.getElementById('stat-time');
  const next = formatClock(elapsed());
  if (clock.textContent !== next) clock.textContent = next;
}

function oystersOnWake() {
  const seen = new Set(state.player.path);
  let n = 0;
  const board = state.board;
  for (let i = 0; i < board.solution.length; i++) {
    if (board.solution[i] === BIT.OYSTER && seen.has(i)) n++;
  }
  return n;
}

function cellFromEvent(e) {
  const rect = boardCanvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  return hitTest(state.layout, x, y);
}

function onPointerDown(e) {
  if (!state.player || state.player.won || state.paused) return;
  const i = cellFromEvent(e);
  if (guiding() && !state.guide.allows(i)) {
    e.preventDefault();
    return;
  }
  if (e.button === 2) {
    e.preventDefault();
    if (guiding()) return;
    if (i >= 0) toggleFlag(i);
    return;
  }
  if (e.button !== 0) return;
  state.pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    i,
    moved: false,
    long: false,
  };
  state.dragCell = -1;
  if (i >= 0) state.press = { i, t0: performance.now() / 1000 };
  clearTimeout(longTimer);
  if (guiding()) {
    try {
      boardCanvas.setPointerCapture(e.pointerId);
    } catch {
      /* Capture can fail if the pointer already ended. */
    }
    return;
  }
  longTimer = setTimeout(() => {
    if (!state.pointer || state.pointer.moved) return;
    state.pointer.long = true;
    state.press = null;
    if (state.pointer.i >= 0) toggleFlag(state.pointer.i);
  }, 460);
  try {
    boardCanvas.setPointerCapture(e.pointerId);
  } catch {
    /* Capture can fail if the pointer already ended. */
  }
}

function onPointerMove(e) {
  if (!state.pointer || e.pointerId !== state.pointer.id) {
    state.hover = cellFromEvent(e);
    return;
  }
  const dx = e.clientX - state.pointer.x;
  const dy = e.clientY - state.pointer.y;
  if (!state.pointer.moved && dx * dx + dy * dy > 144) {
    state.pointer.moved = true;
    state.press = null;
    clearTimeout(longTimer);
  }
  if (guiding()) return;
  if (state.pointer.moved && !state.pointer.long) {
    const i = cellFromEvent(e);
    if (i >= 0 && i !== state.dragCell) {
      state.dragCell = i;
      extendDrag(i);
    }
  }
}

function onPointerUp(e) {
  const pointer = state.pointer;
  clearTimeout(longTimer);
  state.press = null;
  if (!pointer || e.pointerId !== pointer.id) return;
  state.pointer = null;
  if (guiding()) {
    const at = cellFromEvent(e);
    if (!pointer.long && state.guide.allows(at)) onTap(at);
    return;
  }
  if (!pointer.long && !pointer.moved && pointer.i >= 0) onTap(pointer.i);
}

function onTap(i) {
  if (guiding() && !state.guide.allows(i)) return;
  const board = state.board;
  if (board.face[i] === FACE.TIDE || board.face[i] === FACE.FISH) {
    state.inspected = state.inspected === i ? -1 : i;
  }
  if (isHidden(i)) {
    if (state.player.flags[i]) {
      toast('Lift the caution buoy before sounding that pocket.');
      return;
    }
    sound(i);
    noteGuide(i);
    return;
  }
  const before = state.player.path.length;
  tryPath(i);
  const stepped = state.player.path.length !== before || state.player.won;
  const looked = board.face[i] === FACE.TIDE || board.face[i] === FACE.FISH;
  if (stepped || looked) noteGuide(i);
}

function isHidden(i) {
  const board = state.board;
  return board.terrain[i] === TERRAIN.WATER && board.face[i] === FACE.HIDDEN && !state.player.open[i];
}

function canStep(i) {
  const board = state.board;
  const player = state.player;
  if (board.terrain[i] === TERRAIN.MANGROVE) return false;
  if (board.terrain[i] === TERRAIN.START || board.terrain[i] === TERRAIN.DOCK) return true;
  if (player.flags[i] && isHidden(i)) return false;
  if (isHidden(i)) return false;
  if (board.solution[i] === BIT.GATOR && board.face[i] === FACE.GATOR) return false;
  if (board.face[i] === FACE.GATOR) return false;
  return true;
}

function sound(i) {
  markMove();
  const board = state.board;
  const bit = board.solution[i];
  if (bit === BIT.GATOR) {
    if (openingSound(state.protectFirstSound, true) === 'protect') {
      state.protectFirstSound = false;
      state.player.flags[i] = 1;
      audio.flag();
      toast('That one sleeps. Sound the other dark pocket.');
      updateHud();
      return;
    }
    state.player.mistakes++;
    state.startle = { i, t0: performance.now() / 1000 };
    audio.mistake();
    const box = state.layout ? cellBox(state.layout, i) : null;
    if (box) burst(state.particles, box.x + box.s / 2, box.y + box.s / 2, 'splash');
    toast('Still sleeping. That pocket stays dark.');
    updateHud();
    saveRun();
    return;
  }
  if (state.protectFirstSound) state.protectFirstSound = false;
  state.player.open[i] = 1;
  const box = state.layout ? cellBox(state.layout, i) : null;
  if (bit === BIT.OYSTER) {
    audio.oyster();
    if (box) burst(state.particles, box.x + box.s / 2, box.y + box.s / 2, 'pearl');
  } else {
    audio.sand();
  }
  updateHud();
  saveRun();
}

function toggleFlag(i) {
  if (!isHidden(i)) return;
  markMove();
  state.player.flags[i] ^= 1;
  audio.flag();
  updateHud();
  saveRun();
}

function tryPath(i) {
  markMove();
  const player = state.player;
  const board = state.board;
  if (player.path.length === 0) {
    if (board.terrain[i] === TERRAIN.START) {
      player.path.push(i);
      audio.paddle();
      afterPath();
    }
    return;
  }
  const head = player.path[player.path.length - 1];
  if (i === head) return;
  const at = player.path.indexOf(i);
  if (at >= 0) {
    player.path.length = at + 1;
    audio.paddle();
    afterPath();
    return;
  }
  if (!isOrtho(board.w, head, i) || !canStep(i)) {
    if (isHidden(i)) toast('Sound a pocket before the kayak crosses it.');
    return;
  }
  player.path.push(i);
  audio.paddle();
  afterPath();
}

function extendDrag(i) {
  const player = state.player;
  const board = state.board;
  if (player.path.length === 0) {
    const origin = state.pointer ? state.pointer.i : -1;
    if (board.terrain[origin] !== TERRAIN.START && board.terrain[i] !== TERRAIN.START) return;
    const start = board.terrain[i] === TERRAIN.START ? i : origin;
    player.path.push(start);
    audio.paddle();
    if (i === start) {
      afterPath();
      return;
    }
  }
  const head = player.path[player.path.length - 1];
  if (i === head) return;
  if (player.path.length >= 2 && i === player.path[player.path.length - 2]) return;
  if (player.path.includes(i)) return;
  if (!isOrtho(board.w, head, i) || !canStep(i)) return;
  player.path.push(i);
  audio.paddle();
  afterPath();
}

function afterPath() {
  const status = evaluatePath(state.board, state.player.path);
  updateHud();
  if (status === 'win') {
    triggerWin();
    return;
  }
  if (status === 'need-oyster' && state.dockWarn !== state.player.path.length) {
    state.dockWarn = state.player.path.length;
    toast('The dock is close, but an oyster bed is still off the wake.');
  }
  saveRun();
}

function undo() {
  if (!state.player || state.player.won || state.player.path.length === 0) return;
  state.player.path.pop();
  audio.paddle();
  updateHud();
  saveRun();
}

function clearWake() {
  if (!state.player || state.player.won) return;
  state.player.path = [];
  updateHud();
  saveRun();
}

function triggerWin() {
  if (state.player.won) return;
  state.player.won = true;
  pauseClock();
  platform.gameplayStop();
  audio.win();
  recordWin();
  if (state.reduced) {
    state.winAnim = null;
    openModal();
  } else {
    const dur = Math.min(4.2, 1.5 + state.player.path.length * 0.16);
    state.winAnim = { t0: performance.now() / 1000, dur };
    state.leavesSpawned = false;
  }
}

function awardStars(key) {
  const stars = starCount({
    mistakes: state.player.mistakes,
    ms: Math.round(elapsed()),
    steps: state.board.deduction?.chain || 1,
  });
  const granted = grantStars(state.save.starBook, key, stars);
  state.save.starBook = granted.book;
  return stars;
}

function recordWin() {
  const ms = Math.round(elapsed());
  const mistakes = state.player.mistakes;
  if (state.mode === 'daily') {
    const key = state.board.dateKey;
    const slot = state.save.daily[key] || {};
    if (!slot.record) {
      const streak = noteDailyClear(state.save, key, shiftDateKey);
      state.save.streak = streak.streak;
      state.save.lastStreakDate = streak.lastStreakDate;
      state.save.bestStreak = streak.bestStreak;
      state.save.graceLeft = streak.graceLeft;
      slot.record = { ms, mistakes };
    }
    slot.run = snapshot();
    state.save.daily[key] = slot;
    awardStars(`daily:${key}`);
    state.save.funnel = noteFunnel(state.save.funnel, { kind: 'daily', id: key, phase: 'finish', ms, mistakes, t: Date.now() });
  } else if (state.mode === 'archive') {
    const key = state.board.dateKey;
    const slot = state.save.archive[key] || {};
    if (!slot.record) slot.record = { ms, mistakes };
    slot.run = snapshot();
    state.save.archive[key] = slot;
    awardStars(`archive:${key}`);
  } else if (state.mode === 'practice') {
    const diff = state.board.difficulty;
    state.save.practiceClears[diff] = (state.save.practiceClears[diff] || 0) + 1;
    const best = state.save.practiceBest[diff];
    if (best == null || ms < best) state.save.practiceBest[diff] = ms;
    state.save.practiceRun = snapshot();
    awardStars(`practice:${diff}:${state.board.seed}`);
    state.save.funnel = noteFunnel(state.save.funnel, { kind: 'practice', id: diff, phase: 'finish', ms, mistakes, t: Date.now() });
  } else if (state.mode === 'lesson') {
    state.save.lessons[state.board.lesson - 1] = true;
    awardStars(`lesson:${state.board.lesson}`);
    state.save.funnel = noteFunnel(state.save.funnel, {
      kind: 'lesson', id: state.board.lesson, phase: 'finish', ms, mistakes, t: Date.now(),
    });
  }
  const stars = starCount({ mistakes, ms, steps: state.board.deduction?.chain || 1 });
  SunnyAnalytics.level('complete', levelId(state.mode, state.board), stars);
  if (!state.save.hadWin) {
    state.save.hadWin = true;
    SunnyAnalytics.firstWin(ms);
  }
  state.attemptClosed = true;
  writeSave(state.save);
}

function openModal() {
  state.modalShown = true;
  const modal = document.getElementById('modal');
  const kicker = document.getElementById('modal-kicker');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');
  const shareInfo = shareInfoNow();
  const perfect = state.player.mistakes === 0;
  kicker.textContent = perfect ? 'Perfect sounding' : 'Dock reached';
  title.textContent = state.mode === 'lesson' ? state.board.title : 'The lantern is lit';
  const lines = [
    `Time ${formatClock(elapsed())}`,
    perfect ? 'No misreads' : `${state.player.mistakes} misreads`,
    `Oysters on the wake: ${state.board.oysterTotal}`,
  ];
  if (state.mode === 'daily') {
    const alive = activeStreak(state.save.streak, state.save.lastStreakDate, state.board.dateKey) || state.save.streak;
    lines.push(`Streak: ${alive} ${alive === 1 ? 'day' : 'days'}`);
    if (shareInfo.ms !== Math.round(elapsed())) {
      lines.push(`Logged clear ${formatClock(shareInfo.ms)}`);
    }
  }
  body.textContent = lines.join(' · ');
  const next = document.getElementById('btn-next');
  if (state.mode === 'lesson' && state.board.lesson < LESSONS.length) next.textContent = 'Next lesson';
  else if (state.mode === 'practice') next.textContent = 'New estuary';
  else next.textContent = 'Back to shore';
  document.getElementById('btn-share').textContent = 'Copy result';
  const pre = document.getElementById('modal-copy');
  if (state.mode === 'daily' || state.mode === 'archive') {
    pre.hidden = false;
    pre.textContent = shareText(shareInfo);
  } else {
    pre.hidden = true;
    pre.textContent = '';
  }
  modal.hidden = false;
}

function hideModal() {
  document.getElementById('modal').hidden = true;
}

function shareInfoNow() {
  const badge = !!window.SunnyStore?.owns(PRODUCT_IDS.supporter);
  if (state.mode === 'daily') {
    const rec = state.save.daily[state.board.dateKey]?.record;
    return {
      mode: 'daily',
      dateKey: state.board.dateKey,
      ms: rec ? rec.ms : elapsed(),
      mistakes: rec ? rec.mistakes : state.player.mistakes,
      streak: state.save.streak,
      badge,
    };
  }
  if (state.mode === 'archive') {
    const rec = state.save.archive[state.board.dateKey]?.record;
    return {
      mode: 'archive',
      dateKey: state.board.dateKey,
      ms: rec ? rec.ms : elapsed(),
      mistakes: rec ? rec.mistakes : state.player.mistakes,
      badge,
    };
  }
  if (state.mode === 'practice') {
    return {
      mode: 'practice',
      difficulty: state.board.difficulty,
      ms: elapsed(),
      mistakes: state.player.mistakes,
      badge,
    };
  }
  return {
    mode: 'lesson',
    lesson: state.board.lesson,
    ms: elapsed(),
    mistakes: state.player.mistakes,
    badge,
  };
}

async function onShare() {
  const text = shareText(shareInfoNow());
  const ok = await copyText(text);
  const btn = document.getElementById('btn-share');
  if (ok) {
    btn.textContent = 'Copied';
  } else {
    const pre = document.getElementById('modal-copy');
    pre.hidden = false;
    pre.textContent = text;
    btn.textContent = 'Select the result below';
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function replay() {
  if (!state.board) return;
  const board = state.board;
  const mode = state.mode;
  begin(board, mode, null);
}

function onNext() {
  if (state.mode === 'lesson' && state.board.lesson < LESSONS.length) {
    playLesson(state.board.lesson + 1);
    return;
  }
  if (state.mode === 'practice') {
    void playPractice(state.board.difficulty, freshSeed());
    return;
  }
  backToShore();
}

async function onHint() {
  if (!platform.hasRewarded() || state.hintBusy || !state.player || state.player.won) return;
  state.hintBusy = true;
  const btn = document.getElementById('btn-hint');
  btn.disabled = true;
  pauseClock();
  platform.gameplayStop();
  let rewarded = false;
  try {
    rewarded = await platform.requestRewarded();
  } catch {
    rewarded = false;
  }
  state.hintBusy = false;
  btn.disabled = false;
  if (state.screen === 'play' && state.player && !state.player.won) {
    platform.gameplayStart();
    startClock();
  }
  if (!rewarded) {
    toast('No hint this time. The gauges are still enough.');
    return;
  }
  applyHint();
}

function markMove() {
  state.lastMove = performance.now();
}

function revealSafe() {
  if (!state.player || state.player.won || state.freeHintsUsed >= 3) return;
  const board = state.board;
  const result = solve(puzzleView(board));
  if (!result.solved) return;
  for (let i = 0; i < board.face.length; i++) {
    if (board.face[i] !== FACE.HIDDEN || state.player.open[i] || state.player.flags[i]) continue;
    const bit = result.masks[i];
    if (bit === BIT.EMPTY || bit === BIT.OYSTER) {
      state.freeHintsUsed += 1;
      sound(i);
      toast(bit === BIT.OYSTER ? 'A safe oyster bed.' : 'A safe pocket of sand.');
      document.getElementById('btn-safe').hidden = true;
      return;
    }
  }
}

function applyHint() {
  const board = state.board;
  const result = solve(puzzleView(board));
  if (!result.solved) {
    toast('The chart is already as clear as the tide can make it.');
    return;
  }
  const order = [];
  for (let i = 0; i < board.face.length; i++) {
    if (board.face[i] === FACE.HIDDEN && !state.player.open[i]) order.push(i);
  }
  for (const i of order) {
    if (result.masks[i] === BIT.GATOR && !state.player.flags[i]) {
      state.player.flags[i] = 1;
      audio.flag();
      toast('A gauge says this pocket is a sleeping gator.');
      updateHud();
      saveRun();
      return;
    }
  }
  for (const i of order) {
    const bit = result.masks[i];
    if (bit === BIT.EMPTY || bit === BIT.OYSTER) {
      state.player.flags[i] = 0;
      sound(i);
      toast(bit === BIT.OYSTER ? 'An oyster bed was hiding here.' : 'This pocket is safe sand.');
      return;
    }
  }
  toast('You already marked every deduction.');
}

function fitCanvas(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const bw = Math.max(1, Math.round(w * dpr));
  const bh = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
  lastFrame = now;
  if (!state.reduced) stepParticles(state.particles, dt);

  if (state.screen === 'play' && state.board) {
    const { w, h } = fitCanvas(boardCanvas, boardCtx);
    const view = {
      board: state.board,
      player: state.player,
      inspected: state.inspected,
      hover: state.hover,
      press: state.press,
      particles: state.particles,
      startle: state.startle,
      winAnim: state.winAnim,
      now: t,
      reduced: state.reduced,
      palette: themeById(state.save.theme),
      guideCell: guiding() && !state.paused ? state.guide.step().index : -1,
    };
    const safe = document.getElementById('btn-safe');
    if (safe && state.player && !state.player.won) {
      const idle = performance.now() - state.lastMove;
      safe.hidden = !(idle >= 30000 && state.freeHintsUsed < 3);
    }
    drawBoard(boardCtx, w, h, view, t);
    state.layout = view.layout;
    syncFinger();
    updateHud();
    if (state.player?.won && state.winAnim && !state.modalShown) {
      if (!state.leavesSpawned && !state.reduced) {
        state.leavesSpawned = true;
        burst(state.particles, w * 0.5, h * 0.2, 'leaf');
        burst(state.particles, w * 0.3, h * 0.15, 'leaf');
        burst(state.particles, w * 0.7, h * 0.18, 'leaf');
      }
      if (t > state.winAnim.t0 + state.winAnim.dur) openModal();
    }
  } else {
    const { w, h } = fitCanvas(scene, sceneCtx);
    drawTitle(sceneCtx, w, h, state.reduced ? 0 : t);
  }
}
