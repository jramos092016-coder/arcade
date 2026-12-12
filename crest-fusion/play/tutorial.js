/* Guided first run. The flag lives in localStorage, not in the save envelope. */
(function(){
var FLAG='cftut',HINTS='cfhints',STR={},step=null,t0=0,finger=null,bar=null;
var FALLBACK={"tut.tapHero":"Tap this hero.","tut.upgrade":"Tap the gold bar.","tut.skip":"Skip","tut.how":"How to play","tut.done":"You are ready.","howto.1":"Tap a hero to start.","howto.2":"Fights play on their own.","howto.3":"Tap the gold bar to upgrade.","pause.title":"Paused","pause.resume":"Resume","hint.combo":"Skills mix into combos.","hint.gear":"Gear drops as you win.","hint.away":"Away rewards grow over time."};
function t(k){return STR[k]||FALLBACK[k]||'';}
function seen(){try{return localStorage.getItem(FLAG)==='1';}catch(e){return false;}}
function mark(){try{localStorage.setItem(FLAG,'1');}catch(e){}}
function hinted(k){try{return JSON.parse(localStorage.getItem(HINTS)||'[]').indexOf(k)>=0;}catch(e){return false;}}
function markHint(k){try{var a=JSON.parse(localStorage.getItem(HINTS)||'[]');if(a.indexOf(k)<0)a.push(k);localStorage.setItem(HINTS,JSON.stringify(a));}catch(e){}}
function app(){return document.getElementById('app');}
function ensure(){
  if(finger)return;
  var root=app();if(!root)return;
  var help=document.createElement('div');help.id='cfhelp';
  help.innerHTML='<button type=button id=cfhow aria-label="How to play">?</button><button type=button id=cfpauseBtn aria-label="Pause">II</button>';
  root.appendChild(help);
  help.querySelector('#cfhow').onclick=function(e){e.stopPropagation();replay();};
  help.querySelector('#cfpauseBtn').onclick=function(e){e.stopPropagation();openPause();};
  bar=document.createElement('div');bar.id='cftutbar';bar.hidden=true;
  bar.innerHTML='<span id=cftutline></span><button type=button class=btn id=cftutskip></button>';
  root.appendChild(bar);
  bar.querySelector('#cftutskip').onclick=function(e){e.stopPropagation();skip();};
  finger=document.createElement('div');finger.className='cftut-finger';finger.hidden=true;
  finger.innerHTML='<svg viewBox="0 0 64 64" width="54" height="54"><path d="M18 8h10v28h-10z" fill="#ffe9a0" stroke="#2a1a5e" stroke-width="3"/><path d="M18 28c8 2 20 8 22 18 1 6-4 12-12 12H16c-6 0-10-4-10-10V36c0-4 4-8 8-8h4z" fill="#ffe9a0" stroke="#2a1a5e" stroke-width="3"/></svg>';
  root.appendChild(finger);
  var pause=document.createElement('div');pause.id='cfpause';
  pause.innerHTML='<div class=box><h3 id=cfpauseTitle></h3><div class=howrow><svg width="54" height="40" viewBox="0 0 54 40"><rect x="4" y="6" width="18" height="28" rx="4" fill="#ffd54a"/><circle cx="36" cy="16" r="8" fill="#ffe9a0" stroke="#2a1a5e" stroke-width="2"/></svg><span id=how1></span></div><div class=howrow><svg width="54" height="40" viewBox="0 0 54 40"><circle cx="16" cy="22" r="10" fill="#c47a3a"/><circle cx="38" cy="22" r="10" fill="#ff8aa0"/></svg><span id=how2></span></div><div class=howrow><svg width="54" height="40" viewBox="0 0 54 40"><rect x="4" y="14" width="46" height="14" rx="7" fill="#ffd54a"/></svg><span id=how3></span></div><button type=button class=btn id=cfresume></button></div>';
  root.appendChild(pause);
  document.getElementById('cfresume').onclick=function(){closePause();};
  var hint=document.createElement('div');hint.id='cfhint';hint.onclick=function(){hint.style.display='none';};
  root.appendChild(hint);
  fillPause();
}
function fillPause(){
  var title=document.getElementById('cfpauseTitle');if(!title)return;
  title.textContent=t('pause.title');
  document.getElementById('how1').textContent=t('howto.1');
  document.getElementById('how2').textContent=t('howto.2');
  document.getElementById('how3').textContent=t('howto.3');
  document.getElementById('cfresume').textContent=t('pause.resume');
  var skip=document.getElementById('cftutskip');if(skip)skip.textContent=t('tut.skip');
  var how=document.getElementById('cfhow');if(how)how.setAttribute('aria-label',t('tut.how'));
}
function openPause(){ensure();var p=document.getElementById('cfpause');if(!p)return;fillPause();p.style.display='flex';window.cfPause=true;}
function closePause(){var p=document.getElementById('cfpause');if(p)p.style.display='none';window.cfPause=false;}
function target(){
  if(step==='hero'){var card=document.querySelector('#pick .hcard');return card&&(card.querySelector('img')||card);}
  if(step==='upgrade')return document.getElementById('ribbon');
  return null;
}
function place(){
  if(!finger||!step){if(finger)finger.style.display='none';return;}
  var el=target();if(!el){finger.style.display='none';return;}
  var root=app(),a=root.getBoundingClientRect(),b=el.getBoundingClientRect();
  if(b.width<2){finger.hidden=true;return;}
  try{el.scrollIntoView({block:'nearest',inline:'nearest'});}catch(e){}
  b=el.getBoundingClientRect();
  finger.style.display='block';finger.classList.add('go');
  finger.style.left=(b.left-a.left+b.width/2)+'px';
  finger.style.top=(b.top-a.top+b.height/2)+'px';
}
function show(which){
  ensure();step=which;if(!t0)t0=Date.now();
  bar.style.display='flex';
  document.getElementById('cftutline').textContent=t(which==='hero'?'tut.tapHero':'tut.upgrade');
  document.getElementById('cftutskip').textContent=t('tut.skip');
  place();
}
function hideTut(){step=null;if(bar)bar.style.display='none';if(finger){finger.style.display='none';finger.classList.remove('go');}}
function finish(kind){
  if(!step&&kind==='skip'){mark();return;}
  hideTut();mark();
  if(window.SunnyAnalytics&&SunnyAnalytics.design)SunnyAnalytics.design(kind==='skip'?'tutorial:skip':'tutorial:complete');
  window.CFTutorial.elapsed=t0?Date.now()-t0:0;window.CFTutorial.done=kind;
  if(kind!=='skip')hint('tut.done');
}
function skip(){if(!step)return;finish('skip');}
function begin(force){
  ensure();
  if(!force&&seen())return;
  t0=Date.now();window.CFTutorial.elapsed=0;window.CFTutorial.done='';
  if(window.g&&g.s&&g.s.picked)show('upgrade');
  else show('hero');
}
function replay(){begin(true);}
function onDown(e){
  if(!step)return;
  var n=e.target;
  if(step==='hero'&&n.closest&&n.closest('#pick .hcard')){setTimeout(function(){if(step==='hero')show('upgrade');},400);}
  if(step==='upgrade'&&n.closest&&n.closest('#ribbon'))finish('complete');
}
function hint(key){
  if(step||hinted(key))return;
  var line=t(key);if(!line)return;
  markHint(key);
  var el=document.getElementById('cfhint');if(!el)return;
  el.textContent=line;el.style.display='block';
  clearTimeout(el._t);el._t=setTimeout(function(){el.style.display='none';},4000);
}
function watch(){
  place();
  if(step==='upgrade'){var r=document.getElementById('ribbon');if(r&&r.textContent&&r.style.display==='none')r.style.display='block';}
  if(step)return;
  var shown=document.getElementById('cfhint');if(shown&&shown.style.display==='block')return;
  if(!window.g||!g.s||!g.s.picked)return;
  var combo=!/Mix tags/.test(document.body.innerText)&&/Active combo/.test(document.body.innerText);
  if(combo)hint('hint.combo');
  else if(g.s.bag&&g.s.bag.length)hint('hint.gear');
  else if(document.querySelector('.storecard'))hint('hint.away');
}
var oldHold=window.battleHold;
window.battleHold=function(){return !!window.cfPause||(typeof oldHold==='function'&&oldHold());};
document.addEventListener('pointerdown',onDown,true);
window.CFTutorial={start:begin,replay:replay,skip:skip,elapsed:0,done:'',step:function(){return step;}};
fetch('strings-en.json').then(function(r){return r.json();}).then(function(j){STR=j||{};fillPause();}).catch(function(){STR=FALLBACK;});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
function boot(){ensure();setInterval(watch,300);if(!seen())setTimeout(function(){begin(false);},200);}
})();
