function talkS(t){return talk(Game.shopL10n?Game.shopL10n(t,g.lang()):t)}
// Crest Fusion UI. Art: procedural Blender renders in assets/ (art/render2.py), canvas code for FX. No AI art, no emoji.
var Q=new URLSearchParams(location.search),saved=null,VAULT=null,SAVE_NOTE='';try{VAULT=new TCSave.Vault(localStorage);var rd=VAULT.read();saved=rd.state;if(rd.recovered)SAVE_NOTE='Your save was damaged, so we restored the last good backup.';}catch(e){}
var g=new Game(saved||{});g.ensure();var _g0=0,cv=document.getElementById('cv'),cx=cv.getContext('2d',{alpha:false}),tab=Q.get('view')||'battle',parts=[],floats=[],shake=0,flash=0,fx=null,T=0,lastLog=[],eHP=1,hHP=1,hero={x:100,y:190,hit:0,atk:0},foe={x:290,y:190,hit:0},curStage=0,VW=390,VH=420,DPR=1,SPR=1,poof=null,nextAt=0,slash=null;
Game.HERO_DRAW_SCALE={chupacabra:1.25};Game.BANNER_Y=268;/* Oct 24: banners sit on the ground band under the sprites, never over the HP bars (y<=120) or the hero/foe bodies */var IMG={};var ART=['hero_blade','hero_ranger','hero_mage','hero_cleric'];Game.REGIONS.forEach(function(r){ART.push('foe_'+r.id,'boss_'+r.id,'bg_'+r.id)});if(Game.MYTHIC)Object.keys(Game.MYTHIC).forEach(function(k){ART.push('hero_m_'+k)});ART.forEach(function(n){var i=new Image();i.src='assets/'+n+'.png';IMG[n]=i});
function ok(im){return im&&im.complete&&im.naturalWidth>0}

function duoName(){var h=g.s.hero&&Game.MYTHIC&&Game.MYTHIC[g.s.hero],c=g.s.companion;
 if(h)return{lead:h.name,role:h.role||'',mate:(c&&c.name)||'',mateRole:(c&&c.role)||'',img:'assets/hero_m_'+g.s.hero+'.png'};
 return{lead:Game.CLASSES[g.s.c1].name,role:'',mate:Game.CLASSES[g.s.c2].name,mateRole:'',img:'assets/hero_'+g.s.c1+'.png'};}
function fitCv(){var b=cv.getBoundingClientRect();DPR=Math.min(2,window.devicePixelRatio||1);
 var w=Math.max(280,Math.round(b.width||390)),h=Math.max(240,Math.round(b.height||420));
 var bw=Math.max(2,Math.round(w*DPR)),bh=Math.max(2,Math.round(h*DPR));
 if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}
 VW=w;VH=h;SPR=Math.max(0.85,Math.min(2.15,w/390,h/300));
 var headY=VH*0.9-150*SPR;Game.BANNER_Y=Math.round(Math.max(148,Math.min(headY-56,210)));}
function placeActors(){var y=VH*0.9-55*SPR;hero.baseX=VW*0.3;foe.baseX=VW*0.7;hero.y=foe.y=y;
 hero.x=hero.baseX+(hero.ox||0)+(hero.kb||0);foe.x=foe.baseX+(foe.ox||0)+(foe.kb||0);}
hero.ph=Math.random()*6.28;foe.ph=Math.random()*6.28;hero.sx=hero.sy=foe.sx=foe.sy=1;hero.ox=foe.ox=hero.kb=foe.kb=0;hero.rot=foe.rot=0;
var strike=null,trauma=0,clock=0,POOL=new Array(300),NF=new Array(24);
for(var _i=0;_i<300;_i++)POOL[_i]={on:false};
for(var _j=0;_j<24;_j++)NF[_j]={on:false};
function breathOf(a,boss){var A=RM()?0.008:(boss?0.03:0.02),P=boss?3500:(2200+((a.ph||0)%1)*800),s=Math.sin(clock/P*Math.PI*2+(a.ph||0));return{sx:1-A*0.5*s,sy:1+A*s};}
function noise1(x){var i=Math.floor(x),f=x-i,u=f*f*(3-2*f);function h(n){var s=Math.sin(n*127.1)*43758.5453;return (s-Math.floor(s))*2-1;}return h(i)*(1-u)+h(i+1)*u;}
function addTrauma(a){if(RM()||!a)return;trauma=Math.min(1,trauma+a);}
var lastFlash={hero:0,foe:0};
function spriteFlash(who){if(clock-lastFlash[who]<500)return;lastFlash[who]=clock;var a=who==='foe'?foe:hero;a.flashUntil=clock+80;}
function knockBack(who){var a=who==='foe'?foe:hero,sign=who==='foe'?1:-1;a.kb=(a.kb||0)+sign*(RM()?4:12);a.squash=RM()?0:0.11;}
function stepSprings(dt){var sec=dt/1000;[hero,foe].forEach(function(a){var x=a.kb||0,v=a.kv||0;v+=((0-x)*158-v*15)*sec;x+=v*sec;if(Math.abs(x)<0.25&&Math.abs(v)<8){x=0;v=0;}a.kb=x;a.kv=v;a.squash=Math.max(0,(a.squash||0)-sec*2.2);var k=a.squash||0;a.sx=1+k;a.sy=1/(1+k||1);});}
function beginStrike(who,land,tele){strike={who:who,t:0,landed:false,land:land,reduced:!!RM(),tele:(tele&&!RM())?500:0};}
function stepStrike(dt){if(!strike||hitStop>0)return;strike.t+=dt;var raw=strike.t,who=strike.who,dir=who==='hero'?1:-1,actor=who==='hero'?hero:foe,tele=strike.tele||0;
 if(who==='foe')foe.glow=raw<tele;if(raw<tele){actor.ox=0;actor.rot=0;return;}
 var t=raw-tele,E=window.Ease;
 if(strike.reduced){var k=Math.min(1,t/120);actor.ox=dir*8*(k<0.5?k*2:(1-k)*2);actor.rot=0;if(!strike.landed&&t>=60){strike.landed=true;strike.land&&strike.land();}if(t>=120){actor.ox=0;strike=null;}return;}
 var WU=120,LG=90,RC=220;
 if(t<WU){var k1=E.outQuad(t/WU);actor.rot=dir*-6*Math.PI/180*k1;actor.ox=dir*-8*k1;}
 else if(t<WU+LG){var k2=E.inCubic((t-WU)/LG);actor.rot=dir*-6*Math.PI/180*(1-k2);actor.ox=dir*(-8+48*k2);}
 else if(t<WU+LG+RC){if(!strike.landed){strike.landed=true;strike.land&&strike.land();}var k3=E.outCubic((t-WU-LG)/RC);actor.ox=dir*40*(1-k3);actor.rot=0;}
 else{actor.ox=0;actor.rot=0;strike=null;}}
function emit(x,y,n,c,conf){n=n|0;if(n<=0)return;var live=0;for(var i=0;i<POOL.length;i++)if(POOL[i].on)live++;if(live>280)n=Math.min(n,POOL.length-live);
 for(var i=0;i<POOL.length&&n>0;i++){var p=POOL[i];if(p.on)continue;var a=Math.random()*6.28,spd=(conf?160:140)*(0.45+Math.random()*0.7);
  p.on=true;p.x=x;p.y=y;p.vx=Math.cos(a)*spd;p.vy=Math.sin(a)*spd-(conf?220:80);p.age=0;p.life=conf?900:(400+Math.random()*350);p.c=conf?(['#ffd54a','#ff7ad9','#7af0ff','#fff'][i%4]):c;p.r=conf?3+Math.random()*2:2+Math.random()*2.5;p.star=conf||0;p.g=conf?700:500;n--;}}
function stepPool(dt){var sec=dt/1000;for(var i=0;i<POOL.length;i++){var p=POOL[i];if(!p.on)continue;p.age+=dt;if(p.age>=p.life){p.on=false;continue;}p.vy+=(p.g||500)*sec;p.x+=p.vx*sec;p.y+=p.vy*sec;}}
function drawPool(){for(var i=0;i<POOL.length;i++){var p=POOL[i];if(!p.on)continue;var k=p.age/p.life,a=k>0.6?Math.max(0,1-(k-0.6)/0.4):1,r=p.r*(k>0.6?Math.max(0.2,1-(k-0.6)/0.4):1);cx.globalAlpha=a;if(p.star)drawStar(p.x,p.y,r*2.2,p.c);else blob(p.x,p.y,r,p.c);}cx.globalAlpha=1;}
function stepFloats(dt){for(var i=0;i<NF.length;i++){var f=NF[i];if(!f.on)continue;f.age+=dt;if(f.age>=f.life)f.on=false;}}
function drawFloats(){var E=window.Ease;for(var i=0;i<NF.length;i++){var f=NF[i];if(!f.on)continue;var k=Math.min(1,f.age/f.life),rise=32*E.outCubic(k),fade=k<0.6?1:Math.max(0,1-(k-0.6)/0.4),sc=1;
  if(f.big){var p=Math.min(1,f.age/180);sc=p<0.5?1+0.6*(p/0.5):1.3-0.3*((p-0.5)/0.5);}
  cx.save();cx.globalAlpha=fade;cx.translate(f.x,f.y0-rise);cx.scale(sc,sc);cx.font='900 '+(f.big?28:20)+'px system-ui';cx.textAlign='center';cx.lineWidth=5;cx.strokeStyle='#24143f';cx.strokeText(f.text,0,0);cx.fillStyle=f.c;cx.fillText(f.text,0,0);cx.restore();}
 cx.globalAlpha=1;cx.textAlign='left';}

