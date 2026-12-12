// Crest Fusion overworld UI: walkable island map over the World > Islands tab. Canvas, code-drawn tiles,
// existing hero/foe/boss renders only (no new art). Battle loop keeps running behind it unchanged.
(function(){
var app=document.getElementById('app'),TS=40,SPD=4.2,open=false,closedByUser=false,pend=null,returning=false,keyNow=null,tipI=0,lastSave=0,path=null,joy=null,face=1,moving=false,last=0,toastT=0;
var el=document.createElement('div');el.id='ow';el.style.cssText='position:absolute;left:0;right:0;top:0;bottom:48px;z-index:4;display:none;background:#120b2e;touch-action:none;overflow:hidden';
el.innerHTML='<canvas id=owcv style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas>'
 +'<div id=owtop style="position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;align-items:center;pointer-events:none">'
 +'<button id=owprev class=btn style="pointer-events:auto;min-width:44px;min-height:44px;font-size:18px">&lsaquo;</button>'
 +'<div id=owname style="flex:1;text-align:center;font-weight:900;font-size:15px;text-shadow:0 2px 0 #2a1a5e;background:#0007;border-radius:12px;padding:6px 4px"></div>'
 +'<button id=ownext class=btn style="pointer-events:auto;min-width:44px;min-height:44px;font-size:18px">&rsaquo;</button>'
 +'<button id=owx class=btn aria-label=Close style="pointer-events:auto;min-width:44px;min-height:44px;font-size:20px;background:#2c1f6b;color:#fff;box-shadow:0 3px 0 #120b2e">&times;</button></div>'
 +'<div id=owtoast style="position:absolute;left:12px;right:12px;top:62px;display:none;background:#2a1a5e;border:3px solid #ffd54a;border-radius:14px;padding:8px 10px;font-weight:800;font-size:13px;text-align:center;pointer-events:none"></div>'
 +'<div id=owtip style="position:absolute;left:12px;right:12px;top:112px;display:none;background:#fff;color:#2a1a5e;border-radius:14px;padding:10px 12px;font-weight:700;font-size:13px;box-shadow:0 4px 0 #0005"></div>';
app.appendChild(el);
var cv=document.getElementById('owcv'),c=cv.getContext('2d'),W=390,H=600,cam={x:0,y:0};
function S(){return g.owStrings()}
function R(){return Game.REGIONS[g.ow().i]}
function col(){return REGCOL[R().id]||['#8be37a','#3fae5a']}
function toast(t,ms){var x=document.getElementById('owtoast');x.textContent=t;x.style.display='block';toastT=Date.now()+(ms||2200)}
var tipT=0;function tip(t){var x=document.getElementById('owtip');if((x.textContent===(t||''))&&(!t||x.style.display==='block'||Date.now()<tipT+8000))return;x.textContent=t||'';x.style.display=t?'block':'none';clearTimeout(tip.h);if(t){tipT=Date.now();tip.h=setTimeout(function(){x.style.display='none'},6000)}}
window.owTipHide=function(){tip('')};
function size(){var d=window.devicePixelRatio||1;W=el.clientWidth||390;H=el.clientHeight||600;cv.width=Math.round(W*d);cv.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0)}
function label(){var o=g.ow(),n=Math.min(Game.OW_ISLANDS,g.regionCap());document.getElementById('owname').textContent=S().island+' '+(o.i+1)+': '+R().name;
 document.getElementById('owprev').style.visibility=o.i>0?'visible':'hidden';document.getElementById('ownext').style.visibility=o.i<n-1?'visible':'hidden'}
var mode='map';function setMode(m){mode=m;document.getElementById('owtop').style.display=m==='home'?'none':'flex';document.getElementById('owtoast').style.top=m==='home'?'92px':'62px';document.getElementById('owtip').style.top=m==='home'?'140px':'112px';document.getElementById('owtip').style.right=m==='home'?'70px':'12px'}
function show(){var rb=document.getElementById('ribbon');if(rb)rb.style.display='none';if(open){if(el.clientWidth!==W||el.clientHeight!==H)size();return}open=true;el.style.display='block';size();g.ow();label();keyNow=keyOf(g.owAt());toast(S().hint,2600);last=performance.now();requestAnimationFrame(loop)}
function hide(){if(!open)return;open=false;el.style.display='none';tip('');joy=null;path=null;save()}
window.owShow=show;window.owHide=hide;
document.getElementById('owx').onclick=function(){sfx('tap');closedByUser=true;hide()};
function hop(d){var o=g.ow(),i=o.i+d;if(!g.owOpen(i)){toast(S().lockedIsland);return}g.owTravel(i);path=null;keyNow=null;label();sfx('tap');save()}
document.getElementById('owprev').onclick=function(){hop(-1)};document.getElementById('ownext').onclick=function(){hop(1)};
addEventListener('resize',function(){if(open)size()});
// ---- trail (decor): BFS start->boss treating camps as open ----
var trails={};function trail(i){if(trails[i])return trails[i];var m=Game.owParse(i),b=m.camps[m.camps.length-1],prev={},q=[[m.start.x,m.start.y]],k=function(x,y){return x+','+y};prev[k(m.start.x,m.start.y)]='';
 while(q.length){var p=q.shift();if(p[0]===b.x&&p[1]===b.y)break;[[1,0],[0,1],[-1,0],[0,-1]].forEach(function(d){var x=p[0]+d[0],y=p[1]+d[1],ch=m.rows[y]&&m.rows[y][x];if(!ch||ch==='#'||ch==='*'||k(x,y) in prev)return;prev[k(x,y)]=k(p[0],p[1]);q.push([x,y])})}
 var out=[],cur=k(b.x,b.y);while(cur){var a=cur.split(',');out.unshift([+a[0],+a[1]]);cur=prev[cur]}return trails[i]=out}
// ---- input ----
function JX(){return 74}function JY(){return H-130}
function pt(e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*(W/r.width),y:(e.clientY-r.top)*(H/r.height)}}
cv.addEventListener('pointerdown',function(e){var p=pt(e);if(p.x<22||p.x>W-22)return; /* screen edges belong to the tab swipe */e.preventDefault();if(Math.hypot(p.x-JX(),p.y-JY())<70){joy={id:e.pointerId,dx:0,dy:0};path=null;try{cv.setPointerCapture(e.pointerId)}catch(x){}return}
 var tx=Math.floor((p.x+cam.x)/TS),ty=Math.floor((p.y+cam.y)/TS),pth=g.owPath(tx,ty);if(pth){path=pth;sfx('tap')}else if(g.owSolid(g.ow().i,tx,ty)){var m=Game.owParse(g.ow().i),lk=m.camps.filter(function(cp){return cp.x===tx&&cp.y===ty})[0];if(lk)toast(S().locked)}});
