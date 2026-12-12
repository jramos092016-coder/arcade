/* Sunny Side Studios portal adapter. SDK is OFF unless enabled:
   - set PORTAL_SDK_ENABLED=true below, or open with ?portal=crazygames
   When off, every call is a safe no-op so the game runs anywhere. */
(function(){
  var PORTAL_SDK_ENABLED = false;
  var PORTAL_BUILD = "itch"; /* build flag: portal builds hide IAP/shop */
  var PORTAL_NO_SHOP = true;
  var q = /[?&]portal=crazygames/.test(location.search);
  var on = PORTAL_SDK_ENABLED || q, sdk = null, playing = false;
  var P = window.Portal = {
    enabled: on, build: PORTAL_BUILD, noShop: PORTAL_NO_SHOP, ready: Promise.resolve(),
    gameplayStart: function(){ if(playing) return; playing = true; try{ sdk && sdk.game.gameplayStart(); }catch(e){} },
    gameplayStop: function(){ if(!playing) return; playing = false; try{ sdk && sdk.game.gameplayStop(); }catch(e){} },
    loadingStart: function(){ try{ sdk && sdk.game.loadingStart(); }catch(e){} },
    loadingStop: function(){ try{ sdk && sdk.game.loadingStop(); }catch(e){} },
    happytime: function(){ try{ sdk && sdk.game && sdk.game.happytime && sdk.game.happytime(); }catch(e){} },
    // ad(type, done): pauses/mutes via onPause/onResume, always calls done (granted=true only if rewarded finished)
    ad: function(type, done){
      done = done || function(){};
      if(!sdk){ done(type !== 'rewarded' || !on); return; }
      var finished = function(ok){ P.onResume(); done(ok); };
      try{ sdk.ad.requestAd(type, { adStarted: function(){ P.onPause(); },
        adFinished: function(){ finished(true); }, adError: function(){ finished(type !== 'rewarded'); } }); }
      catch(e){ finished(type !== 'rewarded'); }
    },
    onPause: function(){ window.__portalMuted = true; (window.__acs||[]).forEach(function(a){ try{a.suspend()}catch(e){} }); },
    onResume: function(){ window.__portalMuted = false; (window.__acs||[]).forEach(function(a){ try{a.resume()}catch(e){} }); if(window.__syncGameMute) window.__syncGameMute(); }
  };
  function bindSiteMute(live){
    if(!live || !live.game || live.game.__airboatMute) return;
    live.game.__airboatMute = true;
    function apply(settings){
      if(!settings || typeof settings.muteAudio !== "boolean") return;
      window.__cgMute = settings.muteAudio;
      try{ if(window.__syncGameMute) window.__syncGameMute(); }catch(e){}
    }
    try{ apply(live.game.settings); }catch(e){}
    try{
      if(typeof live.game.addSettingsChangeListener === "function"){
        live.game.addSettingsChangeListener(function(next){
          apply(next && typeof next.muteAudio === "boolean" ? next : live.game.settings);
        });
      }
    }catch(e){}
  }
  if(on){
    P.ready = new Promise(function(res){
      var s = document.createElement('script');
      s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
      s.onload = function(){ window.CrazyGames.SDK.init().then(function(){ sdk = window.CrazyGames.SDK; bindSiteMute(sdk); res(); }, res); };
      s.onerror = res; document.head.appendChild(s);
      setTimeout(res, 4000);
    });
  }
  // iOS/Android: resume suspended audio on gesture (CrazyGames technical requirement)
  document.addEventListener('touchend', function(){ (window.__acs||[]).forEach(function(a){ if(a.state==='suspended') a.resume(); }); });
  var AC = window.AudioContext || window.webkitAudioContext;
  if(AC){ var Wrapped = function(){ var a = new AC(); (window.__acs = window.__acs||[]).push(a); return a; };
    Wrapped.prototype = AC.prototype; window.AudioContext = window.webkitAudioContext = Wrapped; }
})();
