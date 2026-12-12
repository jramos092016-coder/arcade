// Crest Fusion walkable overworld (v1): one hand-made tile map per island. Pure + deterministic + node-testable.
// Legend: # wall/edge, * rock/tree (blocked), . ground, S start, W Sir Waffles, T treasure,
// a..i = enemy camps for stages 1..9 of the island, B = boss camp (stage 10). Locked camps block the lane.
(function(root){var Game=typeof module!=='undefined'?require('./launch.js'):root.Game,P=Game.prototype;
Game.OW_MAPS=[
['###############',
 '#S...a....b...#',
 '#..W.#.T..#.*.#',
 '############..#',
 '#.*.d....c....#',
 '#.T.#....#..*.#',
 '#..############',
 '#...e..*.f....#',
 '#...#....#..T.#',
 '############..#',
 '#...h....g..*.#',
 '#.*.#....#....#',
 '#..############',
 '#...i....B....#',
 '#...#....#....#',
 '###############'],
['###############',
 '#S.*.a..T.b...#',
 '#.W..#....#.*.#',
 '############..#',
 '#...d..*.c....#',
 '#.T.#....#....#',
 '#..############',
 '#.*.e....f.*..#',
 '#...#.T..#....#',
 '############..#',
 '#...h....g....#',
 '#...#.*..#....#',
 '#..############',
 '#.*.i....B....#',
 '#...#....#....#',
 '###############'],
['###############',
 '#S...a.*..b...#',
 '#W...#....#.T.#',
 '############..#',
 '#...d....c.*..#',
 '#.*.#.T..#....#',
 '#..############',
 '#...e....f....#',
 '#.*.#..*.#.T..#',
 '############..#',
 '#...h..*.g....#',
 '#...#....#....#',
 '#..############',
 '#...i....B..*.#',
 '#...#....#....#',
 '###############']];
Game.OW_TREASURE_GOLD=[150,300,500]; // per treasure index, x island number. Fixed, gold only, no gems, no RNG.
var cache={};
Game.owParse=function(i){if(cache[i])return cache[i];var R=Game.OW_MAPS[i];if(!R)return null;var m={island:i,w:R[0].length,h:R.length,rows:R,camps:[],treasures:[],npc:null,start:null};
 for(var y=0;y<R.length;y++)for(var x=0;x<R[y].length;x++){var c=R[y][x];
  if(c==='S')m.start={x:x,y:y};else if(c==='W')m.npc={x:x,y:y};
  else if(c==='T')m.treasures.push({id:i+':'+m.treasures.length,x:x,y:y,gold:Game.OW_TREASURE_GOLD[m.treasures.length]*(i+1)});
  else if(c>='a'&&c<='i'||c==='B'){var k=c==='B'?9:c.charCodeAt(0)-97;m.camps.push({stage:i*10+k+1,x:x,y:y,boss:c==='B'})}}
 m.camps.sort(function(a,b){return a.stage-b.stage});cache[i]=m;return m};
Game.OW_ISLANDS=Game.OW_MAPS.length;
// Save block s.ow = {i: island, x, y (tile units, float), tr: {treasureId:1}}. Old saves get it on first use.
P.ow=function(){var s=this.s,o=s.ow;if(!o||typeof o!=='object')o=s.ow={};if(typeof o.tr!=='object'||!o.tr)o.tr={};
 var n=Math.min(Game.OW_ISLANDS,this.regionCap?this.regionCap():3);if(typeof o.i!=='number'||o.i<0||o.i>=n||!this.owOpen(o.i)){o.i=Math.max(0,Math.min(n-1,this.owCurrentIsland()));o.x=null}
 var m=Game.owParse(o.i);if(typeof o.x!=='number'||typeof o.y!=='number'||!isFinite(o.x)||!isFinite(o.y)||this.owBlocked(o.i,o.x,o.y)){o.x=m.start.x+.5;o.y=m.start.y+.5}return o};
P.owCurrentIsland=function(){var n=Math.min(Game.OW_ISLANDS,this.regionCap?this.regionCap():3);return Math.max(0,Math.min(n-1,Math.floor((this.s.stage-1)/10)))};
P.owOpen=function(i){var n=Math.min(Game.OW_ISLANDS,this.regionCap?this.regionCap():3);return i>=0&&i<n&&this.s.stage>i*10};
P.owCamp=function(stage){var done=this.campaignDone&&this.campaignDone();if(done||stage<this.s.stage)return 'cleared';return stage===this.s.stage?'open':'locked'};
P.owTile=function(i,tx,ty){var m=Game.owParse(i);if(ty<0||ty>=m.h||tx<0||tx>=m.w)return '#';return m.rows[ty][tx]};
P.owSolid=function(i,tx,ty){var c=this.owTile(i,tx,ty);if(c==='#'||c==='*')return true;if(c>='a'&&c<='i'||c==='B'){var k=c==='B'?9:c.charCodeAt(0)-97;return this.owCamp(i*10+k+1)==='locked'}return false};
var RAD=.3;
P.owBlocked=function(i,x,y){var self=this;return [[-RAD,-RAD],[RAD,-RAD],[-RAD,RAD],[RAD,RAD]].some(function(d){return self.owSolid(i,Math.floor(x+d[0]),Math.floor(y+d[1]))})};
// Move by (dx,dy) tiles with axis-separated sliding. Steps are split so fast moves never tunnel through walls.
P.owMove=function(dx,dy){var o=this.ow(),n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.2)),sx=dx/n,sy=dy/n;
 for(var k=0;k<n;k++){var ax=sx,ay=sy,j;for(j=0;j<4&&ax&&this.owBlocked(o.i,o.x+ax,o.y);j++)ax/=2;if(!this.owBlocked(o.i,o.x+ax,o.y))o.x+=ax;for(j=0;j<4&&ay&&this.owBlocked(o.i,o.x,o.y+ay);j++)ay/=2;if(!this.owBlocked(o.i,o.x,o.y+ay))o.y+=ay}return {x:o.x,y:o.y}};
