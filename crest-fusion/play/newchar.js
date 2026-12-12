// Crest Fusion: "Start New Character" (Settings). Wipes the save, keeps every paid entitlement.
// Progression-tied purchases are LOCKED on the new character until it reaches the same level/milestone, then auto-unlock once.
(function(root){var Game=typeof module!=='undefined'?require('./focus.js'):root.Game,P=Game.prototype;
// Audit of every IAP product/offer in code (Oct 24 2026). gate: null = carries over at once; {lv:N} / {stage:N} = re-unlocks there.
Game.IAP_CLASS={
 starter:{gate:null,why:'one-time pack: gems + gold + Hero Scarf cosmetic, not tied to a level'},
 blessing:{gate:null,why:'permanent +50% idle gold'},
 founder:{gate:null,why:'Founder badge/title + Blessing (gems were already in the wallet)'},
 pass:{gate:null,why:'30-day timer: remaining days carry over'},passPlus:{gate:null,why:'30-day timer + Crest Royal cosmetic'},
 gems_xs:{gate:null,why:'consumable gems'},gems_s:{gate:null,why:'consumable gems'},gems_m:{gate:null,why:'consumable gems'},gems_l:{gate:null,why:'consumable gems'},gems_xl:{gate:null,why:'consumable gems'},gems_xxl:{gate:null,why:'consumable gems'},gems_mega:{gate:null,why:'consumable gems'},
 weekpack:{gate:null,why:'7-day timer'},piggy:{gate:null,why:'consumable'},petshards:{gate:{lv:15},why:'pet shards only work once pets open at Lv 15'},
 level_ten:{gate:{lv:10},why:'Level 10 pack'},level_twenty:{gate:{lv:20},why:'Level 20 pack'},level_thirty:{gate:{lv:30},why:'Level 30 pack'},
 chapter_one:{gate:{stage:11},why:'Chapter 1 pack (Island 1 boss)'},chapter_two:{gate:{stage:21},why:'Chapter 2 pack (Island 2 boss)'},chapter_three:{gate:{stage:31},why:'Chapter 3 pack (Island 3 boss)'},
 welcome:{gate:null,why:'one-time pack + Crest Herald Cape'},phoenix_hero:{gate:null,why:'Phoenix hero'},phoenix_launch:{gate:null,why:'Phoenix hero + Ember Plumage'}};
Game.NC_TEXT={en:{btn:'Start New Character',t1:'Start a new character?',b1:'All progress on this device is deleted: level, stage, gold, skills, gear, pets, quests, map, tips and settings. You go back to Lv 1 and the language picker.',
  keep:'Purchases are never lost. They stay owned and Restore Purchases still works. Packs tied to a level or island re-unlock when your new character reaches it again; everything else (Founder, Blessing, Pass days, cosmetics, unspent gems) carries over right away.',
  next:'Continue',t2:'Are you sure? This cannot be undone.',go:'Delete & Restart',cancel:'Cancel',lock:'Yours, unlocks again at Lv {n}',lockS:'Yours, unlocks again at stage {n}',locked:'Already yours (no need to buy again)',unlocked:'Purchase unlocked again: {p}'},
 es:{btn:'Empezar nuevo personaje',t1:'¿Empezar un personaje nuevo?',b1:'Se borra todo el progreso de este dispositivo: nivel, etapa, oro, habilidades, equipo, mascotas, misiones, mapa, consejos y ajustes. Vuelves al Nv 1 y a elegir idioma.',
  keep:'Las compras nunca se pierden. Siguen siendo tuyas y Restaurar compras sigue funcionando. Los packs ligados a un nivel o isla se desbloquean de nuevo cuando tu nuevo personaje llegue ahí; lo demás (Fundador, Bendición, días de Pase, cosméticos, gemas sin gastar) se mantiene al instante.',
  next:'Continuar',t2:'¿Seguro? No se puede deshacer.',go:'Borrar y reiniciar',cancel:'Cancelar',lock:'Tuyo, se desbloquea de nuevo en Nv {n}',lockS:'Tuyo, se desbloquea de nuevo en la etapa {n}',locked:'Ya es tuyo (no hace falta comprarlo otra vez)',unlocked:'Compra desbloqueada de nuevo: {p}'}};
P.nct=function(){return Game.NC_TEXT[this.lang()]};
// everything this save has paid for (never deleted; also kept outside the save as tc_ent)
P.entitlements=function(){var s=this.s,o=(s.offers&&s.offers.bought)||{},ids=(s.purchases||[]).slice();Object.keys(o).forEach(function(k){if(o[k]&&ids.indexOf(k)<0)ids.push(k)});
 (s.iapLocked||[]).forEach(function(x){if(ids.indexOf(x.id)<0)ids.push(x.id)});return{ids:ids,gems:s.gems||0,passUntil:(s.lx&&0)||null}};
P.gateMet=function(gt){return !gt||(gt.lv?this.s.lvl>=gt.lv:true)&&(gt.stage?this.s.stage>=gt.stage:true)};
// Build the fresh Lv 1 state. ent = previous entitlements (from this save and/or tc_ent).
Game.newCharacterState=function(old,ent){var g=new Game(),self=g,s=g.s;var ids=ent.ids||[];s.iapLocked=[];
 var keepTimers=old&&old.lx&&old.lx.until?JSON.parse(JSON.stringify(old.lx.until)):null;
 ids.forEach(function(id){var c=Game.IAP_CLASS[id]||{gate:null};if(c.gate)s.iapLocked.push({id:id,gate:c.gate});else self.restoreOne(id)});
 if(keepTimers){var l=g.lx();l.until=keepTimers}
 s.gems=ent.gems||0;s.founderGemsGiven=!!(old&&old.founderGemsGiven)||s.founderGemsGiven;/* wallet carries over exactly (earned and bought gems can't be told apart, so all unspent gems carry); restores never re-grant gems */
 s.ent=ids.slice();return s};
P.restoreOne=function(id){var s=this.s;if(Game.OFFERS[id]){var o=this.offerState();if(!o.bought[id]){var x=Game.OFFERS[id],gv=x.gives||{};if(gv.hero&&this.grantHero)try{this.grantHero(gv.hero)}catch(e){}if(gv.cosmetic&&s.cosmetics.indexOf(gv.cosmetic)<0)s.cosmetics.push(gv.cosmetic);o.bought[id]=1}return true}
 if(Game.PRODUCTS[id]){var r=this.deliver(id,true);if(!r.ok&&r.reason==='consumable'){s.purchases=s.purchases||[];if(s.purchases.indexOf(id)<0)s.purchases.push(id)}return true}return false};
// auto-unlock: called after fights / level-ups; delivers the full pack contents again, once, and queues a one-time notice
P.iapUnlockCheck=function(){var s=this.s,self=this,got=[];if(!s.iapLocked||!s.iapLocked.length)return got;
 s.iapLocked=s.iapLocked.filter(function(x){if(!self.gateMet(x.gate))return true;var o=Game.OFFERS[x.id];
  if(o){var st=self.offerState();if(!st.bought[x.id]){var gv=o.gives||{};if(gv.gems)s.gems+=gv.gems;if(gv.gold)s.gold+=gv.gold;if(gv.shards&&self.evo){var e=self.evo();e.shards=(e.shards||0)+gv.shards}st.bought[x.id]=1}}
  else{s.purchases=(s.purchases||[]).filter(function(p){return p!==x.id});self.deliver(x.id,true);if(x.id==='petshards'&&self.sx){var p=self.sx().pets;p.wild=(p.wild||0)+((Game.PRODUCTS.petshards||{}).petWild||30)}}
  got.push(x.id);(s.iapNotice=s.iapNotice||[]).push(x.id);return false});return got};
P.lockLabel=function(x){var T=this.nct();return x.gate.lv?T.lock.replace('{n}',x.gate.lv):T.lockS.replace('{n}',x.gate.stage)};
var oF=P.fight;P.fight=function(){var r=oF.apply(this,arguments);this.iapUnlockCheck();return r};
var oX=P.gainXP;P.gainXP=function(x){var u=oX.call(this,x);if(u)this.iapUnlockCheck();return u};
if(typeof module!=='undefined'){module.exports=Game;return}
// ---------------- browser UI ----------------
var NM={starter:'Starter Pack',blessing:'Blessing',founder:"Founder's Pack",pass:'Monthly Pass',passPlus:'Pass Plus',petshards:'Pet Shard Bundle',level_ten:'Level 10 Pack',level_twenty:'Level 20 Pack',level_thirty:'Level 30 Pack',chapter_one:'Chapter 1 Pack',chapter_two:'Chapter 2 Pack',chapter_three:'Chapter 3 Pack'};
var E=function(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var LOCK='<svg width=12 height=12 viewBox="0 0 24 24" style="vertical-align:-2px"><rect x=5 y=11 width=14 height=10 rx=2 fill=currentColor /><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke=currentColor stroke-width=3 fill=none /></svg>';
window.newCharStep=function(n){var T=g.nct();if(n===1)modal('<h3>'+E(T.t1)+'</h3><p style="font-size:13px;text-align:left">'+E(T.b1)+'</p><p style="font-size:12px;text-align:left;color:#9fe8ff">'+E(T.keep)+'</p><button class=btn onclick="newCharStep(2)">'+E(T.next)+'</button> <button class=btn onclick="modal(\'\')">'+E(T.cancel)+'</button>');
 else modal('<h3>'+E(T.t2)+'</h3><p style="font-size:12px;text-align:left;color:#9fe8ff">'+E(T.keep)+'</p><button class=btn id=ncgo style="background:#d33;color:#fff" onclick="newCharGo()">'+E(T.go)+'</button> <button class=btn onclick="modal(\'\')">'+E(T.cancel)+'</button>')};
window.newCharGo=function(){var ent=g.entitlements(),prev=null;try{prev=JSON.parse(localStorage.getItem('tc_ent')||'null')}catch(e){}
 if(prev&&prev.ids)prev.ids.forEach(function(i){if(ent.ids.indexOf(i)<0)ent.ids.push(i)});var ns=Game.newCharacterState(g.s,ent);ns.resetAt=Date.now();
 window.onbeforeunload=null;window.__ncWipe=true;try{var keep=JSON.stringify({ids:ent.ids,t:Date.now()});localStorage.clear();localStorage.setItem('tc_ent',keep)}catch(e){}
 g.s=ns;save();location.reload()};
var st=document.createElement('style');st.textContent='.ncb{display:block;width:100%;margin:18px 0 6px;min-height:48px;border-radius:12px;border:2px solid #ff6b6b;background:#5a1a2a;color:#ffd0d0;font-weight:800}';document.head.appendChild(st);
var _u=ui;ui=function(){_u();var p=document.getElementById('panel');if(!p)return;
 if(tab==='settings'&&!document.getElementById('ncb'))p.insertAdjacentHTML('beforeend','<button class=ncb id=ncb onclick="newCharStep(1)">'+E(g.nct().btn)+'</button>');
 if(tab==='shop'&&(g.s.iapLocked||[]).length&&!document.getElementById('iaplk'))p.insertAdjacentHTML('afterbegin','<div class=card id=iaplk style="display:block;text-align:left"><b>'+LOCK+' '+E(g.nct().locked)+'</b>'+g.s.iapLocked.map(function(x){return '<div>'+LOCK+' '+E(NM[x.id]||x.id)+' <small>('+E(g.lockLabel(x))+')</small></div>'}).join('')+'</div>');
 if((g.s.iapNotice||[]).length&&typeof noteOpen==='function'&&!noteOpen()){var id=g.s.iapNotice.shift();save();note(E(g.nct().unlocked.replace('{p}',NM[id]||id)))}};
})(this);
