// Gator Golf core sim: pure, deterministic, no DOM. Field 360x560.
(function(root){
const W=360,H=560,R=7,HOLE=11,FR=0.985,SANDFR=0.90,MAXP=14,STEP=1;
// Level: s=start[x,y], h=hole[x,y], par, w=walls[[x,y,w,h]], s2=sand rects, g=gators[[x,y,r, dx,dy,range]] (patrol)
const L=[
 {n:"First Swing",s:[180,480],h:[188,220],par:2,w:[],sd:[],g:[]},
 {n:"Bank Shot",s:[80,480],h:[280,110],par:2,w:[[0,260,240,20]],sd:[],g:[]},
 {n:"Sand Bar",s:[180,480],h:[180,100],par:2,w:[],sd:[[110,230,140,90]],g:[]},
 {n:"Lazy Gator",s:[180,490],h:[180,90],par:2,w:[],sd:[],g:[[180,290,24,0,0,0]]},
 {n:"Zig",s:[60,500],h:[300,80],par:3,w:[[0,380,250,18],[110,220,250,18]],sd:[],g:[]},
 {n:"Patrol",s:[180,500],h:[180,80],par:2,w:[],sd:[],g:[[180,290,22,1.2,0,120]]},
 {n:"Twin Traps",s:[180,500],h:[180,90],par:3,w:[],sd:[[10,220,70,120],[280,220,70,120]],g:[[180,290,26,0,0,0]]},
 {n:"Gator Gate",s:[60,500],h:[300,90],par:3,w:[[150,180,18,380]],sd:[],g:[[250,125,22,1.1,0,70]]},
 {n:"Corridor",s:[180,510],h:[180,70],par:3,w:[[0,200,140,160],[220,200,140,160]],sd:[],g:[[180,280,17,1.0,0,23]]},
 {n:"Swamp Loop",s:[60,500],h:[60,90],par:3,w:[[0,280,260,18]],sd:[[280,150,80,120]],g:[[300,420,20,0,1,60]]},
 {n:"Keys Hop",s:[180,510],h:[180,70],par:3,w:[[60,370,240,16],[60,190,240,16]],sd:[],g:[[180,280,20,1.5,0,130]]},
 {n:"Beach Day",s:[60,500],h:[300,80],par:3,w:[],sd:[[0,180,250,60],[110,330,250,60]],g:[]},
 {n:"Two Gators",s:[180,510],h:[180,70],par:3,w:[],sd:[],g:[[100,220,22,1.4,0,70],[260,370,22,-1.4,0,70]]},
 {n:"Mangrove",s:[40,520],h:[320,60],par:4,w:[[80,420,280,16],[0,300,280,16],[80,180,280,16]],sd:[],g:[]},
 {n:"Hidden Cup",s:[300,500],h:[60,90],par:3,w:[[0,160,200,16],[184,160,16,140]],sd:[[200,300,160,60]],g:[[100,330,22,0,1,80]]},
 {n:"Narrows",s:[180,520],h:[180,60],par:3,w:[[0,300,155,16],[205,300,155,16]],sd:[[120,140,120,60]],g:[[180,420,20,1.6,0,110]]},
 {n:"Everglades",s:[40,520],h:[320,70],par:4,w:[[0,400,300,16],[60,250,300,16]],sd:[[0,120,160,80]],g:[[180,330,20,1.8,0,120],[150,470,18,0,0,0]]},
 {n:"Snake Bend",s:[320,520],h:[40,60],par:4,w:[[60,420,300,16],[0,300,300,16],[60,180,300,16]],sd:[],g:[[180,360,18,1.5,0,110],[180,240,18,-1.5,0,110]]},
 {n:"Gator Moat",s:[180,520],h:[180,140],par:3,w:[[100,80,160,14],[100,80,14,130],[246,80,14,130]],sd:[[100,210,160,30]],g:[[60,300,22,0,1,100],[300,300,22,0,-1,100]]},
 {n:"King of the Swamp",s:[40,530],h:[320,50],par:5,w:[[0,440,290,14],[70,330,290,14],[0,220,290,14],[70,110,290,14]],sd:[[0,240,70,90]],g:[[150,390,18,1.6,0,120],[200,280,18,-1.6,0,120],[150,170,18,1.6,0,120]]}
];
function gatorPos(g,t){if(!g[5])return[g[0],g[1]];const o=Math.sin(t*0.02*Math.max(Math.abs(g[3]),Math.abs(g[4])))*g[5];return[g[0]+Math.sign(g[3])*o,g[1]+Math.sign(g[4])*o]}
function inRect(x,y,r){return x>r[0]&&x<r[0]+r[2]&&y>r[1]&&y<r[1]+r[3]}
function make(i,level){const l=level||L[i];return{i,l,x:l.s[0],y:l.s[1],vx:0,vy:0,t:0,strokes:0,moving:false,done:false,event:null}}
function shoot(st,dx,dy){if(st.moving||st.done)return false;let m=Math.hypot(dx,dy);if(m<1)return false;const p=Math.min(m*0.12,MAXP);st.vx=dx/m*p;st.vy=dy/m*p;st.moving=true;st.strokes++;st.sx=st.x;st.sy=st.y;return true}
function step(st){st.t++;st.event=null;if(!st.moving||st.done)return st;const l=st.l;
 st.x+=st.vx;st.y+=st.vy;
 // bounds
 if(st.x<R){const sp=Math.hypot(st.vx,st.vy);st.x=R;st.vx=-st.vx*0.8;st.event="bump";st.bnx=1;st.bny=0;st.bsp=sp}if(st.x>W-R){const sp=Math.hypot(st.vx,st.vy);st.x=W-R;st.vx=-st.vx*0.8;st.event="bump";st.bnx=-1;st.bny=0;st.bsp=sp}
 if(st.y<R){const sp=Math.hypot(st.vx,st.vy);st.y=R;st.vy=-st.vy*0.8;st.event="bump";st.bnx=0;st.bny=1;st.bsp=sp}if(st.y>H-R){const sp=Math.hypot(st.vx,st.vy);st.y=H-R;st.vy=-st.vy*0.8;st.event="bump";st.bnx=0;st.bny=-1;st.bsp=sp}
 for(const w of l.w){const cx=Math.max(w[0],Math.min(st.x,w[0]+w[2])),cy=Math.max(w[1],Math.min(st.y,w[1]+w[3]));const dx=st.x-cx,dy=st.y-cy,d=Math.hypot(dx,dy);
  if(d<R){const sp=Math.hypot(st.vx,st.vy);if(d===0){st.vy=-st.vy;continue}const nx=dx/d,ny=dy/d;st.x=cx+nx*R;st.y=cy+ny*R;const dot=st.vx*nx+st.vy*ny;if(dot<0){st.vx-=2*dot*nx*0.9;st.vy-=2*dot*ny*0.9}st.event="bump";st.bnx=nx;st.bny=ny;st.bsp=sp}}
 let f=FR;for(const s of l.sd)if(inRect(st.x,st.y,s)){f=SANDFR}st.vx*=f;st.vy*=f;
 for(const g of l.g){const p=gatorPos(g,st.t);if(Math.hypot(st.x-p[0],st.y-p[1])<g[2]+R-3){st.x=st.sx;st.y=st.sy;st.vx=st.vy=0;st.moving=false;st.strokes++;st.event="chomp";return st}}
 const hd=Math.hypot(st.x-l.h[0],st.y-l.h[1]),sp=Math.hypot(st.vx,st.vy);
 if(hd<HOLE&&sp<7){st.done=true;st.moving=false;st.x=l.h[0];st.y=l.h[1];st.event="sink";return st}
 if(sp<0.08){st.vx=st.vy=0;st.moving=false;st.event="stop"}
 return st}
function stars(strokes,par){return strokes<=par?3:strokes<=par+2?2:1}
function tutorialShot(dx,dy){const m=Math.hypot(dx,dy);if(m<40||dy>-28)return null;if(Math.abs(dx)>Math.abs(dy)*0.75)return null;return[0,-60]}
const COVE=[
 {n:"Glade",s:[170,500],h:[214,150],par:1,w:[],sd:[],g:[]},
 {n:"Cypress Bank",s:[70,490],h:[290,100],par:1,w:[[0,250,220,18]],sd:[],g:[]},
 {n:"Needle Grass",s:[180,500],h:[180,90],par:1,w:[],sd:[[40,240,280,50]],g:[]},
 {n:"Quiet Gator",s:[70,500],h:[290,90],par:1,w:[],sd:[],g:[[200,300,20,0,0,0]]},
 {n:"Twin Shade",s:[180,510],h:[180,80],par:1,w:[],sd:[[20,300,120,50],[220,180,120,50]],g:[]},
 {n:"Boardwalk",s:[180,500],h:[180,70],par:1,w:[[0,320,130,140],[230,160,130,140]],sd:[],g:[]},
 {n:"Slow Patrol",s:[60,500],h:[300,80],par:1,w:[],sd:[],g:[[180,360,18,1.1,0,70]]},
 {n:"Root Pocket",s:[300,500],h:[70,100],par:2,w:[[0,200,190,16],[150,200,16,120]],sd:[[210,320,140,40]],g:[]},
 {n:"Cove End",s:[50,520],h:[300,70],par:2,w:[[80,400,200,16]],sd:[[0,200,140,40]],g:[[240,300,18,0,0,0]]}
];
const api={W,H,R,HOLE,MAXP,LEVELS:L,COVE:COVE,make,shoot,step,gatorPos,stars,tutorialShot};
if(typeof module!=="undefined")module.exports=api;else root.GG=api;
})(this);
