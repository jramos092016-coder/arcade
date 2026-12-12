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
 if(best){o=o.filter(function(x){return x.k!=='upgrade';});o.push({k:'upgrade',text:'Upgrade '+best.m.name,have:Math.min(g.s.gold,best.c),need:best.c,move:best.m});}return o;};
var oQU=g.quickUpgrade;g.quickUpgrade=function(){var n=0,guard=0,eq=g.s.equipped||[];var ids=moves().map(function(m){return m.id;}).filter(function(id){return eq.indexOf(id)>=0;});
 while(ids.length&&guard++<200){ids.sort(function(a,b){return skLv(a)-skLv(b);});if(!g.upgradeSkill(ids[0]))break;n++;}return n||(oQU?oQU.apply(this,arguments):0);};
root.CFRibIcon=function(){var up=g.nextGoals().filter(function(x){return x.k==='upgrade';})[0];var m=up&&up.move||moves()[0];return CFIcon(m.ico,24);};
/* ---------- stage bookkeeping ---------- */
var hold=null,intro=0,lossAt={},bossShown=0;
root.CFStage=function(){if(hold&&hold.stage)return hold.stage;if(root.curE&&curE.stage)return curE.stage;return g.s.stage||1;};
root.CFFoeFrac=function(){if(hold&&hold.win)return 0;if(!root.curE)return null;return Math.max(0,Math.min(1,root.eHP==null?1:eHP));};
function bits(st){var ch=Math.floor((st-1)/10)+1,n=((st-1)%10)+1;return{ch:ch,n:n,boss:n===10,wave:n===10?8:Math.min(30,10+(n-1)*2)};}
function region(st){var R=Game.REGIONS||[];return R[Math.min(R.length-1,Math.floor((st-1)/10))]||{name:'Moonlit Wilds',boss:'Slime King'};}
root.CFGoalLabel=function(b){var B=bits(CFStage());return 'Chapter '+B.ch+' ('+B.n+'/10) · '+(B.boss?'Boss':'Defeat '+B.wave);};
function foeLv(st){return Math.max(1,Math.round(st*0.9));}
root.CFL=function(w){if(w==='h')return heroName().toUpperCase()+'  ';return (root.curE&&curE.boss)||bits(CFStage()).boss?'BOSS  ':'WAVE  ';};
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
function banner(st){if(!g.s.picked)return;var B=bits(st),el=layer('cfbanner');
 el.innerHTML='<div class=cfbk><small>Chapter '+B.ch+' · '+E(region(st).name)+'</small><b>Stage '+B.n+'</b><em>'+(B.boss?'Defeat the boss: '+E(region(st).boss):'Defeat '+B.wave+' foes')+'</em><div class=cffoes>'+(B.boss?bossArt(st,0.5):foesFor(st).map(function(m){return foeIcon(m);}).join(''))+'</div></div>';
 showEl(el);clearTimeout(el._h);el._h=setTimeout(function(){hide('cfbanner');},1700);}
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
 el.innerHTML='<div class=cfpbox><button class=mx aria-label=Close>&times;</button><small>Chapter '+B.ch+'</small><h2>'+E(region(st).name)+'</h2><p>10 stages. Stage 10 is the boss: <b>'+E(region(st).boss)+'</b></p>'+pathSvg(st,anim)+'<div class=cfpnext>Next: Stage '+B.n+' · '+(B.boss?'Boss fight':'Defeat '+B.wave+' foes')+'</div></div>';
 [].forEach.call(el.querySelectorAll('.nd'),function(n,i){n.style.cursor='pointer';n.addEventListener('click',function(e){e.stopPropagation();nodeCard(i);});});if(!anim&&!auto)nodeCard(B.n-1);showEl(el);el.querySelector('.mx').onclick=function(e){e.stopPropagation();hide('cfpath');};if(!auto)el.onclick=function(e){if(e.target===el)hide('cfpath');};else el.onclick=function(){hide('cfpath');};
 if(anim){var me=el.querySelector('.cfme');setTimeout(function(){if(me)me.setAttribute('transform','translate('+me.dataset.tx+' '+me.dataset.ty+')');},250);}}