function drawStar(x,y,r,col){cx.save();cx.translate(x,y);cx.fillStyle=col;cx.beginPath();
 for(var i=0;i<8;i++){var a=i*Math.PI/4,rr=i%2?r*0.42:r,px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?cx.lineTo(px,py):cx.moveTo(px,py);}
 cx.closePath();cx.fill();cx.restore();}
function drawPoof(){if(!poof)return;var k=Math.min(1,(poof.age||0)/460);cx.save();cx.translate(poof.x,poof.y-24*SPR);
 for(var i=0;i<8;i++){var a=i*0.8+k*1.2,rr=(12+i*4)*(0.45+k);cx.globalAlpha=Math.max(0,.62*(1-k));
  cx.fillStyle=i%2?'#fff7ea':'#d9c6ff';cx.beginPath();cx.arc(Math.cos(a)*rr,Math.sin(a)*rr*0.55-k*36,7+k*14,0,7);cx.fill();}
 cx.restore();}
function roundBar(x,y,w,h,p,c0,c1){p=Math.max(0,Math.min(1,p||0));cx.beginPath();cx.roundRect(x,y,w,h,h/2);cx.fillStyle='rgba(8,4,22,.88)';cx.fill();
 if(p>0.012){cx.save();cx.beginPath();cx.roundRect(x+2,y+2,Math.max(4,(w-4)*p),h-4,(h-4)/2);cx.clip();
  var gr=cx.createLinearGradient(x,y,x,y+h);gr.addColorStop(0,c0);gr.addColorStop(1,c1);cx.fillStyle=gr;cx.fillRect(x,y,w,h);
  cx.fillStyle='rgba(255,255,255,.38)';cx.fillRect(x,y+2,w,(h-4)*0.45);cx.restore();}
 cx.beginPath();cx.roundRect(x,y,w,h,h/2);cx.strokeStyle='rgba(255,255,255,.95)';cx.lineWidth=2;cx.stroke();}
function drawHud(e){if(tab==='home')return;var dn=duoName(),stt=stats||g.stats(),hMax=Math.max(1,stt.hp),eMax=Math.max(1,(curE&&curE.hp)||(e&&e.hp)||1);
 var hCur=Math.max(0,Math.round((hHP||0)*hMax)),eCur=Math.max(0,Math.round((eHP||0)*eMax));
 var done=g.campaignDone&&g.campaignDone(),stN=done&&g.stageCap?g.stageCap():((curE&&curE.stage)||g.s.stage);
 var reg=Game.REGIONS[Math.min(Game.REGIONS.length-1,Math.floor((stN-1)/10))];
 var title=reg.name+'   ·   '+(done?'Cleared':'Stage '+stN);
 cx.font='900 14px system-ui';var tw=Math.min(VW-24,cx.measureText(title).width+28),tx=(VW-tw)/2,py=48;
 cx.fillStyle='rgba(16,8,40,.78)';cx.beginPath();cx.roundRect(tx,py,tw,26,13);cx.fill();cx.strokeStyle='#ffd54a';cx.lineWidth=2;cx.stroke();
 cx.fillStyle='#fff';cx.textAlign='center';cx.fillText(title,VW/2,py+18);cx.textAlign='left';
 var slot=((stN-1)%10),pw=12,pg=4,ptot=10*pw+9*pg,px0=(VW-ptot)/2;
 if(window._pipSlot!==slot){window._pipSlot=slot;window._pipT=clock;}
 for(var pi=0;pi<10;pi++){var filled=pi<slot,curp=pi===slot,pop=curp&&clock-(window._pipT||0)<180,sc=pop?1+0.28*(1-(clock-window._pipT)/180):1;
  cx.save();cx.translate(px0+pi*(pw+pg)+pw/2,py+38);cx.scale(sc,sc);cx.fillStyle=filled?'#ffd54a':(curp?'#fff':'rgba(255,255,255,.38)');cx.beginPath();cx.roundRect(-pw/2,-4,pw,8,3);cx.fill();cx.restore();}
 if(stN%10===0){cx.font='900 11px system-ui';cx.fillStyle='#ffd54a';cx.textAlign='center';cx.fillText('BOSS',VW/2,py+48);cx.textAlign='left';}
 var gap=12,bw=(VW-24-gap)/2,x1=12,x2=12+bw+gap,by=py+64,bh=16;
 cx.font='800 12px system-ui';cx.shadowColor='rgba(0,0,0,.75)';cx.shadowBlur=3;cx.fillStyle='#fff';
 var lead=dn.lead+'  Lv '+g.s.lvl;if(cx.measureText(lead).width>bw-4){while(lead.length>6&&cx.measureText(lead+'…').width>bw-4)lead=lead.slice(0,-1);lead+='…';}
 cx.fillText(lead,x1,by-7);
 var en=(e&&e.name)||'Foe';if(cx.measureText(en).width>bw-4){while(en.length>8&&cx.measureText(en+'…').width>bw-4)en=en.slice(0,-1);en+='…';}
 cx.fillText(en,x2,by-7);cx.shadowBlur=0;
 roundBar(x1,by,bw,bh,hCur/hMax,'#eaffc4','#35c25f');
 var low=eCur/eMax<0.3;roundBar(x2,by,bw,bh,eCur/eMax,low?'#ffe2ae':'#ffd5dc',low?'#ff8a1a':'#ff4660');
 cx.font='800 11px system-ui';cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='#1a1030';cx.fillStyle='#fff';
 cx.strokeText(hCur+' / '+hMax,x1+bw/2,by+12);cx.fillText(hCur+' / '+hMax,x1+bw/2,by+12);
 cx.strokeText(eCur+' / '+eMax,x2+bw/2,by+12);cx.fillText(eCur+' / '+eMax,x2+bw/2,by+12);cx.textAlign='left';}