cv.addEventListener('pointermove',function(e){if(!joy||e.pointerId!==joy.id)return;var p=pt(e),dx=p.x-JX(),dy=p.y-JY(),d=Math.hypot(dx,dy),mx=46;if(d>mx){dx*=mx/d;dy*=mx/d}joy.dx=dx/mx;joy.dy=dy/mx});
['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(e){if(joy&&e.pointerId===joy.id)joy=null})});
// ---- events on the map ----
function keyOf(ev){if(!ev)return null;return ev.type+':'+(ev.camp?ev.camp.stage:ev.t?ev.t.id:'')}
function handle(){var ev=g.owAt(),k=keyOf(ev);if(!ev||ev.type!=='npc')tip('');if(k===keyNow)return;keyNow=k;if(!ev)return;var T=S();
 if(ev.type==='camp'){if(ev.state==='open'){enter(ev.camp)}else toast(T.cleared+' · '+T.stage+' '+ev.camp.stage)}
 else if(ev.type==='locked'){toast(T.locked);path=null}
 else if(ev.type==='treasure'){var r=g.owClaim(ev.t.id);if(r){toast(T.treasure.replace('{n}',r.gold.toLocaleString()));sfx('coin');if(window.NAT)NAT('haptic',{id:'tap'});save();refreshHud();label()}}
 else if(ev.type==='npc'){tip(T.waffles[tipI%T.waffles.length]);tipI++;sfx('tap')}}
window.owMode=function(){return open?mode:null};window.owJoyRect=function(){var r=cv.getBoundingClientRect(),k=r.width/W;return {x:r.left+(JX()-56)*k,y:r.top+(JY()-56)*k,w:112*k,h:112*k}};
function refreshHud(){try{document.getElementById('gold').innerHTML=IC.coin+' '+g.s.gold.toLocaleString()}catch(x){}}
function enter(cp){var o=g.ow();pend={i:o.i,stage:cp.stage,x:cp.x+.5,y:cp.y+.5,started:false,from:tab==='home'?'home':'map'};path=null;joy=null;sfx('boss');save();hide();tab='battle';ui()}
// Return to the camp after that stage's battle resolves (win or lose). Idle battling itself is untouched.
var oRB=runBattle;runBattle=window.runBattle=function(){if(pend&&pend.started){var p=pend,won=g.s.stage>p.stage||(g.campaignDone&&g.campaignDone());pend=null;setTimeout(function(){if(tab!=='battle')return;g.owPlace(p.i,p.x,p.y);keyNow='camp:'+p.stage;returning=true;tab=p.from||'map';closedByUser=false;ui();returning=false;toast(won?S().won:S().lost,3000)},1400)}
 var before=g.s.stage;oRB.apply(this,arguments);if(pend&&!pend.started&&before===pend.stage)pend.started=true};
var oUI=ui;ui=window.ui=function(){oUI.apply(this,arguments);var rb=document.getElementById('ribbon');if(tab==='map'||tab==='home'){setMode(tab==='home'?'home':'map');if(!closedByUser||tab==='home'){show();label();if(rb)rb.style.display='none'}}else{closedByUser=false;hide();if(pend&&tab!=='battle'&&!returning)pend=null}};
// ---- draw ----
function rr(x,y,w,h,r,f){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);c.fillStyle=f;c.fill()}
function ob(x,y,id){var cx0=x+TS/2,cy0=y+TS/2;if(id==='woods'){c.fillStyle='#5a3a1a';c.fillRect(cx0-3,cy0+4,6,12);c.fillStyle='#1f6b3f';c.beginPath();c.arc(cx0,cy0-2,14,0,7);c.fill();c.fillStyle='#2f8a5a';c.beginPath();c.arc(cx0-4,cy0-6,8,0,7);c.fill()}
 else if(id==='dunes'){c.fillStyle='#3d9a4a';rr(cx0-5,cy0-14,10,30,5,'#3d9a4a');rr(cx0-14,cy0-4,8,14,4,'#3d9a4a');rr(cx0+6,cy0-8,8,12,4,'#3d9a4a')}
 else{c.fillStyle='#8a8fa8';c.beginPath();c.ellipse(cx0,cy0+4,15,11,0,0,7);c.fill();c.fillStyle='#b8bdd6';c.beginPath();c.ellipse(cx0-4,cy0,7,5,0,0,7);c.fill()}}
