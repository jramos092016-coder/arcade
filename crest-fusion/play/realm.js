/* Dark full-screen waves, a live goal, and a drag-to-fuse crest board.
   Crests come from cleared stages only. No random pulls. */
(function(root){
function chapterBits(stage){
  stage=Math.max(1,stage|0);
  var ch=Math.floor((stage-1)/10)+1, n=((stage-1)%10)+1;
  var wave=5+Math.floor((((stage-1)%10)+2)/2);
  return {ch:ch, n:n, wave:wave, label:'Chapter '+ch+' · Stage '+n+'/10'};
}
function fuseBoard(board, i, j){
  if(i===j||!board||!board[i]||!board[j]) return null;
  if(board[i].t!==board[j].t) return null;
  var t=board[i].t+1, next=[];
  for(var k=0;k<board.length;k++) if(k!==i&&k!==j) next.push(board[k]);
  next.push({t:t, id:'f'+t+'x'+next.length});
  return next;
}
function grantFor(stage){
  var cleared=Math.max(1,(stage|0)-1);
  return {t:1+Math.floor((cleared-1)/5), id:'s'+cleared};
}
if(typeof module!=='undefined'&&typeof document==='undefined'){
  module.exports={chapterBits:chapterBits, fuseBoard:fuseBoard, grantFor:grantFor};
  return;
}
var css=document.createElement('style');
css.textContent=''
 +'body{background:#07040e!important;color:#f4efe4}'
 +'.hud{top:6px;left:8px;right:112px;z-index:42}'
 +'.pill{background:#140c18ee;border:1px solid #e6c15a;box-shadow:0 0 12px rgba(230,193,90,.25)}'
 +'#goalhud{position:absolute;left:8px;right:8px;bottom:108px;top:auto;z-index:6;display:none;pointer-events:none;background:#12080fe6;border:1px solid #e6c15a;border-radius:12px;padding:7px 10px;box-shadow:0 0 16px rgba(230,193,90,.25)}'
 +'#goalhud b{display:inline;font-size:13px;letter-spacing:.02em;color:#ffe7a8;text-shadow:0 0 10px #7a4a18}'
 +'#goalhud span{float:right;font-weight:900;font-size:16px;color:#fff}'
 +'#kills{font-variant-numeric:tabular-nums}'
 +'#cfhint,#wb{top:38%!important;bottom:auto!important;left:16px;right:16px;z-index:7;background:#140c18;color:#ffe7a8;border:1px solid #e6c15a}'
 +'body.battling #panel,body.battling #talk,body.battling #hubcol,body.battling #prof,body.battling #res,#focus,.letter{display:none!important}'
 +'body.battling #cv{flex:1 1 auto!important;height:auto!important;min-height:75dvh!important;max-height:none!important}'
 +'#ribbon{display:flex;align-items:center;gap:8px;min-height:52px;padding:0 12px;cursor:pointer;overflow:hidden;background:linear-gradient(#3a2410,#1a0e08);color:#ffe7a8;border:2px solid #e6c15a;box-shadow:0 0 16px rgba(230,193,90,.35)}'
 +'#ribbon svg{flex:none}#ribbon b{flex:1;text-align:left}#ribbon em{font-style:normal;font-weight:900}'
 +'#ribbon.ready{background:linear-gradient(#ffe08a,#c9841a);color:#2a1608}'
 +'#ribbon.ready::after{content:"";position:absolute;top:0;left:-40%;width:28%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);animation:rshine 1.3s linear infinite}'
 +'@keyframes rshine{to{left:130%}}'
 +'#lvlflash{position:absolute;left:0;right:0;top:34%;z-index:8;text-align:center;font:900 32px system-ui;color:#ffe9a0;text-shadow:0 0 18px #ff9a2a,0 3px 0 #3a1808;pointer-events:none;animation:lpop .8s ease-out forwards}'
 +'@keyframes lpop{0%{transform:scale(.6);opacity:0}30%{transform:scale(1.15);opacity:1}100%{transform:scale(1);opacity:0}}'
 +'#fxcv{position:absolute;pointer-events:none;z-index:2}'
 +'#crestboard{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;touch-action:none}'
 +'.crest{min-height:72px;border-radius:14px;border:2px solid #e6c15a;background:radial-gradient(circle at 50% 40%,#5a3418,#1a0c10);color:#ffe7a8;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 16px rgba(255,170,60,.35),0 0 10px rgba(255,140,40,.25)}'
 +'.crest small{display:block;font-size:11px;color:#fff}'
 +'@media(min-width:901px){body.battling #cv{grid-column:1 / -1;grid-row:1;width:100%;height:100%!important;min-height:0!important}body.battling .tabs{grid-column:1 / -1}body.battling .hud{width:auto;right:120px}}';
document.head.appendChild(css);

var fx=document.createElement('canvas');fx.id='fxcv';
var goal=document.createElement('div');goal.id='goalhud';
goal.innerHTML='<b id=chap></b><span id=kills></span>';
function mount(){
  var app=document.getElementById('app');if(!app||document.getElementById('fxcv'))return;
  app.appendChild(fx);app.appendChild(goal);
}
var KINDS=['assets/foe_meadow.png','assets/foe_woods.png','assets/foe_dunes.png'];
var BOSSES=['assets/boss_meadow.png','assets/boss_woods.png','assets/boss_dunes.png'];
var imgs=KINDS.concat(BOSSES).map(function(src){var im=new Image();im.src=src;return im;});
var swarm=[],fxs=[],nums=[],coins=[],lastTick=0,seenStage=0,hits=0,lastClock=0,shake=0;
root.realmWaves=true;
function waveN(){return chapterBits(dstage()).wave;}
function syncSwarm(){
  var st=dstage();
  if(swarm.stage===st&&swarm.length)return;
  var n=waveN(), boss=st%10===0, count=boss?4:n, now=performance.now();
  swarm=[];swarm.stage=st;
  for(var i=0;i<count;i++){
    var isBoss=boss&&i===0;
    swarm.push({kind:i%3,boss:isBoss,hp:isBoss?10:2,max:isBoss?10:2,x:0.16+((i*47)%68)/100,y:0.02+(i%4)*0.1-Math.floor(i/4)*0.18,delay:Math.floor(i/4)*0.4,born:now,ox:0,flash:0,dead:false});
  }
}
function alive(){var k=0;for(var i=0;i<swarm.length;i++)if(!swarm[i].dead)k++;return k;}
function front(){var f=null;for(var i=0;i<swarm.length;i++){var s=swarm[i];if(s.dead)continue;if(performance.now()<s.born+s.delay*1000)continue;if(!f||s.y>f.y)f=s;}return f;}
function popNum(text,color,x,y){nums.push({t:text,c:color||'#ffe56a',age:0,x:x==null?0.5:x,y:y==null?0.4:y});}
function addShake(n){shake=Math.max(shake,n);}
root.drawSwarm=function(cx,W,H,clock){
  if(!root.g||!g.s||!g.s.picked||(typeof tab!=='undefined'&&tab!=='battle'))return;
  syncSwarm();
  var dt=lastClock?Math.min(0.05,(clock-lastClock)/1000):0.016;lastClock=clock;
  var now=performance.now();
  var SLN=[[.60,.63],[.84,.60],[.36,.62],[.48,.43],[.76,.43]],SLB=[[.34,.50],[.22,.42],[.36,.33]],SLBD=[[.37,.50],[.44,.41],[.48,.33]],BOSSP=[.72,.55];
  var desk=root.VW&&root.VH&&root.VW/root.VH>1.25,SL=swarm.stage%10===0?(desk?SLBD:SLB):SLN,rk=0,ord=[];
  for(var q=0;q<swarm.length;q++){var t=swarm[q];
    if(t.dead){if(root.PFoeDead)root.PFoeDead(cx,t,W,H,now,q,swarm.stage);continue;}
    if(now<t.born+t.delay*1000)continue;
    var tg=t.boss?BOSSP:SL[rk++];
    if(!tg){t.y=-1.2;t.arr=false;t.ent=0;continue;}
    if(!t.ent){t.ent=1;t.y=tg[1];t.x=1.2;}
    var tx=desk?0.4+(tg[0]-0.26)*0.75:tg[0];
    t.x+=(tx-t.x)*Math.min(1,dt*3.5);t.y+=(tg[1]-t.y)*Math.min(1,dt*2.6);t.arr=Math.abs(t.y-tg[1])<0.015;ord.push(q);}
  ord.sort(function(a,b){return swarm[a].y-swarm[b].y;});
  for(var oi=0;oi<ord.length;oi++){
    var i=ord[oi],s=swarm[i];
    s.ox*=Math.exp(-dt*8);
    var sz=s.boss?168:96;
    var x=s.x*W+Math.sin(clock/380+i)*8+s.ox, y=(root.YM?root.YM(s.y):s.y)*H;
    if(root.PFoe&&root.PFoe(cx,s,x,y,now,i,swarm.stage))continue;
    var im=s.boss?imgs[3+(s.kind%3)]:imgs[s.kind];
    cx.save();cx.translate(x,y);
    if(now<s.flash){cx.filter='brightness(2.4)';cx.shadowColor='#fff';cx.shadowBlur=22;}
    else{cx.shadowColor=s.boss?'#ff5a6a':'#ffb45a';cx.shadowBlur=s.boss?24:10;}
    if(im.complete&&im.naturalWidth)cx.drawImage(im,-sz/2,-sz*0.85,sz,sz);
    else{cx.fillStyle=['#e07a8a','#8d6a3a','#e0a05a'][s.kind];cx.beginPath();cx.arc(0,-sz*0.3,sz*0.28,0,7);cx.fill();}
    cx.filter='none';cx.shadowBlur=0;
    if(s.boss){cx.fillStyle='#1a0c10';cx.fillRect(-46,-sz*0.95,92,10);cx.fillStyle='#ff4660';cx.fillRect(-46,-sz*0.95,92*(s.hp/s.max),10);cx.strokeStyle='#ffe7a8';cx.strokeRect(-46,-sz*0.95,92,10);}
    cx.restore();
  }
  for(var j=fxs.length-1;j>=0;j--){
    var f=fxs[j];f.age+=dt;if(f.age>0.35){fxs.splice(j,1);continue;}
    var k=f.age/0.35,x1=f.x*W,y1=(root.YM?root.YM(f.y):f.y)*H,x2=f.tx*W,y2=(root.YM?root.YM(f.ty):f.ty)*H;if(root.PFx&&root.PFx(cx,f,k,x2,y2))continue;
    cx.save();cx.globalAlpha=1-k;cx.strokeStyle=f.crit?'#ffe56a':'#ffd0a0';cx.lineWidth=f.crit?8:5;cx.lineCap='round';
    if(f.shot){var px=x1+(x2-x1)*k,py=y1+(y2-y1)*k;cx.fillStyle='#9fd0ff';cx.shadowColor='#7af0ff';cx.shadowBlur=16;cx.beginPath();cx.arc(px,py,7,0,7);cx.fill();}
    else{cx.beginPath();cx.arc((x1+x2)/2,y2-10,26+k*20,-2.4,-0.2);cx.stroke();}
    cx.restore();
  }
  for(var c=coins.length-1;c>=0;c--){
    var q=coins[c];q.age+=dt;if(q.age>0.6){coins.splice(c,1);continue;}if(root.PCoin&&root.PCoin(cx,q,W,H))continue;
    cx.globalAlpha=1-q.age/0.6;cx.fillStyle=q.poof?'#d9c6ff':'#ffd54a';
    cx.beginPath();cx.arc(q.x*W+Math.cos(q.a)*q.age*70,(root.YM?root.YM(q.y):q.y)*H+Math.sin(q.a)*q.age*50-q.age*30,q.poof?10:4,0,7);cx.fill();
  }
  cx.globalAlpha=1;
};
function tickRewards(){
  if(!root.g||!g.s||!g.s.picked||tab!=='battle'||window.cfPause)return;
  var now=Date.now();if(now-lastTick<1500)return;lastTick=now;
  syncSwarm();
  var bits=chapterBits(dstage());
  var bonus=crestPower();
  var gold=12+bits.ch*6+bonus;
  if(g.earn)g.earn(gold);else g.s.gold+=gold;
  if(g.s.lvl<8&&g.gainXP)g.gainXP(20);
  var foe=front();
  hits++;
  var crit=hits%4===0;
  if(foe){
    foe.flash=performance.now()+90;foe.ox+=crit?36:22;
    fxs.push({x:0.28,y:0.74,tx:foe.x,ty:foe.y,age:0,crit:crit,shot:foe.kind===2});
    popNum(crit?'CRIT '+gold:'+'+gold,crit?'#ff9a2a':'#ffd56a',foe.x,foe.y-0.22);
    if(crit||foe.boss)addShake(foe.boss?12:7);
    if(foe.hp<=0){foe.dead=true;for(var i=0;i<8;i++)coins.push({x:foe.x,y:foe.y,a:i,age:0,poof:i<3});}
  }else popNum('+'+gold,'#ffd56a');
  if(typeof sfx==='function')sfx(crit?'crit':'coin');
  
  if(g.s.stage!==seenStage){
    if(seenStage&&g.s.stage>seenStage){
      var board=g.s.crestBoard=g.s.crestBoard||[];
      if(board.length<16)board.push(grantFor(g.s.stage));
    }
    seenStage=g.s.stage;swarm.stage=0;
  }
}
function dstage(){return root.CFStage?root.CFStage():((root.g&&g.s&&g.s.stage)||1);}
function syncKills(){if(!root.g||!g.s||!g.s.picked||!root.CFFoeFrac)return;var e=root.CFFoeFrac();if(e==null)return;syncSwarm();var n=swarm.length;if(!n)return;
 var want=Math.round((1-e)*n);if(e>0&&want>=n)want=n-1;var boss=null,i;for(i=0;i<n;i++)if(swarm[i].boss)boss=swarm[i];
 if(boss&&!boss.dead)boss.hp=Math.max(0,Math.ceil(boss.max*e));var dead=n-alive(),kn=0;
 while(dead<want){var f=null;for(var j=0;j<n;j++){var s=swarm[j];if(s.dead||(s.boss&&e>0))continue;if(!f||(f.boss&&!s.boss)||(!s.boss&&s.y>f.y))f=s;}if(!f)break;f.dead=true;f.hp=0;for(var c=0;c<5;c++)coins.push({x:f.x,y:f.y,a:c,age:0,poof:false});dead++;kn++;if(kn>=2)break;}}
function crestPower(){
  var b=(g.s&&g.s.crestBoard)||[], p=0;
  for(var i=0;i<b.length;i++)p+=b[i].t||1;
  return p;
}
function paintGoal(){
  if(!goal||!root.g)return;
  var on=typeof tab!=='undefined'&&tab==='battle'&&g.s.picked;
  goal.style.display=on?'block':'none';
  if(!on)return;
  var bits=chapterBits(dstage());
  document.getElementById('chap').textContent=root.CFGoalLabel?root.CFGoalLabel(bits):bits.label;
  var total=swarm.length||bits.wave, left=alive();
  document.getElementById('kills').textContent=(total-left)+'/'+total;
  var rib=document.getElementById('ribbon');
  if(rib&&g.nextGoals){
    var up=g.nextGoals().filter(function(x){return x.k==='upgrade';})[0];
    if(up){
      var name=up.text.replace(/^Upgrade /,'');
      rib.style.display='flex';
      rib.innerHTML=(root.CFRibIcon?root.CFRibIcon():'')+'<svg style="display:none" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3l7 7-2 2-7-7z" fill="#fff7e2" stroke="#3a1808" stroke-width="1.4"/><path d="M3 21l8-8 2 2-8 8z" fill="#e6c15a" stroke="#3a1808" stroke-width="1.4"/></svg><b>'+name+'</b><em>'+up.have+' / '+up.need+'</em>';
      rib.classList.toggle('ready', g.s.gold>=up.need);
    }
  }
}
function skillSum(){var s=g.s.skillLv||{}, n=0;Object.keys(s).forEach(function(k){n+=s[k]||0;});return n;}
var skillBefore=0;
function levelFlash(){
  var app=document.getElementById('app');if(!app)return;
  var el=document.createElement('div');el.id='lvlflash';el.textContent='Level up';app.appendChild(el);if(root.PAura)root.PAura();
  addShake(6);setTimeout(function(){if(el.parentNode)el.remove();},850);
}
function hookRibbon(){
  var rib=document.getElementById('ribbon');if(!rib||rib._lv)return;rib._lv=1;skillBefore=skillSum();
  rib.addEventListener('click',function(){setTimeout(function(){var n=skillSum();if(n>skillBefore){skillBefore=n;levelFlash();}},40);});
}
function boardHtml(){
  var b=g.s.crestBoard||[];
  var cells=b.map(function(c,i){return '<div class=crest data-ci="'+i+'" style="box-shadow:inset 0 0 '+(8+c.t*4)+'px rgba(255,'+(180-c.t*20)+',60,.7)"><img class=cgem src="pa/icon/crest_'+Math.min(7,Math.max(1,c.t))+'.webp" alt=""><small>Tier '+c.t+'</small></div>';}).join('');
  return '<h3>Crest board</h3><p style="font-size:13px">Drag two matching crests together. Stages grant them. Nothing here is random or paid.</p><p style="font-size:13px">Crest power +'+crestPower()+' gold each pulse.</p><div id=crestboard>'+(cells||'<p>Clear a stage to earn a crest.</p>')+'</div>';
}
var drag=null;
function bindBoard(){
  var nodes=document.querySelectorAll('#crestboard .crest');
  [].forEach.call(nodes,function(el){
    el.onpointerdown=function(e){drag={i:+el.dataset.ci,x:e.clientX,y:e.clientY,el:el};el.setPointerCapture(e.pointerId);};
    el.onpointermove=function(e){if(!drag||drag.el!==el)return;el.style.transform='translate('+(e.clientX-drag.x)+'px,'+(e.clientY-drag.y)+'px)';el.style.zIndex=5;};
    el.onpointerup=function(e){
      if(!drag||drag.el!==el)return;
      el.style.transform='';el.style.zIndex='';
      var under=document.elementFromPoint(e.clientX,e.clientY);
      var host=under&&under.closest?under.closest('[data-ci]'):null;
      var j=host?+host.dataset.ci:-1;
      var next=fuseBoard(g.s.crestBoard,drag.i,j);
      drag=null;
      if(!next)return;
      g.s.crestBoard=next;if(window.save)save();if(window.ui)ui();
    };
  });
}
var crestSig='';
function paintFusion(){
  if(typeof tab==='undefined'||tab!=='fusion'||!root.g)return;
  var p=document.getElementById('panel');if(!p)return;
  var sig=JSON.stringify(g.s.crestBoard||[]);
  if(p.dataset.crest===sig&&p.querySelector('#crestboard'))return;
  p.dataset.crest=sig;p.innerHTML=boardHtml();bindBoard();
}
function fitFx(){
  var cv=document.getElementById('cv');if(!cv||!fx.parentNode)return;
  var a=document.getElementById('app').getBoundingClientRect(), r=cv.getBoundingClientRect();
  fx.style.left=(r.left-a.left)+'px';fx.style.top=(r.top-a.top)+'px';
  fx.style.width=r.width+'px';fx.style.height=r.height+'px';
  var d=Math.min(2,window.devicePixelRatio||1);
  var w=Math.max(2,Math.round(r.width*d)), h=Math.max(2,Math.round(r.height*d));
  if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h;}
}
function drawFx(){
  if(!fx.parentNode)return;
  fitFx();
  var c=fx.getContext('2d'), d=Math.min(2,window.devicePixelRatio||1);
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,fx.width,fx.height);
  var W=fx.clientWidth,H=fx.clientHeight;
  for(var i=nums.length-1;i>=0;i--){
    var n=nums[i];n.age+=16;if(n.age>700){nums.splice(i,1);continue;}
    var k=n.age/700;
    var cr=n.t.indexOf('CRIT')===0,sz=cr?40*(k<0.1?0.55+4.5*k:1.0+0.2*(0.1-Math.min(k,0.1))-0.18*(k-0.1)):(42-k*10);c.globalAlpha=window.CFCapture?0:Math.min(1,(1-k)*1.4);c.font='900 '+sz+'px Cinzel,serif';c.textAlign='center';
    c.lineWidth=cr?9:6;c.strokeStyle='#1a0c08';c.strokeText(n.t,n.x*W,(root.YM?root.YM(n.y):n.y)*H-k*48);
    c.fillStyle=n.c;c.fillText(n.t,n.x*W,(root.YM?root.YM(n.y):n.y)*H-k*48);
  }
  c.globalAlpha=1;
  var cv=document.getElementById('cv');
  if(cv){if(shake>0.6){cv.style.transform='translate('+((Math.random()-0.5)*shake)+'px,'+((Math.random()-0.5)*shake)+'px)';shake*=0.9;}else cv.style.transform='';}
  requestAnimationFrame(drawFx);
}
function boot(){
  mount();
  if(root.g&&g.s){g.s.crestBoard=g.s.crestBoard||[];seenStage=g.s.stage||1;}
  var prev=root.ui;
  if(prev){
    root.ui=function(){var r=prev.apply(this,arguments);document.body.classList.toggle('battling',tab==='battle');paintGoal();paintFusion();return r;};
  }
  setInterval(function(){syncKills();tickRewards();paintGoal();hookRibbon();},200);
  requestAnimationFrame(drawFx);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
root.CrestRealm={swarm:function(){return swarm;},reset:function(){swarm.stage=0;},chapterBits:chapterBits,fuseBoard:fuseBoard,grantFor:grantFor};
})(typeof window!=='undefined'?window:globalThis);
