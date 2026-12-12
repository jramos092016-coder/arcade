/* Removes currency, passes, boosts and timed offers from sale.
   Cosmetics unlock only through SunnyStore.owns. The shop stays hidden until a backend exists. */
(function(root){
var ALLOWED = ['outfit_ninja','outfit_pirate','petskin_raincoat','supporter'];
var BANNED = ['starter','blessing','pass','passPlus','weekpack','piggy','founder','gems_xs','gems_s','gems_m','gems_l','gems_xl','gems_xxl','gems_mega','gems_ultra'];
var LOOKS = {
  'sunnyside.crest.outfit_ninja': 'Moon Ninja',
  'sunnyside.crest.outfit_pirate': 'Sky Pirate',
  'sunnyside.crest.petskin_raincoat': 'Raincoat Pet Skin'
};
function install(Game){
  if(!Game || Game.__rules) return;
  Game.__rules = true;
  var P = Game.prototype;
  BANNED.forEach(function(id){ if(Game.PRODUCTS) delete Game.PRODUCTS[id]; });
  Game.V1_PRODUCTS = ALLOWED.slice();
  Game.OFFERS = {};
  Game.BLESSING_MULT = 1;
  Game.BEST_VALUE = null;
  if(Game.OUTFITS){
    Game.OUTFITS.forEach(function(o){
      if(o.name==='Hero Scarf'){ o.src='stage'; o.stage=Game.PROGRESS?Game.PROGRESS.scarfStage:5; }
      if(o.name==='Crest Royal'){ o.src='stage'; o.stage=Game.PROGRESS?Game.PROGRESS.royalStage:10; }
    });
  }
  if(Game.PET_LOOKS && !Game.PET_LOOKS.some(function(L){return L.skin;})){
    Game.PET_LOOKS.push({ lv: 1, name: 'Raincoat', es: 'Impermeable', skin: 'sunnyside.crest.petskin_raincoat' });
  }
  if(P.petLookOpen){
    var oLook = P.petLookOpen;
    P.petLookOpen = function(id, i){
      var L = Game.PET_LOOKS && Game.PET_LOOKS[i];
      if(L && L.skin) return !!(root.SunnyStore && SunnyStore.owns(L.skin));
      return oLook.call(this, id, i);
    };
  }
  P.offerPopup = function(){ return null; };
  P.offersAvailable = function(){ return []; };
  var oBuy = P.buy;
  P.buy = function(id){
    if(BANNED.indexOf(id) >= 0 || (Game.OFFERS && Game.OFFERS[id])) return { ok: false, reason: 'removed' };
    if(!Game.PRODUCTS || !Game.PRODUCTS[id]) return { ok: false, reason: 'removed' };
    return oBuy ? oBuy.apply(this, arguments) : { ok: false, reason: 'removed' };
  };
  P.syncStore = function(){
    var SS = root.SunnyStore, s = this.ensure ? this.ensure() : this.s;
    if(!SS || !SS.owns) return s;
    Object.keys(LOOKS).forEach(function(id){
      var name = LOOKS[id], i = s.cosmetics.indexOf(name), has = SS.owns(id);
      if(has && i < 0) s.cosmetics.push(name);
      if(!has && i >= 0){ s.cosmetics.splice(i, 1); if(s.outfit === name) s.outfit = 'Apprentice Garb'; }
    });
    var sup = SS.owns('sunnyside.crest.supporter');
    s.supporter = !!sup;
    if(sup) s.title = 'Supporter';
    else if(s.title === 'Supporter') s.title = '';
    return s;
  };
  Game.shopRows = function(){
    if(!root.SunnyStore || !SunnyStore.available()) return [];
    return SunnyStore.list();
  };
  Game.shopHtml = function(lang){
    var rows = Game.shopRows();
    if(!rows.length) return '';
    var es = String(lang || '').indexOf('es') === 0;
    var h = '<h3>'+(es?'Tienda':'Shop')+'</h3><p style="font-size:12px">'+(es?'Cada fila dice exactamente lo que recibes.':'Each row lists exactly what you get.')+'</p>';
    rows.forEach(function(r){
      h += '<div class=card data-store-owned="'+r.id+'" data-id="'+r.id+'"><span><b>'+r.title+'</b><br><small>'+r.blurb+'</small></span>';
      h += r.owned ? '<b>'+(es?'Tuyo':'Owned')+'</b>' : '<button class=btn data-store-unowned="'+r.id+'" onclick="gateThen(\''+r.id+'\')">'+(r.price || '')+'</button>';
      h += '</div>';
    });
    if(root.SunnyStore.backend && SunnyStore.backend()==='storekit') h += '<button class=btn onclick="SunnyStore.restore().then(function(){g.syncStore();ui()})">'+(es?'Restaurar compras':'Restore Purchases')+'</button>';
    if(root.SunnyStore.backend && SunnyStore.backend()==='code') h += '<div class=card data-store-backend="code"><span>'+(es?'¿Tienes un código?':'Have a code?')+'<br><input id=codein style="width:140px"></span><button class=btn onclick="SunnyStore.redeem(document.getElementById(\'codein\').value).then(function(r){var m=document.getElementById(\'codeerr\');if(!r.ok){if(m)m.textContent=(r.status===\'invalid\'?\'That code is not valid.\':\'Try again in a moment.\');return;}g.syncStore();ui()})">'+(es?'Canjear':'Redeem')+'</button></div><p id=codeerr style="font-size:12px"></p>';
    return h;
  };
}
if(root.Game) install(root.Game);
root.installRules = install;

function boot(){
  if(!root.Game || !root.SunnyStore || !root.document) return;
  var onPortal = !!(root.Portal && (root.Portal.noShop || root.Portal.enabled)) || !!(root.CFPortal && root.CFPortal.present && root.CFPortal.present());
  root.SunnyStore.init({
    gameId: 'crest',
    catalog: root.SUNNY_CATALOG,
    enableWeb: !onPortal,
    buyUrls: {}
  }).then(function(){
    if(root.g && root.g.syncStore) root.g.syncStore();
    root.SunnyStore.applyVisibility(root.document);
  });
  root.SunnyStore.on(function(){ if(root.g && root.g.syncStore){ root.g.syncStore(); if(root.ui) root.ui(); } });
  if(root.ui && !root.ui.__crest){
    var prev = root.ui;
    var wrapped = function(){
      var r = prev.apply(this, arguments);
      var doc = root.document, panel = doc && doc.getElementById('panel');
      if(panel && root.tab==='hero' && root.g && root.g.prestigePreview){
        var v = root.g.prestigePreview(), el = doc.getElementById('fuse');
        if(!el){ el = doc.createElement('div'); el.id = 'fuse'; el.className = 'card'; panel.appendChild(el); }
        el.innerHTML = '<span><b>Crest Fusion</b><br><small>'+(v.ready?'If you fused now: +'+v.atkPct+'% attack.':'Opens at level '+root.Game.PROGRESS.prestigeLevel+'. If you fused now: +'+v.atkPct+'% attack.')+'</small></span>'+(v.ready?'<button class=btn onclick="g.fusePrestige();save();ui()">Fuse</button>':'<b style="opacity:.45">Locked</b>');
      }
      if(root.SunnyStore && root.SunnyStore.applyVisibility) root.SunnyStore.applyVisibility(doc);
      return r;
    };
    wrapped.__crest = true;
    root.ui = wrapped;
  }
  if(root.TCNative){
    var open = root.TCNative.open;
    root.TCNative.buy = function(key){ return root.SunnyStore.buy(String(key).indexOf('sunnyside.crest.')===0?key:('sunnyside.crest.'+key)); };
    root.TCNative.restore = function(){ return root.SunnyStore.restore(); };
    root.TCNative.open = open;
  }
}
if(root.document && root.document.addEventListener){
  if(root.document.readyState==='loading') root.document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
if(typeof module!=='undefined'&&module.exports)module.exports=install;
})(typeof globalThis!=='undefined'?globalThis:this);
