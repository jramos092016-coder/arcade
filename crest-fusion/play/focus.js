// Crest Fusion: Seasonal vs Permanent power, season focus, early-skill reset, shard timing hints. Fully local, no randomness.
// Audit (Oct 24 2026): before this file the code had NO seasonal stat multiplier. season.json only changes quests/rewards
// (merchantBonus is defined as 0 and never read); the Pass gives items, not stats; the comeback boost is a 1-hour 2x gold/XP
// (not power). The only seasonal power is the Combat focus below, and it is labelled Seasonal everywhere it shows.
(function(root){var Game=typeof module!=='undefined'?require('./news.js'):root.Game,P=Game.prototype;
Game.FOCUS={foundation:{xp:0.10,gold:0.10},combat:{atk:0.08,hp:0.08}};
Game.EARLY_RESET_LV=15;
Game.FOCUS_TEXT={
 en:{power:'Power',seasonal:'seasonal',perm:'Permanent',seas:'Seasonal power',focus:'Season focus',none:'Not picked',
  foundation:'Foundation',combat:'Combat',fDesc:'+10% hero XP and battle gold. Everything it earns is permanent.',
  cDesc:'+8% ATK and HP to push stages faster. This is Seasonal power: it ends when the season ends.',
  swap:'Swap freely any time, no cost, nothing lost. Your pick resets each new season.',
  help:'Permanent power (level, skills, gear, pets, bonds, fusion) stays forever and carries into every season. Seasonal power comes from this season only and ends with the season.',
  src:'Seasonal sources',srcNone:'No seasonal power right now.',srcCombat:'Combat focus: +8% ATK and HP',
  early:'Early skills: spend your gold on them now. Until hero Lv {lv} you can reset skill upgrades for free and get every gold back.',
  reset:'Free reset (refund {g} gold)',resetDone:'Skills reset: {g} gold back.',
  shard:'Fusion Shards: best value at hero Lv {lv}. Fusing needs Lv {lv} + {c} shards ({h}/{c}). Shards never expire, so keep them until then.',
  shardReady:'Fusion Shards: you can fuse now (hero Lv {lv}, {c} shards). Open Hero > Fusion.',
  wild:'Pet shards: best spent on the pet closest to a full set{p}.',
  ended:'A new season started. Seasonal power from the old season ended; your permanent power carried over. Pick a season focus on the Hero tab.',
  boost:'Temporary: comeback boost 2x gold and XP (not power)',change:'Change'},
 es:{power:'Poder',seasonal:'de temporada',perm:'Permanente',seas:'Poder de temporada',focus:'Enfoque de temporada',none:'Sin elegir',
  foundation:'Base',combat:'Combate',fDesc:'+10% de XP del héroe y oro de batalla. Todo lo que gana es permanente.',
  cDesc:'+8% de ATQ y PV para avanzar etapas más rápido. Es poder de temporada: termina al acabar la temporada.',
  swap:'Cambia cuando quieras, sin coste y sin perder nada. Tu elección se reinicia cada temporada.',
  help:'El poder permanente (nivel, habilidades, equipo, mascotas, vínculos, fusión) se queda para siempre y pasa a cada temporada. El poder de temporada viene solo de esta temporada y termina con ella.',
  src:'Fuentes de temporada',srcNone:'Ahora no tienes poder de temporada.',srcCombat:'Enfoque Combate: +8% ATQ y PV',
  early:'Habilidades iniciales: gasta tu oro en ellas ya. Hasta el Nv {lv} del héroe puedes reiniciar las mejoras gratis y recuperar todo el oro.',
  reset:'Reinicio gratis (devuelve {g} de oro)',resetDone:'Habilidades reiniciadas: {g} de oro devuelto.',
  shard:'Fragmentos de fusión: mejor valor en Nv {lv} del héroe. Fusionar requiere Nv {lv} + {c} fragmentos ({h}/{c}). No caducan, guárdalos hasta entonces.',
  shardReady:'Fragmentos de fusión: ya puedes fusionar (Nv {lv}, {c} fragmentos). Abre Héroe > Fusión.',
  wild:'Fragmentos de mascota: gástalos en la mascota más cerca de completar su set{p}.',
  ended:'Empezó una nueva temporada. El poder de temporada anterior terminó; tu poder permanente se mantuvo. Elige un enfoque en la pestaña Héroe.',
  boost:'Temporal: impulso de regreso 2x oro y XP (no es poder)',change:'Cambiar'}};
P.ft=function(){return Game.FOCUS_TEXT[this.lang?this.lang():'en']};
P.focus=function(){var f=this.s.focus;return f==='foundation'||f==='combat'?f:null};
P.setFocus=function(f){if(f!=='foundation'&&f!=='combat'&&f!==null)return false;this.s.focus=f;this.s.focusSeason=this.season?this.season.season:(this.s.focusSeason||0);return true};
var oSS=P.setSeason;P.setSeason=function(c,week){oSS.call(this,c,week);var s=this.s;if(s.focusSeason==null)s.focusSeason=c.season;else if(s.focusSeason!==c.season){s.focusSeason=c.season;if(s.focus){s.focus=null;s.seasonEnded=c.season}}};
var oSt=P.stats;P.stats=function(){var b=oSt.call(this),m=!this._permOnly&&this.focus()==='combat'?Game.FOCUS.combat:null;if(m){b.atk=Math.round(b.atk*(1+m.atk));b.hp=Math.round(b.hp*(1+m.hp))}return b};
var oXP=P.gainXP;P.gainXP=function(x){return oXP.call(this,this.focus()==='foundation'?Math.round(x*(1+Game.FOCUS.foundation.xp)):x)};
var oE=P.earn;P.earn=function(gd){oE.call(this,this.focus()==='foundation'?Math.round(gd*(1+Game.FOCUS.foundation.gold)):gd)};
P.seasonalSources=function(){var T=this.ft(),o=[];if(this.focus()==='combat')o.push({id:'combat',label:T.srcCombat});return o};
P.powerSplit=function(){var tot=this.power();this._permOnly=true;var perm;try{perm=this.power()}finally{this._permOnly=false}return{total:tot,perm:perm,seasonal:Math.max(0,tot-perm)}};
P.powerText=function(){var p=this.powerSplit(),T=this.ft(),loc=this.lang()==='es'?'es-ES':'en-US',n=function(x){return x.toLocaleString(loc)};return T.power+' '+n(p.total)+(p.seasonal?' (+'+n(p.seasonal)+' '+T.seasonal+')':'')};
P.earlyResetOpen=function(){return this.s.lvl<Game.EARLY_RESET_LV&&this.spentSkill()>0};
P.earlyReset=function(){if(!this.earlyResetOpen())return null;var g=this.spentSkill();this.s.skillLv={};this.s.gold+=g;return{refund:g}};
P.shardHint=function(){var T=this.ft(),e=this.evo?this.evo():{},h=e.shards||0,c=Game.FUSE_COST,lv=Game.FUSION_LV,f=function(t){return t.replace(/\{lv\}/g,lv).replace(/\{c\}/g,c).replace('{h}',Math.min(h,c))};
 if(this.fusion&&this.fusion())return null;return this.s.lvl>=lv&&h>=c?f(T.shardReady):f(T.shard)};
P.petShardHint=function(){if(!this.petsUnlocked||!this.petsUnlocked())return null;var n=this.nextPet&&this.nextPet();return this.ft().wild.replace('{p}',n?' ('+(n.name||n.id)+' '+this.petShards(n.id)+'/'+this.petSet(n.id)+')':'')};
// season-end / permanence note on the System tab of the news board
Game.NEWS.system.unshift({date:'2026-10-24',en:['Permanent vs Seasonal power',Game.FOCUS_TEXT.en.help],es:['Poder permanente y de temporada',Game.FOCUS_TEXT.es.help]});
Game.NEWS_VER='2026-10-24b';
// Spanish for Records + comeback popup (applied by Game.shopL10n; longest strings first)
if(Game.SHOP_ES)[['<h3>Personal Records</h3>','<h3>Récords personales</h3>'],['>Best stage<b>','>Mejor etapa<b>'],['>Hero level<b>','>Nivel del héroe<b>'],['>Power<b>','>Poder<b>'],['>World boss best hit<b>','>Mejor golpe al jefe mundial<b>'],['>Fusions discovered<b>','>Fusiones descubiertas<b>'],
 ['Only your own records. No leaderboards, no other players, nothing you can buy to rank higher.','Solo tus propios récords. Sin clasificaciones, sin otros jugadores y nada que comprar para subir.'],
 ['First 8h at full rate, last ','Primeras 8h a ritmo completo, últimas '],[' at a slower rate (no cap)',' a ritmo más lento (sin tope)'],['Offline time ','Tiempo fuera '],['Offline rewards: no cap','Recompensas sin conexión: sin tope'],['Sir Waffles keeps collecting while you are away. No cap, just slower after 8h and 24h. Tap to open the cart.','Sir Waffles sigue recogiendo mientras no estás. Sin tope, solo más lento después de 8h y 24h. Toca para abrir el carrito.'],['Optional reward videos (only when you tap Watch, never forced)','Videos de recompensa opcionales (solo si tocas Ver, nunca obligatorios)'],['Welcome back! Your heroes fought for ','¡Bienvenido de nuevo! Tus héroes lucharon durante '],['Comeback boost: 2x gold and XP for 1 hour (temporary, not power)','Impulso de regreso: 2x oro y XP durante 1 hora (temporal, no es poder)'],
 ['Comeback boost active: 2x gold and XP. Go fight!','Impulso de regreso activo: 2x oro y XP. ¡A luchar!'],['Welcome back bonus: everything doubled. Do not tell Pip.','Bonificación de regreso: todo doble. No se lo digas a Pip.']].reverse().forEach(function(r){Game.SHOP_ES.unshift(r)});
if(typeof module!=='undefined')module.exports=Game;})(this);
