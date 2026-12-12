// Crest Fusion save safety: versioned + checksummed envelopes, main + 2 rotating backups, atomic write,
// auto-recovery, export/import save codes, and local-vs-iCloud conflict choice. Pure JS, node-testable.
(function(root){
var VER=3,KEYS={tmp:'tc_tmp',main:'tc',b1:'tc_b1',b2:'tc_b2',pre:'tc_premigrate'};
function sum(str){var h=2166136261>>>0;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return ('0000000'+h.toString(16)).slice(-8)}
function pack(state,now){var d=JSON.stringify(state),t=now||Date.now();return JSON.stringify({v:VER,t:t,sum:sum(t+'|'+d),d:d})}
// r6 (Oct 25): every schema bump adds MIGRATE[v] (state at v -> v+1) AND a fixture in fixtures/saves/ that test.js loads.
// v0 = pre-envelope raw JSON, v1 = first envelope, v2 = schema marker + rewarded-ads opt-in.
// v3 = round-3 UI. Drops paid boosts. Keeps gold, gems, level, stage, hero, skills and gear.
// Scarf/royal stages match Game.PROGRESS (5 and 10). A cleared stage is s.stage - 1.
var BANNED_PRODUCTS={starter:1,blessing:1,pass:1,passPlus:1,weekpack:1,piggy:1,founder:1,gems_xs:1,gems_s:1,gems_m:1,gems_l:1,gems_xl:1,gems_xxl:1,gems_mega:1,gems_ultra:1};
var MIGRATE={
 0:function(s){if(typeof s.lvl!=='number')s.lvl=Number(s.lvl)||1;if(typeof s.stage!=='number')s.stage=Number(s.stage)||1;return s},
 1:function(s){s.adsOptIn=s.adsOptIn===true;s.ads=s.ads||{day:null,n:0};return s},
 2:function(s){
  s.passDays=0;s.passPlus=false;s.blessing=false;s.founder=false;
  s.purchases=(s.purchases||[]).filter(function(id){return !BANNED_PRODUCTS[id]});
  s.cosmetics=s.cosmetics||[];
  s.cosmetics=s.cosmetics.filter(function(n){return n!=='Crest Pass Cape'});
  var cleared=(s.stage||1)-1;
  if(cleared>=5&&s.cosmetics.indexOf('Hero Scarf')<0)s.cosmetics.push('Hero Scarf');
  if(cleared>=10&&s.cosmetics.indexOf('Crest Royal')<0)s.cosmetics.push('Crest Royal');
  if(!s.lifetimeGold)s.lifetimeGold=s.gold||0;
  s.uiRound=3;
  return s}};
function migrate(s,v){s=JSON.parse(JSON.stringify(s));while(v<VER){var f=MIGRATE[v];if(f)s=f(s)||s;v++}s.schema=VER;return s}
function valid(s){return !!(s&&typeof s==='object'&&typeof s.lvl==='number'&&s.lvl>=1&&typeof s.stage==='number'&&s.stage>=1)}
function unpack(raw){if(!raw||typeof raw!=='string')return null;var e;try{e=JSON.parse(raw)}catch(x){return null}
 var legacy=!!(e&&e.v===undefined&&typeof e==='object'&&e.c1!==undefined),from,s,t;
 if(legacy){from=0;s=e;t=e.last||0}
 else{if(!e||typeof e.v!=='number'||e.v>VER||e.v<0||typeof e.d!=='string'||sum(e.t+'|'+e.d)!==e.sum)return null;try{s=JSON.parse(e.d)}catch(x){return null}from=e.v;t=e.t}
 if(from<VER){try{s=migrate(s,from)}catch(x){return{failed:true,from:from,error:String(x&&x.message||x),t:t}}if(!valid(s))return{failed:true,from:from,error:'invalid after migrate',t:t}}
 else if(!valid(s))return null;
 var out={state:s,t:t};if(from<VER)out.migratedFrom=from;if(legacy)out.legacy=true;return out}
function ok(u){return !!(u&&!u.failed&&u.state)}
function Vault(store){this.st=store}
Vault.prototype.write=function(state,now){var st=this.st,p=pack(state,now);st.setItem(KEYS.tmp,p);           // 1. temp first (kill-safe)
 var good=['main','b1','b2'].map(function(k){var r=st.getItem(KEYS[k]);return{r:r,u:unpack(r)}}).filter(function(x){return ok(x.u)}).sort(function(a,b){return b.u.t-a.u.t}); // newest valid old saves become b1/b2
 if(good[0])st.setItem(KEYS.b1,good[0].r);if(good[1])st.setItem(KEYS.b2,good[1].r);
 st.setItem(KEYS.main,p);st.removeItem(KEYS.tmp);return p};
// Read: newest valid of main/tmp; backups only if both bad. Before an older-version save is migrated, its raw text is copied to
// KEYS.pre (never overwritten by a later migrate), then the migrated state is written. If migration throws or gives a bad state,
// nothing is overwritten: raw stays in main + KEYS.pre and we fall back to the newest backup that loads (rollback).
Vault.prototype.read=function(){var st=this.st,best=null,failed=null;
 ['main','tmp','b1','b2'].some(function(k,i){var raw=st.getItem(KEYS[k]),u=unpack(raw);if(u&&u.failed){if(!failed)failed={from:k,raw:raw,v:u.from,error:u.error}}else if(u&&(!best||u.t>best.t))best={state:u.state,t:u.t,from:k,raw:raw,migratedFrom:u.migratedFrom};return best&&i>=1});
 if(failed&&!st.getItem(KEYS.pre))st.setItem(KEYS.pre,failed.raw);
 if(!best)return{state:null,recovered:false,corrupt:!!st.getItem(KEYS.main),migrateFailed:failed};
 best.recovered=best.from==='b1'||best.from==='b2';best.corrupt=best.recovered;if(failed)best.migrateFailed=failed;
 if(best.migratedFrom!=null){if(!st.getItem(KEYS.pre))st.setItem(KEYS.pre,best.raw);this.write(best.state,best.t);best.migrated=true}
 delete best.raw;return best};
// Put the pre-migration copy back as the main save (manual rollback / support tool).
Vault.prototype.rollback=function(){var st=this.st,r=st.getItem(KEYS.pre);if(!r)return false;st.setItem(KEYS.main,r);st.removeItem(KEYS.tmp);return true};
// Export / import: "TC1-" + base64(envelope). Envelope carries its own checksum.
function b64e(s){return typeof btoa!=='undefined'?btoa(unescape(encodeURIComponent(s))):Buffer.from(s,'utf8').toString('base64')}
function b64d(s){return typeof atob!=='undefined'?decodeURIComponent(escape(atob(s))):Buffer.from(s,'base64').toString('utf8')}
function exportCode(state,now){return 'TC1-'+b64e(pack(state,now))}
function importCode(code){code=String(code||'').trim().replace(/\s+/g,'');if(code.indexOf('TC1-')!==0)return null;var raw;try{raw=b64d(code.slice(4))}catch(x){return null}var u=unpack(raw);return ok(u)&&!u.legacy?u:null}
// Conflict: pick automatically when one side is missing or they are basically the same; otherwise ask the player.
function summary(u){return u?{lvl:u.state.lvl,stage:u.state.stage,t:u.t,date:new Date(u.t).toISOString().slice(0,16).replace('T',' ')+' UTC'}:null}
function choose(localRaw,cloudRaw){var L=unpack(localRaw),C=unpack(cloudRaw);if(!ok(L))L=null;if(!ok(C))C=null;if(!L&&!C)return{pick:'none'};if(!C)return{pick:'local',save:L};if(!L)return{pick:'cloud',save:C};
 function core(s){var o={};Object.keys(s).sort().forEach(function(k){if(k!=='last'&&k!=='t')o[k]=s[k]});return JSON.stringify(o)}
 if(core(L.state)===core(C.state))return{pick:L.t>=C.t?'local':'cloud',save:L.t>=C.t?L:C}; // identical progress: newer copy, nothing lost
 if(L.state.stage!==C.state.stage||L.state.lvl!==C.state.lvl)return{pick:'ask',local:summary(L),cloud:summary(C),L:L,C:C}; // different progress: the player decides
 var ks=['stage','lvl','gold','gems','xp'],ge=function(a,b){return ks.every(function(k){return (a[k]||0)>=(b[k]||0)})&&(a.purchases||[]).length>=(b.purchases||[]).length};
 if(ge(L.state,C.state)&&!ge(C.state,L.state))return{pick:'local',save:L};if(ge(C.state,L.state)&&!ge(L.state,C.state))return{pick:'cloud',save:C}; // one strictly ahead on every counter
 // otherwise they diverged (device clocks are untrusted, so never decide by timestamp alone): ask
 return{pick:'ask',local:summary(L),cloud:summary(C),L:L,C:C}}
function load(raw){var u=unpack(raw);return ok(u)?u:null}
var api={load:load,valid:valid,ok:ok,MIGRATE:MIGRATE,migrate:migrate,VER:VER,KEYS:KEYS,sum:sum,pack:pack,unpack:unpack,Vault:Vault,exportCode:exportCode,importCode:importCode,choose:choose,summary:summary};
if(typeof module!=='undefined')module.exports=api;else root.TCSave=api;
})(this);
