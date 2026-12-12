/**
 * Tune pacing here. Costs in data.js stay as they are.
 * Milestone rewards are visitors only. They do not pay coins or change rates.
 */

export const PROGRESSION = {
  milestoneBeds: [5, 10, 15, 20],
  milestonePlantEvery: 5,
  mintGiftFactor: 0.5,
  heirloomHarvests: 15,
  journalSize: 30,
  dayOnePlantTarget: 12,
  weekPlantTarget: 30,
  dailyGiftCoins: 5,
  firstHarvestSeconds: 15,
  newSeason: {
    enabled: true,
    requiresPlant: "poinciana",
    coinDivisor: 1e6,
    growthPerStep: 0.1,
  },
};

export const MILESTONE_GUESTS = {
  "bed-5": "A painted bunting",
  "bed-10": "A white peacock",
  "bed-15": "A roseate spoonbill",
  "bed-20": "A swallow-tailed kite",
  "plants-5": "A zebra longwing",
  "plants-10": "A gulf fritillary",
  "plants-15": "A mangrove skipper",
  "plants-20": "A malachite butterfly",
  "plants-25": "A red-spotted purple",
  "plants-30": "A Florida white",
};

export function mintPrice(baseCost, mintGift) {
  if (!mintGift) return baseCost;
  return Math.max(0, Math.floor(baseCost * PROGRESSION.mintGiftFactor));
}

export function plantUnlockPrice(plant, mintGift) {
  if (!plant) return 0;
  if (plant.id === "mint") return mintPrice(plant.unlockCost, mintGift);
  return plant.unlockCost;
}

export function unlockedPlantCount(state, freeIds) {
  return freeIds.filter((id) => state.unlockedPlants[id]).length;
}

export function nextGoal(state, { plants, helpers, plotCosts, helperCost, freeIds }) {
  const choices = [];
  if (state.unlockedPlots < plotCosts.length) {
    choices.push({
      kind: "bed",
      name: `Bed ${state.unlockedPlots + 1}`,
      cost: plotCosts[state.unlockedPlots],
    });
  }
  const locked = plants
    .filter((plant) => freeIds.includes(plant.id) && !state.unlockedPlants[plant.id])
    .map((plant) => ({
      kind: "plant",
      name: plant.name,
      cost: plantUnlockPrice(plant, state.mintGift),
    }))
    .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  if (locked[0]) choices.push(locked[0]);
  for (const helper of helpers) {
    const cost = helperCost(helper.id, state.helpers[helper.id] || 0);
    if (cost == null) continue;
    choices.push({ kind: "helper", name: helper.name, cost });
  }
  choices.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  return choices[0] || null;
}

export function pendingMilestones(state, freeIds) {
  const have = state.milestones || {};
  const pending = [];
  for (const bed of PROGRESSION.milestoneBeds) {
    const id = `bed-${bed}`;
    if (!have[id] && state.unlockedPlots >= bed) pending.push({ id, guest: MILESTONE_GUESTS[id] });
  }
  const plants = unlockedPlantCount(state, freeIds);
  const step = PROGRESSION.milestonePlantEvery;
  for (let n = step; n <= freeIds.length; n += step) {
    const id = `plants-${n}`;
    if (!have[id] && plants >= n) pending.push({ id, guest: MILESTONE_GUESTS[id] });
  }
  return pending;
}

export function isHeirloom(harvests) {
  return (Number(harvests) || 0) >= PROGRESSION.heirloomHarvests;
}

export function heirloomCount(harvests, freeIds) {
  return freeIds.filter((id) => isHeirloom(harvests[id])).length;
}

export function seasonSteps(lifetimeCoins) {
  const coins = Number(lifetimeCoins) || 0;
  const divisor = PROGRESSION.newSeason.coinDivisor;
  if (!(coins > 0) || !(divisor > 0)) return 0;
  return Math.floor(Math.sqrt(coins / divisor));
}

export function seasonGrowthMultiplier(season, lifetimeCoins) {
  const n = Math.max(0, Math.floor(Number(season) || 0));
  if (!PROGRESSION.newSeason.enabled || n < 1) return 1;
  return 1 + seasonSteps(lifetimeCoins) * PROGRESSION.newSeason.growthPerStep;
}

export function dayKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

/** First visit records the day and gives nothing. Later days give the same small gift, even after a gap. */
export function takeDailyGift(lastDay, today, coins) {
  const amount = Math.max(0, Math.floor(Number(coins) || 0));
  if (!today) return { grant: false, day: lastDay || "", coins: 0 };
  if (!lastDay) return { grant: false, day: today, coins: 0 };
  if (lastDay === today) return { grant: false, day: today, coins: 0 };
  return { grant: true, day: today, coins: amount };
}

export function canStartSeason(state) {
  if (!PROGRESSION.newSeason.enabled) return false;
  const id = PROGRESSION.newSeason.requiresPlant;
  return (state.stats.harvests[id] || 0) >= 1;
}
