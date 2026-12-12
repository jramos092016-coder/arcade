// Crest Fusion launch layer: IDEAS_ROUND3 specs 1-4 + IDEAS_ROUND4 launch rules. Deterministic, offline, node-testable.
(function(root){var Game=typeof module!=='undefined'?require('./features.js'):root.Game,P=Game.prototype;
function F(g){var f=g.fx();f.l=f.l||{lostBonus:0,notifDay:null,notified:false,losses:{},days:[],bal:Game.BALANCE_VER};return f.l}
P.lx=function(){return F(this)};
// R3-1 Visible offline cap. capMs() is the single source of truth for both the meter and the offline calc.
P.capMs=function(){return (12+(F(this).lostBonus?1:0))*36e5};
P.offlineMeter=function(now){var away=Math.max(0,now-(this.s.last==null?now:this.s.last)),cap=this.capMs();/* r6: cap is now only the bag-reminder point; nothing is lost past it */return{ms:away,cap:cap,pct:Math.min(1,away/cap),full:away>=cap,lostMs:0}};
var oOff=P.offline;P.offline=function(now){var l=F(this),m=this.offlineMeter(now),cap=this.capMs(),used=l.lostBonus;
 // r6: logic.js offline is uncapped, so this layer only reports meter values.
 var r=oOff.call(this,now),extra=0;/* r6: offline is uncapped in logic.js, nothing extra to credit and nothing lost */
 if(extra>0){var mins=Math.floor(extra/6e4),rt=this.offlineRate();var q=Game.IDLE_LATE_RATE==null?1:Game.IDLE_LATE_RATE,gg=Math.round(rt.gold*mins/60*q),xx=Math.round(rt.xp*mins/60*q);this.earn(gg);r.levelUps+=this.gainXP(xx);r.gold+=gg;r.xp+=xx}
 r.countedMs=m.ms;r.lostMs=0;if(used)l.lostBonus=0;if(m.lostMs>0&&!used)l.lostBonus=1;l.notified=false;return r};
// Opt-in local notifications: only "bag full" and "daily reset", at most one per day, at most one bag notice per absence.
P.notifyPlan=function(now,optIn){if(!optIn)return null;var l=F(this),day=Game.localDay(now);if(l.notifDay===day)return null;var m=this.offlineMeter(now);
 if(!l.notified&&m.pct>=0.9){l.notified=true;l.notifDay=day;return{kind:'bagFull',text:"Sir Waffles has a full day of loot waiting!"}}return null};
P.scheduleFor=function(now,optIn){if(!optIn)return[];var cap=this.capMs(),t=(this.s.last||now)+cap*0.9,nextReset=(Game.localDay(now)+1)*864e5+new Date(now).getTimezoneOffset()*6e4;
 var a=[{kind:'bagFull',at:t,text:"Sir Waffles has a full day of loot waiting!"},{kind:'daily',at:nextReset+9*36e5,text:'New daily quests are ready (5 minutes).'}].sort(function(x,y){return x.at-y.at});return [a[0]]}; // one per day max
// R3-2 Power spike at every island boss (permanent, visible). +40% damage each => next stages ~29% faster to clear.
Game.SPIKES=[{boss:10,name:'Combo tier II',text:"+40% damage, +30% toughness (combos tier II)"},{boss:20,name:'Teammate assist',text:'Your teammate joins every attack (+40% damage, +30% toughness)'},{boss:30,name:'Crest awakening',text:'+40% damage, +30% toughness'}];Game.SPIKE_ATK=1.4;Game.SPIKE_HP=1.3;
P.spikes=function(){var s=this.s;return Game.SPIKES.filter(function(x){return s.stage>x.boss})};
// Applied as a final-damage multiplier (equivalent to enemy HP / 1.4 per spike) so every pair gains the same ~29%, regardless of DEF math.
var oEn=P.enemy;P.enemy=function(st){var e=oEn.call(this,st),n=this.noSpikes?0:Game.SPIKES.filter(function(x){return st>x.boss&&this.s.stage>x.boss},this).length;if(n){e.hp=Math.max(1,Math.round(e.hp/Math.pow(Game.SPIKE_ATK,n)));e.atk=Math.max(1,Math.round(e.atk/Math.pow(Game.SPIKE_HP,n)))}return e};
P.dmgMult=function(){return Math.pow(Game.SPIKE_ATK,this.spikes().length)};
var oFi=P.fight;P.fight=function(){var st=this.s.stage,before=this.spikes().length,pre=Math.round(this.stats().atk*this.dmgMult()),r=oFi.call(this),l=F(this),e=this.enemy?null:null;
 if(r.win){delete l.losses[st];if(this.spikes().length>before){var sp=this.spikes()[this.spikes().length-1];r.powerUp={name:sp.name,text:sp.text,before:pre,after:Math.round(this.stats().atk*this.dmgMult())}}}
 else if(st%10===0){l.losses[st]=(l.losses[st]||0)+1;if(l.losses[st]>=3)r.wallHint=this.wallHint(st)}return r};
// R4-2 Wall-breaker: exactly which stat is short and the fastest free fix.
P.wallHint=function(st){var self=this,base=this.stats,fails=function(o){if(!o||!(o.atk>0)||!(o.hp>0)||!isFinite(o.atk)||!isFinite(o.hp))return true;return false};
 // Wall-breaker v2 (fix: old formula divided boss HP by max(1, atk - def), so when hero ATK < boss DEF it reported e.g. 1343731% more damage).
 // Now: re-run the real (deterministic) battle with scaled ATK / HP and find the smallest multiplier that wins.
 var s0=base.call(this);if(fails(s0))return null;
 var tryM=function(ma,mh){self.stats=function(){var o=base.call(self);o.atk=Math.round(o.atk*ma);o.hp=Math.round(o.hp*mh);return o};try{return !!self.battle(st).win}catch(e){return false}finally{delete self.stats;if(self.stats!==base)self.stats=base}};
 var need=function(f){if(f(1))return 1;var lo=1,hi=1.25;while(hi<=10&&!f(hi)){lo=hi;hi*=1.25}if(hi>10)return Infinity;for(var k=0;k<8;k++){var m=(lo+hi)/2;if(f(m))hi=m;else lo=m}return hi};
 var nd=need(function(m){return tryM(m,1)}),nh=need(function(m){return tryM(1,m)});
 var short=nd<=nh?'damage':'health',m=Math.min(nd,nh);
 var amt=function(x){if(!isFinite(x))return 'over 10x';if(x>=2)return 'about '+(Math.round(x*2)/2)+'x';return 'about '+Math.max(5,Math.round((x-1)*20)*5)+'%'};
 if(short==='damage')return{short:short,mult:nd,text:'You need '+amt(nd)+' more damage. Fastest free fix: Quick Upgrade your skills, then upgrade gear in Hero.'};
 return{short:short,mult:nh,text:(isFinite(nh)?'You need '+amt(nh)+' more health. ':'You need more health. ')+'Fastest free fix: equip a heal or a Cleric skill, feed your pet, or team up with Mags or Tollo.'}};
// R3-3 5-minute day: max 3 dailies, one "Collect all", optional auto-claim.
P.collectAll=function(day){var out={quests:0,gems:0,gold:0,rested:null,treats:0},self=this,qs=this.dailyQuests(day);qs.forEach(function(q,i){if(q.done&&!q.claimed&&self.claimQuest(i))out.quests++});
 out.rested=this.claimRested();out.treats=this.townTreats(day);return out};
P.autoClaim=function(on){var l=F(this);if(on!=null)l.auto=!!on;return !!l.auto};
// R3-4 No-nerf promise: free full respec refunds exactly what was spent. Auto-granted when a patch lowers a skill or bond.
Game.BALANCE_VER=1;Game.NERFS={}; // e.g. Game.NERFS[2]={why:'Lightning Arc was hitting 3x harder than intended.'}
P.spentSkill=function(){var s=this.s,t=0;Object.keys(s.skillLv||{}).forEach(function(id){for(var i=0;i<s.skillLv[id];i++)t+=Game.upCost(100,i,'skill')});return t};
P.spentGear=function(){var s=this.s,t=0;Object.keys(s.gearLv||{}).forEach(function(id){for(var i=0;i<s.gearLv[id];i++)t+=Math.round(Game.upCost(250,i,'gear')*(1+Game.GEAR[id].stage/10))});return t};
P.respec=function(free){var l=F(this);if(!free&&!l.freeRespec)return null;var g=this.spentSkill()+this.spentGear();this.s.skillLv={};this.s.gearLv={};this.s.gold+=g;l.freeRespec=false;return{refund:g}};
P.balanceCheck=function(){var l=F(this),notes=[];for(var v=(l.bal||1)+1;v<=Game.BALANCE_VER;v++)if(Game.NERFS[v]){notes.push(Game.NERFS[v].why);l.freeRespec=true}l.bal=Game.BALANCE_VER;return notes};
// R4-6 Storage: the bag has no cap and nothing can be destroyed. Quest items are tagged and can never be removed.
Game.QUEST_ITEMS=[];Game.BAG_CAP=Infinity;P.canDiscard=function(id){return false};
// R4-5 Cosmetic price ceiling. Supporter Edition parked out of v1 (2.5.19); copy in parked/v1.1/launch.js.
Game.COSMETIC_MAX=9.99;
// On-device retention counters (D1/D7/D28). Never leaves the device; no SDK.
P.markDay=function(now){var l=F(this),d=Game.localDay(now);if(l.install==null)l.install=d;var k=d-l.install;if(l.days.indexOf(k)<0)l.days.push(k);return{d1:l.days.indexOf(1)>=0,d7:l.days.indexOf(7)>=0,d28:l.days.indexOf(28)>=0,daysPlayed:l.days.length}};

// Crest Fusion: the two chosen classes fuse into one hybrid hero at the first island boss (the wow moment).
// Folded into existing systems: the fusion ultimate is a Combo Book entry, the passive rides the Duo Bond. Free re-fuse, no draws.
Game.FUSION_STAGE=10;Game.FUSION_LV=33;Game.FUSION_PASSIVE=0; // v1.0.1: fusion unlocks at hero Lv 33 (~1 day of idle+active play). Per-fusion mods below replace the old flat +5%.
// Each fusion inherits both parents: a real strength and a real weakness (see store/ROSTER.md). mods: hp/atk/def multipliers, ward = extra damage reduction, heal = heal-skill multiplier.
Game.FUSIONS={'blade+mage':{name:'Spellblade',es:'Espada Arcana',role:'Bruiser',ult:'Thunder Edge',ultEs:'Filo del Trueno',ultText:'A lightning-charged slash that hits twice',passive:'Charged Steel: +8% damage, +3% ward, -2% HP',mods:{atk:1.08,ward:0.03,hp:0.98},pal:['#c0c8d8','#7a5cff'],parts:['helm','cape-storm']},
 'blade+ranger':{name:'Wildguard',es:'Guardián Salvaje',role:'Skirmisher',ult:'Hunter\'s Wall',ultEs:'Muro del Cazador',ultText:'Shield bash, then a point-blank volley',passive:'Steady Aim: +15% damage, -10% armor',mods:{atk:1.15,def:0.9},pal:['#c0c8d8','#3fae5a'],parts:['helm','hood']},
 'blade+cleric':{name:'Dawn Paladin',es:'Paladín del Alba',role:'Tank',ult:'Sunbreaker',ultEs:'Rompesol',ultText:'A hammer of light that heals on hit',passive:'Holy Plate: +6% HP, +10% armor, -5% damage',mods:{hp:1.06,def:1.1,atk:0.95},pal:['#c0c8d8','#ffd54a'],parts:['helm','halo']},
 'mage+ranger':{name:'Starshot',es:'Disparo Estelar',role:'Glass cannon',ult:'Comet Arrow',ultEs:'Flecha Cometa',ultText:'An arrow that bursts into falling stars',passive:'Star Sight: +12% damage, -3% HP',mods:{atk:1.12,hp:0.97},pal:['#7a5cff','#3fae5a'],parts:['hat','quiver']},
 'cleric+mage':{name:'Aurora Sage',es:'Sabio Aurora',role:'Warded support',ult:'Prism Dawn',ultEs:'Alba Prismática',ultText:'A rainbow beam that also mends the party',passive:'Prism Ward: +3% ward, +10% healing, -2% damage',mods:{ward:0.03,heal:1.1,atk:0.98},pal:['#7a5cff','#ffd54a'],parts:['hat','halo']},
 'cleric+ranger':{name:'Sunstrider',es:'Caminante Solar',role:'Agile healer',ult:'Solar Volley',ultEs:'Ráfaga Solar',ultText:'Golden arrows that heal you for each hit',passive:'Warm Wind: +6% damage, +15% healing, -2% HP',mods:{atk:1.06,heal:1.15,hp:0.98},pal:['#3fae5a','#ffd54a'],parts:['hood','halo']}};
Game.pairKey=function(a,b){return [a,b].sort().join('+')};
// Lock: new games (pickClasses sets fusionGate) need hero Lv FUSION_LV. Saves from before the lock (no fusionGate) that were already past the first boss keep fusion.
var oPick=P.pickClasses;P.pickClasses=function(a,b){var first=!this.s.picked,r=oPick.apply(this,arguments);if(r!==false&&first)this.s.fusionGate=1;return r};
P.fused=function(){var f=F(this);if(f.fusionOn)return true;if(this.s.fusionGate===undefined&&this.s.picked&&this.s.stage>Game.FUSION_STAGE){f.fusionOn=true;f.fusionSeen=true;return true}if(this.s.lvl>=Game.FUSION_LV&&this.s.stage>Game.FUSION_STAGE){f.fusionOn=true;return true}return false};
P.fusionProgress=function(){var c=this.fuseChecklist?this.fuseChecklist():[];return{lv:this.s.lvl,need:Game.FUSION_LV,pct:Math.min(100,Math.round(100*this.s.lvl/Game.FUSION_LV)),open:this.fused(),done:c.filter(function(x){return x.ok}).length,of:c.length}};
// One-time celebration, whether the unlock came from a fight or from offline XP.
P.takeFusionMoment=function(){var f=F(this);if(this.fused()&&!f.fusionSeen){f.fusionSeen=true;this.codex();return this.fusion()}return null};
P.fusion=function(){if(!this.fused())return null;var k=Game.pairKey(this.s.c1,this.s.c2);return Object.assign({key:k},Game.FUSIONS[k])};
P.codex=function(){var c=F(this).codex||(F(this).codex=[]),f=this.fusion();if(f&&c.indexOf(f.key)<0)c.push(f.key);return Object.keys(Game.FUSIONS).map(function(k){return c.indexOf(k)>=0?Object.assign({key:k,found:true},Game.FUSIONS[k]):{key:k,found:false,name:'???',hint:k.split('+').map(function(x){return Game.CLASSES[x].name}).join(' + ')}})};
P.refuse=function(a,b){if(!this.fused()||a===b||!Game.CLASSES[a]||!Game.CLASSES[b])return false;this.s.c1=a;this.s.c2=b;this.equip(this.bestLoadout());this.codex();return true};
P.fusionMods=function(){var f=this.fusion();return (f&&f.mods)||{}};
var oSt2=P.stats;P.stats=function(){var b=oSt2.call(this),m=this.fusionMods();if(m.hp)b.hp=Math.round(b.hp*m.hp);if(m.atk)b.atk=Math.round(b.atk*m.atk);if(m.def)b.def=Math.round(b.def*m.def);return b};
var oCB=P.comboBook;P.comboBook=function(){var l=oCB.call(this),self=this;return l.concat(this.codex().map(function(c){return c.found?{name:c.ult+' ('+c.name+')',a:'fusion',b:c.key,mult:1,found:true,fusion:true}:{name:'???',found:false,fusion:true,hint:'Fuse '+c.hint}}))};
var oFi3=P.fight;P.fight=function(){var r=oFi3.call(this),f=this.takeFusionMoment();if(f)r.fusionNow=f;return r};
// offline unlocks are celebrated by the UI loop (takeFusionMoment), not here, so the moment is never lost behind the welcome toast.
// v1 App Store product list. Everything else stays built + tested but is parked (not sold) until a post-launch update.
Game.V1_PRODUCTS=['starter','gems_xs','gems_s','gems_m','gems_l','gems_xl','gems_xxl','pass','weekpack'];Game.FLAGS.parkedProducts=false;
P.isV1=function(id){return Game.V1_PRODUCTS.indexOf(id)>=0||Game.FLAGS.parkedProducts};
var oOO=P.offerOpen;P.offerOpen=function(id){return this.isV1(id)&&oOO.call(this,id)};
var oBuy=P.buy;P.buy=function(id){if(!Game.PRODUCTS[id])return{ok:false,reason:'unknown'};
 if(!this._verified&&!this.isV1(id))return{ok:false,reason:'parked'};return oBuy.call(this,id)};


// ---- Pass / 7-day pack: real expiry + once-a-day gifts (required before selling them). Re-buying stacks time. ----
var TIMED=['pass','passPlus','weekpack'];
var oBuy3=P.buy;P.buy=function(id){var r=oBuy3.apply(this,arguments);if(r&&r.ok&&!r.dup&&TIMED.indexOf(id)>=0){var l=F(this),now=this.now();l.until=l.until||{};l.until[id]=Math.max(now,l.until[id]||0)+Game.PRODUCTS[id].days*864e5;this.passTick(now)}return r};
P.passTick=function(now){var l=F(this),u=l.until||{},s=this.s;if(!l.until){return s.passDays}var rem=0;TIMED.forEach(function(k){if(u[k])rem=Math.max(rem,u[k]-now)});s.passDays=rem>0?Math.ceil(rem/864e5):0;s.passPlus=!!(u.passPlus&&u.passPlus>now);return s.passDays};
P.passStatus=function(now){var u=F(this).until||{};return TIMED.filter(function(k){return u[k]>now}).map(function(k){return{id:k,daysLeft:Math.ceil((u[k]-now)/864e5)}})};
P.claimGifts=function(day,now){var l=F(this),self=this,got=[];l.gift=l.gift||{};this.passStatus(now).forEach(function(p){if(l.gift[p.id]===day)return;l.gift[p.id]=day;var d=Game.PRODUCTS[p.id].daily||{};self.s.gems+=d.gems||0;if(d.treats)self.sx().treats+=d.treats;got.push({id:p.id,gems:d.gems||0,treats:d.treats||0})});this.passTick(now);return got};
var oCA=P.collectAll;P.collectAll=function(day){var o=oCA.apply(this,arguments);o.gifts=this.claimGifts(day,this.now());return o};

// Cross-device: native rebuilds pass time from App Store purchase dates (+ iCloud mirror) and hands it over. Later expiry wins.
P.applyPasses=function(map,now){var l=F(this);l.until=l.until||{};for(var k in map||{})if(TIMED.indexOf(k)>=0&&isFinite(map[k]))l.until[k]=Math.max(l.until[k]||0,+map[k]);return this.passTick(now)};
// Restore never grants pass time by itself (that would be permanent); time only comes from the ledger above.
var oDel=P.deliver;P.deliver=function(id,restore){if(restore&&TIMED.indexOf(id)>=0)return{ok:true,ledger:true};return oDel.apply(this,arguments)};
// Legacy saves (before expiry existed) with passDays>0: convert once to a dated expiry so it cannot last forever.
var oPT=P.passTick;P.passTick=function(now){var l=F(this);if(!l.until&&this.s.passDays>0){l.until={pass:now+this.s.passDays*864e5}}return oPT.call(this,now)};

// ---- Late-game taper (pacing): enemy growth per stage is softened inside island 3 and 4 so each island takes <=2.5x the previous one. ----
Game.TAPER={k:[1,1.06,0.972,0.952]}; // per-stage enemy multiplier inside islands 1-4 (compounds across islands)
var oEn2=P.enemy;P.enemy=function(st){var e=oEn2.call(this,st),K=Game.TAPER.k,m=1;for(var i=1;i<K.length;i++){var lo=i*10,n=Math.max(0,Math.min(st,lo+10)-lo);m*=Math.pow(K[i],n)}if(m!==1){e.hp=Math.max(1,Math.round(e.hp*m));e.atk=Math.max(1,Math.round(e.atk*m));e.def=Math.round(e.def*m)}return e};
// ---- Rating prompt policy (native shows SKStoreReviewController / AppStore.requestReview). ----
// Only after a boss win or milestone, never in the first session, never mid-battle (UI calls it from the resolved result),
// at most 3 per rolling 365 days and 30+ days apart.
P.sessionStart=function(now){var l=F(this);l.sessions=(l.sessions||0)+1;return l.sessions};
P.ratePrompt=function(now,why){var l=F(this);if(why!=='bossWin'&&why!=='milestone')return false;if((l.sessions||0)<2)return false;
 var y=(l.rated||[]).filter(function(t){return now-t<365*864e5});if(y.length>=3)return false;if(y.length&&now-y[y.length-1]<30*864e5)return false;y.push(now);l.rated=y;return true};

// ---- v1.0.1 roster layer: rarity tiers (earned by upgrading, never bought or rolled), pet roles/perks/synergy ----
// v1 ships Common/Uncommon/Rare only (2.5.19: no dormant content). Epic, Legendary, Mythic are designed in ROADMAP.md / parked/v1.1 and are NOT in this build.
Game.RARITY=[{id:'common',name:'Common',es:'Común',color:'#b8c0cc',bonus:0},{id:'uncommon',name:'Uncommon',es:'Poco común',color:'#5fd068',bonus:0.01},{id:'rare',name:'Rare',es:'Raro',color:'#4aa3ff',bonus:0.02}];
Game.GEAR_RARITY_LV=[0,3,7];Game.PET_RARITY_LV=[1,8,16];
Game.rarityAt=function(lv,steps){var i=0;for(var k=0;k<steps.length;k++)if(lv>=steps[k])i=k;return Game.RARITY[i]};
P.gearRarity=function(id){return Game.rarityAt((this.ensure().gearLv[id]||0),Game.GEAR_RARITY_LV)};
P.petRarity=function(id){return Game.rarityAt(this.sx().pets.owned[id]||0,Game.PET_RARITY_LV)};
// Weapon synergy: a weapon whose owner is your lead class in the fusion gets +3%.
// Pets: each has a role, a distinct perk and a favourite class; matching hero or fusion = x1.5 pet weight.
var PETX={puddlepup:{role:'Tank',es:'Charquito',perk:'Jelly Shield: +2% HP',p:{hp:.02},likes:'ranger'},
 mossling:{role:'Support',es:'Musguito',perk:'Mossy Mend: +6% healing',p:{heal:.06},likes:'cleric'},
 frostfin:{role:'DPS',es:'Aletafría',perk:'Ice Bite: +2% attack',p:{atk:.02},likes:'mage'},
 sandwhisk:{role:'Gold',es:'Bigotearena',perk:'Treasure Nose: +5% gold',p:{gold:.05},likes:'blade'},
 biscuit:{role:'Gold',es:'Galletín',perk:'Crumb Trail: +3% gold, +2% offline XP',p:{gold:.03,idle:.02},likes:'ranger'},
 pumpkid:{role:'Idle',es:'Calabacín',perk:'Lantern Glow: +4% offline gold',p:{idleGold:.04},likes:'mage'}};
var PSTAT={puddlepup:[3,8],mossling:[4,6],frostfin:[7,3],sandwhisk:[5,5],biscuit:[4,4],pumpkid:[5,6]};
Game.PETS.forEach(function(p){Object.assign(p,PETX[p.id]);var st=PSTAT[p.id];if(st){p.atk=st[0];p.hp=st[1]}});
P.petLikes=function(p){return p.likes===this.s.c1||p.likes===this.s.c2};
// v1.0.1 synergy: pets that like one of your heroes (or your fusion's parents) count x1.5.
var oRole=P.petRole;P.petRole=function(id){var w=oRole.call(this,id),p=Game.PETS.filter(function(x){return x.id===id})[0];return p&&this.petLikes(p)?w*1.25:w};
P.petPerks=function(){var s=this.sx(),o={},self=this;if(!s.pets.main)return o;[s.pets.main].concat(s.pets.sub).forEach(function(id,i){var p=Game.PETS.filter(function(x){return x.id===id})[0];if(!p||!p.p)return;var w=(i===0?.5:.2)*(self.petLikes(p)?1.5:1)*(1+self.petRarity(id).bonus*2);for(var k in p.p)o[k]=(o[k]||0)+p.p[k]*w});return o};
var oSt9=P.stats;P.stats=function(){var b=oSt9.call(this),k=this.petPerks(),s=this.ensure(),self=this,rb=0;
 Game.SLOTS.forEach(function(sl){var id=s.gear[sl];if(id)rb+=self.gearRarity(id).bonus/6});var f=this.fusion(),lead=Game.CLASSES[this.s.c1];
 var w=s.gear.weapon,syn=w&&Game.GEAR[w]&&self.gearView(w).cls===this.s.c1?0.03:0;
 b.atk=Math.round(b.atk*(1+(k.atk||0)+rb+syn));b.hp=Math.round(b.hp*(1+(k.hp||0)+rb));b.def=b.def+Math.floor((k.def||0)*this.s.lvl/10);return b};
var oFm=P.fusionMods;P.fusionMods=function(){var m=Object.assign({},oFm.call(this)),k=this.petPerks();if(k.heal)m.heal=(m.heal||1)*(1+k.heal);return m};
var oEarn9=P.earn;P.earn=function(gd){var k=this.petPerks?this.petPerks():{};oEarn9.call(this,Math.round(gd*(1+(k.gold||0))))};
var oOff9=P.offline;P.offline=function(now){var k=this.petPerks(),x0=this.s.xp,r=oOff9.call(this,now);var bx=Math.round((r.xp||0)*(k.idle||0)),bg=Math.round((r.gold||0)*(k.idleGold||0));if(bx){r.levelUps=(r.levelUps||0)+this.gainXP(bx);r.xp+=bx}if(bg){this.s.gold+=bg;r.gold+=bg}return r};

// ---- v1.0.1 Evolution (limit break): hero level caps at Lv 30 until BOTH heroes evolve. Fusion needs both evolved + Lv 33.
// Material: Crest Sparks, earned deterministically (1 per hero level from Lv 20, 2 per island boss win). Never sold.
Game.EVO_CAP=30;Game.EVO_COST={sparks:6,gold:0};Game.FUSE_COST=34;
function EV(g){var f=F(g);f.evo=f.evo||{c1:false,c2:false,sparks:0,banked:0};if(g.s.fusionGate===undefined&&g.s.picked&&(g.s.stage>Game.FUSION_STAGE||g.s.lvl>Game.EVO_CAP)){f.evo.c1=f.evo.c2=true}return f.evo}
P.evo=function(){return EV(this)};
P.evolved=function(){var e=EV(this);return e.c1&&e.c2};
P.canEvolve=function(which){var e=EV(this);return !e[which]&&this.s.lvl>=Game.EVO_CAP&&e.sparks>=Game.EVO_COST.sparks};
P.evolve=function(which){if(!this.canEvolve(which))return false;var e=EV(this);e.sparks-=Game.EVO_COST.sparks;e[which]=true;if(this.evolved()&&e.banked){var x=e.banked;e.banked=0;this.gainXP(x)}return true};
// v1 HARD level cap (Jorge): Lv 30. Unevolved heroes bank XP at 30 until both evolve. After that XP past the cap turns into Fusion Shards (1 per OVERFLOW_XP, at most OVERFLOW_DAILY a day) so XP is never wasted and never makes levels past the cap.
// Each new island in a future update raises the cap by LEVEL_PER_MAP levels (set when that island ships).
Game.LEVEL_PER_MAP=10;Game.OVERFLOW_XP=2000;Game.OVERFLOW_DAILY=6;
P.levelCap=function(){return Game.EVO_CAP+Math.max(0,this.regionCap()-3)*Game.LEVEL_PER_MAP};
P.overflowXP=function(x){var e=EV(this),day=Game.localDay(this.now());if(e.ovfDay!==day){e.ovfDay=day;e.ovfN=0}e.ovf=(e.ovf||0)+Math.max(0,x);var n=Math.floor(e.ovf/Game.OVERFLOW_XP);if(!n)return 0;e.ovf-=n*Game.OVERFLOW_XP;var give=Math.max(0,Math.min(n,Game.OVERFLOW_DAILY-(e.ovfN||0)));e.ovfN=(e.ovfN||0)+give;e.shards=(e.shards||0)+give;return give};
var oGX=P.gainXP;P.gainXP=function(x){var e=EV(this),before=this.s.lvl,cap=this.levelCap();if(!this.evolved()&&this.s.lvl>=Game.EVO_CAP){e.banked+=x;return 0}if(this.s.lvl>=cap){this.overflowXP(x);return 0}var ups=oGX.call(this,x);if(!this.evolved()&&this.s.lvl>Game.EVO_CAP){/* clamp and bank overflow */var over=0;while(this.s.lvl>Game.EVO_CAP){this.s.lvl--;over+=this.xpNeed()}e.banked+=over+this.s.xp;this.s.xp=0;ups=this.s.lvl-before}else if(this.s.lvl>cap){var o2=0;while(this.s.lvl>cap){this.s.lvl--;o2+=this.xpNeed()}o2+=this.s.xp;this.s.xp=0;this.overflowXP(o2);ups=this.s.lvl-before}
 for(var l=before+1;l<=this.s.lvl;l++){if(l>=20)e.sparks++;if(l>=11)e.shards=(e.shards||0)+1}return ups};
var oFi9=P.fight;P.fight=function(){var st=this.s.stage,r=oFi9.call(this);if(r.win&&st%10===0){var e=EV(this);e.sparks+=2;e.shards=(e.shards||0)+3}return r};
// each evolved hero gives +1% to ATK and HP
var oSt10=P.stats;P.stats=function(){var b=oSt10.call(this),e=EV(this),k=(e.c1?0.01:0)+(e.c2?0.01:0);if(k){b.atk=Math.round(b.atk*(1+k));b.hp=Math.round(b.hp*(1+k))}return b};
// Fusion is an explicit action: both heroes evolved + hero Lv FUSION_LV + Island 1 boss beaten + FUSE_COST Fusion Shards (ground from play).
var oFused=P.fused;P.fused=function(){var f=F(this);if(f.fusionOn)return true;if(this.s.fusionGate!==undefined)return false;return oFused.call(this)};
P.fuseChecklist=function(){var e=EV(this),C=Game.CLASSES;return[{k:'boss',ok:this.s.stage>Game.FUSION_STAGE,text:'Beat the Island 1 boss'},
 {k:'c1',ok:e.c1&&this.s.lvl>=Game.FUSION_LV,text:C[this.s.c1].name+': Lv '+Math.min(this.s.lvl,Game.FUSION_LV)+'/'+Game.FUSION_LV+(e.c1?', evolved':', not evolved yet')},
 {k:'c2',ok:e.c2&&this.s.lvl>=Game.FUSION_LV,text:C[this.s.c2].name+': Lv '+Math.min(this.s.lvl,Game.FUSION_LV)+'/'+Game.FUSION_LV+(e.c2?', evolved':', not evolved yet')},
 {k:'shards',ok:(e.shards||0)>=Game.FUSE_COST,text:'Fusion Shards '+Math.min(e.shards||0,Game.FUSE_COST)+'/'+Game.FUSE_COST}]};
P.canFuse=function(){return !this.fused()&&this.fuseChecklist().every(function(c){return c.ok})};
P.doFuse=function(){if(!this.canFuse())return null;var e=EV(this);e.shards-=Game.FUSE_COST;F(this).fusionOn=true;F(this).fusionSeen=true;this.codex();return this.fusion()};

// ---- v1.0.2 scope: v1 = 3 islands. Pet shards, per-pet quest chains, shard market, rare spawn, pet looks. ----
Game.LAUNCH_REGIONS=3;Game.FUSION_LV=Game.EVO_CAP;
// companion chapters that sat on island 4 move into island 3
Game.NPCS.forEach(function(n){if(!n.launch)return;var used={};n.chapters.forEach(function(c){if(c[2].allyStage>30){var v=30;while(used[v])v--;c[2].allyStage=v}used[c[2].allyStage]=1})});
// Island 4's weapon (g40) drops at stage 28 in v1
Game.MOVED_DROPS={28:'g40'};
var oFi12=P.fight;P.fight=function(){var s=this.ensure(),st=s.stage,r=oFi12.call(this),id=Game.MOVED_DROPS[st];
 if(r.win&&id&&this.regionCap()<=3&&s.bag.indexOf(id)<0){s.bag.push(id);r.drop=this.gearView(id);var d=Game.GEAR[id],cur=s.gear[d.slot];if(!cur||this.gearScore(cur)<this.gearScore(id))s.gear[d.slot]=id}return r};
// Pets: tiers set the shard set size. All earned in play; the rare spawn is a free in-play roll with odds shown.
Game.PET_UNLOCK_LV=15;Game.PET_TIER={common:20,uncommon:35,rare:50};Game.SPAWN={pet:'glimmerfox',hours:3,winOdds:0.05,hourOdds:0.05,shards:4};
Game.PETS.push({id:'glimmerfox',name:'Glimmerfox',es:'Zorrito Destello',atk:6,hp:6,role:'Gold',perk:'Lucky Glint: +2% gold, +2% offline gold',p:{gold:.02,idleGold:.02},likes:'cleric',src:'Rare spawn (any island)'});
var PQ={
 puddlepup:{tier:'common',region:0,title:'Defend the Pudding Wagon',es:'Defiende la Carreta de Pudín',steps:[['win',8,'Hold the meadow road: win 8 battles'],['stage',11,'Drive off King Slimeworth III'],['upgrade',5,'Patch the wagon: 5 upgrades']]},
 biscuit:{tier:'common',region:0,title:'The Crumb Trail',es:'El Rastro de Migas',steps:[['upgrade',3,'Bake for the trail: 3 upgrades'],['dungeon',1,'Follow the crumbs into a Daily Dungeon'],['win',15,'Chase the crumbs: win 15 battles']]},
 mossling:{tier:'common',region:1,title:'Mend the Old Grove',es:'Sana la Vieja Arboleda',steps:[['stage',15,'Reach the heart of Whisperwood (stage 15)'],['upgrade',10,'Tend the roots: 10 upgrades'],['stage',21,'Calm Grumbleroot the Ent']]},
 pumpkid:{tier:'uncommon',region:1,title:'Lanterns in the Woods',es:'Faroles en el Bosque',steps:[['stage',18,'Find the lost lantern (stage 18)'],['tower',2,'Light the old tower: climb 2 floors'],['win',20,'Guide it home: win 20 battles']]},
 frostfin:{tier:'uncommon',region:2,title:'Starlight Oasis',es:'Oasis de Luz Estelar',steps:[['stage',23,'Cross the burning dunes (stage 23)'],['dungeon',2,'Search 2 Daily Dungeons for runes'],['stage',27,'Wake the oasis spring (stage 27)']]},
 sandwhisk:{tier:'rare',region:2,title:'Buried Treasure',es:'Tesoro Enterrado',steps:[['stage',25,'Read the dune map (stage 25)'],['upgrade',20,'Dig deep: 20 upgrades'],['stage',31,'Win the treasure from Pharaoh Crab']]},
 glimmerfox:{tier:'rare',region:null,title:'Rare spawn',es:'Aparición rara',steps:[]}};
Game.PET_QUESTS=PQ;
Game.PETS.forEach(function(p){var q=PQ[p.id];if(q){p.tier=q.tier;p.region=q.region;p.quest=q.title;p.questEs=q.es;p.set=Game.PET_TIER[q.tier];if(q.region!=null)p.src=Game.REGIONS[q.region].name+': '+q.title}});
Game.PETS.forEach(function(p){if(p.tier&&p.tier!=='common')p.minRarity=p.tier==='rare'?2:1});
function PS(g){var p=g.sx().pets;p.shards=p.shards||{};p.wild=p.wild||0;p.q=p.q||{};p.names=p.names||{};p.look=p.look||{};p.mk=p.mk||{};p.spawn=p.spawn||{seed:0,hits:0};
 if(!p.spawn.seed){var t=g.now?g.now():Date.now();p.spawn.seed=((t%2147483647)^0x5bd1e995)>>>0||7}return p}
P.petsLegacy=function(){return this.s.fusionGate===undefined};
P.petsUnlocked=function(){return this.petsLegacy()||this.s.lvl>=Game.PET_UNLOCK_LV||Object.keys(this.sx().pets.owned).length>0};
var oPO=P.petOpen;P.petOpen=function(id){var d=Game.PETS.filter(function(p){return p.id===id})[0];if(!d)return false;if(d.id==='glimmerfox')return true;if(d.region!=null&&!this.regionOpen(d.region))return false;return d.region!=null?true:oPO.call(this,id)};
// new games: pets come only from summoning a full shard set; old sources give shards to that pet instead
var oGP=P.grantPet;P.grantPet=function(id){if(this.petsLegacy()||this._summoning)return oGP.call(this,id);var p=PS(this);if(this.sx().pets.owned[id])return false;p.shards[id]=(p.shards[id]||0)+5;return false};
var oRar=P.petRarity;P.petRarity=function(id){var r=oRar.call(this,id),d=Game.PETS.filter(function(x){return x.id===id})[0],m=d&&d.minRarity||0;return Game.RARITY.indexOf(r)<m?Game.RARITY[m]:r};
P.petShards=function(id){return PS(this).shards[id]||0};
P.petSet=function(id){var d=Game.PETS.filter(function(x){return x.id===id})[0];return d&&d.set||Game.PET_TIER.common};
P.addPetShards=function(id,n){if(!id||!n)return;var p=PS(this);if(this.sx().pets.owned[id])return;p.shards[id]=(p.shards[id]||0)+n};
// next pet = the open, unowned pet closest to a full set (the teaser)
P.nextPet=function(){var self=this,o=this.sx().pets.owned,best=null,bv=-1;Game.PETS.forEach(function(d){if(o[d.id]||!self.petOpen(d.id)||d.id===Game.SPAWN.pet)return;var v=self.petShards(d.id)/self.petSet(d.id);if(v>bv){bv=v;best=d}});return best};
P.canSummon=function(id){return this.petsUnlocked()&&!this.sx().pets.owned[id]&&this.petOpen(id)&&this.petShards(id)>=this.petSet(id)};
P.summonPet=function(id){if(!this.canSummon(id))return false;var p=PS(this);p.shards[id]-=this.petSet(id);this._summoning=true;var ok=oGP.call(this,id);this._summoning=false;if(ok)this.count('summon');return ok};
P.useWild=function(id,n){var p=PS(this);n=Math.min(n||1,p.wild,Math.max(0,this.petSet(id)-this.petShards(id)));if(n<=0||this.sx().pets.owned[id]||!this.petOpen(id))return 0;p.wild-=n;p.shards[id]=(p.shards[id]||0)+n;return n};
// quest chains: each starts once pets are unlocked and its island is reached; counters measured from the start
P.petQuest=function(id){var q=PQ[id];if(!q||!q.steps.length)return null;var p=PS(this),st=p.q[id];if(!st){if(!this.petsUnlocked()||!this.regionOpen(q.region)||this.s.stage<=q.region*10)return{q:q,started:false,step:0};st=p.q[id]={step:0,base:this.goalHave(q.steps[0][0])}}
 var s=q.steps[st.step];if(!s)return{q:q,started:true,step:st.step,done:true};var have=s[0]==='stage'?this.s.stage:this.goalHave(s[0])-st.base;return{q:q,started:true,step:st.step,have:Math.min(have,s[1]),need:s[1],text:s[2],ready:have>=s[1]}};
P.claimPetStep=function(id){var v=this.petQuest(id);if(!v||!v.ready)return null;var p=PS(this),st=p.q[id];st.step++;var nx=PQ[id].steps[st.step];if(nx)st.base=this.goalHave(nx[0]);var n=st.step>=PQ[id].steps.length?10:5;this.addPetShards(id,n);return{shards:n,done:!nx}};
// drip: boss wins +5 and every 4th win +1 to the next pet; offline +1 per full hour away; daily quest +3 wild; weekly chest +8 wild
var oFi13=P.fight;P.fight=function(){var st=this.s.stage,r=oFi13.call(this);if(r.win&&this.petsUnlocked()&&!this.petsLegacy()){var p=PS(this),n=this.nextPet();p.mk.w=(p.mk.w||0)+1;if(n){if(st%10===0)this.addPetShards(n.id,5);if(p.mk.w%4===0)this.addPetShards(n.id,1)}this.spawnRoll('win',r)}return r};
var oOff13=P.offline;P.offline=function(now){var last=this.s.last,r=oOff13.call(this,now);if(this.petsUnlocked()&&!this.petsLegacy()&&r.minutes>0){var h=Math.floor(r.minutes/60),n=this.nextPet();if(n&&h)this.addPetShards(n.id,h);r.petShards=h;for(var i=0;i<h;i++)if(this.spawnOpen((last||now)+i*36e5))this.spawnRoll('hour',r)}return r};
var oCQ13=P.claimQuest;P.claimQuest=function(i){var r=oCQ13.call(this,i);if(r&&this.petsUnlocked())PS(this).wild+=3;return r};
var oCT13=P.claimTierChest;P.claimTierChest=function(t,i){var r=oCT13.call(this,t,i);if(r&&t==='weekly'&&this.petsUnlocked())PS(this).wild+=8;return r};
// rare spawn: one 3-hour window per local day, start hour picked by the local seed; 5% per win / per offline hour inside it -> 4 Glimmerfox shards
function rng(a){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
P.spawnWindow=function(t){var p=PS(this);t=t==null?this.now():t;var d=new Date(t),day=Math.floor((t-d.getTimezoneOffset()*6e4)/864e5),start=6+Math.floor(rng(p.spawn.seed^day)*15);return{day:day,start:start,end:start+Game.SPAWN.hours}};
P.spawnOpen=function(t){t=t==null?this.now():t;var w=this.spawnWindow(t),h=new Date(t).getHours();return h>=w.start&&h<w.end};
P.spawnRoll=function(kind,r){if(this.sx().pets.owned[Game.SPAWN.pet])return false;if(kind==='win'&&!this.spawnOpen())return false;var p=PS(this);p.spawn.n=(p.spawn.n||0)+1;var hit=rng(p.spawn.seed+p.spawn.n*7919)<(kind==='win'?Game.SPAWN.winOdds:Game.SPAWN.hourOdds);if(hit){p.spawn.hits++;this.addPetShards(Game.SPAWN.pet,Game.SPAWN.shards);if(r)r.spawn=Game.SPAWN.pet}return hit};
// shard market (soft currency only): wild shards for gold; price = 40x the current stage's enemy gold, +25% per buy, 5 per day
Game.MARKET={perDay:5,mult:40,step:1.25};
P.marketPrice=function(day){var p=PS(this),m=p.mk;if(m.day!==day){m.day=day;m.n=0}return Math.round(this.enemy(Math.max(1,this.s.stage-1)).gold*Game.MARKET.mult*Math.pow(Game.MARKET.step,m.n))};
P.marketBuy=function(day){if(!this.petsUnlocked())return null;var p=PS(this),c=this.marketPrice(day);if(p.mk.n>=Game.MARKET.perDay||this.s.gold<c)return null;this.s.gold-=c;p.mk.n++;p.wild++;return{cost:c}};
// looks: 3 code-drawn designs per pet (design 2 at pet Lv 5, design 3 at Lv 10) + rename. Cosmetic only.
Game.PET_LOOKS=[{lv:1,name:'Classic',es:'Clásico'},{lv:5,name:'Veteran',es:'Veterano'},{lv:10,name:'Radiant',es:'Radiante'}];
P.petLookOpen=function(id,i){var lv=this.sx().pets.owned[id]||0,L=Game.PET_LOOKS[i];return !!L&&lv>=L.lv};
P.setPetLook=function(id,i){if(!this.petLookOpen(id,i))return false;PS(this).look[id]=i;return true};
P.renamePet=function(id,name){if(!this.sx().pets.owned[id])return false;name=String(name||'').replace(/[<>&"'`\\]/g,'').trim().slice(0,14);var p=PS(this);if(name)p.names[id]=name;else delete p.names[id];return true};
P.petName=function(id){var n=PS(this).names[id],d=Game.PETS.filter(function(x){return x.id===id})[0];return n||(d&&d.name)||id};
// fusion shards: also +1 per 6 wins at the level cap, so fusion lands ~20-24h
var oFi14=P.fight;P.fight=function(){var r=oFi14.call(this);if(r.win&&this.s.fusionGate!==undefined&&this.s.lvl>=Game.EVO_CAP){var e=this.evo();e.cw=(e.cw||0)+1;if(e.cw%6===0)e.shards=(e.shards||0)+1}return r};
var oOff14=P.offline;P.offline=function(now){var atCap=this.s.fusionGate!==undefined&&this.s.lvl>=Game.EVO_CAP,r=oOff14.call(this,now);if(atCap&&r.minutes>=60){var e=this.evo();e.shards=(e.shards||0)+Math.floor(r.minutes/60)}return r};
// pets unlock: a welcome gift of 15 Puddlepup shards so the first pet comes fast
P.petWelcome=function(){var p=PS(this);if(p.mk.welcome||!this.petsUnlocked()||this.petsLegacy())return false;p.mk.welcome=1;this.addPetShards('puddlepup',15);return true};
var oFi15=P.fight;P.fight=function(){var r=oFi15.call(this);if(this.petWelcome())r.petsOpen=true;return r};
var oOff15=P.offline;P.offline=function(now){var r=oOff15.call(this,now);if(this.petWelcome())r.petsOpen=true;return r};
// fixed-count pet shard bundle (live because the shard system is live): exactly 30 wild shards, you pick the pet. Opens with pets (Lv 15).
Game.PRODUCTS.petshards={price:1.99,gives:{},petWild:30};if(Game.V1_PRODUCTS.indexOf('petshards')<0)Game.V1_PRODUCTS.push('petshards');
Game.UNLOCKS.push({lvl:Game.PET_UNLOCK_LV,title:'Pets',shop:['petshards'],text:'Pets, quest chains and the Shard Market are open.'});
var oBuy13=P.buy;P.buy=function(id){var r=oBuy13.apply(this,arguments);if(r&&r.ok&&!r.dup&&id==='petshards')PS(this).wild+=Game.PRODUCTS.petshards.petWild;return r};
// ---- v1.0.2 gap-list P0s + standout features + Crest Anvil ----
// P0-6 rarity you can feel: Uncommon +8%, Rare +18% item budget; letter icon for colorblind players
Game.RARITY[1].bonus=0.08;Game.RARITY[2].bonus=0.18;Game.RARITY.forEach(function(r){r.letter=r.name[0]});
// P0-7 shard set sizes and quest step rewards
Game.PET_TIER={common:10,uncommon:30,rare:80};Game.PETS.forEach(function(p){if(p.tier)p.set=Game.PET_TIER[p.tier]});Game.PET_STEP_SHARDS=[3,3,6];
P.claimPetStep=function(id){var v=this.petQuest(id);if(!v||!v.ready)return null;var p=PS(this),st=p.q[id];var n=Game.PET_STEP_SHARDS[st.step]||3;st.step++;var nx=PET_QS()[id].steps[st.step];if(nx)st.base=this.goalHave(nx[0]);this.addPetShards(id,n);return{shards:n,done:!nx}};
function PET_QS(){return Game.PET_QUESTS}
// owned pets keep collecting shards as surplus (used by the Anvil's Role Echo)
P.addPetShards=function(id,n){if(!id||!n)return;var p=PS(this);p.shards[id]=(p.shards[id]||0)+n};
P.petWelcome=function(){var p=PS(this);if(p.mk.welcome||!this.petsUnlocked()||this.petsLegacy())return false;p.mk.welcome=1;this.addPetShards('puddlepup',7);return true};
// P0-8 no offers before Lv 5 and the 2nd session
var oOO14=P.offerOpen;P.offerOpen=function(id){if(this.s.fusionGate!==undefined&&(this.s.lvl<5||(F(this).sessions||0)<2))return false;return oOO14.call(this,id)};
// P0-14 clock rollback guard: no offline gain for time before the latest time we've seen
var oOff16=P.offline;P.offline=function(now){var l=F(this);if(l.maxSeen&&now<l.maxSeen){this.s.last=now;return{minutes:0,gold:0,xp:0,levelUps:0,rollback:true}}l.maxSeen=Math.max(l.maxSeen||0,now);return oOff16.call(this,now)};
// P0-11 rare spawn (deepdive algorithm): seeded mulberry32(hash(seed, day, winsToday)); p = 1/2000 per win; pity from 1,500 dry wins to guaranteed at 3,000;
// only on cleared stages of islands 1-3; max 1 per 24h; full-moon nights x2. Reward: Glimmerfox (first find), then a shiny look for your lead pet. Never sold, no boosters.
Game.SPAWN={pet:'glimmerfox',p:1/2000,pityStart:1500,pityEnd:3000,cooldownH:24,shards:0};
Game.FULL_MOONS=['2026-10-26','2026-11-24','2026-12-24','2027-01-22','2027-02-20','2027-03-22','2027-04-20','2027-05-20','2027-06-18','2027-07-18','2027-08-17','2027-09-15','2027-10-15','2027-11-14','2027-12-13'];
function m32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hsh(){var h=2166136261;for(var i=0;i<arguments.length;i++){var v=String(arguments[i]);for(var j=0;j<v.length;j++){h^=v.charCodeAt(j);h=Math.imul(h,16777619)}}return h>>>0}
P.spawnOdds=function(t){var sp=PS(this).spawn,dry=sp.dry||0,p=Game.SPAWN.p;if(dry>=Game.SPAWN.pityStart)p=p+(1-p)*Math.min(1,(dry-Game.SPAWN.pityStart)/(Game.SPAWN.pityEnd-Game.SPAWN.pityStart));var d=new Date(t==null?this.now():t),k=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);if(Game.FULL_MOONS.indexOf(k)>=0)p=Math.min(1,p*2);return p};
P.spawnRoll=function(kind,r,stage){if(kind!=='win')return false;var sp=PS(this).spawn,now=this.now(),day=Game.localDay(now);if(stage!=null&&stage>this.stageCap())return false;if(sp.last&&now-sp.last<Game.SPAWN.cooldownH*36e5)return false;
 if(sp.day!==day){sp.day=day;sp.today=0}sp.today++;var p=this.spawnOdds(now),x=m32(hsh(sp.seed,day,sp.today))();sp.dry=(sp.dry||0)+1;if(x>=p)return false;
 sp.dry=0;sp.last=now;sp.hits=(sp.hits||0)+1;var o=this.sx().pets;if(!o.owned[Game.SPAWN.pet]){this._summoning=true;this.grantPet(Game.SPAWN.pet);this._summoning=false;if(r)r.spawn=Game.SPAWN.pet}else{var lead=o.main||Game.SPAWN.pet;PS(this).shiny=PS(this).shiny||{};PS(this).shiny[lead]=1;if(r)r.shiny=lead}return true};
P.spawnInfo=function(){var sp=PS(this).spawn;return{odds:this.spawnOdds(),dry:sp.dry||0,pityStart:Game.SPAWN.pityStart,pityEnd:Game.SPAWN.pityEnd,hits:sp.hits||0}};
P.spawnWindow=function(){return null};P.spawnOpen=function(){return true};
// P0-3 is in sim.js (hours to each level). P0-13: gameplay never uses the JS random API (test checks logic files).
// Standout #1 Fusion Codex: exact preview of any fusion's stats before switching; free unfuse back to the base pair.
P.fusionPreview=function(a,b){var s=JSON.parse(JSON.stringify(this.s)),k=new Game(s);k._now=this._now;k.s.c1=a;k.s.c2=b;var f=F(k);f.fusionOn=true;f.unfused=false;var st=k.stats(),base=new Game(JSON.parse(JSON.stringify(this.s)));F(base).unfused=true;F(base).fusionOn=false;base.s.c1=a;base.s.c2=b;var bs=base.stats(),z=Game.FUSIONS[Game.pairKey(a,b)];return{name:z.name,es:z.es,role:z.role,ult:z.ult,passive:z.passive,hp:st.hp,atk:st.atk,def:st.def,baseHp:bs.hp,baseAtk:bs.atk,baseDef:bs.def}};
P.unfuse=function(){var f=F(this);if(!f.fusionOn)return false;f.fusionOn=false;f.unfused=true;return true};
P.refuseOn=function(){var f=F(this);if(!f.unfused)return false;f.unfused=false;f.fusionOn=true;return true};
var oFz=P.fused;P.fused=function(){if(F(this).unfused)return false;return oFz.call(this)};
// Standout #2 Cast-Order Lab: set your own skill order; preview the next 10 turns on the current stage before committing.
P.labPreview=function(order){var k=new Game(JSON.parse(JSON.stringify(this.s)));k._now=this._now;if(order){k.s.equipped=order.slice();k.s.castOrder=true}var b=k.battle(this.s.stage);return{win:b.win,turns:b.turns,log:b.log.filter(function(l){return l.t<=10})}};
P.setCastOrder=function(order){var s=this.s;if(!order||order.length!==s.equipped.length||!order.every(function(i){return s.equipped.indexOf(i)>=0}))return false;s.equipped=order.slice();s.castOrder=true;return true};
P.autoCast=function(){this.s.castOrder=false};
// Standout #4 Pet temperaments: pick one when you summon. +8% to one stat, -8% to another. Visible, never random.
Game.TEMPERS=[{id:'brave',name:'Brave',es:'Valiente',up:'atk',down:'hp'},{id:'sturdy',name:'Sturdy',es:'Robusto',up:'hp',down:'atk'},{id:'calm',name:'Calm',es:'Sereno',up:'hp',down:'gold'},{id:'greedy',name:'Greedy',es:'Codicioso',up:'gold',down:'atk'},{id:'gentle',name:'Gentle',es:'Gentil',up:'heal',down:'atk'}];
P.setTemper=function(id,t){var o=this.sx().pets.owned;if(!o[id]||!Game.TEMPERS.some(function(x){return x.id===t}))return false;var p=PS(this);p.temper=p.temper||{};if(p.temper[id])return false;p.temper[id]=t;return true};
P.temperOf=function(id){var p=PS(this);return p.temper&&Game.TEMPERS.filter(function(x){return x.id===p.temper[id]})[0]||null};
var oPP=P.petPerks;P.petPerks=function(){var o=Object.assign({},oPP.call(this)),s=this.sx(),self=this;if(!s.pets.main)return o;[s.pets.main].concat(s.pets.sub).forEach(function(id,i){var t=self.temperOf(id);if(!t)return;var w=i===0?0.08:0.03;o[t.up]=(o[t.up]||0)+w*(t.up==='heal'?1:0.25);o[t.down]=(o[t.down]||0)-w*(t.down==='heal'?1:0.25)});return o};
// Standout #5 Honest Shop: free gems per day measured from dailies/weeklies, shown as "days of free play".
Game.FREE_GEMS_PER_DAY=40;
P.freeDays=function(id){var p=Game.PRODUCTS[id];if(!p)return 0;var gm=(p.gives&&p.gives.gems||0)+(p.extra||0)+(p.instant||0)+((p.daily&&p.daily.gems||0)*(p.days||0));return Math.round(gm/Game.FREE_GEMS_PER_DAY*10)/10};
P.spendSummary=function(){var t=0,P0=Game.PRODUCTS;(this.s.purchases||[]).forEach(function(id){if(P0[id])t+=P0[id].price});return{count:(this.s.purchases||[]).length,usd:Math.round(t*100)/100}};
// Crest Anvil: deterministic crafting. Materials: Crestdust (every win +1, offline +3/h), Island Cores (Meadow Gel, Wood Heart, Sun Glass: +3 per island boss win), Sparks (evolution).
Game.CORES=[{id:'gel',name:'Meadow Gel',es:'Gel del Prado'},{id:'heart',name:'Wood Heart',es:'Corazón de Madera'},{id:'glass',name:'Sun Glass',es:'Vidrio Solar'}];
Game.RECIPES=[{id:'refine',name:'Refine Crestdust',es:'Refinar Polvo',in:[{m:'dust',q:5}],out:{m:'fine',q:1}},
 {id:'temper1',name:'Temper to Uncommon',es:'Templar a Poco común',in:[{m:'fine',q:40},{m:'core',q:3}],out:{m:'temper',q:1},gate:{tier:0}},
 {id:'temper2',name:'Temper to Rare',es:'Templar a Raro',in:[{m:'fine',q:120},{m:'core',q:8},{m:'sparks',q:2}],out:{m:'temper',q:1},gate:{tier:1}},
 {id:'echo',name:'Role Echo',es:'Eco de Rol',in:[{m:'surplus',q:3}],out:{m:'petshard',q:1},dailyCap:5},
 {id:'fshard',name:'Forge a Fusion Shard',es:'Forjar Fragmento de Fusión',in:[{m:'sparks',q:2},{m:'coreEach',q:1}],out:{m:'fusionShard',q:1},dailyCap:3}];
function AV(g){var f=F(g);f.anvil=f.anvil||{dust:0,fine:0,cores:{gel:0,heart:0,glass:0},temper:{},day:null,used:{}};return f.anvil}
P.anvil=function(){return AV(this)};
var oFi16=P.fight;P.fight=function(){var st=this.s.stage,r=oFi16.call(this);if(r.win){var a=AV(this);a.dust++;if(st%10===0&&st<=30){var c=Game.CORES[st/10-1];a.cores[c.id]+=3}}return r};
var oOff17=P.offline;P.offline=function(now){var r=oOff17.call(this,now);if(r.minutes>0)AV(this).dust+=Math.floor(r.minutes/60)*3;return r};
P.gearCore=function(id){var st=Game.GEAR[id].stage,i=Math.min(2,Math.max(0,Math.ceil(st/10)-1));if(id==='g40')i=2;return Game.CORES[i].id};
var oGR=P.gearRarity;P.gearRarity=function(id){var r=oGR.call(this,id),t=AV(this).temper[id]||0;return Game.RARITY.indexOf(r)<t?Game.RARITY[t]:r};
function capLeft(g,rc,day){var a=AV(g);if(a.day!==day){a.day=day;a.used={}}return rc.dailyCap?rc.dailyCap-(a.used[rc.id]||0):Infinity}
// preview(): exact result before you commit. No failure chance, no paid-only material.
P.anvilPreview=function(rid,arg,day){var a=AV(this),rc=Game.RECIPES.filter(function(x){return x.id===rid})[0],self=this;if(!rc)return null;var need=[],ok=true,out='';
 function have(m){if(m==='dust')return a.dust;if(m==='fine')return a.fine;if(m==='sparks')return self.evo().sparks;if(m==='core')return a.cores[self.gearCore(arg)]||0;if(m==='surplus'){var p=PS(self),o=self.sx().pets.owned,n=0;Object.keys(p.shards).forEach(function(k){if(o[k])n+=p.shards[k]});return n}if(m==='coreEach'){var cl=Math.min(3,Math.floor((self.s.stage-1)/10));if(cl<3)return 0;return Math.min(a.cores.gel,a.cores.heart,a.cores.glass)}return 0}
 rc.in.forEach(function(x){var h=have(x.m);need.push({m:x.m,q:x.q,have:h});if(h<x.q)ok=false});
 if(rc.gate){if(!arg||this.ensure().bag.indexOf(arg)<0)ok=false;else{var cur=Game.RARITY.indexOf(this.gearRarity(arg));if(cur!==rc.gate.tier)ok=false;var v=this.gearView(arg),b=Game.RARITY[rc.gate.tier+1].bonus-Game.RARITY[cur].bonus;out=v.name+' becomes '+Game.RARITY[rc.gate.tier+1].name+' (+'+Math.round(b*100)+'% item budget)'}}
 if(rid==='echo'){var d=arg&&Game.PETS.filter(function(x){return x.id===arg})[0];if(!d||this.sx().pets.owned[arg]||!this.petOpen(arg))ok=false;out='+1 '+(d?d.name:'pet')+' shard (same-role surplus only)';if(d){var role=d.role,o=this.sx().pets.owned,p=PS(this),n=0;Object.keys(p.shards).forEach(function(k){var e=Game.PETS.filter(function(x){return x.id===k})[0];if(o[k]&&e&&e.role===role)n+=p.shards[k]});need[0].have=n;if(n<3)ok=false}}
 if(rid==='refine')out='+1 Fine Crestdust';if(rid==='fshard')out='+1 Fusion Shard (needs all 3 islands cleared)';
 if(capLeft(this,rc,day)<=0)ok=false;return{recipe:rc,need:need,ok:ok,out:out,capLeft:capLeft(this,rc,day)}};
P.anvilCraft=function(rid,arg,day){var v=this.anvilPreview(rid,arg,day);if(!v||!v.ok)return null;var a=AV(this),self=this,rc=v.recipe;
 rc.in.forEach(function(x){var q=x.q;if(x.m==='dust')a.dust-=q;else if(x.m==='fine')a.fine-=q;else if(x.m==='sparks')self.evo().sparks-=q;else if(x.m==='core')a.cores[self.gearCore(arg)]-=q;else if(x.m==='coreEach'){a.cores.gel-=q;a.cores.heart-=q;a.cores.glass-=q}
  else if(x.m==='surplus'){var role=Game.PETS.filter(function(e){return e.id===arg})[0].role,p=PS(self),o=self.sx().pets.owned;Object.keys(p.shards).forEach(function(k){var e=Game.PETS.filter(function(z){return z.id===k})[0];if(q>0&&o[k]&&e&&e.role===role){var t=Math.min(q,p.shards[k]);p.shards[k]-=t;q-=t}})}});
 if(rid==='refine')a.fine++;else if(rc.gate)a.temper[arg]=rc.gate.tier+1;else if(rid==='echo')PS(this).shards[arg]=(PS(this).shards[arg]||0)+1;else if(rid==='fshard')this.evo().shards=(this.evo().shards||0)+1;
 if(rc.dailyCap)a.used[rc.id]=(a.used[rc.id]||0)+1;return v};
// recipe graph validator: no cycles (refined outputs never feed back into their own inputs)
Game.validateRecipes=function(){var edges={};Game.RECIPES.forEach(function(r){r.in.forEach(function(x){(edges[x.m]=edges[x.m]||[]).push(r.out.m)})});var seen={},stack={},cyc=false;function dfs(n){if(stack[n]){cyc=true;return}if(seen[n])return;seen[n]=stack[n]=1;(edges[n]||[]).forEach(dfs);stack[n]=0}Object.keys(edges).forEach(dfs);return !cyc};
// Fusion safety net (2026-10-24): FUSE_COST shards normally arrive around hour 24 from overflow XP (max 6/day). That is a cliff:
// a few shards more and some pairs would hit the final boss wall without fusion. Backstop: once the pair stands at the final
// boss (stage 30) with both heroes Lv 30 + evolved, and FUSE_SAFETY_H hours have passed there, the Crest tops shards up to
// FUSE_COST for free, so every pair can fuse before the campaign ends whatever FUSE_COST is tuned to.
Game.FUSE_SAFETY_H=10;Game.FUSE_SAFETY_BACK=5;/* Oct 24 pacing: island 3 time is spread over stages, so the net starts FUSE_SAFETY_BACK stages before the final boss */
Game.crestGiftMsg=function(n){return{t:'CREST GIFT!',sub:'+'+n+' fusion shards (free)',talk:'Sir Waffles: You have pushed hard against this boss. The crests gift you '+n+' free fusion shards - you can fuse now!'}};var oFsafe=P.fight;P.fight=function(){var r=oFsafe.call(this),s=this.s;if(r&&!this.fused()&&s.stage>=this.stageCap()-Game.FUSE_SAFETY_BACK&&s.lvl>=Game.FUSION_LV){var e=EV(this),t=this.now();if(e.c1&&e.c2&&(e.shards||0)<Game.FUSE_COST){if(!e.wallAt)e.wallAt=t;if(t-e.wallAt>=Game.FUSE_SAFETY_H*36e5){r.crestGift=Game.FUSE_COST-(e.shards||0);e.shards=Game.FUSE_COST}}}return r};

// ===== v1 revamp (Oct 24 2026): mythic heroes, companions, Echo Trial, goal ladders, Guardian Mode, boss picks =====
Game.ROLE_MULT={Tank:{hp:1.15,atk:0.9,def:1.2},DPS:{hp:0.9,atk:1.12,def:0.95},Support:{hp:1.0,atk:0.95,def:1.05}};
Game.MYTHIC={minotaur:{id:'minotaur',name:'Minotaur',role:'Tank',cls:'blade',desc:'Horned tank, shrugs off hits'},griffin:{id:'griffin',name:'Griffin',role:'DPS',cls:'ranger',desc:'Swift talons, poison feathers'},dryad:{id:'dryad',name:'Dryad',role:'Support',cls:'cleric',desc:'Heals with living vines'},kitsune:{id:'kitsune',name:'Kitsune',role:'DPS',cls:'mage',desc:'Fox-fire, frost and lightning'},yeti:{id:'yeti',name:'Yeti',role:'Tank',cls:'blade',desc:'Unlocked by the Island 1 boss',unlock:10}};
Game.STARTERS=['minotaur','griffin','dryad','kitsune'];Object.assign(Game.MYTHIC,{kraken:{id:'kraken',name:'Kraken',role:'Tank',cls:'blade',desc:'Eight arms, eight shields',unlock:12},manticore:{id:'manticore',name:'Manticore',role:'DPS',cls:'ranger',desc:'Venom-tail volleys',unlock:18},chupacabra:{id:'chupacabra',name:'Chupacabra',role:'DPS',cls:'mage',desc:'Night-hunter, drains foes',unlock:22},phoenix:{id:'phoenix',name:'Phoenix',role:'Support',cls:'cleric',desc:'Showcase healer. Rebirth: rises once after a lost fight',unlock:27,rebirth:true},thunderbird:{id:'thunderbird',name:'Thunderbird',role:'DPS',cls:'mage',desc:'Storm-wing lightning',unlock:30}});
P.setLead=function(id){var h=Game.MYTHIC[id],s=this.s;if(!h||!s.roster||!s.roster[id])return false;var comp=s.companion;if(!comp||comp.cls===h.cls||comp.role===h.role){var c=Game.COMPANIONS[h.role];comp={name:c.name,cls:c.cls,role:c.role};if(c.cls===h.cls)comp={name:'Sister Wren',cls:'cleric',role:'Support'}}s.hero=id;s.companion=comp;s.c1=h.cls;s.c2=comp.cls;return true};

Game.COMPANIONS={Tank:{name:'Sister Wren',cls:'cleric',role:'Support'},DPS:{name:'Sir Brannoc',cls:'blade',role:'Tank'},Support:{name:'Sir Brannoc',cls:'blade',role:'Tank'}};
P.pickHero=function(id){var h=Game.MYTHIC[id];if(!h||Game.STARTERS.indexOf(id)<0||this.s.picked)return false;var c=Game.COMPANIONS[h.role];if(this.pickClasses(h.cls,c.cls)===false)return false;var s=this.s;s.hero=id;s.companion={name:c.name,cls:c.cls,role:c.role};s.roster={};s.roster[id]={lvl:1,gear:[]};return true};
P.heroStartLv=function(){var m=this.s.lvl||1,r=this.s.roster||{};Object.keys(r).forEach(function(k){m=Math.max(m,r[k].lvl||1)});return Math.max(1,Math.floor(m*0.8))};
P.earnHero=function(id){var h=Game.MYTHIC[id];if(!h)return false;var s=this.s;s.roster=s.roster||{};if(s.roster[id])return false;s.roster[id]={lvl:this.heroStartLv(),gear:[]};return s.roster[id]};
var oStR=P.stats;P.stats=function(){var b=oStR.call(this),h=this.s.hero&&Game.MYTHIC[this.s.hero];if(h){var m=Game.ROLE_MULT[h.role];b.hp=Math.round(b.hp*m.hp);b.atk=Math.round(b.atk*m.atk);b.def=Math.round(b.def*m.def)}var k=this.s.solo?Math.min(4,this.s.guard|0):0;if(k)b.hp=Math.round(b.hp/(1-0.1*k));return b};
Game.IDLE_CAP_H=12;Game.IDLE_LATE_RATE=0.5;// hours past the old 8h cap pay half (keeps 24h+ pacing)
P.capMs=function(){return Game.IDLE_CAP_H*36e5};
Game.GUARD_MAX=0.4;Game.SOLO={enemy:1.2,xp:1.25,lv:8};P.setSolo=function(on){if(on&&this.s.lvl<Game.SOLO.lv)return false;this.s.solo=!!on;this.s.guard=0;return true};var oEnS=P.enemy;P.enemy=function(st){var e=oEnS.apply(this,arguments);if(this.s&&this.s.solo&&e){e=Object.assign({},e);e.hp=Math.round(e.hp*Game.SOLO.enemy);e.atk=Math.round(e.atk*Game.SOLO.enemy);e.xp=Math.round((e.xp||0)*Game.SOLO.xp)}return e};P.guardText=function(){var k=Math.min(4,this.s.guard|0);return k?'Guardian Mode: -'+(k*10)+'% damage taken':''};
Game.ECHO={stage:3,shards:2};P.echoOpen=function(){return !this.s.echoDone&&this.s.picked&&this.s.stage>=Game.ECHO.stage};
P.echoTrial=function(){if(!this.echoOpen())return{ok:false};this.s.echoDone=1;var e=EV(this);e.shards=(e.shards||0)+Game.ECHO.shards;this.s.gold+=200;return{ok:true,shards:Game.ECHO.shards,gold:200,text:'Echo Trial: you glimpse your fused form! +'+Game.ECHO.shards+' fusion shards, +200 gold'}};
Game.GOALS={level:[[5,30],[10,50],[15,60],[20,80],[25,100],[30,150]],power:[[100,30],[300,50],[800,80],[2000,120],[5000,150]]};
P.power=function(){var b=this.stats();return Math.round(b.atk*2+b.hp/5+b.def*3)};
P.goals=function(){var s=this.s,g=s.goalsGot||{},self=this,pw=this.power();return ['level','power'].map(function(k){return Game.GOALS[k].map(function(x,i){var v=k==='level'?s.lvl:pw;return{kind:k,i:i,need:x[0],gems:x[1],done:v>=x[0],claimed:!!g[k+i]}})})};
P.claimGoal=function(k,i){var x=(Game.GOALS[k]||[])[i];if(!x)return false;var s=this.s;s.goalsGot=s.goalsGot||{};if(s.goalsGot[k+i])return false;var v=k==='level'?s.lvl:this.power();if(v<x[0])return false;s.goalsGot[k+i]=1;s.gems+=x[1];return x[1]};
Game.bossPicks=function(st){var t=Math.ceil(st/10);return[{id:'gold',text:'+'+(st*400)+' gold',gold:st*400},{id:'gems',text:'+'+(20*t)+' gems',gems:20*t},{id:'shards',text:'+'+(2*t)+' fusion shards',shards:2*t}]};
P.claimBossPick=function(i){var p=this.s.bossPick;if(!p)return false;var o=Game.bossPicks(p)[i];if(!o)return false;if(o.gold)this.s.gold+=o.gold;if(o.gems)this.s.gems+=o.gems;if(o.shards){var e=EV(this);e.shards=(e.shards||0)+o.shards}this.s.bossPick=null;return o};
P.pairBonusText=function(){var d=Game.bond(this.s.c1,this.s.c2);if(!d)return '';return d.name+': '+d.text+(this.s.lvl>=(d.lv||Game.BOND_LV)?' (active)':'')};
var oFR=P.fight;P.fight=function(){var st=this.s.stage,r=oFR.call(this);var ld=this.s.hero&&Game.MYTHIC[this.s.hero];if(r&&!r.win&&ld&&ld.rebirth&&!this._reborn){this._reborn=true;var r2=oFR.call(this);this._reborn=false;r2.rebirth=true;r=r2}if(!r)return r;if(r.win){this.s.guard=0;if(r.enemy&&r.enemy.boss&&!r.replay){this.s.bossPick=st;r.bossPick=Game.bossPicks(st);}var self=this;Object.keys(Game.MYTHIC).forEach(function(k){var h=Game.MYTHIC[k];if(h.unlock===st&&!r.replay&&self.earnHero(k))r.newHero=k})}else if(this.s.solo){this.s.guard=Math.min(4,(this.s.guard|0)+1);var c=Math.max(1,Math.round((r.enemy&&r.enemy.gold||10)*0.25));this.s.gold+=c;r.guardGold=c;r.guard=this.guardText()}return r};
Game.packContents=function(k){if(Game.OFFERS&&Game.OFFERS[k])return Game.offerText(k);if(k==="piggy")return "All gems saved in your piggy bank (1 gem per 10 gold earned, up to 3,000 gems)";var p=Game.PRODUCTS[k];if(!p)return '';var a=[];if(p.gives){if(p.gives.gems)a.push(p.gives.gems+(p.extra?'+'+p.extra:'')+' gems');if(p.gives.gold)a.push(p.gives.gold+' gold');if(p.gives.cosmetic)a.push(p.gives.cosmetic+' (cosmetic)');if(p.gives.petShards)a.push(p.gives.petShards+' pet shards')}if(p.petWild)a.push(p.petWild+' pet shards (you choose the pet)');if(p.instant)a.push(p.instant+' gems now');if(p.daily){Object.keys(p.daily).forEach(function(x){a.push(p.daily[x]+' '+x+'/day for '+p.days+' days')})}return a.join(', ')+(p.gives&&p.gives.gems&&!p.once?' (first purchase doubles the base gems)':'')};

// ===== FINAL offers (Oct 24 2026; prices set by Wren under Jorge's delegation). Fixed contents, no random rolls. =====
Game.FLAGS.proposedOffers=true;
Game.OFFERS={welcome:{price:0.99,once:true,window:'firstBoss',hours:72,gives:{gems:500,gold:20000,shards:10,cosmetic:'Crest Herald Cape'},worth:9.99},
 trio_small:{price:4.99,once:true,days3:true,gives:{gems:600,gold:30000,shards:12},worth:14.99},
 trio_medium:{price:9.99,once:true,days3:true,gives:{gems:1500,gold:75000,shards:30},worth:29.99},
 trio_large:{price:19.99,once:true,days3:true,minAge:16,gives:{gems:3300,gold:160000,shards:60},worth:59.99},
 chapter_one:{price:1.99,once:true,chapter:1,gives:{gems:200,gold:20000,shards:6},worth:5.99},
 chapter_two:{price:4.99,once:true,chapter:2,gives:{gems:500,gold:60000,shards:14},worth:14.99},
 chapter_three:{price:9.99,once:true,chapter:3,gives:{gems:1100,gold:150000,shards:30},worth:29.99},
 stuck_boss:{price:2.99,hours:24,gives:{gems:350,shards:8},worth:8.99},
 level_ten:{price:4.99,lv:10,gives:{gems:600,gold:40000},worth:14.99},level_twenty:{price:9.99,lv:20,gives:{gems:1300,shards:24},worth:29.99},level_thirty:{price:14.99,lv:30,gives:{gems:2000,shards:40},worth:44.99},
 comeback:{price:1.99,away:3,hours:48,gives:{gems:250,gold:30000},worth:6.99},
 weekend:{price:4.99,weekend:true,gives:{gems:700,gold:50000},worth:14.99},
 phoenix_launch:{price:14.99,once:true,launchDays:14,gives:{hero:'phoenix',gems:1000,cosmetic:'Ember Plumage'},worth:39.99},
 phoenix_hero:{price:7.99,once:true,gives:{hero:'phoenix'},worth:7.99}};
Game.offerText=function(k){var o=Game.OFFERS[k],g=o.gives,a=[];if(g.hero)a.push(Game.MYTHIC[g.hero].name+' hero (starts at 80% of your top level, no gear)');if(g.gear)a.push(g.gear+' (gear)');if(g.gems)a.push(g.gems+' gems');if(g.gold)a.push(g.gold+' gold');if(g.shards)a.push(g.shards+' fusion shards');if(g.cosmetic)a.push(g.cosmetic+' (exclusive cosmetic)');if(o.daily)a.push(o.daily.gems+' gems/day for '+o.days+' days');return (o.days3?'Paid out over 3 days (1/3 each day): ':'')+a.join(', ')+(o.worth>o.price?' - '+Math.round((o.worth/o.price-1)*100)+'% value':'')};
P.offerState=function(){var s=this.s;s.offers=s.offers||{bought:{},seen:{},timers:{},bossLoss:{},trio:{}};s.offers.trio=s.offers.trio||{};if(s.offers.install==null&&this.now)s.offers.install=this.now();return s.offers};
P.offerNoteLoss=function(st,now){var o=this.offerState();if(st%10)return;o.bossLoss[st]=(o.bossLoss[st]||0)+1;if(o.bossLoss[st]>=3&&!o.timers.stuck)o.timers.stuck=now+24*36e5};
P.offersAvailable=function(now){if(!Game.FLAGS.proposedOffers)return[];var o=this.offerState(),s=this.s,out=[],d=new Date(now).getUTCDay(),away=(now-(s.last||now))/864e5;
 Object.keys(Game.OFFERS).forEach(function(k){var x=Game.OFFERS[k];if(x.once&&o.bought[k])return;if(x.minAge&&(s.age|0)<x.minAge)return;if(x.window==='firstBoss'&&!(o.timers.welcome>now))return;if(x.chapter&&Math.min(3,Math.ceil(s.stage/10))<x.chapter)return;if(x.launchDays&&o.install!=null&&now>o.install+x.launchDays*864e5)return;if(k==='phoenix_hero'&&Game.OFFERS.phoenix_launch&&o.install!=null&&now<=o.install+14*864e5&&!o.bought.phoenix_launch)return;if(x.gives.hero&&s.roster&&s.roster[x.gives.hero])return;if(x.lv&&(s.lvl<x.lv||o.bought[k]))return;if(k==='stuck_boss'&&!(o.timers.stuck>now))return;if(x.weekend&&d!==0&&d!==6)return;if(k==='comeback'&&!(o.timers.comeback>now))return;out.push(k)});return out};
P.offerComeback=function(now){var s=this.s;if(s.last&&now-s.last>=3*864e5)this.offerState().timers.comeback=now+48*36e5};
P.offerPopup=function(now,inBattle){if(inBattle||this._popShown||(F(this).sessions||0)<2)return null;var a=this.offersAvailable(now);if(!a.length)return null;this._popShown=true;return{key:a[0],text:Game.offerText(a[0])}}; // max 1 per session, never mid-battle
P.buyOffer=function(k){var x=Game.OFFERS[k],o=this.offerState();if(!x||!Game.FLAGS.proposedOffers)return false;if((x.once||x.lv)&&o.bought[k])return false;if(x.days3){o.bought[k]=1;o.trio[k]={start:this.now(),paid:0};this.claimTrio();return true}var g=x.gives,s=this.s;if(g.gems)s.gems+=g.gems;if(g.gold)s.gold+=g.gold;if(g.shards){var e=EV(this);e.shards=(e.shards||0)+g.shards}if(g.cosmetic&&s.cosmetics&&s.cosmetics.indexOf(g.cosmetic)<0)s.cosmetics.push(g.cosmetic);if(g.hero)this.earnHero(g.hero);o.bought[k]=1;if(k==='stuck_boss')o.timers.stuck=0;return true};
Object.keys(Game.OFFERS).forEach(function(k){var x=Game.OFFERS[k];Game.PRODUCTS[k]={price:x.price,offer:true,once:!!(x.once||x.lv)};if(Game.V1_PRODUCTS.indexOf(k)<0)Game.V1_PRODUCTS.push(k)});Game.OFFER_CONSUMABLE=['stuck_boss','comeback','weekend'];if(Game.V1_PRODUCTS.indexOf('piggy')<0)Game.V1_PRODUCTS.push('piggy');['gems_mega','gems_ultra'].forEach(function(k){if(Game.V1_PRODUCTS.indexOf(k)<0)Game.V1_PRODUCTS.push(k)});
var oDelOfr=P.deliver;P.deliver=function(id,restore){var x=Game.OFFERS[id];if(!x)return oDelOfr.apply(this,arguments);var o=this.offerState();if(o.bought[id]&&(x.once||x.lv))return{ok:true,dup:true};if(restore&&Game.OFFER_CONSUMABLE.indexOf(id)>=0)return{ok:true,skipped:true};var was=Game.FLAGS.proposedOffers;Game.FLAGS.proposedOffers=true;var ok=this.buyOffer(id);Game.FLAGS.proposedOffers=was;if(ok&&this.s.purchases&&x.once)this.s.purchases.push(id);return{ok:ok}};
var oOOfr=P.offerOpen;P.offerOpen=function(id){if(Game.OFFERS[id])return this.offersAvailable(this.now()).indexOf(id)>=0;return oOOfr.apply(this,arguments)};
var oFOfr=P.fight;P.fight=function(){var st=this.s.stage,r=oFOfr.call(this);if(r&&!r.win)this.offerNoteLoss(st,this.now());return r};
var oOffOfr=P.offline;P.offline=function(now){this.offerComeback(now);return oOffOfr.apply(this,arguments)};
P.grantGives=function(g,f){var s=this.s;f=f||1;if(g.gems)s.gems+=Math.round(g.gems*f);if(g.gold)s.gold+=Math.round(g.gold*f);if(g.shards){var e=EV(this);e.shards=(e.shards||0)+Math.round(g.shards*f)}};
P.claimTrio=function(){var o=this.offerState(),self=this,now=this.now(),out=0;Object.keys(o.trio).forEach(function(k){var t=o.trio[k],due=Math.min(3,1+Math.floor((now-t.start)/864e5));while(t.paid<due){self.grantGives(Game.OFFERS[k].gives,1/3);t.paid++;out++}});return out};
var oSSt=P.sessionStart;if(oSSt)P.sessionStart=function(){var r=oSSt.apply(this,arguments);if(this.s.offers)this.claimTrio();return r};
var oFW=P.fight;P.fight=function(){var r=oFW.call(this);if(r&&r.win&&r.enemy&&r.enemy.boss){var o=this.offerState();if(!o.timers.welcome&&!o.bought.welcome)o.timers.welcome=this.now()+72*36e5}return r};
// Refunds/revocations never push balances negative.
P.refund=function(k){var x=Game.OFFERS[k]||null,p=Game.PRODUCTS[k],s=this.s,g=x?x.gives:(p&&p.gives)||{},ex=(p&&p.extra)||0;if(g.gems)s.gems=Math.max(0,s.gems-(g.gems+ex));if(g.gold)s.gold=Math.max(0,s.gold-g.gold);if(g.shards){var e=EV(this);e.shards=Math.max(0,(e.shards||0)-g.shards)}if(x&&this.s.offers)delete this.s.offers.bought[k];return true};
Game.BEST_VALUE='gems_ultra';
// ---- Resonance level floor (AFK Journey-style): a newly earned/fused hero starts at the average of your top RESONANCE_TOP team levels, never Lv 1. No art. ----
Game.RESONANCE_TOP=3;
P.teamLevels=function(){var s=this.s,L=s.lvl||1,a=[L,L],r=s.roster||{};/* lead + companion fight at the shared hero level; other roster heroes keep their own */Object.keys(r).forEach(function(k){if(k!==s.hero)a.push(r[k].lvl||1)});return a.sort(function(x,y){return y-x})};
P.resonanceLv=function(){var a=this.teamLevels().slice(0,Game.RESONANCE_TOP),m=a.reduce(function(x,y){return x+y},0)/a.length,cap=this.levelCap?this.levelCap():Infinity;return Math.max(1,Math.min(cap,Math.floor(m)))};
P.heroStartLv=function(){return this.resonanceLv()};
// keep roster heroes resonating: nobody on the team sits below the floor after a fuse or a new hero
P.resonate=function(){var r=this.s.roster||{},h=this.s.hero;if(h&&r[h]&&(r[h].lvl||1)<this.s.lvl)r[h].lvl=this.s.lvl;var f=this.resonanceLv(),n=0;Object.keys(r).forEach(function(k){if((r[k].lvl||1)<f){r[k].lvl=f;n++}});return n};
var rz_oEarnR=P.earnHero;P.earnHero=function(id){var x=rz_oEarnR.apply(this,arguments);if(x)this.resonate();return x};
var rz_oFuseR=P.doFuse;P.doFuse=function(){var z=rz_oFuseR.apply(this,arguments);if(z){z.startLv=this.resonanceLv();this.resonate()}return z};
var rz_oRefR=P.refuse;P.refuse=function(){var ok=rz_oRefR.apply(this,arguments);if(ok)this.resonate();return ok};
var rz_oFR=P.fight;P.fight=function(){var r=rz_oFR.apply(this,arguments);if(r&&r.levelUps)this.resonate();return r};
// ---- Island completion log: per island, bonus pickups found vs missed (missed = "?") + explore spots. EN + ES. ----
Game.LOG_TEXT={en:{title:'Island log',pickups:'Bonus pickups',spots:'Explore spots',found:'found',missed:'missed',stage:'Stage',none:'No bonus pickups seen here yet.',again:'Missed spots show as ?. Come back for a second pass!',done:'Everything found here!',spot:'Spot',got:'found',wait:'still here'},
 es:{title:'Registro de la isla',pickups:'Premios ocultos',spots:'Lugares por explorar',found:'encontrados',missed:'perdidos',stage:'Nivel',none:'Todav\u00eda no has visto premios ocultos aqu\u00ed.',again:'Los lugares perdidos se ven como ?. \u00a1Vuelve para una segunda vuelta!',done:'\u00a1Encontraste todo aqu\u00ed!',spot:'Lugar',got:'encontrado',wait:'sigue aqu\u00ed'}};
Game.logText=function(lang){return Game.LOG_TEXT[String(lang||'en').slice(0,2).toLowerCase()]||Game.LOG_TEXT.en};
P.bonusLog=function(){var b=this.bonusState();if(!b.log||typeof b.log!=='object')b.log={};return b.log};
var rz_oBR=P.bonusRoll;P.bonusRoll=function(stage){var b=this.bonusState(),old=b.live;if(old&&!this.bonusLog()[old.stage])this.bonusLog()[old.stage]='m';var p=rz_oBR.apply(this,arguments);if(p&&!this.bonusLog()[stage])this.bonusLog()[stage]='p';return p};
var rz_oFBL=P.fight;P.fight=function(){var b=this.bonusState(),old=b.live,r=rz_oFBL.apply(this,arguments);if(old&&!b.live&&this.bonusLog()[old.stage]==='p'&&!(r&&r.bonus&&r.bonus===old))this.bonusLog()[old.stage]='m';return r};
var rz_oCB=P.claimBonus;P.claimBonus=function(){var p=rz_oCB.apply(this,arguments);if(p)this.bonusLog()[p.stage]='f';return p};
P.islandLog=function(i,lang){var T=Game.logText(lang),L=this.bonusLog(),st=[],f=0,m=0,live=this.bonusPickup();
 for(var k=i*10+1;k<=i*10+10;k++){var v=L[k];if(v==='p'&&live&&live.stage===k)v='p';else if(v==='p')v='m';if(!v)continue;if(v==='f')f++;else if(v==='m')m++;st.push({stage:k,state:v==='f'?'found':v==='m'?'missed':'waiting',text:T.stage+' '+k+': '+(v==='f'?T.got:v==='m'?'?':T.wait)})}
 var ex=this.sx?this.sx().explore||{}:{},spots=Game.EXPLORE_MARKS.map(function(x,j){var got=!!ex[i+':'+j];return{spot:j,found:got,text:T.spot+' '+(j+1)+' ('+x[0]+'%): '+(got?T.got:'?')}}),sf=spots.filter(function(x){return x.found}).length;
 return{island:i,title:T.title+' '+(i+1),pickups:st,found:f,missed:m,spots:spots,spotsFound:sf,spotsMissed:spots.length-sf,
  summary:T.pickups+': '+f+' '+T.found+', '+m+' '+T.missed+' \u00b7 '+T.spots+': '+sf+'/'+spots.length,note:st.length?(m||sf<spots.length?T.again:T.done):T.none}};
// ---- v1 store (2026-10-24, from scouting/crest_iap_research.md): 6 products only. Parked products stay in code (delivery honored) but are never sold or shown. ----
Game.PRODUCTS.blessing={price:4.99,once:true,nonConsumable:true,gives:{},blessing:true};
Game.BLESSING_MULT=1.5;Game.BLESSING_CAP_H=12;
Game.V1_PRODUCTS.length=0;['starter','blessing','pass','passPlus','gems_s','gems_m','gems_l','gems_xxl','gems_mega','founder'].forEach(function(k){Game.V1_PRODUCTS.push(k)});
Game.BEST_VALUE='gems_mega';if(Game.UNLOCKS[0].shop.indexOf('blessing')<0)Game.UNLOCKS[0].shop.push('blessing');['gems_l','gems_xxl','gems_mega','founder','pass','passPlus'].forEach(function(k){if(Game.UNLOCKS[0].shop.indexOf(k)<0)Game.UNLOCKS[0].shop.push(k)});
var oPCv=Game.packContents;Game.packContents=function(k){if(k==='blessing')return 'Crest Blessing: +50% idle gold forever (no XP boost). One-time purchase, restorable.';return oPCv(k)};
var oDelB=P.deliver;P.deliver=function(id,restore){if(id==='blessing'){var s=this.s;s.blessing=true;s.purchases=s.purchases||[];if(s.purchases.indexOf('blessing')<0)s.purchases.push('blessing');return{ok:true}}return oDelB.apply(this,arguments)};
var oBuyB=P.buy;P.buy=function(id){if(id==='blessing'){if(!this.s.gate)return{ok:false,reason:'parent_gate'};if(this.s.blessing)return{ok:true,dup:true};return this.deliver('blessing')}return oBuyB.apply(this,arguments)};
var oRateB=P.offlineRate;P.offlineRate=function(){var r=oRateB.call(this);if(this.s.blessing)r={gold:Math.round(r.gold*Game.BLESSING_MULT),xp:r.xp}/* Oct 24: gold only, never XP */;return r};
var oRefB=P.refund;P.refund=function(k){if(k==='blessing'){this.s.blessing=false;var i=(this.s.purchases||[]).indexOf('blessing');if(i>=0)this.s.purchases.splice(i,1);return true}return oRefB.apply(this,arguments)};
// v1: parked limited-time offers never show (no countdowns, no after-loss deals).
var oOAv=P.offersAvailable;P.offersAvailable=function(now){var self=this;return oOAv.call(this,now).filter(function(k){return self.isV1(k)})};
// Milestone offers: Starter after the stage-3 win, Blessing after the island-1 boss (stage 10). Each shows once, dismissible, only right after that win. Never at launch, never after a loss.
Game.MILESTONE_OFFERS=[{key:'starter',stage:3},{key:'blessing',stage:10}];
var oFM=P.fight;P.fight=function(){var st=this.s.stage,r=oFM.apply(this,arguments),s=this.s;if(r&&r.win){s.offerSeen=s.offerSeen||{};var self=this;Game.MILESTONE_OFFERS.forEach(function(m){if(st===m.stage&&!s.offerSeen[m.key]&&(s.purchases||[]).indexOf(m.key)<0&&!(m.key==='blessing'&&s.blessing))self._pendingOffer=m.key})}else this._pendingOffer=null;return r};
P.offerPopup=function(now,inBattle){if(inBattle||!this._pendingOffer)return null;var k=this._pendingOffer;this._pendingOffer=null;this.s.offerSeen=this.s.offerSeen||{};this.s.offerSeen[k]=1;return{key:k,text:Game.packContents(k),dismissible:true}};
// Big-spender options (shop only: never in popups or milestone offers). Fixed contents, no random items, no timers.
Game.PRODUCTS.founder={price:29.99,once:true,nonConsumable:true,gives:{gems:3000},founder:true};Game.FOUNDER_GEMS=3000;
var oPCf=Game.packContents;Game.packContents=function(k){if(k==='founder')return "Founder's Pack: Crest Blessing (+50% idle gold forever (no XP boost)) + 3,000 gems + Founder title and badge. One-time purchase, restorable.";if(k==='passPlus')return 'Crest Pass Premium (30 days): everything in the Crest Pass plus more gems ('+Game.PRODUCTS.passPlus.instant+' now + '+Game.PRODUCTS.passPlus.daily.gems+'/day) and the Crest Royal outfit. Does not auto-renew.';return oPCf(k)};
var oDelF=P.deliver;P.deliver=function(id,restore){if(id==='founder'){var s=this.s;s.purchases=s.purchases||[];if(s.purchases.indexOf('founder')>=0)return{ok:true,dup:true};s.purchases.push('founder');s.blessing=true;s.founder=true;s.title='Founder';if(!restore||!s.founderGemsGiven){s.gems=(s.gems||0)+Game.FOUNDER_GEMS;s.founderGemsGiven=true}return{ok:true}}return oDelF.apply(this,arguments)};
var oBuyF=P.buy;P.buy=function(id){if(id==='founder'){if(!this.s.gate)return{ok:false,reason:'parent_gate'};return this.deliver('founder')}return oBuyF.apply(this,arguments)};
var oRefF=P.refund;P.refund=function(k){if(k==='founder'){var s=this.s;s.founder=false;s.title=null;s.gems=Math.max(0,(s.gems||0)-Game.FOUNDER_GEMS);var i=(s.purchases||[]).indexOf('founder');if(i>=0)s.purchases.splice(i,1);if((s.purchases||[]).indexOf('blessing')<0)s.blessing=false;return true}return oRefF.apply(this,arguments)};
// Pass: free lane is visible to everyone; paid lane adds to it. Days left shown; never auto-renews.
Game.PASS_FREE_TRACK=Game.FREE_GEMS_PER_DAY;
P.passInfo=function(){var s=this.s,p=Game.PRODUCTS.pass;return{free:'Free track (everyone): '+Game.PASS_FREE_TRACK+' gems/day from daily quests',paid:'Crest Pass track: '+p.instant+' gems now + '+p.daily.gems+' gems/day, +10% gold, Crest Pass Cape, Claim-all quests',daysLeft:s.passDays||0,renew:'One-time purchase. Lasts 30 days. Does not auto-renew.'}};

// Spanish for shop/offer/purchase text, follows the player's saved language choice (s.lang), English by default. Applied to rendered HTML.
Game.SHOP_ES=[
["Every item shows exactly what you get. No random rewards, ever.","Cada artículo muestra exactamente lo que recibes. Nunca hay premios al azar."],
["Already bought something?","¿Ya compraste algo?"],["Get your Crest Blessing, Starter Pack and Pass back on this device.","Recupera tu Bendición del Escudo, tu Paquete de Inicio y tu Pase en este dispositivo."],
["Restore Purchases","Restaurar compras"],["Free for everyone, no purchase needed.","Gratis para todos, sin compras."],
["Crest Blessing owned: +50% idle gold.","Bendición del Escudo activa: +50% de oro en reposo."],
["Thank you for supporting Crest Fusion!","¡Gracias por apoyar Crest Fusion!"],
["Crest Blessing: +50% idle gold forever (no XP boost). One-time purchase, restorable.","Bendición del Escudo: +50% de oro en reposo para siempre (sin XP). Compra única, restaurable."],
["Founder's Pack: Crest Blessing (+50% idle gold forever (no XP boost)) + 3,000 gems + Founder title and badge. One-time purchase, restorable.","Paquete del Fundador: Bendición del Escudo (+50% de oro en reposo para siempre (sin XP)) + 3,000 gemas + título e insignia de Fundador. Compra única, restaurable."],
["One-time purchase. Blessing and Founder title are yours forever and restorable; gems are added once.","Compra única. La Bendición y el título de Fundador son tuyos para siempre y se pueden restaurar; las gemas se añaden una vez."],
["One-time purchase. Yours forever. Restore it any time with Restore Purchases.","Compra única. Tuya para siempre. Restáurala cuando quieras con Restaurar compras."],
["One-time purchase. Lasts 30 days. Does not auto-renew.","Compra única. Dura 30 días. No se renueva automáticamente."],
["One-time purchase. Lasts 7 days. Does not auto-renew.","Compra única. Dura 7 días. No se renueva automáticamente."],
["Price shown is your local App Store price.","El precio mostrado es el precio local de tu App Store."],
["Does not auto-renew.","No se renueva automáticamente."],
["Exactly 30 shards. You choose which pet gets them. Every shard can also be earned free in play.","Exactamente 30 fragmentos. Tú eliges qué mascota los recibe. Cada fragmento también se puede ganar gratis jugando."],
["Crest Pass Premium (30 days)","Pase del Escudo Premium (30 días)"],["Crest Pass (30 days)","Pase del Escudo (30 días)"],["Crest Pass track","Pista del Pase del Escudo"],
["Crest Blessing (permanent)","Bendición del Escudo (permanente)"],["Founder's Pack (one time)","Paquete del Fundador (una vez)"],["Starter Pack (once)","Paquete de Inicio (una vez)"],
[">Crest Pass<",">Pase del Escudo<"],["Big Bundles","Grandes paquetes"],["Special Offers","Ofertas especiales"],["Top Up","Recargar"],["Cosmetics (no stats)","Cosméticos (sin estadísticas)"],
["Moon Ninja outfit","Traje de Ninja Lunar"],["Sky Pirate outfit","Traje de Pirata del Cielo"],["Raincoat pet skin","Aspecto de impermeable para mascota"],["Look only","Solo apariencia"],
["Break the Piggy Bank","Romper la alcancía"],["Gems saved","Gemas ahorradas"],["30 Wild Pet Shards","30 fragmentos de mascota comodín"],
["FIRST BUY x2","PRIMERA COMPRA x2"],["BEST VALUE","MEJOR VALOR"],["(x2 first time)","(x2 la primera vez)"],
["Free track (everyone)","Pista gratis (todos)"],["from daily quests","de misiones diarias"],["Crest Pass active","Pase del Escudo activo"],
["Privacy Policy","Política de privacidad"],["Terms of Use","Términos de uso"],[">Support<",">Soporte<"],[">Terms<",">Términos<"],[">Privacy<",">Privacidad<"],
["New in the Shop","Nuevo en la tienda"],["Fixed contents. No random rewards. Shown once.","Contenido fijo. Sin premios al azar. Se muestra una vez."],["See in Shop","Ver en la tienda"],["No thanks","No, gracias"],
["Grown-ups only","Solo adultos"],[">Continue<",">Continuar<"],[">Cancel<",">Cancelar<"],["Connecting to App Store...","Conectando con la App Store..."],
["Thank you! Delivered instantly.","¡Gracias! Entregado al instante."],["Not available","No disponible"],["Restored","Restaurado"],["nothing yet","nada todavía"],
["Hero Scarf","Bufanda de héroe"],["Crest Royal outfit","traje Real del Escudo"],["everything in the Crest Pass plus more gems","todo lo del Pase del Escudo más gemas"],
["Founder title and badge","título e insignia de Fundador"],["(first purchase doubles the base gems)","(la primera compra duplica las gemas base)"],
["more shop sections unlock as you progress.","secciones más de la tienda se desbloquean al avanzar."],
["Paid out over 3 days (1/3 each day): ","Se entrega en 3 días (1/3 cada día): "],["(you choose the pet)","(tú eliges la mascota)"],
[" days left"," días restantes"],["fusion shards","fragmentos de fusión"],["pet shards","fragmentos de mascota"],["(exclusive cosmetic)","(cosmético exclusivo)"],["(cosmetic)","(cosmético)"],["(gear)","(equipo)"],
["+10% gold, Crest Pass Cape, Claim-all quests","+10% de oro, Capa del Pase, reclamar todas las misiones"],
[/(\d[\d,]*) gems now/g,"$1 gemas ahora"],[/gems\/day for (\d+) days/g,"gemas/día durante $1 días"],[/(\d[\d,]*) gems\/day/g,"$1 gemas/día"],[/\/day for (\d+) days/g,"/día durante $1 días"],[/(\d) gems\b/g,"$1 gemas"],[/(\d) gold\b/g,"$1 oro"],[/ extra\b/g," extra"],[/% value/g,"% de valor"],[/\/day\b/g,"/día"],[/>Shop</g,">Tienda<"]];
Game.isEs=function(lang){return String(lang||'').slice(0,2).toLowerCase()==='es'};
Game.shopL10n=function(html,lang){if(!Game.isEs(lang)||!html)return html;var out=String(html);Game.SHOP_ES.forEach(function(r){out=typeof r[0]==='string'?out.split(r[0]).join(r[1]):out.replace(r[0],r[1])});return out};
// Language: English by default; Spanish only when the player picks it. Never read from the phone.
Game.LANGS=['en','es'];P.lang=function(){return this.s.lang==='es'?'es':'en'};
P.setLang=function(l){this.s.lang=l==='es'?'es':'en';this.s.langAsked=true;return this.s.lang};
P.needsLangPick=function(){return !this.s.langAsked};
P.shopText=function(h){return Game.shopL10n(h,this.lang())};P.bonusStrings=function(){return Game.bonusText(this.lang())};P.logStrings=function(){return Game.logText(this.lang())};
if(typeof module!=='undefined')module.exports=Game;})(this);