// inline SVG icons (replace emoji)
var IC={coin:'<svg class=ic viewBox="0 0 20 20"><circle cx=10 cy=10 r=8.5 fill="#ffc928" stroke="#a86b00" stroke-width=2.5/><path d="M7 6h6v2H9v1h3v2H9v1h4v2H7z" fill="#a86b00"/></svg>',gem:'<svg class=ic viewBox="0 0 20 20"><path d="M4 7l3-4h6l3 4-6 10z" fill="#4ad8ff" stroke="#1a5a9a" stroke-width=2 stroke-linejoin=round/><path d="M4 7h12M7 3l3 4 3-4" stroke="#1a5a9a" stroke-width=1.4 fill=none/></svg>',lock:'<svg class=ic viewBox="0 0 20 20"><rect x=4 y=9 width=12 height=9 rx=2 fill="#bbb" stroke="#555" stroke-width=2/><path d="M7 9V6a3 3 0 016 0v3" stroke="#555" stroke-width=2 fill=none/></svg>',up:'<svg class=ic viewBox="0 0 20 20"><path d="M10 3l7 8h-4v6H7v-6H3z" fill="#3a2300"/></svg>',check:'<svg class=ic viewBox="0 0 20 20"><path d="M3 10l5 5 9-10" stroke="#5fff8a" stroke-width=3.5 fill=none stroke-linecap=round/></svg>',pig:'<svg class=ic viewBox="0 0 24 20"><ellipse cx=12 cy=11 rx=9 ry=7 fill="#ff9db0" stroke="#a8445a" stroke-width=2/><circle cx=17 cy=9 r=1.3 fill="#5a1a2a"/><rect x=9 y=3 width=6 height=2 rx=1 fill="#a8445a"/></svg>',sword:'<svg class=ic viewBox="0 0 20 20"><path d="M15 2l3 0 0 3-9 9-3-3z" fill="#dfe8f5" stroke="#2a1a5e" stroke-width=1.5/><path d="M4 11l5 5M5 15l-2 2" stroke="#ffb300" stroke-width=2.5/></svg>'};
var PRIVACY_URL='https://sunnysidestudios.github.io/crestfusion/privacy/',TERMS_URL='https://sunnysidestudios.github.io/crestfusion/terms/',SUPPORT_URL='https://sunnysidestudios.github.io/crestfusion/support/';
var SEASON_URL=null; // bundled season only: the old remote file 404s and must not be requested
var OUTFIT_LOOK={'Apprentice Garb':null,'Hero Scarf':['#ff3d6e','scarf'],'Moon Ninja':['#222','mask'],'Sky Pirate':['#2a1a1a','hat'],'Battle Chef':['#fff','chef'],'Sunforged Knight':['#ffd54a','helm'],'Pumpkin Witch':['#ff8a1a','witch'],'Crest Royal':['#c03aff','crown'],'Wanderer Cape':['#8a5a2a','scarf']};
var COL={phys:'#ff8a3d',guard:'#7ec8ff',bleed:'#ff3d6e',rage:'#ff5050',stun:'#ffe14a',poison:'#7dff5a',mark:'#ff9df0',haste:'#9ff',fire:'#ff6a1a',frost:'#9fe8ff',shock:'#ffff6a',holy:'#fff3a0'};
var REGCOL={lava:['#ff9a5a','#8a2a1a'],ruins:['#b8a8ff','#4a3a8a'],meadow:['#8be37a','#3fae5a'],woods:['#2f8a5a','#14513a'],dunes:['#ffd27a','#e09a3a'],frost:['#dff4ff','#8fc3e8'],reef:['#5fe0e0','#2a8fbf'],sky:['#ffd1f0','#a98bff']};
var LINES=["Sir Waffles: Retired hero. Professional napper. Fine, I'll train you.","Sir Waffles: Pick TWO classes. Mix their skills. Combos go BOOM.","Sir Waffles: Your hero fights while you're away. Like me, but awake.","Merchant Pip: Fixed prices! No mystery boxes! My mother raised me right."];
if(Q.get('c1'))g.s.c1=Q.get('c1');if(Q.get('c2'))g.s.c2=Q.get('c2');if(Q.get('lvl')){g.s.lvl=+Q.get('lvl');g.s.stage=+Q.get('stage')||g.s.lvl;g.s.gold=+Q.get('gold')||0;g.s.region=Math.min(5,Math.floor((g.s.stage-1)/10));g.s.equipped=g.unlocked().slice(-5).map(function(k){return k.id});g.s.piggy=1240;}
window.cloudSig=function(s){return [s.stage,s.lvl,s.gems,s.hero,(s.purchases||[]).length,JSON.stringify(s.gearLv||{}),s.resetAt||0].join('|')};var _cSig='';function save(force){g.s.last=Date.now();var sg=cloudSig(g.s),cl=!!force||sg!==_cSig;if(cl)_cSig=sg;try{var p=VAULT?VAULT.write(g.s,g.s.last):(localStorage.tc=JSON.stringify(g.s));if(window.webkit&&webkit.messageHandlers&&webkit.messageHandlers.save)webkit.messageHandlers.save.postMessage({op:'save',data:p,cloud:cl})}catch(e){}}
setInterval(function(){if(g&&g.s&&g.s.picked)save()},30000);document.addEventListener('visibilitychange',function(){if(document.hidden&&g&&g.s)save(true)});window.addEventListener('pagehide',function(){if(window.SunnyAnalytics)SunnyAnalytics.screen(typeof tab!=='undefined'?tab:'quit');if(g&&g.s)save(true)});
function sfx(n){try{if(typeof n==='number')n=n<200?'hit':n<650?'tap':n<1000?'coin':'buy';Sound.play(n)}catch(e){}}
var SET=JSON.parse(localStorage.tcset||'{"sfx":1,"music":1}');Sound.setSfx(SET.sfx);Sound.setMusic(SET.music);function setOpt(k){SET[k]=SET[k]?0:1;localStorage.tcset=JSON.stringify(SET);if(window.CF_MUTE){Sound.setSfx(0);Sound.setMusic(0);ui();return;}Sound.setSfx(SET.sfx);Sound.setMusic(SET.music);if(SET.music)Sound.startMusic(curE&&curE.boss?'boss':'adventure');ui()}
document.addEventListener('pointerdown',function(){if(window.CF_MUTE)return;Sound.startMusic(curE&&curE.boss?'boss':'adventure')},{once:true});
function buzz(n){if(navigator.vibrate)navigator.vibrate(n)}var hitStop=0;window.fusionFX=function(){if(RM())return;var C=['#ffd54a','#ff7ad9','#7af0ff','#ffffff'];for(var i=0;i<4;i++)(function(i){setTimeout(function(){burst(hero.x,hero.y-30,C[i],24);ring(hero.x,hero.y-30,C[i],true)},i*120)})(i);flash=6;hitStop=Juice?Juice.hitStopMs(false,true,false):0};function RM(){return window.Juice?Juice.reduced(SET,window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches):!!SET.reduce}
function burst(x,y,c,n){if(window.Juice&&Juice.sparkCount)n=Juice.sparkCount(n,RM());emit(x,y,Math.min(n|0,20),c,false);}
function confetti(x,y,n){if(window.Juice&&Juice.sparkCount)n=Juice.sparkCount(n,RM());emit(x,y,Math.min(n|0,60),'#ffd54a',true);}
function float(x,y,t,c,big){var f=null;for(var i=0;i<NF.length;i++)if(!NF[i].on){f=NF[i];break;}if(!f)f=NF[0];
 f.on=true;f.x=x+(Math.random()-0.5)*24;f.y0=y;f.text=String(t);f.big=!!big;f.age=0;f.life=700;f.c=big?'#ffe56a':(c||'#fff');}
var combo=null;// combo chip waits until any banner finishes, so top-of-screen text never stacks
var flyers=[],rings=[],banner=null,pulse={gold:0,gems:0};
function hudPos(id){var el=$(id),a=$('app').getBoundingClientRect(),r=el.getBoundingClientRect();return{x:r.left-a.left+16,y:r.top-a.top+r.height/2}}
function fly(kind,x,y,n){var t=hudPos(kind==='gem'?'gems':'gold');for(var i=0;i<n;i++)flyers.push({k:kind,x:x,y:y,sx:x,sy:y,tx:t.x,ty:t.y,cx:x+(Math.random()-.5)*160,cy:y-60-Math.random()*90,p:-i*0.06,sp:.022+Math.random()*.01})}
function ring(x,y,c,big){rings.push({x:x,y:y,c:c,r:big?14:8,l:big?22:14,m:big?22:14})}
function drawCoin(x,y,k,s){s=s||1;cx.save();cx.translate(x,y);cx.scale(s,s);if(k==='gem'){cx.fillStyle='#4ad8ff';cx.strokeStyle='#1a5a9a';cx.lineWidth=2;cx.beginPath();cx.moveTo(-7,-2);cx.lineTo(-3,-7);cx.lineTo(3,-7);cx.lineTo(7,-2);cx.lineTo(0,8);cx.closePath();cx.fill();cx.stroke()}else{cx.fillStyle='#ffc928';cx.strokeStyle='#a86b00';cx.lineWidth=2;cx.beginPath();cx.arc(0,0,7,0,7);cx.fill();cx.stroke();cx.fillStyle='#fff8';cx.fillRect(-3,-4,2,6)}cx.restore()}
function blob(x,y,r,c){cx.fillStyle=c;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()}
function drawHero(x,y,sq){var im=(g.s.hero&&ok(IMG['hero_m_'+g.s.hero]))?IMG['hero_m_'+g.s.hero]:IMG['hero_'+g.s.c1];if(ok(im)){cx.save();cx.translate(x,y);cx.rotate(hero.rot||0);var _br=breathOf(hero,false);cx.scale(SPR*(hero.sx||1)*_br.sx,SPR*(hero.sy||1)*_br.sy);cx.fillStyle='#0003';cx.beginPath();cx.ellipse(0,52,32,8,0,0,7);cx.fill();if(clock<(hero.flashUntil||0))cx.filter='brightness(2.2)';var hs=(g.s.hero&&Game.HERO_DRAW_SCALE&&Game.HERO_DRAW_SCALE[g.s.hero])||1;cx.drawImage(im,-75*hs,55-150*hs,150*hs,150*hs);cx.filter='none';if(clock<(hero.flashUntil||0)){cx.save();cx.globalAlpha=.55;cx.fillStyle='#fff';cx.beginPath();cx.arc(0,-10,36,0,7);cx.fill();cx.restore();}var im2=IMG['hero_'+g.s.c2];if(ok(im2)){cx.save();cx.globalAlpha=.95;cx.beginPath();cx.arc(-38,-62+Math.sin(clock/800)*3,15,0,7);cx.fillStyle='#2c1f6b';cx.fill();cx.strokeStyle='#ffd54a';cx.lineWidth=2.5;cx.stroke();cx.clip();cx.drawImage(im2,-62,-86,48,48);cx.restore()}cx.translate(0,14);outfit();cx.restore();return}
 drawHeroCode(x,y,sq)}
