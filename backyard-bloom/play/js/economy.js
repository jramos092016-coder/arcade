/**
 * Backyard Bloom economy.
 * Pure functions: growth rates, harvest payouts, purchases, day/night.
 * Sunny Side Studios · MOA RAMOS INC. Original game. No paid randomness.
 */

export { catalogPlants } from "./content.js";

export const DRY_MULT = 0.4;
export const RAIN_MULT = 1.55;
export const NIGHT_MULT = 0.85;
export const BUTTERFLY_STEP = 0.12;
export const HUMMINGBIRD_STEP = 0.08;
export const FLAMINGO_MULT = 1.05;
export const TORCH_NIGHT_COIN_MULT = 1.08;
export const BIRD_BATH_MULT = 1.04;
export const BOOST_MULT = 2;

export const DAY_CYCLE_SECONDS = 240;
export const NIGHT_START = 0.58;
export const NIGHT_END = 0.9;

export const OFFLINE_CAP_SECONDS = 8 * 3600;
export const OFFLINE_CAP_HAMMOCK_SECONDS = 12 * 3600;
export const MIN_AWAY_SECONDS = 45;

export const WATER_FRACTION = 0.65;
export const MIN_WATER_SECONDS = 8;

export function phaseFromGameTime(gameTime) {
  const t = Number(gameTime);
  if (!Number.isFinite(t)) return 0.2;
  const c = DAY_CYCLE_SECONDS;
  return ((t % c) + c) % c / c;
}

export function nightAmount(phase) {
  if (phase >= 0.5 && phase < 0.64) return (phase - 0.5) / 0.14;
  if (phase >= 0.64 && phase < 0.84) return 1;
  if (phase >= 0.84 && phase < 0.96) return 1 - (phase - 0.84) / 0.12;
  return 0;
}

export function isNightPhase(phase) {
  return phase >= NIGHT_START && phase < NIGHT_END;
}

export function dayLabel(phase) {
  if (isNightPhase(phase)) return "Night";
  if (phase >= 0.48 && phase < NIGHT_START) return "Dusk";
  if (phase >= NIGHT_END || phase < 0.08) return "Dawn";
  return "Day";
}

export function growthMultiplier(mods = {}) {
  const watered = !!(mods.watered || mods.raining);
  let m = watered ? 1 : DRY_MULT;
  if (mods.raining) m *= RAIN_MULT;
  if (mods.isNight && !mods.torches) m *= NIGHT_MULT;
  const butterflies = Math.max(0, Math.floor(Number(mods.butterflyLevel) || 0));
  m *= 1 + BUTTERFLY_STEP * butterflies;
  if (mods.birdBath) m *= BIRD_BATH_MULT;
  const extra = Number(mods.extraMult);
  if (extra > 0) m *= extra;
  return m;
}

export function growthPerSecond(growSeconds, mods) {
  const seconds = Number(growSeconds);
  if (!(seconds > 0)) return 0;
  return growthMultiplier(mods) / seconds;
}

export function harvestPayout(sell, mods = {}) {
  const base = Number(sell);
  if (!Number.isFinite(base) || base <= 0) return 0;
  const birds = Math.max(0, Math.floor(Number(mods.hummingbirdLevel) || 0));
  // Integer ratios so 8% and 5% stacks do not drift below the intended coin.
  let num = base * (100 + Math.round(HUMMINGBIRD_STEP * 100) * birds);
  let den = 100;
  if (mods.flamingo) {
    num *= Math.round(FLAMINGO_MULT * 100);
    den *= 100;
  }
  if (mods.torches && mods.isNight) {
    num *= Math.round(TORCH_NIGHT_COIN_MULT * 100);
    den *= 100;
  }
  if (mods.boost) num *= BOOST_MULT;
  return Math.max(0, Math.floor(num / den + 1e-9));
}

export function waterDuration(growSeconds) {
  const seconds = Number(growSeconds);
  if (!(seconds > 0)) return MIN_WATER_SECONDS;
  return Math.max(MIN_WATER_SECONDS, seconds * WATER_FRACTION);
}

export function offlineCapSeconds(hammock) {
  return hammock ? OFFLINE_CAP_HAMMOCK_SECONDS : OFFLINE_CAP_SECONDS;
}

export function purchase(coins, cost) {
  const balance = Number(coins);
  const price = Number(cost);
  if (!Number.isFinite(balance) || !Number.isFinite(price) || price < 0) {
    return { ok: false, coins: Number.isFinite(balance) ? balance : 0 };
  }
  if (balance < price) return { ok: false, coins: balance };
  return { ok: true, coins: balance - price };
}

export function coinsPerMinute(plant) {
  if (!plant || !(plant.growSeconds > 0)) return 0;
  return (plant.sell / plant.growSeconds) * 60;
}

export function formatCoins(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  if (s < 90) return s === 1 ? "1 second" : `${s} seconds`;
  const minutes = Math.floor(s / 60);
  if (minutes < 60) return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  const hLabel = hours === 1 ? "1 hour" : `${hours} hours`;
  if (rem === 0) return hLabel;
  return `${hLabel} ${rem} min`;
}

export function masteryStars(harvests) {
  const n = Number(harvests) || 0;
  if (n >= 15) return 3;
  if (n >= 5) return 2;
  if (n >= 1) return 1;
  return 0;
}
