// Crest Fusion home menu + 3-tier quest board. Layout idea from a reference screenshot only; all art/icons are our own (SVG + Blender renders).
(function(){
var css=document.createElement('style');css.textContent=
'#prof{position:absolute;top:8px;left:8px;display:none;align-items:center;gap:8px;z-index:3}'+
'#prof .av{width:58px;height:58px;border-radius:50%;border:3px solid #ffd54a;background:#2c1f6b center/130% no-repeat;position:relative;box-shadow:0 3px 0 #0006}'+
'#prof .lv{position:absolute;bottom:-8px;left:50%;transform:translateX(-50%);background:#2a1a5e;border:2px solid #ffd54a;border-radius:10px;font-size:11px;padding:0 6px;white-space:nowrap;font-weight:900}'+
'#prof .nm{font-weight:900;font-size:13px;text-shadow:0 2px 0 #0008}#prof .xp{width:110px;height:7px;background:#0008;border-radius:4px;margin:3px 0;overflow:hidden}#prof .xp i{display:block;height:100%;background:#9dff5a}'+
'#prof .pw{background:#0009;border-radius:8px;padding:1px 8px;font-weight:900;font-size:13px;display:inline-flex;gap:4px;align-items:center}'+
'#res{position:absolute;top:8px;right:8px;display:none;flex-direction:column;align-items:flex-end;gap:6px;z-index:3}'+
'#res .pill{font-size:12px;padding:2px 9px}#mini{width:96px;height:96px;border-radius:50%;border:3px solid #ffd54a;background:#1b1240;box-shadow:0 3px 0 #0006}#res small{font-weight:800;text-shadow:0 2px 0 #000}'+
'.ev{position:relative;height:118px;border-radius:16px;border:3px solid #ffd54a;overflow:hidden;background:#3b2a8f center/cover;box-shadow:0 4px 0 #0006}'+
'.ev img{position:absolute;bottom:-14px;left:0;height:150px}.ev .tt{position:absolute;right:12px;top:16px;text-align:right;font-weight:900;font-size:21px;text-shadow:0 3px 0 #2a1a5e,0 0 8px #2a1a5e}.ev .tt small{display:block;font-size:12px;font-weight:700}'+
'.ev .cd{position:absolute;left:0;right:0;bottom:0;background:#000a;font-size:12px;font-weight:800;padding:3px 10px}.ev .bar{position:absolute;right:10px;bottom:7px;width:120px;height:8px;background:#fff3;border-radius:4px;overflow:hidden}.ev .bar i{display:block;height:100%;background:#ffd54a}'+
'.big2{display:flex;gap:10px;margin:10px 0}.bigb{flex:1;height:74px;border-radius:16px;border:3px solid #fff;position:relative;display:flex;align-items:center;justify-content:flex-end;padding-right:14px;font-weight:900;font-size:24px;box-shadow:0 4px 0 #0006;cursor:pointer}'+
'.bigb svg{position:absolute;left:6px;bottom:4px;width:70px;height:66px}.bigb.q{background:linear-gradient(#e9ffb0,#9fdc4a);color:#3d6b10}.bigb.m{background:linear-gradient(#ffe1b0,#ffa94a);color:#9a3c00}'+
'.dot{position:absolute;top:-7px;right:-7px;min-width:20px;height:20px;border-radius:10px;background:#ff3048;border:2px solid #fff;font-size:11px;font-weight:900;color:#fff;display:flex;align-items:center;justify-content:center;padding:0 3px;box-sizing:border-box}'+
'.grid5{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.gi{position:relative;background:#2c1f6b;border:2px solid #6d5bd0;border-radius:12px;height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;gap:3px;cursor:pointer;box-shadow:0 3px 0 #0006}'+
'.gi svg{width:26px;height:26px}.gi.soon{opacity:.55}.clock{text-align:right;font-size:11px;color:#c9bdf5;margin-top:8px;line-height:1.5}'+
'.qt{display:flex;gap:6px;margin-bottom:6px}.qt button{flex:1;position:relative;border:2px solid #6d5bd0;background:#2c1f6b;color:#fff;border-radius:10px;padding:7px 0;font-weight:900}.qt button.on{background:#ffd54a;color:#2a1a5e;border-color:#ffd54a}'+
'.trk{position:relative;height:56px;margin:4px 8px 6px}.trk .rail{position:absolute;left:0;right:0;top:30px;height:10px;background:#0008;border-radius:5px;overflow:hidden}.trk .rail i{display:block;height:100%;background:linear-gradient(90deg,#9dff5a,#ffd54a)}'+
'.ch{position:absolute;top:0;transform:translateX(-50%);text-align:center;font-size:10px;font-weight:800;cursor:pointer}.ch svg{width:30px;height:28px;display:block;margin:auto}.ch.got svg{opacity:.45}.ch.rdy svg{animation:nd .6s infinite alternate}'+
'.qrow{background:#2c1f6b;border:2px solid #6d5bd0;border-radius:12px;padding:7px 9px;margin:5px 0;font-size:12.5px;display:flex;align-items:center;gap:8px}.qrow .gr{flex:1}.qrow .pb{height:7px;background:#0008;border-radius:4px;margin-top:4px;overflow:hidden}.qrow .pb i{display:block;height:100%;background:#9dff5a}.qrow.dn{border-color:#9dff5a}';
document.head.appendChild(css);
var S=function(p,vb){return '<svg viewBox="'+(vb||'0 0 24 24')+'" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'};
var ICN={event:S('<path d="M12 2l2.6 6.2 6.4.5-4.9 4.2 1.5 6.4L12 16l-5.6 3.3 1.5-6.4L3 8.7l6.4-.5z" fill="#ffd54a" stroke="#a86b00" />'),friends:S('<circle cx=9 cy=8 r=3.5 fill="#ffd54a" stroke=none /><path d="M2 20c0-4 3-6 7-6s7 2 7 6" fill="#ffd54a" stroke=none /><circle cx=17 cy=9 r=2.6 /><path d="M16 14c3 0 6 2 6 5"/>'),
 rank:S('<rect x=3 y=12 width=5 height=9 fill="#c9bdf5" stroke=none /><rect x=9.5 y=6 width=5 height=15 fill="#ffd54a" stroke=none /><rect x=16 y=15 width=5 height=6 fill="#ff9a5a" stroke=none />'),
 gallery:S('<rect x=3 y=4 width=18 height=16 rx=2 /><circle cx=9 cy=10 r=2 fill="#ffd54a" stroke=none /><path d="M3 18l6-5 4 3 3-2 5 4" />'),
 settings:S('<circle cx=12 cy=12 r=3.2 /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="#ffd54a" stroke-width=2.6 />'),
 notice:S('<path d="M4 9v6h3l7 4V5L7 9z" fill="#ffd54a" stroke=none /><path d="M17 9c1.5 1 1.5 5 0 6M19.5 7c2.6 2.4 2.6 7.6 0 10" />'),
 pip:S('<path d="M4 10h16l-1.5 10h-13z" fill="#ff9a5a" stroke=none /><path d="M8 10V7a4 4 0 0 1 8 0v3" />'),
 map:S('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#4a9a6a" stroke=none /><path d="M9 4v14M15 6v14" /><circle cx=12 cy=11 r=1.6 fill="#ff3048" stroke=none />'),
 pass:S('<rect x=3 y=6 width=18 height=12 rx=2 fill="#a86bff" stroke=none /><path d="M12 8.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="#ffd54a" stroke=none />'),
 help:S('<circle cx=12 cy=12 r=9 /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7" /><circle cx=12 cy=17 r=.6 fill="#fff" />'),
 pairs:S('<path d="M5 19L17 7M17 7h-4M17 7v4" stroke="#ffd54a" /><path d="M19 19L7 7M7 7h4M7 7v4" />'),
 quest:'<svg viewBox="0 0 70 66"><rect x=10 y=10 width=40 height=52 rx=5 fill="#fff7dc" stroke="#7a5a1a" stroke-width=3 /><rect x=20 y=5 width=20 height=10 rx=3 fill="#c98a2a" stroke="#7a5a1a" stroke-width=2 /><path d="M17 26l4 4 7-8M17 40l4 4 7-8" stroke="#3d9a20" stroke-width=3.5 fill=none stroke-linecap=round /><path d="M33 28h11M33 42h11M17 54h27" stroke="#b9a070" stroke-width=3 stroke-linecap=round /><path d="M50 22l12 30-4 4-4-3z" fill="#5fb0ff" stroke="#235a9a" stroke-width=2 /></svg>',
 mall:'<svg viewBox="0 0 70 66"><path d="M6 30h58v30H6z" fill="#e8952a" stroke="#7a3a0a" stroke-width=3 /><path d="M6 30c0-16 58-16 58 0z" fill="#ffb84a" stroke="#7a3a0a" stroke-width=3 /><rect x=29 y=26 width=12 height=14 rx=2 fill="#ffd54a" stroke="#7a3a0a" stroke-width=2.5 /><path d="M6 46h58" stroke="#7a3a0a" stroke-width=3 /><path d="M35 8l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#7fe8ff" stroke="#1a6a8a" stroke-width=1.5 /></svg>'};
function chestSvg(c){return '<svg viewBox="0 0 30 28"><rect x=3 y=11 width=24 height=15 rx=2 fill="'+c+'" stroke="#3a2300" stroke-width=2 /><path d="M3 13c0-9 24-9 24 0z" fill="'+c+'" stroke="#3a2300" stroke-width=2 /><rect x=12.5 y=10 width=5 height=7 rx=1 fill="#ffd54a" stroke="#3a2300" stroke-width=1.5 /></svg>'}
function dot(n){return n>0?'<span class=dot>'+(n>9?'9+':n)+'</span>':''}
function fmt(ms){ms=Math.max(0,ms);var d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return d>0?d+'d '+h+'h':h>0?h+'h '+m+'m':m+'m '+s+'s'}
function pad(n){return ('0'+n).slice(-2)}
var NOW=function(){return Q.get('now')?+Q.get('now'):Date.now()};
function per(){return Game.periods(NOW(),0)}
function syncQuests(){var p=per();g.dailyQuests(p.day);g.tierQuests('weekly','w'+p.week);g.tierQuests('monthly',p.month);return p}
window.syncQuests=syncQuests;
var qtier=Q.get('qt')||'daily',seen=JSON.parse(localStorage.tcseen||'{}');
function markSeen(k,v){seen[k]=v;localStorage.tcseen=JSON.stringify(seen)}
// power readout: permanent number, plus seasonal part in orange with a clock icon (Seasonal power ends with the season)
var CLOCK='<svg class=clk width=12 height=12 viewBox="0 0 24 24" style="vertical-align:-2px"><circle cx=12 cy=12 r=9 fill=none stroke=currentColor stroke-width=3 /><path d="M12 7v5l3 3" stroke=currentColor stroke-width=3 fill=none stroke-linecap=round /></svg>';
function pwHTML(){if(!g.powerSplit)return g.power().toLocaleString();var p=g.powerSplit(),T=g.ft(),loc=g.lang()==='es'?'es-ES':'en-US';return p.total.toLocaleString(loc)+(p.seasonal?' <span class=sea style="color:#ffa64d" title="'+T.seas+'">('+CLOCK+'+'+p.seasonal.toLocaleString(loc)+' '+T.seasonal+')</span>':'')}
window.pwHTML=pwHTML;window.CLOCK_ICON=CLOCK;
function noticeText(){return (g.season&&g.season.notice)||'Welcome to Crest Fusion! Weekly quests reset Monday, monthly quests reset on the 1st (00:00 UTC).'}
// Profile + minimap overlay on the canvas
var app=document.getElementById('app');var pf=document.createElement('div');pf.id='prof';app.appendChild(pf);var rs=document.createElement('div');rs.id='res';rs.innerHTML='<span class=pill id=hgold></span><span class=pill id=hgems></span><canvas id=mini width=96 height=96></canvas><small id=mreg></small>';app.appendChild(rs);
function drawMini(){var c=document.getElementById('mini').getContext('2d'),cur=Math.min(g.regionCap()-1,Math.floor((g.s.stage-1)/10));c.clearRect(0,0,96,96);c.save();c.beginPath();c.arc(48,48,46,0,7);c.clip();c.fillStyle='#2b6a8f';c.fillRect(0,0,96,96);
 var pts=[[18,72],[34,60],[24,42],[44,32],[62,44],[74,28],[60,16],[80,60]].slice(0,Game.REGIONS.length),cols=['#6ccf5a','#3e9a4a','#cfefff','#e8c98a','#5a8a5a','#ff7a3a','#9a8ab0','#a8f0ff'];
 c.fillStyle='#e8d9a0';c.beginPath();c.ellipse(48,50,40,34,.3,0,7);c.fill();c.strokeStyle='#fff8';c.lineWidth=2;c.setLineDash([3,3]);c.beginPath();pts.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.stroke();c.setLineDash([]);
 pts.forEach(function(p,i){c.fillStyle=i<=cur?cols[i]:'#555';c.beginPath();c.arc(p[0],p[1],i===cur?6:4,0,7);c.fill();c.strokeStyle='#2a1a5e';c.lineWidth=1.5;c.stroke()});
 var p=pts[cur],k=(Date.now()/300)%1;c.strokeStyle='rgba(255,48,72,'+(1-k)+')';c.lineWidth=2;c.beginPath();c.arc(p[0],p[1],6+k*8,0,7);c.stroke();c.restore();
 document.getElementById('mreg').textContent=Game.REGIONS[cur].name+' · '+(g.campaignDone()?'Replay':g.s.stage)}
function overlay(on){var pk=document.getElementById('pick');if(pk&&pk.style.display!=='none'&&pk.style.display!=='')on=false;pf.style.display=rs.style.display=on?'flex':'none';document.querySelector('.hud').style.display=on?'none':'flex';if(on){
 var need=g.s.lvl*100,xpk=Math.min(1,(g.s.xp||0)/need);
 var dn=window.duoName?duoName():null,nm=dn?dn.lead+(dn.mate?' + '+dn.mate:''):(Game.CLASSES[g.s.c1].name+' + '+Game.CLASSES[g.s.c2].name);pf.innerHTML='<div class=av style="background-image:url(assets/'+(g.s.hero&&Game.MYTHIC&&Game.MYTHIC[g.s.hero]?'hero_m_'+g.s.hero:'hero_'+g.s.c1)+'.png)"><span class=lv>Lv. '+g.s.lvl+'</span></div><div><div class=nm>'+nm+'</div><div class=xp><i style="width:'+(xpk*100)+'%"></i></div><span class=pw onclick="window.powerHelp&&powerHelp()">'+ICN.pairs.replace('<svg','<svg width=14 height=14')+' '+pwHTML()+'</span></div>';
 document.getElementById('hgold').innerHTML=IC.coin+' '+Game.fmt(g.s.gold);document.getElementById('hgems').innerHTML=IC.gem+' '+g.s.gems;drawMini()}}
function home(){/* Oct 24 hub redesign: Home = live walkable map (owui.js) + icon column (hub.js). No stacked cards. */return ''}
function hubItems(){var p=syncQuests(),sz=g.season||Game.BUNDLED_SEASON,ev=g.s.event||{pts:0},qa=g.alerts(),pipNew=seen.pip!==p.day?1:0,galNew=g.s.cosmetics.length>(seen.gal||1)?g.s.cosmetics.length-(seen.gal||1):0,nNew=seen.newsv!==Game.NEWS_VER?1:0;
 return [['quest',ICN.quest,qa],['pip',ICN.pip,pipNew],['event',ICN.event,0,Math.min(99,Math.round(ev.pts/sz.week.goal*100))+'%'],['notice',ICN.notice,nNew],['gallery',ICN.gallery,galNew],['pairs',ICN.pairs,0],['rank',ICN.rank,0],['settings',ICN.settings,0]]}
window.MenuX={items:hubItems,dot:dot,markSeen:markSeen,seen:function(){return seen},noticeText:noticeText};
function track(tier,t){var ch=g.tierChests(tier),max=ch[ch.length-1][0],cols={daily:'#c98a2a',weekly:'#5fb0ff',monthly:'#c86bff'};
 return '<div class=trk><div class=rail><i style="width:'+Math.min(100,t.pts/max*100)+'%"></i></div>'+ch.map(function(m,i){var got=t.chests.indexOf(i)>=0,rdy=!got&&t.pts>=m[0],r=m[1];
  return '<div class="ch'+(got?' got':rdy?' rdy':'')+'" style="left:'+(m[0]/max*100)+'%" onclick="Menu.chest(\''+tier+'\','+i+')">'+chestSvg(i===ch.length-1?'#ffd54a':cols[tier])+(got?IC.check:m[0])+(rdy?'<span class=dot style="top:-4px;right:-10px">!</span>':'')+'<div style="font-size:9px;color:#c9bdf5;white-space:nowrap">'+(r.outfit?'Outfit':r.gems?r.gems+' gems':Math.round(r.gold/1000)+'k gold')+'</div></div>'}).join('')+'</div>'}
function quests(){var p=syncQuests(),tiers=['daily','weekly','monthly'],ends={daily:(p.day+1)*864e5,weekly:p.weekEnds*864e5,monthly:p.monthEnds*864e5};
 var cnt=function(tr){var t=g.tierState(tr),n=0;if(!t)return 0;t.list.forEach(function(q){if(q.done&&!q.claimed)n++});g.tierChests(tr).forEach(function(m,i){if(t.pts>=m[0]&&t.chests.indexOf(i)<0)n++});return n};
 var t=g.tierState(qtier),unit=qtier==='daily'?'quests done':'pts';
 return '<div class=qt>'+tiers.map(function(tr){return '<button class="'+(tr===qtier?'on':'')+'" onclick="Menu.go(\'quests\',\''+tr+'\')">'+tr[0].toUpperCase()+tr.slice(1)+dot(cnt(tr))+'</button>'}).join('')+'</div>'+
 '<div class=card style="margin:4px 0"><span><b>'+t.pts+'</b> '+unit+'</span><small>Resets in <span data-cd="'+ends[qtier]+'">'+fmt(ends[qtier]-NOW())+'</span></small></div>'+track(qtier,t)+
 t.list.map(function(q,i){var have=Math.min(q.have,q.n),rw=qtier==='daily'?(q.gems+' '+IC.gem+' + gold'):('+'+q.pts+' pts');
  return '<div class="qrow'+(q.done?' dn':'')+'"><div class=gr>'+q.text+' <small style="color:#c9bdf5">'+rw+'</small><div class=pb><i style="width:'+(have/q.n*100)+'%"></i></div><small>'+Game.fmt(have)+' / '+q.n.toLocaleString()+'</small></div>'+(q.claimed?'<b>'+IC.check+'</b>':q.done?'<button class=btn onclick="Menu.claim('+i+',this)">Claim</button>':'')+'</div>'}).join('')+
 (qtier==='monthly'?'<div class=card><small>Monthly grand chest: 300 '+IC.gem+' + Starlight Regalia outfit (cosmetic only). Quests never give power.</small></div>':'')}
var M=window.Menu={go:function(t,q){if(q)qtier=q;tab=t;sfx('tap');ui()},
 tile:function(k){sfx('tap');if(k==='pass'||k==='mall'){tab='battle';return ui()}if(k==='pip'){markSeen('pip',per().day);tab='merchant';return ui()}if(k==='map'){tab='map';return ui()}
  if(k==='quest'){tab='quests';return ui()}if(k==='event'){qtier='weekly';tab='quests';return ui()}if(k==='notice'&&window.newsBoard){markSeen('newsv',Game.NEWS_VER);newsBoard('notice');return}if(k==='notice'){markSeen('notice',noticeText());modal('<h3>Notice</h3><p style="font-size:13px">'+noticeText()+'</p><button class=btn onclick="modal(\'\');ui()">OK</button>');return}
  if(k==='gallery'){markSeen('gal',g.s.cosmetics.length);modal('<h3>Gallery</h3>'+Game.OUTFITS.map(function(o){var own=g.s.cosmetics.indexOf(o.name)>=0;return '<div class=card>'+(own?'':IC.lock+' ')+o.name+(own?(g.s.outfit===o.name?'<b>Worn</b>':'<button class=btn onclick="g.wearOutfit(\''+o.name+'\');modal(\'\');ui()">Wear</button>'):'<small>'+o.src+'</small>')+'</div>'}).join('')+'<button class=btn onclick="modal(\'\');ui()">Close</button>');return}
  if(k==='settings'){tab='settings';return ui()}
  if(k==='rank'){var wb=(g.fx&&g.fx().wb)||{},cx=g.codex?g.codex().filter(function(c){return c.found}).length:0;modal(Game.shopL10n('<h3>Personal Records</h3><div class=card>Best stage<b>'+(g.s.stage-1)+'</b></div><div class=card>Hero level<b>'+g.s.lvl+'</b></div><div class=card>Power<b>'+pwHTML()+'</b></div><div class=card>World boss best hit<b>'+(wb.best||0).toLocaleString()+'</b></div><div class=card>Fusions discovered<b>'+cx+' / 6</b></div><p style="font-size:12px">Only your own records. No leaderboards, no other players, nothing you can buy to rank higher.</p><button class=btn onclick="modal(\'\')">OK</button>',g.lang()));return}
  if(k==='friends'){tab='companions';ui();return}
  if(k==='pairs'){var b=Game.BONDS;modal('<h3>Duo Bonds</h3>'+Object.keys(b).map(function(k2){return '<div class=card>'+k2.replace('+',' + ')+'<b>'+b[k2].name+'</b><small>'+b[k2].text+'</small></div>'}).join('')+'<button class=btn onclick="modal(\'\')">OK</button>');return}
  if(k==='help'){modal('<h3>Help</h3><p style="font-size:13px">'+LINES.join('<br><br>')+'</p><button class=btn onclick="modal(\'\')">OK</button>');return}},
 claim:function(i,el){var r=qtier==='daily'?g.claimQuest(i):g.claimTier(qtier,i);if(r){var b=el.getBoundingClientRect(),a=app.getBoundingClientRect();if(r.gems)fly('gem',b.left-a.left,b.top-a.top,6);if(r.gold)fly('coin',b.left-a.left,b.top-a.top,8);sfx('buy');save()}ui()},
 chest:function(tier,i){var r=g.claimTierChest(tier,i);if(!r)return;sfx('level');flash=5;var parts=[];if(r.gems){parts.push('+'+r.gems+' '+IC.gem);fly('gem',195,420,10)}if(r.gold){parts.push('+'+Game.fmt(r.gold)+' '+IC.coin);fly('coin',195,420,12)}if(r.outfit)parts.push('Outfit: '+r.outfit);
  save();modal('<h3>'+(r.chest||'Chest')+' opened!</h3>'+chestSvg('#ffd54a').replace('<svg','<svg width=90 height=84')+'<p style="font-size:18px;font-weight:900">'+parts.join('<br>')+'</p><button class=btn onclick="modal(\'\');ui()">Collect</button>')}};
// Tabs: Home first; Quests + Pip move behind the home menu
var tb=document.querySelector('.tabs');tb.innerHTML='<button data-t="home">Home</button><button data-t="battle">Battle</button><button data-t="hero">Hero</button><button data-t="skills">Skills</button><button data-t="map">Map</button><button data-t="shop">Mall</button>';
[].forEach.call(tb.querySelectorAll('button'),function(b){b.onclick=function(){tab=b.dataset.t;sfx(500,.05);ui()}});
var oui=ui;ui=window.ui=function(){oui();var on=tab==='home'||tab==='quests';var hb=tb.querySelector('[data-t=home]');var nav2=!!tb.querySelector('[data-n]');if(hb&&!nav2&&(tab==='quests'||tab==='merchant'))hb.className='on';
 if(tab==='home')$('panel').innerHTML=home();if(tab==='quests')$('panel').innerHTML=quests();overlay(tab==='home');$('talk').style.display=on?'none':$('talk').style.display;
 if(!hb||nav2)return;var n=g.alerts();hb.innerHTML='Home'+(n?'<span class=dot style="top:3px;right:2px">'+n+'</span>':'');hb.style.position='relative'};
setInterval(function(){var n=NOW();[].forEach.call(document.querySelectorAll('[data-cd]'),function(e){e.textContent=fmt(+e.dataset.cd-n)});var d=new Date(n),c1=document.getElementById('clk1'),c2=document.getElementById('clk2');
 if(c1){c1.textContent=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes());c2.textContent=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
 if(tab==='home'&&document.getElementById('mini'))drawMini()},1000);
if(!Q.get('view'))tab='battle';syncQuests();ui();
if(Q.get('demo')){var tq=g.s.tiers;tq.weekly.list.forEach(function(q,i){if(i<3){q.have=q.n;q.done=true}if(i<2){q.claimed=true}});tq.weekly.pts=60;tq.weekly.chests=[0];tq.monthly.list.forEach(function(q,i){q.have=Math.floor(q.n*(0.25+i*0.12))});tq.monthly.pts=45;tq.monthly.list[2].done=true;markSeen('pip',-1);ui()}
})();
