// Sunny Sort core: rules, solver, seeded level generator. Works in browser (window.SSCore) and Node.
(function(root){
const CAP=4;
function tubeCap(rules,i){if(!rules||!rules.cap)return CAP;var c=rules.cap[i];return c==null?CAP:c}
function tubeLabel(rules,i){if(!rules||!rules.label)return null;var v=rules.label[i];return v==null?null:v}
function anyComplete(t,rules){for(var i=0;i<t.length;i++){var A=t[i];if(tubeCap(rules,i)<CAP)continue;if(A.length===CAP&&A.every(function(c){return c===A[0]}))return true}return false}
function isLocked(t,rules,i){if(!rules||!rules.locked||!rules.locked[i])return false;return !anyComplete(t,rules)}
function canPour(t,a,b,rules){if(a===b)return false;const A=t[a],B=t[b];if(!A.length)return false;
 if(isLocked(t,rules,a)||isLocked(t,rules,b))return false;
 if(B.length>=tubeCap(rules,b))return false;
 var color=A[A.length-1];
 if(B.length&&B[B.length-1]!==color)return false;
 var lab=tubeLabel(rules,b);if(lab!=null&&lab!==color)return false;
 return true}
function runLen(A){let c=A[A.length-1],n=0;for(let i=A.length-1;i>=0&&A[i]===c;i--)n++;return n}
function pour(t,a,b,rules){if(!canPour(t,a,b,rules))return 0;const A=t[a],B=t[b];const n=Math.min(runLen(A),tubeCap(rules,b)-B.length);for(let i=0;i<n;i++)B.push(A.pop());return n}
function clone(t){return t.map(x=>x.slice())}
function solved(t,rules){for(var i=0;i<t.length;i++){var A=t[i];if(!A.length)continue;if(tubeCap(rules,i)<CAP)return false;if(A.length!==CAP||!A.every(function(c){return c===A[0]}))return false;var lab=tubeLabel(rules,i);if(lab!=null&&lab!==A[0])return false}return true}
function key(t){return t.map(x=>x.join(',')).sort().join('|')}
function moves(t,rules){const m=[];for(let a=0;a<t.length;a++){const A=t[a];if(!A.length)continue;
 if(isLocked(t,rules,a))continue;
 if(A.length===CAP&&tubeCap(rules,a)>=CAP&&A.every(c=>c===A[0]))continue; // finished pot
 let emptyTried=false;
 for(let b=0;b<t.length;b++){if(!canPour(t,a,b,rules))continue;
  if(!t[b].length){if(runLen(A)===A.length)continue;if(emptyTried)continue;emptyTried=true}
  m.push([a,b])}}return m}
function solveInfo(start,limit,rules){limit=limit||200000;const seen=new Set();let nodes=0;const path=[];
 function dfs(t){if(solved(t,rules))return true;if(++nodes>limit)return false;const k=key(t);if(seen.has(k))return false;seen.add(k);
  const ms=moves(t,rules);
  ms.sort((x,y)=>score(t,y)-score(t,x));
  for(const mv of ms){const n=clone(t);pour(n,mv[0],mv[1],rules);path.push(mv);if(dfs(n))return true;path.pop()}return false}
 function score(t,mv){const B=t[mv[1]];return B.length? (B.length+runLen(t[mv[0]])) : -1}
 const ok=dfs(clone(start));
 return {moves:ok?path.slice():null,nodes:nodes,exhausted:nodes<=limit}}
function solve(start,limit,rules){var info=solveInfo(start,limit,rules);return info.moves?{moves:info.moves,nodes:info.nodes}:null}
function rulesFrom(level){if(!level||!level.tubes)return null;if(!level.cap&&!level.label&&!level.locked)return null;
 var n=level.tubes.length,cap=[],label=[],locked=[];
 for(var i=0;i<n;i++){cap.push(level.cap&&level.cap[i]!=null?level.cap[i]:CAP);label.push(level.label&&level.label[i]!=null?level.label[i]:null);locked.push(!!(level.locked&&level.locked[i]))}
 return {cap:cap,label:label,locked:locked}}
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let r=Math.imul(s^s>>>15,1|s);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296}}
function makeLevel(i){ // i: 0-based
 const colors=Math.min(3+Math.floor(i/4),10), empties=i<26?2:(i<29?2:1)+0;
 for(let attempt=0;attempt<500;attempt++){const R=rng(1000+i*97+attempt*7919);
  const bag=[];for(let c=0;c<colors;c++)for(let k=0;k<CAP;k++)bag.push(c);
  for(let j=bag.length-1;j>0;j--){const r=Math.floor(R()*(j+1));[bag[j],bag[r]]=[bag[r],bag[j]]}
  const tubes=[];for(let c=0;c<colors;c++)tubes.push(bag.slice(c*CAP,c*CAP+CAP));for(let e=0;e<empties;e++)tubes.push([]);
  if(solved(tubes))continue;
  // reject boards where a pot already starts complete
  if(tubes.some(x=>x.length===CAP&&x.every(c=>c===x[0])))continue;
  const s=solve(tubes);if(!s)continue;
  return {id:i+1,colors,tubes,par:s.moves.length,seed:attempt}}
 throw new Error('no level '+i)}
// TWIST: Buds. From level 3 on, every petal under the top of a pot starts as a closed green bud.
// hidden[i] = how many bottom petals of pot i are still buds. A bud blooms (shows its color) once it
// becomes the top petal. Colors never change, so solvability proven by solve() still holds.
function initBuds(level){return level.tubes.map(x=>level.id>=3?Math.max(0,x.length-1):0)}
function bloom(t,hidden){let n=0;for(let i=0;i<t.length;i++){const lim=Math.max(0,t[i].length-1);if(hidden[i]>lim){n+=hidden[i]-lim;hidden[i]=lim}}return n}
const api={initBuds,bloom,CAP,canPour,pour,clone,solved,solve,solveInfo,moves,key,makeLevel,runLen,rulesFrom,tubeCap,isLocked,anyComplete};
if(typeof module!=='undefined')module.exports=api;else root.SSCore=api;
})(this);
