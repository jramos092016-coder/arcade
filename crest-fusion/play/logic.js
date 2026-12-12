// Crest Fusion: offline idle RPG core. Pure, deterministic, testable. No gacha, no random paid items.
(function(root){
var CLASSES={blade:{name:'Blade',hp:171,atk:18,def:5,passive:'Bulwark: highest HP'},ranger:{name:'Ranger',hp:91,atk:20,def:4,dodge:3,passive:'Evasion (Lv 10+): dodges every 3rd enemy attack'},mage:{name:'Storm Mage',hp:112,atk:21,def:4,ward:0.14,passive:'Arcane Ward: takes 14% less damage'},cleric:{name:'Sun Cleric',hp:114,atk:10,def:6,passive:'Sunlight: heals with skills'}};
// 36 skills: 9 per class. tags drive combos.
var SK=[], defs={
 blade:[['Cleave','dmg',1.6,'phys'],['Parry','buff',0,'guard'],['Whirlwind','aoe',1.1,'phys'],['Rend','dot',0.5,'bleed'],['War Cry','buff',0,'rage'],['Execute','dmg',2.4,'phys'],['Iron Skin','buff',0,'guard'],['Riposte','dmg',1.3,'guard'],['Earthsplit','aoe',1.8,'stun']],
 ranger:[['Twin Shot','dmg',1.5,'phys'],['Poison Arrow','dot',0.6,'poison'],['Volley','aoe',1.0,'phys'],['Hawk Strike','dmg',1.9,'mark'],['Trap','dmg',0.8,'stun'],['Hunter Mark','buff',0,'mark'],['Wind Step','buff',0,'haste'],['Piercing Bolt','dmg',2.2,'mark'],['Rain of Thorns','aoe',1.4,'poison']],
 mage:[['Fireball','dmg',1.4,'fire'],['Frost Nova','aoe',1.0,'frost'],['Chain Lightning','aoe',1.3,'shock'],['Ignite','dot',0.7,'fire'],['Mana Shield','buff',0,'guard'],['Meteor','aoe',2.2,'fire'],['Static Field','dot',0.5,'shock'],['Shatter','dmg',2.0,'frost'],['Arcane Surge','buff',0,'rage']],
 cleric:[['Smite','dmg',1.4,'holy'],['Heal','heal',0.35,'holy'],['Sunburst','aoe',1.2,'holy'],['Blessing','buff',0,'guard'],['Judgment','dmg',2.0,'holy'],['Renew','heal',0.2,'holy'],['Radiance','dot',0.5,'holy'],['Sanctuary','heal',0.5,'guard'],['Dawnbreak','aoe',2.0,'stun']]};
Object.keys(defs).forEach(function(c){defs[c].forEach(function(d,i){SK.push({id:c+i,cls:c,name:d[0],kind:d[1],pow:d[2],tag:d[3],cd:2+(i%4),unlock:1+i*2});});});
// Combos: tag pairs across equipped skills give a named bonus.
var COMBOS=[{a:'frost',b:'phys',name:'Shatterstrike',mult:1.5},{a:'poison',b:'fire',name:'Toxic Blaze',mult:1.4},{a:'mark',b:'shock',name:'Lightning Rod',mult:1.5},{a:'bleed',b:'holy',name:'Judgment Day',mult:1.3},{a:'stun',b:'mark',name:'Sitting Duck',mult:1.6},{a:'rage',b:'fire',name:'Inferno Fury',mult:1.4},{a:'guard',b:'holy',name:'Bastion',mult:1.2},{a:'haste',b:'phys',name:'Flurry',mult:1.3}];
var REGIONS=[{id:'meadow',name:'Moonlit Wilds',lvl:1,boss:'King Slimeworth III'},{id:'woods',name:'Whisperwood',lvl:6,boss:'Grumbleroot the Ent'},{id:'dunes',name:'Sunscorch Dunes',lvl:12,boss:'Pharaoh Crab'}]; // v1 = 3 islands. Islands 4-8 live in future_content/ (not shipped).
var MERCHANT=[{id:'potion',name:'Big Potion',cost:120,cur:'gold'},{id:'tome',name:'Skill Tome',cost:400,cur:'gold'},{id:'whet',name:'Whetstone (+5% ATK)',cost:900,cur:'gold'},{id:'cape',name:'Wanderer Cape (cosmetic)',cost:60,cur:'gems'},{id:'map',name:'Treasure Map (fixed 2,000 gold)',cost:1200,cur:'gold'}];
var PRODUCTS={starter:{price:0.99,once:true,gives:{gems:200,gold:5000,cosmetic:'Hero Scarf'}},pass:{price:3.99,days:30,instant:300,daily:{gems:90}},passPlus:{price:9.99,days:30,plus:true,instant:600,daily:{gems:180},cosmetic:'Crest Royal'},weekpack:{price:7.99,days:7,instant:200,daily:{gems:150,treats:10}},piggy:{price:2.99},gems_xs:{price:0.99,gives:{gems:60},extra:0},gems_s:{price:1.99,gives:{gems:120},extra:10},gems_m:{price:4.99,gives:{gems:300},extra:50},gems_l:{price:9.99,gives:{gems:600},extra:150},gems_xl:{price:14.99,gives:{gems:900},extra:250,minAge:16},gems_xxl:{price:19.99,gives:{gems:1200},extra:400,minAge:16},gems_mega:{price:49.99,gives:{gems:3000},extra:1300,minAge:16},gems_ultra:{price:99.99,gives:{gems:6000},extra:3200,minAge:16},outfit_ninja:{price:4.99,cosmetic:'Moon Ninja'},outfit_pirate:{price:4.99,cosmetic:'Sky Pirate'},petskin_raincoat:{price:1.99,cosmetic:'Raincoat Pet Skin'}};
function Game(s){this.s=Object.assign({c1:'ranger',c2:'mage',lvl:1,xp:0,gold:0,gems:0,piggy:0,piggyCap:3000,stage:1,region:0,equipped:[],skillLv:{},atkBonus:0,passDays:0,passPlus:false,cosmetics:[],purchases:[],gate:false,last:null,age:12,inv:{}},s||{});if(!this.s.equipped.length)this.s.equipped=this.unlocked().slice(0,4).map(function(k){return k.id;});}
Game.CLASSES=CLASSES;Game.SKILLS=SK;Game.COMBOS=COMBOS;Game.REGIONS=REGIONS;Game.MERCHANT=MERCHANT;Game.PRODUCTS=PRODUCTS;
var P=Game.prototype;
P.stats=function(){var a=CLASSES[this.s.c1],b=CLASSES[this.s.c2],L=this.s.lvl,hs8=Game.HSTAT&&Game.HSTAT[this.s.hero];if(hs8){a=hs8;b=hs8;}return{hp:Math.round((a.hp+b.hp)/2*Math.pow(1.07,L-1)),atk:Math.round((a.atk+b.atk)/2*Math.pow(1.065,L-1)*(1+this.s.atkBonus)),def:Math.round((a.def+b.def)/2*Math.pow(1.05,L-1))};};
P.unlocked=function(){var s=this.s;return SK.filter(function(k){return (k.cls===s.c1||k.cls===s.c2)&&k.unlock<=s.lvl*2+1;});};
P.equip=function(ids){if(ids.length>6)return false;var u=this.unlocked().map(function(k){return k.id;});if(!ids.every(function(i){return u.indexOf(i)>=0;}))return false;this.s.equipped=ids.slice();return true;};
P.activeCombos=function(){var tags=this.s.equipped.map(function(i){return SK.filter(function(k){return k.id===i;})[0].tag;});return COMBOS.filter(function(c){return tags.indexOf(c.a)>=0&&tags.indexOf(c.b)>=0;});};
P.enemy=function(stage){var r=REGIONS[Math.min(REGIONS.length-1,Math.floor((stage-1)/10))],boss=stage%10===0;var g0=Math.pow(Game.ENEMY_G,stage-1),m=g0*(boss?3*Game.BOSS_HP:1),ma=g0*(boss?3:1),md=g0*(boss?Game.BOSS_DEF:1);return{name:boss?r.boss:'Wild '+r.name.split(' ')[0]+' critter',boss:boss,hp:Math.round(60*m),atk:Math.round(7*ma),def:Math.round(2*md),gold:Math.round(15*Math.pow(1.11,stage)*(boss?5:1)),xp:Math.round(10*Math.pow(1.1,stage)*(boss?4:1))};};
// Smart auto battle: deterministic. AI heals <40% hp, opens with buffs, uses aoe/dot vs boss early, finisher when enemy <30%.
P.battle=function(stage){var st=this.stats(),e=this.enemy(stage),hp=st.hp,ehp=e.hp,log=[],cds={},buff=1,dot=0,t=0,eq=this.s.equipped.map(function(i){return SK.filter(function(k){return k.id===i;})[0];}),self=this;
 var C1=CLASSES[this.s.c1],C2=CLASSES[this.s.c2],pas={dodge:C1.dodge||C2.dodge||0,ward:(C1.ward||0)+(C2.ward||0)+((this.fusionMods&&this.fusionMods().ward)||0)},hm=(this.fusionMods&&this.fusionMods().heal)||1;
 var cm=this.activeCombos().reduce(function(m,c){return m*c.mult;},1);var lvOf=function(k){return self.skillPower?self.skillPower(k.id):(1+0.1*((self.s.skillLv[k.id])||0));};
 while(hp>0&&ehp>0&&t<60){t++;var avail=eq.filter(function(k){return !(cds[k.id]>0);});var pick=null;
  if(hp<st.hp*0.4)pick=avail.filter(function(k){return k.kind==='heal';})[0];
  if(!pick&&t===1)pick=avail.filter(function(k){return k.kind==='buff';})[0];
  if(!pick&&ehp<e.hp*0.3)pick=avail.filter(function(k){return k.kind==='dmg';}).sort(function(a,b){return b.pow-a.pow;})[0];
  if(!pick&&!dot)pick=avail.filter(function(k){return k.kind==='dot';})[0];
  if(!pick)pick=self.s.castOrder?avail.filter(function(k){return k.kind!=='heal'&&k.kind!=='buff';})[0]:avail.filter(function(k){return k.kind!=='heal'&&k.kind!=='buff';}).sort(function(a,b){return b.pow-a.pow;})[0];
  var dmg=0;if(pick){cds[pick.id]=pick.cd+1;
   if(pick.kind==='heal'){var h=Math.round(st.hp*pick.pow*lvOf(pick)*hm);hp=Math.min(st.hp,hp+h);log.push({t:t,who:'hero',skill:pick.name,heal:h});}
   else if(pick.kind==='buff'){buff+=0.25;log.push({t:t,who:'hero',skill:pick.name,buff:buff});}
   else if(pick.kind==='dot'){dot=Math.round(st.atk*pick.pow*lvOf(pick)*cm);log.push({t:t,who:'hero',skill:pick.name,dot:dot});}
   else{dmg=Math.max(Math.max(1,Math.round(st.atk*Game.DMG_FLOOR)),Math.round(st.atk*pick.pow*lvOf(pick)*buff*cm-e.def));}}
  else dmg=Math.max(Math.max(1,Math.round(st.atk*Game.DMG_FLOOR)),Math.round(st.atk*buff-e.def));
  if(dmg){ehp-=dmg;log.push({t:t,who:'hero',skill:pick?pick.name:'Attack',dmg:dmg});}
  if(dot&&ehp>0){ehp-=dot;log.push({t:t,who:'dot',dmg:dot});}
  Object.keys(cds).forEach(function(k){cds[k]--;});
  if(ehp>0){var ed=Math.max(1,Math.round(Game.defHit(e.atk,st.def)*(1-pas.ward)));if(pas.dodge&&this.s.lvl>=10&&t%pas.dodge===0){ed=0;log.push({t:t,who:'enemy',dodge:true});}hp-=ed;log.push({t:t,who:'enemy',dmg:ed});}}
 return{win:ehp<=0&&hp>0,turns:t,enemy:e,log:log,combos:this.activeCombos().map(function(c){return c.name;})};};
P.xpNeed=function(){return Math.round(50*Math.pow(1.18,this.s.lvl-1));};
P.gainXP=function(x){this.s.xp+=x;var ups=0;while(this.s.xp>=this.xpNeed()){this.s.xp-=this.xpNeed();this.s.lvl++;ups++;}return ups;};
P.earn=function(g){this.s.gold+=g;this.s.piggy=Math.min(this.s.piggyCap,this.s.piggy+Math.floor(g/10));};
P.fight=function(){var r=this.battle(this.s.stage);if(r.win){var mult=this.s.passDays>0?1.1:1;this.earn(Math.round(r.enemy.gold*mult));r.levelUps=this.gainXP(Math.round(r.enemy.xp));/* Oct 24: pass gives +10% gold only, never XP */this.s.stage++;this.s.region=Math.min(REGIONS.length-1,Math.floor((this.s.stage-1)/10));}return r;};
// Offline: rate from highest cleared stage, capped 12h for everyone, no RNG.
Game.DEF_K=0.8;Game.defHit=function(atk,def){var K=Math.max(1,atk*Game.DEF_K);return atk*K/(K+Math.max(0,def))};/* bugfix Oct 24: divisive defense, K=0.8*enemy ATK (tuned so island/fusion pacing tests hold): def=atk -> 44% hit instead of the old 1-dmg cliff */Game.localDay=function(t,tz){t=t==null?Date.now():t;if(tz==null)tz=new Date(t).getTimezoneOffset();return Math.floor((t-tz*6e4)/864e5)};Game.ENEMY_G=1.1472;Game.BOSS_DEF=1.5;Game.BOSS_HP=1.08;Game.DMG_FLOOR=0.15; /* bosses: HP 3x*BOSS_HP (3.24x), ATK 3x, DEF only 1.5x (was 3x); every hit does >=15% ATK so walls show progress */Game.IDLE_RATE=0.33;Game.IDLE_XP_RATE=0.335;/* pacing 2026-10-24: was one 0.5 rate (island 2 in 8-11 idle h). Gold 0.33 / XP 0.335 puts island 2 at 13-18.5 h and keeps fusion at hour 20-26 */P.offlineRate=function(){var e=this.enemy(Math.max(1,this.s.stage-1)),k=6*Game.IDLE_RATE,kx=6*(Game.IDLE_XP_RATE==null?Game.IDLE_RATE:Game.IDLE_XP_RATE);return{gold:e.gold*k,xp:e.xp*kx};}; // per hour-ish units: 6 kills/min? use per minute
Game.OFFLINE_FULL_MIN=480;Game.OFFLINE_FALLOFF=0.5;Game.OFFLINE_SLOW_MIN=1440;Game.OFFLINE_SLOW=0.25;/* Oct 25 r6 (Jorge OK): offline is UNCAPPED. Closed form, no stepping: full rate 0-8h, half rate 8-24h, quarter rate after 24h. Idle base rate is ~1/3 of active play, so offline always stays behind playing. */
Game.offlineUnits=function(mins){mins=Math.max(0,mins);var F=Game.OFFLINE_FULL_MIN,S=Game.OFFLINE_SLOW_MIN;return Math.min(mins,F)+Game.OFFLINE_FALLOFF*Math.max(0,Math.min(mins,S)-F)+Game.OFFLINE_SLOW*Math.max(0,mins-S)};
P.offline=function(now){var raw=now-(this.s.last==null?now:this.s.last),el=Math.max(0,raw);var mins=Math.floor(el/60000),r=this.offlineRate();if(raw>=0)this.s.last=now;/* clock set back -> pay 0 and keep last */var em=Game.offlineUnits(mins);var g=Math.floor(r.gold*em/6),x=Math.floor(r.xp*em/6);if(this.s.passDays>0){g=Math.round(g*1.1);}this.earn(g);var ups=this.gainXP(x);return{minutes:mins,gold:g,xp:x,levelUps:ups,capped:false,halfMinutes:Math.max(0,Math.min(mins,Game.OFFLINE_SLOW_MIN)-Game.OFFLINE_FULL_MIN),slowMinutes:Math.max(0,mins-Game.OFFLINE_SLOW_MIN)};};
P.merchantStock=function(day){var n=MERCHANT.length,o=[];for(var i=0;i<3;i++)o.push(MERCHANT[(day+i*2)%n]);return o;}; // fixed rotation by day, shown upfront
P.merchantBuy=function(id,day){var it=this.merchantStock(day).filter(function(m){return m.id===id;})[0];if(!it)return{ok:false,reason:'not_today'};var w=it.cur==='gold'?'gold':'gems';if(this.s[w]<it.cost)return{ok:false,reason:'funds'};this.s[w]-=it.cost;
 if(id==='whet')this.s.atkBonus+=0.05;else if(id==='map')this.s.gold+=2000;else if(id==='cape')this.s.cosmetics.push('Wanderer Cape');else this.s.inv[id]=(this.s.inv[id]||0)+1;return{ok:true};};
P.upgradeSkill=function(id){var c=Game.upCost(100,this.s.skillLv[id]||0,'skill');if(this.s.gold<c)return false;this.s.gold-=c;this.s.skillLv[id]=(this.s.skillLv[id]||0)+1;return true;};
Game.gate=function(seed){var a=12+seed%20,b=3+seed%7;return{q:a+' × '+b+' = ?',a:a*b};};
P.passGate=function(ans,g){this.s.gate=(+ans===g.a);return this.s.gate;};
P.buy=function(id){var p=PRODUCTS[id];if(!p)throw new Error('no product');if(!this.s.gate)return{ok:false,reason:'parent_gate'};if(p.minAge&&this.s.age<p.minAge)return{ok:false,reason:'age'};
 if(p.once&&this.s.purchases.indexOf(id)>=0)return{ok:false,reason:'owned'};if(p.cosmetic&&!p.days&&this.s.cosmetics.indexOf(p.cosmetic)>=0&&!p.gives)return{ok:false,reason:'owned'};
 if(id==='piggy'){if(this.s.piggy<=0)return{ok:false,reason:'empty'};this.s.gems+=this.s.piggy;this.s.piggy=0;}
 if(p.days){this.s.passDays=Math.max(this.s.passDays,p.days);this.s.passPlus=this.s.passPlus||!!p.plus;this.s.gems+=p.instant||0;}
 if(p.gives){var fb=this.s.firstBuy=this.s.firstBuy||[],dbl=p.extra!=null&&fb.indexOf(id)<0;if(p.extra!=null)fb.push(id);this.s.gems+=(p.gives.gems||0)*(dbl?2:1)+(p.extra||0);this.s.gold+=p.gives.gold||0;if(p.gives.cosmetic)this.s.cosmetics.push(p.gives.cosmetic);}
 if(p.cosmetic&&this.s.cosmetics.indexOf(p.cosmetic)<0)this.s.cosmetics.push(p.cosmetic);this.s.purchases.push(id);this.s.gate=false;return{ok:true};};
// deliver(): called by the native StoreKit 2 layer AFTER Apple verified the transaction (parental gate already passed in UI before buy).
// restore=true re-grants only non-consumable/active entitlements and never duplicates currency.
P.deliver=function(id,restore){var p=PRODUCTS[id];if(!p)return{ok:false,reason:'unknown'};var s=this.s;
 if(restore){if(!(p.once||p.cosmetic||p.days))return{ok:false,reason:'consumable'};if(s.purchases.indexOf(id)>=0)return{ok:true,dup:true};
  if(p.days){s.passDays=Math.max(s.passDays,1);s.passPlus=s.passPlus||!!p.plus;}if(p.cosmetic&&s.cosmetics.indexOf(p.cosmetic)<0)s.cosmetics.push(p.cosmetic);if(p.gives&&p.gives.cosmetic&&s.cosmetics.indexOf(p.gives.cosmetic)<0)s.cosmetics.push(p.gives.cosmetic);s.purchases.push(id);return{ok:true};}
 s.gate=true;var r=this.buy(id);if(!r.ok)s.gate=false;return r;};
Game.STORE_PREFIX='com.sunnyside.twincrest.';Game.storeIds=function(){return Object.keys(PRODUCTS).map(function(k){return Game.STORE_PREFIX+k;});};
P.restore=function(){var s=this.s;return s.purchases.filter(function(id){var p=PRODUCTS[id];return p.once||p.cosmetic||p.days;});};
// ===== v1 systems =====
// Gear: FIXED drops (stage n always drops the same item). Bosses drop named gear. Never sold for money.
var GEAR={};var SLOTS=['weapon','armor','charm'];
REGIONS.forEach(function(r,ri){for(var k=1;k<=10;k++){var st=ri*10+k;if(k%5)continue;var boss=k===10,slot=SLOTS[(st/5)%3];
 var tier=st/5;GEAR['g'+st]={id:'g'+st,stage:st,slot:boss?'weapon':slot,boss:boss,name:boss?r.boss.split(' ').slice(-1)[0]+"'s "+['Fang','Root','Claw','Mug','Hook','Feather','Ladle','Bookmark'][ri]:r.name.split(' ')[0]+' '+{weapon:'Blade',armor:'Mail',charm:'Charm'}[slot],
 atk:Math.round((boss?9:4)*Math.pow(1.19,tier)),hp:Math.round((boss?30:15)*Math.pow(1.19,tier)),def:Math.round((boss?3:1)*Math.pow(1.17,tier))};}});
(function(){var tier=8;GEAR.g40={id:'g40',stage:40,slot:'weapon',boss:true,name:"Oasis Warden's Mug",atk:Math.round(9*Math.pow(1.19,tier)),hp:Math.round(30*Math.pow(1.19,tier)),def:Math.round(3*Math.pow(1.17,tier))}})(); // kept id+stats for old saves; drops at stage 28 in v1
Game.GEAR=GEAR;Game.SLOTS=SLOTS;
// Hero weapon lines (v1.0.1). Weapon drops stay FIXED (same stage, same item id, so old saves migrate with no change);
// each weapon belongs to one of your two heroes (alternating by drop order) and its stat budget is re-allocated to that hero's role.
// No rarity rolls, no randomness, nothing sold for money.
Game.WEAPON_LINES={blade:{en:'Greatsword',es:'Mandoble',role:'Tank',alloc:{atk:0.85,hp:1.3,def:1.3},note:'HP + armor'},
 ranger:{en:'Longbow',es:'Arco Largo',role:'DPS (fragile)',alloc:{atk:1.2,hp:0.85,def:0.8},note:'attack'},
 mage:{en:'Stormstaff',es:'Báculo de Tormenta',role:'DPS (warded)',alloc:{atk:1.15,hp:0.9,def:0.9},note:'attack + some HP'},
 cleric:{en:'Sunmace',es:'Maza Solar',role:'Support',alloc:{atk:1.1,hp:1.1,def:1},note:'balanced: attack + HP, heals scale with HP'}};
Game.WEAPON_IDS=Object.keys(GEAR).filter(function(k){return GEAR[k].slot==='weapon'}).sort(function(a,b){return GEAR[a].stage-GEAR[b].stage});
Game.weaponOwner=function(id){return Game.WEAPON_IDS.indexOf(id)%2===0?'c1':'c2'};
P.gearView=function(id){var g=GEAR[id];if(!g)return null;if(g.slot!=='weapon')return Object.assign({es:g.name},g);
 var cls=this.s[Game.weaponOwner(id)],L=Game.WEAPON_LINES[cls],ri=Math.min(REGIONS.length-1,Math.floor((g.stage-1)/10)),R=REGIONS[ri],a=L.alloc;
 var BN=id==='g40'?'Oasis Warden':['Slimeworth','Grumbleroot','Pharaoh'][ri],pre=g.boss?BN+"'s ":R.name.split(' ')[0]+' ';
 return Object.assign({},g,{cls:cls,line:L.en,name:pre+L.en,es:L.es+' de '+(g.boss?BN:R.name.split(' ')[0]),atk:Math.round(g.atk*a.atk),hp:Math.round(g.hp*a.hp),def:Math.max(1,Math.round(g.def*a.def))})};
P.gearScore=function(id){var v=this.gearView(id);return v.atk+v.hp/6+v.def*2};

// Outfits: cosmetic only. Some earned, some bought, some event.
var OUTFITS=[{id:'starter',name:'Apprentice Garb',src:'free'},{id:'scarf',name:'Hero Scarf',src:'starter'},{id:'ninja',name:'Moon Ninja',src:'iap',pid:'outfit_ninja'},{id:'pirate',name:'Sky Pirate',src:'iap',pid:'outfit_pirate'},{id:'chef',name:'Battle Chef',src:'gems',cost:250},{id:'knight',name:'Sunforged Knight',src:'quest',stage:30},{id:'witch',name:'Pumpkin Witch',src:'event'},{id:'royal',name:'Crest Royal',src:'pass'},{id:'wander',name:'Wanderer Cape',src:'merchant'},{id:'starlight',name:'Starlight Regalia',src:'monthly'}];
Game.OUTFITS=OUTFITS;
PRODUCTS.outfit_ninja.cosmetic='Moon Ninja';PRODUCTS.outfit_pirate.cosmetic='Sky Pirate';PRODUCTS.starter.gives.cosmetic='Hero Scarf';PRODUCTS.passPlus.cosmetic='Crest Royal';PRODUCTS.pass.cosmetic='Crest Pass Cape';/* pass perk instead of XP: cosmetic cape + Claim-all quests convenience */
P.claimAllQuests=function(){if(!(this.s.passDays>0))return 0;var s=this.ensure(),k=0;if(s.quests&&s.quests.list)for(var i=0;i<s.quests.list.length;i++)if(this.claimQuest(i))k++;return k};
var baseInit=Game;
P.ensure=function(){var s=this.s;s.gear=s.gear||{};s.bag=s.bag||[];s.gearLv=s.gearLv||{};s.quests=s.quests||null;s.event=s.event||null;s.outfit=s.outfit||'Apprentice Garb';if(s.cosmetics.indexOf('Apprentice Garb')<0)s.cosmetics.push('Apprentice Garb');s.picked=!!s.picked;return s;};
var oldStats=P.stats;P.stats=function(){var b=oldStats.call(this),s=this.ensure(),self=this;SLOTS.forEach(function(sl){var id=s.gear[sl];if(!id)return;var g=self.gearView(id),m=1+0.15*(s.gearLv[id]||0);b.atk+=Math.round(g.atk*m);b.hp+=Math.round(g.hp*m);b.def+=Math.round(g.def*m);});return b;};
P.pickClasses=function(a,b){if(a===b||!CLASSES[a]||!CLASSES[b])return false;var s=this.ensure();s.c1=a;s.c2=b;s.picked=true;s.equipped=this.unlocked().slice(0,4).map(function(k){return k.id;});
 // make sure a combo is live in the first minute
 var u=this.unlocked();for(var i=0;i<u.length;i++)for(var j=0;j<u.length;j++)if(COMBOS.some(function(c){return c.a===u[i].tag&&c.b===u[j].tag;})&&s.equipped.indexOf(u[j].id)<0&&s.equipped.indexOf(u[i].id)<0){s.equipped=[u[i].id,u[j].id].concat(s.equipped).slice(0,4);return true;}return true;};
P.equipGear=function(id){var s=this.ensure();if(s.bag.indexOf(id)<0)return false;s.gear[GEAR[id].slot]=id;return true;};
P.upgradeGear=function(id){var s=this.ensure();if(s.bag.indexOf(id)<0)return false;var c=this.gearCost(id);if(s.gold<c)return false;s.gold-=c;s.gearLv[id]=(s.gearLv[id]||0)+1;return true;};
P.gearCost=function(id){return Math.round(Game.upCost(250,this.ensure().gearLv[id]||0,'gear')*(1+GEAR[id].stage/10));};/* bugfix Oct 24: display = charge (1.16 curve, x1.6 every 5) */
var oldFight=P.fight;P.fight=function(){var s=this.ensure(),st=s.stage,r=oldFight.call(this);if(r.win){var d=GEAR['g'+st];if(d&&s.bag.indexOf(d.id)<0){s.bag.push(d.id);r.drop=this.gearView(d.id);var cur=s.gear[d.slot];if(!cur||this.gearScore(cur)<this.gearScore(d.id))s.gear[d.slot]=d.id;}
 if(st===30&&s.cosmetics.indexOf('Sunforged Knight')<0){s.cosmetics.push('Sunforged Knight');r.outfit='Sunforged Knight';}
 this.questProgress('win',1);if(r.enemy.boss)this.questProgress('boss',1);this.eventProgress(1);}return r;};
var oldUp=P.upgradeSkill;P.upgradeSkill=function(id){var ok=oldUp.call(this,id);if(ok)this.questProgress('upgrade',1);return ok;};
P.wearOutfit=function(n){var s=this.ensure();if(s.cosmetics.indexOf(n)<0)return false;s.outfit=n;return true;};
P.buyOutfitGems=function(id){var o=OUTFITS.filter(function(x){return x.id===id;})[0],s=this.ensure();if(!o||o.src!=='gems'||s.cosmetics.indexOf(o.name)>=0||s.gems<o.cost)return false;s.gems-=o.cost;s.cosmetics.push(o.name);return true;};
// Daily quests: same 3 templates rotated by day number (deterministic), reset daily.
var QT=[{k:'win',n:15,text:'Win 15 battles',gold:1,gems:10},{k:'upgrade',n:3,text:'Upgrade 3 skills',gold:1,gems:10},{k:'boss',n:1,text:'Defeat a boss',gold:2,gems:15},{k:'merchant',n:1,text:'Buy from Merchant Pip',gold:1,gems:5},{k:'idle',n:1,text:'Collect offline rewards',gold:1,gems:5}];
P.dailyQuests=function(day){var s=this.ensure();if(!s.quests||s.quests.day!==day){s.quests={day:day,list:[0,1,2].map(function(i){var q=QT[(day+i*2)%QT.length];return{k:q.k,n:q.n,text:q.text,have:0,done:false,claimed:false,gems:q.gems,goldMult:q.gold};})};}return s.quests.list;};
P.questProgress=function(k,n){var s=this.ensure();if(!s.quests)return;s.quests.list.forEach(function(q){if(q.k===k&&!q.done){q.have+=n;if(q.have>=q.n)q.done=true;}});};
P.claimQuest=function(i){var s=this.ensure(),q=s.quests&&s.quests.list[i];if(!q||!q.done||q.claimed)return null;q.claimed=true;var g=Math.round(this.enemy(Math.max(1,s.stage-1)).gold*5*q.goldMult);this.earn(g);s.gems+=q.gems;return{gold:g,gems:q.gems};};
var oldMB=P.merchantBuy;P.merchantBuy=function(id,day){var r=oldMB.call(this,id,day);if(r.ok)this.questProgress('merchant',1);return r;};
var oldOff=P.offline;P.offline=function(now){var r=oldOff.call(this,now);if(r.minutes>0)this.questProgress('idle',1);return r;};
// Season config (remote JSON w/ bundled fallback). Validated, so a bad file can't break the game.
Game.BUNDLED_SEASON={season:1,name:'Pumpkin Moon',week:{name:'Pumpkin Patch Brawl',goal:100,milestones:[[25,{gems:30}],[50,{gold:5000}],[100,{outfit:'Pumpkin Witch'}]]},passTheme:'Harvest',merchantBonus:0};
Game.validSeason=function(c){return !!(c&&typeof c.season==='number'&&c.week&&typeof c.week.goal==='number'&&Array.isArray(c.week.milestones)&&c.week.milestones.length<=10);};
Game.loadSeason=function(fetchFn,url){var fb=Game.BUNDLED_SEASON;if(!fetchFn)return Promise.resolve({cfg:fb,src:'bundled'});
 return Promise.race([fetchFn(url).then(function(r){if(!r.ok)throw 0;return r.json();}),new Promise(function(_,rej){setTimeout(function(){rej(0);},3000);})]).then(function(c){return Game.validSeason(c)?{cfg:c,src:'remote'}:{cfg:fb,src:'bundled'};},function(){return{cfg:fb,src:'bundled'};});};
P.setSeason=function(c,week){var s=this.ensure();this.season=c;if(!s.event||s.event.week!==week||s.event.season!==c.season)s.event={season:c.season,week:week,pts:0,claimed:[]};};
P.eventProgress=function(n){var s=this.ensure();if(s.event)s.event.pts+=n;};
P.claimEvent=function(i){var s=this.ensure(),m=this.season&&this.season.week.milestones[i];if(!m||!s.event||s.event.pts<m[0]||s.event.claimed.indexOf(i)>=0)return null;s.event.claimed.push(i);var r=m[1];if(r.gems)s.gems+=r.gems;if(r.gold)this.earn(r.gold);if(r.outfit&&s.cosmetics.indexOf(r.outfit)<0)s.cosmetics.push(r.outfit);return r;};

// ===== Quest tiers: daily (3), weekly (5, Mon reset), monthly (6, 1st reset). Rewards = free currency + cosmetics only, never power. =====
Game.periods=function(ms,tzMin){var t=ms-(tzMin||0)*6e4,d=new Date(t),day=Math.floor(t/864e5);return{day:day,week:Math.floor((day+3)/7),month:d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2),
 weekEnds:(Math.floor((day+3)/7)+1)*7-3,monthEnds:Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)/864e5};};
