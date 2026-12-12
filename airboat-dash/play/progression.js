/* Airboat Dash progression. Tune the numbers in cfg only. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ADProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var cfg = {
    pixelsPerMeter: 10,
    teachClearSeconds: 10,
    openingSeconds: 15,
    breatherEvery: 9,
    nightFrom: "twist",
    nightHazards: ["lantern", "stump"],
    missionSlots: 3,
    rankSkinEvery: 15,
    speed: {
      start: 220,
      cap: 520,
      tiers: [
        { until: 300, accel: 14 },
        { until: 400, accel: 8 },
        { until: 480, accel: 4 },
        { until: 520, accel: 2 }
      ]
    },
    bands: [
      { id: "teach", until: 300, hazards: ["log"], pickups: [], hazardP: 0.42 },
      { id: "test", until: 800, hazards: ["log"], pickups: ["mango"], hazardP: 0.25 },
      { id: "twist", until: 1500, hazards: ["log", "gator"], pickups: ["mango"], hazardP: 0.32 },
      { id: "pressure", until: 2500, hazards: ["log", "gator"], pickups: ["mango", "ramp"], hazardP: 0.38 },
      { id: "mastery", until: Infinity, hazards: ["log", "gator"], pickups: ["mango", "ramp"], hazardP: 0.42 }
    ],
    missions: [
      { id: "m_reach_200", type: "distance", n: 200, text: "Reach 200 m" },
      { id: "m_mango_3", type: "mangoes", n: 3, text: "Collect 3 mangoes in one run" },
      { id: "m_lane_400", type: "lane_hold", n: 400, text: "Travel 400 m without changing lanes" },
      { id: "m_reach_500", type: "distance", n: 500, text: "Reach 500 m" },
      { id: "m_boost", type: "boosts", n: 1, text: "Hit a boost ramp" },
      { id: "m_mango_8", type: "mangoes", n: 8, text: "Collect 8 mangoes in one run" },
      { id: "m_reach_1000", type: "distance", n: 1000, text: "Reach 1000 m" },
      { id: "m_mango_20", type: "mangoes", n: 20, text: "Collect 20 mangoes in one run" },
      { id: "m_reach_1500", type: "distance", n: 1500, text: "Reach 1500 m" },
      { id: "m_reach_2500", type: "distance", n: 2500, text: "Reach 2500 m" }
    ],
    mangoSkins: [
      { id: "swamp", name: "Swamp", cost: 50 },
      { id: "flamingo", name: "Flamingo", cost: 150 },
      { id: "police", name: "Stripe", cost: 300 }
    ],
    rankSkins: [
      { id: "reed", name: "Reed", stars: 15 },
      { id: "sunset", name: "Sunset", stars: 30 },
      { id: "heron", name: "Heron", stars: 45 }
    ],
    paidSkins: [
      { id: "lantern", name: "Lantern" },
      { id: "ivory", name: "Ivory" },
      { id: "violet", name: "Violet" },
      { id: "gold", name: "Gold" },
      { id: "coral", name: "Coral" },
      { id: "moss", name: "Moss" }
    ],
    wakes: [
      { id: "spark", name: "Spark" },
      { id: "ribbon", name: "Ribbon" },
      { id: "ring", name: "Ring" }
    ]
  };

  function speedAt(t) {
    var v = cfg.speed.start;
    var left = t;
    var tiers = cfg.speed.tiers;
    for (var i = 0; i < tiers.length; i++) {
      var dv = tiers[i].until - v;
      if (dv <= 0) continue;
      var dt = dv / tiers[i].accel;
      if (left <= dt) return v + left * tiers[i].accel;
      v = tiers[i].until;
      left -= dt;
    }
    return cfg.speed.cap;
  }

  function bandIndex(id) {
    for (var i = 0; i < cfg.bands.length; i++) if (cfg.bands[i].id === id) return i;
    return 0;
  }

  function bandFor(meters, t, river) {
    var band = cfg.bands[cfg.bands.length - 1];
    for (var i = 0; i < cfg.bands.length; i++) {
      if (meters < cfg.bands[i].until) { band = cfg.bands[i]; break; }
    }
    var hazards = band.hazards.slice();
    var pickups = band.pickups.slice();
    if (t < cfg.teachClearSeconds) hazards = [];
    if (river === "night" && hazards.length && bandIndex(band.id) >= bandIndex(cfg.nightFrom)) {
      hazards = hazards.concat(cfg.nightHazards);
    }
    return {
      id: band.id,
      hazardP: band.hazardP,
      hazards: hazards,
      pickups: pickups,
      breatherEvery: band.id === "mastery" ? cfg.breatherEvery : 0
    };
  }

  function activeMissions(done) {
    var have = {};
    (done || []).forEach(function (id) { have[id] = true; });
    var out = [];
    for (var i = 0; i < cfg.missions.length && out.length < cfg.missionSlots; i++) {
      if (!have[cfg.missions[i].id]) out.push(cfg.missions[i]);
    }
    return out;
  }

  function unlockedRankSkins(stars) {
    return cfg.rankSkins.filter(function (s) { return stars >= s.stars; });
  }

  function deathSpikes(bins) {
    var keys = Object.keys(bins || {}).map(Number).sort(function (a, b) { return a - b; });
    var spikes = [];
    keys.forEach(function (k) {
      var left = bins[k - 100] || 0;
      var right = bins[k + 100] || 0;
      var neigh = (left + right) / 2;
      if (neigh > 0 && bins[k] > 2 * neigh) spikes.push(k);
    });
    return spikes;
  }

  function recordDeath(funnel, meters, cause, time) {
    var bin = Math.floor(meters / 100) * 100;
    var next = {
      runs: (funnel && funnel.runs ? funnel.runs : []).concat([{ distance: meters, cause: cause || "unknown", time: time }]),
      bins: Object.assign({}, funnel && funnel.bins)
    };
    next.bins[bin] = (next.bins[bin] || 0) + 1;
    next.spikes = deathSpikes(next.bins);
    return next;
  }

  return {
    cfg: cfg,
    speedAt: speedAt,
    bandFor: bandFor,
    activeMissions: activeMissions,
    unlockedRankSkins: unlockedRankSkins,
    deathSpikes: deathSpikes,
    recordDeath: recordDeath
  };
});
