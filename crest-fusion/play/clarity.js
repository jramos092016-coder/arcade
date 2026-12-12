/* Crest Fusion v2.4.0 clarity layer: stage goal banner, stage path, STAGE CLEAR, boss intro, loss advice,
   hero-matched moves (upgrade bar, VFX, callouts). No timers to pay past, no random rewards. */
(function(root){
if(!root.g||!root.Game||!root.CFMOVES)return;
var M=root.CFMOVES,$=function(i){return document.getElementById(i);};
var MON=['slime','mushroom','goblin','golem'],META=root.PA_META||{};
function heroCls(){var c=CFClsOf(g.s.hero);return c||g.s.c1||'blade';}
function heroName(){var h=Game.MYTHIC&&Game.MYTHIC[g.s.hero];return h?h.name:((Game.CLASSES[g.s.c1]||{}).name||'Hero');}
function moves(){return (M[heroCls()]||M.blade).m;}
function skLv(id){return (g.s.skillLv&&g.s.skillLv[id])||0;}
function unlockedIds(){return g.unlocked().map(function(k){return k.id;});}
function E(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* ---------- signature moves always equipped ---------- */
function ensureSig(){if(!g.s.picked||!g.s.equipped)return;var u=unlockedIds(),sig=moves().map(function(m){return m.id;}).filter(function(id){return u.indexOf(id)>=0;});
 var eq=g.s.equipped,ok=sig.every(function(id,i){return eq[i]===id;});if(ok)return;
 var rest=eq.filter(function(id){return sig.indexOf(id)<0;}),n=Math.max(eq.length,sig.length),list=sig.concat(rest).slice(0,n);
 while(list.length>sig.length){if(g.equip(list))return;list.pop();}g.equip(list);}
var oNG=g.nextGoals;g.nextGoals=function(){var o=oNG.apply(this,arguments)||[];var eq=g.s.equipped||[],best=null;
 moves().forEach(function(m){if(eq.indexOf(m.id)<0)return;var c=Game.upCost(100,skLv(m.id),'skill');if(!best||c<best.c)best={m:m,c:c};});
 if(best){o=o.filter(function(x){return x.k!=='upgrade';});o.push({k:'upgrade',text:'Upgrade '+CFT(best.m.name),have:Math.min(g.s.gold,best.c),need:best.c,move:best.m});}return o;};
var oQU=g.quickUpgrade;g.quickUpgrade=function(){var n=0,guard=0,eq=g.s.equipped||[];var ids=moves().map(function(m){return m.id;}).filter(function(id){return eq.indexOf(id)>=0;});
 while(ids.length&&guard++<200){ids.sort(function(a,b){return skLv(a)-skLv(b);});if(!g.upgradeSkill(ids[0]))break;n++;}return n||(oQU?oQU.apply(this,arguments):0);};
root.CFRibIcon=function(){var up=g.nextGoals().filter(function(x){return x.k==='upgrade';})[0];var m=up&&up.move||moves()[0];return CFIcon(m.ico,24);};
/* ---------- stage bookkeeping ---------- */
var hold=null,intro=0,lossAt={},bossShown=0;
root.CFStage=function(){if(hold&&hold.stage)return hold.stage;if(root.curE&&curE.stage)return curE.stage;return g.s.stage||1;};
root.CFFoeFrac=function(){if(hold&&hold.win)return 0;if(!root.curE)return null;return Math.max(0,Math.min(1,root.eHP==null?1:eHP));};
function bits(st){var ch=Math.floor((st-1)/10)+1,n=((st-1)%10)+1;return{ch:ch,n:n,boss:n===10,wave:n===10?4:5+Math.floor((n+1)/2)};}
function region(st){var R=Game.REGIONS||[];return R[Math.min(R.length-1,Math.floor((st-1)/10))]||{name:'Moonlit Wilds',boss:'Slime King'};}
root.CFGoalLabel=function(b){var B=bits(CFStage());return B.boss?CFT('Chapter {0} ({1}/10) · Boss',B.ch,B.n):CFT('Chapter {0} ({1}/10) · Defeat {2}',B.ch,B.n,B.wave);};
function foeLv(st){return Math.max(1,Math.round(st*0.9));}
root.CFL=function(w){if(w==='h')return heroName().toUpperCase()+'  ';return ((root.curE&&curE.boss)||bits(CFStage()).boss?CFT('BOSS'):CFT('WAVE'))+'  ';};
function lvl(){return CFT('Lv');}
function foeIcon(m,k){var d=META.foe&&META.foe[m]&&META.foe[m].idle;if(!d)return '';k=k||0.62;return '<i class=cffi style="background-image:url(pa/'+d.src+');background-size:'+(d.cols*d.w*k)+'px auto;width:'+(d.w*k)+'px;height:'+(d.h*k)+'px"></i>';}
function bossArt(st,k){var ch=Math.floor((st-1)/10);if(ch%6===0&&META.boss){var d=META.boss.slimeking.idle;k=k||1;return '<i class=cffi style="background-image:url(pa/'+d.src+');background-size:'+(d.cols*d.w*k)+'px auto;width:'+(d.w*k)+'px;height:'+(d.h*k)+'px"></i>';}
 var G=['terradaemon','quadrapen','fiellangue','aquapredateur','alraune'];return '<img class=cfbimg src="pa/boss/'+G[(ch-1)%G.length]+'.webp" alt="">';}
function foesFor(st){var o=[];for(var k=0;k<3;k++){var m=MON[(k+Math.floor((st-1)/3))%4];if(o.indexOf(m)<0)o.push(m);}return o;}
/* ---------- overlay helpers ---------- */
function layer(id,cls){var el=$(id);if(!el){el=document.createElement('div');el.id=id;el.className=cls||'';($('app')||document.body).appendChild(el);}return el;}
function hide(id,ms){var el=$(id);if(!el)return;el.classList.remove('on');clearTimeout(el._t);if(ms===0){el.style.display='none';return;}el._t=setTimeout(function(){el.style.display='none';},ms||250);}
function showEl(el){clearTimeout(el._t);el.style.display='flex';void el.offsetWidth;el.classList.add('on');}
function sfx(n){try{if(root.Sound&&Sound.play)Sound.play(n);}catch(e){}}
/* stage-start banner */
var run={gold:0,xp:0},runStage=0;
var oEarn=g.earn;g.earn=function(n){run.gold+=n;return oEarn.apply(this,arguments);};
var oGX=g.gainXP;g.gainXP=function(x){run.xp+=x;return oGX.apply(this,arguments);};
function banner(st){if(!g.s.picked)return;var B=bits(st),el=layer('cfbanner');if(st!==runStage){runStage=st;run={gold:0,xp:0};}
 el.innerHTML='<div class=cfbk><small>'+CFT('Chapter {0}',B.ch)+' · '+E(region(st).name)+'</small><b>'+CFT('Stage {0}',B.n)+'</b><em>'+(B.boss?E(CFT('Defeat the boss: {0}',region(st).boss)):CFT('Defeat {0} foes',B.wave))+'</em><div class=cffoes>'+(B.boss?bossArt(st,0.5):foesFor(st).map(function(m){return foeIcon(m);}).join(''))+'</div></div>';
 showEl(el);clearTimeout(el._h);el._h=setTimeout(function(){hide('cfbanner');},2600);}
/* stage path */
function pathSvg(st,anim){var B=bits(st),P=[],W=300,H=420;for(var i=0;i<10;i++){var row=Math.floor(i/2),col=(row%2===0)?(i%2):(1-i%2);P.push([60+col*180+(i%2?0:0),H-40-i*38-(i%2)*0]);}
 // snake: zigzag upward
 P=P.map(function(p,i){return [i%2? (Math.floor(i/2)%2?70:230):(Math.floor(i/2)%2?230:70), H-36-i*38];});
 var d='M'+P.map(function(p){return p[0]+' '+p[1];}).join(' L');
 var cur=B.n-1,h='<svg class=cfpsvg viewBox="0 0 '+W+' '+H+'"><path d="'+d+'" class=trail0 /><path d="'+d+'" class=trail1 pathLength="9" style="stroke-dasharray:'+Math.max(0,cur)+' 99" />';
 P.forEach(function(p,i){var done=i<cur,now=i===cur,boss=i===9,c=done?'done':now?'now':'todo';
  h+='<g class="nd '+c+(boss?' boss':'')+'" transform="translate('+p[0]+' '+p[1]+')"><circle r="'+(boss?20:15)+'" />'+(done?'<path d="M-7 0l5 5 9-10" class=ck />':boss?'<path d="M-9 -2a9 9 0 0118 0v5h-4v4h-10v-4h-4z" class=sk /><circle cx=-4 cy=0 r=2.6 class=ske /><circle cx=4 cy=0 r=2.6 class=ske />':'<text y="5">'+(i+1)+'</text>')+'</g>';});
 var from=anim?P[Math.max(0,cur-1)]:P[cur];
 h+='<g class=cfme transform="translate('+from[0]+' '+(from[1]-30)+')" data-tx="'+P[cur][0]+'" data-ty="'+(P[cur][1]-30)+'"><image href="assets/hero_m_'+E(g.s.hero||'minotaur')+'.png" x="-18" y="-18" width="36" height="36" /><circle r="18" class=mering /></g></svg>';
 return h;}
function openPath(st,anim,auto){var B=bits(st),el=layer('cfpath');
 el.innerHTML='<div class=cfpbox><button class=mx aria-label=Close>&times;</button><small>'+CFT('Chapter {0}',B.ch)+'</small><h2>'+E(region(st).name)+'</h2><p>'+CFT('10 stages. Stage 10 is the boss:')+' <b>'+E(region(st).boss)+'</b></p>'+pathSvg(st,anim)+'<div class=cfpnext>'+(B.boss?CFT('Next: Stage {0} · Boss fight',B.n):CFT('Next: Stage {0} · Defeat {1} foes',B.n,B.wave))+'</div></div>';
 [].forEach.call(el.querySelectorAll('.nd'),function(n,i){n.style.cursor='pointer';n.addEventListener('click',function(e){e.stopPropagation();nodeCard(i);});});if(!anim&&!auto)nodeCard(B.n-1);showEl(el);el.querySelector('.mx').onclick=function(e){e.stopPropagation();hide('cfpath');};if(!auto)el.onclick=function(e){if(e.target===el)hide('cfpath');};else el.onclick=function(){hide('cfpath');};
 if(anim){var me=el.querySelector('.cfme');setTimeout(function(){if(me)me.setAttribute('transform','translate('+me.dataset.tx+' '+me.dataset.ty+')');},250);}}
root.CFOpenPath=function(){openPath(g.s.stage,false,false);};
function nodeCard(i){var cur=g.s.stage,B=bits(cur),st=(B.ch-1)*10+i+1,b2=bits(st),el=$('cfpath');if(!el)return;var old=el.querySelector('.cfnode');if(old)old.remove();
 var state=st<cur?CFT('Cleared'):st===cur?'':CFT('Locked');var d=document.createElement('div');d.className='cfnode';
 d.innerHTML='<b>'+(b2.boss?CFT('Stage {0} · Boss',b2.n):CFT('Stage {0}',b2.n))+'</b><div class=cffoes>'+(b2.boss?bossArt(st,0.45):foesFor(st).map(function(m){return foeIcon(m,0.5);}).join(''))+'</div><small>'+(b2.boss?E(CFT('{0} + 3 minions',region(st).boss)):CFT('{0} foes',b2.wave))+' · '+lvl()+' '+foeLv(st)+'</small>'+(state?'<em>'+state+'</em>':'<button class=btn id=cfchal>'+CFT('Challenge')+'</button>');
 el.querySelector('.cfpbox').appendChild(d);var cb=$('cfchal');if(cb)cb.onclick=function(e){e.stopPropagation();hide('cfpath');tab='battle';ui();};}
/* stage clear */
function stars(){var h=root.hHP==null?1:hHP;return h>=0.6?3:h>=0.3?2:1;}
function nextLine(st){var B=bits(st);if(B.boss)return CFT('Next: Chapter {0} · Stage 1',B.ch+1);var n=bits(st+1);return n.boss?CFT('Next: BOSS · {0}',region(st+1).boss):CFT('Next: Stage {0} · Defeat {1} foes',n.n,n.wave);}
function showClear(st,r){hide('cfbanner',0);var el=layer('cfclear'),s=stars(),B=bits(st);var star=function(on,i){return '<svg class="st'+(on?' on':'')+'" style="animation-delay:'+(150+i*180)+'ms" viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.4 4.7 1.7 7.2L12 17.8 5.7 21.5l1.7-7.2L2 9.6 9 9z"/></svg>';};
 var rw=['<span>'+(root.IC?IC.coin:'')+' +'+Game.fmt(r.enemy.gold||0)+'</span>'];if(r.gems)rw.push('<span>'+(root.IC?IC.gem:'')+' +'+r.gems+'</span>');if((g.s.crestBoard||[]).length<16)rw.push('<span><img src="pa/icon/crest_1.webp" alt=""> '+CFT('+1 crest')+'</span>');if(r.levelUps)rw.push('<span>'+CFT('Level up!')+'</span>');
 el.innerHTML='<div class=cfcbox><small>'+CFT('Stage {0}/10',B.n)+(B.boss?' · '+CFT('Boss down'):'')+'</small><b>'+(B.boss?CFT('CHAPTER {0} CLEARED!',B.ch):CFT('STAGE {0} CLEARED!',B.n+(B.ch-1)*10))+'</b><div class=stars>'+star(s>=1,0)+star(s>=2,1)+star(s>=3,2)+'</div><div class=rw>'+rw.join('')+'</div><div class=cfnxt>'+nextLine(st)+'</div></div>';
 showEl(el);sfx('level');}
/* boss intro */
function showBoss(st){var el=layer('cfboss'),R=region(st);el.innerHTML='<div class=cfbbox><em>'+CFT('BOSS')+'</em><div class=port>'+bossArt(st,1.1)+'</div><b>'+E(R.boss)+'</b><small>'+CFT('Stage {0}',10)+' · '+CFT('Chapter {0}',bits(st).ch)+'</small></div>';showEl(el);sfx('boss');setTimeout(function(){hide('cfboss');},2300);}
/* power numbers */
function skObj(id){return (Game.SKILLS||[]).filter(function(k){return k.id===id;})[0];}
function lvOf(id){return g.skillPower?g.skillPower(id):(1+0.1*skLv(id));}
function val(id,bump){var sk=skObj(id);if(!sk||sk.kind==='buff')return 0;var s=g.s,had=Object.prototype.hasOwnProperty.call(s.skillLv,id),keep=s.skillLv[id];if(bump)s.skillLv[id]=(keep||0)+bump;var m=lvOf(id),st=g.stats(),v=Math.round((sk.kind==='heal'?st.hp:st.atk)*sk.pow*m);if(had)s.skillLv[id]=keep;else delete s.skillLv[id];return v;}
function unit(id){var sk=skObj(id)||{};return sk.kind==='heal'?'Heal':sk.kind==='dot'?'Poison per turn':'Damage';}
function power(){var u=unlockedIds(),t=0;moves().forEach(function(m){if(u.indexOf(m.id)>=0)t+=val(m.id);});return t;}
root.CFUpHtml=function(id){try{var a=val(id),b=val(id,1);if(!a&&!b)return '';return ' <small class=cfup>'+CFT(unit(id))+' '+a+' &rarr; <em>'+b+'</em></small>';}catch(e){return '';}};
var pend=null;
function qPop(id,b,a,dp){if(!pend){pend={};setTimeout(flushPop,160);}var p=pend[id]||(pend[id]={b:b,pw:0,n:0});p.a=a;p.pw+=dp;p.n++;}
function flushPop(){var P=pend;pend=null;if(!P||!g.s.picked)return;var ids=Object.keys(P),id=ids[0],p=P[id],tot=0,m=moves().filter(function(x){return x.id===id;})[0],sk=skObj(id)||{};ids.forEach(function(k){tot+=P[k].pw;});
 var c=layer('cfupc');c.innerHTML='<span>'+E(CFT(m?m.name:sk.name||''))+(p.n>1?' ×'+p.n:'')+'</span><i>'+CFT(unit(id))+' '+p.b+' &rarr; <em>'+p.a+'</em></i>';c.style.display='block';c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');
 if(tot>0){var f=document.createElement('div');f.className='cfpow';f.textContent=CFT('+{0} Power',tot);($('app')||document.body).appendChild(f);setTimeout(function(){f.remove();},1500);}sfx('buy');}
var oUS=g.upgradeSkill;g.upgradeSkill=function(id){var b=val(id),pb=power(),ok=oUS.apply(this,arguments);if(ok)qPop(id,b,val(id),power()-pb);return ok;};
/* skill bar: watches only */
var lastCast={},turnMs=1500,lastHero=0,skSig='';
function skillBar(){var el=layer('cfskills'),u=unlockedIds(),sig=heroCls()+u.length+(root.CFEs&&CFEs()?'e':'n');
 if(sig!==skSig){skSig=sig;el.innerHTML=moves().map(function(m){var sk=skObj(m.id)||{},ok=u.indexOf(m.id)>=0;return ok?'<div class=cfsk data-id="'+m.id+'" style="--c:'+((M[heroCls()]||{}).color||'#ffd65a')+'"><div class=ring>'+CFIcon(m.ico,22)+'</div><b>'+E(CFT(m.name))+'</b><small></small></div>':'<div class="cfsk lock"><div class=ring>&#128274;</div><b>'+CFT('Lv')+' '+Math.ceil(((sk.unlock||3)-1)/2)+'</b></div>';}).join('');}
 var now=performance.now();[].forEach.call(el.querySelectorAll('.cfsk[data-id]'),function(c){var id=c.dataset.id,sk=skObj(id)||{cd:3},t=lastCast[id]||0,dur=(sk.cd+1)*turnMs,p=t?Math.min(1,(now-t)/dur):1;c.style.setProperty('--p',p);c.classList.toggle('rdy',p>=1);c.querySelector('small').textContent=val(id)||'';});
 var tb=$('cftutbar');el.style.display=(tab==='battle'&&g.s.picked&&!(tb&&tb.style.display==='flex'))?'flex':'none';}
/* loss */
var TIPS={blade:'Whirlwind hits the whole wave. Upgrade it first for big stages.',ranger:'Poison Arrow keeps hurting after the hit. Great against bosses.',mage:'Chain Lightning jumps between foes. Fireball finishes the tough ones.',cleric:'Heal keeps you alive. Smite does the damage.'};
function nextMove(){var cls=heroCls(),lv=g.s.lvl*2+1;var l=(Game.SKILLS||[]).filter(function(k){return k.cls===cls&&k.unlock>lv;}).sort(function(a,b){return a.unlock-b.unlock;})[0];if(l)return CFT('Next move: {0} at Lv {1}',E(CFT(l.name)),Math.ceil((l.unlock-1)/2));
 var u=g.nextGoals().filter(function(x){return x.k==='unlock';})[0];return u?CFT('Next unlock: {0}',E(u.text.replace(/^Unlock: /,''))+(u.hint?' ('+E(u.hint)+')':'')):'';}
function showLoss(r,info){var el=layer('cfloss'),up=g.nextGoals().filter(function(x){return x.k==='upgrade';})[0],mv2=up&&up.move||moves()[0],st=(r.enemy&&r.enemy.stage)||g.s.stage,B=bits(st);
 var gap=up?Math.max(0,up.need-g.s.gold):0,crest=(g.s.crestBoard||[]).length,ern=[];if(run.gold)ern.push(CFT('{0} gold',Game.fmt(run.gold)));if(run.xp)ern.push(CFT('{0} XP',Game.fmt(run.xp)));
 el.innerHTML='<div class=cflbox><b>'+CFT('Too strong!')+'</b><p>'+(r.enemy&&r.enemy.boss?E(CFT('{0} beat your {1}.',region(st).boss,heroName())):E(CFT('This wave beat your {0}.',heroName())))+'</p>'
  +'<ul class=cfstat><li>'+CFT('Reached Stage {0} · Chapter {1}',B.n,B.ch)+'</li><li>'+CFT('Foes beaten')+': <b>'+info.kills+'/'+info.total+'</b></li>'+(ern.length?'<li>'+CFT('Earned')+': <b>'+ern.join(' · ')+'</b></li>':'')+(nextMove()?'<li>'+nextMove()+'</li>':'')+'</ul>'
  +'<div class=cftip>'+CFT('Tip')+': '+CFT(TIPS[heroCls()])+'</div>'+(up?'<small>'+(gap?E(CFT('Need {0} more gold for the next {1} level.',Game.fmt(gap),CFT(mv2.name))):E(CFT('You can afford a {0} upgrade now!',CFT(mv2.name))))+'</small>':'')
  +'<div class=row><button class=btn id=cflup>'+CFIcon(mv2.ico,16)+' '+E(CFT('Upgrade {0}',CFT(mv2.name)))+'</button><button class=btn id=cflgo>'+CFT('Fight Again')+'</button></div><a id=cflfu>'+CFT('Fuse crests')+(crest>1?' ('+crest+')':'')+'</a></div>';
 showEl(el);$('cflup').onclick=function(){if(up&&g.s.gold>=up.need){g.quickUpgrade();}else{tab='skills';ui();}try{save();}catch(e){}$('cflup').textContent='\u2713';};
 $('cflgo').onclick=function(){hide('cfloss');hold=null;};
 $('cflfu').onclick=function(){hide('cfloss');tab='fusion';ui();};
 clearTimeout(el._h);el._h=setTimeout(function(){hide('cfloss');},9000);}
root.defeatUI=function(){};
/* ---------- hooks into the battle loop ---------- */
var oTF=root.trackFight;root.trackFight=function(r){try{if(oTF)oTF(r);}catch(e){}
 try{if(!r||!g.s.picked||r.replay)return;var st=(r.enemy&&r.enemy.stage)||g.s.stage-1;
  if(r.win){hide('cfloss',0);var hh=hold={stage:st,win:true,t0:Date.now(),until:Date.now()+2900};showClear(st,r);setTimeout(function(){if(hold!==hh)return;hide('cfclear');openPath(Math.min(g.s.stage,st+1),true,true);},1300);setTimeout(function(){if(hold!==hh)return;hide('cfpath');hold=null;},2900);}
  else{var first=lossAt[st]!==1;lossAt[st]=1;var sw=(root.CrestRealm&&CrestRealm.swarm)?CrestRealm.swarm():[],n=sw.length||bits(st).wave,e=root.eHP==null?1:eHP,kl=Math.max(0,Math.min(n-1,Math.round((1-e)*n)));showLoss(r,{kills:kl,total:n});hold={stage:0,win:false,t0:Date.now(),until:Date.now()+(first?9000:5000)};if(root.CrestRealm&&CrestRealm.reset)CrestRealm.reset();}}catch(e){}};
var oHold=root.battleHold;root.battleHold=function(){var now=Date.now();
 if(hold){if(now<hold.until)return true;if(hold.win){hide('cfclear');hide('cfpath');}hold=null;}
 if(typeof oHold==='function'&&oHold())return true;
 var st=g.s.stage;if(st%10===0&&bossShown!==st&&g.s.picked&&!(g.campaignDone&&g.campaignDone())){bossShown=st;showBoss(st);intro=now+2300;}
 if(now<intro)return true;return false;};
var PACE={gap:0},TARGET=4400;
var oBS=root.beginStrike;if(oBS)root.beginStrike=function(){oBS.apply(this,arguments);try{if(PACE.gap>0&&root.strike&&!(root.RM&&RM()))strike.t=-PACE.gap;}catch(e){}};
var oRB=root.runBattle;root.runBattle=function(){var r=oRB.apply(this,arguments);try{var n=0;(root.queue||[]).forEach(function(l){if(l.who!=='dot')n++;});PACE.gap=n?Math.max(0,Math.min(1600,TARGET/n-470)):0;}catch(e){}try{if(root.curE&&g.s.picked){var st=curE.stage;if(!curE.boss||bossShown===st)banner(st);else banner(st);}}catch(e){}return r;};
/* hero moves: VFX + callouts */
var shots=[],lastCall=0;
function front(){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],f=null,now=performance.now();for(var i=0;i<sw.length;i++){var s=sw[i];if(s.dead||now<s.born+s.delay*1000)continue;if(!f||s.y>f.y)f=s;}return f;}
function others(n){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],o=[];for(var i=0;i<sw.length&&o.length<n;i++)if(!sw[i].dead)o.push(sw[i]);return o;}
function tpos(s){var W=root.VW||390,H=root.VH||600,YM=root.YM||function(v){return v;};if(!s)return{x:W*0.62,y:H*0.45};if(s.boss)return{x:W*0.62,y:YM(s.y)*H-110};return{x:s.x*W+s.ox,y:YM(s.y)*H-60};}
function hpos(){var h=root.hero||{x:100,y:400};return{x:h.x+20,y:h.y-30};}
function cast(m,crit,vis){var now=performance.now(),t=front(),T=tpos(t),Hp=hpos();if(root.Premium)Premium.heroAtk=now+260;
 var s={fx:m.fx,t0:now,dur:m.fx==='heal'?700:m.fx==='bolt'||m.fx==='smite'?420:m.fx==='cleave'||m.fx==='whirl'?360:300,x1:Hp.x,y1:Hp.y,x2:T.x,y2:T.y,crit:crit};
 if(m.fx==='bolt'){s.chain=others(3).map(tpos);}shots.push(s);if(shots.length>14)shots.shift();
 if(!vis){lastCast[m.id]=now;if(lastHero){var dd=now-lastHero;if(dd>250&&dd<5000)turnMs=turnMs*0.7+dd*0.3;}lastHero=now;}
 if(now-lastCall>1100){lastCall=now;var el=layer('cfcall');el.innerHTML=CFIcon(m.ico,26)+'<b>'+E(CFT(m.name))+'!</b>';el.style.color=(M[heroCls()]||{}).color||'#ffd65a';el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');el.style.display='flex';}}
var oAL=root.applyLog;if(oAL)root.applyLog=function(l){oAL.apply(this,arguments);try{if(l&&l.who==='hero'&&l.skill){var mv=moves().filter(function(m){return m.name===l.skill;})[0];if(mv)cast(mv,l.dmg>((root.stats&&stats.atk)||99)*1.8);}}catch(e){}};
var tickN=0;var oPFx=root.PFx;root.PFx=function(cx,f,k,x2,y2){var c=heroCls();if(c==='blade'&&oPFx)return oPFx.apply(this,arguments);if(k<0.05&&!f._cf){f._cf=1;tickN++;var m=moves()[tickN%3===0?1:0];cast(m,f.crit,true);}return true;};
function lightning(c,a,b,w){var n=7;c.beginPath();c.moveTo(a.x,a.y);for(var i=1;i<n;i++){var t=i/n;c.lineTo(a.x+(b.x-a.x)*t+(Math.random()-0.5)*26,a.y+(b.y-a.y)*t+(Math.random()-0.5)*26);}c.lineTo(b.x,b.y);c.lineWidth=w;c.stroke();}
function drawShots(c){var now=performance.now();for(var i=shots.length-1;i>=0;i--){var s=shots[i],k=(now-s.t0)/s.dur;if(k>1.35){shots.splice(i,1);continue;}var kk=Math.min(1,k),x=s.x1+(s.x2-s.x1)*kk,y=s.y1+(s.y2-s.y1)*kk-Math.sin(kk*Math.PI)*40;
 c.save();c.globalCompositeOperation='lighter';
 if(s.fx==='twin'||s.fx==='poison'){var ang=Math.atan2(s.y2-s.y1,s.x2-s.x1);(s.fx==='twin'?[-8,8]:[0]).forEach(function(o){if(k>1)return;var px=x+o*Math.sin(ang),py=y-o*Math.cos(ang);c.save();c.translate(px,py);c.rotate(ang);c.strokeStyle=s.fx==='poison'?'rgba(125,255,90,.55)':'rgba(255,240,200,.5)';c.lineWidth=3;c.beginPath();c.moveTo(-46,0);c.lineTo(-6,0);c.stroke();c.globalCompositeOperation='source-over';c.fillStyle='#e8d7a8';c.fillRect(-24,-1.5,24,3);c.fillStyle=s.fx==='poison'?'#9dff6a':'#dfe6f0';c.beginPath();c.moveTo(8,0);c.lineTo(-2,-5);c.lineTo(-2,5);c.fill();c.fillStyle='#7fd06a';c.fillRect(-26,-4,6,8);c.restore();});
  if(k>1){var a=1-(k-1)/0.35;c.fillStyle=s.fx==='poison'?'rgba(125,255,90,'+0.5*a+')':'rgba(255,240,180,'+0.6*a+')';c.beginPath();c.arc(s.x2,s.y2,10+(k-1)*70,0,7);c.fill();}}
 else if(s.fx==='fire'){if(k<=1){for(var j=0;j<6;j++){var tk=Math.max(0,kk-j*0.04),tx=s.x1+(s.x2-s.x1)*tk,ty=s.y1+(s.y2-s.y1)*tk-Math.sin(tk*Math.PI)*40;c.fillStyle='rgba(255,'+(140-j*15)+',40,'+(0.5-j*0.07)+')';c.beginPath();c.arc(tx,ty,12-j*1.4,0,7);c.fill();}var gr=c.createRadialGradient(x,y,0,x,y,18);gr.addColorStop(0,'#fff6c0');gr.addColorStop(0.4,'#ffa030');gr.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=gr;c.beginPath();c.arc(x,y,18,0,7);c.fill();}
  else{var a2=1-(k-1)/0.35,gr2=c.createRadialGradient(s.x2,s.y2,0,s.x2,s.y2,30+(k-1)*120);gr2.addColorStop(0,'rgba(255,240,170,'+a2+')');gr2.addColorStop(0.5,'rgba(255,120,30,'+0.8*a2+')');gr2.addColorStop(1,'rgba(255,40,0,0)');c.fillStyle=gr2;c.beginPath();c.arc(s.x2,s.y2,30+(k-1)*120,0,7);c.fill();}}
 else if(s.fx==='bolt'){if(k<=1){c.strokeStyle='rgba(190,232,255,'+(1-kk*0.6)+')';c.shadowColor='#7af0ff';c.shadowBlur=18;var pts=[{x:s.x1,y:s.y1-20},{x:s.x2,y:s.y2}].concat(s.chain||[]);for(var q=0;q<pts.length-1;q++){lightning(c,pts[q],pts[q+1],q?2.5:4);}}}
 else if(s.fx==='smite'){if(k<=1){var a3=Math.sin(kk*Math.PI),gr3=c.createLinearGradient(s.x2-22,0,s.x2+22,0);gr3.addColorStop(0,'rgba(255,240,160,0)');gr3.addColorStop(0.5,'rgba(255,250,210,'+a3+')');gr3.addColorStop(1,'rgba(255,240,160,0)');c.fillStyle=gr3;c.fillRect(s.x2-22,0,44,s.y2+20);c.fillStyle='rgba(255,230,120,'+0.6*a3+')';c.beginPath();c.ellipse(s.x2,s.y2+18,40*a3+10,10,0,0,7);c.fill();}}
 else if(s.fx==='heal'){if(k<=1){for(var p=0;p<10;p++){var ax=s.x1-20+((p*37)%60),ay=s.y1+40-kk*90-((p*23)%40);c.fillStyle='rgba(110,255,150,'+(1-kk)+')';c.beginPath();c.arc(ax,ay,3+(p%3),0,7);c.fill();}c.strokeStyle='rgba(110,255,150,'+(1-kk)+')';c.lineWidth=4;c.beginPath();c.ellipse(s.x1-20,s.y1+60,30+kk*50,10+kk*14,0,0,7);c.stroke();}}
 else if(s.fx==='cleave'||s.fx==='whirl'){if(k<=1){c.strokeStyle='rgba(255,214,120,'+(1-kk)+')';c.shadowColor='#ffb43a';c.shadowBlur=16;c.lineCap='round';c.lineWidth=s.crit?12:8;c.beginPath();if(s.fx==='cleave')c.arc(s.x2,s.y2,38+kk*30,-2.6+kk*0.6,-0.2+kk*0.9);else{c.arc(s.x2,s.y2,30+kk*40,kk*9,kk*9+4.2);}c.stroke();if(s.fx==='whirl'){c.beginPath();c.ellipse(s.x1-20,s.y1+50,50+kk*30,16+kk*8,0,kk*12,kk*12+4);c.stroke();}}}
 c.restore();}}

function lvTags(c,W,H,clock){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],now=performance.now(),st=CFStage(),YM=root.YM||function(v){return v;};c.save();c.font='800 10px Cinzel,serif';c.textAlign='center';c.globalAlpha=0.9;
 for(var i=0;i<sw.length;i++){var s=sw[i];if(s.dead||now<s.born+s.delay*1000)continue;var feet=YM(s.y)*H,x,y,t;if(feet<(root.VW<root.VH?150:0)+60)continue;
  if(s.boss){x=(root.VW||W)*0.62;y=feet-(root.PBossH||270)-30;t=CFT('BOSS')+' '+lvl()+' '+(foeLv(st)+3);}
  else{var m=MON[(s.kind+Math.floor((st-1)/3))%4],d=META.foe&&META.foe[m]&&META.foe[m].walk,py=d?d.py*(root.PSC?PSC(m):1)*0.78:60;x=s.x*W+Math.sin(clock/380+i)*8+s.ox;y=feet-py-4;t=lvl()+' '+foeLv(st);}
  var w=c.measureText(t).width+10;c.fillStyle=s.boss?'rgba(90,10,20,.85)':'rgba(10,6,20,.7)';c.beginPath();c.roundRect(x-w/2,y-11,w,14,7);c.fill();c.fillStyle=s.boss?'#ffb0a0':'#ffe7a8';c.fillText(t,x,y);}c.restore();}
var oDS=root.drawSwarm;if(oDS)root.drawSwarm=function(c,W,H,clock){oDS.apply(this,arguments);try{if(typeof tab==='undefined'||tab==='battle'){lvTags(c,W,H,clock);drawShots(c);}}catch(e){}};
/* ---------- UI: World tab path, goal hud tap, tutorial text, notices badge label ---------- */
function mini(){var B=bits(g.s.stage),h='<div class=cfmini>';for(var i=1;i<=10;i++){h+='<i class="'+(i<B.n?'d':i===B.n?'n':'')+(i===10?' b':'')+'">'+(i<B.n?'&#10003;':i===10?'&#9760;':i)+'</i>'+(i<10?'<s></s>':'');}return h+'</div>';}
var oUI=root.ui;root.ui=function(){var r=oUI.apply(this,arguments);try{if(tab==='map'){var p=$('panel');if(p&&!p.querySelector('.cfworld')){var d=document.createElement('div');d.className='card cfworld';var B=bits(g.s.stage);d.innerHTML='<div style="flex:1"><b>'+CFT('Chapter {0} · Stage {1}/10',B.ch,B.n)+'</b><br><small>'+CFT('Clear 10 stages. Stage 10 is the boss.')+'</small>'+mini()+'</div><button class=btn onclick="CFOpenPath()">'+CFT('Stage path')+'</button>';p.insertBefore(d,p.firstChild);}}}catch(e){}return r;};
var pillSig='';
function pill(){var el=layer('cfpill'),on=tab==='battle'&&g.s.picked;el.style.display=on?'flex':'none';if(!on)return;var st=CFStage(),B=bits(st),f=CFFoeFrac(),fr=(hold&&hold.win)?1:(f==null?0:1-f),rd=Math.min(5,Math.floor(fr*5)+1),done=fr>=1?5:rd-1;
 var h='<span>'+(B.boss&&rd===5?CFT('BOSS'):CFT('Stage {0}',B.n))+'</span><s>'+CFT('Round {0}/5',rd)+'</s><div class=dots>';
 for(var i=1;i<=5;i++){var c=i<=done?'d':i===rd?'n':'';h+=(B.boss&&i===5)?'<i class="sk '+c+'"><svg viewBox="0 0 24 24"><path d="M12 2a8 8 0 00-8 8v4h3v4h10v-4h3v-4a8 8 0 00-8-8zM9 11a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4z"/></svg></i>':'<i class="'+c+'"></i>';}
 h+='</div>';if(h!==pillSig){pillSig=h;el.innerHTML=h;}}
function tick(){try{ensureSig();var gh=$('goalhud');if(gh&&!gh._cf){gh._cf=1;gh.style.pointerEvents='auto';gh.style.cursor='pointer';gh.addEventListener('click',function(){CFOpenPath();});}if(gh)gh.title=CFT('Open the stage path');
 var tl=$('cftutline');if(tl&&root.CFTutorial&&CFTutorial.step&&CFTutorial.step()==='upgrade'){var m=(g.nextGoals().filter(function(x){return x.k==='upgrade';})[0]||{}).move||moves()[0];var nt=CFT('Tap the gold bar to power up {0}.',CFT(m.name))+' '+CFT('Stronger moves beat the boss.');if(tl.textContent!==nt)tl.textContent=nt;}
 var fg=document.querySelector('.cftut-finger');if(fg&&!fg._glove){fg._glove=1;fg.innerHTML='<svg viewBox="0 0 96 96" width="92" height="92"><g stroke="#2a1a5e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><path d="M4 38h46a8 8 0 010 16H4a6 6 0 010-16z" fill="#fff"/><rect x="42" y="30" width="44" height="44" rx="15" fill="#fff"/><path d="M52 34v-6a6 6 0 0112 0v6M66 34v-8a6 6 0 0112 0v10" fill="#fff"/><path d="M50 56h26M50 64h26" fill="none" stroke-width="2.5" opacity=".35"/><rect x="48" y="72" width="34" height="16" rx="5" fill="#ffd54a"/></g></svg>';}
 var sk=$('cftutskip');if(sk&&sk.textContent!==CFT('Skip tutorial'))sk.textContent=CFT('Skip tutorial');
 skillBar();pill();}catch(e){}}
setInterval(tick,150);setInterval(function(){var on=!!document.querySelector('#cfbanner.on,#cfpath.on,#cfclear.on,#cfboss.on,#cfloss.on');document.body.classList.toggle('cfov',on);},100);
/* re-render the hero picker so the first view shows roles + moves */
try{var pk=$('pick');if(pk&&pk.style.display!=='none'&&pk.querySelector('.hcard')&&!pk.querySelector('.pkx')&&typeof showPick==='function'&&!g.s.picked)showPick();}catch(e){}
root.CFClarity={hold:function(){return hold;},openPath:openPath,banner:banner,showBoss:showBoss,moves:moves,heroCls:heroCls};
})(window);


