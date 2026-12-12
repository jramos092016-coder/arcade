/* Save the Flamingo - Sunny Side Studios. Draw one line, keep the flamingo safe for 5 seconds. */
(function(){'use strict';
var M=Matter,Engine=M.Engine,Bodies=M.Bodies,Body=M.Body,Comp=M.Composite,Events=M.Events;
var SW=800,SH=1100,GY=1000,TH=16,RUN=5;
var cv=document.getElementById('cv'),cx=cv.getContext('2d'),ui=document.getElementById('ui');
var DPR=1,CW=0,CH=0,sc=1,ox=0,oy=0;
var STR={title:'Save the Flamingo',play:'Play',levels:'Levels',tut_draw:'Draw a line to shield her!',tut_hold:'Keep her safe for 5 seconds!',tut_ink:'Less ink = more stars!',tut_tap:'Tap to keep going',skip:'Skip',retry_hint:'Almost! Cover her head.',hint_sprinkler:'Sprinklers splash! Block the water.',hint_rain:'Rain cloud! Make her a roof.',hint_coconut:'Coconuts fall! Shield from above.',hint_bees:'Bees chase her! Box them out.',hint_gator:'Gator lunges! Build a wall.',hint_wind:'Wind gusts push your line!',hint_two:'Two flamingos! Save them both.',paused:'Paused',resume:'Resume',restart:'Restart',music:'Music',sound:'Sound',howto:'How to play',howto1:'Draw one line',howto2:'Hazards start',howto3:'Safe for 5 seconds',howto4:'Less ink, more stars',replay_tut:'Play tutorial',close:'Close',next:'Next',again:'Try again',level:'Level',done:'All 40 saved! You are a hero!'};
function T(k){return STR[k]||k;}
try{fetch('strings-en.json').then(function(r){return r.json();}).then(function(j){for(var k in j)STR[k]=j[k];}).catch(function(){});}catch(e){}
var SAVE=(function(){try{return JSON.parse(localStorage.getItem('stf_save')||'{}')||{};}catch(e){return {};}})();
SAVE.stars=SAVE.stars||{};SAVE.seen=SAVE.seen||{};if(SAVE.music===undefined)SAVE.music=1;if(SAVE.sfx===undefined)SAVE.sfx=1;
function save(){try{localStorage.setItem('stf_save',JSON.stringify(SAVE));}catch(e){}}
var A=window.STFA||{progress:function(){},design:function(){}},P=window.Portal||{start:function(){},stop:function(){},loaded:function(){},happy:function(){},midgame:function(){return Promise.resolve(false);}};
/* ---------- images ---------- */
var IMG={};['flamingo','flamingo_happy','flamingo_sad','gator','bee','coconut','sprinkler','palm','cloud','log','bg_backyard','bg_marsh','bg_beach'].forEach(function(k){var i=new Image();i.src='img/'+k+'.webp';IMG[k]=i;});
function ok(i){return i&&i.complete&&i.naturalWidth>0;}
/* ---------- audio ---------- */
var AC=null,BUF={},master=null,unlocked=false,buzzO=null,buzzG=null;
var ext=(function(){try{return new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';}catch(e){return 'mp3';}})();
var music=new Audio('snd/music.'+ext);music.loop=true;music.volume=0.42;music.preload='auto';
function unlock(){if(unlocked)return;unlocked=true;try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0.9;master.connect(AC.destination);}catch(e){AC=null;}
 if(AC)['click','splash','solid','bonk','chomp','pop','boing','win','star','lose','bell'].forEach(function(n){fetch('snd/'+n+'.'+ext).then(function(r){return r.arrayBuffer();}).then(function(b){return new Promise(function(res,rej){AC.decodeAudioData(b,res,rej);});}).then(function(d){BUF[n]=d;}).catch(function(){});});
 playMusic();}
function playMusic(){if(SAVE.music&&unlocked&&!document.hidden&&!adMuted){var p=music.play();if(p&&p.catch)p.catch(function(){});}else music.pause();}
var adMuted=false;
function sfx(n,vol,rate){if(!SAVE.sfx||!AC||!BUF[n]||adMuted)return;try{var s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];s.playbackRate.value=rate||1;g.gain.value=vol===undefined?0.8:vol;s.connect(g);g.connect(master);s.start();}catch(e){}}
function blip(f,d,type,vol,f2){if(!SAVE.sfx||!AC||adMuted)return;try{var o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol||0.12,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.02);}catch(e){}}
function whoosh(){if(!SAVE.sfx||!AC||adMuted)return;try{var n=AC.sampleRate*0.7,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);var s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=700;g.gain.value=0.25;s.connect(f);f.connect(g);g.connect(master);s.start();}catch(e){}}
function buzz(level){if(!AC)return;try{if(!buzzO){buzzO=AC.createOscillator();buzzO.type='sawtooth';buzzO.frequency.value=190;var lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=22;lg.gain.value=25;lfo.connect(lg);lg.connect(buzzO.frequency);lfo.start();buzzG=AC.createGain();buzzG.gain.value=0;var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=900;buzzO.connect(f);f.connect(buzzG);buzzG.connect(master);buzzO.start();}
 buzzG.gain.setTargetAtTime(SAVE.sfx&&!adMuted?Math.min(0.05,level*0.012):0,AC.currentTime,0.08);}catch(e){}}
document.addEventListener('visibilitychange',function(){playMusic();if(AC){if(document.hidden)AC.suspend();else AC.resume();}});
window.addEventListener('pointerdown',unlock,{capture:true});window.addEventListener('keydown',unlock,{capture:true});
/* ---------- levels ---------- */
function spr(x,d,a0,a1,r,v,t){return {k:'sprinkler',x:x,d:d,a0:a0,a1:a1,r:r,v:v,t:t||0};}
function rain(x,r,sp){return {k:'rain',x:x,r:r||34,sp:sp===undefined?60:sp};}
function coco(x,ts){return {k:'coconut',x:x,ts:ts};}
function bees(x,y,n){return {k:'bees',x:x,y:y,n:n};}
function gator(d,t){return {k:'gator',d:d,t:t||0.5};}
function wind(d){return {k:'wind',d:d};}
var LV=[
 {bg:'backyard',fl:[[330]],hz:[spr(700,-1,25,50,18,13)]},
 {bg:'backyard',fl:[[470]],hz:[spr(90,1,25,55,20,14)]},
 {bg:'backyard',fl:[[400,760]],pl:[[400,760,260]],hz:[spr(700,-1,30,70,22,16)]},
 {bg:'backyard',fl:[[400]],hz:[spr(80,1,25,60,18,14),spr(720,-1,25,60,18,14)]},
 {bg:'backyard',fl:[[440]],hz:[spr(120,1,40,75,24,18),spr(740,-1,10,30,16,9)]},
 {bg:'backyard',fl:[[400]],hz:[rain(220)]},
 {bg:'backyard',fl:[[300]],hz:[rain(560),spr(720,-1,20,50,18,14)]},
 {bg:'backyard',fl:[[500]],hz:[rain(200),rain(660)]},
 {bg:'backyard',fl:[[420]],hz:[rain(420,26,0),spr(80,1,25,55,16,13)]},
 {bg:'backyard',fl:[[560,700]],pl:[[560,700,220]],hz:[rain(300),spr(80,1,35,70,20,17)]},
 {bg:'beach',fl:[[400]],hz:[coco(400,[0.6])]},
 {bg:'beach',fl:[[380]],hz:[coco(380,[0.4,1.4,2.4])]},
 {bg:'beach',fl:[[540]],hz:[coco(560,[0.5,1.5,2.5,3.5]),spr(90,1,25,55,18,14)]},
 {bg:'beach',fl:[[320]],hz:[coco(300,[0.5,1.3,2.1,2.9,3.7]),rain(600)]},
 {bg:'beach',fl:[[400]],hz:[coco(250,[0.4,1.6,2.8,4]),coco(560,[1,2.2,3.4])]},
 {bg:'backyard',fl:[[300]],hz:[bees(740,520,3)]},
 {bg:'backyard',fl:[[480]],hz:[bees(60,440,5)]},
 {bg:'backyard',fl:[[400]],hz:[bees(60,480,3),bees(740,480,3)]},
 {bg:'backyard',fl:[[350]],hz:[bees(740,420,4),rain(350,24,0)]},
 {bg:'beach',fl:[[450]],hz:[bees(60,500,4),coco(450,[0.8,2,3.2])]},
 {bg:'marsh',fl:[[300]],hz:[gator(1)]},
 {bg:'marsh',fl:[[520]],hz:[gator(-1)]},
 {bg:'marsh',fl:[[400]],hz:[gator(1),spr(80,1,25,55,18,14)]},
 {bg:'marsh',fl:[[450]],hz:[gator(-1),bees(740,460,3)]},
 {bg:'marsh',fl:[[380]],hz:[gator(1,1),coco(380,[0.6,1.8,3])]},
 {bg:'marsh',fl:[[400]],hz:[wind(1),rain(400,30,0)]},
 {bg:'backyard',fl:[[420]],hz:[wind(-1),spr(720,-1,20,55,20,15)]},
 {bg:'backyard',fl:[[400]],hz:[wind(1),bees(60,460,4)]},
 {bg:'beach',fl:[[400]],hz:[wind(-1),coco(420,[0.5,1.5,2.5,3.5])]},
 {bg:'marsh',fl:[[450]],hz:[wind(1),gator(-1)]},
 {bg:'backyard',fl:[[250],[560]],hz:[spr(740,-1,20,55,20,15)]},
 {bg:'backyard',fl:[[260],[540]],hz:[rain(400,40,0)]},
 {bg:'beach',fl:[[240,780],[560,780]],pl:[[240,780,180],[560,780,180]],hz:[coco(240,[0.5,2,3.5]),coco(560,[1.2,2.7,4.2])]},
 {bg:'backyard',fl:[[300],[520]],hz:[bees(740,460,4)]},
 {bg:'marsh',fl:[[300],[500]],hz:[gator(1)]},
 {bg:'marsh',fl:[[400]],hz:[gator(-1),rain(450,26,0),spr(740,-1,25,55,18,14)]},
 {bg:'beach',fl:[[420]],hz:[bees(60,420,4),coco(420,[0.6,1.8,3]),wind(1)]},
 {bg:'marsh',fl:[[300],[520]],hz:[rain(400,34,0),gator(1)]},
 {bg:'marsh',fl:[[400]],hz:[gator(1),gator(-1,1.3),rain(400,24,0)]},
 {bg:'beach',fl:[[300],[500]],hz:[gator(1,1),bees(60,440,3),coco(400,[1,2.5]),rain(400,20,0)]}];
LV.forEach(function(L,i){var n=i+1;if(!L.ink){var b=1180-n*12;if(L.fl.length>1)b+=380;L.hz.forEach(function(h){if(h.k==='gator')b+=140;if(h.k==='bees'&&h.n>4)b+=60;});L.ink=Math.max(650,b);}L.ink=Math.round(L.ink*1.4);});
var KIND_NAME={sprinkler:'sprinkler',rain:'rain',coconut:'coconut',bees:'bees',gator:'gator',wind:'wind'};
/* ---------- world ---------- */
var engine=Engine.create();engine.gravity.y=1.1;engine.positionIterations=8;engine.velocityIterations=6;
var world=engine.world,lvl=1,L=null,state='menu',fls=[],plats=[],hz=[],drops=[],stroke=null,lineB=null,linePts=null,inkUsed=0,tRun=0,tState=0,shake=0,lastSec=0,parts=[],hint=null,tut=null,winsSinceAd=0,flMood='idle',hitCool=0;
var CAT_W=1,CAT_D=2,CAT_H=4;
function clearWorld(){Comp.clear(world,false);fls=[];plats=[];hz=[];drops=[];stroke=null;lineB=null;linePts=null;parts=[];}
function loadLevel(n,opts){opts=opts||{};lvl=Math.max(1,Math.min(LV.length,n));L=LV[lvl-1];clearWorld();
 Comp.add(world,Bodies.rectangle(SW/2,GY+150,SW*4,300,{isStatic:true,label:'ground',friction:1,frictionStatic:2,collisionFilter:{category:CAT_W,mask:CAT_W|CAT_D|CAT_H}}));
 (L.pl||[]).forEach(function(p){var b=Bodies.rectangle(p[0],p[1]+20,p[2],40,{isStatic:true,label:'plat',friction:1,frictionStatic:2,collisionFilter:{category:CAT_W,mask:CAT_W|CAT_D|CAT_H}});b.w=p[2];plats.push(b);Comp.add(world,b);});
 L.fl.forEach(function(f){var y=(f[1]||GY);var b=Bodies.rectangle(f[0],y-110,108,216,{label:'fl',friction:1,frictionStatic:2,density:0.006,restitution:0,collisionFilter:{category:CAT_W,mask:CAT_W|CAT_D|CAT_H}});Body.setInertia(b,Infinity);b.home={x:f[0],y:y};fls.push(b);Comp.add(world,b);});
 hz=L.hz.map(function(h){var o={};for(var k in h)o[k]=h[k];o.st=0;o.acc=0;o.spawned=0;o.bodies=[];if(o.k==='rain'){o.cx=o.x;}if(o.k==='bees'){o.idle=[];for(var i=0;i<o.n;i++)o.idle.push({a:Math.random()*7,r:20+Math.random()*30});}if(o.k==='gator'){o.gx=o.d>0?SW+90:-90;}return o;});
 inkUsed=0;tRun=0;lastSec=0;flMood='idle';state='draw';tState=0;shake=0;hint=null;
 setInk();hud(true);closeOverlay();
 var kinds={};L.hz.forEach(function(h){kinds[h.k]=1;});if(L.fl.length>1)kinds.two=1;
 if(opts.tutorial||(!SAVE.tut&&lvl===1)){startTut();}
 else{for(var k in kinds){if(!SAVE.seen[k]){SAVE.seen[k]=1;save();showHint(k);A.design('hint_'+k);break;}}}
 A.progress('start',lvl);P.start();}
/* ---------- hazards: spawn & update ---------- */
function addDrop(x,y,vx,vy,src){var b=Bodies.circle(x,y,10,{label:'haz',kind:'drop',src:src||'sprinkler',density:0.0008,frictionAir:0.004,restitution:0.25,collisionFilter:{category:CAT_D,mask:CAT_W}});Body.setVelocity(b,{x:vx,y:vy});b.born=tRun;drops.push(b);Comp.add(world,b);}
function flTarget(p){var best=fls[0],bd=1e9;fls.forEach(function(f){var d=Math.hypot(f.position.x-p.x,f.position.y-p.y);if(d<bd){bd=d;best=f;}});return best;}
function updHaz(dt){var active=state==='run';var nb=0;
 hz.forEach(function(h){h.st+=dt;
  if(h.k==='sprinkler'){if(active&&tRun>0.25+h.t){h.acc+=dt*h.r;while(h.acc>=1){h.acc-=1;var a=(h.a0+(h.a1-h.a0)*(0.5+0.5*Math.sin(tRun*2.4+h.x)))*Math.PI/180,v=h.v*(0.9+Math.random()*0.2);addDrop(h.x+h.d*22,GY-165,Math.cos(a)*v*h.d,-Math.sin(a)*v);}}}
  else if(h.k==='rain'){var tx=fls.length?fls[0].position.x:400;if(active){h.cx+=(tx-h.cx)*Math.min(1,dt*h.sp/200);if(tRun>0.3){h.acc+=dt*h.r;while(h.acc>=1){h.acc-=1;addDrop(h.cx+(Math.random()-0.5)*250,240,(Math.random()-0.5)*0.6,4+Math.random()*2,'rain');}}}}
  else if(h.k==='coconut'){if(active){while(h.spawned<h.ts.length&&tRun>=h.ts[h.spawned]){var b=Bodies.circle(h.x+(h.spawned%3-1)*56,240,40,{label:'haz',kind:'coconut',density:0.004,restitution:0.35,friction:0.4,collisionFilter:{category:CAT_H,mask:CAT_W|CAT_H}});Body.setVelocity(b,{x:(Math.random()-0.5)*1.5,y:1});Body.setAngularVelocity(b,(Math.random()-0.5)*0.2);h.bodies.push(b);Comp.add(world,b);h.spawned++;blip(520,0.25,'triangle',0.08,260);}}}
  else if(h.k==='bees'){if(active){while(h.spawned<h.n&&tRun>=0.3+h.spawned*0.22){var b=Bodies.circle(h.x,h.y+(h.spawned%2?18:-18),22,{label:'haz',kind:'bee',density:0.0016,frictionAir:0.06,restitution:0.5,collisionFilter:{category:CAT_H,mask:CAT_W|CAT_H}});b.ph=Math.random()*7;h.bodies.push(b);Comp.add(world,b);h.spawned++;}
    h.bodies.forEach(function(b){var t=flTarget(b.position);if(!t)return;var dx=t.position.x-b.position.x,dy=(t.position.y-40)-b.position.y,d=Math.hypot(dx,dy)||1,g=engine.gravity.y*engine.gravity.scale*b.mass;
     Body.applyForce(b,b.position,{x:dx/d*b.mass*0.00055+Math.cos(h.st*9+b.ph)*b.mass*0.0003,y:-g+dy/d*b.mass*0.00055+Math.sin(h.st*11+b.ph)*b.mass*0.0003});
     var sp=Math.hypot(b.velocity.x,b.velocity.y);if(sp>6.5)Body.setVelocity(b,{x:b.velocity.x*6.5/sp,y:b.velocity.y*6.5/sp});});nb+=h.bodies.length;}}
  else if(h.k==='gator'){if(active){if(!h.body&&tRun>=h.t*0.5){h.body=Bodies.rectangle(h.gx,GY-56,290,108,{label:'haz',kind:'gator',density:0.003,friction:0.25,frictionAir:0.015,collisionFilter:{category:CAT_H,mask:CAT_W|CAT_H}});Body.setInertia(h.body,Infinity);Comp.add(world,h.body);h.next=h.t;}
    if(h.body&&tRun>=h.next){h.next+=1.6;Body.setVelocity(h.body,{x:-h.d*9.5,y:-3.5});sfx('chomp',0.7,1+Math.random()*0.1);}}}
  else if(h.k==='wind'){if(active&&tRun>0.8){var ph=(tRun-0.8)%2;if(ph<dt&&tRun<RUN){whoosh();h.gust=0.7;}if(h.gust>0){h.gust-=dt;if(lineB)Body.applyForce(lineB,lineB.position,{x:h.d*lineB.mass*0.0011,y:0});for(var i=0;i<2;i++)parts.push({t:'leaf',x:h.d>0?-20:SW+20,y:200+Math.random()*760,vx:h.d*(9+Math.random()*5),vy:(Math.random()-0.5)*2,life:1.4,max:1.4,s:8+Math.random()*6,r:Math.random()*7,c:Math.random()<0.5?'#7cc04a':'#e8b04a'});}}}
 });
 buzz(state==='run'||state==='win'?nb:0);
 for(var i=drops.length-1;i>=0;i--){var d=drops[i];if(d.dead||d.position.y>SH+100||d.position.x<-200||d.position.x>SW+200||tRun-d.born>3.5){Comp.remove(world,d);drops.splice(i,1);}}}
/* ---------- collisions ---------- */
Events.on(engine,'collisionStart',function(e){e.pairs.forEach(function(p){var a=p.bodyA.parent||p.bodyA,b=p.bodyB.parent||p.bodyB;
 [[a,b],[b,a]].forEach(function(q){var x=q[0],y=q[1];
  if(x.label==='fl'&&y.label==='haz'&&state==='run'){lose(x,y);}
  else if(x.label==='haz'&&y.label==='line'){var pt=p.collision&&p.collision.supports&&p.collision.supports[0]||x.position;
   if(x.kind==='drop'){x.dead=true;splash(pt.x,pt.y,3);if(hitCool<=0){blip(900+Math.random()*500,0.06,'sine',0.05);hitCool=0.05;}}
   else{sparks(pt.x,pt.y,8,'#fff6a0');if(x.kind==='coconut'){sfx('bonk',0.8,0.9+Math.random()*0.2);shake=Math.max(shake,5);}else if(x.kind==='bee'){if(hitCool<=0){sfx('boing',0.35,1.4+Math.random()*0.3);hitCool=0.12;}}else if(x.kind==='gator'){sfx('bonk',0.9,0.7);shake=8;}addPop(pt.x,pt.y-20,['Blocked!','Boing!','Nice!'][Math.floor(Math.random()*3)]);}}
  else if(x.label==='haz'&&x.kind==='drop'&&(y.label==='ground'||y.label==='plat')){x.dead=true;splash(x.position.x,x.position.y,2);}
  else if(x.label==='haz'&&x.kind==='coconut'&&y.label==='ground'&&Math.abs(x.velocity.y)>3){sfx('bonk',0.4,0.8);}
 });});});
/* ---------- particles ---------- */
function sparks(x,y,n,c){for(var i=0;i<n;i++){var a=Math.random()*7,v=2+Math.random()*5;parts.push({t:'spark',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,life:0.6+Math.random()*0.4,max:1,s:6+Math.random()*8,c:c||'#fff'});}}
function splash(x,y,n){for(var i=0;i<n;i++){parts.push({t:'drop',x:x,y:y,vx:(Math.random()-0.5)*5,vy:-2-Math.random()*4,life:0.45,max:0.45,s:3+Math.random()*3});}}
var CONF=['#ff5fa2','#ffb347','#ffe14d','#7ee36b','#7fd8ff','#b48cff'];
function confetti(x,y,n,spd){for(var i=0;i<n;i++){var a=-Math.PI/2+(Math.random()-0.5)*2.4,v=(spd||14)*(0.5+Math.random()*0.7);parts.push({t:'conf',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:2.2,max:2.2,s:8+Math.random()*8,r:Math.random()*7,vr:(Math.random()-0.5)*0.4,c:CONF[i%CONF.length]});}}
function addPop(x,y,txt,big){parts.push({t:'text',x:x,y:y,vx:0,vy:big?-0.6:-1.4,life:big?1:0.8,max:big?1:0.8,txt:txt,s:big?150:34});}
function updParts(dt){for(var i=parts.length-1;i>=0;i--){var q=parts[i];q.life-=dt;if(q.life<=0){parts.splice(i,1);continue;}q.x+=q.vx*dt*60;q.y+=q.vy*dt*60;if(q.t==='conf'){q.vy+=0.35*dt*60;q.vx*=0.985;q.r+=q.vr;}else if(q.t==='spark'||q.t==='drop'){q.vy+=0.3*dt*60;}else if(q.t==='leaf'){q.r+=0.2;}}}
/* ---------- input / drawing ---------- */
function toStage(e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left-ox)/sc,y:(e.clientY-r.top-oy)/sc};}
function blocked(p){if(p.y>GY-4||p.y<60||p.x<8||p.x>SW-8)return true;for(var i=0;i<fls.length;i++){var b=fls[i].bounds;if(p.x>b.min.x-10&&p.x<b.max.x+10&&p.y>b.min.y-12&&p.y<b.max.y+4)return true;}for(i=0;i<plats.length;i++){b=plats[i].bounds;if(p.x>b.min.x-6&&p.x<b.max.x+6&&p.y>b.min.y-6&&p.y<b.max.y+6)return true;}return false;}
var pid=null,lastTick=0;
cv.addEventListener('pointerdown',function(e){if(state!=='draw'||overlayOpen)return;var p=toStage(e);if(blocked(p))return;pid=e.pointerId;try{cv.setPointerCapture(pid);}catch(x){}stroke={pts:[p],len:0,stop:false};lastTick=0;if(hint){hint=null;bubble(null);}if(tut&&tut.step===1){tut.drawing=true;}});
cv.addEventListener('pointermove',function(e){if(!stroke||e.pointerId!==pid||stroke.stop)return;var p=toStage(e),l=stroke.pts[stroke.pts.length-1],d=Math.hypot(p.x-l.x,p.y-l.y);if(d<7)return;
 var left=L.ink-stroke.len;if(left<=0){stroke.stop=true;return;}if(d>left){p={x:l.x+(p.x-l.x)*left/d,y:l.y+(p.y-l.y)*left/d};d=left;}
 if(blocked(p)){stroke.stop=true;blip(200,0.08,'square',0.04);return;}
 stroke.pts.push(p);stroke.len+=d;inkUsed=stroke.len;setInk();
 if(Math.random()<0.8)parts.push({t:'spark',x:p.x,y:p.y,vx:(Math.random()-0.5)*3,vy:-Math.random()*3,life:0.5,max:0.5,s:5+Math.random()*7,c:CONF[Math.floor(Math.random()*6)]});
 if(stroke.len-lastTick>38){lastTick=stroke.len;blip(420+Math.min(900,stroke.len*0.9),0.07,'triangle',0.05);}});