Game.BUNDLED_QUESTS={
 dailyChests:[[2,{gold:3000}],[3,{gems:15,chest:'Daily Chest'}]],
 weekly:[{k:'win',n:150,text:'Win 150 battles',pts:20},{k:'boss',n:3,text:'Defeat 3 bosses',pts:20},{k:'upgrade',n:15,text:'Upgrade skills 15 times',pts:20},{k:'daily',n:10,text:'Claim 10 daily quests',pts:20},{k:'merchant',n:3,text:'Buy 3 items from Pip',pts:20}],
 weeklyChests:[[40,{gems:20}],[80,{gold:20000}],[100,{gems:60,chest:'Weekly Chest'}]],
 monthly:[{k:'win',n:800,text:'Win 800 battles',pts:20},{k:'boss',n:12,text:'Defeat 12 bosses',pts:20},{k:'stage',n:30,text:'Reach stage 30',pts:15},{k:'daily',n:40,text:'Claim 40 daily quests',pts:15},{k:'weekly',n:12,text:'Finish 12 weekly quests',pts:15},{k:'gold',n:500000,text:'Earn 500,000 gold',pts:15}],
 monthlyChests:[[30,{gems:50}],[60,{gold:150000}],[100,{gems:300,outfit:'Starlight Regalia',chest:'Monthly Grand Chest'}]]};
