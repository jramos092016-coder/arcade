/* Airboat Dash 1.2.0 clarity layer: levels as distance goals, goal bar, level-clear banner, crash reasons, level path. */
(function(){
  "use strict";
  var KEY="ad_levels";
  var MAXL=20;
  function D(n){return 150+150*n;}               /* Level n: reach D(n) m in one run */
  function M2(n){return Math.ceil(D(n)/110);}      /* 2 stars: this many mangos by the goal */
  function M3(n){return Math.ceil(D(n)/65);}       /* 3 stars */
  var NAMES=["Lily Lane","Gator Gap","Mango Run","Cypress Bend","Log Jam","Heron Reach","Sawgrass Sprint","Moss Narrows","Sunset Shoals","Bayou Boss","Turtle Turn","Reed Maze","Pelican Point","Mangrove Mile","Storm Creek","Firefly Flats","Hollow Log","Panther Pass","Big Cypress","Everglades King"];
  var save={stars:{}};
  try{save=JSON.parse(localStorage.getItem(KEY))||save;}catch(e){}
  if(!save.stars)save.stars={};
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}}
  function cleared(){var n=0;for(var i=1;i<=MAXL;i++)if(save.stars[i])n=i;else break;return n;}
  function totalStars(){var t=0;for(var k in save.stars)t+=save.stars[k]|0;return t;}
  function starsFor(n,m){return m>=M3(n)?3:m>=M2(n)?2:1;}
  var run={lv:1,lastSt:null,banner:null};
  function resetRun(st){run.lastSt=st;run.lv=1;run.banner=null;}
  function curLevel(st){
    if(run.lastSt!==st)resetRun(st);
    return run.lv;
  }
  function meters(st){return Math.floor((st.dist||0)/10);}
  function tick(st,fx){
    if(!st||!st.alive)return;
    var lv=curLevel(st);
    if(lv>MAXL)return;
    if(meters(st)>=D(lv)){
      var s=starsFor(lv,st.mangos||0), prev=save.stars[lv]|0, isNew=!prev;
      if(s>prev){save.stars[lv]=s;persist();}
      run.banner={lv:lv,stars:s,t:0,isNew:isNew};
      run.lv=lv+1;
      if(fx)fx(lv,s);
      if(window.SunnyAnalytics){try{SunnyAnalytics.level("complete","level_"+lv,s);}catch(e){}}
    }
  }
  function star(ctx,x,y,r,on){
    ctx.beginPath();
    for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.45:r;ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}
    ctx.closePath();ctx.fillStyle=on?"#ffd23f":"rgba(255,255,255,0.25)";ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle=on?"#b86b00":"rgba(0,0,0,0.25)";ctx.stroke();
  }
  /* Goal bar under the score pill: LEVEL n, progress to the finish buoy, mangos toward stars. */
  function drawGoal(ctx,L,st,text,pathRound,iconMango,dt){
    if(!st)return;
    var lv=curLevel(st), m=meters(st);
    var w=Math.min(330,L.hudW+90), x=Math.round(L.hudX+L.hudW/2-w/2), y=L.hudY+L.hudH+(st.boost>0?20:10), h=44;
    ctx.save();
    var g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,"rgba(255,214,90,0.97)");g.addColorStop(1,"rgba(236,150,40,0.97)");
    ctx.shadowColor="rgba(255,190,60,0.6)";ctx.shadowBlur=14;
    ctx.fillStyle=g;pathRound(ctx,x,y,w,h,14);ctx.fill();ctx.shadowBlur=0;
    ctx.lineWidth=2;ctx.strokeStyle="#7a3c00";ctx.stroke();
    if(lv>MAXL){text(ctx,"All 20 levels clear!",x+w/2,y+h/2,700,16,"#3b1d00");ctx.restore();return;}
    text(ctx,"LEVEL "+lv,x+36,y+15,700,13,"#3b1d00");
    text(ctx,m+"/"+D(lv)+" m",x+36,y+32,600,11,"#5a2e00");
    var bx=x+74,bw=w-74-70,by=y+14,bh=16;
    ctx.fillStyle="rgba(60,25,0,0.35)";pathRound(ctx,bx,by,bw,bh,8);ctx.fill();
    var prevD=0,f=Math.max(0,Math.min(1,m/D(lv)));
    var gg=ctx.createLinearGradient(bx,0,bx+bw,0);gg.addColorStop(0,"#5ee06a");gg.addColorStop(1,"#c8ff6a");
    ctx.fillStyle=gg;pathRound(ctx,bx,by,Math.max(bh,bw*f),bh,8);ctx.fill();
    /* finish flag at the end of the bar */
    ctx.fillStyle="#fff";ctx.fillRect(bx+bw-3,by-6,3,bh+10);
    ctx.fillStyle="#ef3b2c";ctx.beginPath();ctx.moveTo(bx+bw,by-6);ctx.lineTo(bx+bw+12,by-1);ctx.lineTo(bx+bw,by+4);ctx.fill();
    iconMango(ctx,x+w-52,y+h/2);
    var mg=st.mangos||0, tgt=mg>=M2(lv)?M3(lv):M2(lv);
    text(ctx,mg+"/"+tgt,x+w-24,y+15,700,13,"#3b1d00");
    var sNow=starsFor(lv,mg);
    for(var i=0;i<3;i++)star(ctx,x+w-36+i*12,y+32,5,i<sNow);
    ctx.restore();
    if(run.banner){run.banner.t+=dt||0.016;if(run.banner.t>2.4)run.banner=null;}
  }
  /* Big banner after a level clears. The run keeps going toward the next level. */
  function drawBanner(ctx,cssW,cssH,text,pathRound,motionOff){
    var b=run.banner;if(!b)return;
    var t=b.t, a=t<0.25?t/0.25:t>2.0?Math.max(0,(2.4-t)/0.4):1;
    var sc=motionOff?1:(t<0.25?0.6+0.4*(t/0.25)+Math.sin(t/0.25*Math.PI)*0.12:1);
    var w=Math.min(340,cssW-30),h=132,x=cssW/2,y=cssH*0.34;
    ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.scale(sc,sc);
    var g=ctx.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,"#fff4c4");g.addColorStop(1,"#ffc65a");
    ctx.shadowColor="rgba(255,200,60,0.9)";ctx.shadowBlur=30;
    ctx.fillStyle=g;pathRound(ctx,-w/2,-h/2,w,h,22);ctx.fill();ctx.shadowBlur=0;
    ctx.lineWidth=3;ctx.strokeStyle="#9a4a00";ctx.stroke();
    text(ctx,"LEVEL "+b.lv+" CLEAR!",0,-h/2+28,700,26,"#8a2c00");
    for(var i=0;i<3;i++)star(ctx,-36+i*36,-h/2+66,15,i<b.stars);
    var nx=b.lv+1;
    text(ctx,nx<=MAXL?("Next: Level "+nx+" · "+D(nx)+" m"):"You beat the swamp!",0,h/2-20,600,15,"#3b1d00");
    ctx.restore();
  }
  var TIPS={log:["Hit a log!","Watch the lane ahead and tap early."],gator:["Gator bump!","Gators drift. Steer to an empty lane."],stump:["Hit a stump!","Stumps hide at night. Stay in open water."]};
  function crashInfo(st){
    var c=(st&&st.cause)||"";var t=TIPS[c]||["Splash!","Tap early to change lanes."];
    var lv=st?curLevel(st):1;
    return {title:t[0],tip:t[1],line:lv>MAXL?"All levels clear":("Level "+lv+": "+(st?meters(st):0)+" / "+D(lv)+" m"),
      frac:st?Math.min(1,meters(st)/D(Math.min(lv,MAXL))):0};
  }
  /* Level path on the title screen (DOM strip). */
  var strip=null;
  function buildStrip(){
    strip=document.createElement("div");strip.id="adPath";
    document.body.appendChild(strip);paintStrip();
  }
  function paintStrip(){
    if(!strip)return;var c=cleared(),h='<div class="pt">Level '+Math.min(c+1,MAXL)+' · '+NAMES[Math.min(c,MAXL-1)]+' · '+totalStars()+'/'+(MAXL*3)+' ★</div><div class="nodes">';
    var from=Math.max(1,Math.min(c-1,MAXL-6));
    for(var i=from;i<from+7&&i<=MAXL;i++){var s=save.stars[i]|0,cls=s?"done":(i===c+1?"next":"lock");
      h+='<span class="nd '+cls+(i%10===0?" boss":"")+'"><b>'+(i%10===0?"&#9819;":i)+'</b><i>'+(s?"★".repeat(s):(i===c+1?D(i)+"m":""))+'</i></span>';
      if(i<from+6&&i<MAXL)h+='<span class="ln'+(s?" on":"")+'"></span>';}
    strip.innerHTML=h+'</div>';
  }
  var lastMode="";
  function syncMode(mode){
    if(!strip)return;
    if(mode!==lastMode){lastMode=mode;strip.style.display=(mode==="menu")?"block":"none";if(mode==="menu")paintStrip();}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",buildStrip);else buildStrip();
  window.ADClarity={get st(){return run.lastSt;},D:D,tick:tick,drawGoal:drawGoal,drawBanner:drawBanner,crashInfo:crashInfo,syncMode:syncMode,curLevel:curLevel,save:save,cleared:cleared};
})();