root.CFOpenPath=function(){openPath(g.s.stage,false,false);};
function nodeCard(i){var cur=g.s.stage,B=bits(cur),st=(B.ch-1)*10+i+1,b2=bits(st),el=$('cfpath');if(!el)return;var old=el.querySelector('.cfnode');if(old)old.remove();
 var state=st<cur?'Cleared':st===cur?'':'Locked';var d=document.createElement('div');d.className='cfnode';
 d.innerHTML='<b>Stage '+b2.n+(b2.boss?' · BOSS':'')+'</b><div class=cffoes>'+(b2.boss?bossArt(st,0.45):foesFor(st).map(function(m){return foeIcon(m,0.5);}).join(''))+'</div><small>'+(b2.boss?E(region(st).boss)+' + 7 minions':b2.wave+' foes')+' · Lv '+foeLv(st)+'</small>'+(state?'<em>'+state+'</em>':'<button class=btn id=cfchal>Challenge</button>');
 el.querySelector('.cfpbox').appendChild(d);var cb=$('cfchal');if(cb)cb.onclick=function(e){e.stopPropagation();hide('cfpath');tab='battle';ui();};}
/* stage clear */
function stars(){var h=root.hHP==null?1:hHP;return h>=0.6?3:h>=0.3?2:1;}
function showClear(st,r){hide('cfbanner',0);var el=layer('cfclear'),s=stars(),B=bits(st);var star=function(on,i){return '<svg class="st'+(on?' on':'')+'" style="animation-delay:'+(150+i*180)+'ms" viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.4 4.7 1.7 7.2L12 17.8 5.7 21.5l1.7-7.2L2 9.6 9 9z"/></svg>';};
 var rw=['<span>'+(root.IC?IC.coin:'')+' +'+Game.fmt(r.enemy.gold||0)+'</span>'];if(r.gems)rw.push('<span>'+(root.IC?IC.gem:'')+' +'+r.gems+'</span>');if((g.s.crestBoard||[]).length<16)rw.push('<span><img src="pa/icon/crest_1.webp" alt=""> +1 crest</span>');if(r.levelUps)rw.push('<span>Level up!</span>');
 el.innerHTML='<div class=cfcbox><small>Stage '+B.n+'/10'+(B.boss?' · Boss down':'')+'</small><b>'+(B.boss?'CHAPTER CLEAR!':'STAGE CLEAR!')+'</b><div class=stars>'+star(s>=1,0)+star(s>=2,1)+star(s>=3,2)+'</div><div class=rw>'+rw.join('')+'</div></div>';
 showEl(el);sfx('level');}
/* boss intro */
function showBoss(st){var el=layer('cfboss'),R=region(st);el.innerHTML='<div class=cfbbox><em>BOSS</em><div class=port>'+bossArt(st,1.1)+'</div><b>'+E(R.boss)+'</b><small>Stage 10 · Chapter '+bits(st).ch+'</small></div>';showEl(el);sfx('boss');setTimeout(function(){hide('cfboss');},2300);}
/* loss */
function showLoss(r){var el=layer('cfloss'),up=g.nextGoals().filter(function(x){return x.k==='upgrade';})[0],mv=up&&up.move||moves()[0],st=(r.enemy&&r.enemy.stage)||g.s.stage;
 var gap=up?Math.max(0,up.need-g.s.gold):0,crest=(g.s.crestBoard||[]).length;
 el.innerHTML='<div class=cflbox><b>Too strong!</b><p>'+(r.enemy&&r.enemy.boss?E(region(st).boss)+' beat your '+E(heroName())+'.':'This wave beat your '+E(heroName())+'.')+' Upgrade <span class=nm>'+CFIcon(mv.ico,16)+E(mv.name)+'</span> or fuse crests, then it retries on its own.</p>'+(up?'<small>'+(gap?'Need '+Game.fmt(gap)+' more gold for the next '+E(mv.name)+' level.':'You can afford a '+E(mv.name)+' upgrade now!')+'</small>':'')+'<div class=row><button class=btn id=cflup>Upgrade '+E(mv.name)+'</button><button class=btn id=cflfu>Fuse crests'+(crest>1?' ('+crest+')':'')+'</button></div></div>';
 showEl(el);$('cflup').onclick=function(){hide('cfloss');if(up&&g.s.gold>=up.need){g.quickUpgrade();sfx('buy');tab='battle';}else tab='skills';ui();save&&save();};
 $('cflfu').onclick=function(){hide('cfloss');tab='fusion';ui();};el.onclick=function(e){if(e.target===el)hide('cfloss');};
 clearTimeout(el._h);el._h=setTimeout(function(){hide('cfloss');},5200);}
