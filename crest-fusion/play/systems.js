// Crest Fusion systems v4: pets, loadout, class tree, exploration, adventure, live-ops, companions.
// Pure deterministic logic (node-testable). Rules: no paid randomness, no power for money; pet skins + outfits are cosmetic.
(function(root){var Game=typeof module!=='undefined'?require('./logic.js'):root.Game,P=Game.prototype;
var clamp=function(x,a,b){return Math.max(a,Math.min(b,x))};
function E(s){s.cnt=s.cnt||{};s.pets=s.pets||{owned:{},main:null,sub:[],skins:[]};s.classXp=s.classXp||{};s.adv=s.adv||{};s.goalsGot=s.goalsGot||[];s.explore=s.explore||{};s.adv2=s.adv2||{};s.charms=s.charms||[];s.tower=s.tower||1;s.npc=s.npc||{};s.live=s.live||{};s.treats=s.treats||0;return s}
P.sx=function(){return E(this.ensure())};
P.count=function(k,n){var s=this.sx();s.cnt[k]=(s.cnt[k]||0)+(n||1)};
// ---------- 1) Pets (Crestlings) ----------
Game.PETS=[{id:'puddlepup',name:'Puddlepup',atk:4,hp:6,src:'Boss: Pudding Meadows (stage 10)',stage:10},{id:'mossling',name:'Mossling',atk:5,hp:5,src:'Boss stage 20',stage:20},{id:'frostfin',name:'Frostfin',atk:6,hp:4,src:'Boss stage 30',stage:30},{id:'sandwhisk',name:'Sandwhisker',atk:5,hp:6,src:'Shifting Dunes, stage 25',stage:25},
 
 {id:'biscuit',name:'Biscuit',atk:4,hp:4,src:'First Daily Dungeon clear'},{id:'pumpkid',name:'Pumpkid',atk:5,hp:5,src:'Hollow Moon event'}];
Game.PET_SKINS=['Ghost Sheet','Tiny Crown','Raincoat'];
Game.PET_MAX=30;
P.grantPet=function(id){var s=this.sx();if(!Game.PETS.some(function(p){return p.id===id}))return false;if(s.pets.owned[id])return false;s.pets.owned[id]=1;if(!s.pets.main)s.pets.main=id;else if(s.pets.sub.length<3)s.pets.sub.push(id);return true};
P.petCost=function(id){return 5*(this.sx().pets.owned[id]||1)};
P.feedPet=function(id){var s=this.sx(),lv=s.pets.owned[id];if(!lv||lv>=Game.PET_MAX)return false;var c=this.petCost(id);if(s.treats<c)return false;s.treats-=c;s.pets.owned[id]=lv+1;this.count('petup');return true};
P.setLineup=function(main,sub){var s=this.sx(),o=s.pets.owned,all=[main].concat(sub);if(!o[main]||sub.length>3||!sub.every(function(i){return o[i]})||new Set(all).size!==all.length)return false;s.pets.main=main;s.pets.sub=sub.slice();return true};
P.resonance=function(){var o=this.sx().pets.owned;return Object.keys(o).reduce(function(a,k){return a+o[k]},0)};
P.petRole=function(id){var p=this.sx().pets;return p.main===id?1:p.sub.indexOf(id)>=0?.5:p.owned[id]?.2:0};
P.petBonus=function(){var s=this.sx(),self=this,a=0,h=0;Object.keys(s.pets.owned).forEach(function(id){var d=Game.PETS.filter(function(p){return p.id===id})[0],lv=s.pets.owned[id],w=self.petRole(id),m=1+.15*(lv-1);a+=d.atk*m*w/200;h+=d.hp*m*w/200});var r=this.resonance()*.002;return{atk:a+r,hp:h+r}};
// ---------- 2) Loadout + charms ----------
Game.CHARMS=[{id:'acorn',name:'Lucky Acorn',text:'+3% ATK',atk:.03,floor:5},{id:'bead',name:'Thorn Bead',text:'+3% HP',hp:.03,floor:10},{id:'bell',name:'Tin Bell',text:'+3% ATK',atk:.03,floor:15},{id:'pebble',name:'Warm Pebble',text:'+4% HP',hp:.04,floor:20},{id:'feather',name:'Owl Feather',text:'+4% ATK',atk:.04,floor:30},{id:'spoon',name:'Royal Spoon',text:'+5% ATK +5% HP',atk:.05,hp:.05,floor:40}];
P.slots=function(){var l=this.s.lvl;return l>=45?8:l>=25?7:6};
var oEq=P.equip;Game.skill=function(id){return Game.SKILLS.filter(function(k){return k.id===id})[0]};Game.MAX_HEALS=2;Game.healCount=function(ids){return ids.filter(function(i){var k=Game.skill(i);return k&&k.kind==='heal'}).length};
P.equip=function(ids){if(ids.length>this.slots())return false;if(Game.healCount(ids)>Game.MAX_HEALS)return false;if(ids.length<=6)return oEq.call(this,ids);var u=this.unlocked().map(function(k){return k.id});if(!ids.every(function(i){return u.indexOf(i)>=0}))return false;this.s.equipped=ids.slice();return true};
P.bestLoadout=function(){var u=this.unlocked().map(function(k){return k.id}).reverse(),out=[],h=0;for(var i=0;i<u.length&&out.length<this.slots();i++){var k=Game.skill(u[i]);if(k.kind==='heal'){if(h>=Game.MAX_HEALS)continue;h++;}out.push(u[i]);}return out.reverse()};
P.quickUpgrade=function(){var n=0,self=this,guard=0;while(guard++<200){var e=self.s.equipped.slice().sort(function(a,b){return (self.s.skillLv[a]||0)-(self.s.skillLv[b]||0)})[0];if(!e||!self.upgradeSkill(e))break;n++}return n};
// ---------- 3) Class tree ----------
Game.ADV={blade:[{id:'ironwall',name:'Ironwall Guard'},{id:'stormedge',name:'Stormedge'}],ranger:[{id:'windstalker',name:'Windstalker'},{id:'trapsmith',name:'Trapsmith'}],mage:[{id:'frostcaller',name:'Frostcaller'},{id:'pyrobaker',name:'Pyro-Baker'}],cleric:[{id:'dawnkeeper',name:'Dawnkeeper'},{id:'oracle',name:'Tea-Leaf Oracle'}]};
Game.ASCEND_LV=20;Game.ASCEND_GOLD=20000;
P.classLv=function(c){return Math.min(50,1+Math.floor(Math.sqrt((this.sx().classXp[c]||0)/1.5)))};
P.totalClassLv=function(){var self=this;return Object.keys(Game.CLASSES).reduce(function(a,c){return a+(self.sx().classXp[c]?self.classLv(c):0)},0)};
P.canAscend=function(c){var s=this.sx();return (c===s.c1||c===s.c2)&&!s.adv[c]&&this.classLv(c)>=Game.ASCEND_LV};
P.ascend=function(c,advId){var s=this.sx();if(!this.canAscend(c)||!Game.ADV[c].some(function(a){return a.id===advId})||s.gold<Game.ASCEND_GOLD)return false;s.gold-=Game.ASCEND_GOLD;s.adv[c]=advId;return true};
Game.CLASS_GOALS=[10,20,30,40,50,60,70,80].map(function(l,i){return[l,{gems:20+i*10}]});
P.claimClassGoal=function(i){var s=this.sx(),g=Game.CLASS_GOALS[i];if(!g||s.goalsGot.indexOf(i)>=0||this.totalClassLv()<g[0])return null;s.goalsGot.push(i);s.gems+=g[1].gems;return g[1]};
// ---------- 4) Exploration ----------
Game.EXPLORE_MARKS=[[70,{gems:10}],[75,{gold:3000}],[90,{gems:20}],[100,{gems:40}]];
P.explorePct=function(r){return clamp(this.s.stage-1-r*10,0,10)*10};
P.claimExplore=function(r,i){var s=this.sx(),m=Game.EXPLORE_MARKS[i],k=r+':'+i;if(!m||s.explore[k]||this.explorePct(r)<m[0])return null;s.explore[k]=1;if(m[1].gems)s.gems+=m[1].gems*(r+1);if(m[1].gold)s.gold+=m[1].gold*(r+1);return m[1]};
P.exploreAlerts=function(r){var n=0;for(var i=0;i<4;i++)if(!this.sx().explore[r+':'+i]&&this.explorePct(r)>=Game.EXPLORE_MARKS[i][0])n++;return n};
// ---------- 5) Adventure hub ----------
P.dayRuns=function(k,day){var a=this.sx().adv2;if(!a[k]||a[k].day!==day)a[k]={day:day,used:0};return a[k]};
Game.RUNS={dungeon:2,realm:3};
P.dungeon=function(day){var r=this.dayRuns('dungeon',day);if(r.used>=Game.RUNS.dungeon)return{ok:false,reason:'no_attempts'};var st=Math.max(1,this.s.stage-3),b=this.battle(st);if(!b.win)return{ok:false,reason:'lost',battle:b};r.used++;var gold=b.enemy.gold*8;this.s.gold+=gold;this.sx().treats+=5;this.count('dungeon');var pet=this.grantPet('biscuit');return{ok:true,gold:gold,treats:5,pet:pet?'biscuit':null}};
P.realm=function(day){var r=this.dayRuns('realm',day);if(r.used>=Game.RUNS.realm)return{ok:false,reason:'no_attempts'};r.used++;this.sx().treats+=10;this.count('realm');return{ok:true,treats:10}};
P.towerEnemyStage=function(){return 4+this.sx().tower*2};
P.climb=function(){var s=this.sx(),b=this.battle(this.towerEnemyStage());if(!b.win)return{ok:false,floor:s.tower};var f=s.tower++;this.count('tower');s.gems+=f%5===0?10:2;var c=Game.CHARMS.filter(function(x){return x.floor===f})[0];if(c&&s.charms.indexOf(c.id)<0)s.charms.push(c.id);return{ok:true,floor:f,charm:c?c.name:null}};
// ---------- 7) NPC companions ----------
Game.NPCS=[
 {id:'brin',name:'Brin the Bucket Knight',look:'#c98a2a',outfit:'Bucket Helm',chapters:[
  ['Helmet Mix-Up','Brin wore a bucket to the knighting ceremony "for safety." The king knighted the bucket. Brin has been its loyal squire ever since.',{allyStage:5}],
  ['The Mop Duel','Brin challenged a janitor to a duel over a floor that was "suspiciously shiny." Brin lost. The floor stayed shiny.',{allyStage:15}],
  ['Bucket Acquires Opinions','The bucket now gives advice. It is usually "duck." Brin follows it religiously and has never been hit by a low branch.',{allyStage:30}],
  ['Sir Bucket the Brave','At last the bucket was knighted again, properly this time. Brin cried. The bucket said nothing, as buckets do.',{allyStage:50}]]},
 {id:'mags',name:'Mags the Mail Witch',look:'#8a5ac9',outfit:'Postal Witch Cape',chapters:[
  ['Return to Sender','Mags delivers mail by broom. Mostly to the right house. Once to a dragon, who now writes back weekly.',{allyStage:5}],
  ['Pen Pals with Fire','The dragon asked for a stamp. Mags taught it to lick envelopes. Three post offices were lost.',{allyStage:15}],
  ['Express Delivery','Mags broke the sound barrier with a birthday card. The card arrived before the birthday was planned.',{allyStage:30}],
  ['Signed, Sealed','Mags finally delivered a letter to herself, from herself, saying "you are doing great." She framed it.',{allyStage:45}]]},
 {id:'tollo',name:'Tollo the Retired Troll',look:'#5a8a5a',outfit:'Bridge Warden Scarf',chapters:[
  ['Toll-Free','Tollo guarded a bridge for 300 years, charging one riddle per crossing. Then everyone learned the answer was "a towel."',{allyStage:10}],
  ['Career Change','Tollo tried baking. Every loaf came out shaped like a bridge. They sold out anyway.',{allyStage:25}],
  ['The Big Crossing','Tollo carried an entire village across a flooded river, then charged them a riddle. They said "towel." He smiled.',{allyStage:40}]]},
 {id:'pippa',name:'Pippa Sparkfingers',look:'#ff9a5a',outfit:'Goggle Tinker Coat',chapters:[
  ['Invention #1','Pippa built a self-stirring spoon. It stirred everything. Including the cat. The cat has forgiven no one.',{allyStage:8}],
  ['Invention #47','A self-tying shoe. It tied Pippa to a lamp post. She called it a "feature."',{allyStage:20}],
  ['Invention #212','A tiny cannon that fires confetti at sad people. Banned in libraries. Beloved everywhere else.',{allyStage:35}],
  ['The Big One','Pippa built a machine that fixes all her other machines. It immediately asked for a raise.',{allyStage:55}]]}];
Game.NPC_REWARD=function(i,last){return last?{gems:60,gold:10000,outfit:true,bond:.01}:{gems:15+i*10,gold:2000*(i+1),bond:.01}};
P.setAlly=function(id){var s=this.sx();if(id&&!Game.NPCS.some(function(n){return n.id===id}))return false;s.ally=id||null;return true};
P.npcState=function(id){var s=this.sx();return s.npc[id]=s.npc[id]||{best:0,ch:0}};
P.chapterReady=function(id){var n=Game.NPCS.filter(function(x){return x.id===id})[0],st=this.npcState(id),c=n&&n.chapters[st.ch];return !!(c&&st.best>=c[2].allyStage)};
P.claimChapter=function(id){var n=Game.NPCS.filter(function(x){return x.id===id})[0];if(!n||!this.chapterReady(id))return null;var st=this.npcState(id),i=st.ch,last=i===n.chapters.length-1,r=Game.NPC_REWARD(i,last),s=this.sx();st.ch++;s.gems+=r.gems;s.gold+=r.gold;if(r.outfit&&s.cosmetics.indexOf(n.outfit)<0)s.cosmetics.push(n.outfit);return Object.assign({title:n.chapters[i][0],text:n.chapters[i][1]},r,{outfit:r.outfit?n.outfit:null})};
P.bondBonus=function(){var s=this.sx();return s.ally?this.npcState(s.ally).ch*.01:0};
// ---------- 6) Live-ops (season.json driven, all deterministic) ----------
Game.LIVE={
 signin:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29].map(function(i){return (i+1)%5===0?{gems:50}:i%2?{gold:2000}:{gems:10}}),
 newbie:[{gems:50},{gold:5000},{gems:80},{treats:30},{gems:100},{gold:20000},{gems:150,outfit:'Newcomer Sash'}],
 growth:{days:14,goals:[[1,'win',20,'Win 20 battles'],[1,'upgrade',5,'Upgrade skills 5 times'],[2,'dungeon',1,'Clear a Daily Dungeon'],[2,'stage',15,'Reach stage 15'],[3,'petup',3,'Feed pets 3 times'],[3,'tower',3,'Climb 3 tower floors'],[4,'boss',3,'Defeat 3 bosses'],[5,'realm',3,'Run the Material Realm 3 times'],[6,'stage',30,'Reach stage 30'],[7,'win',300,'Win 300 battles'],[8,'tower',10,'Climb 10 tower floors'],[10,'stage',45,'Reach stage 45'],[12,'petup',20,'Feed pets 20 times'],[14,'stage',60,'Reach stage 60']],pts:10,
  marks:[[30,{gems:30}],[60,{gold:30000}],[100,{gems:80}],[140,{gems:150,outfit:'Trailblazer Cloak'}]]},
 event:{name:'Hollow Moon Revelry',theme:'witching',start:'2026-10-20',days:14,
  quests:[['win',50,'Win 50 battles',30],['boss',2,'Defeat 2 bosses',30],['dungeon',2,'Clear 2 Daily Dungeons',20],['realm',3,'Run the Material Realm 3 times',20],['tower',3,'Climb 3 floors',20]],
  board:[{cost:20,r:{gems:20}},{cost:20,r:{gold:5000}},{cost:30,r:{treats:20}},{cost:40,r:{gems:40}},{cost:60,r:{pet:'pumpkid'}},{cost:80,r:{outfit:'Lantern Witch Hat'}}],
  shop:[{id:'e1',cost:15,r:{treats:10},max:5},{id:'e2',cost:25,r:{gold:8000},max:3},{id:'e3',cost:50,r:{petskin:'Ghost Sheet'},max:1}],
  rating:[[0,'D'],[40,'C'],[80,'B'],[120,'A'],[160,'S']]},
 hunt:{name:'Lantern Treasure Hunt',tasks:[['win',10,'Win 10 battles',2],['dungeon',1,'Clear a Daily Dungeon',2],['realm',1,'Run the Material Realm',1],['upgrade',3,'Upgrade 3 skills',1]],
  seals:[{cost:2,r:{gems:15}},{cost:2,r:{gold:6000}},{cost:3,r:{treats:15}},{cost:3,r:{gems:30}},{cost:4,r:{gems:50}},{cost:6,r:{petskin:'Tiny Crown'}}]}};
Game.validLive=function(l){if(!l||typeof l!=='object')return false;var bad=function(r){return r&&('atk' in r||'hp' in r||'def' in r||'skill' in r||'random' in r||'odds' in r||(r.gems||0)>1000)},ok=true;
 JSON.stringify(l,function(k,v){if(v&&typeof v==='object'&&!Array.isArray(v)&&bad(v))ok=false;return v});return ok};
P.live=function(){var c=this.season&&this.season.live;var L=Game.LIVE;if(c&&Game.validLive(c))L=Object.assign({},Game.LIVE,c);return L};
P.give=function(r){var s=this.sx();if(r.gems)s.gems+=r.gems;if(r.gold)s.gold+=r.gold;if(r.treats)s.treats+=r.treats;if(r.outfit&&s.cosmetics.indexOf(r.outfit)<0)s.cosmetics.push(r.outfit);if(r.pet)this.grantPet(r.pet);if(r.petskin&&s.pets.skins.indexOf(r.petskin)<0)s.pets.skins.push(r.petskin);return r};
// 30-day sign-in: one claim per calendar day, resets each month
P.signin=function(month){var l=this.sx().live;if(!l.sign||l.sign.m!==month)l.sign={m:month,n:0,last:null};return l.sign};
P.claimSignin=function(month,day){var g=this.signin(month),L=this.live().signin;if(g.last===day||g.n>=L.length)return null;g.last=day;return this.give(L[g.n++])};
// 7-day new-player gift
P.claimNewbie=function(day){var l=this.sx().live;l.nb=l.nb||{n:0,last:null};var L=this.live().newbie;if(l.nb.last===day||l.nb.n>=L.length)return null;l.nb.last=day;return this.give(L[l.nb.n++])};
// 14-day growth trial: goals open by day; points from completed goals
P.growthDay=function(day){var l=this.sx().live;if(l.gStart==null)l.gStart=day;return day-l.gStart+1};
P.goalHave=function(k){return k==='stage'?this.s.stage-1:(this.sx().cnt[k]||0)};
P.growthPts=function(){var l=this.sx().live;return (l.gDone||[]).length*this.live().growth.pts};
P.claimGrowthGoal=function(i,day){var l=this.sx().live,G=this.live().growth,g=G.goals[i];l.gDone=l.gDone||[];if(!g||this.growthDay(day)>G.days||g[0]>this.growthDay(day)||l.gDone.indexOf(i)>=0||this.goalHave(g[1])<g[2])return null;l.gDone.push(i);return{pts:G.pts}};
P.claimGrowthMark=function(i){var l=this.sx().live,m=this.live().growth.marks[i];l.gMarks=l.gMarks||[];if(!m||l.gMarks.indexOf(i)>=0||this.growthPts()<m[0])return null;l.gMarks.push(i);return this.give(m[1])};
// limited season event: quests -> tokens -> board / shop; points -> rating
P.eventDay=function(day){var e=this.live().event,st=Math.floor(Date.parse(e.start+'T00:00:00Z')/864e5);return day-st};
P.eventOpen=function(day){var d=this.eventDay(day);return d>=0&&d<this.live().event.days};
P.ev=function(){var l=this.sx().live,e=this.live().event;if(!l.ev||l.ev.name!==e.name){l.ev={name:e.name,base:{},done:[],tokens:0,pts:0,board:[],shop:{}};var self=this;e.quests.forEach(function(q){l.ev.base[q[0]]=self.goalHave(q[0])})}return l.ev};
P.evHave=function(i){var q=this.live().event.quests[i],v=this.ev();return Math.max(0,this.goalHave(q[0])-(v.base[q[0]]||0))};
P.claimEvQuest=function(i,day){var q=this.live().event.quests[i],v=this.ev();if(!q||!this.eventOpen(day)||v.done.indexOf(i)>=0||this.evHave(i)<q[1])return null;v.done.push(i);v.tokens+=q[3];v.pts+=q[3];return{tokens:q[3]}};
P.claimBoard=function(i,day){var b=this.live().event.board[i],v=this.ev();if(!b||!this.eventOpen(day)||v.board.indexOf(i)>=0||v.tokens<b.cost)return null;v.tokens-=b.cost;v.board.push(i);v.pts+=10;return this.give(b.r)};
P.evShop=function(id,day){var it=this.live().event.shop.filter(function(x){return x.id===id})[0],v=this.ev();if(!it||!this.eventOpen(day)||(v.shop[id]||0)>=it.max||v.tokens<it.cost)return null;v.tokens-=it.cost;v.shop[id]=(v.shop[id]||0)+1;return this.give(it.r)};
P.evRating=function(){var p=this.ev().pts,r='D';this.live().event.rating.forEach(function(x){if(p>=x[0])r=x[1]});return r};
// treasure hunt: daily tasks -> energy -> unseal fixed rewards in order
P.hunt=function(day){var l=this.sx().live,self=this;l.hunt=l.hunt||{energy:0,opened:0,day:null,base:{},done:[]};if(l.hunt.day!==day){l.hunt.day=day;l.hunt.done=[];this.live().hunt.tasks.forEach(function(t){l.hunt.base[t[0]]=self.goalHave(t[0])})}return l.hunt};
P.huntHave=function(i,day){var t=this.live().hunt.tasks[i],h=this.hunt(day);return Math.max(0,this.goalHave(t[0])-(h.base[t[0]]||0))};
P.claimHuntTask=function(i,day){var t=this.live().hunt.tasks[i],h=this.hunt(day);if(!t||h.done.indexOf(i)>=0||this.huntHave(i,day)<t[1])return null;h.done.push(i);h.energy+=t[3];return{energy:t[3]}};
P.unseal=function(day){var h=this.hunt(day),S=this.live().hunt.seals,n=S[h.opened];if(!n||h.energy<n.cost)return null;h.energy-=n.cost;h.opened++;return this.give(n.r)};
// ---------- hooks ----------
var oF=P.fight;P.fight=function(){var st=this.s.stage,r=oF.call(this),s=this.sx();if(r.win){this.count('win');if(r.enemy.boss)this.count('boss');[s.c1,s.c2].forEach(function(c){s.classXp[c]=(s.classXp[c]||0)+1});
 var pet=Game.PETS.filter(function(p){return p.stage===st})[0];if(pet&&this.grantPet(pet.id))r.pet=pet.name;if(st%3===0)s.treats+=1;if(s.ally){var n=this.npcState(s.ally);n.best=Math.max(n.best,st)}}return r};
var oU=P.upgradeSkill;P.upgradeSkill=function(id){var ok=oU.call(this,id);if(ok)this.count('upgrade');return ok};
var oS=P.stats;P.stats=function(){var b=oS.call(this),s=this.sx(),pb=this.petBonus(),a=pb.atk+this.bondBonus(),h=pb.hp+this.bondBonus();
 s.charms.forEach(function(id){var c=Game.CHARMS.filter(function(x){return x.id===id})[0];if(c){a+=c.atk||0;h+=c.hp||0}});if(s.adv[s.c1])a+=.04,h+=.04;if(s.adv[s.c2])a+=.04,h+=.04;
 b.atk=Math.round(b.atk*(1+a));b.hp=Math.round(b.hp*(1+h));return b};

// ===== v1 launch scope: first LAUNCH_REGIONS islands playable, later islands ship only in reviewed app updates (future_content/).
Game.LAUNCH_REGIONS=3;Game.FEEDBACK_EMAIL='ramosenterprisesinc@gmail.com';
P.regionCap=function(){var n=this.regionsOverride||Game.LAUNCH_REGIONS; /* v1: islands are never unlocked by remote config (2.3.1 / 2.5.19); new islands ship in reviewed app updates */return Math.min(Game.REGIONS.length,Math.max(1,n|0))};
P.stageCap=function(){return this.regionCap()*10};
P.regionOpen=function(i){return i<this.regionCap()};
P.campaignDone=function(){return this.s.stage>this.stageCap()};
var oFc=P.fight;
// After the last island is cleared the game keeps going: Replay mode fights the stages of the final island in rotation (every 10th is its boss) for gold, XP, drops already owned, quests and shards. Progress stage stays put.
P.fight=function(){if(!this.campaignDone())return oFc.call(this);var s=this.s,real=s.stage,cap=this.stageCap(),n=this.sx().cnt.replay||0,st=cap-9+(n%10);this.count('replay');s.stage=st;var r;try{r=oFc.call(this)}finally{s.stage=real;s.region=Math.floor((cap-1)/10)}r.replay=true;r.replayStage=st;return r};
Game.feedbackUrl=function(ver){return 'mailto:'+Game.FEEDBACK_EMAIL+'?subject='+encodeURIComponent('Crest Fusion feedback '+(ver||''))+'&body='+encodeURIComponent('What did you like? What bugged you?\n\n')};

// Launch companions: 4 with stories that complete inside the launch islands; the rest wait for updates.
Game.LAUNCH_NPCS={brin:[5,12,22,35],mags:[5,12,24,38],tollo:[8,18,30],pippa:[6,15,26,40]};
Game.NPCS.forEach(function(n){var gt=Game.LAUNCH_NPCS[n.id];n.launch=!!gt;if(gt)n.chapters.forEach(function(c,i){c[2].allyStage=gt[i]})});
P.npcOpen=function(id){var n=Game.NPCS.filter(function(x){return x.id===id})[0];if(!n)return false;if(this.regionCap()>Game.LAUNCH_REGIONS)return true;return n.launch&&this.unlockedNow().npcs.indexOf(id)>=0};
var oAlly=P.setAlly;P.setAlly=function(id){if(id&&!this.npcOpen(id))return false;return oAlly.call(this,id)};
P.petOpen=function(id){var d=Game.PETS.filter(function(p){return p.id===id})[0];return !!d&&(!d.stage||d.stage<=this.stageCap())};
// Progress-gated catalog: small shop first; more opens as islands are cleared. Fixed contents only, never random.
Game.UNLOCKS=[{stage:1,title:'Shop open',shop:['starter','gems_xs','gems_s','gems_m'],text:'Starter offer and gem packs.'},
 {stage:6,title:'Companion: Brin',npcs:['brin'],text:'Brin the Bucket Knight wants to join you.'},
 {lvl:10,title:'Level 10',shop:['pass','piggy','gems_l'],text:'Monthly Pass and Piggy Bank are now in the shop.'},
 {task:'npc',id:'brin',n:2,title:'Brin vouches for you',npcs:['mags'],text:'Finish 2 of Brin\'s chapters: Mags the Mail Witch joins.'},
 {task:'boss',n:3,title:'Boss hunter',shop:['petskin_raincoat'],npcs:['tollo'],text:'Beat 3 island bosses.'},
 {stage:21,title:'Island 3 reached',shop:['weekpack','outfit_ninja','gems_xl'],text:'7-Day Supply Pack and more.'},
 {lvl:25,title:'Level 25',npcs:['pippa'],text:'Pippa Sparkfingers joins.'},
 {task:'explore',r:1,pct:90,title:'Island 2 explored',shop:['passPlus','gems_xxl','outfit_pirate'],text:'Explore 90% of island 2.'}];
P.unlockMet=function(u){var s=this.s,x=this.sx();if(u.stage)return s.stage>=u.stage;if(u.lvl)return s.lvl>=u.lvl;
 if(u.task==='boss')return (x.cnt.boss||0)>=u.n;if(u.task==='npc')return this.npcState(u.id).ch>=u.n;if(u.task==='explore')return this.explorePct(u.r)>=u.pct;return false};
P.unlockedNow=function(){var self=this,o={shop:[],npcs:[]};Game.UNLOCKS.forEach(function(u){if(self.unlockMet(u)){o.shop=o.shop.concat(u.shop||[]);o.npcs=o.npcs.concat(u.npcs||[])}});return o};
P.offerOpen=function(id){return this.unlockedNow().shop.indexOf(id)>=0};
var oBuy=P.buy;P.buy=function(id){var p=Game.PRODUCTS[id];if(p&&this.s.gate&&!(p.minAge&&this.s.age<p.minAge)&&!this._verified&&!this.offerOpen(id))return{ok:false,reason:'locked'};return oBuy.call(this,id)};
var oDel=P.deliver;P.deliver=function(id,r){this._verified=true;try{return oDel.call(this,id,r)}finally{this._verified=false}};
// 'New unlock' moments: each entry is reported exactly once.
P.newUnlocks=function(){var s=this.sx();s.seenUnlocks=s.seenUnlocks||0;var out=[],self=this;Game.UNLOCKS.forEach(function(u,i){if(self.unlockMet(u)&&!(s.seenUnlocks&(1<<i))){s.seenUnlocks|=(1<<i);out.push(u)}});return out};

// Supply Depot (gems -> gold+XP). Pack size = N hours of idle income at the current stage, so it scales with progress.
// Daily/weekly limits grow with the island reached. It never skips bosses, quests or level gates; it only speeds up farming.
Game.SUPPLY={crate:{cost:50,hours:2,per:'day',limit:function(g){return Math.min(4,1+Math.floor((g.s.stage-1)/10))}},
 chest:{cost:200,hours:6,per:'week',limit:function(){return 1}}};
P.supplyLeft=function(k,day,week){var s=this.sx(),d=Game.SUPPLY[k],key=d.per==='day'?day:week;s.supply=s.supply||{};var u=s.supply[k];if(!u||u.key!==key)u=s.supply[k]={key:key,n:0};return d.limit(this)-u.n};
P.buySupply=function(k,day,week){var d=Game.SUPPLY[k];if(!d||this.supplyLeft(k,day,week)<=0||this.s.gems<d.cost)return null;this.s.gems-=d.cost;this.sx().supply[k].n++;
 var r=this.offlineRate(),mins=d.hours*60,g=r.gold*mins/6|0,x=r.xp*mins/6|0;this.earn(g);this.gainXP(x);return{gold:g,xp:x}};
if(typeof module!=='undefined')module.exports=Game;
})(this);
