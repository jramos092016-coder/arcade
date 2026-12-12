/**
 * Offline progress for Backyard Bloom.
 * Time away is capped, then simulated with the same rates as live play.
 * Sun showers are not invented while you are gone. Visitor gifts are fixed.
 */

import {
  DAY_CYCLE_SECONDS,
  NIGHT_END,
  NIGHT_START,
  formatCoins,
  growthMultiplier,
  harvestPayout,
  offlineCapSeconds,
  waterDuration,
} from "./economy.js";

export const VISITORS = {
  heron: { every: 150, stay: 24, gift: 8 },
  iguana: { every: 210, stay: 28, gift: 10 },
  manatee: { every: 420, stay: 22, gift: 40 },
};

export function visitorEvery(kind, birdBath) {
  const spec = VISITORS[kind];
  if (!spec) return 0;
  return birdBath ? spec.every * 0.72 : spec.every;
}

export function visitorActive(gameTime, every, stay) {
  if (!(every > 0) || !(stay > 0)) return false;
  const m = ((gameTime % every) + every) % every;
  return m < stay;
}

export function countArrivals(start, elapsed, every) {
  if (!(elapsed > 0) || !(every > 0) || !Number.isFinite(start)) return 0;
  const end = start + elapsed;
  const n0 = Math.floor(start / every) + 1;
  const n1 = Math.floor((end + 1e-9) / every);
  return Math.max(0, n1 - n0 + 1);
}

export function rawOfflineSeconds(nowMs, lastMs) {
  if (!Number.isFinite(nowMs) || !Number.isFinite(lastMs)) return 0;
  if (nowMs <= lastMs) return 0;
  return (nowMs - lastMs) / 1000;
}

export function offlineElapsedSeconds(nowMs, lastMs, capSeconds) {
  const raw = rawOfflineSeconds(nowMs, lastMs);
  const cap = Math.max(0, Number(capSeconds) || 0);
  return Math.min(cap, raw);
}

export function timeSlices(startGameTime, elapsed) {
  const slices = [];
  let t = Number(startGameTime) || 0;
  let left = Math.max(0, Number(elapsed) || 0);
  const cycle = DAY_CYCLE_SECONDS;
  const n0 = NIGHT_START * cycle;
  const n1 = NIGHT_END * cycle;
  let guard = 0;
  while (left > 1e-8 && guard++ < 100000) {
    const phase = ((t % cycle) + cycle) % cycle;
    let isNight = false;
    let boundary = cycle;
    if (phase < n0) {
      isNight = false;
      boundary = n0;
    } else if (phase < n1) {
      isNight = true;
      boundary = n1;
    }
    let slice = Math.min(left, boundary - phase);
    if (!(slice > 1e-9)) {
      t += 1e-6;
      left -= 1e-6;
      continue;
    }
    const last = slices[slices.length - 1];
    if (last && last.isNight === isNight) last.seconds += slice;
    else slices.push({ seconds: slice, isNight });
    t += slice;
    left -= slice;
  }
  return slices;
}

export function nightSecondsBetween(startGameTime, elapsed) {
  return timeSlices(startGameTime, elapsed)
    .filter((s) => s.isNight)
    .reduce((sum, s) => sum + s.seconds, 0);
}

/**
 * Advance one bed by dt seconds.
 * Without a basket, a ripe plant waits. With autoHarvest, it is gathered and regrows.
 */
export function advancePlot(plot, opt) {
  const growSeconds = Number(opt.growSeconds);
  const gecko = !!opt.gecko;
  const autoHarvest = !!opt.autoHarvest;
  const wetMult = Number(opt.wetMult);
  const dryMult = Number(opt.dryMult);
  const maxCycles = opt.maxCycles ?? 12000;
  let growth = Math.max(0, Math.min(1, Number(plot.growth) || 0));
  let water = Math.max(0, Number(plot.waterSeconds) || 0);
  let timeLeft = Math.max(0, Number(opt.dt) || 0);
  let harvests = 0;

  if (!(growSeconds > 0) || timeLeft <= 0 || !Number.isFinite(wetMult) || !Number.isFinite(dryMult)) {
    return { growth, waterSeconds: water, harvests, ripe: growth >= 1 };
  }

  let guard = 0;
  while (timeLeft > 1e-8 && guard++ < maxCycles + 8) {
    if (growth >= 1) {
      if (!autoHarvest || harvests >= maxCycles) {
        if (!gecko) water = Math.max(0, water - timeLeft);
        break;
      }
      harvests += 1;
      growth = 0;
      continue;
    }

    const wet = gecko || water > 1e-8;
    const mult = wet ? wetMult : dryMult;
    if (!(mult > 0)) break;
    const rate = mult / growSeconds;
    const timeToRipe = (1 - growth) / rate;
    const wetLeft = !wet || gecko ? Infinity : water;
    const slice = Math.min(timeLeft, timeToRipe, wetLeft);
    if (!(slice > 1e-12)) break;

    growth += rate * slice;
    timeLeft -= slice;
    if (!gecko && wet) water = Math.max(0, water - slice);

    if (growth >= 1 - 1e-8) {
      growth = 1;
      if (autoHarvest && harvests < maxCycles) {
        harvests += 1;
        growth = 0;
      } else {
        if (!gecko) water = Math.max(0, water - timeLeft);
        break;
      }
    }
  }

  if (growth > 1) growth = 1;
  if (growth < 0) growth = 0;
  return {
    growth,
    waterSeconds: water,
    harvests,
    ripe: growth >= 1 - 1e-8,
  };
}

function emptyVisits() {
  return { heron: 0, iguana: 0, manatee: 0 };
}

