/**
 * Backyard Bloom catalog.
 * Thirty Florida backyard plants, beds, decorations, helpers, and goals.
 * Sunny Side Studios · MOA RAMOS INC.
 */

export const PLOT_COSTS = [
  0, 0, 0, 0,
  35, 80, 150, 260, 420, 680,
  1050, 1600, 2500, 3800, 5800,
  8800, 13000, 20000, 30000, 46000,
];

export const PLANTS = [
  { id: "basil", name: "Sweet Basil", group: "Herbs", kind: "herb", unlockCost: 0, growSeconds: 12, sell: 3, leaf: "#3e9a45", leaf2: "#b6e86a", blurb: "A porch-pot staple. Snip it and it comes right back." },
  { id: "mint", name: "Canal Mint", group: "Herbs", kind: "herb", unlockCost: 40, growSeconds: 16, sell: 5, leaf: "#2f9e78", leaf2: "#b8f0dc", blurb: "Cool leaves that like a damp Florida afternoon." },
  { id: "marigold", name: "Marigold", group: "Blooms", kind: "flower", unlockCost: 75, growSeconds: 20, sell: 7, leaf: "#3f8f3a", bloom: "#f0a202", bloom2: "#ffe08a", center: "#c4491d", blurb: "A sunny pom-pom that keeps the beds cheerful." },
  { id: "sunflower", name: "Sunflower", group: "Blooms", kind: "flower", unlockCost: 110, growSeconds: 26, sell: 10, leaf: "#4a8c32", bloom: "#ffcf33", bloom2: "#fff0a8", center: "#6b3a1f", blurb: "Faces the light over the seawall." },
  { id: "rosemary", name: "Rosemary", group: "Herbs", kind: "herb", unlockCost: 150, growSeconds: 24, sell: 10, leaf: "#3d6b55", leaf2: "#c5e6d4", blurb: "Needle leaves for slow Sunday cooking." },
  { id: "pentas", name: "Pentas", group: "Blooms", kind: "flower", unlockCost: 300, growSeconds: 32, sell: 14, leaf: "#2f7a40", bloom: "#ef5b8c", bloom2: "#ffd0e0", center: "#fff4f8", blurb: "Starry clusters that butterflies actually visit." },
  { id: "hibiscus", name: "Hibiscus", group: "Blooms", kind: "shrub", unlockCost: 380, growSeconds: 40, sell: 20, leaf: "#1f7a43", bloom: "#e4376a", bloom2: "#ffb3c7", center: "#ffd23f", blurb: "The five-petal bloom of a Gulf porch." },
  { id: "aloe", name: "Aloe", group: "Herbs", kind: "rosette", unlockCost: 540, growSeconds: 50, sell: 28, leaf: "#8fbf78", leaf2: "#e7f6d4", blurb: "Plump leaves full of cool gel." },
  { id: "ixora", name: "Ixora", group: "Blooms", kind: "shrub", unlockCost: 1080, growSeconds: 55, sell: 34, leaf: "#246b3a", bloom: "#ff5a36", bloom2: "#ffc2ad", center: "#ffe08a", blurb: "Tight bunches of flame-colored flowers." },
  { id: "croton", name: "Croton", group: "Blooms", kind: "shrub", unlockCost: 1480, growSeconds: 60, sell: 42, leaf: "#d4a017", leaf2: "#e3503e", bloom: "#f2d15a", blurb: "Painted leaves in mango yellow and chili red." },
  { id: "firebush", name: "Firebush", group: "Blooms", kind: "shrub", unlockCost: 2000, growSeconds: 70, sell: 54, leaf: "#3c7a38", bloom: "#ff6b2c", bloom2: "#ffd0a8", blurb: "Hummingbirds treat this like a diner." },
  { id: "bromeliad", name: "Bromeliad", group: "Blooms", kind: "rosette", unlockCost: 2600, growSeconds: 85, sell: 74, leaf: "#1e8a55", leaf2: "#d8f5e4", bloom: "#e23b6a", blurb: "A cup of leaves with a bright center." },
  { id: "gardenia", name: "Gardenia", group: "Blooms", kind: "shrub", unlockCost: 4600, growSeconds: 95, sell: 93, leaf: "#1d6840", bloom: "#fffdf8", bloom2: "#f4ead4", center: "#ffe9a0", blurb: "Cream blossoms with an evening perfume." },
  { id: "orchid", name: "Moth Orchid", group: "Blooms", kind: "orchid", unlockCost: 6450, growSeconds: 110, sell: 120, leaf: "#3e8f55", bloom: "#f7ecff", bloom2: "#e0b6f5", center: "#c45cff", blurb: "A windowsill orchid that liked the yard better." },
  { id: "jasmine", name: "Star Jasmine", group: "Vines", kind: "vine", unlockCost: 8650, growSeconds: 105, sell: 128, leaf: "#2c7a45", bloom: "#fffef8", bloom2: "#fff3c4", center: "#ffe08a", blurb: "A trellis of tiny white stars." },
  { id: "bird", name: "Bird of Paradise", group: "Blooms", kind: "flower", unlockCost: 11250, growSeconds: 140, sell: 192, leaf: "#1f6e4a", bloom: "#ff8a1e", bloom2: "#3d6adf", center: "#ffd23f", blurb: "A crane-shaped bloom above paddle leaves." },
  { id: "plumeria", name: "Plumeria", group: "Trees", kind: "tree", unlockCost: 18450, growSeconds: 160, sell: 245, leaf: "#3a8f4e", bloom: "#fff0ea", bloom2: "#ffd0e0", center: "#ffb703", blurb: "Pinwheel flowers on a small leaning tree." },
  { id: "bougainvillea", name: "Bougainvillea", group: "Vines", kind: "vine", unlockCost: 23000, growSeconds: 150, sell: 257, leaf: "#2f7a3e", bloom: "#d6336c", bloom2: "#ffb3cc", blurb: "Paper bracts spilling over a trellis." },
  { id: "keylime", name: "Key Lime", group: "Trees", kind: "tree", unlockCost: 29000, growSeconds: 200, sell: 384, leaf: "#2e8a3c", bloom: "#fff6d8", fruit: "#c6e04a", blurb: "Tart little limes for a Saturday pie." },
  { id: "papaya", name: "Papaya", group: "Trees", kind: "palm", unlockCost: 39000, growSeconds: 220, sell: 474, leaf: "#2f9a48", fruit: "#f4a259", bloom: "#fff4d0", blurb: "Fruit tucked under a soft crown of leaves." },
  { id: "guava", name: "Guava", group: "Trees", kind: "tree", unlockCost: 58000, growSeconds: 240, sell: 579, leaf: "#3c7a40", fruit: "#d6e27a", bloom: "#fff", blurb: "Round fruit with a pink secret inside." },
  { id: "orange", name: "Orange", group: "Trees", kind: "tree", unlockCost: 74000, growSeconds: 280, sell: 756, leaf: "#2f7d34", fruit: "#f18f01", bloom: "#fff", blurb: "A backyard tree doing what Florida does best." },
  { id: "banana", name: "Banana", group: "Trees", kind: "palm", unlockCost: 93000, growSeconds: 300, sell: 908, leaf: "#3cb44b", fruit: "#ffe14a", bloom: "#f4e18a", blurb: "Broad leaves and a hand of small sweet fruit." },
  { id: "passion", name: "Passionfruit", group: "Vines", kind: "vine", unlockCost: 116000, growSeconds: 330, sell: 1118, leaf: "#2d7a3a", bloom: "#7b4b9a", bloom2: "#f4f0ff", center: "#f4d35e", fruit: "#c6a15b", blurb: "A wild vine with clockwork flowers." },
  { id: "grapefruit", name: "Grapefruit", group: "Trees", kind: "tree", unlockCost: 165000, growSeconds: 360, sell: 1366, leaf: "#347a38", fruit: "#f2c14e", bloom: "#fff", blurb: "Heavy golden fruit on a sturdy tree." },
  { id: "seagrape", name: "Sea Grape", group: "Trees", kind: "tree", unlockCost: 205000, growSeconds: 340, sell: 1445, leaf: "#6aaa58", leaf2: "#c4494a", fruit: "#f4f0ea", blurb: "Round leaves that blush near the salt air." },
  { id: "mango", name: "Mango", group: "Trees", kind: "tree", unlockCost: 252000, growSeconds: 420, sell: 1999, leaf: "#1f7a32", fruit: "#f4a300", bloom: "#ffe08a", blurb: "The prize of a summer backyard." },
  { id: "avocado", name: "Avocado", group: "Trees", kind: "tree", unlockCost: 308000, growSeconds: 480, sell: 2559, leaf: "#2a6b3c", fruit: "#6b8f4e", bloom: "#e8f5d8", blurb: "A patient tree with pebbled green fruit." },
  { id: "coconut", name: "Coconut Palm", group: "Trees", kind: "palm", unlockCost: 448000, growSeconds: 540, sell: 3224, leaf: "#2f8a45", fruit: "#8d6a45", bloom: "#f6f1e4", blurb: "Tall fronds over the canal, fruit like wooden moons." },
  { id: "poinciana", name: "Royal Poinciana", group: "Trees", kind: "tree", unlockCost: 573000, growSeconds: 640, sell: 4280, leaf: "#3a8f46", bloom: "#ef3d3d", bloom2: "#ffb703", blurb: "A spreading crown of flame. The yard's long goal." },
];

