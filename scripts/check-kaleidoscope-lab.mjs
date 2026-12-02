import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const root=await mkdtemp(join(process.cwd(),".kaleidoscope-check-"));
try{
 const outfile=join(root,"generator.mjs");
 await build({
  entryPoints:["src/polytron/kaleidoscopeGenerator.ts"],
  outfile,bundle:true,format:"esm",platform:"node",packages:"external",
  tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const k=await import(pathToFileURL(outfile).href);
 const viewportFile=join(root,"webgl-viewport.mjs");
 await build({
  entryPoints:["src/polytron/sharedWebglViewport.ts"],
  outfile:viewportFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const screen=await import(pathToFileURL(viewportFile).href);
 const rect=(left,top,width,height)=>({
  left,top,width,height,right:left+width,bottom:top+height
 });
 // Regression: CSS 100vh can be taller than innerHeight on mobile Safari.
 // WebGL geometry MUST use the CSS canvas bounding box, not innerHeight.
 const canvas=rect(0,0,390,900);
 const tile=rect(130,320,64,64);
 assert.deepEqual(screen.canvasWebglSize(canvas),
  {width:390,height:900});
 const cellRegion=screen.webglRegionForCell(canvas,tile);
 assert.deepEqual(cellRegion,{
  viewport:{x:130,y:516,width:64,height:64},
  scissor:{x:130,y:516,width:64,height:64}
 });
 // Browser toolbar relocation moves both DOM boxes in the same coordinate
 // space: this must not displace any Polytron against its SVG hex.
 assert.deepEqual(screen.webglRegionForCell(
  rect(0,85,390,900),rect(130,405,64,64)
 ),cellRegion,"Shared mobile viewport offsets must cancel out");
 // Scrolling only the content must move the full viewport naturally.
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(130,200,64,64)
 ),{
  viewport:{x:130,y:636,width:64,height:64},
  scissor:{x:130,y:636,width:64,height:64}
 });
 // The scissor clips at screen edges but the projection viewport keeps the
 // full tile dimensions: otherwise cells stretch while entering the screen.
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(130,-30,64,64)
 ),{
  viewport:{x:130,y:866,width:64,height:64},
  scissor:{x:130,y:866,width:64,height:34}
 });
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(130,878,64,64)
 ),{
  viewport:{x:130,y:-42,width:64,height:64},
  scissor:{x:130,y:0,width:64,height:22}
 });
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(-22,320,64,64)
 ),{
  viewport:{x:-22,y:516,width:64,height:64},
  scissor:{x:0,y:516,width:42,height:64}
 });
 assert.equal(screen.webglRegionForCell(canvas,rect(130,-80,64,64)),null);
 assert.equal(screen.webglRegionForCell(canvas,rect(130,950,64,64)),null);
 // Different mobile bar states may resize 100vh. The coordinates must
 // reproject from the newly measured canvas bounds on *every* frame.
 assert.equal(screen.webglRegionForCell(
  rect(0,0,390,830),rect(130,320,64,64)
 ).viewport.y,446);
 const labels=[7,19,37,61,91];
 for(let radius=1;radius<=5;radius++){
  assert.equal(k.kaleidoCellCount(radius),labels[radius-1]);
  const cells=k.kaleidoPoints(radius);
  assert.equal(cells.length,labels[radius-1]);
  assert.equal(new Set(cells.map(c=>c.key)).size,cells.length);
  assert(cells.every(c=>c.ring<=radius));
  assert.equal(cells.filter(c=>c.ring===radius).length,6*radius);
 }
 for(const bad of [-1,0,1.5,6,NaN,Infinity])
  assert.throws(()=>k.kaleidoCellCount(bad));
 const vector={q:3,r:-1};
 let rotated=vector;
 for(let n=0;n<6;n++)rotated=k.kaleidoRotate60(rotated);
 assert.deepEqual(rotated,vector);
 assert.deepEqual(k.kaleidoReflect(k.kaleidoReflect(vector)),vector);
 for(const family of k.KALEIDOSCOPE_FAMILIES){
  for(const symmetry of k.KALEIDOSCOPE_SYMMETRIES){
   for(let radius=1;radius<=5;radius++){
    const params={radius,family,symmetry,seed:137,generation:0};
    let layout=k.generateKaleidoscope(params);
    assert.deepEqual(layout,k.generateKaleidoscope(params),
     "A seed must deterministically generate one layout");
    assert.equal(layout.cells.length,k.kaleidoCellCount(radius));
    assert(layout.tiles.length>0);
    assert(layout.tiles.length<=layout.cells.length-1);
    assert.equal(layout.params.radius,radius);
    for(const tile of layout.tiles)assert.equal(tile.dna.length>0,true);
    for(let generation=1;generation<=4;generation++){
     const next=k.generateKaleidoscope({...params,generation},layout);
     assert.equal(next.params.generation,generation);
     assert.equal(next.params.radius,radius);
     const before=layout.tiles.map(t=>t.key+"="+t.number+"="+t.paletteRow).join("|");
     const after=next.tiles.map(t=>t.key+"="+t.number+"="+t.paletteRow).join("|");
     assert.notEqual(after,before,
      "Evolve must visually change even smallest fully symmetric radius");
     layout=next;
    }
    const occupied=new Map(layout.tiles.map(t=>[t.key,t]));
    assert.equal(occupied.size,layout.tiles.length);
    const available=new Map(layout.cells.map(c=>[c.key,c]));
    const shifts=symmetry==="C2"?[0,3]:
     symmetry==="C3"?[0,2,4]:[0,1,2,3,4,5];
    const reflected=symmetry==="D6"?[false,true]:[false];
    for(const tile of layout.tiles){
     assert(tile.ring<=radius);
     assert.equal(tile.ring,Math.max(Math.abs(tile.q),Math.abs(tile.r),Math.abs(-tile.q-tile.r)));
     for(const reflection of reflected)for(const rotation of shifts){
      const target=k.kaleidoTransform(tile,rotation,reflection);
      const matching=occupied.get(target.q+","+target.r);
      assert(matching,"Symmetric partner is missing");
      assert.equal(matching.number,tile.number,"Group orbit cannot change DNA");
      assert.equal(matching.paletteRow,tile.paletteRow);
      assert.equal(matching.paletteCol,tile.paletteCol);
      assert.equal(matching.orbit,tile.orbit);
     }
    }
    const valid=new Set(layout.cells.map(c=>c.key));
    for(const edge of layout.edges){
     assert(valid.has(edge.from)&&valid.has(edge.to));
     assert(occupied.has(edge.from)||edge.from==="0,0");
     assert(occupied.has(edge.to)||edge.to==="0,0");
    }
    const energy=layout.tiles.reduce((sum,t)=>sum+
     (2+Math.floor((t.number-1)/5)+((t.number-1)%5)),0);
    assert.equal(layout.totalIntrinsicEnergy,energy);
    assert.equal(layout.usedManifestations,
     new Set(layout.tiles.map(t=>t.number)).size);
   }
  }
 }

 // Atomic evolution is a distinct, optional operator graph; never rewrite
 // the original generator (which still passes all the legacy tests above).
 const atomicFile=join(root,"atomic-evolution.mjs");
 await build({
  entryPoints:["src/polytron/kaleidoscopeMutations.ts"],
  outfile:atomicFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const atomic=await import(pathToFileURL(atomicFile).href);
 assert.deepEqual(atomic.KALEIDO_ATOMIC_KINDS,[
  "palette","period","group","orbit","radius","symmetry","grammar"
 ]);
 const norm=layout=>layout.tiles.map(t=>[t.key,t.number,t.paletteRow,
  t.paletteCol,t.angle,t.mirrored]).sort((a,b)=>a[0].localeCompare(b[0]));
 const verifyAtomic=(before,result)=>{
  const after=result.layout;
  assert.equal(after.params.seed,before.params.seed);
  assert.equal(after.params.generation,before.params.generation+1);
  assert.equal(result.mutation.generation,after.params.generation);
  assert.equal(result.mutation.distance,1);
  assert.equal(atomic.kaleidoAtomicEditDistance(before,after),1);
  assert.deepEqual(atomic.describeKaleidoAtomicDifference(before,after),{
   kind:result.mutation.kind,affectedTiles:result.mutation.affectedTiles
  });
  assert.equal(result.mutation.fromSignature,atomic.kaleidoStateSignature(before));
  assert.equal(result.mutation.toSignature,atomic.kaleidoStateSignature(after));
  assert.notEqual(result.mutation.fromSignature,result.mutation.toSignature);
  assert(after.tiles.length>0&&after.tiles.length<=after.cells.length-1);
  assert.equal(new Set(after.tiles.map(t=>t.key)).size,after.tiles.length);
  assert.equal(after.symmetryOrbits,
   k.kaleidoOrbits(after.cells,after.params.symmetry).filter(o=>o.ring>0).length);
  assert.equal(after.usedManifestations,
   new Set(after.tiles.map(t=>t.number)).size);
  assert.equal(after.totalIntrinsicEnergy,after.tiles.reduce(
   (sum,t)=>sum+2+Math.floor((t.number-1)/5)+(t.number-1)%5,0));
  const map=new Map(after.tiles.map(t=>[t.key,t]));
  const shifts=after.params.symmetry==="C2"?[0,3]:
   after.params.symmetry==="C3"?[0,2,4]:[0,1,2,3,4,5];
  for(const tile of after.tiles)
   for(const reflection of (after.params.symmetry==="D6"?[false,true]:[false]))
    for(const rotation of shifts){
     const x=k.kaleidoTransform(tile,rotation,reflection);
     const target=map.get(x.q+","+x.r);
     assert(target,"Atomic mutation must preserve all orbit partners");
     assert.equal(target.number,tile.number);
     assert.equal(target.paletteRow,tile.paletteRow);
     assert.equal(target.paletteCol,tile.paletteCol);
     assert.equal(target.orbit,tile.orbit);
    }
  for(const edge of after.edges)
   assert((edge.from==="0,0"||map.has(edge.from))&&
    (edge.to==="0,0"||map.has(edge.to)),
    "Every inherited graph edge remains attached to a valid tile");
 };
 const initial=k.generateKaleidoscope({
  radius:3,family:"metatron",symmetry:"D6",seed:137,generation:0
 });
 assert.equal(atomic.kaleidoAtomicEditDistance(initial,initial),0);
 const commands=atomic.kaleidoAtomicCandidates(initial);
 assert.deepEqual(new Set(commands.map(c=>c.kind)),
  new Set(atomic.KALEIDO_ATOMIC_KINDS),
  "A genuine artwork should offer all seven atomic mutations");
 for(const kind of atomic.KALEIDO_ATOMIC_KINDS){
  const cmd=commands.find(c=>c.kind===kind);
  const result=atomic.applyKaleidoAtomicMutation(initial,cmd);
  verifyAtomic(initial,result);
  if(kind==="grammar"||kind==="symmetry"){
   assert.deepEqual(norm(initial),norm(result.layout),
    "Switching grammar or symmetry changes only future constraints");
   assert.deepEqual(initial.edges,result.layout.edges,
    "Heritage graph must not be redrawn");
   assert.equal(result.layout.visualFamily,initial.params.family);
  }
  if(kind==="radius"){
   assert.deepEqual(norm(initial),norm(result.layout),
    "A larger empty annulus must preserve every existing tile");
  }
  if(kind==="palette"){
   assert.deepEqual(initial.tiles.map(t=>t.number),
    result.layout.tiles.map(t=>t.number),
    "Color shifts must not mutate DNA");
  }
  if(kind==="group"||kind==="period"){
   assert.deepEqual(initial.tiles.map(t=>t.key+","+t.paletteRow+","+t.paletteCol),
    result.layout.tiles.map(t=>t.key+","+t.paletteRow+","+t.paletteCol),
    "DNA shifts must not mutate positions or colors");
  }
 }
 // The Periodic Table counts REAL geometry-driven colours, not the
 // number of swatches in a two-ended palette. The canonical cube #2 has
 // one face class; the cuboctahedron #12 (ambo cube) has two.
 const usageFile=join(root,"chromatica-color-usage.mjs");
 await build({
  entryPoints:["src/polytron/polytronChromaticaUsage.ts"],
  outfile:usageFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const chromatica=await import(pathToFileURL(usageFile).href);
 assert.equal(chromatica.polytronChromaticaColorCount(2),1,
  "A cube has one visible face colour in the Periodic Table");
 assert.equal(chromatica.polytronChromaticaColorCount(12),2,
  "An ambo cube has two geometric face-colour classes");
 assert.equal(chromatica.polytronDestinationPaletteVisible(2),false);
 assert.equal(chromatica.polytronDestinationPaletteVisible(12),true);
 assert.equal(chromatica.polytronChromaticaColorCount(2),1,
  "Repeated lookups must preserve the cached face count");
 // Exactly the same validator is used in generator and Resonance modes.
 const asOneColor=k.kaleidoRebuildLayout(initial.params,
  initial.tiles.map(t=>({...t,number:2,paletteRow:4,paletteCol:4})),{
   edges:initial.edges,visualFamily:initial.visualFamily
  });
 const monoCommands=atomic.kaleidoAtomicCandidates(asOneColor);
 assert(!monoCommands.some(c=>c.kind==="palette"&&c.axis==="destination"),
  "Strict generator MUST NOT propose invisible destination edits for #2");
 assert(monoCommands.some(c=>c.kind==="palette"&&c.axis==="source"),
  "Changing the SOURCE endpoint remains visible for a monochrome Polytron");
 const illegalDestination=k.kaleidoRebuildLayout({
  ...asOneColor.params,generation:asOneColor.params.generation+1
 },asOneColor.tiles.map(t=>({...t,paletteCol:5})),{
  edges:asOneColor.edges,visualFamily:asOneColor.visualFamily
 });
 assert.equal(atomic.describeKaleidoAtomicDifference(
  asOneColor,illegalDestination),null,
  "An invisible destination-only metadata shift is NOT one atomic edit");
 assert.equal(atomic.kaleidoAtomicEditDistance(
  asOneColor,illegalDestination),null);
 assert.throws(()=>atomic.applyKaleidoAtomicMutation(asOneColor,{
  kind:"palette",row:4,col:4,number:2,axis:"destination",delta:1
 }),/unavailable/);
 const visibleSource=monoCommands.find(c=>
  c.kind==="palette"&&c.axis==="source"&&c.delta===1);
 assert(visibleSource);
 verifyAtomic(asOneColor,atomic.applyKaleidoAtomicMutation(
  asOneColor,visibleSource));
 const asTwoColors=k.kaleidoRebuildLayout(initial.params,
  asOneColor.tiles.map(t=>({...t,number:12})),{
   edges:initial.edges,visualFamily:initial.visualFamily
  });
 const visibleDestination=atomic.kaleidoAtomicCandidates(asTwoColors).find(c=>
  c.kind==="palette"&&c.axis==="destination"&&c.delta===1);
 assert(visibleDestination,
  "Destination palette edits must remain available for multi-colour #12");
 verifyAtomic(asTwoColors,atomic.applyKaleidoAtomicMutation(
  asTwoColors,visibleDestination));

 // Earlier equivalents from the Periodic Table: aC (#12) and aO
 // (#13) are two Conway recipes for the SAME cuboctahedron. Likewise T
 // (#1) and dT (#6) are geometrically identical across adjacent periods.
 const equivalenceFile=join(root,"geometric-visibility.mjs");
 await build({
  entryPoints:["src/polytron/polytronGeometricVisibility.ts"],
  outfile:equivalenceFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const geometric=await import(pathToFileURL(equivalenceFile).href);
 assert.equal(geometric.polytronGeometricallyEquivalent(12,13),true);
 assert.equal(geometric.polytronGeometricallyEquivalent(13,12),true);
 assert.equal(geometric.polytronGeometricallyEquivalent(1,6),true);
 assert.equal(geometric.polytronGeometricallyEquivalent(6,1),true);
 assert.equal(geometric.polytronGeometricallyEquivalent(1,2),false);
 assert.equal(geometric.polytronNumberChangeVisible(12,13),false);
 assert.equal(geometric.polytronNumberChangeVisible(13,12),false);
 assert.equal(geometric.polytronNumberChangeVisible(1,6),false);
 assert.equal(geometric.polytronNumberChangeVisible(1,2),true);
 const allNumbers=(number)=>k.kaleidoRebuildLayout(
  initial.params,initial.tiles.map(t=>({...t,number})),{
   edges:initial.edges,visualFamily:initial.visualFamily
  });
 for(const [number,delta] of [[12,1],[13,-1]]){
  const before=allNumbers(number),to=number+delta;
  assert(!atomic.kaleidoAtomicCandidates(before).some(c=>
   c.kind==="group"&&c.number===number&&c.delta===delta),
   "A group evolution #"+number+" -> #"+to+
   " must not be proposed for earlier-equivalent geometry");
  assert.throws(()=>atomic.applyKaleidoAtomicMutation(before,{
   kind:"group",number,delta
  }),/unavailable/);
  const illegal=k.kaleidoRebuildLayout({...before.params,generation:1},
   before.tiles.map(t=>({...t,number:to})),{
    edges:before.edges,visualFamily:before.visualFamily
   });
  assert.equal(atomic.describeKaleidoAtomicDifference(before,illegal),null,
   "A number-only change to identical geometry must not be a visible edit");
  assert.equal(atomic.kaleidoAtomicEditDistance(before,illegal),null);
 }
 for(const [number,delta] of [[1,1],[6,-1]]){
  const before=allNumbers(number);
  assert(!atomic.kaleidoAtomicCandidates(before).some(c=>
   c.kind==="period"&&c.number===number&&c.delta===delta),
   "An earlier-equivalent period edit must also be invisible");
 }
 const different=allNumbers(12);
 const visibleGroup=atomic.kaleidoAtomicCandidates(different).find(c=>
  c.kind==="group"&&c.number===12&&c.delta===-1);
 assert(visibleGroup,"#12 -> #11 must still be a legal visible group edit");
 verifyAtomic(different,atomic.applyKaleidoAtomicMutation(
  different,visibleGroup));

 // Reversibility: no merging of palette/number classes is permitted.
 for(const cmd of commands.filter(c=>
  c.kind==="palette"||c.kind==="group"||c.kind==="period")){
  const after=atomic.applyKaleidoAtomicMutation(initial,cmd).layout;
  const back=atomic.kaleidoAtomicCandidates(after).find(reverse=>
   reverse.kind===cmd.kind&&reverse.delta===-cmd.delta&&
   (cmd.kind==="palette"?
    reverse.axis===cmd.axis&&reverse.number===cmd.number&&
    reverse.row===cmd.row+(cmd.axis==="source"?cmd.delta:0)&&
    reverse.col===cmd.col+(cmd.axis==="destination"?cmd.delta:0):
    reverse.number===cmd.number+
     cmd.delta*(cmd.kind==="period"?5:1)));
  assert(back,"Every attribute mutation must have a one-edit inverse");
  const restored=atomic.applyKaleidoAtomicMutation(after,back).layout;
  assert.deepEqual(norm(restored),norm(initial));
 }
 // A symmetry constraint may weaken without visual change, then be
 // strengthened back only if the existing composition remains compatible.
 const fromD6=atomic.applyKaleidoAtomicMutation(initial,
  {kind:"symmetry",to:"C6"}).layout;
 assert(atomic.kaleidoAtomicCandidates(fromD6).some(c=>
  c.kind==="symmetry"&&c.to==="D6"));
 const fromC6=atomic.applyKaleidoAtomicMutation(fromD6,
  {kind:"symmetry",to:"C3"}).layout;
 assert(atomic.kaleidoAtomicCandidates(fromC6).some(c=>
  c.kind==="symmetry"&&c.to==="C6"));
 assert(!atomic.kaleidoAdjacentSymmetries("C3").includes("C2"));
 // Radius shrinking is atomic ONLY if every tile and player Pawn on the
 // disappearing annulus is absent; the existing composition must remain.
 let shrinkable=k.generateKaleidoscope({
  radius:4,family:"crystal",symmetry:"C3",seed:21,generation:0
 });
 let safety=0;
 while(shrinkable.tiles.some(t=>t.ring===4)){
  assert(safety++<80,"Outer annulus should be removable by a finite sequence");
  const orbit=k.kaleidoOrbits(shrinkable.cells,shrinkable.params.symmetry)
   .find(o=>o.ring===4&&o.cells.some(c=>
    shrinkable.tiles.some(t=>t.key===c.key)));
  const next=atomic.applyKaleidoAtomicMutation(shrinkable,{
   kind:"orbit",orbitId:orbit.id,action:"remove"
  });
  verifyAtomic(shrinkable,next);shrinkable=next.layout;
 }
 const outCell=shrinkable.cells.find(c=>c.ring===4).key;
 assert(atomic.kaleidoAtomicCandidates(shrinkable).some(c=>
  c.kind==="radius"&&c.delta===-1));
 assert(!atomic.kaleidoAtomicCandidates(shrinkable,[outCell]).some(c=>
  c.kind==="radius"&&c.delta===-1),
  "Never delete a live player's cell during radius shrink");
 assert.throws(()=>atomic.applyKaleidoAtomicMutation(
  shrinkable,{kind:"radius",delta:-1},[outCell]),/unavailable/);
 const smaller=atomic.applyKaleidoAtomicMutation(shrinkable,{
  kind:"radius",delta:-1
 }).layout;
 assert.deepEqual(norm(shrinkable),norm(smaller));
 assert.equal(smaller.cells.length,37);
 assert.deepEqual(smaller.edges,shrinkable.edges);
 // Targeted UX regressions: every public Evolve makes a visible change.
 // A radius increase adds a NEW orbit instead of only exposing empty cells.
 const grow=atomic.applyKaleidoPerceptibleMutation(initial,
  {kind:"radius",delta:1});
 verifyAtomic(initial,grow);
 assert.equal(grow.layout.params.radius,4);
 assert.equal(grow.mutation.primitiveEdits,2);
 assert.equal(grow.mutation.visualKind,"orbit");
 assert(grow.mutation.affectedTiles>=2);
 assert.equal(grow.layout.tiles.length,
  initial.tiles.length+grow.mutation.affectedTiles);
 assert(grow.layout.tiles.filter(t=>t.ring===4).length>0);
 assert(initial.tiles.every(old=>{
  const now=grow.layout.tiles.find(t=>t.key===old.key);
  return now&&now.number===old.number&&
   now.paletteRow===old.paletteRow&&now.paletteCol===old.paletteCol;
 }),"Radius growth cannot mutate existing tiles");
 // Grammar and symmetry may change invisibly only when accompanied by
 // one observable symmetric mutation (one macro edit in the expanded graph).
 for(const context of [
  {kind:"grammar",to:"rosette"},
  {kind:"symmetry",to:"C6"}
 ]){
  const next=atomic.applyKaleidoPerceptibleMutation(initial,context);
  verifyAtomic(initial,next);
  assert.equal(next.mutation.primitiveEdits,2);
  assert(next.mutation.visualKind);
  assert.notDeepEqual(norm(initial),norm(next.layout),
   "A context switch must never look identical to the previous artwork");
 }
 // New orbits are visually distinguishable at radius 2 even if every
 // previously placed orbit shares the same palette and Polytronic number.
 const small=k.generateKaleidoscope({
  radius:2,family:"metatron",symmetry:"D6",seed:3,generation:0
 });
 const smallColors=new Set(small.tiles.map(t=>
  t.paletteRow+","+t.paletteCol));
 const addChoices=atomic.kaleidoAtomicCandidates(small).filter(c=>
  c.kind==="orbit"&&c.action==="add");
 if(addChoices.length){
  const newborn=atomic.applyKaleidoPerceptibleMutation(small,
   addChoices[0]);
  verifyAtomic(small,newborn);
  const added=newborn.layout.tiles.filter(t=>
   !small.tiles.some(old=>old.key===t.key));
  assert(added.length>0&&added.every(t=>
   !smallColors.has(t.paletteRow+","+t.paletteCol)),
   "A new radius-2 orbit must not copy an existing palette verbatim");
 }
 // Remove+shrink is now a single visible macro event only if at most one
 // outer orbit is present; protect real player-owned cells in that ring.
 const addOuter=atomic.kaleidoAtomicCandidates(shrinkable).find(c=>
  c.kind==="orbit"&&c.action==="add"&&
  k.kaleidoOrbits(shrinkable.cells,shrinkable.params.symmetry)
   .find(o=>o.id===c.orbitId).ring===4);
 assert(addOuter);
 const withOneOuter=atomic.applyKaleidoAtomicMutation(
  shrinkable,addOuter).layout;
 assert.throws(()=>atomic.applyKaleidoPerceptibleMutation(
  withOneOuter,{kind:"radius",delta:-1},
  [withOneOuter.cells.find(c=>c.ring===4).key]
 ),/unavailable/);
 const visibleShrink=atomic.applyKaleidoPerceptibleMutation(
  withOneOuter,{kind:"radius",delta:-1});
 verifyAtomic(withOneOuter,visibleShrink);
 assert.equal(visibleShrink.layout.params.radius,3);
 assert.equal(visibleShrink.mutation.primitiveEdits,2);
 assert.equal(visibleShrink.mutation.visualKind,"orbit");
 assert.equal(visibleShrink.layout.tiles.length,
  shrinkable.tiles.length);

 // Long deterministic lineages across the complete family/radius/symmetry
 // matrix; every single generation is independently checked to be d=1.
 const seenKinds=new Set();
 for(const family of k.KALEIDOSCOPE_FAMILIES)
  for(const symmetry of k.KALEIDOSCOPE_SYMMETRIES)
   for(const radius of [1,2,3,4,5]){
    const params={family,symmetry,radius,seed:137,generation:0};
    let prior=k.generateKaleidoscope(params);
    let duplicate=k.generateKaleidoscope(params);
    let previousMutation=null;
    for(let i=0;i<32;i++){
     const next=atomic.evolveKaleidoscopeAtomically(prior,{
      previousMutation
     });
     const repeat=atomic.evolveKaleidoscopeAtomically(duplicate,{
      previousMutation
     });
     verifyAtomic(prior,next);
     assert.deepEqual(next,repeat,
      "Seeded one-edit evolution must be exactly reproducible");
     seenKinds.add(next.mutation.kind);
     prior=next.layout;duplicate=repeat.layout;
     previousMutation=next.mutation;
    }
   }
 assert.deepEqual(seenKinds,new Set(atomic.KALEIDO_ATOMIC_KINDS),
  "Long lineages must encounter all seven classes of legal edits");

 // Organic mode: a GUIDING C6 may spawn C3/C2 motifs, temporarily
 // losing global C6 and later spontaneously recomposing it.
 const organicFile=join(root,"organic-evolution.mjs");
 await build({
  entryPoints:["src/polytron/kaleidoscopeOrganic.ts"],
  outfile:organicFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const organic=await import(pathToFileURL(organicFile).href);
 // Quantitative coherence, not just the coarse C1/C2/C3/C6 label:
 // a partial guide orbit has finite debt, completing it repairs the debt.
 const coherenceFile=join(root,"kaleidoscope-coherence.mjs");
 await build({
  entryPoints:["src/polytron/kaleidoscopeCoherence.ts"],
  outfile:coherenceFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const coherence=await import(pathToFileURL(coherenceFile).href);
 assert.equal(coherence.kaleidoGuideCoherence(initial).percent,100);
 const monoTiles=[...asOneColor.tiles];
 assert(coherence.kaleidoSameVisualTile(monoTiles[0],{
  ...monoTiles[0],paletteCol:9}),
  "One-colour faces ignore the unused Chromatica destination");
 assert(coherence.kaleidoSameVisualTile({...monoTiles[0],number:12},
  {...monoTiles[0],number:13}),
  "#12 and #13 share visible geometry (Earlier equivalents)");
 const guidePoints=k.kaleidoPoints(3);
 const fullOrbits=k.kaleidoOrbits(guidePoints,"C6")
  .filter(o=>o.ring>0);
 const guideHalves=k.kaleidoOrbits(guidePoints,"C3")
  .filter(o=>o.ring>0);
 const partialTiles=fullOrbits.slice(0,4).flatMap(full=>{
  const half=guideHalves.find(o=>o.cells.every(p=>
   full.cells.some(c=>c.key===p.key)));
  assert(half);
  return half.cells.map(c=>({
   ...c,orbit:"test:C3",number:2,dna:"C",
   paletteRow:4,paletteCol:4,angle:0,mirrored:false
  }));
 });
 const partialC6=k.kaleidoRebuildLayout({
  radius:3,family:"metatron",symmetry:"C6",seed:137,generation:0
 },partialTiles,{allowPartialOrbits:true});
 const partialC3=k.kaleidoRebuildLayout({
  ...partialC6.params,symmetry:"C3"
 },partialTiles,{allowPartialOrbits:true});
 const highDebt=coherence.kaleidoGuideCoherence(partialC6);
 assert(highDebt.debt>organic.KALEIDO_ORGANIC_COHERENCE_BUDGET);
 assert(highDebt.percent<100);
 const target=fullOrbits.find(full=>full.cells.every(p=>
  !partialTiles.some(t=>t.key===p.key)));
 assert(target);
 const isolatedC2=k.kaleidoOrbits(guidePoints,"C2").find(o=>
  o.ring===target.ring&&o.cells.every(p=>
   target.cells.some(c=>c.key===p.key)));
 assert(isolatedC2);
 const isolatedCommand={kind:"orbit",action:"add",subgroup:"C2",
  orbitId:isolatedC2.id};
 assert(!organic.kaleidoOrganicCandidates(partialC6).some(c=>
  JSON.stringify(c)===JSON.stringify(isolatedCommand)),
  "A lone new C2 in a heavily asymmetric C6 must be rejected");
 assert.throws(()=>organic.applyKaleidoOrganicMutation(
  partialC6,isolatedCommand),/unavailable/);
 const targetGuideChange=organic.kaleidoOrganicCandidates(partialC3)
  .find(c=>c.kind==="symmetry"&&c.to==="C6");
 assert(targetGuideChange,
  "Changing C3 guide to C6 must still be possible through a coherent edit");
 const nextGuide=organic.applyKaleidoOrganicMutation(
  partialC3,targetGuideChange);
 const newDebt=coherence.kaleidoGuideCoherence(nextGuide.layout,"C6");
 assert(newDebt.debt<highDebt.debt-1e-4,
  "C3->C6 must actively repair guide coherence when completing an available C3 motif");
 assert(nextGuide.mutation.detail.includes("coerenza guida"));
 // Organic mode still ALLOWS partial two- or three-tile motifs when
 // the global aesthetic budget can accommodate them.
 const sparse=k.kaleidoRebuildLayout({
  ...partialC6.params
 },fullOrbits[0].cells.map(c=>({
  ...c,orbit:"test:C6",number:2,dna:"C",paletteRow:4,paletteCol:4,
  angle:0,mirrored:false
 })),{allowPartialOrbits:true});
 const permittedC2=organic.kaleidoOrganicCandidates(sparse).find(c=>
  c.kind==="orbit"&&c.action==="add"&&c.subgroup==="C2");
 assert(permittedC2,
  "The organic regime must still allow small C2 births with a low debt");
 const organicC2=organic.applyKaleidoOrganicMutation(sparse,permittedC2);
 assert(organicC2.layout.tiles.length===sparse.tiles.length+2);
 assert(coherence.kaleidoGuideCoherence(organicC2.layout).debt>0,
  "A small asymmetry is allowed rather than enforcing strict C6");
 const touchedOrbit=k.kaleidoOrbits(sparse.cells,permittedC2.subgroup)
  .find(o=>o.id===permittedC2.orbitId);
 assert(touchedOrbit);
 const fullDifference=coherence.kaleidoGuideCoherence(organicC2.layout).debt-
  coherence.kaleidoGuideCoherence(sparse).debt;
 const localDifference=coherence.kaleidoGuideDebtDelta(
  sparse,organicC2.layout,touchedOrbit.cells.map(c=>c.key));
 assert(Math.abs(fullDifference-localDifference)<1e-10,
  "Fast local guide-debt delta must equal the exact full visual audit");

 // Organic candidate selection obeys the SAME Periodic Table colour
 // count and refuses an explicitly requested invisible subgroup change.
 const organicMono=organic.kaleidoOrganicCandidates(asOneColor);
 assert(!organicMono.some(c=>c.kind==="palette"&&c.axis==="destination"),
  "Organic subgroups must not offer invisible destination palette edits");
 const organicVisibleSource=organicMono.find(c=>
  c.kind==="palette"&&c.axis==="source");
 assert(organicVisibleSource);
 const organicSourceResult=organic.applyKaleidoOrganicMutation(
  asOneColor,organicVisibleSource);
 assert(organicSourceResult.layout.tiles.length===asOneColor.tiles.length);
 assert(organicSourceResult.mutation.affectedTiles>0);
 const organicDual=organic.kaleidoOrganicCandidates(asTwoColors);
 assert(organicDual.some(c=>c.kind==="palette"&&c.axis==="destination"),
  "Organic multi-colour subgroups must still offer destination changes");
 assert.throws(()=>organic.applyKaleidoOrganicMutation(asOneColor,{
  kind:"palette",axis:"destination",delta:1,subgroup:"C2",
  orbitId:k.kaleidoOrbits(asOneColor.cells,"C2").find(o=>o.ring>0&&
   o.cells.every(c=>asOneColor.tiles.some(t=>t.key===c.key))).id
 }),/unavailable/);

 // An organic local subgroup has the same obligation: no mutating an
 // equivalent number even if only two or three cells would be affected.
 for(const [number,delta] of [[12,1],[13,-1]]){
  const before=allNumbers(number);
  const commands=organic.kaleidoOrganicCandidates(before);
  assert(!commands.some(c=>c.kind==="group"&&c.delta===delta),
   "Organic Evolve cannot expose the invisible #12/#13 equivalence");
  const orbit=k.kaleidoOrbits(before.cells,"C2").find(o=>o.ring>0&&
   o.cells.every(c=>before.tiles.some(t=>t.key===c.key)));
  assert(orbit);
  assert.throws(()=>organic.applyKaleidoOrganicMutation(before,{
   kind:"group",delta,subgroup:"C2",orbitId:orbit.id
  }),/unavailable/);
 }
 assert(organic.kaleidoOrganicCandidates(allNumbers(12)).some(c=>
  c.kind==="group"&&c.delta===-1),
  "A genuine visible organic group change must remain available");

 assert.deepEqual(organic.kaleidoLocalSubgroups("C6"),["C2","C3","C6"]);
 assert.deepEqual(organic.kaleidoLocalSubgroups("D6"),["C2","C3","C6","D6"]);
 const guide=k.generateKaleidoscope({
  radius:3,family:"metatron",symmetry:"C6",seed:137,generation:0
 });
 assert(organic.kaleidoRespectsSymmetry(guide,"C6"));
 const removable=atomic.kaleidoAtomicCandidates(guide).find(c=>
  c.kind==="orbit"&&c.action==="remove");
 assert(removable,"A guiding C6 artwork should offer a removable orbit");
 const emptyParent=atomic.applyKaleidoAtomicMutation(guide,removable).layout;
 const parent=k.kaleidoOrbits(emptyParent.cells,"C6").find(o=>
  o.id===removable.orbitId);
 assert(parent&&parent.cells.length===6);
 const parentKeys=new Set(parent.cells.map(c=>c.key));
 const thirds=k.kaleidoOrbits(emptyParent.cells,"C3").filter(o=>
  o.cells.every(c=>parentKeys.has(c.key)));
 assert.equal(thirds.length,2);
 const firstC3=organic.applyKaleidoOrganicMutation(emptyParent,{
  kind:"orbit",action:"add",subgroup:"C3",orbitId:thirds[0].id
 });
 assert.equal(firstC3.layout.tiles.length,emptyParent.tiles.length+3);
 assert(!organic.kaleidoRespectsSymmetry(firstC3.layout,"C6"),
  "A genuine C3-only birth MUST break global C6; do not mislabel it");
 assert(["C3","D3"].includes(
  organic.kaleidoEffectiveSymmetry(firstC3.layout)),
  "A threefold motif may also retain a mirror, but not C6");
 const secondC3=organic.applyKaleidoOrganicMutation(firstC3.layout,{
  kind:"orbit",action:"add",subgroup:"C3",orbitId:thirds[1].id
 });
 assert(organic.kaleidoRespectsSymmetry(secondC3.layout,"C6"),
  "Completing the complementary C3 subgroup should restore C6");
 const family6=secondC3.layout.tiles.filter(t=>parentKeys.has(t.key));
 assert(family6.every(t=>t.number===family6[0].number&&
  t.paletteRow===family6[0].paletteRow&&
  t.paletteCol===family6[0].paletteCol),
  "Restoration must also restore palette and Polytron identity");
 const halves=k.kaleidoOrbits(emptyParent.cells,"C2").filter(o=>
  o.cells.every(c=>parentKeys.has(c.key)));
 assert.equal(halves.length,3);
 const pair=organic.applyKaleidoOrganicMutation(emptyParent,{
  kind:"orbit",action:"add",subgroup:"C2",orbitId:halves[0].id
 });
 assert.equal(pair.layout.tiles.length,emptyParent.tiles.length+2);
 assert(organic.kaleidoRespectsSymmetry(pair.layout,"C2"));
 assert(!organic.kaleidoRespectsSymmetry(pair.layout,"C6"));
 // Effective symmetry is a property of the artwork, not just the
 // selected guide. Test a reflection-only pattern (D1) explicitly.
 const mirrorCells=k.kaleidoPoints(2);
 const mirrorA=mirrorCells.find(c=>c.q===2&&c.r===-1);
 const mirrorB=mirrorCells.find(c=>c.q===1&&c.r===1);
 assert(mirrorA&&mirrorB);
 const mirrorTemplate=guide.tiles[0];
 const mirrorLayout=k.kaleidoRebuildLayout({
  radius:2,family:"metatron",symmetry:"C6",seed:137,generation:0
 },[mirrorA,mirrorB].map(c=>({...c,orbit:"mirror-test",
  number:mirrorTemplate.number,dna:mirrorTemplate.dna,
  paletteRow:mirrorTemplate.paletteRow,
  paletteCol:mirrorTemplate.paletteCol,angle:0,mirrored:false})),{
   allowPartialOrbits:true
  });
 assert.equal(organic.kaleidoEffectiveSymmetry(mirrorLayout),"D1",
  "A mirror-symmetric two-tile motif is not necessarily C2 or C3");
 // Local palette edits affect a motif, not every tile of that color (and
 // never rely on the tiles sharing a Polytronic number globally).
 const localColor=organic.kaleidoOrganicCandidates(guide).find(c=>
  c.kind==="palette"&&c.subgroup==="C2");
 assert(localColor);
 const recolored=organic.applyKaleidoOrganicMutation(guide,localColor);
 const edited=recolored.layout.tiles.filter(t=>{
  const prior=guide.tiles.find(x=>x.key===t.key);
  return t.paletteRow!==prior.paletteRow||
   t.paletteCol!==prior.paletteCol;
 });
 assert.equal(edited.length,2,
  "One C2 palette edit changes ONLY the two cells of that local orbit");
 assert(recolored.layout.tiles.every(t=>{
  const prior=guide.tiles.find(x=>x.key===t.key);
  return !prior||prior.number===t.number;
 }));
 // Regression for the reported fringe case: two motifs can have the
 // SAME palette but DIFFERENT Polytronic numbers. Recolor only a C2 subset
 // of the first motif and leave the second motif untouched.
 const inhabited=k.kaleidoOrbits(guide.cells,"C6").filter(o=>
  o.ring>0&&o.cells.every(c=>guide.tiles.some(t=>t.key===c.key)));
 assert(inhabited.length>=2);
 const groupA=new Set(inhabited[0].cells.map(c=>c.key));
 const groupB=new Set(inhabited[1].cells.map(c=>c.key));
 const sameColor=guide.tiles.find(t=>groupA.has(t.key));
 const differentNumber=sameColor.number+5;
 const crafted=k.kaleidoRebuildLayout(guide.params,guide.tiles.map(t=>
  groupB.has(t.key)?{...t,number:differentNumber,
   paletteRow:sameColor.paletteRow,paletteCol:sameColor.paletteCol}:t),{
    edges:guide.edges,visualFamily:guide.visualFamily
   });
 const localA=organic.kaleidoOrganicCandidates(crafted).find(c=>
  c.kind==="palette"&&c.subgroup==="C2"&&
  k.kaleidoOrbits(crafted.cells,"C2").find(o=>o.id===c.orbitId)
   .cells.every(cell=>groupA.has(cell.key)));
 assert(localA);
 const moved=organic.applyKaleidoOrganicMutation(crafted,localA).layout;
 assert(moved.tiles.filter(t=>{
  const before=crafted.tiles.find(old=>old.key===t.key);
  return t.paletteRow!==before.paletteRow||t.paletteCol!==before.paletteCol;
 }).length===2);
 assert(moved.tiles.filter(t=>groupB.has(t.key)).every(t=>
  t.number===differentNumber&&
  t.paletteRow===sameColor.paletteRow&&t.paletteCol===sameColor.paletteCol),
  "A local palette mutation cannot spill over to differently numbered tiles");
 // Organic mode must reject a larger palette edit if its candidate
 // subgroup contains different Polytronic numbers, even with one palette.
 const splitC3=k.kaleidoOrbits(crafted.cells,"C3").filter(o=>
  o.cells.every(c=>groupA.has(c.key)));
 assert.equal(splitC3.length,2);
 const splitNumbers=new Set(splitC3[0].cells.map(c=>c.key));
 const mixedOrganic=k.kaleidoRebuildLayout(
  crafted.params,crafted.tiles.map(t=>groupA.has(t.key)&&
   !splitNumbers.has(t.key)?{
    ...t,number:sameColor.number+5,paletteRow:sameColor.paletteRow,
    paletteCol:sameColor.paletteCol}:t),{
   edges:crafted.edges,visualFamily:crafted.visualFamily,
   allowPartialOrbits:true
  });
 const organicOptions=organic.kaleidoOrganicCandidates(mixedOrganic);
 assert(!organicOptions.some(c=>c.kind==="palette"&&
  c.subgroup==="C6"&&c.orbitId===inhabited[0].id),
  "A C6 group of mixed-number tiles cannot change palette atomically");
 const partialPalette=organicOptions.find(c=>c.kind==="palette"&&
  c.subgroup==="C3"&&c.orbitId===splitC3[0].id);
 assert(partialPalette,
  "The homogeneous C3 subgroup should remain independently mutable");
 const localOnly=organic.applyKaleidoOrganicMutation(
  mixedOrganic,partialPalette);
 assert.equal(localOnly.mutation.affectedTiles,3);
 assert(localOnly.layout.tiles.filter(t=>groupA.has(t.key)&&
  !splitNumbers.has(t.key)).every(t=>
  t.number===sameColor.number+5&&
  t.paletteRow===sameColor.paletteRow&&
  t.paletteCol===sameColor.paletteCol),
  "Organic palette edit cannot propagate across Polytronic numbers");
 // Exact reported scenario: six #2 and six #18 tiles all have palette
 // (10,10). One source +1 MUST recolor just the six #2 tiles.
 const exactPaletteReport=k.kaleidoRebuildLayout(
  guide.params,guide.tiles.filter(t=>
   groupA.has(t.key)||groupB.has(t.key)).map(t=>({
    ...t,number:groupA.has(t.key)?2:18,paletteRow:10,paletteCol:10
   })));
 assert.equal(exactPaletteReport.tiles.length,12);
 const reportedCommand=atomic.kaleidoAtomicCandidates(
  exactPaletteReport).find(c=>c.kind==="palette"&&c.number===2&&
  c.row===10&&c.col===10&&c.axis==="source"&&c.delta===1);
 assert(reportedCommand);
 const reportedResult=atomic.applyKaleidoAtomicMutation(
  exactPaletteReport,reportedCommand);
 verifyAtomic(exactPaletteReport,reportedResult);
 assert.equal(reportedResult.mutation.affectedTiles,6);
 assert(reportedResult.layout.tiles.filter(t=>t.number===2).every(t=>
  t.paletteRow===11&&t.paletteCol===10));
 assert(reportedResult.layout.tiles.filter(t=>t.number===18).every(t=>
  t.paletteRow===10&&t.paletteCol===10),
  "Six #18 tiles sharing palette (10,10) must NEVER change with six #2 tiles");
 assert(reportedResult.mutation.label.includes("#2")&&
  reportedResult.mutation.detail.includes("#2"));
 const oldBug=k.kaleidoRebuildLayout({
  ...exactPaletteReport.params,generation:1
 },exactPaletteReport.tiles.map(t=>({...t,paletteRow:11})));
 assert.equal(atomic.describeKaleidoAtomicDifference(
  exactPaletteReport,oldBug),null,
  "Recoloring both #2 and #18 together is NOT an atomic palette edit");
 // Strict atomic regression: shared colors alone NEVER make differently
 // numbered Polytrons one color-edit equivalence class.
 const strictPalette=atomic.kaleidoAtomicCandidates(crafted).find(c=>
  c.kind==="palette"&&c.number===sameColor.number&&
  c.row===sameColor.paletteRow&&c.col===sameColor.paletteCol);
 assert(strictPalette,"A palette class must include the Polytronic number");
 const strictEdited=atomic.applyKaleidoAtomicMutation(
  crafted,strictPalette);
 verifyAtomic(crafted,strictEdited);
 const changedStrict=strictEdited.layout.tiles.filter(t=>{
  const before=crafted.tiles.find(old=>old.key===t.key);
  return t.paletteRow!==before.paletteRow||t.paletteCol!==before.paletteCol;
 });
 const expectedClass=crafted.tiles.filter(t=>
  t.number===strictPalette.number&&
  t.paletteRow===strictPalette.row&&t.paletteCol===strictPalette.col);
 assert.equal(changedStrict.length,expectedClass.length);
 assert(changedStrict.every(t=>t.number===sameColor.number));
 assert(strictEdited.layout.tiles.filter(t=>groupB.has(t.key)).every(t=>
  t.number===differentNumber&&
  t.paletteRow===sameColor.paletteRow&&t.paletteCol===sameColor.paletteCol),
  "Strict atomic palette edit must not recolor a different Polytron number");
 assert(strictEdited.mutation.detail.includes("#"+sameColor.number)&&
  strictEdited.mutation.label.includes("#"+sameColor.number),
  "The edit title and ledger must identify the affected Polytronic number");
 // End-to-end user-facing Evolve regression: even when two numbers
 // share a palette, a whole random incremental Evolve (including macro
 // context + visual operations) must never recolor both number classes.
 let paletteEvolveEvents=0;
 for(let generation=0;generation<80;generation++){
  const before={...crafted,params:{...crafted.params,generation}};
  const result=atomic.evolveKaleidoscopeAtomically(before);
  verifyAtomic(before,result);
  const oldByKey=new Map(before.tiles.map(t=>[t.key,t]));
  const recoloredNumbers=new Set(result.layout.tiles.filter(t=>{
   const old=oldByKey.get(t.key);
   return old&&(old.paletteRow!==t.paletteRow||
    old.paletteCol!==t.paletteCol);
  }).map(t=>oldByKey.get(t.key).number));
  if(recoloredNumbers.size){
   paletteEvolveEvents++;
   assert.equal(recoloredNumbers.size,1,
    "One incremental Evolve cannot change palette on two Polytronic numbers");
   assert(result.mutation.kind==="palette"||
    result.mutation.visualKind==="palette");
  }
 }
 assert(paletteEvolveEvents>=1,
  "Stress samples must actually exercise an incremental palette mutation");
 // A palette destination already occupied by a DIFFERENT number is
 // legal: the inverse remains unambiguous in the (number, palette) graph.
 const anotherNumberOnDestination=k.kaleidoRebuildLayout(
  crafted.params,crafted.tiles.map(t=>groupB.has(t.key)?
   {...t,paletteRow:sameColor.paletteRow+
    (strictPalette.axis==="source"?strictPalette.delta:0),
    paletteCol:sameColor.paletteCol+
    (strictPalette.axis==="destination"?strictPalette.delta:0)}:t),{
   edges:crafted.edges,visualFamily:crafted.visualFamily
  });
 assert(atomic.kaleidoAtomicCandidates(anotherNumberOnDestination).some(c=>
  c.kind==="palette"&&c.number===strictPalette.number&&
  c.row===strictPalette.row&&c.col===strictPalette.col&&
  c.axis===strictPalette.axis&&c.delta===strictPalette.delta),
  "A destination palette used by another Polytronic number must stay legal");
 const legalWithSameDestination=atomic.applyKaleidoAtomicMutation(
  anotherNumberOnDestination,strictPalette);
 verifyAtomic(anotherNumberOnDestination,legalWithSameDestination);
 assert(legalWithSameDestination.layout.tiles.filter(t=>
  groupB.has(t.key)).every(t=>
   t.number===differentNumber&&
   t.paletteRow===sameColor.paletteRow+
    (strictPalette.axis==="source"?strictPalette.delta:0)&&
   t.paletteCol===sameColor.paletteCol+
    (strictPalette.axis==="destination"?strictPalette.delta:0)),
  "Independent number/palette classes must never merge just by color");
 // The former behavior, changing ALL tiles with a matching palette
 // regardless of Polytronic number, is specifically NOT a single edit.
 const mixedRow=sameColor.paletteRow+
  (strictPalette.axis==="source"?strictPalette.delta:0);
 const mixedCol=sameColor.paletteCol+
  (strictPalette.axis==="destination"?strictPalette.delta:0);
 const mergedPalette=k.kaleidoRebuildLayout({
  ...crafted.params,generation:crafted.params.generation+1
 },crafted.tiles.map(t=>
  t.paletteRow===sameColor.paletteRow&&
  t.paletteCol===sameColor.paletteCol?
   {...t,paletteRow:mixedRow,paletteCol:mixedCol}:t
 ),{edges:crafted.edges,visualFamily:crafted.visualFamily});
 assert.equal(atomic.describeKaleidoAtomicDifference(
  crafted,mergedPalette),null,
  "One Evolve cannot change the palettes of two different Polytronic numbers");
 assert.equal(atomic.kaleidoAtomicEditDistance(
  crafted,mergedPalette),null);
 // Reject legacy commands omitting the number: no ambiguous global palette
 // operations should survive through a direct command invocation.
 assert.throws(()=>atomic.applyKaleidoAtomicMutation(
  crafted,(({number,...legacy})=>legacy)(strictPalette)
 ),/unavailable/);
 // Stress invariants: separate rigorous algebra still works (verified
 // above); organic sequences remain deterministic and never lose tiles or
 // graph references, regardless of grammar, guide, radius or seed.
 const organicKinds=new Set();
 const observedSubgroups=new Set();
 for(const family of k.KALEIDOSCOPE_FAMILIES)
  for(const symmetry of k.KALEIDOSCOPE_SYMMETRIES)
   for(const radius of [1,2,3,4,5]){
    let prior=k.generateKaleidoscope({
     radius,family,symmetry,seed:137,generation:0
    });
    let duplicate=prior;
    let previous=null;
    for(let i=0;i<12;i++){
     const next=organic.evolveKaleidoscopeOrganically(prior,previous);
     const again=organic.evolveKaleidoscopeOrganically(duplicate,previous);
     assert.deepEqual(next,again,"Organic evolution must be deterministic");
     const after=next.layout;
     assert.equal(after.params.generation,prior.params.generation+1);
     assert.equal(next.mutation.distance,1);
     assert.notEqual(atomic.kaleidoStateSignature(prior),
      atomic.kaleidoStateSignature(after),"Every Evolve must be perceptible");
     assert(after.tiles.length>0&&after.tiles.length<after.cells.length);
     assert.equal(new Set(after.tiles.map(t=>t.key)).size,after.tiles.length);
     assert.equal(after.usedManifestations,
      new Set(after.tiles.map(t=>t.number)).size);
     const tileKeys=new Set(after.tiles.map(t=>t.key));
     const cellKeys=new Set(after.cells.map(c=>c.key));
     assert(after.tiles.every(t=>cellKeys.has(t.key)&&t.ring>0&&
      t.paletteRow>=0&&t.paletteRow<12&&t.paletteCol>=0&&t.paletteCol<12));
     assert(after.edges.every(e=>
      (e.from==="0,0"||tileKeys.has(e.from))&&
      (e.to==="0,0"||tileKeys.has(e.to))));
     assert.equal(after.totalIntrinsicEnergy,after.tiles.reduce(
      (n,t)=>n+2+Math.floor((t.number-1)/5)+(t.number-1)%5,0));
     organicKinds.add(next.mutation.kind);
     const match=next.mutation.detail.match(/sottogruppo (C2|C3|C6|D6)/);
     assert(match,"Each organic macro-edit must identify its local subgroup");
     observedSubgroups.add(match[1]);
     previous=next.mutation;prior=after;duplicate=after;
    }
   }
 assert(observedSubgroups.has("C2")&&observedSubgroups.has("C3"),
  "Organic lineages must encounter both two- and three-tile subgroup edits");
 assert(organicKinds.has("orbit")&&organicKinds.has("palette"),
  "Organic Evolve must include births/removals and local palette edits");

 const app=await readFile("src/App.tsx","utf8");
 const ui=await readFile("src/experiments/KaleidoscopeLab.tsx","utf8");
 const renderer=await readFile("src/experiments/PolytronPeriodicLab.tsx","utf8");
 const css=await readFile("src/experiments/KaleidoscopeLab.css","utf8");
 const resonanceUi=await readFile("src/experiments/ResonancePlayground.tsx","utf8");
 assert(ui.includes("evolveKaleidoscopeAtomically(old.layout")&&
  ui.includes('return "atomic"')&&
  ui.includes("Riparti dalla stessa origine")&&
  ui.includes('className="kaleido-stage-actions"')&&
  ui.includes('aria-label="Undo ultimo Evolve"')&&
  ui.includes("disabled={undo.length===0}")&&
  ui.includes("const undoEvolve=()=>")&&
  ui.includes("layout:snapshot.layout,history:snapshot.history")&&
  ui.includes("undo:old.undo.slice(0,-1)")&&
  css.includes(".kaleido-stage-actions")&&
  css.includes(".kaleido-undo")&&
  ui.includes("evolutionMode={evolutionMode}")&&
  ui.includes("lastAtomicMutation={scene.history[scene.history.length-1]??null}")&&
  ui.includes("mutationHistory={scene.history}")&&
  ui.includes('data-kaleido-palette-rule="number-palette-v2"')&&
  ui.includes("Coerenza con la simmetria guida")&&
  ui.includes("kaleidoGuideCoherence(layout)")&&
  /^export const KALEIDOSCOPE_LAB_BUILD_VERSION=[1-9]\d*;$/m.test(ui)&&
  (ui.match(/className="kaleido-tab-version"/g)||[]).length===4&&
  css.includes(".kaleido-mode-switch .kaleido-tab-version")&&
  ui.includes('visualFamily==="metatron"')&&
  resonanceUi.includes("const recipeKey=String(layout.params.seed)")&&
  resonanceUi.includes("onEvolve(pawns.map(p=>p.key))")&&
  resonanceUi.includes("onPawnKeysChange(pawns.map(p=>p.key))")&&
  resonanceUi.includes("lastAtomicMutation.label")&&
  css.includes(".kaleido-atomic-panel"),
  "UI must preserve a complete ongoing session and expose atomic lineage");
 assert(renderer.includes("canvas.getBoundingClientRect()")&&
  renderer.includes("canvasWebglSize(canvasRect)")&&
  renderer.includes("webglRegionForCell(canvasRect,rect)")&&
  renderer.includes("renderer.setViewport(x,y,width,height)")&&
  renderer.includes("renderer.setScissor(scissor.x,scissor.y,scissor.width,scissor.height)")&&
  !renderer.includes("window.innerWidth,h=window.innerHeight"),
  "WebGL must align to the measured CSS canvas on scrolling iOS browsers");
 assert(app.includes('experiment") === "kaleidoscope-lab"')&&
  app.includes("<KaleidoscopeLab />"),
  "The standalone experiment must be routable, not called RC02");
 assert(ui.includes("Raggio del caleidoscopio")&&
  ui.includes('type="range"')&&ui.includes('min="1" max="5"')&&
  ui.includes("kaleidoCellCount(radius)")&&
  ui.includes("generateKaleidoscope("),
  "The radius must control generation and not be a zoom-only setting");
 assert(ui.includes('data-view-kind="flat-z"')&&
  ui.includes("data-kaleido-angle")&&
  ui.includes("data-kaleido-mirror")&&
  renderer.includes('cell.dataset.kaleidoAngle')&&
  renderer.includes('cell.dataset.kaleidoMirror')&&
  renderer.includes("data-kaleido-row"),
  "The exact canonical flattened-Z geometry must render per-cell variants");
 assert(ui.includes("Evolve")&&ui.includes("Nuova origine")&&
  css.includes(".kaleido-radius-picker")&&
  css.includes("@media(max-width:530px)"),
  "Evolution and mobile-first radius controls must be visible");
 assert(css.includes("grid-template-columns:minmax(320px,40%) minmax(0,1fr)")&&
  css.includes("column-width:245px;column-count:4;column-gap:12px")&&
  css.includes("break-inside:avoid-column")&&
  css.includes("position:sticky;top:12px"),
  "Desktop labs must show sticky board beside automatically flowing horizontal cards");
 assert(css.includes("@media(max-width:870px)")&&
  css.includes("grid-template-columns:minmax(0,1fr)")&&
  css.includes("column-count:1;column-width:auto"),
  "Narrow touch layouts must remain vertically stacked without horizontal overflow");
 console.log("PASS Kaleidoscope Lab: 7 atomic edits × 4 families × 4 symmetries × 5 radii,"+
  " exact orbit symmetry, deterministic lineage, real flat-Z viewports and UI");
}finally{
 await rm(root,{recursive:true,force:true});
}
