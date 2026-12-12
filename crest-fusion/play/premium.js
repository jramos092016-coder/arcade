window.PA_META={"foe":{"slime":{"walk":{"src":"foe/slime_walk.webp","w":89,"h":82,"n":12,"cols":8,"fps":12,"loop":true,"px":52,"py":76},"attack":{"src":"foe/slime_attack.webp","w":89,"h":82,"n":21,"cols":8,"fps":16,"loop":false,"px":52,"py":76},"hurt":{"src":"foe/slime_hurt.webp","w":89,"h":82,"n":8,"cols":8,"fps":16,"loop":false,"px":52,"py":76},"death":{"src":"foe/slime_death.webp","w":89,"h":82,"n":21,"cols":8,"fps":14,"loop":false,"px":52,"py":76},"idle":{"src":"foe/slime_idle.webp","w":89,"h":82,"n":35,"cols":8,"fps":8,"loop":true,"px":52,"py":76}},"mushroom":{"walk":{"src":"foe/mushroom_walk.webp","w":110,"h":78,"n":12,"cols":8,"fps":12,"loop":true,"px":51,"py":72},"attack":{"src":"foe/mushroom_attack.webp","w":110,"h":78,"n":19,"cols":8,"fps":16,"loop":false,"px":51,"py":72},"hurt":{"src":"foe/mushroom_hurt.webp","w":110,"h":78,"n":11,"cols":8,"fps":18,"loop":false,"px":51,"py":72},"death":{"src":"foe/mushroom_death.webp","w":110,"h":78,"n":17,"cols":8,"fps":16,"loop":false,"px":51,"py":72},"idle":{"src":"foe/mushroom_idle.webp","w":110,"h":78,"n":21,"cols":8,"fps":5,"loop":true,"px":51,"py":72}},"goblin":{"walk":{"src":"foe/goblin_walk.webp","w":149,"h":146,"n":20,"cols":8,"fps":12,"loop":true,"px":74,"py":128},"attack":{"src":"foe/goblin_attack.webp","w":149,"h":146,"n":26,"cols":8,"fps":16,"loop":false,"px":74,"py":128},"hurt":{"src":"foe/goblin_hurt.webp","w":149,"h":146,"n":10,"cols":8,"fps":18,"loop":false,"px":74,"py":128},"death":{"src":"foe/goblin_death.webp","w":149,"h":146,"n":19,"cols":8,"fps":14,"loop":false,"px":74,"py":128},"idle":{"src":"foe/goblin_idle.webp","w":149,"h":146,"n":21,"cols":8,"fps":5,"loop":true,"px":74,"py":128}},"golem":{"walk":{"src":"foe/golem_walk.webp","w":144,"h":150,"n":20,"cols":8,"fps":10,"loop":true,"px":74,"py":136},"attack":{"src":"foe/golem_attack.webp","w":144,"h":150,"n":28,"cols":8,"fps":15,"loop":false,"px":74,"py":136},"hurt":{"src":"foe/golem_hurt.webp","w":144,"h":150,"n":8,"cols":8,"fps":15,"loop":false,"px":74,"py":136},"death":{"src":"foe/golem_death.webp","w":144,"h":150,"n":24,"cols":8,"fps":15,"loop":false,"px":74,"py":136},"idle":{"src":"foe/golem_idle.webp","w":144,"h":150,"n":21,"cols":8,"fps":5,"loop":true,"px":74,"py":136}}},"boss":{"slimeking":{"idle":{"src":"boss/slimeking_idle.webp","w":154,"h":154,"n":10,"cols":8,"fps":8,"loop":true,"px":77,"py":134},"hop":{"src":"boss/slimeking_hop.webp","w":154,"h":154,"n":8,"cols":8,"fps":12,"loop":true,"px":77,"py":134},"death":{"src":"boss/slimeking_death.webp","w":154,"h":154,"n":10,"cols":8,"fps":12,"loop":false,"px":77,"py":134}}},"fx":{"sword-slash":{"src":"fx/sword-slash.webp","w":203,"h":221,"n":6,"cols":8,"fps":12,"loop":false,"px":101,"py":110},"hit-spark":{"src":"fx/hit-spark.webp","w":236,"h":221,"n":6,"cols":8,"fps":12,"loop":false,"px":118,"py":110},"explosion":{"src":"fx/explosion.webp","w":226,"h":216,"n":6,"cols":8,"fps":12,"loop":false,"px":113,"py":108},"aura":{"src":"fx/aura.webp","w":128,"h":128,"n":80,"cols":10,"fps":30,"loop":false,"px":64,"py":64}},"gil":["alraune","aquapredateur","fiellangue","mob","quadrapen","quadrapen","terradaemon","terradaemon","tortuecyclope","battlertest","chevalier","chevalier"]};
/* Crest Fusion premium skin (v2.3.0 art pass). Visual + audio only: game logic, rewards, IAP and tutorial are untouched.
   Art: GegX painterly forest, spritecanvas CC0 monsters + FX, Gilignition battlers, Dolkyns aura, Nemesiz UI. See CREDITS.md. */
