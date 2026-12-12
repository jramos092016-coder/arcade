/* Crest Fusion v2.4.0: each hero class fights with its own signature moves. Display data only; damage still comes from logic.js skills. */
(function(root){
var ICO={
 axe:'<path d="M7 21L17 6" stroke="#6b4a2a" stroke-width="2.4" stroke-linecap="round"/><path d="M13 3c5 0 8 3 8 8l-5-1-3-3z" fill="#dfe6f0" stroke="#2a1608" stroke-width="1.2"/>',
 spin:'<circle cx="12" cy="12" r="7" fill="none" stroke="#ffd65a" stroke-width="2.2" stroke-dasharray="9 4"/><path d="M12 2l3 4h-6zM22 12l-4 3v-6zM12 22l-3-4h6zM2 12l4-3v6z" fill="#dfe6f0" stroke="#2a1608" stroke-width=".8"/>',
 arrow:'<path d="M3 21L19 5" stroke="#e8d7a8" stroke-width="2" stroke-linecap="round"/><path d="M21 3l-7 2 5 5z" fill="#dfe6f0" stroke="#2a1608"/><path d="M3 21l1-5M3 21l5-1" stroke="#7fd06a" stroke-width="2"/>',
 poison:'<path d="M4 20L18 6" stroke="#e8d7a8" stroke-width="2" stroke-linecap="round"/><path d="M20 4l-6 2 4 4z" fill="#9dff6a" stroke="#1a3a10"/><circle cx="7" cy="9" r="2.3" fill="#7dff5a"/><circle cx="11" cy="17" r="1.6" fill="#7dff5a"/>',
 fire:'<path d="M12 2c2 4 7 6 7 12a7 7 0 01-14 0c0-3 2-5 3-6 0 3 1 4 2 4 0-4 0-7 2-10z" fill="#ff8a2a" stroke="#5a1a00" stroke-width="1.2"/><path d="M12 12c1 2 3 3 3 5a3 3 0 01-6 0c0-2 2-3 3-5z" fill="#ffe36a"/>',
 bolt:'<path d="M13 2L5 13h6l-2 9 9-12h-6z" fill="#bfe8ff" stroke="#1a3a6a" stroke-width="1.3" stroke-linejoin="round"/>',
 holy:'<path d="M12 2v20M5 9h14" stroke="#fff3b0" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="9" r="4" fill="none" stroke="#ffd65a" stroke-width="1.6"/>',
 heal:'<path d="M12 21C5 15 3 12 3 8.5A4.5 4.5 0 0112 6a4.5 4.5 0 019 2.5c0 3.5-2 6.5-9 12.5z" fill="#6aff9a" stroke="#0e4a24" stroke-width="1.3"/><path d="M12 9v6M9 12h6" stroke="#fff" stroke-width="2"/>'};
var M={
 blade:{role:'Melee',color:'#ffb45a',m:[{id:'blade0',name:'Cleave',ico:'axe',fx:'cleave',tip:'Axe sweep'},{id:'blade2',name:'Whirlwind',ico:'spin',fx:'whirl',tip:'Spinning axes hit the wave'}]},
 ranger:{role:'Ranged',color:'#9dff6a',m:[{id:'ranger0',name:'Twin Shot',ico:'arrow',fx:'twin',tip:'Two arrows'},{id:'ranger1',name:'Poison Arrow',ico:'poison',fx:'poison',tip:'Poison over time'}]},
 mage:{role:'Magic',color:'#ff9a3a',m:[{id:'mage0',name:'Fireball',ico:'fire',fx:'fire',tip:'Blazing orb'},{id:'mage2',name:'Chain Lightning',ico:'bolt',fx:'bolt',tip:'Jumps between foes'}]},
 cleric:{role:'Healer',color:'#fff0a0',m:[{id:'cleric0',name:'Smite',ico:'holy',fx:'smite',tip:'Beam of light'},{id:'cleric1',name:'Heal',ico:'heal',fx:'heal',tip:'Restores your HP'}]}};
function icon(k,s){return '<svg class=mvi width="'+(s||18)+'" height="'+(s||18)+'" viewBox="0 0 24 24" aria-hidden="true">'+(ICO[k]||ICO.axe)+'</svg>';}
function clsOf(id){var h=root.Game&&Game.MYTHIC&&Game.MYTHIC[id];return h?h.cls:null;}
root.CFMOVES=M;root.CFIcon=icon;root.CFClsOf=clsOf;
root.CFPickExtra=function(k){var c=clsOf(k),d=M[c];if(!d)return '';var lv=function(id){var sk=(Game.SKILLS||[]).filter(function(s){return s.id===id;})[0];return sk&&sk.unlock>3?' <i>Lv '+Math.ceil((sk.unlock-1)/2)+'</i>':'';};
 return '<div class=pkx><span class="prole r-'+d.role.toLowerCase()+'">'+d.role+'</span>'+d.m.map(function(m){return '<span class=pmv>'+icon(m.ico,16)+m.name+lv(m.id)+'</span>';}).join('')+'</div>';};
})(window);
