// Crest Fusion: Hero-tab season focus card, power split help, early-skill reset, shard hints, season-end note. Local only.
(function(){var E=function(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var st=document.createElement('style');st.textContent='#focus{display:block!important;border:2px solid #ffa64d55;font-size:13px;text-align:left;flex-shrink:0}#focus small{font-size:11px}#focus .fb{display:flex;gap:6px;margin:6px 0}#focus .fb button{flex:1;min-height:44px;border-radius:10px;border:2px solid #fff3;background:#2a2350;color:#fff;font-weight:700}#focus .fb button.on{border-color:#ffd54a;background:#4a3a90}#focus .fb button.cb.on{border-color:#ffa64d}#focus small{display:block;opacity:.85;margin:3px 0}#focus .sea{color:#ffa64d}#focus .hint{background:#0003;border-radius:8px;padding:5px 7px;margin-top:5px;font-size:12px}';document.head.appendChild(st);
window.powerHelp=function(){var T=g.ft(),p=g.powerSplit(),src=g.seasonalSources(),loc=g.lang()==='es'?'es-ES':'en-US';
 modal('<h3>'+T.power+'</h3><p><b>'+T.perm+':</b> '+p.perm.toLocaleString(loc)+'<br><span class=sea style="color:#ffa64d">'+CLOCK_ICON+' '+T.seas+': +'+p.seasonal.toLocaleString(loc)+'</span></p><p style="font-size:12px;text-align:left">'+E(T.help)+'</p><p style="font-size:12px;text-align:left"><b>'+T.src+':</b><br>'+(src.length?src.map(function(s){return CLOCK_ICON+' '+E(s.label)}).join('<br>'):E(T.srcNone))+(g.boostOn&&g.boostOn()?'<br>'+CLOCK_ICON+' '+E(T.boost):'')+'</p><button class=btn onclick="modal(\'\')">OK</button>')};
window.setFocusUI=function(f){g.setFocus(g.focus()===f?null:f);OPEN=false;save();ui()};
window.earlyResetUI=function(){var r=g.earlyReset();if(r){save();note(g.ft().resetDone.replace('{g}',r.refund.toLocaleString()))}ui()};
var OPEN=false;window.focusOpen=function(){OPEN=!OPEN;ui()};
function card(){var T=g.ft(),f=g.focus(),p=g.powerSplit(),sh=g.shardHint(),ps=g.petShardHint(),loc=g.lang()==='es'?'es-ES':'en-US',lv=Game.EARLY_RESET_LV,early=g.s.lvl<lv;
 if(f&&!OPEN){/* collapsed after a pick: one line + only actionable hints, tap to expand */
  return '<div class=card id=focus onclick="if(event.target.tagName!==\'BUTTON\')focusOpen()"><b>'+E(T.focus)+'</b>: '+(f==='combat'?'<span class=sea>'+CLOCK_ICON+' '+E(T.combat)+'</span>':E(T.foundation))+' &middot; '+E(T.perm)+' '+p.perm.toLocaleString(loc)+(p.seasonal?' <span class=sea>+'+p.seasonal.toLocaleString(loc)+' '+E(T.seasonal)+'</span>':'')+' <u>'+E(T.change)+'</u>'
  +(g.earlyResetOpen()?'<div class=hint>'+E(T.early.replace('{lv}',lv))+'<br><button class=btn onclick="earlyResetUI()">'+E(T.reset.replace('{g}',g.spentSkill().toLocaleString(loc)))+'</button></div>':'')
  +(sh&&g.s.lvl>=Game.FUSION_LV?'<div class=hint>'+E(sh)+'</div>':'')+'</div>'}
 return '<div class=card id=focus><b>'+E(T.focus)+'</b>: '+(f?E(T[f]):E(T.none))
 +'<div class=fb><button class="'+(f==='foundation'?'on':'')+'" onclick="setFocusUI(\'foundation\')">'+E(T.foundation)+'</button><button class="cb '+(f==='combat'?'on':'')+'" onclick="setFocusUI(\'combat\')">'+CLOCK_ICON+' '+E(T.combat)+'</button></div>'
 +'<small><b>'+E(T.foundation)+':</b> '+E(T.fDesc)+'</small><small class=sea><b>'+E(T.combat)+':</b> '+E(T.cDesc)+'</small><small>'+E(T.swap)+'</small>'
 +'<div class=hint onclick="powerHelp()">'+E(T.perm)+' '+p.perm.toLocaleString(loc)+(p.seasonal?' <span class=sea>· '+CLOCK_ICON+' +'+p.seasonal.toLocaleString(loc)+' '+E(T.seasonal)+'</span>':'')+' &#9432;</div>'
 +(early?'<div class=hint>'+E(T.early.replace('{lv}',lv))+(g.earlyResetOpen()?'<br><button class=btn onclick="earlyResetUI()">'+E(T.reset.replace('{g}',g.spentSkill().toLocaleString(loc)))+'</button>':'')+'</div>':'')
 +(sh?'<div class=hint>'+E(sh)+'</div>':'')+(ps?'<div class=hint>'+E(ps)+'</div>':'')+'</div>'}
var _u=ui;ui=function(){_u();if(tab==='skills'){var p=document.getElementById('panel');if(p&&!document.getElementById('focus'))p.insertAdjacentHTML('afterbegin',card())}
 if(g.s.seasonEnded&&window.wafflesTip&&wafflesTip('season'+g.s.seasonEnded,E(g.ft().ended)))g.s.seasonEnded=0;
 if(!g.s.earlyTip&&g.s.picked&&g.s.lvl>=3&&g.s.lvl<Game.EARLY_RESET_LV&&g.spentSkill()===0&&window.wafflesTip&&wafflesTip('early',E(g.ft().early.replace('{lv}',Game.EARLY_RESET_LV)))){g.s.earlyTip=1;save()}};
ui();})();
