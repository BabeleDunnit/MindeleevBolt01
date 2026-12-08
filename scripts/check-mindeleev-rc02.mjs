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
 const count=()=>game.pawn.manifestations.length+game.tiles.length;
 const forms=()=>game.pawn.manifestations.map(x=>x.number);
 const move=(key)=>{
  const before=JSON.stringify(game);
  const assessment=rc.assessRC02Move(game,game.pawn.cellKey,key,board);
  assert(assessment.allowed,assessment.reason);
  assert.equal(JSON.stringify(game),before,"Preview must be pure");
  const next=rc.moveRC02Pawn(game,game.pawn.cellKey,key,board);
  assert.deepEqual(next,assessment.next);
  game=next;
  assert(rc.validateRC02Game(game,board));
  assert.equal(count(),6,"Every manifestation must exist exactly once");
  return assessment;
 };
 assert.equal(game.pawn.cellKey,"0,0");
 assert.equal(game.pawn.number,6);
 assert.deepEqual(forms(),[1,2,3,4,5,6]);
 assert.equal(game.tiles.length,0);
 assert.equal(rc.moveRC02Pawn(game,"0,0","2,0",board),null);
 assert.equal(rc.moveRC02Pawn(game,"1,0","0,0",board),null);
 assert.equal(rc.moveRC02Pawn(game,"0,0","3,0",board),null);
 assert.equal(rc.moveRC02Pawn(game,"0,0","0,0",board),null);
 move("1,0");
 assert.equal(game.pawn.number,6);assert.equal(game.tiles.length,0);
 move("2,0");
 assert.equal(game.pawn.number,5);
 assert.equal(rc.rc02TileAt(game,"1,0").number,6);
 assert.deepEqual(forms(),[1,2,3,4,5]);
 const pick=move("1,0");
 assert.equal(pick.deposited.number,5);
 assert.equal(pick.recovered.number,6);
 assert.equal(game.pawn.number,6);
 assert.equal(rc.rc02TileAt(game,"1,0"),undefined);
 assert.equal(rc.rc02TileAt(game,"2,0").number,5);
 assert.deepEqual(forms(),[1,2,3,4,6]);
 move("0,0");assert.equal(game.pawn.number,4);
 assert.equal(rc.rc02TileAt(game,"1,0").number,6);
 assert.equal(rc.rc02TileAt(game,"0,0"),undefined);
 move("1,0");assert.equal(game.pawn.number,6);
 assert.deepEqual(forms(),[1,2,3,4,6]);
 assert.equal(rc.rc02TileAt(game,"1,0"),undefined);
 game=rc.initialRC02Game();
 for(const key of ["1,0","2,0","2,-1","1,-1","0,-1","-1,0"])move(key);
 assert.deepEqual(forms(),[1]);assert.equal(game.tiles.length,5);
 assert.equal(rc.moveRC02Pawn(game,"-1,0","-2,0",board),null,
  "Never lose the last manifestation on an empty destination");
 assert.equal(rc.moveRC02Pawn(game,"-1,0","0,0",board),null);
 move("0,-1");assert.equal(game.pawn.number,2);
 assert.deepEqual(forms(),[2]);assert.equal(game.tiles.length,5);
 assert.equal(rc.rc02TileAt(game,"-1,0").number,1);
 // The predecessor is determined by the sorted table, not by acquisition time.
 // Explore reachable states with deterministic moves, including recovery and holes.
 const identity=g=>JSON.stringify([g.pawn.cellKey,g.pawn.number,
  g.pawn.manifestations.map(m=>m.number),g.tiles.map(t=>[t.cellKey,t.number])
   .sort((a,b)=>a[0].localeCompare(b[0]))]);
 let frontier=[rc.initialRC02Game()],seen=new Set(frontier.map(identity)),checked=0;
 for(let depth=0;depth<6;depth++){
  const following=[];
  for(const g of frontier){
   const source=board.cells.find(c=>c.key===g.pawn.cellKey);
   for(const c of board.cells){
    const a=rc.assessRC02Move(g,source.key,c.key,board);
    if(old.rcRing(source.q-c.q,source.r-c.r)!==1)assert(!a.allowed);
    if(!a.allowed)continue;
    checked++;
    assert(rc.validateRC02Game(a.next,board));
    assert.equal(a.next.pawn.seal,g.pawn.seal);
    if(a.recovered)assert.equal(a.next.pawn.number,a.recovered.number);
    else if(source.nucleus)assert.equal(a.next.pawn.number,g.pawn.number);
    else assert.equal(a.next.pawn.number,Math.max(...g.pawn.manifestations
     .filter(m=>m.number<g.pawn.number).map(m=>m.number)));
    const id=identity(a.next);
    if(!seen.has(id)){seen.add(id);following.push(a.next);}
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
  scene.includes("world.aim(aim")&&scene.includes("model.root.scale.z=.06")&&
  scene.includes("onPointerCancel")&&scene.includes("assessRC02Move"));
 console.log("PASS RC02:",seen.size,"reachable states,",checked,
  "legal transitions; six manifestations conserved; radius-2 footprint, centre exception, recovery, adjacent-only input and RC01 physics.");
}finally{await rm(dir,{recursive:true,force:true});}
