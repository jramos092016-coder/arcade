/* House easing. t is 0..1. Penner equations, used as a classic script (window.Ease). */
(function(root){
function outQuad(t){return 1-(1-t)*(1-t);}
function outCubic(t){return 1-Math.pow(1-t,3);}
function inCubic(t){return t*t*t;}
function inOutCubic(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
function outBack(t,s){s=s==null?1.70158:s;return 1+(s+1)*Math.pow(t-1,3)+s*Math.pow(t-1,2);}
var E={linear:function(t){return t;},outQuad:outQuad,outCubic:outCubic,inCubic:inCubic,inOutCubic:inOutCubic,outBack:outBack};
if(typeof module!=='undefined'&&module.exports)module.exports=E;else root.Ease=E;
})(this);