root.defeatUI=function(){};
/* ---------- hooks into the battle loop ---------- */
var oTF=root.trackFight;root.trackFight=function(r){try{if(oTF)oTF(r);}catch(e){}
 try{if(!r||!g.s.picked||r.replay)return;var st=(r.enemy&&r.enemy.stage)||g.s.stage-1;
  if(r.win){hide('cfloss',0);var hh=hold={stage:st,win:true,t0:Date.now(),until:Date.now()+2900};showClear(st,r);setTimeout(function(){if(hold!==hh)return;hide('cfclear');openPath(Math.min(g.s.stage,st+1),true,true);},1300);setTimeout(function(){if(hold!==hh)return;hide('cfpath');hold=null;},2900);}
  else{var first=lossAt[st]!==1;lossAt[st]=1;showLoss(r);hold={stage:0,win:false,t0:Date.now(),until:Date.now()+(first?3200:1200)};if(root.CrestRealm&&CrestRealm.reset)CrestRealm.reset();}}catch(e){}};
var oHold=root.battleHold;root.battleHold=function(){var now=Date.now();
 if(hold){if(now<hold.until)return true;if(hold.win){hide('cfclear');hide('cfpath');}hold=null;}
 if(typeof oHold==='function'&&oHold())return true;
 var st=g.s.stage;if(st%10===0&&bossShown!==st&&g.s.picked&&!(g.campaignDone&&g.campaignDone())){bossShown=st;showBoss(st);intro=now+2300;}
 if(now<intro)return true;return false;};
