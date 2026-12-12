// Crest Fusion Home hub (Oct 24): live island map fills Home, profile top-left, currencies top-right,
// round shortcut column down the right edge with red dots, edge/non-map swipe between tabs, launch news board.
(function(){
var app=document.getElementById('app'),L=function(){return Game.HUB_LABELS[g.lang()]},esc=function(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var css=document.createElement('style');css.textContent='#prof,#res{z-index:5!important}#res #mini,#res #mreg{display:none!important}'
 +'#hubcol{position:absolute;right:6px;top:84px;bottom:56px;z-index:5;display:none;flex-direction:column;align-items:center;gap:4px;overflow-y:auto;scrollbar-width:none;padding:6px 2px 6px 6px}#hubcol::-webkit-scrollbar{display:none}'
 +'#hubcol .hi{position:relative;width:50px;flex:none;text-align:center;font-size:9.5px;font-weight:900;text-shadow:0 1px 0 #000,0 0 4px #000;cursor:pointer;line-height:1.1}'
 +'#hubcol .hc{width:46px;height:46px;margin:0 auto 2px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#5a48c8,#2a1a5e);border:2.5px solid #ffd54a;box-shadow:0 3px 0 #0007;display:flex;align-items:center;justify-content:center}'
 +'#hubcol .hc svg{width:28px;height:28px}#hubcol .dot{top:-3px;right:-1px}#hubcol .bd{position:absolute;top:30px;left:50%;transform:translateX(-50%);background:#ff7a4a;border:1.5px solid #fff;border-radius:7px;font-size:8.5px;padding:0 4px}'
 +'@keyframes swl{from{transform:translateX(46px);opacity:.25}to{transform:none;opacity:1}}@keyframes swr{from{transform:translateX(-46px);opacity:.25}to{transform:none;opacity:1}}.swl{animation:swl .2s ease-out}.swr{animation:swr .2s ease-out}'
 +'#news .nt{display:flex;gap:6px;margin:8px 0}#news .nt button{flex:1;border:2px solid #6d5bd0;background:#2c1f6b;color:#fff;border-radius:10px;padding:8px 0;font-weight:900;min-height:40px}#news .nt button.on{background:#ffd54a;color:#2a1a5e;border-color:#ffd54a}'
 +'#news .ni{background:#1b1240;border:2px solid #6d5bd0;border-radius:12px;padding:8px 10px;margin:6px 0;text-align:left;font-size:12.5px}#news .ni b{color:#ffd54a;display:block;font-size:13.5px}#news .ni small{color:#c9bdf5}#news .nl{max-height:46vh;overflow:auto}'
 +'#news label{display:flex;gap:8px;align-items:center;justify-content:center;font-size:13px;font-weight:800;margin:8px 0;min-height:40px}#news input{width:22px;height:22px}';
document.head.appendChild(css);
var col=document.createElement('div');col.id='hubcol';app.appendChild(col);
var BAT='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M4 4l11 11M20 4L9 15" stroke="#ffd54a"/><path d="M13 17l4 4M11 17l-4 4M15 15l3-3M9 15l-3-3"/></svg>';
function render(){var it=MenuX.items(),T=L();col.innerHTML='<div class=hi onclick="Menu.go(\'battle\')"><div class=hc>'+BAT+'</div>'+T.battle+'</div>'+it.map(function(x){return '<div class=hi data-k="'+x[0]+'" onclick="Menu.tile(\''+x[0]+'\')"><div class=hc>'+x[1]+'</div>'+T[x[0]]+(x[3]?'<span class=bd>'+x[3]+'</span>':'')+MenuX.dot(x[2])+'</div>'}).join('')}
window.hubRender=render;
var oUI=ui;ui=window.ui=function(){oUI.apply(this,arguments);var home=tab==='home';col.style.display=home&&g.s.picked&&!g.needsLangPick()?'flex':'none';document.getElementById('panel').style.display=home?'none':'';document.getElementById('talk').style.display=home?'none':document.getElementById('talk').style.display;if(home)render()};
// ---- swipe between tabs: only from screen edges or on non-map areas, so the joystick and tap-to-move keep working ----
var sw=null;app.addEventListener('touchstart',function(e){if(e.touches.length!==1){sw=null;return}var t=e.touches[0],r=app.getBoundingClientRect(),x=t.clientX-r.left,edge=x<24||x>r.width-24,onMap=e.target&&e.target.id==='owcv',hard=e.target&&e.target.closest&&e.target.closest('#modal,#pick,input'),soft=e.target&&e.target.closest&&e.target.closest('.chips,#hubcol,#note');
 sw=(!hard&&(edge||(!onMap&&!soft)))?{x:t.clientX,y:t.clientY,t:Date.now()}:null},{passive:true,capture:true});
app.addEventListener('touchend',function(e){if(!sw)return;var t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=Date.now()-sw.t;sw=null;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)*.6||dt>700)return;if(document.getElementById('modal').style.display==='flex')return;
 var nt=Game.swipeTarget(tab,dx<0?1:-1);if(!nt)return;tab=nt;sfx(500,.05);ui();var cls=dx<0?'swl':'swr';[document.getElementById('panel'),document.getElementById('ow')].forEach(function(n){if(!n)return;n.classList.remove('swl','swr');void n.offsetWidth;n.classList.add(cls)})},{passive:true,capture:true});
// ---- news board ----
// Auto-open (Oct 24): never before a hero is picked + 3 battles; then at most once per NEWS_VER (not every relaunch). Otherwise a small unread dot on Notice.
window.newsUnread=function(){return g.s.newsSeenVer!==Game.NEWS_VER};
window.newsAutoOk=function(){return g.s.picked&&(g.s.battles||0)>=3&&newsUnread()&&g.newsShouldShow(DAYF())};
var DAYF=function(){return Game.newsDay(Date.now(),new Date().getTimezoneOffset())};
window.newsBoard=function(which){var U=g.newsUI(),list=g.newsList(which,MenuX.noticeText()),hidden=!g.newsShouldShow(DAYF());if(window.owTipHide)owTipHide();
 modal('<div id=news><h3>'+U.title+'</h3><div class=nt>'+['notice','system','news'].map(function(k){return '<button class="'+(k===which?'on':'')+'" onclick="newsBoard(\''+k+'\')">'+U[k]+'</button>'}).join('')+'</div><div class=nl>'+list.map(function(n){return '<div class=ni><b>'+esc(n.title)+'</b>'+esc(n.body)+(n.date?'<br><small>'+n.date+'</small>':'')+'</div>'}).join('')+'</div>'
  +'<label><input type=checkbox '+(hidden?'checked ':'')+'onchange="g.newsHideToday('+DAYF()+',this.checked);save()">'+U.hide+'</label><button class=btn onclick="modal(\'\');ui()">'+U.close+'</button></div>');MenuX.markSeen('newsv',Game.NEWS_VER);g.s.newsSeenVer=Game.NEWS_VER;save()};
function launchNews(){if(Q.get('still')||Q.get('nonews'))return;var tries=0,h=setInterval(function(){tries++;if(tries>400){clearInterval(h);return}
 var pk=document.getElementById('pick'),busy=(pk&&pk.style.display==='block')||document.getElementById('modal').style.display==='flex'||!g.s.picked||g.needsLangPick();if(busy||!(window.newsAutoOk&&newsAutoOk()))return;clearInterval(h);newsBoard('notice')},1500)}
launchNews();ui();
})();
