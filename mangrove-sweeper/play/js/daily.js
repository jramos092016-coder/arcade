/** Local-date daily charts, streaks, and the emoji-free share card. */

import { fnv1a } from './rng.js';
import { generate } from './generator.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(key, delta) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return localDateKey(dt);
}

export function prettyDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function dailySeed(date = new Date()) {
  const key = typeof date === 'string' ? date : localDateKey(date);
  return { key, seed: fnv1a(`mangrove-sweeper-daily-v1:${key}`) };
}

export function createDailyBoard(date = new Date()) {
  const { key, seed } = dailySeed(date);
  const board = generate('daily', seed);
  board.dateKey = key;
  board.title = `Daily estuary`;
  return board;
}

/** Streak after a clear on todayKey. Repeating today does not increase it. */
export function nextStreak(streak, lastDate, todayKey) {
  if (lastDate === todayKey) return streak;
  if (lastDate === shiftDateKey(todayKey, -1)) return streak + 1;
  return 1;
}

/** Streak still alive if the last clear was today or yesterday. */
export function activeStreak(streak, lastDate, todayKey) {
  if (!lastDate || !streak) return 0;
  if (lastDate === todayKey || lastDate === shiftDateKey(todayKey, -1)) return streak;
  return 0;
}

export function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** First day a daily chart exists. Archive days start here and never include today. */
export const LAUNCH_DATE = '2026-12-11';

export function archiveStatus(dateKey, todayKey = localDateKey()) {
  if (dateKey < LAUNCH_DATE) return 'before-launch';
  if (dateKey >= todayKey) return 'not-past';
  return 'ok';
}

/** Same board the daily used that day. Does not touch a streak. */
export function archiveBoard(dateKey, todayKey = localDateKey()) {
  if (archiveStatus(dateKey, todayKey) !== 'ok') return null;
  const board = createDailyBoard(dateKey);
  board.title = `Archive ${dateKey}`;
  board.archive = true;
  return board;
}

export function shareText({ mode, dateKey, difficulty, lesson, ms, mistakes, streak, badge = false }) {
  const lines = ['Mangrove Sweeper'];
  if (mode === 'archive') lines.push(`Archive ${dateKey}`);
  else if (mode === 'daily') lines.push(`Daily estuary ${dateKey}`);
  else if (mode === 'practice') lines.push(`Practice creek (${difficulty})`);
  else lines.push(`Lesson ${lesson}`);
  lines.push(`Cleared in ${formatClock(ms)}`);
  lines.push(mistakes === 0 ? 'Misreads: 0' : `Misreads: ${mistakes}`);
  if (mode === 'daily') {
    const days = streak === 1 ? 'day' : 'days';
    lines.push(`Streak: ${streak} ${days}`);
  }
  if (badge) lines.push('Golden kayak');
  lines.push('Sunny Side Studios');
  return lines.join('\n');
}
