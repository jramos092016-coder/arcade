/* Gator Golf 1.8.0 clarity layer: goal bar, stroke pips, cup glow, hole-clear banner naming the next hole,
   out-of-strokes screen with a reason and one tip, course path, 3-icon play bar. */
(function(){
  "use strict";
  function maxStrokes(par){return par*2+3;}
  var hole={chomps:0,bumps:0,failed:false};
  function L(){return GG.LEVELS.length;}
  function el(tag,id,cls){var e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;return e;}
  /* ---- goal bar ---- */
  var _hud=window.hud;
  window.hud=function(){
    _hud.apply(this,arguments);
    if(!st)return;
    var cove=st.course==="cove",n=cove?GG.COVE.length:L();
    var lvl=document.getElementById("lvl"),sc=document.getElementById("score");
    var segs="";for(var i=0;i<n;i++){var b=(cove?(save.best2||{}):save.best)[i];segs+='<i class="'+(i===st.i?"cur":(b!=null?"done":""))+'"></i>';}
    lvl.innerHTML='<b>'+(st.daily?"Daily · ":"")+'Hole '+(st.i+1)+'<small>/'+n+'</small></b><span class="segs">'+segs+'</span>';
    var par=st.l.par,mx=maxStrokes(par),pips="";
    for(var k=1;k<=mx;k++){var c=k<=par?"g":k<=par+2?"y":"r";pips+='<i class="'+c+(k<=st.strokes?" used":"")+'"></i>';}
    var s3=st.strokes<=par?3:st.strokes<=par+2?2:1;
    sc.innerHTML='<b>Par '+par+'</b><span class="pips">'+pips+'</span><span class="st3">'+"★".repeat(s3)+'<em>'+"★".repeat(3-s3)+'</em></span>';
    placeGlow();
  };
  /* ---- glowing cup marker so the goal is clear in 3 seconds ---- */
  var glow=null;
  function placeGlow(){
    var wrap=document.getElementById("wrap");if(!wrap||!st)return;
    if(!glow){glow=el("div","cupGlow");wrap.appendChild(glow);}
    glow.style.left=(st.l.h[0]/GG.W*100)+"%";glow.style.top=(st.l.h[1]/GG.H*100)+"%";
    glow.style.display=st.done?"none":"block";
  }
  /* ---- per-hole tracking ---- */
  var _load=window.load;
  window.load=function(){hole={chomps:0,bumps:0,failed:false};var r=_load.apply(this,arguments);hideFail();return r;};
  var _sim=window.simOnce;
  window.simOnce=function(now){_sim.apply(this,arguments);if(!st)return;
    if(st.event==="chomp")hole.chomps++;if(st.event==="bump")hole.bumps++;
    if(st.event==="stop"||st.event==="chomp")checkFail();
    if(st.event==="sink"&&glow)glow.style.display="none";
  };
  /* ---- out of strokes ---- */
  var failBox=null;
  function hideFail(){if(failBox)failBox.hidden=true;}
  function checkFail(){
    if(!st||st.done||hole.failed||st.daily)return;
    var mx=maxStrokes(st.l.par);if(st.strokes<mx)return;
    hole.failed=true;
    var why,tip;
    if(hole.chomps>=2){why="The gators kept sending you back.";tip="Aim wide of the gator's mouth.";}
    else if(hole.bumps>=4){why="Too many bounces off the walls.";tip="Pull back less. Soft putts stop sooner.";}
    else {why="You ran out of strokes.";tip="Aim at the glowing cup. Bank off a wall if it's blocked.";}
    if(window.SunnyAnalytics){try{SunnyAnalytics.level("fail",levelId(),st.strokes);}catch(e){}}
    setTimeout(function(){
      if(!failBox){failBox=el("div","failBox");document.body.appendChild(failBox);}
      failBox.innerHTML='<div class="panel rise"><p class="holename">Hole '+(st.i+1)+' · '+st.l.n+'</p><h2>Out of strokes</h2>'+
        '<p class="why">'+why+'</p><p class="tipline">Tip: '+tip+'</p><p class="result">'+st.strokes+' strokes · limit '+maxStrokes(st.l.par)+'</p>'+
        '<button class="btn primary" type="button" id="failRetry">Retry</button></div>';
      failBox.hidden=false;
      document.getElementById("failRetry").onclick=function(){hideFail();load(st.i,st.course==="cove"?{cove:true}:undefined);};
    },500);
  }
  /* ---- hole clear: banner + next hole ---- */
  var _win=window.win;
  window.win=function(){
    _win.apply(this,arguments);
    var p=ov.querySelector(".panel");if(!p||!st)return;
    var list=st.course==="cove"?GG.COVE:GG.LEVELS,i=st.i;
    var h=p.querySelector("h2");if(h){var b=el("p",null,"clearBanner");b.textContent="HOLE "+(i+1)+" CLEAR!";p.insertBefore(b,h);}
    var nx=list[i+1];
    var res=p.querySelector(".result");
    if(nx&&res){var n=el("p",null,"nextLine");n.innerHTML='Next: <b>Hole '+(i+2)+' · '+nx.n+'</b> · Par '+nx.par;res.after(n);}
    var nb=p.querySelector("[data-next]");if(nb)nb.textContent="Play Hole "+(i+2);
    if(res){var pr=el("div",null,"pathMini");pr.innerHTML=pathHTML(st.course==="cove");res.before(pr);}
  };
  /* ---- course path ---- */
  function pathHTML(cove){
    var list=cove?GG.COVE:GG.LEVELS,book=cove?(save.best2||{}):save.best,h='<div class="gpath">';
    var next=0;while(next<list.length&&book[next]!=null)next++;
    for(var i=0;i<list.length;i++){var b=book[i],s=b!=null?GG.stars(b,list[i].par):0;
      var cls=b!=null?"done":(i===next?"next":"lk");if(i===list.length-1)cls+=" king";
      h+='<span class="gn '+cls+'" title="Hole '+(i+1)+'"><b>'+(i===list.length-1?"&#9819;":(i+1))+'</b><i>'+(s?"★".repeat(s):"")+'</i></span>';}
    return h+'</div><p class="gsum">'+Math.min(next,list.length)+' of '+list.length+' holes clear · '+totalStars()+' ★</p>';
  }
  var _menu=window.menu;
  window.menu=function(){_menu.apply(this,arguments);var head=ov.querySelector(".panelhead");if(head&&!ov.querySelector(".gpathWrap")){var d=el("div",null,"gpathWrap");d.innerHTML=pathHTML(courseTab==="cove");head.after(d);}};
  /* ---- title: show next hole ---- */
  function titlePath(){var c=document.querySelector("#title .card");if(!c)return;var d=document.getElementById("titlePath");if(!d){d=el("div","titlePath","gpathWrap");var a=c.querySelector(".actions");c.insertBefore(d,a);}d.innerHTML=pathHTML(false);}
  var _title=window.showTitle;window.showTitle=function(){_title.apply(this,arguments);titlePath();};
  /* ---- play bar: 3 icons max (retry, pause, ?). Levels, sound, settings move into Pause. ---- */
  function setupPause(){
    var panel=document.querySelector("#pause .panel"),res=document.getElementById("resume");if(!panel||!res)return;
    var row=el("div","pauseMore");
    [["menu","Levels"],["snd","Sound"],["gear","Settings"]].forEach(function(x){var b=el("button",null,"btn");b.type="button";b.textContent=x[1];
      b.onclick=function(){var t=document.getElementById(x[0]);if(x[0]!=="snd"){closePause();}t.click();};row.appendChild(b);});
    panel.insertBefore(row,res.nextSibling);
    document.body.classList.add("clarity3");
  }
  /* ---- desktop side card ---- */
  function sideCard(){
    var s=el("div",null,"sideCard");document.getElementById("app").appendChild(s);
    setInterval(function(){if(!st||s.offsetParent===null)return;var par=st.l.par;
      s.innerHTML='<p class="k">HOLE '+(st.i+1)+'</p><h3>'+st.l.n+'</h3><p class="goal">Sink it in <b>'+par+'</b> for ★★★</p><p class="sm">Out of strokes at '+maxStrokes(par)+'</p>'+pathHTML(st.course==="cove");},400);
  }
  function boot(){setupPause();sideCard();titlePath();}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  window.GGClarity={maxStrokes:maxStrokes,get hole(){return hole;}};
})();
