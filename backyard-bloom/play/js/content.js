/**
 * Free catalog plus optional packs.
 * Bonus orchids copy a free plant's grow time and sell value, so they are not stronger.
 */

import { PLANTS, PLANTS_BY_ID } from "./data.js";

const ORCHID_PAIRS = [
  ["cattleya", "Cattleya", "pentas", "A ruffled orchid with the same pace as pentas.", "#f4b6d2", "#fff0f6", "#c45c9a"],
  ["dendrobium", "Dendrobium", "hibiscus", "Canes of bloom with the same pace as hibiscus.", "#f7e27a", "#fff6c9", "#d4a017"],
  ["vanda", "Vanda", "ixora", "Flat round flowers with the same pace as ixora.", "#c9b6ff", "#f3edff", "#7a5cff"],
  ["oncidium", "Oncidium", "bromeliad", "Dancing flowers with the same pace as a bromeliad.", "#ffd08a", "#fff1d6", "#e07a2f"],
  ["epidendrum", "Epidendrum", "gardenia", "Clustered orchids with the same pace as gardenia.", "#ffd0dc", "#fff5f7", "#e25b78"],
  ["brassavola", "Brassavola", "bird", "Night-scented orchids with the same pace as bird of paradise.", "#f7fff2", "#e7f6d4", "#8fbf78"],
];

export const ORCHID_PACK = ORCHID_PAIRS.map(([id, name, pairId, blurb, bloom, bloom2, center]) => {
  const pair = PLANTS_BY_ID[pairId];
  return {
    id,
    name,
    group: "Bonus",
    kind: "orchid",
    bonus: true,
    pairId,
    unlockCost: 0,
    growSeconds: pair.growSeconds,
    sell: pair.sell,
    leaf: "#2f7a45",
    bloom,
    bloom2,
    center,
    blurb,
  };
});

export const ORCHID_BY_ID = Object.fromEntries(ORCHID_PACK.map((plant) => [plant.id, plant]));

export const LANAI_DECOR = [
  { id: "chimes", name: "Shell chimes", effect: null, blurb: "A soft click in the afternoon breeze." },
  { id: "crate", name: "Citrus crate", effect: null, blurb: "An empty crate, painted mango orange." },
  { id: "chair", name: "Porch chair", effect: null, blurb: "A chair for looking at the canal." },
  { id: "lights", name: "String lights", effect: null, blurb: "Warm bulbs along the seawall." },
  { id: "mat", name: "Coir welcome mat", effect: null, blurb: "A mat by the door. Shoes optional." },
];

export const PACK_IDS = {
  orchids: "sunnyside.bloom.orchids",
  lanai: "sunnyside.bloom.lanai",
  supporter: "sunnyside.bloom.supporter",
};

export function catalogPlants(includeOrchids) {
  return includeOrchids ? PLANTS.concat(ORCHID_PACK) : PLANTS.slice();
}

export function plantById(id, includeOrchids) {
  return PLANTS_BY_ID[id] || (includeOrchids ? ORCHID_BY_ID[id] : null) || null;
}

export function isBonusPlant(id) {
  return !!ORCHID_BY_ID[id];
}