var oRB=root.runBattle;root.runBattle=function(){var r=oRB.apply(this,arguments);try{if(root.curE&&g.s.picked){var st=curE.stage;if(!curE.boss||bossShown===st)banner(st);else banner(st);}}catch(e){}return r;};
/* hero moves: VFX + callouts */
var shots=[],lastCall=0;
function front(){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],f=null,now=performance.now();for(var i=0;i<sw.length;i++){var s=sw[i];if(s.dead||now<s.born+s.delay*1000)continue;if(!f||s.y>f.y)f=s;}return f;}
function others(n){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],o=[];for(var i=0;i<sw.length&&o.length<n;i++)if(!sw[i].dead)o.push(sw[i]);return o;}
function tpos(s){var W=root.VW||390,H=root.VH||600,YM=root.YM||function(v){return v;};if(!s)return{x:W*0.62,y:H*0.45};if(s.boss)return{x:W*0.62,y:YM(s.y)*H-110};return{x:s.x*W+s.ox,y:YM(s.y)*H-34};}
function hpos(){var h=root.hero||{x:100,y:400};return{x:h.x+20,y:h.y-30};}
function cast(m,crit){var now=performance.now(),t=front(),T=tpos(t),Hp=hpos();if(root.Premium)Premium.heroAtk=now+260;
 var s={fx:m.fx,t0:now,dur:m.fx==='heal'?700:m.fx==='bolt'||m.fx==='smite'?420:m.fx==='cleave'||m.fx==='whirl'?360:300,x1:Hp.x,y1:Hp.y,x2:T.x,y2:T.y,crit:crit};
 if(m.fx==='bolt'){s.chain=others(3).map(tpos);}shots.push(s);if(shots.length>14)shots.shift();
 if(now-lastCall>1100){lastCall=now;var el=layer('cfcall');el.innerHTML=CFIcon(m.ico,26)+'<b>'+E(m.name)+'!</b>';el.style.color=(M[heroCls()]||{}).color||'#ffd65a';el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');el.style.display='flex';}}
var oAL=root.applyLog;if(oAL)root.applyLog=function(l){oAL.apply(this,arguments);try{if(l&&l.who==='hero'&&l.skill){var mv=moves().filter(function(m){return m.name===l.skill;})[0];if(mv)cast(mv,l.dmg>((root.stats&&stats.atk)||99)*1.8);}}catch(e){}};
var tickN=0;var oPFx=root.PFx;root.PFx=function(cx,f,k,x2,y2){var c=heroCls();if(c==='blade'&&oPFx)return oPFx.apply(this,arguments);if(k<0.05&&!f._cf){f._cf=1;tickN++;var m=moves()[tickN%3===0?1:0];cast(m,f.crit);}return true;};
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
function lvTags(c){var sw=root.CrestRealm&&CrestRealm.swarm?CrestRealm.swarm():[],now=performance.now(),st=CFStage(),lv='Lv '+foeLv(st)+(bits(st).boss?'':'');c.save();c.font='800 11px Cinzel,serif';c.textAlign='center';
 for(var i=0;i<sw.length;i++){var s=sw[i];if(s.dead||now<s.born+s.delay*1000)continue;var p=tpos(s),y=s.boss?p.y-150:p.y-40,x=s.boss?p.x:p.x+Math.sin(performance.now()/380+i)*8;var t=s.boss?'BOSS Lv '+(foeLv(st)+3):lv,w=c.measureText(t).width+10;
  c.fillStyle=s.boss?'rgba(90,10,20,.85)':'rgba(10,6,20,.75)';c.beginPath();c.roundRect(x-w/2,y-11,w,15,7);c.fill();c.fillStyle=s.boss?'#ffb0a0':'#ffe7a8';c.fillText(t,x,y);}c.restore();}
var oDS=root.drawSwarm;if(oDS)root.drawSwarm=function(c){oDS.apply(this,arguments);try{if(typeof tab==='undefined'||tab==='battle'){lvTags(c);drawShots(c);}}catch(e){}};
/* ---------- UI: World tab path, goal hud tap, tutorial text, notices badge label ---------- */
function mini(){var B=bits(g.s.stage),h='<div class=cfmini>';for(var i=1;i<=10;i++){h+='<i class="'+(i<B.n?'d':i===B.n?'n':'')+(i===10?' b':'')+'">'+(i<B.n?'&#10003;':i===10?'&#9760;':i)+'</i>'+(i<10?'<s></s>':'');}return h+'</div>';}
var oUI=root.ui;root.ui=function(){var r=oUI.apply(this,arguments);try{if(tab==='map'){var p=$('panel');if(p&&!p.querySelector('.cfworld')){var d=document.createElement('div');d.className='card cfworld';var B=bits(g.s.stage);d.innerHTML='<div style="flex:1"><b>Chapter '+B.ch+' · Stage '+B.n+'/10</b><br><small>Clear 10 stages. Stage 10 is the boss.</small>'+mini()+'</div><button class=btn onclick="CFOpenPath()">Stage path</button>';p.insertBefore(d,p.firstChild);}}}catch(e){}return r;};
function tick(){try{ensureSig();var gh=$('goalhud');if(gh&&!gh._cf){gh._cf=1;gh.style.pointerEvents='auto';gh.style.cursor='pointer';gh.title='Open the stage path';gh.addEventListener('click',function(){CFOpenPath();});}
 var tl=$('cftutline');if(tl){var t=tl.textContent||'';if(/^Tap the gold bar\.?$/.test(t)||/^Tap the gold bar to/.test(t)&&t.indexOf(moves()[0].name)<0&&!g.s.picked===false){var m=(g.nextGoals().filter(function(x){return x.k==='upgrade';})[0]||{}).move||moves()[0];var nt='Tap the gold bar to power up '+m.name+'.';if(t!==nt)tl.textContent=nt;}}
 var pb=$('popb');if(pb){var n=(pb.textContent.match(/\d+/)||[''])[0];if(n&&!pb._lab){}}}catch(e){}}
setInterval(tick,250);setInterval(function(){var on=!!document.querySelector('#cfbanner.on,#cfpath.on,#cfclear.on,#cfboss.on,#cfloss.on');document.body.classList.toggle('cfov',on);},100);
/* re-render the hero picker so the first view shows roles + moves */
try{var pk=$('pick');if(pk&&pk.style.display!=='none'&&pk.querySelector('.hcard')&&!pk.querySelector('.pkx')&&typeof showPick==='function'&&!g.s.picked)showPick();}catch(e){}
root.CFClarity={hold:function(){return hold;},openPath:openPath,banner:banner,showBoss:showBoss,moves:moves,heroCls:heroCls};
})(window);
