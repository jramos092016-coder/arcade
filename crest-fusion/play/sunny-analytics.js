/* SunnyAnalytics. No-op until sunny-analytics.config.js has a game key and a secret.
   Opt-out is stored on this device and wins over the keys. */
(function(root){
var KEY='sunny.analytics.optout';
var cfg=root.SUNNY_ANALYTICS||{gameKey:'',secretKey:'',build:'1.0.0'};
function optedOut(){try{return root.localStorage&&root.localStorage.getItem(KEY)==='1';}catch(e){return false;}}
function enabled(){return !!(cfg.gameKey&&cfg.secretKey)&&!optedOut();}
var booted=null;
function boot(){
  if(!enabled())return Promise.resolve(false);
  if(booted)return booted;
  booted=new Promise(function(res){
    var doc=root.document;if(!doc){res(false);return;}
    var s=doc.createElement('script');
    s.src='GameAnalytics.min.js';
    s.onload=function(){
      try{
        var GA=root.gameanalytics.GameAnalytics;
        GA.configureBuild(cfg.build||'1.0.0');
        GA.setEnabledEventSubmission(true);
        GA.initialize(cfg.gameKey,cfg.secretKey);
        res(true);
      }catch(e){res(false);}
    };
    s.onerror=function(){res(false);};
    doc.head.appendChild(s);
  });
  return booted;
}
function withGA(fn){if(!enabled())return;boot().then(function(ok){if(ok)try{fn(root.gameanalytics);}catch(e){}});}
function level(status,id,score){
  withGA(function(ga){
    var S=ga.EGAProgressionStatus,GA=ga.GameAnalytics,st=status==='complete'?S.Complete:status==='fail'?S.Fail:S.Start;
    if(status==='complete'&&score!=null)GA.addProgressionEvent(st,'crest',String(id),undefined,score);
    else GA.addProgressionEvent(st,'crest',String(id));
  });
}
function screen(name){withGA(function(ga){ga.GameAnalytics.addDesignEvent('quit_'+String(name).replace(/:/g,'_'));});}
function firstWin(ms){withGA(function(ga){ga.GameAnalytics.addDesignEvent('first_win_seconds',Math.round((ms||0)/1000));});}
function design(name){withGA(function(ga){ga.GameAnalytics.addDesignEvent(String(name).replace(/:/g,'_'));});}
function setOptOut(on){
  try{if(root.localStorage)root.localStorage.setItem(KEY,on?'1':'0');}catch(e){}
  if(on&&root.gameanalytics&&root.gameanalytics.GameAnalytics.setEnabledEventSubmission)
    root.gameanalytics.GameAnalytics.setEnabledEventSubmission(false);
}
root.SunnyAnalytics={level:level,screen:screen,firstWin:firstWin,design:design,setOptOut:setOptOut,optedOut:optedOut,enabled:enabled};
})(typeof window!=='undefined'?window:globalThis);