function chest(x,y,opened){c.save();c.globalAlpha=opened?.35:1;rr(x+9,y+14,22,16,3,'#8a4a1a');rr(x+9,y+(opened?6:10),22,8,3,'#b8682a');c.fillStyle='#ffd54a';c.fillRect(x+18,y+16,4,6);c.restore();if(!opened&&Date.now()%1400<180){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(x+30,y+6);c.lineTo(x+36,y+12);c.moveTo(x+36,y+6);c.lineTo(x+30,y+12);c.stroke()}}
function waffles(x,y,t){var cx0=x+TS/2,cy0=y+TS/2+Math.sin(t/400)*1.5;c.fillStyle='#0003';c.beginPath();c.ellipse(cx0,cy0+15,13,4,0,0,7);c.fill();
 c.fillStyle='#f0a040';c.beginPath();c.ellipse(cx0,cy0+6,12,10,0,0,7);c.fill();c.beginPath();c.arc(cx0,cy0-6,10,0,7);c.fill();
 c.beginPath();c.moveTo(cx0-9,cy0-10);c.lineTo(cx0-6,cy0-20);c.lineTo(cx0-2,cy0-13);c.moveTo(cx0+9,cy0-10);c.lineTo(cx0+6,cy0-20);c.lineTo(cx0+2,cy0-13);c.fill();
 c.fillStyle='#2a1a5e';c.fillRect(cx0-5,cy0-8,2,3);c.fillRect(cx0+3,cy0-8,2,3);c.fillStyle='#c0303a';c.fillRect(cx0-8,cy0+1,16,3);
 rr(cx0+8,cy0-30,16,16,8,'#fff');c.fillStyle='#2a1a5e';c.font='900 12px system-ui';c.fillText('!',cx0+14,cy0-18)}