function outfit(){var o=OUTFIT_LOOK[g.s.outfit];if(!o)return;cx.fillStyle=o[0];cx.strokeStyle='#2a1a5e';cx.lineWidth=3;var k=o[1];cx.beginPath();
 if(k==='scarf'){cx.moveTo(-22,-8);cx.lineTo(22,-8);cx.lineTo(20,2);cx.lineTo(-20,2);cx.closePath();cx.fill();cx.stroke();cx.fillRect(10,0,8,20+Math.sin(T/6)*3)}
 if(k==='mask'){cx.fillRect(-26,-46,52,12);cx.strokeRect(-26,-46,52,12)}
 if(k==='hat'){cx.moveTo(-34,-58);cx.quadraticCurveTo(0,-100,34,-58);cx.closePath();cx.fill();cx.stroke();cx.fillStyle='#fff';cx.font='bold 14px system-ui';cx.beginPath();cx.arc(0,-70,4,0,7);cx.fill()}
 if(k==='chef'){cx.arc(0,-82,20,0,7);cx.arc(-15,-74,13,0,7);cx.arc(15,-74,13,0,7);cx.fill();cx.fillRect(-20,-70,40,12)}
 if(k==='helm'){cx.arc(0,-60,30,3.14,0);cx.closePath();cx.fill();cx.stroke();cx.fillRect(-3,-95,6,10)}
 if(k==='witch'){cx.moveTo(-36,-60);cx.lineTo(36,-60);cx.lineTo(6,-100);cx.closePath();cx.fill();cx.stroke()}
 if(k==='crown'){cx.moveTo(-22,-66);cx.lineTo(-22,-84);cx.lineTo(-10,-74);cx.lineTo(0,-90);cx.lineTo(10,-74);cx.lineTo(22,-84);cx.lineTo(22,-66);cx.closePath();cx.fill();cx.stroke()}}
function drawHeroCode(x,y,sq){var c1=Game.CLASSES[g.s.c1],cls=g.s.c1+g.s.c2;cx.save();cx.translate(x,y);cx.scale(1+sq*.1,1-sq*.1);
 cx.fillStyle='#0003';cx.beginPath();cx.ellipse(0,46,30,8,0,0,7);cx.fill();
 var cape={blade:'#e8433a',ranger:'#3fae5a',mage:'#6d4bff',cleric:'#ffcf3a'};cx.fillStyle=cape[g.s.c2];cx.beginPath();cx.moveTo(-18,0);cx.quadraticCurveTo(-34,30+Math.sin(T/8)*4,-20,44);cx.lineTo(16,40);cx.closePath();cx.fill();
 cx.fillStyle=cape[g.s.c1];cx.fillRect(-16,4,32,36);cx.strokeStyle='#2a1a5e';cx.lineWidth=3;cx.strokeRect(-16,4,32,36);
 blob(0,-14,24,'#ffd9b8');cx.stroke();cx.fillStyle='#4a2a6e';cx.beginPath();cx.arc(0,-20,25,3.3,6.1);cx.fill();for(var i=-2;i<=2;i++){cx.beginPath();cx.moveTo(i*9,-38);cx.lineTo(i*9+10,-50);cx.lineTo(i*9+12,-34);cx.fill()}
 blob(-8,-12,5,'#fff');blob(8,-12,5,'#fff');blob(-7,-11,3,'#2a1a5e');blob(9,-11,3,'#2a1a5e');blob(-6,-13,1.2,'#fff');blob(10,-13,1.2,'#fff');blob(-14,-4,4,'#ff9db0aa');blob(14,-4,4,'#ff9db0aa');
 cx.strokeStyle='#2a1a5e';cx.beginPath();cx.arc(0,-3,5,.3,2.8);cx.stroke();
 // weapon: staff + bow/blade per class
 cx.save();cx.translate(22,10);cx.rotate(-.5-hero.atk*.12);cx.fillStyle='#8a5a2a';cx.fillRect(-3,-40,6,60);blob(0,-44,8,COL[g.s.c2==='mage'?'shock':'holy']);cx.restore();
 if(g.s.cosmetics.indexOf('Moon Ninja')>=0){cx.fillStyle='#222';cx.fillRect(-24,-20,48,8)}
 cx.restore()}
function drawFoe(x,y,e,hit){var rid=(e&&e.rid)||Game.REGIONS[Math.min(g.regionCap()-1,Math.floor((g.s.stage-1)/10))].id,im=IMG[(e.boss?'boss_':'foe_')+rid];
 if(ok(im)){var S=e.boss?186:156,jit=(hitStop>0&&clock<(foe.flashUntil||0))?(Math.random()*5-2.5):0;cx.save();cx.translate(x+jit,y);cx.rotate(foe.rot||0);var _br=breathOf(foe,!!(e&&e.boss));cx.scale(SPR*(foe.sx||1)*_br.sx,SPR*(foe.sy||1)*_br.sy);
  if(foe.glow){cx.save();cx.globalAlpha=.45;cx.fillStyle='#ffe14a';cx.beginPath();cx.arc(0,-S*0.35,S*0.42,0,7);cx.fill();cx.restore();}
  cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();cx.ellipse(0,50,e.boss?52:36,10,0,0,7);cx.fill();
  if(clock<(foe.flashUntil||0))cx.filter='brightness(2.6)';cx.drawImage(im,-S/2,52-S,S,S);cx.filter='none';
  if(clock<(foe.flashUntil||0)){cx.globalAlpha=.55;cx.fillStyle='#fff';cx.beginPath();cx.arc(0,-S*0.28,S*0.22,0,7);cx.fill();}
  cx.restore();return;}
 drawFoeCode(x,y,e,hit)}
function drawFoeCode(x,y,e,hit){cx.save();cx.translate(x+(hit?Math.sin(T*3)*4:0),y);var s=e.boss?1.5:1,b=Math.sin(T/6)*3;cx.scale(s*SPR,s*SPR);
 cx.fillStyle='#0003';cx.beginPath();cx.ellipse(0,40,32,8,0,0,7);cx.fill();var r=Game.REGIONS[Math.min(Game.REGIONS.length-1,g.s.region|0)].id,cols={meadow:'#5fdc6a',woods:'#8a6a3a',dunes:'#ff7a4a',frost:'#e8f6ff',reef:'#c86aff',sky:'#9fb0ff',lava:'#ff4a2a',ruins:'#7a8aff'};
 cx.fillStyle=hit?'#fff':cols[r];cx.beginPath();cx.moveTo(-32,38);cx.quadraticCurveTo(-36,-20+b,0,-24+b);cx.quadraticCurveTo(36,-20+b,32,38);cx.closePath();cx.fill();cx.strokeStyle='#2a1a5e';cx.lineWidth=3;cx.stroke();
 blob(-11,0+b,7,'#fff');blob(11,0+b,7,'#fff');blob(-12,1+b,3.5,'#2a1a5e');blob(10,1+b,3.5,'#2a1a5e');cx.beginPath();cx.moveTo(-18,-10+b);cx.lineTo(-4,-5+b);cx.moveTo(18,-10+b);cx.lineTo(4,-5+b);cx.stroke();
 cx.beginPath();cx.arc(0,18+b,8,3.4,6);cx.stroke();
 if(e.boss){cx.fillStyle='#ffd54a';cx.beginPath();cx.moveTo(-16,-22+b);cx.lineTo(-12,-40+b);cx.lineTo(-4,-28+b);cx.lineTo(0,-44+b);cx.lineTo(4,-28+b);cx.lineTo(12,-40+b);cx.lineTo(16,-22+b);cx.fill();cx.stroke()}
 cx.restore()}
function scene(){var _done=g.campaignDone&&g.campaignDone(),_st=_done?g.stageCap():g.s.stage,reg=Game.REGIONS[Math.min(Game.REGIONS.length-1,Math.floor((_st-1)/10))],bgi=IMG['bg_'+reg.id];
 if(ok(bgi)){cx.filter=Game.BG_FILTER||'none';cx.drawImage(bgi,0,0,VW,VH);cx.filter='none';return;}
 var c=REGCOL[reg.id]||['#8be37a','#3fae5a'],gr=cx.createLinearGradient(0,0,0,VH);
 gr.addColorStop(0,'#8fd4ff');gr.addColorStop(.5,'#ffe7b0');gr.addColorStop(.52,c[0]);gr.addColorStop(1,c[1]);
 cx.fillStyle=gr;cx.fillRect(0,0,VW,VH);
 cx.fillStyle=c[1];for(var i=0;i<5;i++){cx.beginPath();cx.moveTo(i*VW/4-40,VH*0.62);cx.lineTo(i*VW/4+VW*0.08,VH*0.42);cx.lineTo(i*VW/4+VW*0.22,VH*0.62);cx.fill();}}