function endStroke(e){if(!stroke||(e&&e.pointerId!==pid))return;var s=stroke;stroke=null;pid=null;if(s.len<30||s.pts.length<3){inkUsed=0;setInk();if(tut)tut.drawing=false;return;}makeLine(s);}
cv.addEventListener('pointerup',endStroke);cv.addEventListener('pointercancel',endStroke);
function makeLine(s){var pts=s.pts,ps=[];for(var i=0;i<pts.length-1;i++){var a=pts[i],b=pts[i+1],len=Math.hypot(b.x-a.x,b.y-a.y);if(len<1)continue;ps.push(Bodies.rectangle((a.x+b.x)/2,(a.y+b.y)/2,len+TH*0.6,TH,{angle:Math.atan2(b.y-a.y,b.x-a.x)}));}
 lineB=Body.create({parts:ps,label:'line',friction:0.9,frictionStatic:1.5,restitution:0,collisionFilter:{category:CAT_W,mask:CAT_W|CAT_D|CAT_H}});Body.setDensity(lineB,0.006);
 linePts=pts.map(function(p){return {x:p.x-lineB.position.x,y:p.y-lineB.position.y};});lineB.a0=lineB.angle;Comp.add(world,lineB);inkUsed=s.len;setInk();
 sfx('solid',0.7);sparks(lineB.position.x,lineB.position.y,14,'#fff');state='run';tRun=0;lastSec=0;flMood='worried';
 if(tut&&tut.step===1){tut.step=2;bubble(T('tut_hold'),0.2);} }
