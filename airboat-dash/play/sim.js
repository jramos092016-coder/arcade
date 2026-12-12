// Airboat Dash core. Speed tiers and obstacle bands come from progression.js.
(function (root) {
  const W = 360, H = 640, LANES = 4, LW = 70, X0 = 40, BOAT_Y = 520;
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function laneX(l) { return X0 + LW * l + LW / 2; }
  function make(seed) {
    return { seed: seed, R: rng(seed), t: 0, lane: 1, x: laneX(1), speed: 220, dist: 0, objs: [], spawn: 0, score: 0, mangos: 0, alive: true, boost: 0, rows: 0, cause: "", river: "day", introRamp: false };
  }
  function steer(st, d) { st.lane = Math.max(0, Math.min(LANES - 1, st.lane + d)); }
  function ppm() {
    return (root.ADProgress && root.ADProgress.cfg && root.ADProgress.cfg.pixelsPerMeter) || 10;
  }
  function speedAt(t) {
    if (root.ADProgress && root.ADProgress.speedAt) return root.ADProgress.speedAt(t);
    return Math.min(560, 220 + t * 6);
  }
  function pick(R, list) { return list[Math.min(list.length - 1, Math.floor(R() * list.length))]; }
  function spawnRow(st) {
    const R = st.R;
    const clearAt = (root.ADProgress && root.ADProgress.cfg && root.ADProgress.cfg.teachClearSeconds) || 10;
    if (!st.introRamp && st.t >= clearAt) {
      st.introRamp = true;
      st.rows = (st.rows || 0) + 1;
      st.objs.push({ k: "ramp", l: st.lane, y: -40 });
      return;
    }
    const band = root.ADProgress && root.ADProgress.bandFor
      ? root.ADProgress.bandFor(st.dist / ppm(), st.t, st.river || "day")
      : null;
    const hazardP = band ? band.hazardP : 0.42;
    let hazards = band ? band.hazards.slice() : ["gator", "log"];
    const openingUntil = (root.ADProgress && root.ADProgress.cfg && root.ADProgress.cfg.openingSeconds) || 15;
    if (st.t < openingUntil) hazards = [];
    const pickups = band ? band.pickups : ["mango", "ramp"];
    st.rows = (st.rows || 0) + 1;
    const breather = band && band.breatherEvery && st.rows % band.breatherEvery === 0;
    const free = st.free = Math.max(0, Math.min(LANES - 1, (st.free == null ? 1 : st.free) + Math.floor(R() * 3) - 1));
    for (let l = 0; l < LANES; l++) {
      if (l === free) {
        if (!breather && pickups.length && R() < 0.45) st.objs.push({ k: pick(R, pickups), l: l, y: -40 });
        continue;
      }
      if (breather || !hazards.length) continue;
      if (R() < hazardP) st.objs.push({ k: pick(R, hazards), l: l, y: -40 });
    }
  }
  function step(st, dt) {
    if (!st.alive) return st;
    st.t += dt;
    const tx = laneX(st.lane);
    if (!st.xLock) st.x += (tx - st.x) * Math.min(1, dt * 14);
    st.speed = speedAt(st.t) * (st.boost > 0 ? 1.5 : 1);
    st.boost = Math.max(0, st.boost - dt);
    const dy = st.speed * dt;
    st.dist += dy;
    st.score = Math.floor(st.dist / ppm()) + st.mangos * 25;
    st.spawn -= dy;
    if (st.spawn <= 0) { spawnRow(st); st.spawn = 170 + st.R() * 80; }
    for (const o of st.objs) {
      o.y += dy;
      if (o.hit) continue;
      const ox = laneX(o.l);
      if (Math.abs(o.y - BOAT_Y) < 34 && Math.abs(ox - st.x) < 38) {
        o.hit = 1;
        if (o.k === "mango") st.mangos++;
        else if (o.k === "ramp") st.boost = 1.5;
        else if (st.boost <= 0) { st.alive = false; st.cause = o.k; }
      }
    }
    st.objs = st.objs.filter(function (o) {
      return o.y < H + 60 && !(o.hit && (o.k === "mango" || o.k === "ramp"));
    });
    return st;
  }
  const api = { W: W, H: H, LANES: LANES, LW: LW, X0: X0, BOAT_Y: BOAT_Y, rng: rng, laneX: laneX, make: make, steer: steer, step: step, spawnRow: spawnRow, speedAt: speedAt };
  if (typeof module !== "undefined") module.exports = api; else root.AD = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