// Hidden bonus pickup: existing code-drawn coin, faint pulse + glint off to the side (xp = hue-shifted tint). Tap to claim. Optional, no ads/IAP.
var BT=Game.bonusText(g.lang()),bonusAt=null;
function drawBonus(){var p=g.bonusPickup&&g.bonusPickup();bonusAt=null;if(!p||tab!=='battle')return;var x=p.side==='right'?VW-40:40,y=VH*0.74+(p.y||0)*8,k=Math.sin(T/10);bonusAt={x:x,y:y};
 cx.save();cx.globalAlpha=.95;cx.strokeStyle='#ffd54a';cx.lineWidth=2.5;cx.beginPath();cx.arc(x,y,15+k*3,0,7);cx.stroke();
 if(p.kind==='xp')cx.filter='hue-rotate(110deg) saturate(1.3)';drawCoin(x,y+Math.sin(T/18)*2,'coin',1.2);cx.filter='none';cx.restore();}
cv.addEventListener('pointerdown',function(e){if(!bonusAt)return;var b=cv.getBoundingClientRect(),px=(e.clientX-b.left)*(VW/Math.max(1,b.width)),py=(e.clientY-b.top)*(VH/Math.max(1,b.height));if(Math.abs(px-bonusAt.x)>26||Math.abs(py-bonusAt.y)>26)return;var p=g.claimBonus();if(!p)return;burst(bonusAt.x,bonusAt.y,p.kind==='xp'?'#5fff8a':'#ffd54a',14);float(Math.max(70,Math.min(320,bonusAt.x)),bonusAt.y-30,BT.found+' +'+p.amt+' '+BT[p.kind],p.kind==='xp'?'#5fff8a':'#ffd54a');if(p.kind==='gold')fly('coin',bonusAt.x,bonusAt.y,3);sfx('coin');if(p.levelUps){float(110,140,'LEVEL UP!','#5fff8a',true);sfx('level')}bonusAt=null;ui();save()});
if(g.bonusPickup&&g.bonusPickup())setTimeout(function(){sfx('shimmer')},2500);
var _fT=0;function frame(ts){var dtMs=_fT?Math.min(50,Math.max(0,ts-_fT)):16;_fT=ts||0;if(hitStop>0){hitStop-=dtMs;dtMs=0;}if(RM()){trauma=0;}clock+=dtMs;T+=dtMs*0.06;
 stepStrike(dtMs);stepSprings(dtMs);stepPool(dtMs);stepFloats(dtMs);if(poof){poof.age=(poof.age||0)+dtMs;if(poof.age>=460)poof=null;}
 trauma=Math.max(0,trauma-dtMs/1000);var sh=trauma*trauma,fq=clock*0.03,sx=RM()?0:10*sh*noise1(fq),sy=RM()?0:10*sh*noise1(fq+99);
 fitCv();cx.setTransform(DPR,0,0,DPR,0,0);cx.save();if(sx||sy)cx.translate(sx,sy);
 placeActors();scene();var e=curE||g.enemy(g.s.stage);
 if(poof)drawPoof();else drawFoe(foe.x,foe.y,e,clock<(foe.flashUntil||0));
 drawHero(hero.x,hero.y,0);
 if(slash&&slash.t>0){slash.t-=dtMs;var skk=Math.max(0,slash.t/160);cx.save();cx.globalAlpha=skk;cx.strokeStyle=slash.crit?'#ffe56a':(slash.c||'#fff');cx.lineWidth=6+skk*6;cx.lineCap='round';cx.beginPath();cx.arc(foe.x-8,foe.y-40*SPR,26*SPR+(1-skk)*18,-2.5,-0.3);cx.stroke();cx.restore();}
 drawBonus();
 if(fx&&fx.t>0){fx.t-=dtMs;cx.save();cx.globalAlpha=Math.max(0,fx.t/220);cx.strokeStyle=fx.c;cx.lineWidth=8;cx.lineCap='round';cx.beginPath();cx.moveTo(hero.x+22*SPR,hero.y-34*SPR);cx.quadraticCurveTo(VW*0.5,VH*0.3,foe.x,foe.y-28*SPR);cx.stroke();cx.strokeStyle='#fff';cx.lineWidth=3;cx.stroke();cx.restore();}
 drawPool();
 if(banner){banner.age=(banner.age||0)+dtMs;var life=(banner.life||((banner.l||90)*16));if(banner.age>life)banner=null;else{var bk=Math.min(1,banner.age/300),ee=window.Ease.outBack(Math.min(1,bk)),bo=Math.min(1,(life-banner.age)/220,banner.age/120);cx.globalAlpha=bo;cx.fillStyle=banner.bg;var BY=Game.BANNER_Y+(1-ee)*36;cx.fillRect(0,BY-22,VW,44);cx.fillStyle='#fff';cx.font='900 '+(banner.big?28:(banner.t.length>24?16:20))+'px system-ui';cx.textAlign='center';cx.lineWidth=6;cx.strokeStyle='#2a1a5e';cx.strokeText(banner.t,VW/2,BY-2);cx.fillText(banner.t,VW/2,BY-2);if(banner.sub){cx.font='800 13px system-ui';cx.fillText(banner.sub,VW/2,BY+16)}cx.textAlign='left';cx.globalAlpha=1;}}
 if(combo&&!banner){if(combo.ms==null)combo.ms=1400;combo.ms-=dtMs;if(combo.ms<=0)combo=null;else{var ca=Math.min(1,combo.ms/240);cx.globalAlpha=ca;cx.font='900 17px system-ui';var cl=combo.t||'';var cw=cx.measureText(cl).width+24;cx.fillStyle='#2a1a5ee6';cx.beginPath();cx.roundRect(VW/2-cw/2,VH*0.62,cw,30,15);cx.fill();cx.strokeStyle='#ffd54a';cx.lineWidth=2;cx.stroke();cx.fillStyle='#ffd54a';cx.textAlign='center';cx.fillText(cl,VW/2,VH*0.62+21);cx.textAlign='left';cx.globalAlpha=1;}}
 cx.restore();
 drawHud(e);drawFloats();
 flyers=flyers.filter(function(f){f.p+=f.sp*(dtMs/16.7);if(f.p<0){drawCoin(f.sx,f.sy,f.k);return true}var p=Math.min(1,f.p),ee2=p*p*(3-2*p),u=1-ee2;var x=u*u*f.sx+2*u*ee2*f.cx+ee2*ee2*f.tx,y=u*u*f.sy+2*u*ee2*f.cy+ee2*ee2*f.ty;drawCoin(x,y,f.k,1.3-p*.4);if(p>=1){pulse[f.k==='gem'?'gems':'gold']=8;if(Math.random()<.5)sfx(f.k==='gem'?'gem':'coin');return false}return true});
 ['gold','gems'].forEach(function(k){var el=document.getElementById(k);if(!el)return;if(pulse[k]>0){pulse[k]--;el.style.transform='scale('+(1+pulse[k]*.04)+')'}else el.style.transform='';});
 requestAnimationFrame(frame)}
var queue=[],stats=null,curE=null,hpNow=0,ehpNow=0;
window.playT0=window.playT0||Date.now();function trackFight(r){if(!window.SunnyAnalytics||!r)return;var id='stage-'+((r.enemy&&r.enemy.stage)||g.s.stage);if(r.win){SunnyAnalytics.level('complete',id,r.enemy&&r.enemy.gold);if(!g.s.firstWinAt){g.s.firstWinAt=Date.now();SunnyAnalytics.firstWin(Date.now()-window.playT0);}if(r.enemy&&r.enemy.boss&&!g.s.firstBoss){g.s.firstBoss=1;SunnyAnalytics.level('complete','boss-'+(r.enemy.stage||10));}if(r.fusionNow&&!g.s.firstMerge){g.s.firstMerge=1;SunnyAnalytics.level('complete','fusion');}}else SunnyAnalytics.level('fail',id);}
function runBattle(){if(!g.s.picked&&!Q.get('view')&&!Q.get('lvl'))return; /* no idle fights (or popups) behind the hero picker; startGame() restarts the loop */window.battleT0=Date.now();g.s.battles=(g.s.battles||0)+1;window.battleSt=g.s.stage;var st=g.s.stage;if(window.SunnyAnalytics)SunnyAnalytics.level('start','stage-'+st);var r=g.fight();stats=g.stats();curE=r.enemy;if(curE){curE.rid=Game.REGIONS[Math.min(Game.REGIONS.length-1,Math.floor((st-1)/10))].id;curE.stage=st;}hpNow=stats.hp;ehpNow=r.enemy.hp;hHP=1;eHP=1;queue=r.log.slice(0,40);queue.res=r;
 if(r.replay)st=r.replayStage;if(r.enemy.boss){banner={t:'BOSS: '+r.enemy.name,sub:(r.replay?'Replay · ':'')+'Stage '+st+(g.pairBonusText()?' · '+g.pairBonusText():''),l:90,bg:'#a8203acc',big:false};addTrauma(0.45);flash=4;sfx('boss');buzz([60,40,60]);Sound.startMusic('boss')}else{Sound.track==='boss'&&Sound.startMusic('adventure');}
 if(r.combos.length)combo={t:'COMBO: '+r.combos[0]+'!',l:80}}