/* ---------- win / lose ---------- */
function starsFor(){var u=inkUsed/L.ink;return u<=0.45?3:u<=0.75?2:1;}
function win(){state='win';tState=0;flMood='happy';var st=starsFor(),prev=SAVE.stars[lvl]||0;if(st>prev)SAVE.stars[lvl]=st;save();A.progress('complete',lvl);P.stop();P.happy();winsSinceAd++;
 sfx('win',0.8);fls.forEach(function(f){confetti(f.position.x,f.position.y-60,70,16);Body.setVelocity(f,{x:0,y:-9});});shake=4;
 setTimeout(function(){if(state==='win')winCard(st);},900);}
var lastCause='sprinkler';function lose(f,h){if(state!=='run')return;state='lose';lastCause=h.kind==='drop'?(h.src||'sprinkler'):h.kind==='bee'?'bees':(h.kind||'fall');tState=0;flMood='sad';f.sad=true;A.progress('fail',lvl);P.stop();sfx(h.kind==='drop'?'splash':h.kind==='gator'?'chomp':'bonk',0.9);setTimeout(function(){sfx('lose',0.6);},250);shake=10;splash(f.position.x,f.position.y-60,18);sparks(f.position.x,f.position.y-60,10,'#ffb3d1');
 if(tut){setTimeout(function(){loadLevel(lvl,{tutorial:true});bubble(T('retry_hint'),0.2);},1300);return;}
 setTimeout(function(){if(state==='lose')loseCard();},1000);}
