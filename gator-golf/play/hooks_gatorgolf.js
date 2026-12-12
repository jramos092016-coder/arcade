(function(){var _load=window.load,_win=window.win,_menu=window.menu,afterWin=false,busy=false;
 window.load=function(i){if(busy)return;var a=arguments,self=this;
  if(afterWin){afterWin=false;busy=true;Portal.ad('midgame',function(){busy=false;_load.apply(self,a);Portal.gameplayStart()});return}
  _load.apply(self,a);Portal.gameplayStart()};
 window.win=function(){Portal.gameplayStop();afterWin=true;return _win.apply(this,arguments)};
 window.menu=function(){Portal.gameplayStop();return _menu.apply(this,arguments)};
 document.getElementById('menu').onclick=function(){window.menu()};
})();

/* portal: land players directly in gameplay (CrazyGames Full Launch rule) at their furthest unlocked hole; Levels button still opens the menu */
window.onPortalReady=function(){var i=0;try{while(i<19&&unlocked(i+1))i++}catch(e){}window.load(i)};