function heroImg(){var im=(g.s.hero&&ok(IMG['hero_m_'+g.s.hero]))?IMG['hero_m_'+g.s.hero]:IMG['hero_'+g.s.c1];return ok(im)?im:null}
function draw(t){var o=g.ow(),m=Game.owParse(o.i),id=R().id,C=col(),ww=m.w*TS,wh=m.h*TS;
 var mr=mode==='home'?64:0,mt=mode==='home'?78:0;/* home: leave room for the icon column (right) and profile (top) */cam.x=Math.max(Math.min(o.x*TS-W/2,ww-W+mr),Math.min(0,(ww-W)/2));cam.y=Math.max(Math.min(o.y*TS-H/2+20,wh-H),Math.min(-mt,(wh-H)/2));
 c.fillStyle='#120b2e';c.fillRect(0,0,W,H);c.save();c.translate(-Math.round(cam.x),-Math.round(cam.y));
 var x0=Math.max(0,Math.floor(cam.x/TS)),x1=Math.min(m.w-1,Math.floor((cam.x+W)/TS)),y0=Math.max(0,Math.floor(cam.y/TS)),y1=Math.min(m.h-1,Math.floor((cam.y+H)/TS));
 for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var ch=m.rows[y][x],px=x*TS,py=y*TS;
  if(ch==='#'){c.fillStyle=C[1];c.fillRect(px,py,TS,TS);c.fillStyle='#00000059';c.fillRect(px,py,TS,TS);if((x+y)%2){c.fillStyle='#0002';c.fillRect(px,py,TS,TS)}if(y+1<m.h&&m.rows[y+1][x]!=='#'){c.fillStyle='#0005';c.fillRect(px,py+TS-6,TS,6)}continue}
  c.fillStyle=C[0];c.fillRect(px,py,TS,TS);if((x+y)%2){c.fillStyle='#ffffff14';c.fillRect(px,py,TS,TS)}}
 var bg=IMG['bg_'+id];if(ok(bg)){c.globalAlpha=.12;c.drawImage(bg,0,0,ww,wh);c.globalAlpha=1}
 var tr=trail(o.i);c.strokeStyle='#fff3d0';c.globalAlpha=.55;c.lineWidth=12;c.lineCap='round';c.lineJoin='round';c.beginPath();tr.forEach(function(p,k){var X=p[0]*TS+TS/2,Y=p[1]*TS+TS/2;k?c.lineTo(X,Y):c.moveTo(X,Y)});c.stroke();c.globalAlpha=1;
 for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++)if(m.rows[y][x]==='*')ob(x*TS,y*TS,id);
 m.treasures.forEach(function(tt){chest(tt.x*TS,tt.y*TS,!!o.tr[tt.id])});
 if(m.npc)waffles(m.npc.x*TS,m.npc.y*TS,t);
 m.camps.forEach(function(cp){var st=g.owCamp(cp.stage),px=cp.x*TS+TS/2,py=cp.y*TS+TS/2,r=cp.boss?19:16,pulse=st==='open'?1+.08*Math.sin(t/180):1;
  c.fillStyle=st==='open'?'#ff4a5a':st==='cleared'?'#3ac96d':'#55506e';c.beginPath();c.arc(px,py+6,r*pulse,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
  var im=IMG[(cp.boss?'boss_':'foe_')+id];if(ok(im)){var s=cp.boss?44:32;c.save();if(st==='locked')c.globalAlpha=.45;c.drawImage(im,px-s/2,py-s/2-4,s,s);c.restore()}
  c.font='900 11px system-ui';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#2a1a5e';var lab=cp.boss?S().boss:String(cp.stage);c.strokeText(lab,px,py+r+12);c.fillStyle=st==='locked'?'#ccc':'#fff';c.fillText(lab,px,py+r+12);
  if(st==='locked'){c.fillStyle='#2a1a5e';rr(px-6,py-2,12,10,2,'#2a1a5e');c.strokeStyle='#2a1a5e';c.lineWidth=2;c.beginPath();c.arc(px,py-2,4,Math.PI,0);c.stroke()}
  c.textAlign='left'});
 var hx=o.x*TS,hy=o.y*TS,b=moving?Math.abs(Math.sin(t/110))*3:Math.sin(t/500)*1;c.fillStyle='#0004';c.beginPath();c.ellipse(hx,hy+12,13,4,0,0,7);c.fill();
 var im=heroImg();if(im){var hh=50,hw=hh*im.naturalWidth/im.naturalHeight;c.save();c.translate(hx,hy+14-b);c.scale(face,1);c.drawImage(im,-hw/2,-hh,hw,hh);c.restore()}else{rr(hx-10,hy-24-b,20,34,8,'#ffd54a')}
 c.restore();
 // joystick
 var jx=JX(),jy=JY();c.globalAlpha=.55;c.fillStyle='#0008';c.beginPath();c.arc(jx,jy,46,0,7);c.fill();c.strokeStyle='#ffd54a';c.lineWidth=3;c.stroke();c.globalAlpha=.95;c.fillStyle='#ffd54a';c.beginPath();c.arc(jx+(joy?joy.dx*46:0),jy+(joy?joy.dy*46:0),20,0,7);c.fill();c.globalAlpha=1}
function loop(now){if(!open)return;var dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;var o=g.ow(),vx=0,vy=0;
 if(joy&&(Math.abs(joy.dx)>.12||Math.abs(joy.dy)>.12)){vx=joy.dx;vy=joy.dy;var L=Math.hypot(vx,vy);if(L>1){vx/=L;vy/=L}}
 else if(path&&path.length){var p=path[0],dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy);if(d<.08){path.shift();if(!path.length)path=null}else{vx=dx/d;vy=dy/d;if(d<SPD*dt){vx*=d/(SPD*dt);vy*=d/(SPD*dt)}}}
 moving=!!(vx||vy);if(vx)face=vx<0?-1:1;if(moving){var bx=o.x,by=o.y;g.owMove(vx*SPD*dt,vy*SPD*dt);if(path&&Math.abs(o.x-bx)+Math.abs(o.y-by)<1e-4)path=null;handle();if(Date.now()-lastSave>2500){lastSave=Date.now();save()}}else handle();
 if(toastT&&Date.now()>toastT){toastT=0;document.getElementById('owtoast').style.display='none'}
 draw(now);if(open)requestAnimationFrame(loop)}
if(tab==='map')ui();
})();