/* ---------- tutorial ---------- */
function startTut(){tut={step:1,t:0};A.design('tutorial_start');bubble(T('tut_draw'),0.2);skipBtn(true);}
function endTut(skipped){if(!tut)return;tut=null;SAVE.tut=1;save();A.design(skipped?'tutorial_skip':'tutorial_complete');skipBtn(false);bubble(null);}
function tutPath(){var f=fls[0];if(!f)return [];var x=f.position.x,top=f.bounds.min.y,pts=[];for(var i=0;i<=24;i++){var a=Math.PI*(1-i/24);pts.push({x:x+Math.cos(a)*150,y:top+50-Math.sin(a)*130});}return pts;}
/* ---------- render ---------- */
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);CW=window.innerWidth;CH=window.innerHeight;cv.width=Math.round(CW*DPR);cv.height=Math.round(CH*DPR);
 var top=CW>CH?84:76;sc=Math.min(CW/SW,(CH-top)/(GY-40+70));ox=(CW-SW*sc)/2;oy=CH*0.82-GY*sc;var minOy=top-40*sc;if(oy<minOy)oy=minOy;var maxOy=CH-(GY+40)*sc;if(oy>maxOy&&maxOy>minOy)oy=maxOy;}
window.addEventListener('resize',resize);resize();
var THEME={backyard:{g1:'#7fd35a',g2:'#4fa83e',d:'#8a5a32',img:'bg_backyard'},marsh:{g1:'#9cc25a',g2:'#5f8f3a',d:'#6b4a2a',img:'bg_marsh'},beach:{g1:'#ffe3a0',g2:'#f2c46d',d:'#d9a35a',img:'bg_beach'}};
function drawBG(th,t){var im=IMG[th.img];var gy=oy+GY*sc;
 if(ok(im)){var s=Math.max(CW/im.naturalWidth,CH/im.naturalHeight)*1.06,w=im.naturalWidth*s,h=im.naturalHeight*s,x=(CW-w)/2+Math.sin(t*0.07)*CW*0.01,y=gy-h*0.74;if(y>0)y=0;if(y+h<CH)y=CH-h;cx.drawImage(im,x,y,w,h);}else{cx.fillStyle='#7fd3f7';cx.fillRect(0,0,CW,CH);}
 var sg=cx.createRadialGradient(CW*0.8,CH*0.05,10,CW*0.8,CH*0.05,Math.max(CW,CH)*0.6);sg.addColorStop(0,'rgba(255,245,200,.45)');sg.addColorStop(1,'rgba(255,245,200,0)');cx.fillStyle=sg;cx.fillRect(0,0,CW,CH);
 /* painted ground band */
 cx.save();var gr=cx.createLinearGradient(0,gy,0,CH);gr.addColorStop(0,th.g1);gr.addColorStop(0.18,th.g2);gr.addColorStop(1,th.d);cx.fillStyle=gr;cx.beginPath();cx.moveTo(0,CH);cx.lineTo(0,gy+6*sc);
 for(var x=0;x<=CW+20;x+=18){cx.quadraticCurveTo(x+9,gy-7*sc*(1+Math.sin(x*0.07)),x+18,gy+2*sc);}cx.lineTo(CW,CH);cx.closePath();cx.fill();
 cx.strokeStyle='rgba(255,255,255,.35)';cx.lineWidth=4*sc;cx.beginPath();cx.moveTo(0,gy+6*sc);cx.lineTo(CW,gy+6*sc);cx.stroke();
 cx.fillStyle='rgba(0,0,0,.08)';for(x=10;x<CW;x+=46){cx.beginPath();cx.ellipse(x+(x*7)%23,gy+40*sc+(x*13)%60*sc,10*sc,4*sc,0,0,7);cx.fill();}cx.restore();}
