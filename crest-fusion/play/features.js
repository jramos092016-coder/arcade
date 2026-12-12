// Crest Fusion launch features (Jorge-approved IDEAS 1-7). Deterministic, offline, no paid randomness.
(function(root){var Game=typeof module!=='undefined'?require('./systems.js'):root.Game,P=Game.prototype;
function X(g){var s=g.sx();s.f=s.f||{rest:{last:null,bank:0},combos:[],wb:{week:null,tries:0,best:0,claimed:[]},town:{bakery:0,pethouse:0,hall:0},seenBack:0};return s.f}
P.fx=function(){return X(this)};
// 1. Fast first 10 minutes: island-1 critters are softer, so a new player wins through stage 10 (first boss, first pet) without a wait.
Game.EARLY=0.33;var oEn=P.enemy;P.enemy=function(st){var e=oEn.call(this,st);if(st<15){var k=st<=10?Game.EARLY:Game.EARLY+(1-Game.EARLY)*(st-10)/5;e.hp=Math.max(1,Math.round(e.hp*k));e.atk=Math.max(1,Math.round(e.atk*k));e.def=Math.round(e.def*k)}return e};
// 2. No-miss guarantee: each missed day banks a daily chest (max 3). Comeback boost after 3+ days away.
Game.REST_MAX=3;Game.REST_REWARD={gold:3000,gems:15};
P.restTick=function(day){var r=X(this).rest;if(r.last!=null&&day>r.last+1)r.bank=Math.min(Game.REST_MAX,r.bank+(day-r.last-1));if(r.last==null||day>r.last)r.last=day;return r.bank};
P.claimRested=function(){var r=X(this).rest;if(!r.bank)return null;var n=r.bank;r.bank=0;this.s.gold+=Game.REST_REWARD.gold*n;this.s.gems+=Game.REST_REWARD.gems*n;return{days:n,gold:Game.REST_REWARD.gold*n,gems:Game.REST_REWARD.gems*n}};
Game.COMEBACK_DAYS=3;var oOff=P.offline;P.offline=function(now){var away=now-(this.s.last==null?now:this.s.last),r=oOff.call(this,now);if(away>=Game.COMEBACK_DAYS*864e5){r.comeback=true}/* bugfix Oct 24: no second payout (Spec 3 gives the 1h boost instead) */r.awayMs=away;return r};
// 3. Teammate bonds (3 launch NPCs): letters = story chapters; signature move at chapter 2; outfit at the last chapter.
Game.SIGNATURE={brin:{name:'Bucket Bash',text:'+3% ATK while Brin is your teammate'},mags:{name:'Return to Sender',text:'+3% HP while Mags is your teammate'},tollo:{name:'Bridge Toll',text:'+3% DEF-style toughness (HP) while Tollo is your teammate'}};
P.signature=function(){var s=this.sx(),a=s.npc&&s.npc.ally;if(!a||!Game.SIGNATURE[a])return null;return this.npcState(a).ch>=2?Object.assign({id:a},Game.SIGNATURE[a]):null};
var oSt=P.stats;P.stats=function(){var b=oSt.call(this),sg=this.signature();if(sg){if(sg.id==='brin')b.atk=Math.round(b.atk*1.03);else b.hp=Math.round(b.hp*1.03)}return b};
// 4. Next-goal bar + Sir Waffles welcome-back report.
P.nextGoals=function(){var s=this.s,o=[],nb=Math.ceil(s.stage/10)*10;if(s.stage<=this.stageCap())o.push({k:'boss',text:'Beat the island boss at stage '+nb,have:s.stage-1-(nb-10),need:10});
 var self=this,u=Game.UNLOCKS.filter(function(x){return !self.unlockMet(x)})[0];if(u)o.push({k:'unlock',text:'Unlock: '+u.title,hint:u.stage?'Reach stage '+u.stage:u.lvl?'Reach Lv '+u.lvl:u.text});
 var sk=(s.equipped||[]).map(function(id){return{id:id,c:Game.upCost(100,s.skillLv[id]||0,'skill')}}).sort(function(a,b){return a.c-b.c})[0];if(sk)o.push({k:'upgrade',text:'Upgrade '+((Game.skill(sk.id)||{}).name||sk.id),have:Math.min(s.gold,sk.c),need:sk.c});return o.slice(0,3)};
P.awayReport=function(r){var h=Math.floor((r.awayMs||r.minutes*60000)/36e5),m=Math.round(((r.awayMs||0)%36e5)/6e4),L=['Sir Waffles here. You were gone '+(h?h+'h ':'')+m+'m. I napped heroically.','Your heroes collected '+r.gold+' gold and '+r.xp+' XP.'];
 if(r.levelUps)L.push('They levelled up '+r.levelUps+' time'+(r.levelUps>1?'s':'')+'. I supervised.');if(r.comeback)L.push('Welcome back bonus: everything doubled. Do not tell Pip.');if(r.capped&&!r.comeback)L.push('The loot bag was full. Pop in more often and it will not overflow.');var g=this.nextGoals()[0];if(g)L.push('Next up: '+g.text+'.');return L};
// 5. Weekly NPC world boss: Grumblecloud the Storm Turtle. 3 free tries a week, tiers by damage, ranked against your own best only.
Game.WORLD_BOSS={name:'Grumblecloud the Storm Turtle',tries:3,turns:20,tiers:[[800,{gems:10}],[2500,{gems:20}],[5000,{gems:30,gold:5000}],[7500,{gems:40,gold:20000}],[10000,{gems:60,cosmetic:'Storm Shell Cape'}]]};
P.worldBoss=function(week){var w=X(this).wb;if(w.week!==week){w.week=week;w.tries=0;w.claimed=[];w.weekBest=0}return w};
P.hitWorldBoss=function(week){var w=this.worldBoss(week),B=Game.WORLD_BOSS;if(w.tries>=B.tries)return null;w.tries++;var st=this.stats(),dmg=Math.round(st.atk*B.turns*(1+0.05*(this.s.equipped||[]).length)),pb=dmg>w.best;if(pb)w.best=dmg;w.weekBest=Math.max(w.weekBest||0,dmg);
 var got=[];B.tiers.forEach(function(t,i){if(w.weekBest>=t[0]&&w.claimed.indexOf(i)<0){w.claimed.push(i);got.push(t[1])}});var self=this;got.forEach(function(r){self.give(r)});return{dmg:dmg,personalBest:pb,best:w.best,rewards:got}};
// 6. Home town, 3 buildings. Gold upgrades on the shared cost curve; max level grows with islands cleared.
Game.TOWN={bakery:{name:'Waffle Bakery',text:'+3% idle gold per level',base:2000},pethouse:{name:'Pet House',text:'+1 pet treat per day per level',base:3000},hall:{name:'Training Hall',text:'+3% idle XP per level',base:2500}};
P.townMax=function(){return 3*Math.max(1,Math.min(this.regionCap(),Math.ceil(this.s.stage/10)))};
P.townUp=function(k){var t=X(this).town,d=Game.TOWN[k];if(!d||t[k]>=this.townMax())return false;var c=Game.upCost(d.base,t[k],'gear');if(this.s.gold<c)return false;this.s.gold-=c;t[k]++;return true};
P.townCost=function(k){return Game.upCost(Game.TOWN[k].base,X(this).town[k],'gear')};
var oRate=P.offlineRate;P.offlineRate=function(){var r=oRate.call(this),t=X(this).town;return{gold:Math.round(r.gold*(1+0.03*t.bakery)),xp:Math.round(r.xp*(1+0.03*t.hall))}};
P.townTreats=function(day){var f=X(this);if(f.treatDay===day)return 0;f.treatDay=day;var n=f.town.pethouse;this.sx().treats=(this.sx().treats||0)+n;return n};
// 7. Combo book: undiscovered combos show as silhouettes; first discovery pays 20 gems once.
Game.COMBO_GEMS=20;var oFi=P.fight;P.fight=function(){var r=oFi.call(this),f=X(this),self=this;r.discovered=[];(r.combos||[]).forEach(function(n){if(f.combos.indexOf(n)<0){f.combos.push(n);self.s.gems+=Game.COMBO_GEMS;r.discovered.push(n)}});return r};
P.comboBook=function(){var f=X(this);return Game.COMBOS.map(function(c){var k=f.combos.indexOf(c.name)>=0;return k?{name:c.name,a:c.a,b:c.b,mult:c.mult,found:true}:{name:'???',found:false,hint:'Mix a '+c.a+' skill with another tag'}})};

// ===== Round 2 launch specs (IDEAS_ROUND2.md) =====
// Spec 3: comeback boost = 2x gold/XP for 1 hour after 3+ days away, at most once per 7 days (replaces the old doubled payout).
Game.BOOST_MS=36e5;Game.BOOST_COOLDOWN=7*864e5;
P.now=function(){return this._now!=null?this._now:Date.now()};
P.boostOn=function(){var f=X(this);return !!(f.boostUntil&&this.now()<f.boostUntil)};
var oEarn2=P.earn;P.earn=function(gd){oEarn2.call(this,this.boostOn()?gd*2:gd)};
var oXP2=P.gainXP;P.gainXP=function(x){return oXP2.call(this,this.boostOn()?x*2:x)};
// Rested days pay exactly one full day of daily-quest rewards per banked day (claimed at 100%).
// Spec 4: Squad Diaries lite. 3 teammates, 5 bond levels earned only by fighting together (wins + idle hours with them as ally).
Game.TEAMMATES=['brin','mags','tollo'];Game.BOND_XP=[0,10,40,100,200];Game.BOND_IDLE_PER_H=2;
Game.BOND_OUTFIT={brin:'Bucket Helm',mags:'Postal Witch Cape',tollo:'Bridge Warden Scarf'};
Game.LETTERS={
 brin:['Dear partner. I have polished my bucket for our first adventure.\nIt is very shiny now. Possibly too shiny.\nIf a slime looks at us funny, I will handle it. Bravely.\n- Brin',
  'Today a goblin asked why I wear a bucket.\nI told him the truth: buckets cannot be stabbed in the feelings.\nHe ran away. I think that means I won the debate.\n- Brin',
  'I have invented a move. I call it Bucket Bash.\nYou run in, I yell, everyone is confused, you hit them.\nIt is mostly the yelling. Let us try it next fight!\n- Brin (now with a signature move)',
  'Confession: the bucket was my mum\'s mop bucket.\nShe said a knight should always carry something useful.\nI carry it on my head. I carry you in my heart. Both are heavy.\n- Brin',
  'The king sent me a new helm. I said no thank you.\nThen I had the blacksmith make you one exactly like my bucket.\nWear it with pride. Or at least with a chin strap.\n- Brin (gift: Bucket Helm)'],
 mags:['Hello hero. Mags here, the Mail Witch.\nYour fan mail is arriving faster than I can fly.\nThree letters from slimes. They seem upset. I will not open those.\n- Mags',
  'Rain today. My broom does not have a roof.\nI delivered forty letters and one very wet frog who insisted.\nPostage for frogs is two flies. He paid in full.\n- Mags',
  'If an enemy throws something at you, I throw it back.\nReturn to sender. It is the oldest rule of the post.\nNow it is our move. Use it wisely, or at least loudly.\n- Mags (now with a signature move)',
  'I never told anyone why I became a mail witch.\nSomeone once sent me a letter that just said: you matter.\nNo name. I have been delivering that feeling ever since.\n- Mags',
  'I stitched you a cape from old stamp sheets.\nIt is waterproof, windproof, and slightly sticky.\nYou are officially part of the Witches\' Postal Union now.\n- Mags (gift: Postal Witch Cape)'],
 tollo:['Hrm. Tollo. Retired bridge troll.\nI used to charge a toll. Now I charge in with you.\nThis is called character growth. My therapist is proud.\n- Tollo',
  'Lost a tooth today. Not in battle. In a cookie.\nSir Waffles laughed. I have not forgiven Sir Waffles.\nI will forgive him tomorrow. Probably.\n- Tollo',
  'Nobody crosses while I stand here. Old habit.\nNow I stand in front of you instead of a bridge.\nBridge Toll: they have to get past me first.\n- Tollo (now with a signature move)',
  'My old bridge fell down last spring.\nI thought I had nothing left to guard.\nThen you showed up, all small and reckless. Job found.\n- Tollo',
  'Knitted you a scarf. Took three years. Very slow knitter.\nIt is the same green as my old bridge.\nWear it, and you will always have somewhere to stand.\n- Tollo (gift: Bridge Warden Scarf)']};
function B(g){var f=X(g);f.bond=f.bond||{brin:0,mags:0,tollo:0};f.letters=f.letters||[];return f.bond}
P.bondXP=function(id){return B(this)[id]||0};
P.bondLv=function(id){if(Game.TEAMMATES.indexOf(id)<0||!this.npcOpen(id))return 0;var x=this.bondXP(id),l=0;Game.BOND_XP.forEach(function(t){if(x>=t)l++});return l};
P.bondNext=function(id){var l=this.bondLv(id);return l>=5?null:{lv:l+1,need:Game.BOND_XP[l],have:this.bondXP(id)}};
P.letters=function(id){var l=this.bondLv(id),L=Game.LETTERS[id]||[];return L.map(function(t,i){return i<l?{lv:i+1,text:t}:{lv:i+1,locked:true}})};
P.addBond=function(n){var a=this.sx().ally;if(!a||Game.TEAMMATES.indexOf(a)<0||!this.npcOpen(a))return null;var b=B(this),before=this.bondLv(a);b[a]+=n;var after=this.bondLv(a),cos=this.s.cosmetics||(this.s.cosmetics=[]);
 if(after>=5&&cos.indexOf(Game.BOND_OUTFIT[a])<0)cos.push(Game.BOND_OUTFIT[a]);return after>before?{id:a,lv:after}:null};
P.signature=function(){var a=this.sx().ally;if(!a||!Game.SIGNATURE[a])return null;return this.bondLv(a)>=3?Object.assign({id:a},Game.SIGNATURE[a]):null};
var oFi2=P.fight;P.fight=function(){var r=oFi2.call(this);if(r.win)r.bondUp=this.addBond(1);return r};
var oOff2=P.offline;P.offline=function(now){var away=now-(this.s.last==null?now:this.s.last),f=X(this);this._now=now;
 var r=oOff2.call(this,now);r.comeback=false;if(away>=Game.COMEBACK_DAYS*864e5&&(!f.lastBoost||now-f.lastBoost>=Game.BOOST_COOLDOWN)){f.boostUntil=now+Game.BOOST_MS;f.lastBoost=now;r.comeback=true}
 var h=Math.floor(Math.min(away,12*36e5)/36e5);if(h)r.bondUp=this.addBond(h*Game.BOND_IDLE_PER_H)||r.bondUp;this._now=null;r.next=(this.nextGoals()[0]||{}).text;return r};
// Spec 2: one ribbon, red-dot discipline, one Sir Waffles card per unlock.
P.ribbon=function(){var self=this,s=this.s,g=this.nextGoals(),up=g.filter(function(x){return x.k==='upgrade'})[0],boss=g.filter(function(x){return x.k==='boss'})[0];
 if(this.boostOn())return{text:'Comeback boost active: 2x gold and XP. Go fight!',go:'battle',act:'fight'};
 if(up&&s.gold>=up.need)return{text:up.text+' (you can afford it now)',go:'skills',act:'upgrade'};
 if(boss)return{text:boss.text+' ('+boss.have+'/'+boss.need+')',go:'battle',act:'fight'};return g[0]?{text:g[0].text+(g[0].hint?' - '+g[0].hint:''),go:'battle',act:'fight'}:null};
P.tabDots=function(day){var s=this.s,self=this,d={hero:false,journal:false,home:false,world:false,pass:false};try{
 d.hero=(s.equipped||[]).some(function(id){return s.gold>=Game.upCost(100,s.skillLv[id]||0,'skill')});
 d.journal=this.dailyQuests(day).some(function(q){return q.have>=q.n&&!q.claimed})||X(this).rest.bank>0;
 var w=this.worldBoss(Math.floor(day/7));d.world=w.tries<Game.WORLD_BOSS.tries&&s.stage>10;}catch(e){}return d}; // pass/shop: never a red dot
Game.TIPS={shop:'This is the shop. Every price and item is shown up front. Nothing random.',brin:'Brin wants to join! Pick a teammate in Companions. Fighting together grows your bond.',
 pass:'The Adventurer Pass is now available. Totally optional, it just speeds things up a little.',mags:'Mags has mail for you. Make her your teammate to read her letters.',
 tollo:'A troll is waiting at the bridge. He is friendly now. Mostly.',weekpack:'New gear in the shop and a new island to explore.',pippa:'Pippa has joined the world. Say hi in Companions.',
 passPlus:'You explored most of Island 1! A few new shop items unlocked.',worldboss:'Grumblecloud the Storm Turtle wakes every week. Hit him 3 times, beat your own best.',
 town:'Your home town is open! Upgrade buildings with gold for permanent idle boosts.',combos:'You found a skill combo! Check the Combo Book to see which ones are still hidden.'};
P.tipFor=function(u){var k=(u&&(u.npcs&&u.npcs[0]||u.shop&&u.shop[0]))||"";if(Game.TIPS[k])return Game.TIPS[k];return u&&u.title?'New: '+u.title+'!':null};
P.extraTips=function(){var f=X(this),seen=f.tips||(f.tips=[]),o=[],s=this.s;function add(k){if(seen.indexOf(k)<0){seen.push(k);o.push({k:k,text:Game.TIPS[k]})}}
 if(s.stage>10)add('worldboss');if(s.stage>10)add('town');if(f.combos.length)add('combos');return o};
// Milestone offers were parked out of v1 (Guideline 2.5.19: no dormant features). Copy kept in parked/v1.1/features.js.
Game.FLAGS={milestoneOffers:false};
P.hoursSaved=function(id){var p=Game.PRODUCTS[id],gm=((p.gives||{}).gems||0)+(p.extra||0);return Math.round(gm/Game.SUPPLY.crate.cost*Game.SUPPLY.crate.hours)};

// Rating prompt (SKStoreReviewController): only after a boss win or milestone, max 3 per 365 days, 30-day gap,
// never in the first session, never mid-battle (UI calls it only from the post-fight result). Apple may still show nothing.
Game.RATE={perYear:3,minGapDays:30};
P.sessionStart=function(now){var f=X(this);f.sessions=(f.sessions||0)+1;f.sessionAt=now;return f.sessions};
P.ratePrompt=function(now,why){var f=X(this);if(why!=='bossWin'&&why!=='milestone')return false;if((f.sessions||0)<2)return false;
 var r=f.rate=(f.rate||[]).filter(function(t){return now-t<365*864e5});if(r.length>=Game.RATE.perYear)return false;if(r.length&&now-r[r.length-1]<Game.RATE.minGapDays*864e5)return false;r.push(now);return true};
if(typeof module!=='undefined')module.exports=Game;
})(this);
