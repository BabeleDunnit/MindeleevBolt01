import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const dir=await mkdtemp(join(process.cwd(),".rc02-check-"));
try{
 async function load(path,name){
  const outfile=join(dir,name+".mjs");
  await build({entryPoints:[path],outfile,bundle:true,format:"esm",platform:"node",
   packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"});
  return import(pathToFileURL(outfile).href);
 }
 const rc=await load("src/polytron/rc02Game.ts","rc02");
 const old=await load("src/polytron/rc01Board.ts","rc01");
 for(const [w,h] of [[320,550],[390,700],[430,800],[660,600],[660,320]]){
  const board=rc.makeRC02Board(w,h),base=old.makeRCBoard(w,h);
  assert.equal(board.cells.length,19);
  assert.deepEqual([0,1,2].map(r=>board.cells.filter(c=>c.ring===r).length),[1,6,12]);
  assert.equal(board.cells[0].x,base.cells[0].x);
  assert.equal(board.cells[0].y,base.cells[0].y);
  assert(Math.abs(8*board.size-17*base.size)<1e-8,
   "RC02 must fill exactly the same horizontal Mutatron footprint as RC01");
  assert(board.cells.every(c=>c.x-board.size>=-1&&c.x+board.size<=w+1));
 }
 const board=rc.makeRC02Board(390,700);
 let game=rc.initialRC02Game();
 const pawn=seal=>game.pawns.find(p=>p.seal===seal);
 const forms=seal=>pawn(seal).manifestations.map(x=>x.number);
 const count=()=>game.pawns.reduce((n,p)=>n+p.manifestations.length,0)+game.tiles.length;
 const move=(seal,key)=>{
  const source=pawn(seal).cellKey,before=JSON.stringify(game);
  const a=rc.assessRC02Move(game,source,key,board);
  assert(a.allowed,a.reason);
  assert.equal(JSON.stringify(game),before,"Preview must be pure");
  const next=rc.moveRC02Pawn(game,source,key,board);
  assert.deepEqual(next,a.next);
  game=next;
  assert(rc.validateRC02Game(game,board));
  assert.equal(count(),5*game.pawns.length,"Every manifestation token is conserved");
  return a;
 };
 assert.equal(pawn(1).cellKey,"0,0");
 assert.equal(pawn(1).number,1);
 assert.deepEqual(forms(1),[1,2,3,4,5]);
 assert.equal(game.tiles.length,0);
 assert.equal(rc.moveRC02Pawn(game,"0,0","2,0",board),null);
 const first=move(1,"1,0");
 assert.equal(first.deposited.number,1);
 assert.equal(first.deposited.cellKey,"1,0");
 assert.equal(pawn(1).number,2);
 assert.deepEqual(forms(1),[2,3,4,5]);
 assert.equal(pawn(2).cellKey,"0,0");
 assert.deepEqual(forms(2),[1,2,3,4,5]);
 assert.equal(rc.moveRC02Pawn(game,"1,0","0,0",board),null);
 assert.equal(rc.moveRC02Pawn(game,"0,0","1,0",board),null,"Living pawn blocks a tile");
 move(1,"2,0");
 assert.equal(pawn(1).number,3);
 // Polytron 2 harvests the neutral tile originally deposited by #1.
 const pick=move(2,"1,0");
 assert.equal(pick.deposited,null);assert.equal(pick.recovered.number,1);
 assert.equal(pawn(2).number,1);
 assert.deepEqual(forms(2),[1,1,2,3,4,5]);
 assert.equal(rc.rc02TileAt(game,"1,0"),undefined);
 assert.equal(pawn(3).cellKey,"0,0");
 assert.deepEqual(forms(1),[3,4,5],"Harvesting another pawn's tile does not modify its table");
 // Duplicates are separate tokens; sow only one of them.
 move(2,"1,-1");
 assert.deepEqual(forms(2),[1,2,3,4,5]);
 assert.equal(pawn(2).number,1);
 assert.equal(rc.rc02TileAt(game,"1,-1").number,1);
 move(1,"2,-1");move(1,"1,0");
 assert.deepEqual(forms(1),[5]);
 assert.equal(rc.moveRC02Pawn(game,"1,0","0,1",board),null,"Cannot sow last manifestation");
 assert.equal(rc.moveRC02Pawn(game,"1,0","1,-1",board),null,"Cannot enter a living pawn's cell");
 // Even with a single form, harvest a free tile and acquire its manifestation.
 move(1,"2,0");
 assert.deepEqual(forms(1),[2,5]);assert.equal(pawn(1).number,2);
 assert.equal(rc.rc02TileAt(game,"2,0"),undefined);
 // Bounded exhaustive search of all legal moves for ALL living identities.
 const identity=g=>JSON.stringify([g.pawns.map(p=>[p.seal,p.cellKey,p.number,p.manifestations.map(m=>m.number)]),
  g.tiles.map(t=>[t.cellKey,t.number]).sort((a,b)=>a[0].localeCompare(b[0]))]);
 let frontier=[rc.initialRC02Game()],seen=new Set(frontier.map(identity)),checked=0;
 for(let depth=0;depth<4;depth++){
  const following=[];
  for(const g of frontier)for(const p of g.pawns){
   const source=board.cells.find(c=>c.key===p.cellKey);
   for(const c of board.cells){
    const a=rc.assessRC02Move(g,source.key,c.key,board);
    if(old.rcRing(source.q-c.q,source.r-c.r)!==1||c.nucleus||rc.rc02PawnAt(g,c.key)||
     (!rc.rc02TileAt(g,c.key)&&p.manifestations.length===1))assert(!a.allowed);
    if(!a.allowed)continue;
    checked++;
    assert(rc.validateRC02Game(a.next,board));
    const moved=a.next.pawns.find(q=>q.seal===p.seal);
    assert.equal(moved.cellKey,c.key);
    if(a.recovered){
     assert.equal(moved.number,a.recovered.number);assert.equal(a.deposited,null);
     assert.equal(moved.manifestations.length,p.manifestations.length+1);
     assert.equal(rc.rc02TileAt(a.next,c.key),undefined);
    }else{
     assert.equal(a.deposited.cellKey,c.key);assert.equal(a.deposited.number,p.number);
     assert.equal(rc.rc02TileAt(a.next,c.key).number,p.number);
     assert.equal(moved.manifestations.length,p.manifestations.length-1);
     assert(moved.manifestations.length>=1);
    }
    for(const q of g.pawns)if(q.seal!==p.seal)
     assert.deepEqual(a.next.pawns.find(x=>x.seal===q.seal),q);
    assert.equal(a.next.pawns.length,g.pawns.length+(source.nucleus?1:0));
    if(source.nucleus)assert.equal(rc.rc02PawnAt(a.next,"0,0").seal,g.pawns.length+1);
    assert.deepEqual(rc.rc02TileAt(a.next,source.key),rc.rc02TileAt(g,source.key));
    const id=identity(a.next);if(!seen.has(id)){seen.add(id);following.push(a.next);}
   }
  }
  frontier=following;
 }
 const app=await readFile("src/App.tsx","utf8");
 const ui=await readFile("src/experiments/MindeleevRC02.tsx","utf8");
 const scene=await readFile("src/experiments/RC02ThreeBoard.tsx","utf8");
 assert(app.includes('"mindeleev-rc01") return <MindeleevRC01 />')&&
  app.includes('"mindeleev-rc02") return <MindeleevRC02 />'));
 assert(ui.includes("RELEASE CANDIDATE 02")&&ui.includes("Personal Mindeleev Table")&&
  ui.includes("Cell inspector")&&ui.includes("RC01ThreeInspector")&&
  ui.includes("Manifestation tile")&&ui.includes("Empty cell"));
 assert(scene.includes("RC01RapierFlight.create")&&scene.includes("rcDragAim")&&
  scene.includes("world.aim(aim")&&scene.includes("model.root.scale.z=.06")&&scene.includes("board.size*.72")&&scene.includes("actors=new Map")&&
  scene.includes("onPointerCancel")&&scene.includes("assessRC02Move"));
 console.log("PASS RC02:",seen.size,"reachable states,",checked,
  "legal transitions; neutral token conservation, permanent identities, source replenishment, last-token protection, independent tables and RC01 physics.");
}finally{await rm(dir,{recursive:true,force:true});}