function sprite(im,x,y,h,flip,ax,ay,rot){if(!ok(im))return;var w=h*im.naturalWidth/im.naturalHeight;cx.save();cx.translate(x,y);if(rot)cx.rotate(rot);if(flip)cx.scale(-1,1);cx.drawImage(im,-w*(ax===undefined?0.5:ax),-h*(ay===undefined?1:ay),w,h);cx.restore();}
function shadow(x,y,w){cx.fillStyle='rgba(40,20,0,.22)';cx.beginPath();cx.ellipse(x,y,w,w*0.22,0,0,7);cx.fill();}
function linePath(pts){cx.beginPath();cx.moveTo(pts[0].x,pts[0].y);for(var i=1;i<pts.length-1;i++){var mx=(pts[i].x+pts[i+1].x)/2,my=(pts[i].y+pts[i+1].y)/2;cx.quadraticCurveTo(pts[i].x,pts[i].y,mx,my);}cx.lineTo(pts[pts.length-1].x,pts[pts.length-1].y);}
function drawLine(pts,t,ghost){if(!pts||pts.length<2)return;cx.save();cx.lineCap='round';cx.lineJoin='round';
 cx.shadowColor='rgba(255,255,255,.9)';cx.shadowBlur=18;cx.strokeStyle='#6a2a7a';cx.lineWidth=TH+8;linePath(pts);cx.stroke();cx.shadowBlur=0;
 var b={x0:1e9,x1:-1e9};pts.forEach(function(p){b.x0=Math.min(b.x0,p.x);b.x1=Math.max(b.x1,p.x);});var g=cx.createLinearGradient(b.x0,0,b.x1+1,0);var o=(((t*0.3)%1)+1)%1;
 for(var i=0;i<6;i++)g.addColorStop(Math.min(1,Math.max(0,((i/6+o)%1))),CONF[i]);cx.strokeStyle=g;cx.lineWidth=TH;linePath(pts);cx.stroke();
 cx.strokeStyle='rgba(255,255,255,.55)';cx.lineWidth=4;cx.setLineDash([2,14]);cx.lineDashOffset=-t*60;linePath(pts);cx.stroke();cx.restore();}
function hand(x,y,s,press){cx.save();cx.translate(x,y);cx.scale(s,s);cx.rotate(-0.35);cx.fillStyle='#fff';cx.strokeStyle='#5a3a1a';cx.lineWidth=5;
 cx.beginPath();cx.arc(0,0,press?22:16,0,7);cx.fillStyle='rgba(255,95,162,.35)';cx.fill();cx.fillStyle='#fff';
 cx.beginPath();cx.roundRect?cx.roundRect(-9,-4,18,64,9):cx.rect(-9,-4,18,64);cx.fill();cx.stroke();cx.beginPath();cx.ellipse(8,72,30,34,0,0,7);cx.fill();cx.stroke();cx.beginPath();cx.roundRect?cx.roundRect(-9,-4,18,40,9):cx.rect(-9,-4,18,40);cx.fill();cx.restore();}
