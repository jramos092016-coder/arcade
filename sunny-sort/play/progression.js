/* Tunable progression. Change numbers here; the game and tests read this object. */
(function (root) {
  var PROG = {
    starsPerLevel: 3,
    twoStarExtra: 3,
    gateFromBand: 4,
    gateRatio: 0.5,
    /* Proposal starting points. Omit a band to use floor(gateRatio * stars before that band). */
    gateStars: { 4: 12, 6: 24, 8: 36 },
    graceDays: 1,
    hintIdleMs: 20000,
    hintUndos: 2,
    endlessAfter: 30,
    greenhouseMinPar: 4,
    bands: [
      { id: 1, from: 1, to: 4, role: "teach" },
      { id: 2, from: 5, to: 8, role: "test" },
      { id: 3, from: 9, to: 12, role: "test" },
      { id: 4, from: 13, to: 16, role: "short" },
      { id: 5, from: 17, to: 20, role: "label" },
      { id: 6, from: 21, to: 24, role: "combine" },
      { id: 7, from: 25, to: 28, role: "lock" },
      { id: 8, from: 29, to: 30, role: "finale" }
    ]
  };
  function bandOf(levelNumber) {
    for (var i = 0; i < PROG.bands.length; i++) {
      var b = PROG.bands[i];
      if (levelNumber >= b.from && levelNumber <= b.to) return b;
    }
    return null;
  }
  function starsBefore(levelNumber) {
    return PROG.starsPerLevel * Math.max(0, levelNumber - 1);
  }
  function gateNeed(levelNumber) {
    var b = bandOf(levelNumber);
    if (!b || b.id < PROG.gateFromBand) return 0;
    if (PROG.gateStars && PROG.gateStars[b.id] != null) return PROG.gateStars[b.id];
    return Math.floor(PROG.gateRatio * starsBefore(b.from));
  }
  function bandOpen(levelNumber, stars) {
    return (stars || 0) >= gateNeed(levelNumber);
  }
  function starCount(moves, par) {
    if (moves <= par) return 3;
    if (moves <= par + PROG.twoStarExtra) return 2;
    return 1;
  }
  /* Consecutive play earns the streak and refreshes the grace day.
     One missed day spends the grace day. A longer gap starts over. */
  function nextStreak(today, last, streak, graceUsed) {
    if (!last || last === today) return { streak: last === today ? streak : Math.max(1, streak || 1), graceUsed: false };
    var prev = shiftDay(today, -1);
    if (last === prev) return { streak: (streak || 0) + 1, graceUsed: false };
    var grace = shiftDay(today, -(1 + (PROG.graceDays || 1)));
    if (!graceUsed && last === grace) return { streak: (streak || 0) + 1, graceUsed: true };
    return { streak: 1, graceUsed: false };
  }
  function shiftDay(ymd, delta) {
    var p = ymd.split("-");
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    d.setUTCDate(d.getUTCDate() + delta);
    var m = d.getUTCMonth() + 1, day = d.getUTCDate();
    return d.getUTCFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function themeAllowed(saved, ownsPots) {
    if (!ownsPots) return "terracotta";
    return saved || "terracotta";
  }
  function greenhouseAllowed(ownsGreenhouse) { return !!ownsGreenhouse; }
  var api = {
    PROG: PROG, bandOf: bandOf, starsBefore: starsBefore, gateNeed: gateNeed, bandOpen: bandOpen,
    starCount: starCount, nextStreak: nextStreak, themeAllowed: themeAllowed, greenhouseAllowed: greenhouseAllowed
  };
  if (typeof module !== "undefined") module.exports = api;
  root.SUNNY_PROGRESS = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
