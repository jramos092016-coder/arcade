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
  +'<div class=cftip>'+(root.CFNoInput?'<b class=cfnt>'+CFT('Tap your moves or turn on Auto')+'</b>':CFT('Tip')+': '+CFT(TIPS[heroCls()]))+'</div>'+(up?'<small>'+(gap?E(CFT('Need {0} more gold for the next {1} level.',Game.fmt(gap),CFT(mv2.name))):E(CFT('You can afford a {0} upgrade now!',CFT(mv2.name))))+'</small>':'')
  +'<div class=row><button class=btn id=cflup>'+CFIcon(mv2.ico,16)+' '+E(CFT('Upgrade {0}',CFT(mv2.name)))+'</button><button class=btn id=cflgo>'+CFT('Fight Again')+'</button></div><a id=cflfu>'+CFT('Fuse crests')+(crest>1?' ('+crest+')':'')+'</a></div>';
 showEl(el);try{if(root.CFNoInput&&!g.s.cfAutoSeen){g.s.cfFlash=1;var ab=document.getElementById('cfauto');if(ab)ab.classList.add('flash');}}catch(e){}$('cflup').onclick=function(){if(up&&g.s.gold>=up.need){g.quickUpgrade();}else{tab='skills';ui();}try{save();}catch(e){}$('cflup').textContent='\u2713';};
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
var oAL=root.applyLog;if(oAL)root.applyLog=function(l){oAL.apply(this,arguments);try{if(l&&l.who==='hero'&&l.skill){var mv=moves().filter(function(m){return m.name===l.skill||m.skill===l.skill;})[0];if(mv)cast(mv,l.dmg>((root.stats&&stats.atk)||99)*1.8);}}catch(e){}};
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
var HPX=2.5,ATX=0.42,AUTOLAG=2000;var cds={};/* real-time cooldown left (ms) for the two moves */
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
 L={taps:0,au:0,stage:st,e:E,st:g.stats(),hp:0,ehp:E.hp,t:0,cds:{},buff:1,dot:0,done:false,win:false,next:performance.now()+350,big:big,
  rot:g.s.equipped.map(sk).filter(function(k){return k&&big.indexOf(k.id)<0;}),
  pas:{dodge:C1.dodge||C2.dodge||0,ward:(C1.ward||0)+(C2.ward||0)+(fm.ward||0)},hm:fm.heal||1,cm:g.activeCombos().reduce(function(m,c){return m*c.mult;},1)};
 E.hp=Math.round(E.hp*HPX);E.atk=Math.max(1,Math.round(E.atk*ATX));L.ehp=E.hp;L.hp=L.st.hp;hpNow=L.st.hp;ehpNow=E.hp;var bd=Math.max(floorD(L.st),Math.round(L.st.atk-E.def)),est=Math.max(1,Math.ceil(E.hp/bd));var bs=!!E.boss,lo=bs?8:5,hi=bs?22:11,TT=est<lo?lo:(est>hi?hi+(est-hi)*0.3:est),ff=TT/est;if(Math.abs(ff-1)>0.02){E.hp=Math.max(1,Math.round(E.hp*ff));E.atk=Math.max(1,Math.round(E.atk*Math.pow(1/ff,0.4)));L.ehp=E.hp;ehpNow=E.hp;est=TT;}L.est=est;L.gap=Math.max(150,Math.min(2200,(3800-est*900)/est));L.next=performance.now()+600;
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
 if(L.ehp>0){var ed=Math.max(1,Math.round(Game.defHit(e.atk,st.def)*(1-L.pas.ward)*(L.slow>0?0.5:1)));if(L.slow>0)L.slow--;if(L.pas.dodge&&g.s.lvl>=10&&L.t%L.pas.dodge===0){ed=0;push({who:'enemy',dodge:true});}else{L.hp-=ed;push({who:'enemy',dmg:ed});}}
 end();}
/* a tapped (or Auto) move fires right away: it jumps the queue */
function cast(id,auto){if(!L||L.done||L.hp<=0)return false;var k=sk(id);if(!k||!unl(id)||(cds[id]||0)>0)return false;var st=L.st,e;cds[id]=cdMs(k);if(auto)L.au=1;else L.taps=(L.taps||0)+1;
 if(k.kind==='heal'){var h=moveVal(k);L.hp=Math.min(st.hp,L.hp+h);e={who:'hero',skill:k.name,heal:h};}
 else if(k.kind==='buff'){L.buff+=0.25;e={who:'hero',skill:k.name,buff:L.buff};}
 else if(k.kind==='dot'){L.dot=Math.max(L.dot,moveVal(k));var d0=Math.max(floorD(st),Math.round(st.atk*0.6*L.buff-L.e.def));L.ehp-=d0;e={who:'hero',skill:k.name,dmg:d0,dot:L.dot};}
 else{var d=moveVal(k);L.ehp-=d;e={who:'hero',skill:k.name,dmg:d};}
 var mv0=mvs().filter(function(m){return m.id===id;})[0];if(mv0&&mv0.eff==='slow')L.slow=3;if(mv0&&mv0.eff==='drain'&&e.dmg){e.heal=Math.round(e.dmg*0.5);L.hp=Math.min(st.hp,L.hp+e.heal);}
 push(e,true);
 if(L.ehp<=0){for(var i=queue.length-1;i>=0;i--){var q=queue[i];if(q.who==='enemy'){if(q.dmg)L.hp+=q.dmg;queue.splice(i,1);}else if(q.who==='dot'){L.ehp+=q.dmg;queue.splice(i,1);}}}
 end();if(!auto){g.s.cfTapped=(g.s.cfTapped||0)+1;}
 var b=document.querySelector('#cfmoves .cfmv[data-id="'+id+'"]');if(b){b.classList.remove('fire');void b.offsetWidth;b.classList.add('fire');}
 try{if(root.sfx)sfx('tap');}catch(x){}return true;}
root.CFCast=function(id){return cast(id,false);};
function finish(){var W=L.win,lv=L;lv.fin=true;root.CFNoInput=(!lv.taps&&!lv.au&&!AUTO);var ob=g.battle;g.battle=function(){g.battle=ob;return{win:W,turns:lv.t,enemy:lv.e,log:[],combos:g.activeCombos().map(function(c){return c.name;}),live:true};};var r;try{r=g.fight();}finally{g.battle=ob;}
 if(r&&!r.enemy)r.enemy=lv.e;queue.res=r;L=null;}
var last=performance.now();
setInterval(function(){var now=performance.now(),dt=Math.min(250,now-last)*spd();last=now;
 Object.keys(cds).forEach(function(id){if(cds[id]>0)cds[id]=Math.max(0,cds[id]-dt);});
 if(!L||L.fin)return;if(root.cfPause)return;
 if(AUTO&&!L.done){L.aw=L.aw||{};L.big.forEach(function(id){if((cds[id]||0)>0||!unl(id)){L.aw[id]=0;return;}var k=sk(id);if(!k)return;if(k.kind==='heal'&&L.hp>L.st.hp*0.7)return;L.aw[id]=(L.aw[id]||0)+dt;if(L.aw[id]<AUTOLAG)return;L.aw[id]=0;cast(id,true);});}
 if(strike||queue.length)return;
 if(L.done){finish();return;}
 if(now<L.next)return;turn();L.next=now+L.gap/spd();},50);