(function(root){
var META=root.PA_META;if(!META)return;
var P=root.Premium={heroAtk:0,aura:0};
function img(src){var i=new Image();i.src='pa/'+src;return i;}
function ok(i){return i&&i.complete&&i.naturalWidth>0;}
var BG={night:img('bg/night.webp'),fog:img('bg/fog.webp'),front:img('bg/front.webp')};
var MON=['slime','mushroom','goblin','golem'],FOE={};
MON.forEach(function(m){FOE[m]={};Object.keys(META.foe[m]).forEach(function(a){var d=META.foe[m][a];FOE[m][a]={d:d,i:img(d.src)};});});
var SK={};Object.keys(META.boss.slimeking).forEach(function(a){var d=META.boss.slimeking[a];SK[a]={d:d,i:img(d.src)};});
var NB=['slimeworth','grumbleroot','pharaoh_crab','oasis_warden'].map(function(n){return img('boss/boss_'+n+'.webp');});var GIL=['terradaemon','quadrapen','fiellangue','aquapredateur','alraune'].map(function(n){return img('boss/'+n+'.webp');});
var FX={};Object.keys(META.fx).forEach(function(k){var d=META.fx[k];FX[k]={d:d,i:img(d.src)};});
var UIB={frame:img('ui/bar_frame.webp'),fill:img('ui/fill_red.webp')};
var HATK=img('hero/hero_m_minotaur_atk.webp');
function frameOf(a,ms){var d=a.d,f=Math.floor(ms/1000*d.fps);return d.loop?f%d.n:Math.min(d.n-1,f);}
function drawCell(cx,a,f,x,y,k,flip){var d=a.d;if(!ok(a.i))return false;var c=f%d.cols,r=Math.floor(f/d.cols);
 cx.save();cx.translate(x,y);if(flip)cx.scale(-1,1);cx.drawImage(a.i,c*d.w,r*d.h,d.w,d.h,-d.px*k,-d.py*k,d.w*k,d.h*k);cx.restore();return true;}
function stage(){return root.CFStage?root.CFStage():((root.g&&g.s&&g.s.stage)||1);}
function monFor(s,st){return MON[(s.kind+Math.floor((st-1)/3))%4];}
var SCALE={slime:1.5,mushroom:1.55,goblin:1.12,golem:1.1};function FS(m){return SCALE[m]*(isDesk()?1.15:1);}root.PSC=function(m){return FS(m);};root.PMon=function(s,st){return monFor(s,st);};
function bossBar(cx,x,y,w,p){if(ok(UIB.frame))cx.drawImage(UIB.frame,x-w/2-6,y-2,w+12,18);if(ok(UIB.fill)){cx.save();cx.shadowColor='#ff3a5a';cx.shadowBlur=8;cx.drawImage(UIB.fill,x-w/2+10,y+3,(w-20)*Math.max(0,p),8);cx.restore();}}
root.PFoe=function(cx,s,x,y,now,i,st){
 var hurt=now<s.flash;
 if(s.boss){x=(root.VW||390)*(isDesk()?0.76:0.70);var ch=Math.floor((st-1)/10),bob=Math.sin(now/420)*6,pul=1+Math.sin(now/650)*0.035;
  cx.save();cx.translate(x,y+bob);
  cx.globalCompositeOperation='lighter';var gl=cx.createRadialGradient(0,-80,10,0,-80,150);gl.addColorStop(0,'rgba(255,70,90,.12)');gl.addColorStop(1,'rgba(255,40,60,0)');cx.fillStyle=gl;cx.fillRect(-160,-240,320,260);cx.globalCompositeOperation='source-over';
  var bk=isDesk()?1.15:1;cx.scale(bk,bk);var sh=cx.createRadialGradient(0,4,4,0,4,110);sh.addColorStop(0,'rgba(0,0,0,.55)');sh.addColorStop(1,'rgba(0,0,0,0)');cx.save();cx.scale(1,0.22);cx.fillStyle=sh;cx.beginPath();cx.arc(0,18,110,0,7);cx.fill();cx.restore();
  if(hurt)cx.filter='brightness(1.35)';cx.shadowColor=hurt?'rgba(255,255,255,.7)':'rgba(255,58,90,.45)';cx.shadowBlur=hurt?12:10;
  var nb=ch<NB.length?NB[ch]:null;if(nb&&ok(nb)){var vw=(root.VW||390),mw=vw*(isDesk()?0.26:0.46)/bk,ar=nb.naturalWidth/nb.naturalHeight,h=Math.min(isDesk()?250:210,mw/ar)*pul,w=h*ar;root.PBossH=h*bk;root.PBossBox=[x-w*bk/2,x+w*bk/2,y+bob-h*bk,y+bob];cx.drawImage(nb,-w/2,-h,w,h);}else if(ch%6===0){var a=SK.idle;var f=frameOf(a,now);drawCell(cx,a,f,0,0,1.7*pul,false);root.PBossH=262*bk;}
  else{var im=GIL[(ch-1)%GIL.length];if(ok(im)){var h=330*pul,w=h*im.naturalWidth/im.naturalHeight;root.PBossH=330*bk;cx.scale(-1,1);cx.drawImage(im,-w/2,-h,w,h);}}
  cx.restore();cx.filter='none';cx.shadowBlur=0;
  bossBar(cx,x,y-(root.PBossH||262)-14,150,s.hp/s.max);return true;}
 var m=monFor(s,st),A=FOE[m],stt=hurt?'hurt':(s.arr?'attack':'walk');
 if(s._st!==stt){s._st=stt;s._t0=now;}
 var a=A[stt]||A.walk,f=frameOf(a,now-s._t0+(stt==='walk'?i*137:0));
 var sc=FS(m);cx.save();cx.save();cx.translate(x,y+2);cx.scale(1,0.22);var sg=cx.createRadialGradient(0,0,2,0,0,sc*46);sg.addColorStop(0,'rgba(0,0,0,.55)');sg.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=sg;cx.beginPath();cx.arc(0,0,sc*46,0,7);cx.fill();cx.restore();
 if(hurt){cx.filter='brightness(1.35)';cx.shadowColor='rgba(255,255,255,.7)';cx.shadowBlur=10;}
 drawCell(cx,a,f,x,y,sc,false);cx.restore();cx.filter='none';cx.shadowBlur=0;return true;};
root.PFoeDead=function(cx,s,W,H,now,i,st){if(s.boss)return;if(!s._dt0)s._dt0=now;var m=monFor(s,st),a=FOE[m].death;if(!a)return;var el=now-s._dt0,dur=a.d.n/a.d.fps*1000;if(el>dur+250)return;
 cx.save();cx.globalAlpha=Math.max(0,1-Math.max(0,el-dur)/250);drawCell(cx,a,frameOf(a,el),s.x*W+s.ox,YM(s.y)*H,FS(m),false);cx.restore();};
root.PFx=function(cx,f,k,x2,y2){if(k<0.12)P.heroAtk=performance.now()+260;
 var list=f.crit?[['explosion',170],['sword-slash',150]]:(f.shot?[['hit-spark',110]]:[['sword-slash',130],['hit-spark',80]]);
 cx.save();cx.globalCompositeOperation='lighter';
 list.forEach(function(L){var a=FX[L[0]];if(!a||!ok(a.i))return;var d=a.d,fr=Math.min(d.n-1,Math.floor(k*d.n)),sc=L[1]/Math.max(d.w,d.h);drawCell(cx,a,fr,x2,y2-50+d.py*sc-d.h*sc/2,sc,false);});
 cx.restore();return true;};
root.PCoin=function(cx,q,W,H){var t=q.age/0.6,x=q.x*W+Math.cos(q.a)*q.age*90,y=YM(q.y)*H+Math.sin(q.a)*q.age*60-q.age*70+t*t*60;
 cx.save();cx.globalAlpha=1-t*t;
 if(q.poof){}
 else{cx.globalCompositeOperation='lighter';var gr=cx.createRadialGradient(x,y,0,x,y,9);gr.addColorStop(0,'rgba(255,230,120,.7)');gr.addColorStop(1,'rgba(255,170,30,0)');cx.fillStyle=gr;cx.fillRect(x-9,y-9,18,18);cx.globalCompositeOperation='source-over';
  var sq=Math.abs(Math.cos(q.age*14+q.a));cx.fillStyle='#ffcf3a';cx.strokeStyle='#8a5200';cx.lineWidth=1.5;cx.beginPath();cx.ellipse(x,y,6.5*sq+1,6.5,0,0,7);cx.fill();cx.stroke();}
 cx.restore();return true;};
root.PAura=function(){P.aura=performance.now();if(root.Sound)Sound.play('level');};
/* v2.3.0: desktop ground lane, gold canvas lettering, side buttons */
var HFOOT=50;function isDesk(){return root.VW&&root.VH&&root.VW/root.VH>1.25;}
function YM(v){return isDesk()?0.5+v*0.36:v;}root.YM=YM;
(function(){var CP=CanvasRenderingContext2D.prototype,oF=CP.fillText,oS=CP.strokeText;
 function clampMW(c,t,x,y){if(!c.canvas||!c.getTransform)return undefined;var m=c.getTransform(),s=Math.hypot(m.a,m.b)||1,sx=m.a*x+m.c*y+m.e,cw=c.canvas.width,al=c.textAlign,lim=(al==='center'?2*Math.min(sx,cw-sx)-16*s:(al==='right'||al==='end')?sx-8*s:cw-sx-8*s)/s;if(lim>30&&c.measureText(t).width>lim)return lim;return undefined;}
 CP.strokeText=function(t,x,y,mw){if(mw===undefined&&(this.font||'').indexOf('Cinzel')>=0)mw=clampMW(this,t,x,y);return mw===undefined?oS.call(this,t,x,y):oS.call(this,t,x,y,mw);};
 function rgb(c){if(typeof c!=='string')return null;c=c.trim().toLowerCase();if(c==='white')return[255,255,255];if(c==='gold')return[255,215,0];var m;
  if(c[0]==='#'){var h=c.slice(1);if(h.length===3||h.length===4)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
  if((m=/rgba?\(([^)]+)\)/.exec(c))){var p=m[1].split(',').map(parseFloat);return p;}return null;}
 function gold(c){var v=rgb(c);return !!v&&v[0]>215&&v[1]>165&&(v[2]<170||(v[1]>225&&v[2]>225));}
 CP.fillText=function(t,x,y,mw){var f=this.font||'',m=f.indexOf('Cinzel')>=0&&/(\d+(?:\.\d+)?)px/.exec(f),sz=m?+m[1]:0;
  if(sz<13)return mw===undefined?oF.call(this,t,x,y):oF.call(this,t,x,y,mw);
  if(mw===undefined)mw=clampMW(this,t,x,y);
  this.save();this.lineJoin='round';this.shadowBlur=0;this.strokeStyle='rgba(22,9,4,.95)';this.lineWidth=Math.max(3,sz*0.17);
  if(mw===undefined)this.strokeText(t,x,y);else this.strokeText(t,x,y,mw);
  if(gold(this.fillStyle)){var b=this.textBaseline,top=b==='middle'?y-sz*0.5:(b==='top'||b==='hanging')?y:y-sz*0.8,gr=this.createLinearGradient(0,top,0,top+sz*0.9);
   gr.addColorStop(0,'#fff7d0');gr.addColorStop(0.45,'#ffd65a');gr.addColorStop(0.55,'#e9a92a');gr.addColorStop(1,'#9c5a10');this.fillStyle=gr;}
  if(mw===undefined)oF.call(this,t,x,y);else oF.call(this,t,x,y,mw);this.restore();};})();
function sideUI(){var app=document.getElementById('app')||document.body;if(!app||document.getElementById('pside'))return;var d=document.createElement('div');d.id='pside';
 [['quests','Quests','side_quests'],['map','Bestiary','side_bestiary'],['fusion','Crests','side_crests'],['settings','Settings','side_settings']].forEach(function(b){var e=document.createElement('button');e.type='button';e.className='psb';e.setAttribute('aria-label',b[1]);
  e.innerHTML='<img src="pa/icon/'+b[2]+'.webp" alt=""><span>'+b[1]+'</span>';e.onclick=function(ev){ev.stopPropagation();try{root.tab=b[0];tab=b[0];if(root.Sound&&Sound.play)Sound.play('tap');ui();}catch(x){}};d.appendChild(e);});
 app.appendChild(d);setInterval(function(){var pk=document.getElementById('pick'),pv=pk&&pk.offsetParent!==null&&getComputedStyle(pk).display!=='none',tb=document.getElementById('cftutbar'),tv=tb&&tb.style.display==='flex';
  d.style.display=(typeof tab!=='undefined'&&tab==='battle'&&!pv)?'flex':'none';},300);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sideUI);else sideUI();
/* background: painted night forest, slow drift + foreground parallax + embers */
var embers=[];for(var e=0;e<26;e++)embers.push({x:Math.random(),y:Math.random(),s:0.4+Math.random(),p:Math.random()*7});
function frontM(){if(P.fm)return P.fm;var im=BG.front,nw=im.naturalWidth,nh=im.naturalHeight,c=document.createElement('canvas');c.width=nw;c.height=nh;var k=c.getContext('2d');k.drawImage(im,0,0);k.globalCompositeOperation='destination-in';var gr=k.createLinearGradient(0,0,0,nh*0.5);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.55,'rgba(0,0,0,.6)');gr.addColorStop(1,'rgba(0,0,0,1)');k.fillStyle=gr;k.fillRect(0,0,nw,nh);P.fm=c;return c;}
root.scene=function(){var Wd=root.VW,Hd=root.VH,now=performance.now()/1000,boss=stage()%10===0,bg=boss?BG.fog:BG.night;
 cx.fillStyle='#07040e';cx.fillRect(0,0,Wd,Hd);
 if(ok(bg)){var sc=Math.max(Wd/bg.naturalWidth,Hd/bg.naturalHeight)*1.08,dw=bg.naturalWidth*sc,dh=bg.naturalHeight*sc,rng=dw-Wd,ox=-rng/2+Math.sin(now*0.035)*rng*0.42;
  cx.filter=boss?'brightness(.5) saturate(.8) sepia(.25) hue-rotate(-25deg) contrast(1.15)':'brightness(.72) saturate(1.1) contrast(1.1)';cx.drawImage(bg,ox,(Hd-dh)*0.55,dw,dh);cx.filter='none';
  if(ok(BG.front)){var fsc=Math.max(Wd/BG.front.naturalWidth,0.6)*1.25,fw=BG.front.naturalWidth*fsc,fh=BG.front.naturalHeight*fsc,fr=fw-Wd,fx=-fr/2+Math.sin(now*0.035)*fr*0.6;
   cx.globalAlpha=0.9;cx.filter='brightness(.22) saturate(.6)';cx.drawImage(frontM(),fx,Hd-fh*0.62,fw,fh);cx.filter='none';cx.globalAlpha=1;}}
 var vg=cx.createRadialGradient(Wd*0.5,Hd*0.45,Wd*0.1,Wd*0.5,Hd*0.55,Math.max(Wd,Hd)*0.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(0.6,'rgba(6,3,14,.35)');vg.addColorStop(1,'rgba(3,1,8,.85)');cx.fillStyle=vg;cx.fillRect(0,0,Wd,Hd);
 if(boss){cx.fillStyle='rgba(120,10,30,.18)';cx.fillRect(0,0,Wd,Hd);}
 var hg=cx.createRadialGradient(Wd*0.3,Hd*0.8,8,Wd*0.3,Hd*0.8,Wd*0.38);hg.addColorStop(0,'rgba(255,170,60,.35)');hg.addColorStop(1,'rgba(255,120,30,0)');cx.fillStyle=hg;cx.fillRect(0,0,Wd,Hd);
 cx.save();cx.globalCompositeOperation='lighter';embers.forEach(function(m){var y=((m.y-now*0.02*m.s)%1+1)%1,x=m.x+Math.sin(now*0.6+m.p)*0.02,a=0.35+0.35*Math.sin(now*2+m.p);cx.fillStyle=boss?'rgba(255,80,90,'+a+')':'rgba(120,220,255,'+a*0.8+')';cx.beginPath();cx.arc(x*Wd,y*Hd,1.2+m.s*1.4,0,7);cx.fill();});cx.restore();};
/* hero: painted art, attack pose for the minotaur, gold aura on level up */
var _dh=root.drawHero;
var RIT=new Image();RIT.src='pa/icon/ritual.webp';
root.drawHero=function(x,y,sq){var now=performance.now(),atk=now<P.heroAtk,lx=atk?12:0,D=isDesk(),f=D?0.82:1.28,fy=y+HFOOT;
 if(ok(RIT)){var r=D?190:250;cx.save();cx.translate(x,fy);cx.scale(1,0.34);cx.rotate(now*0.00035);cx.globalCompositeOperation='lighter';cx.globalAlpha=0.55+0.25*Math.sin(now*0.003);cx.drawImage(RIT,-r/2,-r/2,r,r);cx.rotate(-now*0.0007);cx.globalAlpha*=0.5;cx.drawImage(RIT,-r*0.36,-r*0.36,r*0.72,r*0.72);cx.restore();}
 if(f!==1){cx.save();cx.translate(x,fy);cx.scale(f,f);cx.translate(-x,-fy);}
 if(root.g&&g.s&&g.s.hero==='minotaur'&&atk&&ok(HATK)){var keep=IMG.hero_m_minotaur;IMG.hero_m_minotaur=HATK;_dh(x+lx,y,sq);IMG.hero_m_minotaur=keep;}else _dh(x+lx,y,sq);
 if(f!==1)cx.restore();};
var _ds=root.drawSwarm;
if(_ds)root.drawSwarm=function(c,W2,H2,clock){_ds(c,W2,H2,clock);var el=performance.now()-P.aura,a=FX.aura;if(P.aura&&a&&el<a.d.n/a.d.fps*1000&&root.hero){c.save();c.globalCompositeOperation='lighter';drawCell(c,a,frameOf(a,el),hero.x,hero.y+40,2.0,false);c.restore();}};
/* audio: sampled music + sfx, starts on first tap, obeys the saved Sound/Music switches */
var S=root.Sound;if(S){
 var ext=(new Audio().canPlayType('audio/ogg; codecs="vorbis"'))?'ogg':'mp3',actx=null,buf={},unlocked=false,want=null,cur=null;
 var MAP={hit:'hit',crit:'crit',coin:'coin',gem:'coin',buy:'coin',level:'level',tap:'click',boss:'bossroar',bossdown:'level',magic:'magic',heal:'magic',dodge:'swing'};
 var MUS={adventure:new Audio(),boss:new Audio()};MUS.adventure.src='pa/snd/battle.'+ext;MUS.boss.src='pa/snd/boss.'+ext;
 Object.keys(MUS).forEach(function(k){MUS[k].loop=true;MUS[k].preload='auto';MUS[k].volume=k==='boss'?0.5:0.42;});
 var oPlay=S.play;
 try{var SET0=JSON.parse(localStorage.tcset||'{"sfx":1,"music":1}');S.on=!!SET0.sfx;S.musicOn=!!SET0.music;}catch(e){}
 function unlock(){if(unlocked)return;unlocked=true;try{actx=new (root.AudioContext||root.webkitAudioContext)();}catch(e){}
  if(actx)['hit','crit','coin','level','click','bossroar','magic','swing'].forEach(function(n){fetch('pa/snd/'+n+'.'+ext).then(function(r){return r.arrayBuffer();}).then(function(b){return new Promise(function(res,rej){actx.decodeAudioData(b,res,rej);});}).then(function(d){buf[n]=d;}).catch(function(){});});
  if(S.musicOn)S.startMusic(want||(stage()%10===0?'boss':'adventure'));}
 ['pointerdown','keydown','touchstart'].forEach(function(ev){document.addEventListener(ev,unlock,{capture:true,passive:true});});
 S.play=function(name){if(!S.on||root.CF_MUTE)return;var k=MAP[name];if(k&&buf[k]&&actx){if(actx.state==='suspended')actx.resume();var src=actx.createBufferSource(),gn=actx.createGain();gn.gain.value=k==='click'?0.5:0.7;src.buffer=buf[k];src.connect(gn);gn.connect(actx.destination);src.start();return;}if(unlocked&&!k)oPlay.call(S,name);};
 S.startMusic=function(name){var k=name==='boss'?'boss':'adventure';want=k;if(!S.musicOn||root.CF_MUTE||!unlocked)return;if(cur===k&&!MUS[k].paused)return;Object.keys(MUS).forEach(function(n){if(n!==k)MUS[n].pause();});cur=k;S.track=k;var pr=MUS[k].play();if(pr&&pr.catch)pr.catch(function(){});};
 S.stopMusic=function(){Object.keys(MUS).forEach(function(n){MUS[n].pause();});cur=null;S.track=null;};
 S.setMusic=function(v){S.musicOn=!!v;if(!v)S.stopMusic();else S.startMusic(want||'adventure');};
 setInterval(function(){if(!unlocked||!S.musicOn)return;var b=stage()%10===0;if(b&&cur!=='boss')S.startMusic('boss');else if(!b&&cur==='boss')S.startMusic('adventure');},1000);
 P.audio={ext:ext,buf:buf,MUS:MUS};
}
/* chapter bar fill */
setInterval(function(){var k=document.getElementById('kills'),gh=document.getElementById('goalhud');if(!k||!gh)return;var m=/(\d+)\/(\d+)/.exec(k.textContent||'');if(m)gh.style.setProperty('--p',Math.min(1,(+m[1])/Math.max(1,+m[2])));},250);
})(window);
