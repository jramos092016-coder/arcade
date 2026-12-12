/* Tunable progression. Change the numbers here only. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Progress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var PROGRESS = {
    back10At: 10,
    back10Stars: 15,
    back5At: 15,
    back5Stars: 30,
    hintAfterStrokes: 6,
    skinEvery: 10,
    funnelMedianOver: 2,
    funnelChompRate: 0.5,
    bands: [
      { id: "A", name: "Tee-off", from: 0, to: 2, teach: "aim, bank, sand" },
      { id: "B", name: "Gators", from: 3, to: 5, teach: "still gator, then patrol" },
      { id: "C", name: "Mix", from: 6, to: 9, teach: "sand, gate, a breather, swamp" },
      { id: "D", name: "Keys", from: 10, to: 13, teach: "walls, two gators, mangrove" },
      { id: "E", name: "Everglades", from: 14, to: 17, teach: "hidden cup and narrows" },
      { id: "F", name: "Finale", from: 18, to: 19, teach: "moat, then the king" }
    ]
  };

  function starsNeeded(index) {
    if (index >= PROGRESS.back5At) return PROGRESS.back5Stars;
    if (index >= PROGRESS.back10At) return PROGRESS.back10Stars;
    return 0;
  }

  function lockReason(index, best, stars) {
    if (index > 0 && (best == null || best[index - 1] == null)) return "finish";
    if (stars < starsNeeded(index)) return "stars";
    return null;
  }

  function holeOpen(index, best, stars) {
    return lockReason(index, best, stars) == null;
  }

  function emptyFunnel() {
    return { attempts: 0, strokesList: [], chomps: 0, quits: 0 };
  }

  function median(list) {
    if (!list || !list.length) return null;
    var s = list.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  function funnelHot(funnel, par) {
    var med = median(funnel && funnel.strokesList);
    var attempts = funnel && funnel.attempts ? funnel.attempts : 0;
    var rate = attempts ? funnel.chomps / attempts : 0;
    return (med != null && med > par + PROGRESS.funnelMedianOver) || rate >= PROGRESS.funnelChompRate;
  }

  function recordBest(save, course, index, strokes) {
    var key = course === "cove" ? "best2" : "best";
    if (!save[key]) save[key] = {};
    if (save[key][index] == null || strokes < save[key][index]) save[key][index] = strokes;
    return key;
  }

  return {
    PROGRESS: PROGRESS,
    starsNeeded: starsNeeded,
    lockReason: lockReason,
    holeOpen: holeOpen,
    emptyFunnel: emptyFunnel,
    median: median,
    funnelHot: funnelHot,
    recordBest: recordBest
  };
});
