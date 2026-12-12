// Crest Fusion idle layer (Oct 24): big-number formatter, idle cart rates, next affordable upgrade,
// boss-loss farming (stages before the boss keep paying while the player retries). Deterministic, node-testable.
(function(root){var Game=typeof module!=='undefined'?require('./launch.js'):root.Game,P=Game.prototype;
// (b) shared big-number formatter: 999 -> "999", 1234 -> "1.2K", 3.4e6 -> "3.4M" ... up to 1e33.
var SUF=['','K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc'];
Game.fmt=function(n){n=Number(n)||0;var neg=n<0;n=Math.abs(n);if(n<1000)return (neg?'-':'')+Math.floor(n);var i=Math.min(SUF.length-1,Math.floor(Math.log10(n)/3)),v=n/Math.pow(1000,i);
 var s=v>=100?Math.floor(v)+'':v>=10?(Math.floor(v*10)/10).toFixed(1).replace(/\.0$/,''):(Math.floor(v*10)/10).toFixed(1).replace(/\.0$/,'');if(s==='1000'&&i<SUF.length-1){s='1';i++}return (neg?'-':'')+s+SUF[i]};
// Idle cart: per-hour rate of every currency that accrues while away (first 8 h full rate, hours 9-12 half rate).
P.cartRates=function(){var r=this.offlineRate(),pass=this.s.passDays>0?1.1:1,late=Game.IDLE_LATE_RATE==null?1:Game.IDLE_LATE_RATE;
 var out={gold:{perH:Math.floor(r.gold*10*pass)},xp:{perH:Math.floor(r.xp*10)},bond:{perH:Game.BOND_IDLE_PER_H&&this.s.hero?Game.BOND_IDLE_PER_H:0}};
 Object.keys(out).forEach(function(k){out[k].lateH=Math.floor(out[k].perH*late)});return out};
P.cartStatus=function(now){now=now==null?Date.now():now;var cap=this.capMs?this.capMs():12*36e5,el=Math.max(0,now-(this.s.last==null?now:this.s.last));/* r6: uncapped; cap = 24h reminder point for the bar */return{ms:el,cap:cap,full:el>=cap,pct:Math.min(100,Math.round(el/cap*100))}};
// Cheapest real upgrade (skill or gear) with its cost; affordable flag. Used by welcome-back and the defeat screen.
P.upgradeOptions=function(){var s=this.ensure(),o=[],self=this;
 (this.unlocked?this.unlocked():[]).forEach(function(k){if(s.equipped&&s.equipped.indexOf(k.id)<0)return;var lv=s.skillLv[k.id]||0;o.push({kind:'skill',id:k.id,name:k.name,lv:lv+1,cost:Game.upCost(100,lv,'skill'),tab:'skills'})});
 (s.bag||[]).forEach(function(id){if(!Game.GEAR[id])return;var eq=Object.keys(s.gear||{}).some(function(sl){return s.gear[sl]===id});if(!eq)return;o.push({kind:'gear',id:id,name:Game.GEAR[id].name,lv:(s.gearLv[id]||0)+1,cost:self.gearCost(id),tab:'hero'})});
 o.sort(function(a,b){return a.cost-b.cost});o.forEach(function(x){x.afford=s.gold>=x.cost});return o};
P.nextAffordable=function(){return this.upgradeOptions().filter(function(x){return x.afford})[0]||null};
P.defeatAdvice=function(){var o=this.upgradeOptions();if(!o.length)return{text:'Level up a little more, then challenge again.',textEs:'Sube un poco de nivel y vuelve a intentarlo.',tab:null};var a=o.filter(function(x){return x.afford})[0],x=a||o[0];
 return{opt:x,afford:!!a,text:(x.kind==='skill'?'Upgrade skill ':'Upgrade gear ')+x.name+' ('+Game.fmt(x.cost)+' gold'+(a?')':', '+Game.fmt(x.cost-this.s.gold)+' more)'),textEs:(x.kind==='skill'?'Mejora la habilidad ':'Mejora el equipo ')+x.name+' ('+Game.fmt(x.cost)+' de oro'+(a?')':', faltan '+Game.fmt(x.cost-this.s.gold)+')'),tab:x.tab}};
// Boss-loss farming (multilang 1): every lost boss attempt from the 3rd in a row still pays XP from the stage before it (FARM_PAY rate; gold 0 keeps island pacing in band, see test),
// while the game keeps re-challenging the boss on its own (unattended play never stalls). Shown on the defeat card.
Game.FARM_PAY=0.5;Game.FARM_XP=1;Game.FARM_GOLD=0;Game.FARM_AFTER=3;var oF=P.fight;
P.fight=function(){var s=this.s,st=s.stage,r=oF.apply(this,arguments);if(r&&!r.win&&r.enemy&&r.enemy.boss&&st>1){var e=this.enemy(st-1),gg=Math.floor((e.gold||0)*Game.FARM_PAY*Game.FARM_GOLD),xx=Math.floor((e.xp||0)*Game.FARM_PAY*(Game.FARM_XP==null?1:Game.FARM_XP));
 s.farmLoss=(s.farmLoss||0)+1;if(s.farmLoss<Game.FARM_AFTER){gg=0;xx=0}s.gold+=gg;if(xx&&this.gainXP)this.gainXP(xx);r.farm={stage:st-1,gold:gg,xp:xx}}else if(r&&r.win&&r.enemy&&r.enemy.boss)s.farmLoss=0;return r};
P.challengeBoss=function(){return true};
P.farming=function(){return (this.s.farmLoss||0)>0};

// multilang 3: clock check. Game.monoNow() = native boot clock (ms) when the iOS shell provides it, else null (browser: no check).
Game.monoNow=function(){var w=typeof window!=='undefined'?window:null;if(!w||w.tcMono0==null)return null;return w.tcMono0+(performance.now()-(w.tcPerf0||0))};
Game.CLOCK_SLACK=10*60e3;
P.monoStamp=function(m,now){if(m!=null)this.s.mono={c:m,w:now}};
P.trustedNow=function(now,m){var mo=this.s.mono;if(m==null||!mo||m<mo.c)return{now:now,suspect:false};/* reboot or no native clock: cannot check */
 var real=mo.w+(m-mo.c);if(now>real+Game.CLOCK_SLACK){this.s.clockFlags=(this.s.clockFlags||0)+1;return{now:real,suspect:true}}return{now:now,suspect:false}};
var oOff=P.offline;P.offline=function(now,m){if(m===undefined)m=Game.monoNow();var t=this.trustedNow(now,m),r=oOff.call(this,t.now);if(t.suspect){r.clockSuspect=true;this.s.last=now}this.monoStamp(m,now);return r};
var oF2=P.fight;P.fight=function(){var r=oF2.apply(this,arguments);var m=Game.monoNow();if(m!=null)this.monoStamp(m,Date.now());return r};

// Pacing (Oct 24, boss walls): spread island time across stages. Regular enemies ramp up through each island,
// bosses' HP/ATK spikes are softened, so no single boss eats most of an island. Tuned with sim.js, all 6 pairs.
Game.PACE={from:2,ramp:2.3,q:1.5,boss:0.93,a3:2.3,g3:1.05,b3:0.8,xpk:1};/* tuned Oct 24 with sim.js (all 6 pairs): island 2 = ramp 1+2.3*(pos/8)^1.5, boss x0.93; island 3 = x2.3*1.05^pos, boss x0.8, XP scales with difficulty. Bosses <=15% of an island (was 88-100%). Replays after the campaign are not ramped. */
var oEnP=P.enemy;P.enemy=function(st){var e=oEnP.apply(this,arguments),k=Game.PACE,isl=Math.floor((st-1)/10)+1;if(!e||isl<k.from||this._replaying)return e;/* replay after the campaign stays relaxed */e=Object.assign({},e);var pos=(st-1)%10,m;
 if(isl>=3&&k.a3!=null)m=e.boss?k.b3:k.a3*Math.pow(k.g3,pos);/* island 3: geometric ramp, boss = next step x b3 */
 else m=e.boss?(isl>=3&&k.boss3!=null?k.boss3:k.boss):1+(isl>=3&&k.ramp3!=null?k.ramp3:k.ramp)*Math.pow(pos/8,isl>=3&&k.q3!=null?k.q3:k.q);
 e.hp=Math.max(1,Math.round(e.hp*m));e.atk=Math.max(1,Math.round(e.atk*m));if(!e.boss&&isl>=3)e.xp=Math.round((e.xp||0)*Math.pow(m,k.xpk));return e};
var oFR=P.fight;P.fight=function(){this._replaying=!!(this.campaignDone&&this.campaignDone());try{return oFR.apply(this,arguments)}finally{this._replaying=false}};
// (a) one game-wide popup queue (pure decision; idleui.js applies it to modal()).
Game.POP_ESSENTIAL=/id=bpk|Choose save|Grown-ups only|Mayores|Elige partida/;Game.POP_MINOR=/Notice board|Tablón|News|Noticias|Rate Crest|Valora|Daily login/i;
Game.popDecide=function(h,c){if(!h)return 'close';if(c.user)return 'show';if(Game.POP_ESSENTIAL.test(h))return 'show';var minor=Game.POP_MINOR.test(h);
 if(minor)return 'badge';if(c.open||c.firstFight||c.joystick)return 'queue';return 'show'};
Game.PopQ=function(){this.q=[];this.badges=[]};
Game.PopQ.prototype.offer=function(h,c){var d=Game.popDecide(h,c);if(d==='queue'&&this.q.indexOf(h)<0)this.q.push(h);if(d==='badge'&&this.badges.indexOf(h)<0)this.badges.push(h);return d};
Game.PopQ.prototype.next=function(c){if(!this.q.length||c.open||c.firstFight||c.joystick)return null;return this.q.shift()};
Game.PopQ.prototype.openBadge=function(){return this.badges.shift()||null};

// ---- r6 (Oct 25, Jorge OK) ----
// Offline is uncapped (logic.js Game.offlineUnits). capMs is now only the reminder / meter reference point (24h): nothing is lost past it.
Game.IDLE_CAP_H=24;P.capMs=function(){return Game.IDLE_CAP_H*36e5};
// Deliberate uneven pacing inside each island: small spikes then plateaus (-4..+8% HP on regular foes; ATK untouched, HP-only kept every pair in band), bosses untouched.
// Mean ~1.0 so the 16.5-19.5h-to-Lv30 sim band holds (test-enforced). Campaign only; replays stay relaxed.
Game.WAVE=[1,0.97,1.05,1,0.96,1.08,0.98,0.96,1.03,1];
var oEnW=P.enemy;P.enemy=function(st){var e=oEnW.apply(this,arguments);if(!e||e.boss||this._replaying||!Game.WAVE)return e;var m=Game.WAVE[(st-1)%10];if(m===1)return e;e=Object.assign({},e);e.hp=Math.max(1,Math.round(e.hp*m));return e};
// Art readability (research: KNOWLEDGE_art.md 'desaturate the background', value contrast player/enemy/bg): battle backdrop drawn slightly muted so heroes/foes pop.
Game.BG_FILTER='saturate(0.94) brightness(1)';
// Rewarded ads hook: PLACEHOLDER ONLY. No ad SDK, no network calls. Opt-in setting (default OFF), never interstitial, never mid-battle,
// only after the player taps Watch. Game.adProvider stays null in v1, so watchRewarded() always reports 'unavailable'.
Game.ADS={rewardGems:5,dailyMax:3};Game.adProvider=null;
P.setAdsOptIn=function(on){this.s.adsOptIn=on===true;return this.s.adsOptIn};
P.adsToday=function(now){var a=this.s.ads=this.s.ads||{day:null,n:0},d=Game.localDay(now==null?Date.now():now);if(a.day!==d){a.day=d;a.n=0}return a};
P.rewardedOffer=function(ctx){ctx=ctx||{};if(this.s.adsOptIn!==true||ctx.inBattle)return null;var a=this.adsToday(ctx.now);if(a.n>=Game.ADS.dailyMax)return null;return{kind:'rewarded',gems:Game.ADS.rewardGems,left:Game.ADS.dailyMax-a.n,text:'Watch a short video for +'+Game.ADS.rewardGems+' gems (optional)',textEs:'Mira un video corto por +'+Game.ADS.rewardGems+' gemas (opcional)'}};
P.watchRewarded=function(ctx,done){ctx=ctx||{};var self=this,o=this.rewardedOffer(ctx);if(!o||!ctx.userTapped)return{ok:false,reason:o?'not_tapped':'not_offered'};
 var J=typeof Juice!=='undefined'?Juice:(typeof require!=='undefined'?require('./juice.js'):null);if(J&&!J.adAllowed('rewarded',{inBattle:ctx.inBattle,userTapped:ctx.userTapped}))return{ok:false,reason:'policy'};
 if(!Game.adProvider)return{ok:false,reason:'unavailable'};
 Game.adProvider.show(function(completed){var r={ok:!!completed,gems:0};if(completed){self.adsToday(ctx.now).n++;self.s.gems+=o.gems;r.gems=o.gems}if(done)done(r)});return{ok:true,pending:true}};
if(typeof module!=='undefined')module.exports=Game;})(this);