export function simulateOffline(input) {
  const nowMs = input.nowMs;
  const lastMs = input.lastMs;
  const hammock = !!input.hammock;
  const cap = offlineCapSeconds(hammock);
  const rawElapsed = rawOfflineSeconds(nowMs, lastMs);
  const elapsed = Math.min(cap, rawElapsed);
  const gameTime = Number(input.gameTime) || 0;
  const gecko = !!input.gecko;
  const autoHarvest = !!input.basket;
  const butterflyLevel = input.butterflyLevel || 0;
  const birdBath = !!input.birdBath;
  const torches = !!input.torches;
  const plantsById = input.plantsById || {};
  const plots = (input.plots || []).map((p) => ({
    plantId: p.plantId || null,
    growth: Number(p.growth) || 0,
    waterSeconds: Number(p.waterSeconds) || 0,
  }));

  const harvestsByPlant = {};
  let plantCoins = 0;
  const slices = timeSlices(gameTime, elapsed);

  for (const slice of slices) {
    for (const plot of plots) {
      if (!plot.plantId) continue;
      const plant = plantsById[plot.plantId];
      if (!plant) continue;
      const shared = {
        raining: false,
        isNight: slice.isNight,
        torches,
        butterflyLevel,
        birdBath,
        extraMult: input.extraMult,
      };
      const stepped = advancePlot(plot, {
        dt: slice.seconds,
        growSeconds: plant.growSeconds,
        gecko,
        autoHarvest,
        wetMult: growthMultiplier({ ...shared, watered: true }),
        dryMult: growthMultiplier({ ...shared, watered: false }),
      });
      if (stepped.harvests > 0) {
        const pay = harvestPayout(plant.sell, {
          hummingbirdLevel: input.hummingbirdLevel || 0,
          flamingo: !!input.flamingo,
          torches,
          isNight: slice.isNight,
          boost: false,
        });
        plantCoins += pay * stepped.harvests;
        harvestsByPlant[plot.plantId] = (harvestsByPlant[plot.plantId] || 0) + stepped.harvests;
      }
      plot.growth = stepped.growth;
      plot.waterSeconds = stepped.waterSeconds;
    }
  }

  if (gecko) {
    for (const plot of plots) {
      const plant = plot.plantId ? plantsById[plot.plantId] : null;
      if (plant) plot.waterSeconds = waterDuration(plant.growSeconds);
    }
  }

  const visits = emptyVisits();
  let visitorCoins = 0;
  if (input.allowVisitorGifts && elapsed > 0) {
    for (const kind of Object.keys(VISITORS)) {
      const every = visitorEvery(kind, birdBath);
      const n = countArrivals(gameTime, elapsed, every);
      visits[kind] = n;
      visitorCoins += n * VISITORS[kind].gift;
    }
  }

  let ripeWaiting = 0;
  for (const plot of plots) {
    if (plot.plantId && plot.growth >= 1 - 1e-8) ripeWaiting += 1;
  }

  return {
    elapsed,
    rawElapsed,
    capped: rawElapsed > cap + 1e-6,
    coins: plantCoins + visitorCoins,
    plantCoins,
    visitorCoins,
    harvestsByPlant,
    visits,
    plots,
    ripeWaiting,
    gameTime: gameTime + elapsed,
    gecko,
    basket: autoHarvest,
    hammock,
  };
}

export function describeAway(result, nameOf) {
  const lines = [];
  if (!result || !(result.rawElapsed > 0)) {
    return { headline: "Welcome back", lines };
  }
  if (result.capped) {
    const hours = result.hammock ? 12 : 8;
    lines.push(`You were away longer than the yard stays busy. It kept growing for ${hours} hours, then rested.`);
    if (!result.hammock) {
      lines.push("A hammock stretches that quiet work to 12 hours.");
    }
  } else {
    lines.push(`The yard had ${formatSoft(result.elapsed)} to itself.`);
  }

  const totalHarvests = Object.values(result.harvestsByPlant || {}).reduce((a, b) => a + b, 0);
  if (totalHarvests > 0) {
    const coinBit = result.plantCoins > 0 ? ` for ${formatCoins(result.plantCoins)} coins` : "";
    lines.push(`The lanai basket gathered ${totalHarvests} harvest${totalHarvests === 1 ? "" : "s"}${coinBit}.`);
    const top = Object.entries(result.harvestsByPlant).sort((a, b) => b[1] - a[1]).slice(0, 3);
    for (const [id, n] of top) {
      const name = nameOf ? nameOf(id) : id;
      lines.push(`${name} × ${n}`);
    }
  } else if (result.ripeWaiting > 0) {
    lines.push(`${result.ripeWaiting} plant${result.ripeWaiting === 1 ? " is" : "s are"} in bloom and waiting for you.`);
    if (!result.basket) lines.push("A lanai basket would gather ripe plants next time you step away.");
  } else {
    lines.push("Everything is still quietly growing.");
  }

  if (result.gecko) lines.push("Pip kept the beds watered.");
  if (result.visits?.manatee) lines.push("The manatee drifted past the dock.");
  else if (result.visits?.heron) lines.push("A heron stood in the shallows.");
  else if (result.visits?.iguana) lines.push("The iguana sunned on the rock.");
  if (result.visitorCoins > 0) {
    lines.push(`Neighbors left ${formatCoins(result.visitorCoins)} coins by the seawall.`);
  }
  return { headline: "While you were away", lines };
}

function formatSoft(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 90) return `${s} seconds`;
  const minutes = Math.floor(s / 60);
  if (minutes < 60) return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return hours === 1 ? "1 hour" : `${hours} hours`;
  return `${hours}h ${rem}m`;
}