function applyLog(l){if(l.who==='hero'){if(l.dmg){ehpNow-=l.dmg;var sk=Game.SKILLS.filter(function(k){return k.name===l.skill})[0];var c=sk?COL[sk.tag]:'#fff';fx={t:220,c:c};foe.hit=8;spriteFlash('foe');knockBack('foe');burst(foe.x,foe.y-10,c,sk&&sk.kind==='aoe'?28:14);var crit=l.dmg>stats.atk*1.8;float(foe.x,foe.y-70,crit?l.dmg+'!':l.dmg,crit?'#ffe56a':c,crit);ring(foe.x,foe.y-28,c,crit);slash={t:160,c:c,crit:!!crit};if(crit&&!RM())emit(foe.x,foe.y-30,10,'#ffe56a',true);addTrauma(RM()?0:(crit?0.7:0.35));if(crit&&window.Juice)hitStop=Juice.hitStopMs(true,false,RM());sfx(crit?'crit':sk&&(sk.cls==='mage'||sk.cls==='cleric')?'magic':'hit');buzz(crit?25:10)}if(l.heal){hpNow+=l.heal;float(hero.x,hero.y-50,'+'+l.heal,'#5fff8a');burst(hero.x,hero.y,'#5fff8a',12);sfx('heal');ring(hero.x,hero.y,'#5fff8a')}if(l.buff){burst(hero.x,hero.y,'#ffd54a',16);float(hero.x-20,hero.y-60,l.skill+'!','#ffd54a')}if(l.dot){float(foe.x,foe.y-60,l.skill,'#7dff5a')}}
 else if(l.who==='dot'){ehpNow-=l.dmg;float(foe.x+10,foe.y-20,l.dmg,'#7dff5a')}else if(l.dodge){float(hero.x-20,hero.y-60,'DODGE!','#9ff',false);sfx('dodge');hero.atk=-1}else{hpNow-=l.dmg;hero.hit=1;spriteFlash('hero');knockBack('hero');float(hero.x,hero.y-40,l.dmg,'#ff5a6a');sfx('hit');ring(hero.x,hero.y-20,'#ff5a6a');if(curE.boss)addTrauma(0.3)}
 hHP=hpNow/stats.hp;eHP=ehpNow/curE.hp}
setInterval(function(){if(Q.get('still'))return;if(strike)return;if(!queue.length){if(queue.res){var r=queue.res;trackFight(r);if(r.win){poof={x:foe.x,y:foe.y,l:28,boss:!!(r.enemy&&r.enemy.boss)};nextAt=Date.now()+(RM()?40:520);burst(foe.x,foe.y,'#ffd54a',30);if(r.bonus)setTimeout(function(){sfx('shimmer')},900);float(foe.x,foe.y-64,'+'+r.enemy.gold+' gold','#ffd54a');fly('coin',foe.x,foe.y-20,r.enemy.boss?14:6);if(r.enemy.boss){addTrauma(RM()?0:0.8);confetti(foe.x,foe.y-20,60);if(window.CFPortal)CFPortal.happytime();flash=RM()?0:8;if(window.Juice)hitStop=Juice.hitStopMs(false,true,RM());sfx('bossdown');banner={t:'VICTORY!',sub:r.enemy.name+' defeated',l:80,bg:'#c98a00cc',big:true};buzz([80,50,120])}if(r.gems)fly('gem',foe.x,foe.y-20,Math.min(8,r.gems));firstMinute();if(r.drop){float(200,200,'NEW GEAR: '+r.drop.name,'#7ec8ff',true);burst(foe.x,foe.y,'#7ec8ff',40)}if(r.outfit)float(60,230,'OUTFIT: '+r.outfit,'#ff9df0',true);if(r.levelUps){float(110,140,'LEVEL UP!','#5fff8a',true);flash=6;buzz(40);sfx('level');ring(hero.x,hero.y-20,'#5fff8a',true)}}else{nextAt=Date.now()+(RM()?40:400);sfx('lose');if(window.defeatUI)defeatUI(r);else talk('Try a skill upgrade, then it retries.')};if(r.guard)float(60,260,r.guard+' (+'+r.guardGold+' gold)','#7ec8ff',true);if(r.newHero)float(60,120,'NEW HERO: '+Game.MYTHIC[r.newHero].name+' (Lv '+g.s.roster[r.newHero].lvl+')','#ffd54a',true);if(g.echoOpen()){var ec=g.echoTrial();talk('Sir Waffles: '+ec.text)}if(r.bossPick)setTimeout(bossPickUI,1500);if(r.crestGift){var gm=Game.crestGiftMsg(r.crestGift);banner={t:gm.t,sub:gm.sub,l:160,bg:'#6b2fa8cc',big:true};talk(gm.talk);sfx('level')};queue.res=null;ui();save();curE=null;eHP=1;if(banner&&!banner.big)banner=null;}if(Date.now()<nextAt)return;if(window.battleHold&&battleHold())return;runBattle();return}
 var l=queue.shift();if(l.who==='dot'){applyLog(l);return;}beginStrike((l.who==='hero'||l.dodge)?'hero':'foe',function(){applyLog(l);},!!(curE&&curE.boss&&l.who!=='hero'&&!l.dodge));return;},Q.get('fast')?40:50);
var talkT;function talk(t){var el=document.getElementById('talk');el.textContent=t;el.style.display=t?'block':'none';el.onclick=function(){el.style.display='none'};clearTimeout(talkT);if(t)talkT=setTimeout(function(){el.style.display='none'},6000)/* auto-hide + tap to close */}
function $(id){return document.getElementById(id)}
function modal(h){if(h&&Game.shopL10n&&/Grown-ups only|App Store/.test(h))h=Game.shopL10n(h,g.lang());if(h&&h.indexOf('data-nox')<0)h='<button class=mx aria-label=Close onclick="modal(\'\')">&times;</button>'+h;$('mbox').innerHTML=h;$('modal').style.display=h?'flex':'none'}
function gateThen(id){var q=Game.gate(Math.floor(Math.random()*1000));modal('<h3>Grown-ups only</h3><p>'+q.q+'</p><input id=ga inputmode=numeric style="font-size:20px;width:120px"><br><br><button class=btn id=gok>Continue</button> <button class=btn onclick="modal(\'\')">Cancel</button>');
 $('gok').onclick=function(){if(g.passGate($('ga').value,q)){if(String(id).indexOf('sunnyside.crest.')===0&&window.SunnyStore){modal('');SunnyStore.buy(id).then(function(){if(g.syncStore)g.syncStore();ui();save()});return}if(window.TCNative){g.s.gate=false;modal('<h3>Connecting to App Store...</h3>');TCNative.buy(id);return}var r=g.buy(id);modal('');if(r.ok){flash=8;burst(195,165,'#ffd54a',60);sfx(1040,.3);talkS('Thank you! Delivered instantly.')}else talkS('Not available: '+r.reason);ui();save()}else modal('')}}
