/* CrazyGames portal hook. The SDK is injected by crazygames.com; itch and local
   builds have no SDK and every call fails soft (no reward, no thrown error, no extra request). */
(function(){
function sdk(){try{return window.CrazyGames&&window.CrazyGames.SDK;}catch(e){return null;}}
var P=window.CFPortal={present:function(){return !!sdk();},ready:false};
P.init=function(){
  var s=sdk();if(!s)return Promise.resolve(false);
  if(P.ready)return Promise.resolve(true);
  try{
    var p=s.init?s.init():null;
    return Promise.resolve(p).then(function(){P.ready=true;return true;},function(){return false;});
  }catch(e){return Promise.resolve(false);}
};
function mute(on){try{if(!window.Sound)return;if(on||window.CF_MUTE){Sound.setSfx(0);Sound.setMusic(0);return;}Sound.setSfx(SET.sfx);Sound.setMusic(SET.music);}catch(e){}}
function applyHostMute(v){if(!v||typeof v.muteAudio!=='boolean')return;window.CF_MUTE=v.muteAudio;mute(v.muteAudio);}
P.readMute=function(){var s=sdk();if(!s||!s.game)return;try{var st=s.game.settings;if(st&&typeof st.then==='function')st.then(applyHostMute);else applyHostMute(st);}catch(e){}try{if(s.game.addSettingsChangeListener)s.game.addSettingsChangeListener(applyHostMute);}catch(e){}};
P.happytime=function(){try{var s=sdk();if(s&&s.game&&s.game.happytime)s.game.happytime();}catch(e){}};
P.gameplayStart=function(){try{var s=sdk();if(s&&s.game&&s.game.gameplayStart)s.game.gameplayStart();}catch(e){}};
P.gameplayStop=function(){try{var s=sdk();if(s&&s.game&&s.game.gameplayStop)s.game.gameplayStop();}catch(e){}};
/* Rewarded only. Never on the battle tab. No reward when the ad errors or the SDK is missing. */
P.requestRewarded=function(done){
  var s=sdk();
  if(typeof tab!=='undefined'&&tab==='battle'){done(false,'battle');return;}
  if(!s||!s.ad||!s.ad.requestAd){done(false,'unavailable');return;}
  var settled=false;
  function finish(ok,why){if(settled)return;settled=true;mute(false);done(!!ok,why||'');}
  try{
    s.ad.requestAd('rewarded',{
      adStarted:function(){mute(true);},
      adFinished:function(){finish(true);},
      adError:function(){finish(false,'adError');}
    });
  }catch(e){finish(false,'adError');}
};
if(window.Game){
  Game.adProvider={show:function(cb){P.requestRewarded(function(ok){cb(!!ok);});}};
}
P.init().then(function(ok){if(ok)P.readMute();});
if(typeof ui==='function'){var _pui=ui;window.ui=function(){_pui.apply(this,arguments);if(typeof tab!=='undefined'&&tab==='battle')P.gameplayStart();else P.gameplayStop();};}
/* CrazyGames first visit: skip the language menu and follow the browser language. */
if(P.present()&&window.g&&g.needsLangPick&&g.needsLangPick()&&!location.search.match(/[?&](view|lvl|pick)=/)){
  var lang=(navigator.language||'en').toLowerCase().indexOf('es')===0?'es':'en';
  if(window.chooseLang)chooseLang(lang);
}
})();
