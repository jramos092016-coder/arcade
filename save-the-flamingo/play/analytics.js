/* GameAnalytics wrapper. Loads only when keys are set. Event ids use underscores, never colons. No personal data. */
(function(){var C=window.STF_CONFIG||{},ga=null,q=[];
function ready(){return !!(C.gameKey&&C.secretKey);}
function boot(){if(!ready()||ga)return;var s=document.createElement('script');s.src='lib/GameAnalytics.min.js';s.async=true;s.onload=function(){try{var G=window.gameanalytics.GameAnalytics;G.setEnabledInfoLog(false);G.configureBuild(C.build||'1.0.0');G.initialize(C.gameKey,C.secretKey);ga=window.gameanalytics;q.forEach(function(f){f()});q=[];}catch(e){}};document.head.appendChild(s);}
function run(f){if(!ready())return;if(ga)f();else q.push(f);}
window.STFA={progress:function(st,lvl){run(function(){var E=ga.EGAProgressionStatus,s=st==='complete'?E.Complete:st==='fail'?E.Fail:E.Start;ga.GameAnalytics.addProgressionEvent(s,'world_01','level_'+(lvl<10?'0':'')+lvl);});},
 design:function(id,v){id=String(id).replace(/:/g,'_');run(function(){if(v===undefined)ga.GameAnalytics.addDesignEvent(id);else ga.GameAnalytics.addDesignEvent(id,v);});}};
boot();})();