/* ---------- big move buttons + Auto toggle ---------- */
function ui(){var app=$('app');if(!app)return null;var el=$('cfmoves');if(!el){el=document.createElement('div');el.id='cfmoves';app.appendChild(el);}return el;}
var sig='';
function paint(){var el=ui();if(!el)return;var on=typeof tab!=='undefined'&&tab==='battle'&&g.s.picked&&!document.querySelector('#cfloss.on,#cfpath.on,#cfboss.on');el.style.display=on?'flex':'none';if(!on)return;
 var M=mvs(),col=(CFMOVES[cls()]||{}).color||'#ffd65a',s=g.s.hero+cls()+M.map(function(m){return m.id+m.name+(unl(m.id)?1:0);}).join()+(root.CFEs&&CFEs()?'e':'n')+AUTO;
 if(s!==sig){sig=s;el.innerHTML=M.map(function(m){var k=sk(m.id)||{},u=unl(m.id);return '<button type=button class="cfmv'+(u?'':' lock')+'" data-id="'+m.id+'" style="--c:'+col+'"><span class=rg><span class=ic>'+(u?(root.CFIcon?CFIcon(m.ico,34):''):'&#128274;')+'</span></span><b>'+(u?T(m.name):T('Lv')+' '+Math.ceil(((k.unlock||3)-1)/2))+'</b><small></small><i class=tap>'+T('TAP!')+'</i></button>';}).join('')+'<button type=button id=cfauto class="'+(AUTO?'on':'')+(g.s.cfFlash&&!g.s.cfAutoSeen?' flash':'')+'">'+T('Auto')+'<br><s>'+(AUTO?T('ON'):T('OFF'))+'</s></button>';
  [].forEach.call(el.querySelectorAll('.cfmv'),function(b){var h=function(ev){ev.preventDefault();ev.stopPropagation();if(!cast(b.dataset.id,false)){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');}};b.addEventListener('pointerdown',h);});
  $('cfauto').onclick=function(ev){ev.stopPropagation();AUTO=!AUTO;try{localStorage.setItem('cf_auto',AUTO?'1':'0');g.s.cfAutoSeen=1;this.classList.remove('flash');}catch(x){}sig='';paint();};}
 var first=!(g.s.cfTapped>0)&&!AUTO;
 [].forEach.call(el.querySelectorAll('.cfmv[data-id]'),function(b,i){var id=b.dataset.id,k=sk(id);if(!k||!unl(id))return;var p=1-((cds[id]||0)/cdMs(k));b.style.setProperty('--p',Math.max(0,Math.min(1,p)).toFixed(3));var rdy=p>=1&&!!L&&!L.done;b.classList.toggle('rdy',rdy);b.classList.toggle('hint',first&&rdy&&i===0);var v=L?moveVal(k):0;b.querySelector('small').textContent=v?(k.kind==='heal'?'+'+v:String(v)):'';});}
setInterval(function(){try{paint();}catch(e){}},100);
root.CFLive={reset:function(){L=null;try{queue.length=0;queue.res=null;curE=null;strike=null;}catch(e){}},state:function(){return L;},auto:function(v){if(v!=null){AUTO=!!v;sig='';}return AUTO;},cds:function(){return cds;}};
})(window);


/* ===== Crest Fusion 2.7.1: signature moves per hero, hero collection, guide, gear, rule fixes ===== */
(function(root){
if(!root.g||!root.Game||!root.CFMOVES)return;
var $=function(i){return document.getElementById(i);},M=root.CFMOVES,P=Game.prototype;
function es(){return !!(root.CFEs&&CFEs());}
var ES2={'Heroes':'Héroes','Hero collection':'Colección de héroes','Locked':'Bloqueado','Active':'Activo','Switch':'Cambiar','Close':'Cerrar','NEW HERO!':'¡NUEVO HÉROE!','Switch now':'Cambiar ahora','Later':'Luego','Next hero: {0}':'Próximo héroe: {0}','Beat the Chapter {0} boss':'Vence al jefe del Capítulo {0}','Beat the Chapter 3 boss again (win #{0})':'Vence otra vez al jefe del Capítulo 3 (victoria #{0})','Gear drop!':'¡Equipo nuevo!','Hero Gear':'Equipo del héroe','Upgrade':'Mejorar','ATK':'ATQ','HP':'VIDA','DEF':'DEF','empty':'vacío','Weapon':'Arma','Armor':'Armadura','Charm':'Amuleto','How to play':'Cómo jugar','Got it':'Entendido','Next':'Siguiente','Back':'Atrás',
'Tap your moves':'Toca tus movimientos','Tap a big move button when its ring is full. Your hero keeps attacking on its own.':'Toca un botón grande cuando su anillo esté lleno. Tu héroe sigue atacando solo.',
'Auto and speed':'Auto y velocidad','Turn Auto on to cast for you. Use the speed button for 2x or 3x. Both are free.':'Activa Auto para que lance por ti. Usa el botón de velocidad para 2x o 3x. Ambos son gratis.',
'Upgrade with gold':'Mejora con oro','Tap the gold bar to power up a move or your gear. Numbers turn green: 38 → 42.':'Toca la barra dorada para mejorar un movimiento o tu equipo. Los números se vuelven verdes: 38 → 42.',
'Beat bosses for heroes':'Vence jefes para ganar héroes','Every boss win unlocks the next hero. Open Heroes to switch any time. Each hero keeps its own level.':'Cada jefe vencido desbloquea al siguiente héroe. Abre Héroes para cambiar cuando quieras. Cada héroe conserva su nivel.',
'Pets and shards':'Mascotas y fragmentos','Pets fight beside you. Fusion shards from bosses power up your crest in Fusion.':'Las mascotas luchan a tu lado. Los fragmentos de fusión de los jefes mejoran tu blasón en Fusión.',
'Away rewards':'Recompensas ausente','Come back later and collect the gold you earned while away. No timers to pay past.':'Vuelve más tarde y recoge el oro ganado mientras no estabas. Sin temporizadores que pagar.',
'Tap your moves, or switch on Auto.':'Toca tus movimientos o activa Auto.','Tap your moves or turn on Auto':'Toca tus movimientos o activa Auto'};
function T(s){var a=arguments,o=(es()&&ES2[s]);if(!o){if(root.CFT&&a.length>1)return CFT.apply(null,a);o=root.CFT?CFT(s):s;}return o.replace(/\{(\d)\}/g,function(_,i){return a[+i+1]==null?'':a[+i+1];});}
/* ---------- rule fixes: no currency packs, no starter offers, no pass/monthly/gem outfits, no bought heroes ---------- */
var OKSHOP=/^(outfit_|petskin_|noads|remove|supporter)/;
try{(Game.UNLOCKS||[]).forEach(function(u){if(u.shop){u.shop=u.shop.filter(function(k){return OKSHOP.test(k);});if(!u.shop.length)delete u.shop;}if(/gem packs|Starter offer|Monthly Pass|Piggy|Supply Pack/i.test(u.text||''))u.text=(u.title||'')+'.';});}catch(e){}
try{if(Game.OFFERS)Object.keys(Game.OFFERS).forEach(function(k){delete Game.OFFERS[k];});if(Game.MILESTONE_OFFERS)Game.MILESTONE_OFFERS.length=0;if(Game.V1_PRODUCTS)Game.V1_PRODUCTS.length=0;}catch(e){}
try{for(var oi=Game.OUTFITS.length-1;oi>=0;oi--){var os=Game.OUTFITS[oi].src;if(os==='pass'||os==='monthly')Game.OUTFITS.splice(oi,1);}}catch(e){}
/* ---------- the 10 heroes, signature moves ---------- */
var HM={
 minotaur:{c:'#ffb45a',m:[['blade0','Horn Charge','axe','charge','Cleave','Lowers its horns and rams the front foe'],['blade2','Earthquake Stomp','spin','quake','Whirlwind','Shakes the ground under the whole wave']]},
 yeti:{c:'#9fe8ff',m:[['blade0','Ice Smash','axe','icesmash','Cleave','A frozen fist crack'],['blade2','Blizzard','spin','blizzard','Whirlwind','Snow storm hits the wave']]},
 kraken:{c:'#8a7bff',m:[['blade0','Tentacle Slam','axe','slam','Cleave','A tentacle crashes down'],['blade2','Ink Cloud','spin','ink','Whirlwind','Hits the wave and slows their attacks',1]]},
 griffin:{c:'#ffd65a',m:[['ranger0','Talon Dive','arrow','dive','Twin Shot','Swoops from the sky'],['ranger1','Feather Storm','poison','feathers','Poison Arrow','Barbed feathers poison the foe']]},
 manticore:{c:'#9dff6a',m:[['ranger1','Venom Tail','poison','venom','Poison Arrow','Tail sting, poison over time'],['ranger0','Spike Volley','arrow','spikes','Twin Shot','Fires a fan of spikes']]},
 kitsune:{c:'#ff9a3a',m:[['mage0','Foxfire','fire','foxfire','Fireball','Orbs of fox-fire'],['mage2','Nine-Tail Burst','bolt','ninetail','Chain Lightning','Nine tails of flame hit the wave']]},
 chupacabra:{c:'#c46bff',m:[['mage0','Shadow Pounce','fire','pounce','Fireball','Leaps from the dark'],['mage2','Drain Bite','bolt','drain','Chain Lightning','Heals you for half the damage',2]]},
 thunderbird:{c:'#7ad7ff',m:[['mage0','Thunder Dive','bolt','tdive','Fireball','A bolt-wrapped dive'],['mage2','Storm Call','bolt','storm','Chain Lightning','Calls lightning on every foe']]},
 dryad:{c:'#7dff9a',m:[['cleric0','Thorn Lash','holy','thorn','Smite','Living vines whip the foe'],['cleric1','Bloom Heal','heal','bloom','Heal','Blossoms restore your HP']]},
 phoenix:{c:'#ff7a3a',m:[['cleric0','Flame Dive','fire','fdive','Smite','A blazing dive'],['cleric1','Rebirth','heal','rebirth','Heal','Rises in golden fire and heals']]}};
var ESN={'Horn Charge':'Embestida Cornuda','Earthquake Stomp':'Pisotón Sísmico','Ice Smash':'Golpe Helado','Blizzard':'Ventisca','Tentacle Slam':'Latigazo de Tentáculo','Ink Cloud':'Nube de Tinta','Talon Dive':'Picada de Garras','Feather Storm':'Tormenta de Plumas','Venom Tail':'Cola Venenosa','Spike Volley':'Lluvia de Púas','Foxfire':'Fuego Zorro','Nine-Tail Burst':'Explosión de Nueve Colas','Shadow Pounce':'Salto Sombrío','Drain Bite':'Mordida Vampírica','Thunder Dive':'Picada de Trueno','Storm Call':'Llamada de Tormenta','Thorn Lash':'Látigo de Espinas','Bloom Heal':'Sanación Floral','Flame Dive':'Picada de Fuego','Rebirth':'Renacer'};
Object.keys(ESN).forEach(function(k){ES2[k]=ESN[k];});
var BASEFX={blade0:'cleave',blade2:'whirl',ranger0:'twin',ranger1:'poison',mage0:'fire',mage2:'bolt',cleric0:'smite',cleric1:'heal'};
var curHero='';
function applyHero(){var id=g.s&&g.s.hero;if(!id||id===curHero||!HM[id])return;curHero=id;var cls=Game.MYTHIC[id].cls,h=HM[id];M[cls].color=h.c;M[cls].m=h.m.map(function(x){return{id:x[0],name:x[1],ico:x[2],v:x[3],skill:x[4],tip:x[5],fx:BASEFX[x[0]],eff:x[6]===1?'slow':x[6]===2?'drain':''};});if(root.CFLive&&CFLive.reset)CFLive.reset(true);}
function hm(){var id=g.s.hero,cls=Game.MYTHIC[id]&&Game.MYTHIC[id].cls;return (M[cls||'blade']||M.blade).m;}
/* extra icons */
var oIc=root.CFIcon;
/* ---------- hero collection ---------- */
var ORDER=['minotaur','griffin','dryad','kitsune','yeti','manticore','kraken','chupacabra','thunderbird','phoenix'];
  function lockedList(){var r=g.s.roster||{};return ORDER.filter(function(i){return !r[i];});}
Object.keys(Game.MYTHIC).forEach(function(k){delete Game.MYTHIC[k].unlock;});
function ensure(){var s=g.s;s.roster=s.roster||{};if(s.cfBoss==null){s.cfBoss=Math.min(6,Math.floor(((s.stage||1)-1)/10));for(var i=0;i<s.cfBoss;i++){var q=lockedList()[0];if(q)g.earnHero(q);}}if(s.hero&&s.roster[s.hero]){s.roster[s.hero].lvl=s.lvl;s.roster[s.hero].xp=s.xp;}}
function unlockText(id){var n=lockedList().indexOf(id)+1;if(n<1)n=1;return n<=3?T('Beat the Chapter {0} boss',n):T('Beat the Chapter 3 boss again (win #{0})',n);}
var oFight=P.fight;P.fight=function(){var r=oFight.apply(this,arguments);try{if(r&&r.win&&r.enemy&&r.enemy.boss&&!r.bonus_stub){var s=this.s;s.cfBoss=(s.cfBoss||0)+1;var id=lockedList()[0];if(id&&this.earnHero(id)){r.newHero=id;}}}catch(e){}return r;};
function heroName(id){var h=Game.MYTHIC[id];return T(h.name);}
function switchHero(id){var s=g.s;if(!s.roster||!s.roster[id]||id===s.hero)return false;ensure();var cur=s.hero;if(cur&&s.roster[cur]){s.roster[cur].lvl=s.lvl;s.roster[cur].xp=s.xp||0;}
 if(!g.setLead(id))return false;s.lvl=s.roster[id].lvl||1;s.xp=s.roster[id].xp||0;try{save();}catch(e){}curHero='';applyHero();try{ui();}catch(e){}return true;}
root.CFSwitchHero=switchHero;
function heroesUI(){var app=$('app'),el=$('cfheroes');if(!el){el=document.createElement('div');el.id='cfheroes';app.appendChild(el);}ensure();
 var ids=Object.keys(Game.MYTHIC),own=ids.filter(function(k){return g.s.roster[k];}).length;
 var cards=ids.map(function(id){var h=Game.MYTHIC[id],r=g.s.roster[id],act=g.s.hero===id,mv=HM[id].m.map(function(x){return T(x[1]);}).join(' · ');
  var lv=r?(act?g.s.lvl:r.lvl||1):0;
  return '<div class="hc'+(r?'':' lk')+(act?' act':'')+'" data-id="'+id+'" style="--c:'+HM[id].c+'"><img src="assets/hero_m_'+id+'.png" alt=""><b>'+(r?heroName(id):'???')+'</b>'+(r?'<span class=lv>Lv '+lv+'</span><small>'+T(h.role)+'</small><small class=mv>'+mv+'</small>'+(act?'<i class=on>'+T('Active')+'</i>':'<button type=button class=sw>'+T('Switch')+'</button>'):'<small class=lkt>'+unlockText(id)+'</small>')+'</div>';}).join('');
 el.innerHTML='<div class=hd><b>'+T('Hero collection')+'</b><span>'+own+' / '+ids.length+'</span><button type=button id=cfhx>'+T('Close')+'</button></div><div class=gr>'+cards+'</div>';
 el.style.display='block';$('cfhx').onclick=function(){el.style.display='none';};
 [].forEach.call(el.querySelectorAll('.sw'),function(b){b.onclick=function(){if(switchHero(b.parentNode.dataset.id)){heroesUI();}};});}
root.CFHeroes=heroesUI;
function nextHero(){return lockedList()[0]||null;}
function bar(){var app=$('app');if(!app)return;var b=$('cfhb');if(!b){b=document.createElement('button');b.id='cfhb';b.type='button';b.onclick=function(e){e.stopPropagation();heroesUI();};app.appendChild(b);var n=document.createElement('div');n.id='cfnh';app.appendChild(n);}
 var home=typeof tab!=='undefined'&&tab==='battle'&&g.s.picked&&!document.body.classList.contains('cfov'),nx=nextHero();b.style.display=home?'block':'none';ensure();var own=Object.keys(g.s.roster||{}).length;b.textContent=T('Heroes')+' '+own+'/10';
 var nn=$('cfnh');nn.style.display=(home&&nx)?'block':'none';if(nx)nn.textContent=T('Next hero: {0}',heroName(nx))+' · '+unlockText(nx);}
function reveal(id){root.cfPause=true;var app=$('app'),el=$('cfreveal');if(!el){el=document.createElement('div');el.id='cfreveal';app.appendChild(el);}var h=Game.MYTHIC[id];
 el.innerHTML='<div class=bx style="--c:'+HM[id].c+'"><div class=nh>'+T('NEW HERO!')+'</div><img src="assets/hero_m_'+id+'.png" alt=""><b>'+heroName(id)+'</b><small>'+T(h.role)+'</small><small class=mv>'+HM[id].m.map(function(x){return T(x[1]);}).join(' · ')+'</small><div class=bt><button type=button id=cfrs>'+T('Switch now')+'</button><button type=button id=cfrl>'+T('Later')+'</button></div></div>';
 el.style.display='flex';try{if(root.sfx)sfx('level');if(root.confetti)confetti(195,300,60);}catch(e){}
 $('cfrl').onclick=function(){el.style.display='none';root.cfPause=false;};$('cfrs').onclick=function(){el.style.display='none';root.cfPause=false;switchHero(id);};}
/* ---------- gear ---------- */
var SLI={weapon:'<path d="M5 19L17 7M14 4l6 6-3 1-4-4zM4 20l3-1-2-2z" fill="#dfe8f5" stroke="#243a5a" stroke-width="1.6"/>',armor:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" fill="#9fb4d8" stroke="#243a5a" stroke-width="1.6"/>',charm:'<circle cx="12" cy="13" r="6" fill="#ffd65a" stroke="#6a4a00" stroke-width="1.6"/><path d="M9 4h6l-1 3h-4z" fill="#c98a2a"/><circle cx="12" cy="13" r="2.4" fill="#ff5a6a"/>'};
function gi(sl,s){return '<svg viewBox="0 0 24 24" width="'+(s||30)+'" height="'+(s||30)+'">'+SLI[sl]+'</svg>';}
function slotName(sl){return T(sl==='weapon'?'Weapon':sl==='armor'?'Armor':'Charm');}
function dropCard(d){var app=$('app'),el=$('cfdrop');if(!el){el=document.createElement('div');el.id='cfdrop';app.appendChild(el);}var rr=g.gearRarity(d.id),nm=es()&&d.es?d.es:d.name;
 el.innerHTML='<div class=ic>'+gi(d.slot,44)+'</div><div><b>'+T('Gear drop!')+'</b><span style="color:'+rr.color+'">'+nm+'</span><small>'+T('ATK')+' +'+d.atk+' · '+T('HP')+' +'+d.hp+' · '+T('DEF')+' +'+d.def+'</small></div>';
 el.style.display='flex';el.classList.remove('in');void el.offsetWidth;el.classList.add('in');try{if(root.sfx)sfx('shimmer');}catch(e){}clearTimeout(el._t);el._t=setTimeout(function(){el.style.display='none';},4200);el.onclick=function(){el.style.display='none';};}
function gearPanel(){try{if(tab!=='hero')return;var p=$('panel');if(!p||p.querySelector('.cfgear'))return;var gs=g.ensure(),h3=[].filter.call(p.querySelectorAll('h3'),function(x){return /^Gear \(/.test(x.textContent);})[0];
 var box=document.createElement('div');box.className='cfgear';var nm=(Game.MYTHIC[g.s.hero]||{}).name||'';
 box.innerHTML='<h3>'+T('Hero Gear')+' · '+T(nm)+'</h3>'+Game.SLOTS.map(function(sl){var id=gs.gear[sl];if(!id)return '<div class="gr0 em">'+gi(sl)+'<span>'+slotName(sl)+': '+T('empty')+'</span></div>';
  var v=g.gearView(id),lv=gs.gearLv[id]||0,m0=1+0.15*lv,m1=1+0.15*(lv+1),r0=Game.rarityAt(lv,Game.GEAR_RARITY_LV),r1=Game.rarityAt(lv+1,Game.GEAR_RARITY_LV),ra=Math.round(v.atk*m0),rb=Math.round(v.atk*m1),ha=Math.round(v.hp*m0),hb=Math.round(v.hp*m1),da=Math.round(v.def*m0),db=Math.round(v.def*m1),cost=g.gearCost(id),aff=g.s.gold>=cost;
  var rn=function(x){return es()&&x.es?x.es:x.name;};
  return '<div class=gr0 style="border-color:'+r0.color+'">'+gi(sl,34)+'<div class=gt><b style="color:'+r0.color+'">'+(es()&&v.es?v.es:v.name)+' +'+lv+'</b><small>'+slotName(sl)+' · '+rn(r0)+(r1!==r0?' → <u style="color:'+r1.color+'">'+rn(r1)+'</u>':'')+'</small><small class=st>'+T('ATK')+' '+ra+' → <em>'+rb+'</em> · '+T('HP')+' '+ha+' → <em>'+hb+'</em> · '+T('DEF')+' '+da+' → <em>'+db+'</em></small></div><button type=button class="up'+(aff?' ok':'')+'" data-id="'+id+'">'+T('Upgrade')+'<br><s>'+cost+'</s></button></div>';}).join('');
 [].forEach.call(box.querySelectorAll('.up'),function(b){b.onclick=function(){if(g.upgradeGear(b.dataset.id)){try{sfx(800);}catch(e){}try{save();}catch(e){}p.querySelector('.cfgear')&&p.querySelector('.cfgear').remove();ui();}else{b.classList.add('no');}};});
 if(h3){var n=h3,rm=[h3];for(var i=0;i<3&&n.nextElementSibling;i++){n=n.nextElementSibling;rm.push(n);}if(n.nextElementSibling&&n.nextElementSibling.tagName==='SMALL')rm.push(n.nextElementSibling);rm.forEach(function(e){e.remove();});h3=null;}
 var first=p.querySelector('h3');p.insertBefore(box,first||p.firstChild);}catch(e){}}
var oUI=root.ui;root.ui=function(){var r=oUI.apply(this,arguments);gearPanel();return r;};
/* ---------- fight end: drops and new heroes ---------- */
var oTF=root.trackFight;root.trackFight=function(r){var x=oTF.apply(this,arguments);try{if(r){if(r.drop)setTimeout(function(){dropCard(r.drop);},500);if(r.newHero)setTimeout(function(){reveal(r.newHero);},r.drop?2200:900);}}catch(e){}return x;};
/* ---------- guide ---------- */
var CARDS=[['Tap your moves','Tap a big move button when its ring is full. Your hero keeps attacking on its own.','tap'],['Auto and speed','Turn Auto on to cast for you. Use the speed button for 2x or 3x. Both are free.','auto'],['Upgrade with gold','Tap the gold bar to power up a move or your gear. Numbers turn green: 38 → 42.','up'],['Beat bosses for heroes','Every boss win unlocks the next hero. Open Heroes to switch any time. Each hero keeps its own level.','hero'],['Pets and shards','Pets fight beside you. Fusion shards from bosses power up your crest in Fusion.','pet'],['Away rewards','Come back later and collect the gold you earned while away. No timers to pay past.','away']];
function art(k){var c=(HM[g.s.hero]||HM.minotaur).c;
 if(k==='tap')return '<div class=ar><span class=rb style="--c:'+c+';--p:1"></span><span class=rb style="--c:'+c+';--p:.55"></span><svg class=fg viewBox="0 0 24 24"><path d="M9 3a2 2 0 014 0v8l3 .5a2.5 2.5 0 012 2.5v3c0 3-2 5-5 5h-3c-2 0-3-1-4-3l-2-4a1.6 1.6 0 012.6-1.7L9 14z" fill="#fff" stroke="#2a1a5e" stroke-width="1.3"/></svg></div>';
 if(k==='auto')return '<div class=ar><span class=pl>Auto<br>ON</span><span class="pl sp">▶▶ 2x</span></div>';
 if(k==='up')return '<div class=ar><span class=gb>Cleave +1<br><i>Damage 38 → <em>42</em></i></span></div>';
 if(k==='hero')return '<div class=ar>'+['yeti','manticore','kraken'].map(function(i,n){return '<img class="gh'+(n?' lk':'')+'" src="assets/hero_m_'+i+'.png" alt="">';}).join('')+'<span class=nw>NEW HERO!</span></div>';
 if(k==='pet')return '<div class=ar><span class=gm></span><span class=gm style="--h:200"></span><span class=gm style="--h:320"></span></div>';
 return '<div class=ar><span class=cn></span><span class=cn></span><span class=cn></span><span class=aw>+120</span></div>';}
function guide(i){i=i||0;var app=$('app'),el=$('cfguide');if(!el){el=document.createElement('div');el.id='cfguide';app.appendChild(el);}root.cfPause=true;
 var c=CARDS[i];el.innerHTML='<div class=bx><div class=hd>'+T('How to play')+' <span>'+(i+1)+'/'+CARDS.length+'</span></div>'+art(c[2])+'<b>'+T(c[0])+'</b><p>'+T(c[1])+'</p><div class=dots>'+CARDS.map(function(_,n){return '<i'+(n===i?' class=on':'')+'></i>';}).join('')+'</div><div class=bt>'+(i?'<button type=button id=cfgb>'+T('Back')+'</button>':'')+'<button type=button id=cfgn>'+(i<CARDS.length-1?T('Next'):T('Got it'))+'</button></div></div>';
 el.style.display='flex';$('cfgn').onclick=function(){if(i<CARDS.length-1)guide(i+1);else{el.style.display='none';root.cfPause=false;}};if($('cfgb'))$('cfgb').onclick=function(){guide(i-1);};}
root.CFGuide=guide;
document.addEventListener('click',function(e){var t=e.target&&e.target.closest&&e.target.closest('#cfhow');if(t){e.preventDefault();e.stopImmediatePropagation();guide(0);}},true);
/* ---------- signature VFX (drawn on the battlefield) ---------- */
var fxs=[];
function frontFoe(){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],f=null,now=performance.now();for(var i=0;i<sw.length;i++){var s=sw[i];if(s.dead||now<s.born+s.delay*1000||s.y<0)continue;if(!f||s.y>f.y)f=s;}return f;}
function foePos(s){var W=root.VW||390,H=root.VH||600,Y=root.YM||function(v){return v;};if(!s)return{x:W*0.62,y:H*0.45};return s.boss?{x:W*0.62,y:Y(s.y)*H-110}:{x:s.x*W+(s.ox||0),y:Y(s.y)*H-60};}
function allFoes(){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],o=[],now=performance.now();for(var i=0;i<sw.length;i++){var s=sw[i];if(!s.dead&&now>=s.born+s.delay*1000&&s.y>0)o.push(foePos(s));}return o;}
function spawn(mv){var h=root.hero||{x:100,y:400},t=foePos(frontFoe());fxs.push({v:mv.v,c:HM[g.s.hero].c,t0:performance.now(),x1:h.x+20,y1:h.y-30,x2:t.x,y2:t.y,all:allFoes(),r:Math.random()});if(fxs.length>8)fxs.shift();try{if(root.addTrauma&&/quake|slam|tdive|storm|fdive|charge/.test(mv.v))addTrauma(0.5);}catch(e){}}
var oAL=root.applyLog;root.applyLog=function(l){oAL.apply(this,arguments);try{if(l&&l.who==='hero'&&l.skill){var mv=hm().filter(function(m){return m.skill===l.skill;})[0];if(mv)spawn(mv);}}catch(e){}};
function rgba(hex,a){var n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+Math.max(0,Math.min(1,a))+')';}
function ring(c,x,y,r,col,a,w,sq){c.strokeStyle=rgba(col,a);c.lineWidth=w||4;c.beginPath();c.ellipse(x,y,r,r*(sq||1),0,0,7);c.stroke();}
function dot(c,x,y,r,col,a){c.fillStyle=rgba(col,a);c.beginPath();c.arc(x,y,r,0,7);c.fill();}
function line(c,x1,y1,x2,y2,col,a,w){c.strokeStyle=rgba(col,a);c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function lerp(a,b,t){return a+(b-a)*t;}
function drawFx(c){var now=performance.now();for(var i=fxs.length-1;i>=0;i--){var f=fxs[i],k=(now-f.t0)/700;if(k>1){fxs.splice(i,1);continue;}var a=1-k,col=f.c,v=f.v,x1=f.x1,y1=f.y1,x2=f.x2,y2=f.y2,q=Math.min(1,k*2.2),hx=lerp(x1,x2,q),hy=lerp(y1,y2,q);c.save();c.globalCompositeOperation='lighter';c.shadowColor=col;c.shadowBlur=14;
 if(v==='charge'){line(c,x1,y1+30,hx,hy+30,col,a,16);if(k>0.35)for(var n=0;n<3;n++)ring(c,x2,y2+34,(k-0.35)*130+n*14,col,a,5,0.3);dot(c,hx,hy+30,16*a,'#ffffff',a);}
 else if(v==='quake'){for(var n=0;n<4;n++)ring(c,x1,y1+44,k*340-n*40,col,a*0.9,6,0.22);f.all.forEach(function(p,j){for(var m=0;m<4;m++)dot(c,p.x+(m-1.5)*14,p.y+36-Math.sin(k*3+m)*24*k,5*a,col,a);});}
 else if(v==='icesmash'){ring(c,x2,y2,k*70,'#ffffff',a,4);for(var n=0;n<8;n++){var an=n*0.785,d=k*80;line(c,x2+Math.cos(an)*d*0.3,y2+Math.sin(an)*d*0.3,x2+Math.cos(an)*d,y2+Math.sin(an)*d,col,a,5);}dot(c,x2,y2,26*a,col,a*0.6);}
 else if(v==='blizzard'){for(var n=0;n<36;n++){var sx=(n*53+f.r*300)%(root.VW||390),sy=((n*97+k*600)%(root.VH||600))*0.8;line(c,sx,sy,sx-10,sy+16,'#ffffff',a*0.9,2.5);}f.all.forEach(function(p){ring(c,p.x,p.y,24+k*30,col,a,3);});}
 else if(v==='slam'){var ar=Math.sin(Math.min(1,k*2.4)*Math.PI/2);c.strokeStyle=rgba(col,a);c.lineWidth=16*a+4;c.lineCap='round';c.beginPath();c.moveTo(x2-70,y2-190);c.quadraticCurveTo(x2-90+60*ar,y2-60,x2,y2+10);c.stroke();ring(c,x2,y2+30,k*90,col,a,6,0.3);}
 else if(v==='ink'){c.globalCompositeOperation='source-over';f.all.concat([{x:x2,y:y2}]).forEach(function(p){var gr=c.createRadialGradient(p.x,p.y,0,p.x,p.y,30+k*60);gr.addColorStop(0,'rgba(20,10,50,'+0.75*a+')');gr.addColorStop(1,'rgba(40,20,90,0)');c.fillStyle=gr;c.beginPath();c.arc(p.x,p.y,30+k*60,0,7);c.fill();});}
 else if(v==='dive'){var sx0=x2-120,sy0=y2-300,px=lerp(sx0,x2,q),py=lerp(sy0,y2,q);line(c,sx0,sy0,px,py,col,a,10);dot(c,px,py,14*a,'#ffffff',a);if(k>0.4)ring(c,x2,y2,(k-0.4)*100,col,a,4);}
 else if(v==='feathers'){for(var n=0;n<9;n++){var d=Math.min(1,k*1.6),ang=(n-4)*0.09,px2=lerp(x1,x2,d)+Math.sin(ang)*d*60,py2=lerp(y1,y2,d)+Math.cos(n)*14*d-Math.sin(d*Math.PI)*34;c.save();c.translate(px2,py2);c.rotate(ang+d*3);c.fillStyle=rgba(n%2?col:'#ffffff',a);c.beginPath();c.ellipse(0,0,10,3.4,0,0,7);c.fill();c.restore();}if(k>0.55)dot(c,x2,y2,20*a,'#9dff6a',a*0.5);}
 else if(v==='venom'){c.strokeStyle=rgba(col,a);c.lineWidth=12*a+3;c.lineCap='round';c.beginPath();c.arc(x2,y2-10,46,-2.4+k*1.4,-0.4+k*1.6);c.stroke();for(var n=0;n<6;n++)dot(c,x2+Math.cos(n)*20,y2+k*50+n*5,4*a,col,a);}
 else if(v==='spikes'){for(var n=0;n<7;n++){var d=Math.min(1,k*1.8),ang=(n-3)*0.12,ex=lerp(x1,x2,d)+Math.sin(ang)*d*70,ey=lerp(y1,y2,d)+Math.cos(n*2)*20*d,hx2=Math.cos(Math.atan2(y2-y1,x2-x1))*16,hy2=Math.sin(Math.atan2(y2-y1,x2-x1))*16;line(c,ex-hx2,ey-hy2,ex+hx2,ey+hy2,col,a,5);dot(c,ex+hx2,ey+hy2,3.5,'#ffffff',a);}}
 else if(v==='foxfire'){for(var n=0;n<3;n++){var d=Math.max(0,Math.min(1,k*1.7-n*0.18)),ox=Math.sin(d*6+n*2)*26;dot(c,lerp(x1,x2,d)+ox,lerp(y1,y2,d)-Math.sin(d*Math.PI)*36,11*(1-d*0.3),n%2?'#7ad7ff':col,a);dot(c,lerp(x1,x2,d)+ox,lerp(y1,y2,d)-Math.sin(d*Math.PI)*36,5,'#ffffff',a);}if(k>0.6)ring(c,x2,y2,(k-0.6)*90,col,a,4);}
 else if(v==='ninetail'){for(var n=0;n<9;n++){var d=Math.min(1,k*1.5),ang=(n-4)*0.2,tx=f.all.length?f.all[n%f.all.length].x:x2,ty=f.all.length?f.all[n%f.all.length].y:y2;dot(c,lerp(x1,tx,d)+Math.sin(ang*4+k*8)*8,lerp(y1,ty,d)+Math.cos(ang*4+k*6)*8-Math.sin(d*Math.PI)*30,9*(1-d*0.3),n%3?col:'#ffe08a',a);}f.all.forEach(function(p){if(k>0.6)ring(c,p.x,p.y,(k-0.6)*60,col,a,3);});}
 else if(v==='pounce'){var q2=Math.min(1,k*2.4);line(c,x2-50,y2-50,x2+50,y2+50,col,q2<1?q2:a,10);line(c,x2+50,y2-50,x2-50,y2+50,'#ffffff',q2<1?q2:a,5);dot(c,x2,y2,34*a,col,a*0.5);}
 else if(v==='drain'){for(var n=0;n<10;n++){var d=Math.max(0,Math.min(1,k*1.5-n*0.04));dot(c,lerp(x2,x1,d)+Math.sin(n*3+d*8)*10,lerp(y2,y1,d)-Math.sin(d*Math.PI)*26,5-n*0.2,'#ff3a5a',a);}ring(c,x2,y2,k*50,col,a,4);}
 else if(v==='tdive'){var bx=x2+(f.r-0.5)*40;line(c,bx-30,0,bx,y2,'#ffffff',a,8);line(c,bx-30,0,bx,y2,col,a,16);ring(c,x2,y2+20,k*90,col,a,5,0.4);dot(c,x2,y2,30*a,'#ffffff',a*0.6);}
 else if(v==='storm'){f.all.concat(f.all.length?[]:[{x:x2,y:y2}]).forEach(function(p,j){var bx=p.x+(j%2?8:-8);line(c,bx-24,0,bx,p.y,'#ffffff',a*(1-j*0.05),5);line(c,bx-24,0,bx,p.y,col,a,11);dot(c,p.x,p.y,20*a,col,a*0.6);});}
 else if(v==='thorn'){for(var n=0;n<4;n++){c.strokeStyle=rgba(col,a);c.lineWidth=6*a+2;c.beginPath();c.moveTo(x2-40+n*26,y2+50);c.quadraticCurveTo(x2-20+n*26+Math.sin(k*9+n)*14,y2-10-k*40,x2-34+n*30,y2-40-k*20);c.stroke();dot(c,x2-34+n*30,y2-40-k*20,5,'#d5ffa0',a);}}
 else if(v==='bloom'){for(var n=0;n<14;n++){var py=y1+30-k*110-(n%4)*10,px3=x1-30+(n*17)%70+Math.sin(k*6+n)*8;dot(c,px3,py,5-n%3,n%2?'#ff9ad0':col,a);}ring(c,x1,y1+40,k*90,col,a,4,0.35);}
 else if(v==='fdive'){var sx1=x2+110,sy1=y2-300,px4=lerp(sx1,x2,q),py4=lerp(sy1,y2,q);line(c,sx1,sy1,px4,py4,'#ffcf5a',a,16);line(c,sx1,sy1,px4,py4,col,a,26);dot(c,px4,py4,18*a,'#ffffff',a);if(k>0.4){for(var n=0;n<8;n++)dot(c,x2+Math.cos(n)*(k-0.4)*90,y2+Math.sin(n)*(k-0.4)*70,6*a,col,a);}}
 else if(v==='rebirth'){var hx0=x1-20,hy0=y1+20;line(c,hx0,hy0+50,hx0,hy0-130*q,'#ffe08a',a*0.8,34);ring(c,hx0,hy0+50,k*120,col,a,6,0.35);for(var n=0;n<2;n++){c.strokeStyle=rgba(col,a);c.lineWidth=7;c.beginPath();c.moveTo(hx0,hy0);c.quadraticCurveTo(hx0+(n?1:-1)*(40+k*60),hy0-60-k*30,hx0+(n?1:-1)*(90+k*40),hy0-20);c.stroke();}}
 c.restore();}}
var oDS=root.drawSwarm;if(oDS)root.drawSwarm=function(cx2,W,H,clock){oDS.apply(this,arguments);try{if(typeof tab==='undefined'||tab==='battle')drawFx(cx2);}catch(e){}};
/* new icons for the move buttons */
var X={snow:'<path d="M12 2v20M3 7l18 10M21 7L3 17" stroke="#dff6ff" stroke-width="2.2" stroke-linecap="round"/>',tent:'<path d="M4 20c6-2 2-8 8-9s4-6 8-7" fill="none" stroke="#b9a8ff" stroke-width="3.4" stroke-linecap="round"/>',feather:'<path d="M4 20C6 10 12 4 21 3c0 8-5 14-14 16z" fill="#ffe08a" stroke="#6a4a00" stroke-width="1.3"/>',skull:'<path d="M12 3a8 8 0 00-8 8v3h3v4h10v-4h3v-3a8 8 0 00-8-8z" fill="#f0e6ff" stroke="#3a1a5a" stroke-width="1.3"/><circle cx="9" cy="12" r="2" fill="#3a1a5a"/><circle cx="15" cy="12" r="2" fill="#3a1a5a"/>',leaf:'<path d="M5 19C4 10 10 4 20 4c0 9-6 15-15 15z" fill="#7dff9a" stroke="#0e4a24" stroke-width="1.3"/>',spike:'<path d="M3 12l18-5-4 5 4 5z" fill="#d6ff8a" stroke="#3a5a00" stroke-width="1.3"/>',fang:'<path d="M5 5h14l-3 8-2 7-2-7-2 7-2-7z" fill="#ffd6e0" stroke="#7a1a3a" stroke-width="1.3"/>'};
var ICX={'Ice Smash':'snow','Blizzard':'snow','Tentacle Slam':'tent','Ink Cloud':'tent','Feather Storm':'feather','Talon Dive':'feather','Venom Tail':'spike','Spike Volley':'spike','Shadow Pounce':'skull','Drain Bite':'fang','Thorn Lash':'leaf','Bloom Heal':'heal'};
Object.keys(HM).forEach(function(id){HM[id].m.forEach(function(x){if(ICX[x[1]]&&X[ICX[x[1]]])x[2]='x_'+ICX[x[1]];});});
root.CFIcon=function(k,s){if(k&&k.indexOf('x_')===0)return '<svg class=mvi width="'+(s||18)+'" height="'+(s||18)+'" viewBox="0 0 24 24" aria-hidden="true">'+X[k.slice(2)]+'</svg>';return oIc(k,s);};
root.CFHeroMoves=HM;
setInterval(function(){try{applyHero();ensure();bar();}catch(e){}},250);
})(window);


/* ===== Crest Fusion 2.7.1: Shop, Deals, purchase adapter, entitlements (one object: g.s.ent, ready to sync) ===== */
(function(root){
var $=function(i){return document.getElementById(i);};
function es(){try{return !!(root.CFEs&&CFEs());}catch(e){return false;}}
var ESS={'Shop':'Tienda','Close':'Cerrar','Deals':'Ofertas','Everything here is optional. Nothing is random. Levels and bosses are never locked behind a purchase.':'Todo aquí es opcional. Nada es aleatorio. Los niveles y jefes nunca se bloquean con una compra.',
'Free daily gift':'Regalo diario gratis','Claim':'Reclamar','Back tomorrow':'Vuelve mañana','Daily Deal':'Oferta del día','Resets Monday':'Se renueva el lunes','Owned':'Tuyo','Limit reached':'Límite alcanzado','Hero\'s Stipend':'Estipendio del héroe','Season Style Pass':'Pase de estilo','Gem Pouches':'Bolsas de gemas','Looks and extras':'Looks y extras','Coming later':'Próximamente','Not for sale yet':'Aún no se vende','Weekly Gold Chest':'Cofre de oro semanal','Weekly Hero Kit':'Kit de héroe semanal','Weekly Style Crate':'Caja de estilo semanal','Moon Ninja Outfit':'Traje Ninja Lunar','Sky Pirate Outfit':'Traje Pirata del Cielo','Raincoat Pet Skin':'Piel Impermeable de mascota','Welcome Pack Plus':'Paquete de bienvenida Plus','Supporter Pack':'Paquete de apoyo','Storm Coast Chapter':'Capítulo Costa Tormenta','Have an unlock code?':'¿Tienes un código de desbloqueo?','Redeem':'Canjear','Restore purchases':'Restaurar compras','Checkout is coming soon':'El pago llegará pronto','Nothing was charged.':'No se cobró nada.','That code is not valid for this item.':'Ese código no es válido para este artículo.','gems':'gemas','gold':'oro','Pack of':'Paquete de','Active':'Activo','Buy':'Comprar','day':'día','days':'días','left':'restantes','Claim all':'Reclamar todo','Delivered!':'¡Entregado!'};
function T(s){return (es()&&ESS[s])||s;}
var CFG={
 freeGemsPerDay:40,
 pouchRef:{gems:100,price:1.99},
 /* Today's Deal: fixed contents, 1 per local day, same for everyone. Index 0 = Monday. */
 daily:{id:'daily_deal',price:0.99,art:'daily',week:[
  {name:'Sunny Pouch',gems:60,gold:2000},{name:'Treat Day',gems:60,treats:10},{name:'Sunny Pouch',gems:60,gold:2000},{name:'Golden Day',gems:60,gold:4000},
  {name:'Sunny Pouch',gems:60,gold:2000},{name:'Treat Day',gems:60,treats:10},{name:'Big Sunday',gems:60,gold:3000,treats:5}]},
 /* Weekly bundles: 1 per week each, reset Monday 00:00 local. */
 weekly:[
  {id:'wk_bundle',name:'Weekly Bundle',price:1.99,gems:130,gold:5000,art:'gold',cmp:1},
  {id:'wk_plus',name:'Weekly Bundle Plus',price:4.99,gems:340,gold:15000,treats:20,art:'kit',cmp:1},
  {id:'wk_look',name:'Look of the Week',price:2.99,gems:60,art:'style',lookRotation:['ghost','crown','ghost','crown']}],
 items:[
  {id:'welcome_plus',name:'Welcome Pack Plus',price:0.99,once:1,art:'welcome',gems:100,cos:['Hero Scarf'],pets:['bandana'],text:'Hero Scarf look, Bandana pet skin and 100 gems. One time.',sec:'looks'},
  {id:'supporter',name:'Supporter Pack',price:7.99,once:1,art:'supporter',cos:['Moon Ninja','Sky Pirate'],pets:['raincoat'],title:'Supporter',text:'Moon Ninja and Sky Pirate outfits, Raincoat pet skin, Supporter badge and title. Bought separately: $11.97.',sec:'looks'},
  {id:'outfit_ninja',name:'Moon Ninja Outfit',price:4.99,once:1,art:'ninja',cos:['Moon Ninja'],text:'A hero look. No stats.',sec:'looks'},
  {id:'outfit_pirate',name:'Sky Pirate Outfit',price:4.99,once:1,art:'pirate',cos:['Sky Pirate'],text:'A hero look. No stats.',sec:'looks'},
  {id:'petskin_raincoat',name:'Raincoat Pet Skin',price:1.99,once:1,art:'rain',pets:['raincoat'],text:'A pet look. No stats.',sec:'looks'},
  {id:'style_pass',name:'Season Style Pass',price:4.99,once:1,art:'pass',cos:['Starlight Regalia'],pets:['starlight'],title:'Stylist',claimAll:1,text:'Starlight Regalia outfit, Starlight pet skin, Stylist title and a Claim-all button for daily quests. Looks and convenience only. No power, no timer.',sec:'pass'},
  {id:'stipend',name:'Hero\'s Stipend',price:2.99,art:'stipend',stipend:{days:30,gems:25,gold:1000},sec:'stipend'},
  {id:'gems_100',name:'Gem Pouch',price:1.99,art:'gems',gems:100,sec:'gems'},
  {id:'gems_275',name:'Gem Pouch',price:4.99,art:'gems',gems:275,sec:'gems'},
  {id:'gems_600',name:'Gem Pouch',price:9.99,art:'gems',gems:600,sec:'gems'},
  {id:'storm_coast',name:'Storm Coast Chapter',price:2.99,art:'storm',soon:1,text:'An optional bonus island with 10 side stages and a boss. Still being built, so it cannot be bought yet.',sec:'soon'}],
 codeSalt:'cf-1',
 codeHashes:{}   /* itemId -> [sha256 hex of salt+CODE]. Filled when Payhip codes exist. */
};
root.CF_SHOP=CFG;
function todayDeal(){var w=(dayNum()+3)%7,d=CFG.daily.week[w];return {id:'daily_deal',price:CFG.daily.price,art:CFG.daily.art,name:d.name,gems:d.gems,gold:d.gold,treats:d.treats};}
function byId(id){if(id==='daily_deal')return todayDeal();var a=CFG.items.concat(CFG.weekly);for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null;}
function usd(p){return '$'+p.toFixed(2);}
function dayNum(){return Game.localDay?Game.localDay():Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);}
function weekIdx(){return Math.floor((dayNum()+3)/7);}  /* 1970-01-01 was a Thursday; weeks start Monday 00:00 local */
function ent(){var s=g.s;var e=s.ent;if(!e||e.v!==1){e=s.ent={v:1,own:{},pets:{},stip:null,daily:{d:-1,bought:0,gift:0},wk:{k:-1,bought:{}},codes:{}};}e.own=e.own||{};e.pets=e.pets||{};e.daily=e.daily||{d:-1,bought:0,gift:0};e.wk=e.wk||{k:-1,bought:{}};e.codes=e.codes||{};
 if(e.daily.d!==dayNum()){e.daily={d:dayNum(),bought:0,gift:0};}
 if(e.wk.k!==weekIdx()){e.wk={k:weekIdx(),bought:{}};}
 return e;}
function hasCos(n){return g.s.cosmetics&&g.s.cosmetics.indexOf(n)>=0;}
function lookOfWeek(){var r=CFG.weekly.filter(function(w){return w.lookRotation;})[0];return r?r.lookRotation[weekIdx()%r.lookRotation.length]:null;}
/* ---- new looks ---- */
var NEWLOOK={'Starlight Regalia':['#6fa8ff','crown']};
try{Object.keys(NEWLOOK).forEach(function(n){if(typeof OUTFIT_LOOK!=='undefined'&&!OUTFIT_LOOK[n])OUTFIT_LOOK[n]=NEWLOOK[n];if(Game.OUTFITS&&!Game.OUTFITS.some(function(o){return o.name===n;}))Game.OUTFITS.push({id:n.toLowerCase().replace(/\W+/g,'_'),name:n,src:'iap'});});}catch(e){}
var PETSK={raincoat:{name:'Raincoat',es:'Impermeable',skin:'sunnyside.crest.petskin_raincoat'},bandana:{name:'Bandana',es:'Pañuelo',skin:'cf.petskin_bandana'},starlight:{name:'Starlight',es:'Estelar',skin:'cf.petskin_starlight'},ghost:{name:'Ghost Sheet',es:'Sábana Fantasma',skin:'cf.petskin_ghost'},crown:{name:'Tiny Crown',es:'Corona Diminuta',skin:'cf.petskin_crown'}};
function petLooks(){try{var L=Game.PET_LOOKS;if(!L)return;['raincoat','bandana','starlight','ghost','crown'].forEach(function(k){if(!L.some(function(x){return x.skin===PETSK[k].skin;}))L.push({lv:1,name:PETSK[k].name,es:PETSK[k].es,skin:PETSK[k].skin});});}catch(e){}}
petLooks();
var P=Game.prototype,oPLO=P.petLookOpen;
P.petLookOpen=function(id,i){var L=Game.PET_LOOKS&&Game.PET_LOOKS[i];if(L&&L.skin){var k=Object.keys(PETSK).filter(function(k){return PETSK[k].skin===L.skin;})[0];return !!(k&&ent().pets[k]);}return oPLO?oPLO.call(this,id,i):false;};
/* restore everything the entitlement object grants (also used by "Restore purchases") */
function applyEnt(){var e=ent(),s=g.s,n=0;try{g.ensure();}catch(x){}
 CFG.items.forEach(function(it){if(!e.own[it.id])return;n++;(it.cos||[]).forEach(function(c){if(s.cosmetics.indexOf(c)<0)s.cosmetics.push(c);});(it.pets||[]).forEach(function(k){e.pets[k]=1;});if(it.title)s.title=s.title||it.title;});
 s.supporter=!!e.own.supporter;if(e.own.supporter)s.title='Supporter';else if(s.title==='Supporter')s.title='';
 return n;}
P.syncStore=function(){applyEnt();return this.s;};
var oCAQ=P.claimAllQuests;P.claimAllQuests=function(){if(ent().own.style_pass){var s=this.ensure(),k=0;if(s.quests&&s.quests.list)for(var i=0;i<s.quests.list.length;i++)if(this.claimQuest(i))k++;return k;}return oCAQ?oCAQ.apply(this,arguments):0;};
/* ---- stipend ---- */
function stip(){var e=ent(),st=e.stip;if(!st)return null;var cfg=byId('stipend').stipend,ent_=Math.min(cfg.days,dayNum()-st.start+1),can=Math.max(0,ent_-st.claimed),left=Math.max(0,cfg.days-st.claimed);return{can:can,claimed:st.claimed,left:left,active:left>0,cfg:cfg};}
/* ---- delivery (all limits live here) ---- */
function give(r){var s=g.s;if(r.gems)s.gems=(s.gems||0)+r.gems;if(r.gold)s.gold=(s.gold||0)+r.gold;if(r.treats){try{g.sx().treats=(g.sx().treats||0)+r.treats;}catch(x){}}(r.cos||[]).forEach(function(c){if(s.cosmetics.indexOf(c)<0)s.cosmetics.push(c);});}
function deliver(id,how){var it=byId(id),e=ent();if(!it||it.soon)return{ok:false,msg:'Not for sale yet'};
 if(id==='daily_deal'){if(e.daily.bought)return{ok:false,msg:'Back tomorrow'};e.daily.bought=1;give(it);}
 else if(it.lookRotation){var k=lookOfWeek();if(e.wk.bought[id])return{ok:false,msg:'Resets Monday'};if(e.pets[k])return{ok:false,msg:'Owned'};e.wk.bought[id]=1;e.pets[k]=1;give({gems:it.gems});}
 else if(CFG.weekly.indexOf(it)>=0){if(e.wk.bought[id])return{ok:false,msg:'Resets Monday'};e.wk.bought[id]=1;give(it);}
 else if(it.stipend){var sp=stip();if(sp&&sp.active)return{ok:false,msg:'Active'};e.stip={start:dayNum(),claimed:0};}
 else if(it.once){if(e.own[id])return{ok:false,msg:'Owned'};e.own[id]=Date.now();give(it);applyEnt();}
 else{give(it);}
 e.log=(e.log||[]).concat([{id:id,t:Date.now(),how:how||'?'}]).slice(-50);try{save();}catch(x){}return{ok:true,msg:'Delivered!'};}
/* free daily gift = the game's own monthly sign-in calendar (never resets on a missed day) */
function monthKey(){var d=new Date();return d.getFullYear()*12+d.getMonth();}
function signState(){try{var sg=g.signin(monthKey()),L=g.live().signin,day=dayNum();return{claimed:sg.last===day,n:sg.n,len:L.length,next:L[sg.n]||null};}catch(e){return null;}}
function claimGift(){var st=signState();if(!st||st.claimed||!st.next)return false;var ok=g.claimSignin(monthKey(),dayNum());try{save();}catch(x){}return ok!==null&&ok!==undefined?true:true;}
function claimStip(){var sp=stip();if(!sp||!sp.can)return false;var e=ent();e.stip.claimed+=sp.can;give({gems:sp.can*sp.cfg.gems,gold:sp.can*sp.cfg.gold});try{save();}catch(x){}return true;}
/* ---- ONE purchase adapter. Portals hide the store. Web builds open "coming soon + unlock code" until a checkout backend is registered. ---- */
var backends={};
var CFPay=root.CFPay={
 mode:function(){try{if(root.CFPortal&&CFPortal.present&&CFPortal.present())return 'portal';}catch(e){}return 'web';},
 storeVisible:function(){return CFPay.mode()!=='portal';},
 register:function(mode,b){backends[mode]=b;},
 buy:function(id){var it=byId(id);if(!it||it.soon)return;var b=backends[CFPay.mode()];if(b&&b.buy)return b.buy(it,function(){return deliver(id,'checkout');});comingSoon(it);},
 redeem:function(code,id){code=String(code||'').trim().toUpperCase();if(!code)return Promise.resolve({ok:false,msg:'That code is not valid for this item.'});
  var list=CFG.codeHashes[id]||[];if(!root.crypto||!crypto.subtle)return Promise.resolve({ok:false,msg:'This browser cannot check codes.'});
  return crypto.subtle.digest('SHA-256',new TextEncoder().encode(CFG.codeSalt+code)).then(function(b){var hex=Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');var e=ent();
   if(list.indexOf(hex)<0||e.codes[hex])return{ok:false,msg:'That code is not valid for this item.'};var r=deliver(id,'code');if(r.ok)e.codes[hex]=Date.now();return r;});}
};
/* ---- UI ---- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function nm(it){return T(it.name);}
function fmt(n){return Game.fmt?Game.fmt(n):String(n);}
function row(o){return '<div class="srow'+(o.cls?' '+o.cls:'')+'"><img src="assets/shop_'+o.art+'.webp" alt="" width=64 height=64><div class=st><b>'+esc(o.title)+'</b><small>'+(o.text||'')+'</small>'+(o.extra||'')+'</div><div class=sb>'+o.btn+'</div></div>';}
function buyBtn(it){return '<button type=button class=sbuy data-buy="'+it.id+'">'+usd(it.price)+'</button>';}
function contents(it){var a=[];if(it.gems)a.push(fmt(it.gems)+' '+T('gems'));if(it.gold)a.push(fmt(it.gold)+' '+T('gold'));if(it.treats)a.push(it.treats+' pet treats');(it.cos||[]).forEach(function(c){a.push(c);});return a.join(' + ');}
function gpd(it){var base=CFG.pouchRef;var mine=it.gems/it.price,ref=base.gems/base.price;return 'About '+(Math.round(mine/ref*10)/10)+'x the gems per dollar of the $'+base.price.toFixed(2)+' Gem Pouch.';}
var shopTab='deals';
function giftText(st){if(!st)return '';var r=st.next;if(!r)return 'This month\'s calendar is complete.';var a=[];if(r.gems)a.push(r.gems+' gems');if(r.gold)a.push(fmt(r.gold)+' gold');if(r.treats)a.push(r.treats+' pet treats');return 'Day '+(st.n+1)+' of '+st.len+': '+a.join(' + ')+'. Missing a day costs nothing.';}
function build(){var e=ent(),h='',sp=stip();
 h+='<div class=shd><b>'+T('Shop')+'</b><button type=button id=cfsx>'+T('Close')+'</button></div><p class=sintro>'+T('Everything here is optional. Nothing is random. Levels and bosses are never locked behind a purchase.')+'</p>';
 h+='<div class=stabs><button type=button data-tab=deals class="'+(shopTab==='deals'?'on':'')+'">'+T('Deals')+'</button><button type=button data-tab=store class="'+(shopTab==='store'?'on':'')+'">'+(es()?'Tienda':'Store')+'</button></div>';
 if(shopTab==='deals'){
  var gs=signState();
  h+='<h3>'+T('Free daily gift')+'</h3>';
  h+=row({art:'daily',title:T('Free daily gift'),text:giftText(gs),btn:(gs&&gs.claimed)?'<em>'+T('Back tomorrow')+'</em>':(gs&&gs.next?'<button type=button class=sfree data-gift=1>'+T('Claim')+'</button>':'<em>-</em>'),cls:'free'});
  var d=todayDeal();
  h+='<h3>'+(es()?'Oferta de hoy':'Today\'s Deal')+'</h3>';
  h+=row({art:d.art,title:d.name+' · '+contents(d),text:'1 per day. '+gpd(d)+' New deal at midnight.',btn:e.daily.bought?'<em>'+T('Back tomorrow')+'</em>':buyBtn(d)});
  h+='<h3>'+(es()?'Paquetes semanales':'Weekly bundles')+'</h3>';
  CFG.weekly.forEach(function(w){var bought=e.wk.bought[w.id];
   if(w.lookRotation){var k=lookOfWeek();if(e.pets[k]&&!bought)return;h+=row({art:w.art,title:nm(w)+': '+PETSK[k].name+' pet skin',text:PETSK[k].name+' pet skin + '+w.gems+' '+T('gems')+'. 1 per week. Hidden when you own the look. New bundles Monday.',btn:bought?'<em>'+T('Resets Monday')+'</em>':buyBtn(w)});return;}
   h+=row({art:w.art,title:nm(w)+' · '+contents(w),text:'1 per week. '+gpd(w)+' New bundles Monday.',btn:bought?'<em>'+T('Resets Monday')+'</em>':buyBtn(w)});});
 } else {
 var st=byId('stipend'),c=st.stipend;
 h+='<h3>'+T('Hero\'s Stipend')+'</h3>';
 var pct=Math.round(c.gems/CFG.freeGemsPerDay*100);
 var stx=c.gems+' '+T('gems')+' + '+fmt(c.gold)+' '+T('gold')+' a day for '+c.days+' days. Free players earn '+CFG.freeGemsPerDay+' gems a day, so this adds about '+pct+'% more gems, not a multiple. It does not renew. Missed days stay claimable.';
 var sb=buyBtn(st);if(sp&&sp.active){sb=sp.can?'<button type=button class=sfree data-stip=1>'+T('Claim')+' '+sp.can+'x</button>':'<em>'+T('Active')+': '+sp.left+' '+T('days')+' '+T('left')+'</em>';}
 h+=row({art:'stipend',title:T(st.name),text:stx,btn:sb});
 h+='<h3>'+T('Looks and extras')+'</h3>';
 CFG.items.filter(function(i){return i.sec==='pass'||i.sec==='looks';}).sort(function(a,b){return (a.sec==='pass'?0:1)-(b.sec==='pass'?0:1);}).forEach(function(it){var own=e.own[it.id];h+=row({art:it.art,title:nm(it),text:it.text,btn:own?'<em>'+T('Owned')+'</em>':buyBtn(it)});});
 h+='<h3>'+T('Gem Pouches')+'</h3><p class=sintro>Flat rate: more gems cost more, nothing else changes. Gems buy looks, the merchant cape and the daily-capped Supply Depot.</p>';
 CFG.items.filter(function(i){return i.sec==='gems';}).forEach(function(it){var days=Math.round(it.gems/CFG.freeGemsPerDay*10)/10;h+=row({art:'gems',title:fmt(it.gems)+' '+T('gems'),text:'About '+days+' days of free gems.',btn:buyBtn(it)});});
 h+='<h3>'+T('Coming later')+'</h3>';
 CFG.items.filter(function(i){return i.soon;}).forEach(function(it){h+=row({art:it.art,title:nm(it),text:it.text,btn:'<em>'+T('Not for sale yet')+'</em>',cls:'soon'});});
 }
 h+='<div class=sfoot><b>'+T('Have an unlock code?')+'</b><small>Codes come with a purchase from our web store (coming soon).</small><div class=scode><select id=cfsci>'+CFG.items.filter(function(i){return !i.soon;}).concat(CFG.weekly,[todayDeal()]).map(function(i){return '<option value="'+i.id+'">'+esc(T(i.name))+(i.gems&&i.sec==='gems'?' '+i.gems:'')+'</option>';}).join('')+'</select><input id=cfscc placeholder="CF-XXXX-XXXX" autocomplete=off><button type=button id=cfscb>'+T('Redeem')+'</button></div><p id=cfsmsg></p><button type=button id=cfsrest>'+T('Restore purchases')+'</button></div>';
 return h;}
function msg(t){var m=$('cfsmsg');if(m)m.textContent=t;}
function open(){if(!CFPay.storeVisible())return;var app=$('app'),el=$('cfshop');if(!el){el=document.createElement('div');el.id='cfshop';app.appendChild(el);}root.cfPause=true;
 el.innerHTML=build();el.style.display='block';el.scrollTop=0;
 Array.prototype.forEach.call(el.querySelectorAll('[data-tab]'),function(b){b.onclick=function(){shopTab=b.getAttribute('data-tab');var y=0;open();el.scrollTop=0;};});
 $('cfsx').onclick=function(){el.style.display='none';root.cfPause=false;};
 Array.prototype.forEach.call(el.querySelectorAll('[data-buy]'),function(b){b.onclick=function(){CFPay.buy(b.getAttribute('data-buy'));};});
 Array.prototype.forEach.call(el.querySelectorAll('[data-gift]'),function(b){b.onclick=function(){if(claimGift()){try{sfx('buy');}catch(x){}}refresh();};});
 Array.prototype.forEach.call(el.querySelectorAll('[data-stip]'),function(b){b.onclick=function(){if(claimStip())try{sfx('buy');}catch(x){}refresh();};});
 $('cfscb').onclick=function(){CFPay.redeem($('cfscc').value,$('cfsci').value).then(function(r){if(r.ok){refresh();msg(T('Delivered!'));}else msg(T(r.msg));});};
 $('cfsrest').onclick=function(){var n=applyEnt();try{save();}catch(x){}msg('Checked this save: '+n+' purchase'+(n===1?'':'s')+' restored. Restoring on other devices arrives with player accounts.');};}
function refresh(){var el=$('cfshop');if(!el||el.style.display==='none')return;var y=el.scrollTop;open();el.scrollTop=y;}
function comingSoon(it){var app=$('app'),el=$('cfpay');if(!el){el=document.createElement('div');el.id='cfpay';app.appendChild(el);}
 el.innerHTML='<div class=pbx><img src="assets/shop_'+it.art+'.webp" alt="" width=72 height=72><b>'+esc(nm(it))+' · '+usd(it.price)+'</b><p>'+T('Checkout is coming soon')+'. '+T('Nothing was charged.')+'</p><small>Bought a code? Enter it here.</small><input id=cfpc placeholder="CF-XXXX-XXXX" autocomplete=off><p id=cfpm></p><div class=bt><button type=button id=cfpr>'+T('Redeem')+'</button><button type=button id=cfpx>'+T('Close')+'</button></div></div>';
 el.style.display='flex';$('cfpx').onclick=function(){el.style.display='none';};
 $('cfpr').onclick=function(){CFPay.redeem($('cfpc').value,it.id).then(function(r){if(r.ok){el.style.display='none';refresh();msg(T('Delivered!'));}else $('cfpm').textContent=T(r.msg);});};}
root.CFShop={open:open,deliver:deliver,ent:ent,stip:stip,claimGift:claimGift,claimStip:claimStip,byId:byId,weekIdx:weekIdx,dayNum:dayNum,lookOfWeek:lookOfWeek,todayDeal:todayDeal,signState:signState,applyEnt:applyEnt};
/* Shop button on Home (opens the store; nothing else ever opens it) */
function bar(){var app=$('app');if(!app)return;var b=$('cfsb');if(!CFPay.storeVisible()){if(b)b.style.display='none';return;}
 if(!b){b=document.createElement('button');b.id='cfsb';b.type='button';b.onclick=function(ev){ev.stopPropagation();open();};app.appendChild(b);}
 var home=typeof tab!=='undefined'&&tab==='battle'&&g.s.picked&&!document.body.classList.contains('cfov')&&!root.cfPause;b.style.display=home?'block':'none';
 var gs=signState(),sp=stip(),dot=(gs&&!gs.claimed&&gs.next)||(sp&&sp.can);b.textContent=T('Shop')+(dot?' •':'');}
setInterval(function(){try{petLooks();bar();if(g&&g.s&&g.s.picked&&!root.__cfEntInit){root.__cfEntInit=1;applyEnt();}}catch(e){}},400);
})(window);