function ui(){$('gold').innerHTML=IC.coin+' '+Game.fmt(g.s.gold);$('gems').innerHTML=IC.gem+' '+g.s.gems;$('lvl').textContent='Lv '+g.s.lvl;
 [].forEach.call(document.querySelectorAll('.tabs button'),function(b){b.className=b.dataset.t===tab?'on':''});var p=$('panel'),h='';
 if(tab==='battle'){var cm=g.activeCombos();var esB=(String(g.lang&&g.lang()||'').indexOf('es')===0),dn=duoName(),stt=g.stats();h='<div class=duo><img alt="" src="'+dn.img+'"><div><b>'+dn.lead+'</b><span class=mline>Lv '+g.s.lvl+' · ATK '+stt.atk+' · HP '+stt.hp+' · DEF '+(stt.def||0)+'</span><small>'+(dn.mate?(esB?'con ':'with ')+dn.mate+(dn.mateRole?' \u00b7 '+dn.mateRole:''):'')+'</small><div class=statrow><span>'+IC.sword+' '+stt.atk+'</span><span>HP '+stt.hp+'</span><span>DEF '+(stt.def||0)+'</span></div></div></div><div class=skrow>'+g.s.equipped.map(function(id){var k=Game.SKILLS.filter(function(s){return s.id===id})[0];return '<span class=sk style="background:'+COL[k.tag]+';color:#2a1a5e">'+k.name+' '+(g.s.skillLv[id]?'+'+g.s.skillLv[id]:'')+'</span>'}).join('')+'</div><div class=card><span>'+IC.sword+' '+(esB?'Combo activo':'Active combo')+'<br><small>'+(cm.map(function(c){return c.name}).join(', ')||(esB?'Mezcla etiquetas para descubrir uno':'Mix tags to discover one'))+'</small></span></div>'}
 if(tab==='hero'){var gs=g.ensure();h='<div class=card>Sound effects<button class=btn onclick="setOpt(\'sfx\')">'+(SET.sfx?'On':'Off')+'</button></div><div class=card>Music<button class=btn onclick="setOpt(\'music\')">'+(SET.music?'On':'Off')+'</button></div><div class=card>Passives<small>'+Game.CLASSES[g.s.c1].passive+'<br>'+Game.CLASSES[g.s.c2].passive+'</small></div><h3>Gear (fixed drops: every 5th stage + bosses)</h3>'+Game.SLOTS.map(function(sl){var id=gs.gear[sl],G2=id&&g.gearView(id);return '<div class=card>'+sl.toUpperCase()+': '+(G2?'<b style="color:'+g.gearRarity(id).color+'">'+G2.name+' +'+(gs.gearLv[id]||0)+'</b> ATK '+G2.atk+' HP '+G2.hp+' DEF '+G2.def+(G2.cls?' <small>('+Game.CLASSES[G2.cls].name+')</small>':'')+' <small style="color:'+g.gearRarity(id).color+'">'+g.gearRarity(id).name+'</small>'+'<button class="btn'+(g.s.gold>=g.gearCost(id)?' afford':'')+'" onclick="g.upgradeGear(\''+id+'\')&&(sfx(800),burst(195,200,\'#7ec8ff\',20),ui())">'+IC.up+' '+g.gearCost(id)+'</button>':'empty')+'</div>'}).join('')+'<small>Bag: '+gs.bag.length+' / '+Object.keys(Game.GEAR).length+' items</small><h3>Outfits (cosmetic only)</h3>'+Game.OUTFITS.map(function(o){var own=gs.cosmetics.indexOf(o.name)>=0;return '<div class=card>'+o.name+' <small>'+({free:'free',stage:'clear stage '+o.stage,starter:'earned by playing',iap:'look only',gems:o.cost+' '+IC.gem,quest:'clear stage '+o.stage,event:'weekly event',pass:'earned by playing',merchant:'Merchant Pip'})[o.src]+'</small>'+(own?(gs.outfit===o.name?'<b>WORN</b>':'<button class=btn onclick="g.wearOutfit(\''+o.name+'\');ui()">Wear</button>'):(o.src==='gems'?'<button class=btn onclick="g.buyOutfitGems(\''+o.id+'\')?(flash=5,ui()):talk(\'Need more gems\')">'+o.cost+' '+IC.gem+'</button>':IC.lock))+'</div>'}).join('')}
 if(tab==='quests'){var d=Game.localDay(),qs=g.dailyQuests(d),ev=g.s.event,sz=g.season;h='<h3>Daily quests</h3>'+qs.map(function(q,i){return '<div class=card>'+q.text+' ('+Math.min(q.have,q.n)+'/'+q.n+')'+(q.claimed?'<b>'+IC.check+'</b>':q.done?'<button class=btn onclick="var r=g.claimQuest('+i+');if(r){burst(195,200,\'#ffd54a\',40);sfx(990)}ui()">Claim</button>':'')+'</div>'}).join('')+(sz?'<h3>Weekly event: '+sz.week.name+'</h3><div class=card>Points: <b>'+ev.pts+' / '+sz.week.goal+'</b> <small>(season '+sz.season+', '+seasonSrc+')</small></div>'+sz.week.milestones.map(function(m,i){var r=m[1];return '<div class=card>'+m[0]+' pts: '+(r.gems?r.gems+' '+IC.gem:r.gold?r.gold+' '+IC.coin:'Outfit: '+r.outfit)+(ev.claimed.indexOf(i)>=0?'<b>'+IC.check+'</b>':ev.pts>=m[0]?'<button class=btn onclick="g.claimEvent('+i+');flash=5;ui()">Claim</button>':'')+'</div>'}).join(''):'')}
 if(tab==='skills'){var u=g.unlocked();h='<h3>Skills ('+u.length+'/18 unlocked for your pair · 36 total)</h3>'+u.map(function(k){var on=g.s.equipped.indexOf(k.id)>=0,c=Game.upCost(100,g.s.skillLv[k.id]||0,'skill');return '<div class=card><span class="sk '+(on?'on':'')+'" style="background:'+COL[k.tag]+';color:#2a1a5e" onclick="tog(\''+k.id+'\')">'+k.name+'</span>'+k.kind+' · '+k.tag+'<button class="btn'+(g.s.gold>=c?' afford':'')+'" onclick="g.upgradeSkill(\''+k.id+'\')&&(sfx(700),ui())">'+IC.up+' '+c+'</button></div>'}).join('')}
 if(tab==='map'){h='<h3>World of Aurelia</h3>'+Game.REGIONS.map(function(r,i){var open=g.s.stage>i*10;return '<div class=card style="background:linear-gradient(90deg,'+REGCOL[r.id][1]+',#2c1f6b)">'+(open?'':IC.lock+' ')+r.name+'<b>Boss: '+r.boss+'</b></div>'}).join('')}
 if(tab==='merchant'){var d=Game.localDay();h='<h3>Pip</h3><p style="font-size:12px">Spend earned gold and gems. Nothing here costs real money.</p>'+g.merchantStock(d).map(function(m){return '<div class=card>'+m.name+'<button class=btn onclick="var r=g.merchantBuy(\''+m.id+'\','+d+');talk(r.ok?\'Merchant Pip: Pleasure! No refunds. Kidding, it is all fixed price.\':\'Merchant Pip: Need more coins, friend.\');ui()">'+m.cost+(m.cur==='gold'?' '+IC.coin:' '+IC.gem)+'</button></div>'}).join('')}
 if(tab==='shop'){h=(window.Game&&Game.shopHtml&&Game.shopHtml(g.lang()))||'<h3>Looks</h3><p>Outfits you earn by playing are on the Hero tab. Nothing here costs real money.</p>'}
 p.innerHTML=h}
function tog(id){var e=g.s.equipped.slice(),i=e.indexOf(id);if(i>=0)e.splice(i,1);else e.push(id);if(g.equip(e)){sfx(600);ui()}}
[].forEach.call(document.querySelectorAll('.tabs button'),function(b){b.onclick=function(){tab=b.dataset.t;b.classList.remove('nudge');sfx(500,.05);ui()}});
var off=saved?g.offline(Date.now()):null;if(off&&off.minutes>1)setTimeout(function(){welcomeToast(off)},1200);
function welcomeToast(off){/* non-blocking: rewards are already credited; tap or wait to dismiss */var t=document.createElement('div');t.id='wb';t.style.cssText='position:absolute;left:10px;right:10px;top:64px;z-index:6;background:#2a1a5e;border:3px solid #ffd54a;border-radius:14px;padding:8px 12px;color:#fff;font-weight:800;font-size:13px;display:flex;justify-content:space-between;align-items:center;transition:opacity .4s,transform .4s;transform:translateY(-12px);opacity:0';var h=off.minutes>=120?Math.floor(off.minutes/60)+'h '+off.minutes%60+'m':off.minutes+' min';t.innerHTML=Game.shopL10n('<span>Welcome back! Your heroes fought for '+h+(off.halfMinutes>0?'<br><small style="color:#bfe3ff">First 8h at full rate, last '+(off.halfMinutes>=60?Math.floor(off.halfMinutes/60)+'h '+off.halfMinutes%60+'m':off.halfMinutes+' min')+' at a slower rate (no cap)</small>':'')+(off.comeback?'<br><small style="color:#ffa64d">Comeback boost: 2x gold and XP for 1 hour (temporary, not power)</small>':'')+'</span><span style="color:#ffd54a">+'+Game.fmt(off.gold)+' '+IC.coin+' +'+Game.fmt(off.xp)+' XP</span>',g.lang());t.onclick=function(){t.remove()};(document.getElementById('app')||document.body).appendChild(t);requestAnimationFrame(function(){t.style.opacity=1;t.style.transform='none'});if(!window.tcShotNoHide)setTimeout(function(){t.style.opacity=0;setTimeout(function(){t.remove()},500)},6000)}
talk(LINES[{battle:0,skills:1,map:2,merchant:3,shop:3}[tab]]);ui();runBattle();frame();
if(Q.get('still')){for(var i=0;i<6;i++){var l=queue.shift();}hHP=.72;eHP=.38;burst(foe.x,foe.y-10,'#ff6a1a',30);float(240,150,'312','#ff6a1a',true);fx={l:14,c:'#ff6a1a',hold:1};}
// ===== class pick + first-minute hook =====
var seasonSrc='bundled';g.ensure();Game.loadSeason(null,null).then(function(r){seasonSrc=r.src;g.setSeason(r.cfg,Math.floor(Date.now()/(7*864e5)));ui()});
var pickSel=[];function showPick(){var el=$('pick'),M=Game.MYTHIC;
 el.style.display='block';el.classList.add('gate');el.style.top='auto';el.style.bottom='0';el.style.maxHeight='52%';el.style.overflow='auto';el.style.background='#120b2ef2';el.innerHTML='<div class=crestmark></div><div class=logotype>Crest Fusion</div><p class=langhint>Tap a hero.</p>'+Game.STARTERS.map(function(k){var h=M[k],on=pickSel[0]===k;return '<div class=hcard data-h="'+k+'" style="animation-delay:'+(Game.STARTERS.indexOf(k)*60)+'ms" onclick="pk(\''+k+'\')" style="display:inline-block;width:138px;margin:5px;vertical-align:top;padding:12px 6px;border-radius:16px;background:'+(on?'#ffd54a':'#2c1f6b')+';color:'+(on?'#2a1a5e':'#fff')+';border:3px solid #ffd54a;box-shadow:0 5px 0 #0006;transform:'+(on?'scale(1.06)':'none')+'"><img src="assets/hero_m_'+k+'.png" style="width:96px;height:96px;display:block;margin:-10px auto -4px"><b>'+h.name+'</b> <small>('+h.role+')</small><br><small>'+h.desc+'</small></div>'}).join('')+'<div style="margin:14px;font-weight:800">'+(pickSel[0]?M[pickSel[0]].name+' + companion '+Game.COMPANIONS[M[pickSel[0]].role].name+' ('+Game.COMPANIONS[M[pickSel[0]].role].role+')<br><small>Pair bonus: '+((Game.bond(M[pickSel[0]].cls,Game.COMPANIONS[M[pickSel[0]].role].cls)||{}).text||'none')+'</small>':'Choose 1 hero')+'</div>'+(pickSel[0]?'<button class=btn style="font-size:20px;padding:12px 30px" onclick="startGame()">FIGHT!</button>':'')+'<div class=langfoot>Sunny Side Studios</div>'}
