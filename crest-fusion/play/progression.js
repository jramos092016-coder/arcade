/* Tunable idle pacing. Change numbers here only. */
(function(root){
var P = {
  costRate: 1.12,          // skill/gear cost r^level, kept inside 1.07-1.15
  milestoneEvery: 10,      // a visible x2 every this many levels
  milestoneMult: 2,
  prestigeLevel: 30,       // Crest Fusion opens here. Core stages stay free.
  prestigeK: 800000,       // p = floor(sqrt(lifetimeGold / K)); first fuse is after island 3
  prestigeAtk: 0.01,       // +1% attack per fusion point
  offlineIgnoreMin: 3,     // breaks shorter than this pay nothing
  questGoldShare: 0.35,    // quest gold is this share of the next upgrade, not a flat pile
  scarfStage: 5,           // Hero Scarf, earned
  royalStage: 10,          // Crest Royal, earned on the island-1 boss
  lossFlag: 5              // funnel: flag a stage after this many losses in a row
};
root.Game = root.Game || (typeof Game!=='undefined'?Game:null);
function install(Game){
  if(!Game || Game.__progress) return Game;
  Game.__progress = true;
  Game.PROGRESS = P;
  var proto = Game.prototype;
  var prevCost = Game.upCost;
  Game.upCost = function(base, lv, kind){
    var c = Game.CURVE[kind] || {g:P.costRate, every:P.milestoneEvery, jump:1.6};
    var rate = P.costRate;
    var every = P.milestoneEvery || c.every;
    return Math.round(base * Math.pow(rate, lv) * Math.pow(c.jump, Math.floor(lv / every)));
  };
  proto.skillPower = function(id){
    var lv = (this.s.skillLv && this.s.skillLv[id]) || 0;
    var miles = Math.floor(lv / P.milestoneEvery);
    return (1 + 0.1 * lv) * Math.pow(P.milestoneMult, miles);
  };
  proto.nextUpgradeCost = function(){
    var id = (this.s.equipped && this.s.equipped[0]) || 's1';
    return Game.upCost(100, (this.s.skillLv && this.s.skillLv[id]) || 0, 'skill');
  };
  proto.prestigePreview = function(){
    var life = this.s.lifetimeGold || 0;
    var points = Math.floor(Math.sqrt(life / P.prestigeK));
    var have = this.s.prestige || 0;
    return { points: points, atkPct: Math.round(points * P.prestigeAtk * 100), ready: this.s.lvl >= P.prestigeLevel && points > have, have: have };
  };
  proto.fusePrestige = function(){
    var v = this.prestigePreview();
    if(this.s.lvl < P.prestigeLevel) return { ok: false, reason: 'level' };
    if(v.points <= (this.s.prestige || 0)) return { ok: false, reason: 'none' };
    this.s.prestige = v.points;
    return { ok: true, points: v.points };
  };
  var oEarn = proto.earn;
  proto.earn = function(g){
    var r = oEarn.apply(this, arguments);
    this.s.lifetimeGold = (this.s.lifetimeGold || 0) + Math.max(0, g || 0);
    return r;
  };
  var oStats = proto.stats;
  proto.stats = function(){
    var b = oStats.call(this);
    var pnts = this.s.prestige || 0;
    if(pnts) b.atk = Math.round(b.atk * (1 + pnts * P.prestigeAtk));
    return b;
  };
  var oOff = proto.offline;
  proto.offline = function(now){
    var last = this.s.last == null ? now : this.s.last;
    var raw = now - last;
    if(raw >= 0 && raw < P.offlineIgnoreMin * 60000){
      this.s.last = now;
      return { minutes: 0, gold: 0, xp: 0, levelUps: 0, ignored: true, capped: false, halfMinutes: 0, slowMinutes: 0 };
    }
    var pd = this.s.passDays, bl = this.s.blessing;
    this.s.passDays = 0; this.s.blessing = false;
    var r;
    try { r = oOff.call(this, now); }
    finally { this.s.passDays = pd; this.s.blessing = bl; }
    return r;
  };
  var oClaim = proto.claimQuest;
  proto.claimQuest = function(i){
    var q = this.s.quests && this.s.quests.list[i];
    var before = this.s.gold;
    var r = oClaim.call(this, i);
    if(!r || !q) return r;
    var got = this.s.gold - before;
    var want = Math.max(1, Math.round(this.nextUpgradeCost() * P.questGoldShare * (q.goldMult || 1)));
    this.s.gold += (want - got);
    this.s.lifetimeGold = (this.s.lifetimeGold || 0) + Math.max(0, want - got);
    r.gold = want;
    return r;
  };
  var oFight = proto.fight;
  proto.fight = function(){
    var st = this.s.stage, pd = this.s.passDays;
    this.s.passDays = 0;
    var r;
    try { r = oFight.apply(this, arguments); }
    finally { this.s.passDays = pd; }
    var f = this.s.funnel = this.s.funnel || { lossStreak: 0, flagged: [] };
    if(r && r.win){
      if(f.lossStreak > P.lossFlag && f.flagged.indexOf(st) < 0) f.flagged.push(st);
      f.lossStreak = 0;
      if(st >= P.scarfStage && this.s.cosmetics.indexOf('Hero Scarf') < 0){ this.s.cosmetics.push('Hero Scarf'); r.outfit = r.outfit || 'Hero Scarf'; }
      if(st >= P.royalStage && r.enemy && r.enemy.boss && this.s.cosmetics.indexOf('Crest Royal') < 0){ this.s.cosmetics.push('Crest Royal'); r.outfit = 'Crest Royal'; }
    } else if(r) f.lossStreak = (f.lossStreak || 0) + 1;
    return r;
  };
  if(typeof prevCost === 'function') { /* kept for callers that captured the old reference */ }
  return Game;
}
if(root.Game) install(root.Game);
root.installProgression = install;
if(typeof module!=='undefined'&&module.exports)module.exports=install;
})(typeof globalThis!=='undefined'?globalThis:this);