Game.validQuests=function(q){if(!q||typeof q!=='object')return false;var okL=function(l,max){return Array.isArray(l)&&l.length>0&&l.length<=max&&l.every(function(x){return x&&typeof x.k==='string'&&x.n>0&&typeof x.text==='string'&&x.pts>0})},okC=function(c){return Array.isArray(c)&&c.length>0&&c.length<=6&&c.every(function(m){var r=m[1];return typeof m[0]==='number'&&r&&!('atk' in r)&&!('hp' in r)&&!('skill' in r)&&!('gear' in r)&&(!r.gems||r.gems<=1000)})};
 return (!q.dailyChests||okC(q.dailyChests))&&okL(q.weekly,8)&&okL(q.monthly,10)&&okC(q.weeklyChests)&&okC(q.monthlyChests);};
P.questCfg=function(){var c=this.season&&this.season.quests;return Game.validQuests(c)?c:Game.BUNDLED_QUESTS;};
P.tierQuests=function(tier,key){var s=this.ensure(),c=this.questCfg();s.tiers=s.tiers||{};var t=s.tiers[tier];
 if(!t||t.key!==key){t=s.tiers[tier]={key:key,list:c[tier].map(function(q){return{k:q.k,n:q.n,text:q.text,pts:q.pts,have:0,done:false,claimed:false}}),pts:0,chests:[]};if(tier==='monthly')this._tierAdd('stage',s.stage-1,true);}
 return t;};