function pk(k){pickSel=[k];startGame();}
function finishStart(){g.pickHero(pickSel[0]);$('pick').style.display='none';addTrauma(0.3);sfx(1100,.3);talk('Sir Waffles: '+Game.MYTHIC[g.s.hero].name+' and '+g.s.companion.name+' ready! Watch it go BOOM.');tab='battle';ui();queue=[];runBattle();save();if(window.CFPortal)CFPortal.gameplayStart();}
function startGame(){if(window._starting)return;var card=document.querySelector('.hcard[data-h="'+pickSel[0]+'"]');if(card&&!RM()){window._starting=1;card.classList.add('launch');setTimeout(function(){window._starting=0;finishStart();},320);return;}finishStart();}
function bossPickUI(){if(!g.s.bossPick||!window.modal)return;var hi=0,T=10;clearInterval(window.bpkT);
 modal('<div id=bpk><button class=mx data-nox aria-label=Close onclick="bpkGo('+hi+')">&times;</button><b>Boss reward: pick 1 of 3</b><br>'+Game.bossPicks(g.s.bossPick).map(function(o,i){return '<button class=btn style="margin:6px'+(i===hi?';box-shadow:0 0 0 3px #fff,0 0 14px #ffd54a':'')+'" onclick="bpkGo('+i+')">'+o.text+'</button>'}).join('')+'<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:6px;font-size:12px"><svg width=30 height=30 viewBox="0 0 36 36"><circle cx=18 cy=18 r=15 fill=none stroke="#ffffff33" stroke-width=4 /><circle id=bpkr cx=18 cy=18 r=15 fill=none stroke="#ffd54a" stroke-width=4 stroke-dasharray="94.2" stroke-dashoffset="0" transform="rotate(-90 18 18)" /><text id=bpkn x=18 y=23 text-anchor=middle font-size=13 fill="#fff" font-weight=800>'+T+'</text></svg><span>'+(g.lang()==='es'?'Elección automática del resaltado':'Auto-picks the highlighted reward')+'</span></div></div>');
 var t0=Date.now();window.bpkAt=t0;window.bpkT=setInterval(function(){var left=Math.max(0,T-(Date.now()-t0)/1000),r=document.getElementById('bpkr'),n=document.getElementById('bpkn');if(!document.getElementById('bpk')){clearInterval(window.bpkT);if(g.s.bossPick){g.claimBossPick(hi);save()}return}
  if(r)r.setAttribute('stroke-dashoffset',String(94.2*(1-left/T)));if(n)n.textContent=Math.ceil(left);if(left<=0)bpkGo(hi)},200)}
window.bpkGo=function(i){clearInterval(window.bpkT);if(g.s.bossPick)g.claimBossPick(i);modal('');ui();save()};
function langBtn(l,lab,sub){var on=g.lang()===l;return '<button class="langbtn'+(on?' on':'')+'" data-lang="'+l+'" onpointerup="langTap(event,\''+l+'\')" onclick="langTap(event,\''+l+'\')"><b>'+lab+'</b><small>'+sub+'</small></button>';}
var _langT=0,_langP=null;function langTap(e,l){/* click picks at once; pointerup is a fallback if WebKit drops the first click */var n=Date.now();if(e&&e.type==='pointerup'){clearTimeout(_langP);_langP=setTimeout(function(){if(Date.now()-_langT>700){_langT=Date.now();chooseLang(l)}},400);return}clearTimeout(_langP);if(n-_langT<700)return;_langT=n;chooseLang(l)}
function showLangPick(){var el=$('pick');el.style.display='block';el.classList.add('gate');el.innerHTML='<div class=crestmark></div><div class=logotype>CREST FUSION</div><div class=logotag>IDLE RPG</div><div class=langlead>Language / Idioma</div><p class=langhint>Choose how you want the story told. You can switch later in settings.</p>'+langBtn('en','English','The meadow awaits')+langBtn('es','Espa\u00f1ol','El prado te espera')+'<div class=langfoot>Sunny Side Studios</div>';}
function applyLang(){BT=Game.bonusText(g.lang());if(typeof TCLANG!=='undefined')TCLANG=g.lang()}
function chooseLang(l){var first=g.needsLangPick();g.setLang(l);applyLang();sfx(700,.08);save();if(first){$('pick').style.display='none';if(!g.s.picked&&!Q.get('view')&&!Q.get('lvl'))showPick()}else ui()}
if(g.needsLangPick()&&!Q.get('pick')){g.setLang('en');save();}if(!g.s.picked&&!Q.get('view')&&!Q.get('lvl'))showPick();
 // v1: only right after a milestone win (stage 3 / island-1 boss), once each, dismissible
if(Q.get('pick')){pickSel=Q.get('pick').split(',').filter(Boolean).slice(0,1);if(Game.MYTHIC[pickSel[0]])showPick()}
if(Q.get('outfit')){g.ensure().cosmetics.push(Q.get('outfit'));g.s.outfit=Q.get('outfit')}
if(Q.get('lvl')){var st0=g.s.stage;for(var s5=5;s5<st0;s5+=5){var gd=Game.GEAR['g'+s5];if(gd){g.s.bag.push(gd.id);g.s.gear[gd.slot]=gd.id}}g.dailyQuests(Game.localDay()).forEach(function(q,i){if(i<2){q.have=q.n;q.done=true}});setTimeout(function(){if(g.s.event)g.s.event.pts=62;ui()},300)}

// ===== native iOS bridge (StoreKit 2 lives in Swift; JS only renders + delivers) =====
window.TCNative=(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.iap)?{buy:function(id){window.webkit.messageHandlers.iap.postMessage({op:'buy',id:id})},restore:function(){window.webkit.messageHandlers.iap.postMessage({op:'restore'})},open:function(w){window.webkit.messageHandlers.iap.postMessage({op:'open',id:w})}}:null;
window.tcIAP={delivered:function(id){var r=g.deliver(id);modal('');if(r.ok){flash=8;burst(195,165,'#ffd54a',60);sfx('buy');fly('gem',195,165,8);talkS('Thank you! Delivered instantly.')}ui();save();return r.ok},
 failed:function(msg){modal('');talk(msg||'Purchase cancelled.')},restored:function(ids){(ids||[]).forEach(function(id){g.deliver(id,true)});modal('');talk('Restored: '+((ids||[]).join(', ')||'nothing yet'));ui();save()},
 setAge:function(a){g.s.age=a;ui()}};
// ===== strong first minute: scripted beats for a brand-new player =====
var fm={wins:g.s.fmWins||0,done:!!g.s.fmDone};/* wins persisted so the first-minute lines never replay after relaunch */function firstMinute(){if(fm.done)return;fm.wins++;g.s.fmWins=fm.wins;save();
 if(fm.wins===1)talk('Gold goes to your pouch.');
 if(fm.wins===3){talk('You can upgrade a skill.');var b=document.querySelector('.tabs button[data-n=hero]');if(b)b.classList.add('nudge')}
 if(fm.wins===6){banner={t:'Pie Thief Spotted!',sub:'Boss at stage 10: King Slimeworth III',l:90,bg:'#6d2aa8cc'};fm.done=g.s.fmDone=true;save()}}
