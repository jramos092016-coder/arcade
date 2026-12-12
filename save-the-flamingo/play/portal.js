/* Portal hook. With PORTAL_SDK_ENABLED and the CrazyGames SDK present: gameplay start/stop and midgame ads between levels only. */
(function(){var on=!!window.PORTAL_SDK_ENABLED,sdk=null,initP=null,playing=false;
function get(){if(!on)return Promise.resolve(null);if(initP)return initP;var C=window.CrazyGames&&window.CrazyGames.SDK;if(!C||!C.init)return(initP=Promise.resolve(null));
 initP=C.init().then(function(){sdk=C;return C;},function(){return null;});return initP;}
window.Portal={enabled:on,
 loaded:function(){get().then(function(s){try{s&&s.game&&s.game.loadingStop&&s.game.loadingStop();}catch(e){}});},
 start:function(){if(playing)return;playing=true;get().then(function(s){try{s&&s.game.gameplayStart();}catch(e){}});},
 stop:function(){if(!playing)return;playing=false;get().then(function(s){try{s&&s.game.gameplayStop();}catch(e){}});},
 happy:function(){get().then(function(s){try{s&&s.game.happytime();}catch(e){}});},
 midgame:function(mute,unmute){return get().then(function(s){if(!s)return false;return new Promise(function(res){var done=false;function fin(){if(done)return;done=true;unmute&&unmute();res(true);}
  try{s.ad.requestAd('midgame',{adStarted:function(){mute&&mute();},adFinished:fin,adError:fin});}catch(e){fin();}setTimeout(fin,45000);});});}};
get().then(function(s){try{s&&s.game.loadingStart&&s.game.loadingStart();}catch(e){}});})();