// What the hero is standing on / bumping. Camps: 'open' launches that stage's battle, 'locked' is a wall, 'cleared' just a note.
P.owAt=function(){var o=this.ow(),m=Game.owParse(o.i),self=this,near=function(p,r){return Math.abs(p.x+.5-o.x)<r&&Math.abs(p.y+.5-o.y)<r};
 var c=m.camps.filter(function(c){return near(c,.95)&&self.owCamp(c.stage)!=='locked'})[0];if(c)return {type:'camp',camp:c,state:this.owCamp(c.stage)};
 var lk=m.camps.filter(function(c){return near(c,1.05)&&self.owCamp(c.stage)==='locked'})[0];if(lk)return {type:'locked',camp:lk};
 var t=m.treasures.filter(function(t){return near(t,.8)&&!o.tr[t.id]})[0];if(t)return {type:'treasure',t:t};
 if(m.npc&&near(m.npc,1.1))return {type:'npc'};return null};
P.owClaim=function(id){var o=this.ow(),m=Game.owParse(o.i),t=m.treasures.filter(function(t){return t.id===id})[0];if(!t||o.tr[id])return null;o.tr[id]=1;this.s.gold+=t.gold;return {gold:t.gold}};
P.owTravel=function(i){if(!this.owOpen(i))return false;var o=this.ow();o.i=i;var m=Game.owParse(i);o.x=m.start.x+.5;o.y=m.start.y+.5;return true};
P.owPlace=function(i,x,y){var o=this.ow();if(!this.owOpen(i))return false;o.i=i;o.x=x;o.y=y;if(this.owBlocked(i,x,y)){var m=Game.owParse(i);o.x=m.start.x+.5;o.y=m.start.y+.5}return true};
// BFS path over walkable tiles for tap-to-move. Returns list of tile centers (excluding start), or null.
P.owPath=function(tx,ty){var o=this.ow(),i=o.i,m=Game.owParse(i),sx=Math.floor(o.x),sy=Math.floor(o.y),self=this;if(this.owSolid(i,tx,ty))return null;
 var prev={},q=[[sx,sy]],key=function(x,y){return x+','+y};prev[key(sx,sy)]=null;
 while(q.length){var p=q.shift();if(p[0]===tx&&p[1]===ty){var out=[],k=key(tx,ty);while(prev[k]!==null&&prev[k]!==undefined){var xy=k.split(',');out.unshift({x:+xy[0]+.5,y:+xy[1]+.5});k=prev[k]}return out}
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=p[0]+d[0],ny=p[1]+d[1],nk=key(nx,ny);if(nk in prev||self.owSolid(i,nx,ny))return;prev[nk]=key(p[0],p[1]);q.push([nx,ny])})}return null};
P.owTreasureLeft=function(i){var o=this.ow();return Game.owParse(i).treasures.filter(function(t){return !o.tr[t.id]}).length};
Game.OW_TEXT={
 en:{title:'Walk the island',open:'Battle!',cleared:'Camp cleared',locked:'Locked: clear the camps before it first',boss:'BOSS',treasure:'Treasure found! +{n} gold',island:'Island',back:'Close map',won:'Victory! Back at the camp.',lost:'Defeated. Upgrade skills or idle a bit, then try again.',hint:'Drag the stick or tap where to walk.',lockedIsland:'Reach this island in battle first',waffles:['Sir Waffles: Walk into a red camp to fight it. Cleared camps turn green.','Sir Waffles: Treasure chests are fixed. Each one gives gold once. No mystery here.','Sir Waffles: Your hero still fights while you explore. Nap-approved.','Sir Waffles: The boss waits at the end of the trail. Bring snacks.'],go:'Enter',stage:'Stage'},
 es:{title:'Explora la isla',open:'¡A pelear!',cleared:'Campamento superado',locked:'Bloqueado: primero supera los campamentos anteriores',boss:'JEFE',treasure:'¡Tesoro encontrado! +{n} de oro',island:'Isla',back:'Cerrar mapa',won:'¡Victoria! De vuelta en el campamento.',lost:'Derrota. Mejora habilidades o descansa un poco y vuelve a intentarlo.',hint:'Arrastra el control o toca adónde caminar.',lockedIsland:'Primero llega a esta isla en batalla',waffles:['Sir Waffles: Entra en un campamento rojo para pelear. Los superados se ponen verdes.','Sir Waffles: Los cofres son fijos. Cada uno da oro una sola vez. Sin misterios.','Sir Waffles: Tu héroe sigue peleando mientras exploras. Aprobado por la siesta.','Sir Waffles: El jefe espera al final del camino. Trae bocadillos.'],go:'Entrar',stage:'Nivel'}};
Game.owText=function(lang){return Game.OW_TEXT[Game.isEs&&Game.isEs(lang)?'es':'en']};
P.owStrings=function(){return Game.owText(this.lang())};
if(typeof module!=='undefined')module.exports=Game;})(this);