function drawWorld(t,dt){var th=THEME[L?L.bg:'backyard'];drawBG(th,t);if(!L)return;
 cx.save();var sx=0,sy=0;if(shake>0){sx=(Math.random()-0.5)*shake;sy=(Math.random()-0.5)*shake;}cx.translate(ox+sx,oy+sy);cx.scale(sc,sc);
 /* back hazards */
 hz.forEach(function(h){if(h.k==='coconut'){sprite(IMG.palm,h.x,-40,450,false,0.5,0);if(state==='draw'||h.spawned<h.ts.length){for(var i=h.spawned;i<h.ts.length&&i<3;i++)sprite(IMG.coconut,h.x+(i%3-1)*56,270+Math.sin(t*3+i)*2,80,false,0.5,1);}}});
 plats.forEach(function(p){shadow(p.position.x,p.position.y+40,p.w*0.4);sprite(IMG.log,p.position.x,p.position.y+4,Math.max(64,p.w*0.3),false,0.5,0.5);});
 hz.forEach(function(h){if(h.k==='sprinkler'){shadow(h.x,GY+2,62);sprite(IMG.sprinkler,h.x,GY+8,170+Math.sin(t*10)*3,h.d<0,0.5,1);}
  else if(h.k==='bees'&&(state==='draw'||h.spawned<h.n)){for(var i=h.spawned;i<h.n;i++){var q=h.idle[i];sprite(IMG.bee,h.x+Math.cos(t*3+q.a)*q.r,h.y+Math.sin(t*4+q.a)*q.r*0.6,64,h.x<SW/2,0.5,0.5);}}
  else if(h.k==='gator'&&!h.body&&state==='draw'){sprite(IMG.gator,h.d>0?SW-90:90,GY+6,170,h.d<0,0.5,1);}
  else if(h.k==='wind'&&state==='draw'){cx.save();cx.strokeStyle='rgba(255,255,255,.7)';cx.lineWidth=6;cx.lineCap='round';for(var j=0;j<3;j++){var y0=300+j*90,xx=(h.d>0?60:SW-60)+Math.sin(t*3+j)*10;cx.beginPath();cx.moveTo(xx,y0);cx.quadraticCurveTo(xx+h.d*60,y0-20,xx+h.d*110,y0);cx.stroke();}cx.restore();}});
 /* flamingos */
 fls.forEach(function(f,i){var im=flMood==='happy'?IMG.flamingo_happy:(f.sad?IMG.flamingo_sad:IMG.flamingo);var bob=state==='draw'||flMood==='worried'?Math.sin(t*(flMood==='worried'?9:3)+i)*0.025:0;var bx=f.position.x,by=f.bounds.max.y+4;shadow(bx,f.home.y+2,64);
  cx.save();cx.translate(bx,by);cx.scale(1-bob*0.5,1+bob);sprite(im,0,0,flMood==='happy'?266:256,f.position.x>SW/2,0.5,1);cx.restore();
  if(state==='run'&&flMood==='worried'&&Math.sin(t*6)>0.6){cx.fillStyle='#7fd8ff';cx.beginPath();cx.arc(bx+(f.position.x>SW/2?-38:38),f.bounds.min.y+20,6,0,7);cx.fill();}});
 /* line */
 if(lineB&&linePts){var c=Math.cos(lineB.angle-lineB.a0),s=Math.sin(lineB.angle-lineB.a0),pp=lineB.position;drawLine(linePts.map(function(p){return {x:pp.x+p.x*c-p.y*s,y:pp.y+p.x*s+p.y*c};}),t);}
 if(stroke)drawLine(stroke.pts,t);
 /* dynamic hazards */
 hz.forEach(function(h){if(h.k==='rain'){var cy=150+Math.sin(t*1.5)*6;cx.save();if(state==='run'){cx.globalAlpha=1;}sprite(IMG.cloud,h.cx,cy,210,false,0.5,0.5);cx.restore();}
  else if(h.k==='coconut'){h.bodies.forEach(function(b){shadow(b.position.x,GY+2,32*Math.max(0.3,1-(GY-b.position.y)/900));sprite(IMG.coconut,b.position.x,b.position.y,86,false,0.5,0.5,b.angle);});}
  else if(h.k==='bees'){h.bodies.forEach(function(b){sprite(IMG.bee,b.position.x,b.position.y,66,b.velocity.x>0,0.5,0.5,Math.sin(t*20+b.ph)*0.12);});}
  else if(h.k==='gator'&&h.body){var g=h.body;shadow(g.position.x,GY+2,120);sprite(IMG.gator,g.position.x,g.bounds.max.y+40,190,h.d<0,0.5,1,Math.max(-0.15,Math.min(0.15,g.velocity.y*0.03))*(h.d<0?-1:1));}});
 cx.fillStyle='#5cc8ff';cx.strokeStyle='rgba(255,255,255,.8)';cx.lineWidth=2;drops.forEach(function(d){cx.beginPath();cx.ellipse(d.position.x,d.position.y,9,12,Math.atan2(d.velocity.y,d.velocity.x)+Math.PI/2,0,7);cx.fill();cx.stroke();});
 /* particles */
 parts.forEach(function(q){var a=Math.max(0,q.life/q.max);cx.save();cx.globalAlpha=Math.min(1,a*1.5);
  if(q.t==='spark'){cx.translate(q.x,q.y);cx.rotate(q.life*6);cx.fillStyle=q.c;star4(q.s*a+2);}
  else if(q.t==='drop'){cx.fillStyle='#8fdcff';cx.beginPath();cx.arc(q.x,q.y,q.s,0,7);cx.fill();}
  else if(q.t==='conf'){cx.translate(q.x,q.y);cx.rotate(q.r);cx.fillStyle=q.c;cx.fillRect(-q.s/2,-q.s/4,q.s,q.s/2);}
  else if(q.t==='leaf'){cx.translate(q.x,q.y);cx.rotate(q.r);cx.fillStyle=q.c;cx.beginPath();cx.ellipse(0,0,q.s,q.s*0.45,0,0,7);cx.fill();}
  else if(q.t==='text'){var k=1+(1-a)*0.3,big=q.s>100;cx.translate(q.x,q.y);var sc2=big?(a>0.8?1+(a-0.8)*3:1):k;cx.scale(sc2,sc2);cx.font='700 '+q.s+'px Fredoka,system-ui,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=q.s*0.16;cx.strokeStyle='#fff';cx.strokeText(q.txt,0,0);cx.fillStyle=big?'#ff5fa2':'#ff8a3b';cx.fillText(q.txt,0,0);}
  cx.restore();});
 /* tutorial guide */
 if(tut&&tut.step===1&&state==='draw'&&!stroke){var tp=tutPath();cx.save();cx.setLineDash([4,18]);cx.lineCap='round';cx.strokeStyle='rgba(255,255,255,.95)';cx.lineWidth=12;linePath(tp);cx.stroke();cx.restore();
  var k=(t*0.55)%1.25,kk=Math.min(1,k),idx=Math.floor(kk*(tp.length-1)),hp=tp[idx];if(k<1){var part=tp.slice(0,idx+1);if(part.length>1){cx.save();cx.globalAlpha=0.75;drawLine(part,t);cx.restore();}}hand(hp.x,hp.y,1.1,k<1);}
 if(hint&&hint.pos){var r=60+Math.sin(t*6)*8;cx.save();cx.strokeStyle='rgba(255,255,255,.95)';cx.lineWidth=8;cx.setLineDash([16,10]);cx.lineDashOffset=t*40;cx.beginPath();cx.arc(hint.pos.x,hint.pos.y,r,0,7);cx.stroke();cx.restore();}
 cx.restore();
 /* countdown */
 if(state==='run'){var left=Math.max(0,RUN-tRun),n=Math.ceil(left),fr=left-Math.floor(left),s2=1+fr*fr*0.5;cx.save();cx.translate(CW/2,(oy+170*sc));cx.scale(s2,s2);var fs=Math.max(70,140*sc);cx.font='700 '+fs+'px Fredoka,system-ui,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=fs*0.14;cx.strokeStyle='#fff';cx.strokeText(n,0,0);cx.fillStyle=n<=2?'#34b35a':'#ff5fa2';cx.fillText(n,0,0);cx.restore();
  var w=Math.min(CW*0.5,320),bx=(CW-w)/2,by=oy+250*sc;cx.fillStyle='rgba(255,255,255,.85)';rr(bx,by,w,14,7);cx.fillStyle='#34b35a';rr(bx+2,by+2,(w-4)*Math.min(1,tRun/RUN),10,5);}
 var vg=cx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*0.45,CW/2,CH/2,Math.max(CW,CH)*0.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(60,20,40,.28)');cx.fillStyle=vg;cx.fillRect(0,0,CW,CH);}
function rr(x,y,w,h,r){cx.beginPath();if(cx.roundRect)cx.roundRect(x,y,w,h,r);else cx.rect(x,y,w,h);cx.fill();}
function star4(s){cx.beginPath();for(var i=0;i<8;i++){var a=i*Math.PI/4,r=i%2?s*0.35:s;cx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}cx.closePath();cx.fill();}
/* ---------- loop ---------- */
var last=performance.now(),acc=0,T0=last-1000,TURBO=1;
function frame(now){var dt=Math.min(0.05,(now-last)/1000);last=now;var t=(now-T0)/1000;if(shake>0)shake=Math.max(0,shake-dt*30);if(hitCool>0)hitCool-=dt;
 if(state==='run'||state==='win'||state==='lose'){acc+=dt*TURBO;var steps=0;while(acc>=1/60&&steps<4*TURBO){acc-=1/60;steps++;if(state==='run')tRun+=1/60;updHaz(1/60);Engine.update(engine,1000/60);
   if(state==='run'){var sec=Math.floor(tRun);if(sec>lastSec&&sec<RUN){lastSec=sec;sfx('pop',0.7,1+sec*0.12);fls.forEach(function(f){sparks(f.position.x,f.bounds.min.y-10,6,'#ffe14d');});addPop(SW/2+(Math.random()-0.5)*200,330,['Nice!','Safe!','Go go!','Yay!'][sec%4]);}
    fls.forEach(function(f){if(f.position.y>SH+150&&state==='run')lose(f,{kind:'fall'});});if(state==='run'&&tRun>=RUN)win();}}
  tState+=dt;}else{updHaz(dt);acc=0;}
 updParts(dt);cx.setTransform(DPR,0,0,DPR,0,0);if(state==='menu'||state==='levels')drawMenuScene(t);else drawWorld(t,dt);requestAnimationFrame(frame);}
function drawMenuScene(t){var th=THEME.backyard;drawBG(th,t);cx.save();var ms=Math.min(CH*0.36,CW*0.62)/300;cx.translate(CW/2-400*ms,(CW>CH?CH*0.74:CH*0.66)-GY*ms);cx.scale(ms,ms);shadow(400,GY+2,70);var j=Math.abs(Math.sin(t*2.2))*30;sprite(Math.sin(t*0.9)>0.2?IMG.flamingo_happy:IMG.flamingo,400,GY-j,260,false,0.5,1);
 var pts=[];for(var i=0;i<=24;i++){var a=Math.PI*(1-i/24);pts.push({x:400+Math.cos(a)*190,y:GY-120-Math.sin(a)*190});}drawLine(pts,t);
 sprite(IMG.bee,620+Math.cos(t*2)*40,560+Math.sin(t*3)*30,60,false,0.5,0.5);sprite(IMG.sprinkler,120,GY+6,120,false,0.5,1);sprite(IMG.coconut,250+Math.sin(t)*10,520+Math.cos(t*1.3)*16,70,false,0.5,0.5,t);cx.restore();
 if(Math.random()<0.08)parts.push({t:'spark',x:400+(Math.random()-0.5)*380,y:700,vx:0,vy:-1,life:0.8,max:0.8,s:8,c:CONF[Math.floor(Math.random()*6)]});
 cx.save();cx.translate(CW/2-400*ms,(CW>CH?CH*0.74:CH*0.66)-GY*ms);cx.scale(ms,ms);parts.forEach(function(q){if(q.t!=='spark')return;cx.save();cx.globalAlpha=q.life/q.max;cx.translate(q.x,q.y);cx.fillStyle=q.c;star4(q.s);cx.restore();});cx.restore();}
/* ---------- DOM UI ---------- */
var overlayOpen=false;
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild;}
function clearUI(){ui.innerHTML='';overlayOpen=false;}
function inkEl(){return document.getElementById('ink');}
function setInk(){var e=inkEl();if(!e||!L)return;var left=Math.max(0,1-inkUsed/L.ink);e.querySelector('i').style.width='calc('+(left*100)+'% - 8px)';var st=starsFor();e.querySelector('b').textContent='★★★'.slice(0,st)+'☆☆☆'.slice(0,3-st);}
function hud(fresh){clearUI();var h=el('<div id="hud"><div class="pill" id="lvp">'+T('level')+' '+lvl+'<small>'+lvl+'/'+LV.length+'</small></div><div id="ink"><i></i><s style="left:55%"></s><s style="left:25%"></s><b>★★★</b></div><span class="sp"></span><button class="btn blue round" id="qbtn" aria-label="How to play">?</button><button class="btn pink round" id="pbtn" aria-label="Pause">❚❚</button></div>');ui.appendChild(h);
 h.querySelector('#qbtn').onclick=function(){sfx('click');howCard();};h.querySelector('#pbtn').onclick=function(){sfx('click');pauseMenu();};
 var r=el('<button class="btn green round" id="rbtn" aria-label="Restart" style="position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom) + 14px)">↻</button>');r.onclick=function(){if(state==='draw'&&!stroke&&!lineB)return;sfx('click');loadLevel(lvl,tut?{tutorial:true}:{});};ui.appendChild(r);setInk();}
var bubEl=null;function bubble(txt,yf){if(bubEl){bubEl.remove();bubEl=null;}if(!txt)return;bubEl=el('<div id="bubble"></div>');bubEl.textContent=txt;bubEl.style.top=Math.max(84,oy+(yf||0.2)*SH*sc)+'px';ui.appendChild(bubEl);}
var skEl=null;function skipBtn(on){if(skEl){skEl.remove();skEl=null;}if(!on)return;skEl=el('<button class="btn blue" id="skip"></button>');skEl.textContent=T('skip');skEl.style.top=(CW>CH?96:84)+'px';skEl.onclick=function(){sfx('click');endTut(true);};ui.appendChild(skEl);}
function showHint(k){var pos=null,h=null;hz.forEach(function(q){if(!h&&q.k===k)h=q;});if(h){if(k==='sprinkler')pos={x:h.x,y:GY-85};else if(k==='rain')pos={x:h.cx,y:150};else if(k==='coconut')pos={x:h.x,y:250};else if(k==='bees')pos={x:h.x,y:h.y};else if(k==='gator')pos={x:h.d>0?SW-90:90,y:GY-70};else if(k==='wind')pos={x:h.d>0?120:SW-120,y:390};}if(k==='two')pos={x:fls[1]?fls[1].position.x:400,y:fls[1]?fls[1].position.y-20:900};
 hint={k:k,pos:pos};bubble(T('hint_'+k),0.1);sfx('bell',0.5);}
function overlay(inner){closeOverlay();var o=el('<div class="overlay" id="ov"></div>');o.appendChild(inner);ui.appendChild(o);overlayOpen=true;return o;}
function closeOverlay(){var o=document.getElementById('ov');if(o)o.remove();overlayOpen=false;}
var HZI={sprinkler:'sprinkler',rain:'cloud',coconut:'coconut',bees:'bee',gator:'gator',wind:'cloud'};
function nextInfo(n){var L2=LV[n-1];if(!L2)return '';var k=L2.hz[L2.hz.length-1].k,im=HZI[k]||'sprinkler';return '<div class="nextlv"><img src="img/'+im+'.webp" alt=""><span>'+T('next')+': <b>'+T('level')+' '+n+'</b>'+(L2.fl.length>1?' · '+T('two_short'):'')+'</span></div>';}
function totStars(){var n=0;for(var k in SAVE.stars)n+=SAVE.stars[k]||0;return n;}
function winCard(st){var last=lvl>=LV.length;var c=el('<div class="card"><h2></h2><div class="stars"><span>★</span><span>★</span><span>★</span></div>'+(last?'':nextInfo(lvl+1))+'<p class="prog">★ '+totStars()+'/'+(LV.length*3)+'</p><div class="row" style="margin-top:12px"><button class="btn blue round" id="wl" aria-label="Levels">☰</button><button class="btn pink round" id="wr" aria-label="Retry">↻</button><button class="btn green" id="wn" style="font-size:26px;padding:14px 26px">▶ '+(last?T('levels'):T('level')+' '+(lvl+1))+'</button></div></div>');
 c.querySelector('h2').textContent=last?T('done'):T('level')+' '+lvl+' ✓';overlay(c);
 var sp=c.querySelectorAll('.stars span');for(var i=0;i<st;i++)(function(i){setTimeout(function(){sp[i].className='on';sfx('star',0.7,1+i*0.15);var r=sp[i].getBoundingClientRect();confettiScreen(r.left+r.width/2,r.top+r.height/2);},350+i*380);})(i);
 c.querySelector('#wn').onclick=function(){sfx('click');next();};c.querySelector('#wr').onclick=function(){sfx('click');loadLevel(lvl);};c.querySelector('#wl').onclick=function(){sfx('click');levelsScreen();};
 if(tut&&tut.step>=2){tut.step=3;var e=inkEl();bubble(T('tut_ink'),0.12);c.style.opacity='0.0';c.style.pointerEvents='none';var go=function(){document.removeEventListener('pointerdown',go,true);endTut(false);c.style.opacity='1';c.style.pointerEvents='auto';};setTimeout(function(){document.addEventListener('pointerdown',go,true);},500);if(e){e.style.outline='5px solid #fff';e.style.boxShadow='0 0 0 8px rgba(255,95,162,.6)';}}}
function confettiScreen(x,y){var s={x:(x-ox)/sc,y:(y-oy)/sc};confetti(s.x,s.y,24,10);sparks(s.x,s.y,10,'#ffe14d');}
var LOSE_ICON={sprinkler:'sprinkler',rain:'cloud',coconut:'coconut',bees:'bee',gator:'gator',fall:'flamingo_sad'};
function loseCard(){var k=lastCause in LOSE_ICON?lastCause:'sprinkler';var c=el('<div class="card lose"><img class="why" src="img/'+LOSE_ICON[k]+'.webp" alt=""><h2></h2><p class="tip"></p><div class="row" style="margin-top:8px"><button class="btn blue round" id="ll" aria-label="Levels">☰</button><button class="btn green" id="lr" style="font-size:28px;padding:14px 34px"></button></div></div>');
 c.querySelector('h2').textContent=T('why_'+k);c.querySelector('.tip').textContent='💡 '+T('tip_'+k);c.querySelector('#lr').textContent='↻ '+T('again');overlay(c);
 c.querySelector('#lr').onclick=function(){sfx('click');loadLevel(lvl);};c.querySelector('#ll').onclick=function(){sfx('click');levelsScreen();};}
function next(){if(lvl>=LV.length){levelsScreen();return;}var go=function(){loadLevel(lvl+1);};if(window.PORTAL_SDK_ENABLED&&winsSinceAd>=3){winsSinceAd=0;A.design('ad_midgame');P.midgame(function(){adMuted=true;music.pause();},function(){adMuted=false;playMusic();}).then(go,go);}else go();}
function howHTML(){return '<div class="how"><div><canvas width="120" height="90" data-i="1"></canvas>'+T('howto1')+'</div><div><canvas width="120" height="90" data-i="2"></canvas>'+T('howto2')+'</div><div><canvas width="120" height="90" data-i="3"></canvas>'+T('howto3')+'</div><div><canvas width="120" height="90" data-i="4"></canvas>'+T('howto4')+'</div></div>';}
function paintHow(root){[].forEach.call(root.querySelectorAll('.how canvas'),function(c){var g=c.getContext('2d'),i=+c.dataset.i;g.fillStyle='#bfe9ff';g.fillRect(0,0,120,90);g.fillStyle='#7fd35a';g.fillRect(0,70,120,20);
 var fi=IMG.flamingo;if(ok(fi)){var h=50,w=h*fi.naturalWidth/fi.naturalHeight;g.drawImage(i===3?IMG.flamingo_happy:fi,60-w/2,72-h,w,h);}
 g.lineCap='round';g.lineWidth=7;var gr=g.createLinearGradient(20,0,100,0);CONF.forEach(function(cc,j){gr.addColorStop(j/5,cc);});g.strokeStyle=gr;g.beginPath();g.arc(60,62,38,Math.PI*1.05,Math.PI*1.95);g.stroke();
 if(i===1){g.fillStyle='#fff';g.strokeStyle='#5a3a1a';g.lineWidth=3;g.beginPath();g.arc(98,26,9,0,7);g.fill();g.stroke();}
 if(i===2){if(ok(IMG.sprinkler))g.drawImage(IMG.sprinkler,96,44,22,28);g.fillStyle='#5cc8ff';for(var k=0;k<5;k++){g.beginPath();g.arc(92-k*8,30+k*3,3,0,7);g.fill();}if(ok(IMG.bee))g.drawImage(IMG.bee,8,14,22,20);}
 if(i===3){g.font='700 30px Fredoka,sans-serif';g.fillStyle='#ff5fa2';g.strokeStyle='#fff';g.lineWidth=5;g.strokeText('5',8,34);g.fillText('5',8,34);}
 if(i===4){g.font='26px sans-serif';g.fillStyle='#ffc81e';g.fillText('★★★',22,24);}});}
function howCard(){var c=el('<div class="card"><h2></h2>'+howHTML()+'<div class="row"><button class="btn pink" id="ht"></button><button class="btn green" id="hc"></button></div></div>');c.querySelector('h2').textContent=T('howto');c.querySelector('#ht').textContent=T('replay_tut');c.querySelector('#hc').textContent=T('close');overlay(c);paintHow(c);
 c.querySelector('#hc').onclick=function(){sfx('click');closeOverlay();};c.querySelector('#ht').onclick=function(){sfx('click');A.design('tutorial_replay');loadLevel(1,{tutorial:true});};}
function togs(){return '<div class="row" style="margin:10px 0"><button class="btn blue tog'+(SAVE.music?'':' off')+'" id="tm">♪ '+T('music')+'</button><button class="btn blue tog'+(SAVE.sfx?'':' off')+'" id="ts">🔊 '+T('sound')+'</button></div>';}
function wireTogs(c){c.querySelector('#tm').onclick=function(){SAVE.music=SAVE.music?0:1;save();this.classList.toggle('off',!SAVE.music);playMusic();sfx('click');};c.querySelector('#ts').onclick=function(){SAVE.sfx=SAVE.sfx?0:1;save();this.classList.toggle('off',!SAVE.sfx);sfx('click');if(!SAVE.sfx)buzz(0);};}
var pausedState=null;
function pauseMenu(){pausedState=state;if(state==='run')state='paused';var c=el('<div class="card"><h2></h2>'+togs()+howHTML()+'<div class="row"><button class="btn blue round" id="pl" aria-label="Levels">☰</button><button class="btn pink round" id="pr" aria-label="Restart">↻</button><button class="btn green" id="pc"></button></div></div>');
 c.querySelector('h2').textContent=T('paused');c.querySelector('#pc').textContent='▶ '+T('resume');overlay(c);paintHow(c);wireTogs(c);
 c.querySelector('#pc').onclick=function(){sfx('click');closeOverlay();if(pausedState==='run'){state='run';last=performance.now();}};c.querySelector('#pr').onclick=function(){sfx('click');loadLevel(lvl,tut?{tutorial:true}:{});};c.querySelector('#pl').onclick=function(){sfx('click');levelsScreen();};}
function nextUnbeaten(){for(var i=1;i<=LV.length;i++)if(!SAVE.stars[i])return i;return LV.length;}
function levelsScreen(){P.stop();state='levels';L=null;clearWorld();tut=null;buzz(0);clearUI();var cur=nextUnbeaten(),h='',WN={backyard:T('w_backyard'),beach:T('w_beach'),marsh:T('w_marsh')},pw='';for(var i=1;i<=LV.length;i++){var s=SAVE.stars[i]||0;if(i===1||(i-1)%10===0){h+='<div class="world">'+T('world')+' '+(Math.floor((i-1)/10)+1)+'</div>';}h+='<button class="lv'+(i===cur?' cur':'')+'" data-l="'+i+'">'+i+'<small>'+(s?'★★★'.slice(0,s):'·')+'</small></button>';}
 var c=el('<div class="card"><h2></h2><div class="grid">'+h+'</div><div class="row" style="margin-top:12px"><button class="btn blue round" id="lh" aria-label="Home">⌂</button></div></div>');c.querySelector('h2').textContent=T('levels')+' · ★ '+totStars()+'/'+(LV.length*3);overlay(c);var cb=c.querySelector('.lv.cur');if(cb)setTimeout(function(){cb.scrollIntoView({block:'center'});},30);
 [].forEach.call(c.querySelectorAll('.lv'),function(b){b.onclick=function(){sfx('click');loadLevel(+b.dataset.l);};});c.querySelector('#lh').onclick=function(){sfx('click');menu();};}
function menu(){P.stop();state='menu';L=null;clearWorld();tut=null;buzz(0);clearUI();var t=el('<div id="title"><h1>Save the<span>Flamingo</span></h1></div>');ui.appendChild(t);
 var m=el('<div id="menu"><button class="btn green" id="mp">▶ </button><div class="row"><button class="btn blue" id="ml"></button><button class="btn blue round tog'+(SAVE.music?'':' off')+'" id="tm" aria-label="Music">♪</button><button class="btn blue round tog'+(SAVE.sfx?'':' off')+'" id="ts" aria-label="Sound">🔊</button></div></div>');
 m.querySelector('#mp').textContent='▶ '+T('play');m.querySelector('#ml').textContent=T('levels');ui.appendChild(m);wireTogs(m);
 m.querySelector('#mp').onclick=function(){sfx('click');loadLevel(SAVE.tut?nextUnbeaten():1);};m.querySelector('#ml').onclick=function(){sfx('click');levelsScreen();};}
window.addEventListener('keydown',function(e){if(e.key==='Escape'&&(state==='draw'||state==='run'))pauseMenu();});
window.STF={turbo:function(n){TURBO=n||1;},cause:function(){return lastCause;},ink:function(){return L&&L.ink;},drawPts:function(pts){if(state!=='draw')return -1;var st={pts:[pts[0]],len:0};for(var i=1;i<pts.length;i++){var l=st.pts[st.pts.length-1],p=pts[i],d=Math.hypot(p.x-l.x,p.y-l.y);var left=L.ink-st.len;if(left<=0)break;if(d>left){p={x:l.x+(p.x-l.x)*left/d,y:l.y+(p.y-l.y)*left/d};d=left;}if(blocked(p))break;st.pts.push(p);st.len+=d;}if(blocked(pts[0])||st.pts.length<3)return -2;inkUsed=st.len;makeLine(st);return st.len;},state:function(){return state;},lvl:function(){return lvl;},load:loadLevel,tut:function(){return tut&&tut.step;},tRun:function(){return tRun;},stage:function(){return {sc:sc,ox:ox,oy:oy};},menu:menu,fls:function(){return fls.map(function(f){return {x:f.position.x,y:f.position.y,top:f.bounds.min.y};});},hz:function(){return hz;}};
menu();P.loaded();requestAnimationFrame(frame);
})();
