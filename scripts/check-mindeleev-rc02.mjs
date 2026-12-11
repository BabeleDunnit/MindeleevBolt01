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
 // C6 equivariance: a 60-degree clockwise cell rotation must rotate a
 // flattened tile by exactly -60 degrees, for both outer-ring orbits.
 const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
 for(const c of board.cells.filter(c=>!c.nucleus)){
  const rotated={q:-c.r,r:c.q+c.r};
  const delta=wrapAngle(rc.rc02TileAngle(rotated)-rc.rc02TileAngle(c)+Math.PI/3);
  assert(Math.abs(delta)<1e-10,"Tile orientation must be C6 equivariant");
 }
 assert.equal(rc.rc02TileAngle({q:0,r:0}),0);
 assert(Math.abs(rc.rc02TileAngle({q:2,r:0}))<1e-10);
 assert(Math.abs(rc.rc02TileAngle({q:1,r:1})+Math.PI/6)<1e-10);
 let game=rc.initialRC02Game();
 const pawn=seal=>[...game.pawns,...game.home].find(p=>p.seal===seal);
 const forms=seal=>pawn(seal).manifestations.map(x=>x.number);
 const move=(seal,key)=>{
  const source=pawn(seal).cellKey,before=JSON.stringify(game);
  const a=rc.assessRC02Move(game,source,key,board);
  assert(a.allowed,a.reason);
  assert.equal(JSON.stringify(game),before,"Preview must be pure");
  assert.deepEqual(rc.moveRC02Pawn(game,source,key,board),a.next);
  game=a.next;assert(rc.validateRC02Game(game,board));return a;
 };
 assert.equal(pawn(1).number,1);assert.deepEqual(forms(1),[1,2,3,4,5]);
 assert.equal(game.tiles.length,0);
 assert.equal(rc.moveRC02Pawn(game,"0,0","2,0",board),null);
 move(1,"1,0");assert.equal(pawn(1).number,2);
 assert.equal(pawn(2).cellKey,"0,0");
 assert.deepEqual({row:pawn(2).row,col:pawn(2).col},{row:3,col:3});
 assert(pawn(2).manifestations.every(m=>m.row===3&&m.col===3));
 assert.equal(rc.moveRC02Pawn(game,"0,0","1,0",board),null,"No fusion from nucleus");
 assert.equal(rc.moveRC02Pawn(game,"1,0","0,0",board),null);
 move(1,"2,0");
 const pick=move(2,"1,0");
 assert.equal(pick.recovered.number,1);assert.equal(pick.deposited,null);
 assert.deepEqual(forms(2),[1,1,2,3,4,5],"Same number, different palette must add a set entry");
 assert.equal(rc.rc02TileAt(game,"1,0"),undefined);
 assert.equal(pawn(3).cellKey,"0,0");
 assert.equal(rc.moveRC02Pawn(game,"1,0","2,0",board),null,"Different groups cannot fuse");
 // All 72 identities cycle through the twelve diagonal color families.
 const paletteKeys=new Set();
 for(let seal=1;seal<=72;seal++){
  const p=rc.rc02SpawnPalette(seal);
  assert.equal(p.row,p.col);
  assert.equal(p.row,(seal+1)%12);
  paletteKeys.add(p.row+":"+p.col);
  assert.deepEqual(p,rc.rc02SpawnPalette(seal+12));
 }
 assert.equal(paletteKeys.size,12);
 assert.deepEqual(rc.rc02NextPalette({row:11,col:4}),{row:0,col:5});
 game=rc.initialRC02Game();
 move(1,"1,0");move(2,"0,1");
 assert.equal(pawn(1).number,2);assert.equal(pawn(2).number,2);
 assert.notEqual(rc.rc02ManifestationKey(pawn(1)),rc.rc02ManifestationKey(pawn(2)));
 const opening=game,firstFusion=move(1,"0,1");
 assert(firstFusion.fusion,"Same current number permits capture across different palettes");
 assert.equal(pawn(1).number,7);
 assert.deepEqual({row:pawn(1).row,col:pawn(1).col},{row:2,col:3});
 assert(pawn(1).manifestations.some(m=>m.number===7&&m.row===2&&m.col===3));
 assert(pawn(1).manifestations.some(m=>m.number===2&&m.row===2&&m.col===2));
 assert.equal(pawn(2).number,2);
 assert.deepEqual(pawn(2),{...opening.pawns.find(p=>p.seal===2),cellKey:""});
 assert.equal(game.home[0].seal,2);
 assert.equal(pawn(2).cellKey,"");
 assert.deepEqual(game.tiles,opening.tiles);
 assert.equal(rc.rc02PawnAt(game,"0,0").seal,3);
 move(3,"-1,0");
 assert.equal(rc.rc02PawnAt(game,"0,0").seal,4,"Captured Seals do not recycle identities");
 assert.deepEqual({row:pawn(4).row,col:pawn(4).col},rc.rc02SpawnPalette(4));
 // The optional quick playtest matches the exact same rule.
 game=rc.initialRC02Game(true);
 assert(rc.validateRC02Game(game,board));
 assert.equal(pawn(1).number,3);assert.equal(pawn(2).number,3);
 const before=game,attack=move(1,"2,0");
 assert(attack.fusion);
 assert.equal(pawn(1).cellKey,"2,0");assert.equal(pawn(2).cellKey,"");
 assert.equal(game.home.length,1);assert.equal(game.home[0].seal,2);
 assert(!rc.rc02PawnAt(game,"1,0"));assert(!game.pawns.some(p=>p.seal===2));
 assert.equal(rc.moveRC02Pawn(game,"","1,0",board),null);
 assert.equal(pawn(1).number,8);assert.equal(pawn(2).number,3);
 assert.equal(pawn(1).row,2);assert.equal(pawn(1).col,3);
 assert.equal(pawn(2).col,3);assert.equal(pawn(2).row,3);
 assert.deepEqual(pawn(2),{...before.pawns.find(p=>p.seal===2),cellKey:""});
 assert.deepEqual(game.tiles,before.tiles,"Fusion leaves underlying tiles unchanged");
 assert.deepEqual(forms(1),[8,3,1,2,4,5]);
 assert.deepEqual(forms(2),[3,1,2,4,5]);
 const m=(number,row=2,col=4)=>({number,row,col});
 const ready=rc.initialRC02Game().pawns[0];
 const fixture=(a,d,at=[a],dt=[d],tiles=[])=>({
  pawns:[{...ready,...a,seal:1,cellKey:"1,0",manifestations:at},
   {...ready,...d,seal:2,cellKey:"2,0",manifestations:dt},
   {...ready,seal:3,...rc.rc02SpawnPalette(3),manifestations:ready.manifestations.map(m=>({...m,...rc.rc02SpawnPalette(3)}))}],home:[],tiles,moves:2,lastAction:"test"
 });
 for(let g=1;g<=5;g++){
  for(const n of [g,g+5,g+10]){
   game=fixture(m(n,11,11),m(n,11,11));
   const previous=game;
   const result=move(1,"2,0");assert(result.fusion);
   assert.equal(pawn(1).number,n+5);assert.equal(pawn(2).number,n);
   assert.deepEqual(pawn(2),{...previous.pawns.find(p=>p.seal===2),cellKey:""});
   assert.deepEqual(game.tiles,previous.tiles);
   assert.equal(pawn(1).manifestations.length,2);
   assert.equal(pawn(2).manifestations.length,1);
  }
  for(const [a,d] of [[m(g),m(g+5)],[m(g),m(g+10)],[m(g),m(g%5+1)]]){
   game=fixture(a,d);
   assert.equal(rc.moveRC02Pawn(game,"1,0","2,0",board),null,
    "Different current numbers cannot fuse");
  }
  for(const n of [g,g+5,g+10]){
   for(const [a,d] of [[m(n),m(n,2,5)],[m(n),m(n,3,4)],[m(n,0,1),m(n,11,11)]]){
    game=fixture(a,d);
    assert(move(1,"2,0").fusion,"Matching number permits fusion regardless of palette");
    assert.equal(pawn(1).number,n+5);
    assert.deepEqual({row:pawn(1).row,col:pawn(1).col},{row:a.row,col:d.col});
    assert.equal(pawn(2).number,n);
    assert.deepEqual({row:pawn(2).row,col:pawn(2).col},{row:d.row,col:d.col});
    assert.deepEqual(pawn(2).manifestations,[d]);
   }
  }
 }
 // Every one of the 144 color pairs is constructible by the fusion
 // operator on diagonal inputs. This is a local rule test, not a proof
 // that all pairs can be obtained in one actual game.
 const offspringPalettes=new Set();
 for(let row=0;row<12;row++)for(let col=0;col<12;col++){
  game=fixture(m(2,row,row),m(2,col,col));
  assert(move(1,"2,0").fusion);
  assert.equal(pawn(1).number,7);
  assert.deepEqual({row:pawn(1).row,col:pawn(1).col},{row,col});
  offspringPalettes.add(pawn(1).row+":"+pawn(1).col);
 }
 assert.equal(offspringPalettes.size,144);
 // Exact duplicates remain forbidden even when the new palette is mixed.
 game=fixture(m(8,2,11),m(8,2,11),[m(8,2,11),m(13,2,11)],[m(8,2,11),m(3,3,11)]);
 move(1,"2,0");assert.equal(pawn(1).manifestations.length,2);
 assert.deepEqual(pawn(2).manifestations,[m(8,2,11),m(3,3,11)],"Home table unchanged");
 assert.equal(pawn(2).number,8);assert.equal(pawn(2).row,2);assert.equal(pawn(2).col,11);
 assert.deepEqual(rc.rc02NextPalette(m(1,11,11)),{row:0,col:0});
 game=fixture(m(1),m(2),[m(1)],[m(2)],[{...m(1,2,5),cellKey:"1,-1"}]);
 move(1,"1,-1");assert.deepEqual(pawn(1).manifestations,[m(1,2,5),m(1)]);
 assert.equal(pawn(1).col,5);
 move(1,"0,-1");assert.deepEqual(pawn(1).manifestations,[m(1)]);
 assert.equal(pawn(1).col,4);
 // Non-numeric acquisition order and same-number/different-palette entries.
 game=fixture(m(3),m(2),[m(3),m(9),m(1)],[m(2)],[{...m(7,4,5),cellKey:"1,-1"}]);
 move(1,"1,-1");assert.deepEqual(forms(1),[7,3,9,1]);
 move(1,"0,-1");assert.deepEqual(forms(1),[3,9,1]);
 move(1,"-1,0");assert.deepEqual(forms(1),[9,1]);
 assert.equal(pawn(1).number,9);
 // Re-acquiring an existing triple promotes it, preserving the unique set.
 game=fixture(m(3),m(2),[m(3),m(9),m(1)],[m(2)],[{...m(1),cellKey:"1,-1"}]);
 move(1,"1,-1");assert.deepEqual(forms(1),[1,3,9]);
 move(1,"0,-1");assert.deepEqual(forms(1),[3,9]);
 const projection=rc.rc02PersonalPeriods([m(7),m(1),m(7,1,2),m(5),m(3)]);
 assert.deepEqual(projection,[
  {period:1,groups:[[1],[],[4],[],[3]],filled:3},
  {period:2,groups:[[],[0,2],[],[],[]],filled:1}
 ]);
 assert.equal(rc.rc02PersonalPeriods([1,2,3,4,5].map(n=>m(n)))[0].filled,5);
 assert(!rc.validateRC02Game(fixture(m(1),m(2),[m(3),m(1)],[m(2)]),board));
 const invalid=fixture(m(1),m(2),[m(1),m(1)],[m(2)]);
 assert(!rc.validateRC02Game(invalid,board));
 // Bounded exhaustive search of all legal moves for ALL living identities.
 const identity=g=>JSON.stringify([g.pawns.map(p=>[p.seal,p.cellKey,p.number,p.row,p.col,p.manifestations]),
  g.home.slice().sort((a,b)=>a.seal-b.seal),g.tiles.slice().sort((a,b)=>a.cellKey.localeCompare(b.cellKey))]);
 let frontier=[rc.initialRC02Game(),rc.initialRC02Game(true)],seen=new Set(frontier.map(identity)),checked=0,fusions=0;
 for(let depth=0;depth<4;depth++){
  const following=[];
  for(const g of frontier)for(const p of g.pawns){
   const source=board.cells.find(c=>c.key===p.cellKey);
   for(const c of board.cells){
    const d=rc.rc02PawnAt(g,c.key),tile=rc.rc02TileAt(g,c.key);
    const a=rc.assessRC02Move(g,source.key,c.key,board);
    if(old.rcRing(source.q-c.q,source.r-c.r)!==1||c.nucleus||(source.nucleus&&d)||
     (d&&p.number!==d.number)||
     (!d&&!tile&&p.manifestations.length===1))assert(!a.allowed);
    if(!a.allowed)continue;
    checked++;
    assert(rc.validateRC02Game(a.next,board));
    const moved=a.next.pawns.find(q=>q.seal===p.seal);
    assert.equal(moved.cellKey,c.key);
    assert.equal(rc.rc02ManifestationKey(moved),rc.rc02ManifestationKey(moved.manifestations[0]));
    if(a.fusion){
     fusions++;assert(d);
     const defended=a.next.home.find(q=>q.seal===d.seal);
     assert.equal(defended.cellKey,"");
     assert(!rc.rc02PawnAt(a.next,source.key));
     assert(!a.next.pawns.some(q=>q.seal===d.seal));
     assert.equal(p.number,d.number);
     assert.equal(moved.number,p.number+5);
     assert.deepEqual(defended,{...d,cellKey:""});
     assert.deepEqual(a.next.tiles,g.tiles);
     assert.equal(moved.row,p.row);assert.equal(moved.col,d.col);
     assert.deepEqual(moved.manifestations.slice(1),p.manifestations.filter(n=>rc.rc02ManifestationKey(n)!==rc.rc02ManifestationKey(moved)));
     for(const m of p.manifestations)assert(moved.manifestations.some(n=>rc.rc02ManifestationKey(n)===rc.rc02ManifestationKey(m)));
     for(const m of d.manifestations)assert(defended.manifestations.some(n=>rc.rc02ManifestationKey(n)===rc.rc02ManifestationKey(m)));
    }else if(a.recovered){
     assert.equal(moved.number,a.recovered.number);assert.equal(a.deposited,null);
     const already=p.manifestations.some(n=>rc.rc02ManifestationKey(n)===rc.rc02ManifestationKey(a.recovered));
     assert.equal(moved.manifestations.length,p.manifestations.length+(already?0:1));
     assert.equal(rc.rc02TileAt(a.next,c.key),undefined);
     const {cellKey,...recovered}=a.recovered;
     assert.deepEqual(moved.manifestations,[recovered,...p.manifestations.filter(n=>rc.rc02ManifestationKey(n)!==rc.rc02ManifestationKey(recovered))]);
    }else{
     assert.equal(a.deposited.cellKey,c.key);assert.equal(a.deposited.number,p.number);
     assert.equal(moved.manifestations.length,p.manifestations.length-1);
     assert.deepEqual(moved.manifestations,p.manifestations.slice(1));
     assert(moved.manifestations.length>=1);
    }
    for(const q of g.pawns)if(q.seal!==p.seal&&(!a.fusion||q.seal!==d.seal))
     assert.deepEqual(a.next.pawns.find(x=>x.seal===q.seal),q);
    const total=g.pawns.length+g.home.length;
    const spawn=source.nucleus&&total<72?1:0;
    assert.equal(a.next.pawns.length,g.pawns.length+spawn-(a.fusion?1:0));
    assert.equal(a.next.home.length,g.home.length+(a.fusion?1:0));
    for(const h of g.home)assert.deepEqual(a.next.home.find(q=>q.seal===h.seal),h);
    if(spawn){
     const newPawn=rc.rc02PawnAt(a.next,"0,0");
     assert.equal(newPawn.seal,total+1);
     assert.deepEqual({row:newPawn.row,col:newPawn.col},rc.rc02SpawnPalette(total+1));
    }
    assert.deepEqual(rc.rc02TileAt(a.next,source.key),rc.rc02TileAt(g,source.key));
    const id=identity(a.next);if(!seen.has(id)){seen.add(id);following.push(a.next);}
   }
  }
  frontier=following;
 }
 assert(fusions>0);
 console.log("Fusion transitions verified:",fusions);
 const app=await readFile("src/App.tsx","utf8");
 const ui=await readFile("src/experiments/MindeleevRC02.tsx","utf8");
 const scene=await readFile("src/experiments/RC02ThreeBoard.tsx","utf8");
 assert(app.includes('"mindeleev-rc01") return <MindeleevRC01 />')&&
  app.includes('"mindeleev-rc02") return <MindeleevRC02 />'));
 assert(ui.includes("RELEASE CANDIDATE 02")&&ui.includes("Personal Mindeleev Table")&&
  ui.includes("Cell inspector")&&ui.includes("RC01ThreeInspector")&&
  ui.includes("Manifestation tile")&&ui.includes("Empty cell")&&ui.includes("rc02-manifestation-gradient"));
 // Inspect actual occupants independently of the temporary geometry preview.
 assert(ui.includes('manifestation={selectedPawn}')&&ui.includes('manifestation={tile}')&&
  ui.includes('pawnIdentity(selectedPawn)')&&ui.includes('Actual current Polytron manifestation')&&
  ui.includes('Deposited tile manifestation')&&ui.includes('onPointerEnter=')&&
  ui.includes('onPointerLeave=')&&ui.includes('onFocus=')&&ui.includes('onBlur=')&&
  ui.includes('const transientIndex=hoverIndex??focusIndex')&&
  ui.includes('Preview never changes the game')&&ui.includes('rc02-preview-dock')&&ui.includes('Home roster')&&ui.includes('game.home.map'));
 assert(ui.includes('{selectedPawn&&<strong>Polytron: #{selectedPawn.seal} - {pawnName(selectedPawn)}, N: {selectedPawn.number}</strong>}')&&
  ui.includes('{tile&&<strong>Tile: N: {tile.number}</strong>}')&&
  ui.includes('{!selectedPawn&&!tile&&<strong>Empty cell</strong>}'));
 assert(ui.includes("fusion: same current number")&&ui.includes("regardless of palette")&&
  ui.includes("12 diagonal palettes")&&ui.includes("its own primary and the defender's secondary")&&ui.includes("defender returns to Home unchanged"));
 const css=await readFile("src/experiments/MindeleevRC02.css","utf8");
 assert(ui.includes("Stack · LIFO")&&ui.includes("Periodic table")&&ui.includes("rc02PersonalPeriods")&&ui.includes("rc02-missing"));
 assert(css.includes("position:sticky;top:0")&&css.includes("min-height:62px"));
 assert(scene.includes("RC01RapierFlight.create")&&scene.includes("rcDragAim")&&
  scene.includes("world.aim(aim")&&scene.includes("model.root.scale.z=.06")&&scene.includes("board.size*.72")&&scene.includes("actors=new Map")&&
  scene.includes("onPointerCancel")&&scene.includes("assessRC02Move")&&!scene.includes("swapRef")&&scene.includes("if(frame.victim)world.pose(frame.victim)")&&scene.includes("attacker,victim,victimRotation,others")&&scene.includes("model.root.rotation.z=rc02TileAngle(cell)")&&
  scene.includes("world.idle(dt)")&&scene.includes("a.model.spin.rotation.set")&&scene.includes("prefers-reduced-motion"));
 console.log("PASS RC02:",seen.size,"reachable states,",checked,
  "legal transitions; unique palette-aware LIFO stacks, neutral harvesting, same-number fusion across palettes, unchanged defender at Home, diagonal source replenishment, primary-secondary recombination and last-form protection.");
}finally{await rm(dir,{recursive:true,force:true});}

// Research only: measure the real Conway meshes without changing the codec.
await import("./explore-conway-order.mjs");
