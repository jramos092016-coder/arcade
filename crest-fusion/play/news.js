// Crest Fusion news board: bundled local content only (no server). Notice / System / News tabs, "don't show again today".
(function(root){var Game=typeof module!=='undefined'?require('./overworld.js'):root.Game,P=Game.prototype;
Game.NEWS_VER='2026-10-24a';
Game.NEWS={
 notice:[{date:'2026-10-24',en:['New: walk the islands!','Home is now a live island map. Walk into a red camp to battle that stage, find 3 fixed-gold chests per island, and say hi to Sir Waffles.'],es:['¡Nuevo: explora las islas!','El Inicio ahora es un mapa vivo de la isla. Entra en un campamento rojo para pelear esa etapa, encuentra 3 cofres de oro fijo por isla y saluda a Sir Waffles.']},
  {date:'2026-10-24',en:['Pumpkin Patch Bash','The weekly event runs all week. Earn points from quests; rewards are fixed and listed up front.'],es:['Fiesta de Calabazas','El evento semanal dura toda la semana. Gana puntos con misiones; las recompensas son fijas y se muestran por adelantado.']}],
 system:[{date:'2026-10-24',en:['Forever offline','Crest Fusion needs no account and no server. Your save stays on this device, with backups and optional iCloud sync.'],es:['Siempre sin conexión','Crest Fusion no necesita cuenta ni servidor. Tu partida se guarda en este dispositivo, con copias de seguridad e iCloud opcional.']},
  {date:'2026-10-24',en:['Fair play promise','No loot boxes, no random paid items, no ads. Every shop item shows exactly what you get.'],es:['Promesa de juego justo','Sin cajas de botín, sin objetos de pago aleatorios, sin anuncios. Cada artículo muestra exactamente lo que recibes.']}],
 news:[{date:'2026-10-24',en:['Version 1 islands','Pudding Meadows, Whisperwood and Sunscorch Dunes: 30 stages and 3 funny bosses. More islands arrive in app updates.'],es:['Islas de la versión 1','Pudding Meadows, Whisperwood y Sunscorch Dunes: 30 etapas y 3 jefes divertidos. Llegarán más islas con actualizaciones.']},
  {date:'2026-10-24',en:['Tip from Sir Waffles','Your hero keeps fighting while you explore or nap. Up to 12 hours of offline rewards.'],es:['Consejo de Sir Waffles','Tu héroe sigue peleando mientras exploras o duermes. Hasta 12 horas de recompensas sin conexión.']}]};
Game.NEWS_UI={en:{title:'News board',notice:'Notice',system:'System',news:'News',hide:"Don't show again today",close:'Close'},es:{title:'Tablón de noticias',notice:'Avisos',system:'Sistema',news:'Noticias',hide:'No mostrar de nuevo hoy',close:'Cerrar'}};
Game.HUB_LABELS={en:{battle:'Battle',quest:'Quest',mall:'Looks',pip:'Pip',pass:'Looks',event:'Event',notice:'Notice',gallery:'Gallery',pairs:'Duo Bonds',rank:'Records',settings:'Help'},es:{battle:'Batalla',quest:'Misiones',mall:'Aspectos',pip:'Pip',pass:'Aspectos',event:'Evento',notice:'Avisos',gallery:'Galería',pairs:'Dúos',rank:'Récords',settings:'Ayuda'}};
Game.HUB_ORDER=['quest','mall','pip','pass','event','notice','gallery','pairs','rank','settings'];
// Swipe order of the bottom tabs (Hero, Journal, Home, Pass, World) -> first view of each
Game.SWIPE_TABS=['skills','quests','home','shop','map'];Game.SWIPE_GROUPS=[['skills','fusion','pets','companions','town','combos','settings','hero'],['quests','letters'],['home','battle'],['shop'],['map','wboss','merchant']];
Game.swipeTarget=function(tab,dir){var i=-1;Game.SWIPE_GROUPS.forEach(function(gp,k){if(gp.indexOf(tab)>=0)i=k});if(i<0)i=2;var j=i+(dir>0?1:-1);return j<0||j>=Game.SWIPE_TABS.length?null:Game.SWIPE_TABS[j]};
Game.newsDay=function(now,tzMin){return Math.floor(((now||0)-(tzMin||0)*6e4)/864e5)}; // local calendar day
P.newsShouldShow=function(day){return this.s.newsHide!==day};
P.newsHideToday=function(day,on){if(on===false)delete this.s.newsHide;else this.s.newsHide=day;return this.newsShouldShow(day)};
P.newsList=function(tabName,seasonNotice){var es=this.lang()==='es',L=(Game.NEWS[tabName]||[]).map(function(n){var t=es?n.es:n.en;return {date:n.date,title:t[0],body:t[1]}});
 if(tabName==='notice'&&seasonNotice&&!es)L.unshift({date:'',title:'Season',body:String(seasonNotice)});return L};
P.newsUI=function(){return Game.NEWS_UI[this.lang()]};
if(typeof module!=='undefined')module.exports=Game;})(this);