export const PLANT_IDS = PLANTS.map((p) => p.id);
export const PLANTS_BY_ID = Object.fromEntries(PLANTS.map((p) => [p.id, p]));

export const DECOR = [
  { id: "flamingo", name: "Flamingo Ornament", cost: 180, effect: "+5% coins", blurb: "Pink plastic with a sincere heart. Every harvest pays a little more." },
  { id: "hammock", name: "Striped Hammock", cost: 1200, effect: "12h away", blurb: "For slow afternoons. The yard keeps growing for up to 12 hours while you are gone." },
  { id: "birdbath", name: "Bird Bath", cost: 3600, effect: "+4% growth", blurb: "Herons and neighbors stop by more often, and the beds grow a little faster." },
  { id: "torches", name: "Tiki Torches", cost: 8800, effect: "Gentle nights", blurb: "Warm light after dusk. Nights no longer slow the garden, and night harvests pay a little more." },
];

export const BASKET = {
  id: "basket",
  name: "Lanai Basket",
  cost: 5200,
  blurb: "While you are away, ripe plants are gathered and start growing again.",
};

export const HELPERS = [
  {
    id: "gecko",
    name: "Pip the Gecko",
    blurb: "Patrols the beds and waters them, including while you are away.",
    costs: [450, 1400, 4200],
    tiers: ["Waters a bed every few seconds.", "Waters faster.", "Keeps every bed watered."],
  },
  {
    id: "butterfly",
    name: "Luna the Butterfly",
    blurb: "A calm flutter that helps the whole yard bloom faster.",
    costs: [1800, 6500, 16000],
    tiers: ["+12% growth.", "+24% growth.", "+36% growth."],
  },
  {
    id: "hummingbird",
    name: "Ruby the Hummingbird",
    blurb: "Visits the flowers and makes each harvest a little richer.",
    costs: [7500, 22000, 60000],
    tiers: ["+8% coins, and sometimes hurries a bloom.", "+16% coins.", "+24% coins."],
  },
];