P._tierAdd=function(k,n,set){var s=this.ensure();if(!s.tiers)return;var self=this;['weekly','monthly'].forEach(function(tr){var t=s.tiers[tr];if(!t)return;t.list.forEach(function(q){if(q.k!==k||q.done)return;q.have=set?Math.max(q.have,n):q.have+n;if(q.have>=q.n)q.done=true;});});};
P.claimTier=function(tier,i){var s=this.ensure(),t=s.tiers&&s.tiers[tier],q=t&&t.list[i];if(!q||!q.done||q.claimed)return null;q.claimed=true;t.pts+=q.pts;if(tier==='weekly')this._tierAdd('weekly',1);return{pts:q.pts};};
P.tierChests=function(tier){return this.questCfg()[tier+'Chests']||Game.BUNDLED_QUESTS[tier+'Chests'];};
P.tierState=function(tier){var s=this.ensure();if(tier==='daily'){if(!s.quests)return null;s.quests.chests=s.quests.chests||[];return{pts:this.dailyPts(),chests:s.quests.chests,list:s.quests.list};}return s.tiers&&s.tiers[tier];};
P.claimTierChest=function(tier,i){var s=this.ensure(),t=this.tierState(tier),m=this.tierChests(tier)[i];if(!t||!m||t.pts<m[0]||t.chests.indexOf(i)>=0)return null;t.chests.push(i);var r=m[1];if(r.gems)s.gems+=r.gems;if(r.gold)s.gold+=r.gold;if(r.outfit&&s.cosmetics.indexOf(r.outfit)<0)s.cosmetics.push(r.outfit);return r;};
P.dailyPts=function(){var s=this.ensure();return s.quests?s.quests.list.filter(function(q){return q.claimed}).length:0;};
P.alerts=function(){var s=this.ensure(),n=0;if(s.quests)s.quests.list.forEach(function(q){if(q.done&&!q.claimed)n++});var self=this;['daily','weekly','monthly'].forEach(function(tr){var t=self.tierState(tr);if(!t)return;if(tr!=='daily')t.list.forEach(function(q){if(q.done&&!q.claimed)n++});self.tierChests(tr).forEach(function(m,i){if(t.pts>=m[0]&&t.chests.indexOf(i)<0)n++})});return n;};
P.power=function(){var st=this.stats();return Math.round(st.hp+st.atk*10+(st.def||0)*20);};
var oQP=P.questProgress;P.questProgress=function(k,n){oQP.call(this,k,n);this._tierAdd(k,n);};
var oCQ=P.claimQuest;P.claimQuest=function(i){var r=oCQ.call(this,i);if(r)this._tierAdd('daily',1);return r;};
var oEarn=P.earn;P.earn=function(gd){oEarn.call(this,gd);this._tierAdd('gold',gd);};
var oF2=P.fight;P.fight=function(){var r=oF2.call(this);if(r.win)this._tierAdd('stage',this.s.stage-1,true);return r;};

