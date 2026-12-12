// Juice pass (Oct 25, 2026, Wren). Pure, node-testable. Sources: "Juice it or lose it" (Jonasson & Purho),
// Vlambeer "The art of screenshake", GDC idle-games talk (brain/STUDY_P2_project_critical.md A).
// Hit-stop 40-80 ms on crits/boss kills, shake scaled to damage, everything off with Reduce motion
// (in-game toggle or the OS prefers-reduced-motion setting). Ads: none in v1; if ever added, rewarded + opt-in only (ADS_POLICY).
(function(root){
var J={HITSTOP_CRIT:60,HITSTOP_BOSS_KILL:80,HITSTOP_MIN:40,HITSTOP_MAX:80,SHAKE_MAX:10,
 ADS_POLICY:{interstitial:false,duringBattle:false,rewardedOnly:true,optIn:true}};
J.reduced=function(set,mq){return !!((set&&set.reduce)||mq)};
J.hitStopMs=function(crit,bossKill,reduced){if(reduced)return 0;var ms=bossKill?J.HITSTOP_BOSS_KILL:crit?J.HITSTOP_CRIT:0;return ms?Math.max(J.HITSTOP_MIN,Math.min(J.HITSTOP_MAX,ms)):0};
// shake scaled to damage as a share of the foe's max HP; crits and bosses add a bit; 0 when reduced
J.shake=function(dmg,foeMaxHp,crit,boss,reduced){if(reduced)return 0;var f=Math.min(1,Math.max(0,dmg/Math.max(1,foeMaxHp)));var s=2+f*5+(crit?2:0)+(boss?1:0);return Math.min(J.SHAKE_MAX,Math.round(s))};
J.flash=function(n,reduced){return reduced?0:n};
J.adAllowed=function(kind,ctx){ctx=ctx||{};var P=J.ADS_POLICY;if(kind!=='rewarded')return false;if(ctx.inBattle&&!P.duringBattle)return false;return !!ctx.userTapped};
// Reduce motion: small hit sparks (<=16 particles) are dropped; big reward bursts are cut to a third.
J.SPARK_SMALL=16;J.sparkCount=function(n,reduced){if(!reduced)return n;return n<=J.SPARK_SMALL?0:Math.round(n/3)};
if(typeof module!=='undefined'&&module.exports)module.exports=J;else root.Juice=J;
})(this);
