/**
 * Tune the whole ladder here. Nothing in this file is sold.
 * Stars, lessons, and practice gates stay free.
 */

export const PROGRESS = {
  lessonCount: 8,
  parSecondsPerStep: 6,
  graceEvery: 7,
  freeHintIdleMs: 30000,
  freeHintsPerBoard: 3,
  failShareFlag: 0.4,
  failShareMinStarts: 5,
  ladder: {
    easy: { need: 0, from: null },
    medium: { need: 3, from: 'easy' },
    hard: { need: 3, from: 'medium' },
    expert: { need: 5, from: 'hard' },
  },
  starThemes: [
    { id: 'dawn', stars: 10 },
    { id: 'lagoon', stars: 25 },
    { id: 'dusk', stars: 50 },
    { id: 'storm', stars: 90 },
  ],
  depth: {
    easy: { maxChain: 14 },
    medium: { minChain: 1, maxChain: 24 },
    hard: { minChain: 2 },
    expert: { minChain: 1 },
    daily: { minChain: 1, maxChain: 24 },
  },
};

export const PRODUCT_IDS = {
  archive: 'sunnyside.mangrove.archive',
  tides: 'sunnyside.mangrove.tides',
  supporter: 'sunnyside.mangrove.supporter',
};

export function ladderState(clears = {}) {
  const out = {};
  for (const [name, rule] of Object.entries(PROGRESS.ladder)) {
    const have = rule.from ? (clears[rule.from] || 0) : rule.need;
    const open = !rule.from || have >= rule.need;
    out[name] = {
      open,
      have: rule.from ? have : rule.need,
      need: rule.need,
      label: rule.from && !open ? `${have}/${rule.need} ${rule.from} clears` : '',
    };
  }
  return out;
}

export function starCount({ mistakes = 0, ms = 0, steps = 1 }) {
  if (mistakes > 0) return 1;
  const par = Math.max(1, steps) * PROGRESS.parSecondsPerStep * 1000;
  return ms <= par ? 3 : 2;
}

export function grantStars(book = {}, key, stars) {
  const prev = book[key] || 0;
  const next = Math.max(prev, stars);
  return { book: { ...book, [key]: next }, gained: next - prev };
}

export function starTotal(book = {}) {
  return Object.values(book).reduce((sum, n) => sum + (n || 0), 0);
}

export function daysBetween(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const da = Date.UTC(ay, am - 1, ad);
  const db = Date.UTC(by, bm - 1, bd);
  return Math.round((db - da) / 86400000);
}

/**
 * One daily clear. A missed day spends a grace day earned from the streak.
 * Grace is never sold. Best streak only goes up.
 */
export function noteDailyClear(save, todayKey, shift) {
  const next = {
    streak: save.streak || 0,
    lastStreakDate: save.lastStreakDate || null,
    bestStreak: save.bestStreak || 0,
    graceLeft: save.graceLeft || 0,
  };
  if (next.lastStreakDate === todayKey) {
    next.bestStreak = Math.max(next.bestStreak, next.streak);
    return next;
  }
  const yesterday = shift(todayKey, -1);
  const missed = next.lastStreakDate ? daysBetween(next.lastStreakDate, todayKey) - 1 : 0;
  const before = next.streak;
  if (!next.lastStreakDate) next.streak = 1;
  else if (next.lastStreakDate === yesterday) next.streak += 1;
  else if (missed === 1 && next.graceLeft > 0) {
    next.graceLeft -= 1;
    next.streak += 1;
  } else next.streak = 1;
  const gainedBuckets = Math.floor(next.streak / PROGRESS.graceEvery) - Math.floor(before / PROGRESS.graceEvery);
  if (gainedBuckets > 0) next.graceLeft += gainedBuckets;
  next.lastStreakDate = todayKey;
  next.bestStreak = Math.max(next.bestStreak, next.streak);
  return next;
}

export function shownStreak(save, todayKey, shift) {
  if (!save.lastStreakDate || !save.streak) return 0;
  if (save.lastStreakDate === todayKey || save.lastStreakDate === shift(todayKey, -1)) return save.streak;
  if ((save.graceLeft || 0) > 0 && save.lastStreakDate === shift(todayKey, -2)) return save.streak;
  return 0;
}

export function streakLabel(save, todayKey, shift) {
  const alive = shownStreak(save, todayKey, shift);
  const best = Math.max(save.bestStreak || 0, alive);
  if (!alive && !best) return 'The daily estuary is free. A clear starts a streak.';
  if (!alive) return `Best streak: ${best} ${best === 1 ? 'day' : 'days'}.`;
  const grace = save.graceLeft ? ` · Grace ${save.graceLeft}` : '';
  return `Streak: ${alive} ${alive === 1 ? 'day' : 'days'} · Best: ${best}${grace}`;
}

export function lessonFlagged(stats) {
  if (!stats || stats.starts < PROGRESS.failShareMinStarts) return false;
  return (stats.starts - stats.finishes) / stats.starts > PROGRESS.failShareFlag;
}

export function noteFunnel(funnel = {}, event) {
  const lessons = { ...(funnel.lessons || {}) };
  if (event.kind === 'lesson') {
    const row = { starts: 0, finishes: 0, ...(lessons[event.id] || {}) };
    if (event.phase === 'start') row.starts += 1;
    if (event.phase === 'finish') row.finishes += 1;
    lessons[event.id] = row;
  }
  const events = (funnel.events || []).concat(event).slice(-200);
  return { lessons, events };
}

export function inDepthBand(difficulty, deduction) {
  const band = PROGRESS.depth[difficulty];
  if (!band || !deduction) return true;
  if (band.maxChain != null && deduction.chain > band.maxChain) return false;
  if (band.minChain != null && deduction.chain < band.minChain) return false;
  if (band.minTwoStep != null && deduction.twoStep < band.minTwoStep) return false;
  if (band.maxTwoStep != null && deduction.twoStep > band.maxTwoStep) return false;
  return true;
}

export function gatesFromOwns(owns) {
  return {
    archive: !!owns(PRODUCT_IDS.archive),
    tides: !!owns(PRODUCT_IDS.tides),
    badge: !!owns(PRODUCT_IDS.supporter),
  };
}