/* ===== Crest Fusion 2.7.0 polish: Home-only overlays, free battle speed, calmer menus, bigger desktop frame ===== */
(function(root){
if(!root.g||!root.Game)return;
var $=function(i){return document.getElementById(i);};
var T=function(s){return root.CFT?CFT(s):s;};
/* 1. free battle speed (1x / 2x / 3x). Never paid, never random. */
var SPD=1;try{SPD=+localStorage.getItem('cf_spd')||1;}catch(e){}if([1,2,3].indexOf(SPD)<0)SPD=1;
root.CFSpeed=function(){return SPD;};
var oSS=root.stepStrike;if(typeof oSS==='function'){root.stepStrike=function(dt){return oSS.call(this,dt*SPD);};}
function spdBtn(){var app=$('app');if(!app)return null;var b=$('cfspd');if(!b){b=document.createElement('button');b.id='cfspd';b.type='button';b.onclick=function(e){e.stopPropagation();SPD=SPD>=3?1:SPD+1;try{localStorage.setItem('cf_spd',String(SPD));}catch(x){}try{if(root.sfx)sfx('tap');}catch(x){}paint();};app.appendChild(b);}return b;}
function paint(){var b=spdBtn();if(!b)return;b.textContent=(SPD===1?'\u25B6':SPD===2?'\u25B6\u25B6':'\u25B6\u25B6\u25B6')+' '+SPD+'x';b.title=T('Battle speed');b.className=SPD>1?'fast':'';}
/* 2. overlays and toasts belong to the Home battle only */
function home(){return typeof tab!=='undefined'&&tab==='battle'&&g.s&&g.s.picked;}
/* 3. fewer chips in the Hero tab, fewer icons on the World rail */
var chipOpen=false;
var HID=/go2\('(pets|companions|town|combos)'\)/;
function chips(){try{var p=$('panel');if(!p)return;var c=p.querySelector('.chips');if(!c||c._cf)return;c._cf=1;var bs=[].slice.call(c.children),act=bs.filter(function(b){return b.classList.contains('on');})[0];var hid=bs.filter(function(b){return HID.test(b.getAttribute('onclick')||'');});if(!hid.length)return;if(act&&hid.indexOf(act)>=0)chipOpen=true;var more=document.createElement('button');more.className='cfmorec';more.type='button';more.onclick=function(){chipOpen=!chipOpen;c._cf=0;c.classList.toggle('cfopen',chipOpen);more.textContent=chipOpen?T('Less')+' \u25B4':T('More')+' \u25BE';};c.insertBefore(more,hid[0]);c.classList.toggle('cfopen',chipOpen);hid.forEach(function(b){b.classList.add('cfhid');});more.textContent=chipOpen?T('Less')+' \u25B4':T('More')+' \u25BE';c._cf=1;}catch(e){}}
var oUI=root.ui;root.ui=function(){var r=oUI.apply(this,arguments);chips();return r;};
var HUBHID={notice:1,gallery:1,pairs:1,rank:1},hubOpen=false;
function hub(){try{var col=$('hubcol');if(!col)return;var its=[].slice.call(col.querySelectorAll('.hi[data-k]'));var hid=its.filter(function(e){return HUBHID[e.getAttribute('data-k')];});var mb=col.querySelector('.cfmore');if(!hid.length)return;if(!mb){mb=document.createElement('div');mb.className='hi cfmore';mb.innerHTML='<div class=hc>\u22EF</div><span class=cfml></span>';mb.onclick=function(){hubOpen=!hubOpen;hub();};col.insertBefore(mb,hid[0]);}
 hid.forEach(function(e){e.style.display=hubOpen?'':'none';});var dot=hid.some(function(e){return e.querySelector('.dot,.bd');});mb.classList.toggle('alert',dot&&!hubOpen);mb.querySelector('.hc').textContent=hubOpen?'\u2715':'\u22EF';}catch(e){}}
/* 4. desktop: grow the game frame to use the screen */
function fit(){try{var app=$('app');if(!app)return;var w=root.innerWidth,h=root.innerHeight;if(w<=900){app.style.transform='';document.documentElement.classList.remove('cfscaled');return;}
 var bw=Math.min(1120,w-88),bh=Math.min(760,h-56);var s=Math.min((w-24)/(bw+22),(h-16)/(bh+22),1.6);if(s<1.04){app.style.transform='';document.documentElement.classList.remove('cfscaled');return;}app.style.transform='scale('+s.toFixed(3)+')';document.documentElement.classList.add('cfscaled');}catch(e){}}
root.addEventListener('resize',fit);fit();
setInterval(function(){try{document.body.classList.toggle('cfhome',!!home());var b=spdBtn();if(b)b.style.display=(home()&&!document.body.classList.contains('cfov'))?'block':'none';hub();var p=$('panel');if(p&&!p.querySelector('.chips .cfmorec'))chips();}catch(e){}},200);
paint();setTimeout(fit,400);
})(window);