const FRUIT_IDS = ["keylime", "papaya", "guava", "orange", "banana", "grapefruit", "mango", "avocado", "coconut"];

export const ACHIEVEMENTS = [
  { id: "first-plant", name: "First Sprout", desc: "Plant something in the yard.", test: (s) => s.stats.planted >= 1 },
  { id: "first-harvest", name: "First Bloom", desc: "Harvest a plant.", test: (s) => s.stats.harvested >= 1 },
  { id: "harvest-25", name: "Green Thumb", desc: "Harvest 25 times.", test: (s) => s.stats.harvested >= 25, progress: (s) => [s.stats.harvested, 25] },
  { id: "harvest-100", name: "Basket Day", desc: "Harvest 100 times.", test: (s) => s.stats.harvested >= 100, progress: (s) => [s.stats.harvested, 100] },
  { id: "harvest-500", name: "Porch Market", desc: "Harvest 500 times.", test: (s) => s.stats.harvested >= 500, progress: (s) => [s.stats.harvested, 500] },
  { id: "earn-500", name: "Lemonade Coins", desc: "Earn 500 coins in total.", test: (s) => s.stats.earned >= 500, progress: (s) => [s.stats.earned, 500] },
  { id: "earn-5000", name: "Porch Purse", desc: "Earn 5,000 coins.", test: (s) => s.stats.earned >= 5000, progress: (s) => [s.stats.earned, 5000] },
  { id: "earn-50000", name: "Canal Fortune", desc: "Earn 50,000 coins.", test: (s) => s.stats.earned >= 50000, progress: (s) => [s.stats.earned, 50000] },
  { id: "earn-500000", name: "Neighborhood Legend", desc: "Earn 500,000 coins.", test: (s) => s.stats.earned >= 500000, progress: (s) => [s.stats.earned, 500000] },
  { id: "herbs", name: "Herb Patch", desc: "Harvest basil, mint, and rosemary.", test: (s) => ["basil", "mint", "rosemary"].every((id) => (s.stats.harvests[id] || 0) >= 1) },
  { id: "orchard", name: "Orchard Gate", desc: "Harvest a fruit tree.", test: (s) => FRUIT_IDS.some((id) => (s.stats.harvests[id] || 0) >= 1) },
  { id: "journal", name: "Tropical Journal", desc: "Harvest all 30 plants at least once.", test: (s) => PLANT_IDS.every((id) => (s.stats.harvests[id] || 0) >= 1), progress: (s) => [PLANT_IDS.filter((id) => (s.stats.harvests[id] || 0) >= 1).length, 30] },
  { id: "plots", name: "Full Yard", desc: "Open every garden bed.", test: (s) => s.unlockedPlots >= 20, progress: (s) => [s.unlockedPlots, 20] },
  { id: "flamingo", name: "Flamingo Friday", desc: "Set out the flamingo.", test: (s) => !!s.decor.flamingo },
  { id: "hammock", name: "Siesta", desc: "Hang the hammock.", test: (s) => !!s.decor.hammock },
  { id: "night", name: "Night Bloom", desc: "Harvest after dark.", test: (s) => s.stats.nightHarvests >= 1 },
  { id: "rain", name: "Rain Kiss", desc: "Harvest during a sun shower.", test: (s) => s.stats.rainHarvests >= 1 },
  { id: "gecko", name: "Gecko Friend", desc: "Welcome Pip the gecko.", test: (s) => s.helpers.gecko >= 1 },
  { id: "wings", name: "Winged Help", desc: "Welcome both Luna and Ruby.", test: (s) => s.helpers.butterfly >= 1 && s.helpers.hummingbird >= 1 },
  { id: "away", name: "Welcome Back", desc: "Return after time away.", test: (s) => s.stats.awayVisits >= 1 },
  { id: "manatee", name: "Manatee Wave", desc: "Spot the manatee in the canal.", test: (s) => (s.stats.visitors.manatee || 0) >= 1 },
  { id: "iguana", name: "Porch Iguana", desc: "Meet the friendly iguana.", test: (s) => (s.stats.visitors.iguana || 0) >= 1 },
  { id: "heron", name: "Heron Watch", desc: "Watch a heron in the shallows.", test: (s) => (s.stats.visitors.heron || 0) >= 1 },
  { id: "beloved", name: "Beloved Plant", desc: "Earn three stars on any plant.", test: (s) => Object.values(s.stats.harvests).some((n) => n >= 15) },
  { id: "torches", name: "Torchlight", desc: "Light the torches and harvest at night.", test: (s) => !!s.decor.torches && s.stats.nightHarvests >= 1 },
  { id: "sunrow", name: "Sunflower Row", desc: "Grow four sunflowers at once.", test: (s) => s.plots.filter((p) => p.plantId === "sunflower").length >= 4 },
];

export function pendingAchievements(state) {
  const have = state.achievements || {};
  return ACHIEVEMENTS.filter((a) => !have[a.id] && a.test(state));
}

export function helperUpgradeCost(id, currentLevel) {
  const helper = HELPERS.find((h) => h.id === id);
  if (!helper) return null;
  if (currentLevel < 0 || currentLevel >= helper.costs.length) return null;
  return helper.costs[currentLevel];
}