// Duo Bonds (Lv 75+): late-game pair synergy so every pair reaches stage 80 within ~25% of the best. Shown in Hero tab.
Game.BONDS={'blade+mage':{atk:0.07,hp:0.2,name:'Spellblade',text:'+7% ATK, +20% HP at Lv 15+'},'blade+cleric':{atk:0.07,hp:0.09,name:'Holy Shield',text:'+7% ATK, +9% HP at Lv 15+'},'cleric+mage':{atk:0.05,hp:0.2,name:'Starlit Choir',text:'+5% ATK, +20% HP at Lv 15+'},'mage+ranger':{atk:0.03,hp:0.13,name:'Arcane Arrows',text:'+3% ATK, +13% HP at Lv 15+'},'cleric+ranger':{atk:0,hp:0.3,name:'Sun Arrows',text:'+30% HP at Lv 15+'}};
// Upgrade cost curve: smooth x1.16/level with a x1.6 jump at every tier breakpoint (each 10 skill levels / 5 gear levels).
Game.CURVE={skill:{g:1.16,every:10,jump:1.6},gear:{g:1.16,every:5,jump:1.6}};Game.upCost=function(base,lv,k){var c=Game.CURVE[k];return Math.round(base*Math.pow(c.g,lv)*Math.pow(c.jump,Math.floor(lv/c.every)))};
Game.BOND_LV=15;Game.bond=function(a,b){return Game.BONDS[[a,b].sort().join('+')]||null;};
var oSt2=P.stats;P.stats=function(){var b=oSt2.call(this),d=Game.bond(this.s.c1,this.s.c2);if(d&&this.s.lvl>=(d.lv||Game.BOND_LV)){b.atk=Math.round(b.atk*(1+d.atk));b.hp=Math.round(b.hp*(1+d.hp));}return b;};
// Hidden bonus pickup (AFK Journey chipmunk-style): after some stage clears a small optional pickup sits off to the side.
// Never required, never tied to ads or purchases. Seeded by stage + clear count (deterministic); ~1 in 3 clears, pity: never more than 4 misses in a row.
// Reward = Game.BONUS_PCT (7%) of that stage's base clear gold or XP. Saved in s.bonusPk; an unclaimed pickup stays (through losses and app restarts) while the next stage is played, and is replaced/cleared when that stage is cleared.
Game.BONUS_PCT=0.07;Game.BONUS_ODDS=3;Game.BONUS_PITY=4;
Game.BONUS_TEXT={en:{gold:'gold',xp:'XP',found:'Found it!',hint:'Something glints nearby...'},es:{gold:'oro',xp:'XP',found:'\u00a1Lo encontraste!',hint:'Algo brilla cerca...'}};
Game.bonusText=function(lang){return Game.BONUS_TEXT[String(lang||'en').slice(0,2).toLowerCase()]||Game.BONUS_TEXT.en};
Game.bonusRoll=function(stage,n){var h=(Math.imul(stage|0,2654435761)^Math.imul((n|0)+1,40503))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h^=h>>>13;return h>>>0};
P.bonusState=function(){var b=this.s.bonusPk;if(!b||typeof b!=='object')b=this.s.bonusPk={n:0,miss:0,live:null,got:0};return b};
P.bonusPickup=function(){return this.bonusState().live};
P.bonusRoll=function(stage){var b=this.bonusState(),h=Game.bonusRoll(stage,b.n),hit=b.miss>=Game.BONUS_PITY||h%Game.BONUS_ODDS===0;b.n++;
 b.live=null;if(!hit){b.miss++;return null}b.miss=0;var e=this.enemy(stage),kind=(h>>>3)%2?'xp':'gold',base=kind==='xp'?e.xp:e.gold;
 b.live={stage:stage,kind:kind,amt:Math.max(1,Math.round(base*Game.BONUS_PCT)),side:(h>>>5)%2?'right':'left',y:(h>>>7)%3};return b.live};
P.claimBonus=function(){var b=this.bonusState(),p=b.live;if(!p)return null;b.live=null;b.got++;if(p.kind==='xp')p.levelUps=this.gainXP(p.amt);else this.s.gold+=p.amt;return p};
var oFBonus=P.fight;P.fight=function(){var b=this.bonusState(),st=this.s.stage,r=oFBonus.apply(this,arguments);if(r&&r.win){b.live=null;r.bonus=this.bonusRoll(st)}return r};
if(typeof module!=='undefined')module.exports=Game;else root.Game=Game;
})(this);