/* ===== Crest Fusion 2.7.0: live battle. Auto-attacks run on their own; the hero's two moves are player-tapped
   (or cast by the free Auto toggle). No timers to pay past, nothing random to buy. ===== */
(function(root){
if(!root.g||!root.Game||!root.CFMOVES)return;
var $=function(i){return document.getElementById(i);};
var T=function(s){return root.CFT?CFT.apply(null,arguments):s;};
var L=null,AUTO=false;try{AUTO=localStorage.getItem('cf_auto')==='1';}catch(e){}
function spd(){return root.CFSpeed?CFSpeed():1;}
function cls(){var c=root.CFClsOf?CFClsOf(g.s.hero):null;return c||g.s.c1||'blade';}
function mvs(){return ((CFMOVES[cls()]||CFMOVES.blade).m)||[];}
function sk(id){return (Game.SKILLS||[]).filter(function(k){return k.id===id;})[0];}
function unl(id){try{return g.unlocked().some(function(k){return k.id===id;});}catch(e){return false;}}
function cdMs(k){return (k.cd+1)*1100;}
function liveOK(){if(Q&&Q.get&&(Q.get('lvl')||Q.get('view')))return !!g.s.picked;if(!g.s.picked)return false;if(g.campaignDone&&g.campaignDone())return false;return true;}
var HPX=2.5,ATX=0.45;var cds={};/* real-time cooldown left (ms) for the two moves */
function lvOf(k){return g.skillPower?g.skillPower(k.id):(1+0.1*((g.s.skillLv[k.id])||0));}
function floorD(st){return Math.max(1,Math.round(st.atk*(Game.DMG_FLOOR||0.1)));}
function moveVal(k){if(!L||!k)return 0;var st=L.st;if(k.kind==='heal')return Math.round(st.hp*k.pow*lvOf(k)*L.hm);if(k.kind==='buff')return 0;if(k.kind==='dot')return Math.round(st.atk*k.pow*lvOf(k)*L.cm);return Math.max(floorD(st),Math.round(st.atk*k.pow*lvOf(k)*L.buff*L.cm-L.e.def));}
/* start a fight: let the game's own runBattle set up hero, foe, banners and analytics, with an empty log */
var prevRB=root.runBattle;
root.runBattle=function(){if(!liveOK()){L=null;return prevRB.apply(this,arguments);}
 var st=g.s.stage,E=g.enemy(st),of=g.fight,stub={win:false,turns:0,enemy:E,log:[],combos:g.activeCombos().map(function(c){return c.name;}),live:true};
 g.fight=function(){return stub;};var r;try{r=prevRB.apply(this,arguments);}finally{g.fight=of;}
 if(!root.curE){L=null;return r;}
 queue.res=null;var C1=Game.CLASSES[g.s.c1]||{},C2=Game.CLASSES[g.s.c2]||{},fm=(g.fusionMods&&g.fusionMods())||{};
 var big=mvs().map(function(m){return m.id;});
 L={stage:st,e:E,st:g.stats(),hp:0,ehp:E.hp,t:0,cds:{},buff:1,dot:0,done:false,win:false,next:performance.now()+350,big:big,
  rot:g.s.equipped.map(sk).filter(function(k){return k&&big.indexOf(k.id)<0;}),
  pas:{dodge:C1.dodge||C2.dodge||0,ward:(C1.ward||0)+(C2.ward||0)+(fm.ward||0)},hm:fm.heal||1,cm:g.activeCombos().reduce(function(m,c){return m*c.mult;},1)};
 E.hp=Math.round(E.hp*HPX);E.atk=Math.max(1,Math.round(E.atk*ATX));L.ehp=E.hp;L.hp=L.st.hp;hpNow=L.st.hp;ehpNow=E.hp;var bd=Math.max(floorD(L.st),Math.round(L.st.atk-E.def)),est=Math.max(1,Math.ceil(E.hp/bd));L.est=est;L.gap=Math.max(150,Math.min(2200,(3800-est*900)/est));L.next=performance.now()+600;
 big.forEach(function(id){var k=sk(id);if(k&&!(cds[id]>0))cds[id]=0;if(k&&cds[id]>cdMs(k))cds[id]=cdMs(k);});
 return r;};
var prevHold=root.battleHold;root.battleHold=function(){if(L&&!L.fin)return true;return typeof prevHold==='function'?prevHold():false;};
function push(e,front){if(front)queue.unshift(e);else queue.push(e);}
function end(){if(L.ehp<=0||L.hp<=0||L.t>=60){L.done=true;L.win=L.ehp<=0&&L.hp>0;}}
/* one auto turn: rotation skill or basic attack, poison tick, foe swing */
function turn(){var st=L.st,e=L.e;L.t++;var avail=L.rot.filter(function(k){return !(L.cds[k.id]>0)&&unl(k.id);}),pick=null;
 if(L.hp<st.hp*0.4)pick=avail.filter(function(k){return k.kind==='heal';})[0];
 if(!pick&&L.t===1)pick=avail.filter(function(k){return k.kind==='buff';})[0];
 if(!pick&&!L.dot)pick=avail.filter(function(k){return k.kind==='dot';})[0];
 if(!pick)pick=avail.filter(function(k){return k.kind!=='heal'&&k.kind!=='buff';}).sort(function(a,b){return b.pow-a.pow;})[0];
 var dmg=0;if(pick){L.cds[pick.id]=pick.cd+1;
  if(pick.kind==='heal'){var h=Math.round(st.hp*pick.pow*lvOf(pick)*L.hm);L.hp=Math.min(st.hp,L.hp+h);push({who:'hero',skill:pick.name,heal:h});}
  else if(pick.kind==='buff'){L.buff+=0.25;push({who:'hero',skill:pick.name,buff:L.buff});}
  else if(pick.kind==='dot'){L.dot=Math.round(st.atk*pick.pow*lvOf(pick)*L.cm);push({who:'hero',skill:pick.name,dot:L.dot});}
  else dmg=Math.max(floorD(st),Math.round(st.atk*pick.pow*lvOf(pick)*L.buff*L.cm-e.def));}
 else dmg=Math.max(floorD(st),Math.round(st.atk*L.buff-e.def));
 if(dmg){L.ehp-=dmg;push({who:'hero',skill:pick?pick.name:'Attack',dmg:dmg});}
 if(L.dot&&L.ehp>0){L.ehp-=L.dot;push({who:'dot',dmg:L.dot});}
 Object.keys(L.cds).forEach(function(k){L.cds[k]--;});
 if(L.ehp>0){var ed=Math.max(1,Math.round(Game.defHit(e.atk,st.def)*(1-L.pas.ward)));if(L.pas.dodge&&g.s.lvl>=10&&L.t%L.pas.dodge===0){ed=0;push({who:'enemy',dodge:true});}else{L.hp-=ed;push({who:'enemy',dmg:ed});}}
 end();}
/* a tapped (or Auto) move fires right away: it jumps the queue */
function cast(id,auto){if(!L||L.done||L.hp<=0)return false;var k=sk(id);if(!k||!unl(id)||(cds[id]||0)>0)return false;var st=L.st,e;cds[id]=cdMs(k);
 if(k.kind==='heal'){var h=moveVal(k);L.hp=Math.min(st.hp,L.hp+h);e={who:'hero',skill:k.name,heal:h};}
 else if(k.kind==='buff'){L.buff+=0.25;e={who:'hero',skill:k.name,buff:L.buff};}
 else if(k.kind==='dot'){L.dot=Math.max(L.dot,moveVal(k));var d0=Math.max(floorD(st),Math.round(st.atk*0.6*L.buff-L.e.def));L.ehp-=d0;e={who:'hero',skill:k.name,dmg:d0,dot:L.dot};}
 else{var d=moveVal(k);L.ehp-=d;e={who:'hero',skill:k.name,dmg:d};}
 push(e,true);
 if(L.ehp<=0){for(var i=queue.length-1;i>=0;i--){var q=queue[i];if(q.who==='enemy'){if(q.dmg)L.hp+=q.dmg;queue.splice(i,1);}else if(q.who==='dot'){L.ehp+=q.dmg;queue.splice(i,1);}}}
 end();if(!auto){g.s.cfTapped=(g.s.cfTapped||0)+1;}
 var b=document.querySelector('#cfmoves .cfmv[data-id="'+id+'"]');if(b){b.classList.remove('fire');void b.offsetWidth;b.classList.add('fire');}
 try{if(root.sfx)sfx('tap');}catch(x){}return true;}
root.CFCast=function(id){return cast(id,false);};
function finish(){var W=L.win,lv=L;lv.fin=true;var ob=g.battle;g.battle=function(){g.battle=ob;return{win:W,turns:lv.t,enemy:lv.e,log:[],combos:g.activeCombos().map(function(c){return c.name;}),live:true};};var r;try{r=g.fight();}finally{g.battle=ob;}
 if(r&&!r.enemy)r.enemy=lv.e;queue.res=r;L=null;}
var last=performance.now();
setInterval(function(){var now=performance.now(),dt=Math.min(250,now-last)*spd();last=now;
 Object.keys(cds).forEach(function(id){if(cds[id]>0)cds[id]=Math.max(0,cds[id]-dt);});
 if(!L||L.fin)return;if(root.cfPause)return;
 if(AUTO&&!L.done){L.big.forEach(function(id){if((cds[id]||0)>0||!unl(id))return;var k=sk(id);if(!k)return;if(k.kind==='heal'&&L.hp>L.st.hp*0.7)return;cast(id,true);});}
 if(strike||queue.length)return;
 if(L.done){finish();return;}
 if(now<L.next)return;turn();L.next=now+L.gap/spd();},50);
/* ---------- big move buttons + Auto toggle ---------- */
function ui(){var app=$('app');if(!app)return null;var el=$('cfmoves');if(!el){el=document.createElement('div');el.id='cfmoves';app.appendChild(el);}return el;}
var sig='';
function paint(){var el=ui();if(!el)return;var on=typeof tab!=='undefined'&&tab==='battle'&&g.s.picked&&!document.querySelector('#cfloss.on,#cfpath.on,#cfboss.on');el.style.display=on?'flex':'none';if(!on)return;
 var M=mvs(),col=(CFMOVES[cls()]||{}).color||'#ffd65a',s=cls()+M.map(function(m){return m.id+(unl(m.id)?1:0);}).join()+(root.CFEs&&CFEs()?'e':'n')+AUTO;
 if(s!==sig){sig=s;el.innerHTML=M.map(function(m){var k=sk(m.id)||{},u=unl(m.id);return '<button type=button class="cfmv'+(u?'':' lock')+'" data-id="'+m.id+'" style="--c:'+col+'"><span class=rg><span class=ic>'+(u?(root.CFIcon?CFIcon(m.ico,34):''):'&#128274;')+'</span></span><b>'+(u?T(m.name):T('Lv')+' '+Math.ceil(((k.unlock||3)-1)/2))+'</b><small></small><i class=tap>'+T('TAP!')+'</i></button>';}).join('')+'<button type=button id=cfauto class="'+(AUTO?'on':'')+'">'+T('Auto')+'<br><s>'+(AUTO?T('ON'):T('OFF'))+'</s></button>';
  [].forEach.call(el.querySelectorAll('.cfmv'),function(b){var h=function(ev){ev.preventDefault();ev.stopPropagation();if(!cast(b.dataset.id,false)){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');}};b.addEventListener('pointerdown',h);});
  $('cfauto').onclick=function(ev){ev.stopPropagation();AUTO=!AUTO;try{localStorage.setItem('cf_auto',AUTO?'1':'0');}catch(x){}sig='';paint();};}
 var first=!(g.s.cfTapped>0)&&!AUTO;
 [].forEach.call(el.querySelectorAll('.cfmv[data-id]'),function(b,i){var id=b.dataset.id,k=sk(id);if(!k||!unl(id))return;var p=1-((cds[id]||0)/cdMs(k));b.style.setProperty('--p',Math.max(0,Math.min(1,p)).toFixed(3));var rdy=p>=1&&!!L&&!L.done;b.classList.toggle('rdy',rdy);b.classList.toggle('hint',first&&rdy&&i===0);var v=L?moveVal(k):0;b.querySelector('small').textContent=v?(k.kind==='heal'?'+'+v:String(v)):'';});}
setInterval(function(){try{paint();}catch(e){}},100);
root.CFLive={state:function(){return L;},auto:function(v){if(v!=null){AUTO=!!v;sig='';}return AUTO;},cds:function(){return cds;}};
})(window);
