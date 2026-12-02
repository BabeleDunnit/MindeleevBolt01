/**
 * Atomic Kaleidoscope evolution: exactly ONE semantic operation per Evolve.
 *
 * Genesis is still the untouched artistic generator. Unlike the legacy
 * generation-dependent redraw, each mutation inherits the actual complete
 * previous composition. Symmetry acts on occupied sets and tile attributes;
 * tile internal chirality/orientation is inherited, not forcibly redrawn.
 *
 * An atomic edit costs one in the structural edit graph. This is separate
 * from perceptual magnitude (one orbit can contain many symmetric cells).
 */
import {
 KALEIDOSCOPE_FAMILIES,KALEIDOSCOPE_MAX_RADIUS,
 kaleidoOrbits,kaleidoPoints,kaleidoRebuildLayout,
 type KaleidoFamily,type KaleidoLayout,type KaleidoSymmetry,
 type KaleidoTile,type KaleidoOrbit,type KaleidoParams
} from "@/polytron/kaleidoscopeGenerator";
import {rcRing} from "@/polytron/rc01Board";
import {groupOf,periodOf} from "@/polytron/mindeleevLife";
import {dnaFromPolitronNumber} from "@/polytron/politronicNumber";
import {polytronDestinationPaletteVisible} from "@/polytron/polytronChromaticaUsage";
import {polytronNumberChangeVisible} from "@/polytron/polytronGeometricVisibility";

export const KALEIDO_ATOMIC_KINDS=[
 "palette","period","group","orbit","radius","symmetry","grammar"
] as const;
export type KaleidoAtomicKind=(typeof KALEIDO_ATOMIC_KINDS)[number];
export type KaleidoEvolutionMode="artistic"|"atomic";
export type KaleidoAtomicCommand=
 | {kind:"palette";row:number;col:number;number:number;
    axis:"source"|"destination";delta:-1|1}
 | {kind:"period"|"group";number:number;delta:-1|1}
 | {kind:"orbit";orbitId:string;action:"add"|"remove"}
 | {kind:"radius";delta:-1|1}
 | {kind:"symmetry";to:KaleidoSymmetry}
 | {kind:"grammar";to:KaleidoFamily};
export type KaleidoMutationRecord={
 generation:number;kind:KaleidoAtomicKind;
 label:string;detail:string;affectedTiles:number;
 /** One macro-edit: one visible operation, optionally paired with a
  * non-visible context change (radius, grammar, or symmetry). */
 distance:1;
 /** The count of underlying primitive edits (1 or 2), for transparency. */
 primitiveEdits?:1|2;
 /** The visible elementary operation when a context change is bundled. */
 visualKind?: "orbit"|"palette"|"period"|"group";
 fromSignature:string;toSignature:string;
};
export type KaleidoMutationResult={
 layout:KaleidoLayout;mutation:KaleidoMutationRecord
};

const SYMMETRY_ADJACENCY:Record<KaleidoSymmetry,readonly KaleidoSymmetry[]>={
 D6:["C6"],C6:["D6","C3","C2"],C3:["C6"],C2:["C6"]
};
const KINDS_WEIGHT:Record<KaleidoAtomicKind,number>={
 palette:5,period:4,group:4,orbit:5,radius:1,symmetry:2,grammar:2
};
/**
 * A grammar change is *only* a change of FUTURE mutation tendencies. These
 * biases never modify existing tiles, and never override the one-edit rule.
 * They are deliberately small, inspectable heuristics, not aesthetic scores.
 */
export const KALEIDO_GRAMMAR_BIASES:Record<KaleidoFamily,
 Partial<Record<KaleidoAtomicKind,number>>>={
 metatron:{orbit:4,symmetry:3},
 crystal:{orbit:3,period:3},
 rosette:{palette:5,orbit:2},
 roots:{group:4,period:3,radius:1}
};
const weight=(family:KaleidoFamily,kind:KaleidoAtomicKind)=>
 KINDS_WEIGHT[kind]+(KALEIDO_GRAMMAR_BIASES[family][kind]??0);
const hexDistance=(a:{q:number;r:number},b:{q:number;r:number})=>
 rcRing(a.q-b.q,a.r-b.r);
const stateTile=(tile:KaleidoTile)=>
 [tile.key,tile.number,tile.paletteRow,tile.paletteCol,
  tile.angle,tile.mirrored].join(":");
/** Fingerprints ignore generation and transient orbit labels. */
export function kaleidoStateSignature(layout:KaleidoLayout){
 return [layout.params.seed,layout.params.radius,layout.params.family,
  layout.params.symmetry,
  ...[...layout.tiles].sort((a,b)=>a.key.localeCompare(b.key)).map(stateTile)
 ].join("|");
}
function attributesEqual(a:KaleidoTile,b:KaleidoTile){
 return a.number===b.number&&a.paletteRow===b.paletteRow&&
  a.paletteCol===b.paletteCol&&a.angle===b.angle&&
  a.mirrored===b.mirrored;
}
function appearanceEqual(a:KaleidoLayout,b:KaleidoLayout){
 const old=new Map(a.tiles.map(t=>[t.key,t]));
 return old.size===b.tiles.length&&b.tiles.every(t=>{
  const before=old.get(t.key);
  return before&&attributesEqual(before,t);
 });
}
/** Only direct containment steps of the currently supported cyclic groups. */
export function kaleidoAdjacentSymmetries(sym:KaleidoSymmetry){
 return SYMMETRY_ADJACENCY[sym];
}
/**
 * Can the existing occupied pattern and tile attributes satisfy the stronger
 * target symmetry with absolutely no tile modifications? The internal 3D
 * orientation/chirality is independent of the semantic orbit invariant.
 */
export function kaleidoCanAdoptSymmetry(
 layout:KaleidoLayout,next:KaleidoSymmetry
):boolean{
 if(next===layout.params.symmetry)return true;
 const previous=new Map(layout.tiles.map(t=>[t.key,t]));
 const orbits=kaleidoOrbits(layout.cells,next).filter(o=>o.ring>0);
 return orbits.every(orbit=>{
  const members=orbit.cells.map(c=>previous.get(c.key));
  if(!members.some(Boolean))return true;
  if(members.some(t=>!t))return false;
  const first=members[0]!;
  return members.every(t=>t!.number===first.number&&
   t!.paletteRow===first.paletteRow&&t!.paletteCol===first.paletteCol);
 });
}
function mutationOrbits(layout:KaleidoLayout){
 return kaleidoOrbits(layout.cells,layout.params.symmetry)
  .filter(orbit=>orbit.ring>0);
}
function availablePaletteCommands(layout:KaleidoLayout):
 KaleidoAtomicCommand[]{
 // A palette class is defined by the FULL (polytronic number, row, col)
 // identity. Sharing only the colors is not enough for one atomic edit.
 const colors=new Map(layout.tiles.map(t=>[
  t.number+","+t.paletteRow+","+t.paletteCol,
  {number:t.number,row:t.paletteRow,col:t.paletteCol}
 ] as const));
 const result:KaleidoAtomicCommand[]=[];
 for(const color of colors.values())for(const axis of
  ["source","destination"] as const)for(const delta of [-1,1] as const){
  // The actual Chromatica renderer uses the first endpoint for every
  // face of one-colour Polytrons. Destination edits would be invisible.
  if(axis==="destination"&&!polytronDestinationPaletteVisible(color.number))
   continue;
  const row=color.row+(axis==="source"?delta:0);
  const col=color.col+(axis==="destination"?delta:0);
  if(row<0||row>=12||col<0||col>=12||
   colors.has(color.number+","+row+","+col))
   continue; // Do not merge two classes of the SAME Polytron number.
  result.push({kind:"palette",...color,axis,delta});
 }
 return result;
}
function availableNumberCommands(layout:KaleidoLayout):
 KaleidoAtomicCommand[]{
 const numbers=new Set(layout.tiles.map(t=>t.number));
 const result:KaleidoAtomicCommand[]=[];
 for(const number of numbers){
  for(const delta of [-1,1] as const){
   const toPeriod=number+delta*5;
   if(toPeriod>=1&&Number.isSafeInteger(toPeriod)&&!numbers.has(toPeriod)&&
    polytronNumberChangeVisible(number,toPeriod))
    result.push({kind:"period",number,delta});
   const group=groupOf(number);
   const toGroup=number+delta;
   if(group+delta>=1&&group+delta<=5&&
    !numbers.has(toGroup)&&polytronNumberChangeVisible(number,toGroup))
    result.push({kind:"group",number,delta});
  }
 }
 return result;
}
/**
 * Enumerates valid one-edit candidates without materializing successor
 * layouts, so it remains fast even at maximum radius.
 */
export function kaleidoAtomicCandidates(
 layout:KaleidoLayout,playerKeys:readonly string[]=[]
):KaleidoAtomicCommand[]{
 const result:KaleidoAtomicCommand[]=[
  ...availablePaletteCommands(layout),...availableNumberCommands(layout)
 ];
 const occupied=new Set(layout.tiles.map(t=>t.key));
 const playerOccupied=new Set(playerKeys);
 const orbits=mutationOrbits(layout);
 for(const orbit of orbits){
  if(occupied.has(orbit.cells[0].key)){
   // Preserve the artistic nucleus of the request: no empty states.
   if(layout.tiles.length>orbit.cells.length)
    result.push({kind:"orbit",orbitId:orbit.id,action:"remove"});
  }else result.push({kind:"orbit",orbitId:orbit.id,action:"add"});
 }
 const radius=layout.params.radius;
 if(radius<KALEIDOSCOPE_MAX_RADIUS)
  result.push({kind:"radius",delta:1});
 if(radius>1&&layout.cells.filter(c=>c.ring===radius).every(c=>
  !occupied.has(c.key)&&!playerOccupied.has(c.key)))
  result.push({kind:"radius",delta:-1});
 for(const to of kaleidoAdjacentSymmetries(layout.params.symmetry))
  if(kaleidoCanAdoptSymmetry(layout,to))
   result.push({kind:"symmetry",to});
 for(const to of KALEIDOSCOPE_FAMILIES)
  if(to!==layout.params.family)result.push({kind:"grammar",to});
 return result;
}
function sameCommand(a:KaleidoAtomicCommand,b:KaleidoAtomicCommand){
 return JSON.stringify(a)===JSON.stringify(b);
}
function newOrbitTiles(layout:KaleidoLayout,orbit:KaleidoOrbit){
 // Keep the new motif related to its closest neighbour, yet never blindly
 // copy the SAME palette and DNA. At radius 2 that produced monochrome
 // scenes after only a few remove/reinsert steps.
 const source=[...layout.tiles].sort((a,b)=>
  hexDistance(a,orbit.cells[0])-hexDistance(b,orbit.cells[0])||
  a.ring-b.ring||a.key.localeCompare(b.key))[0];
 if(!source)throw Error("Cannot grow an empty Kaleidoscope");
 const colors=new Set(layout.tiles.map(t=>t.paletteRow+","+t.paletteCol));
 const numbers=new Set(layout.tiles.map(t=>t.number));
 const seed=hashWord(layout.params.seed+"|"+layout.params.generation+
  "|"+orbit.id);
 const options:{row:number;col:number}[]=[];
 for(const radius of [1,2,3]){
  for(const [dr,dc] of [[radius,0],[-radius,0],[0,radius],[0,-radius]]){
   const row=source.paletteRow+dr,col=source.paletteCol+dc;
   if(row>=0&&row<12&&col>=0&&col<12&&!colors.has(row+","+col))
    options.push({row,col});
  }
  if(options.length)break;
 }
 // Fallback is deliberately uncommon (every reachable local color
 // already occurs); never make a supposedly new orbit look identical if
 // there is a free palette on the 12×12 grid.
 if(!options.length)for(let row=0;row<12;row++)
  for(let col=0;col<12;col++)
   if(!colors.has(row+","+col))options.push({row,col});
 const color=options[seed%options.length]??{
  row:source.paletteRow,col:source.paletteCol
 };
 const nearNumbers=[
  source.number+1,source.number-1,
  source.number+5,source.number-5
 ].filter(n=>n>0&&n<=500&&
  (Math.abs(n-source.number)===5||
   periodOf(n)===periodOf(source.number))&&
  !numbers.has(n));
 const number=nearNumbers.length?
  nearNumbers[(seed>>>5)%nearNumbers.length]:source.number;
 return orbit.cells.map(cell=>{
  const transform=orbit.transforms.get(cell.key)!;
  return {...cell,orbit:orbit.id,number,
   dna:dnaFromPolitronNumber(number),paletteRow:color.row,
   paletteCol:color.col,
   angle:-transform.rotation*Math.PI/3,mirrored:transform.mirrored};
 });
}
const clone=(t:KaleidoTile)=>({...t});
/** Applies a chosen semantic edit, then independently verifies d=1. */
export function applyKaleidoAtomicMutation(
 layout:KaleidoLayout,command:KaleidoAtomicCommand,
 playerKeys:readonly string[]=[]
):KaleidoMutationResult{
 if(!kaleidoAtomicCandidates(layout,playerKeys).some(c=>sameCommand(c,command)))
  throw Error("Atomic mutation is unavailable for the current composition");
 const params:KaleidoParams={
  ...layout.params,generation:layout.params.generation+1
 };
 let tiles=layout.tiles.map(clone);
 let edges=layout.edges.map(e=>({...e}));
 const heritage=layout.visualFamily??layout.params.family;
 let label="",detail="",affectedTiles=0;
 switch(command.kind){
  case "palette":{
   const nextRow=command.row+(command.axis==="source"?command.delta:0);
   const nextCol=command.col+(command.axis==="destination"?command.delta:0);
   tiles=tiles.map(t=>{
    if(t.number!==command.number||
     t.paletteRow!==command.row||t.paletteCol!==command.col)return t;
    affectedTiles++;
    return {...t,paletteRow:nextRow,paletteCol:nextCol};
   });
   label="Palette "+(command.axis==="source"?"iniziale":"finale")+
    " "+(command.delta>0?"+1":"−1")+" · #"+command.number;
   detail="#"+command.number+" · ("+command.row+","+command.col+") → ("+
    nextRow+","+nextCol+") · "+affectedTiles+
    " tile con lo stesso numero polytronico e la stessa palette";
   break;
  }
  case "period":
  case "group":{
   const next=command.number+command.delta*(command.kind==="period"?5:1);
   tiles=tiles.map(t=>{
    if(t.number!==command.number)return t;
    affectedTiles++;
    return {...t,number:next};
   });
   label=(command.kind==="period"?"Periodo ":"Gruppo ")+
    (command.delta>0?"+1":"−1");
   detail="#"+command.number+" → #"+next+
    " · "+affectedTiles+" tile con lo stesso numero polytronico";
   break;
  }
  case "orbit":{
   const orbit=mutationOrbits(layout).find(o=>o.id===command.orbitId)!;
   affectedTiles=orbit.cells.length;
   const cellSet=new Set(orbit.cells.map(c=>c.key));
   if(command.action==="add"){
    const inserted=newOrbitTiles(layout,orbit);
    tiles=[...tiles,...inserted];
    const hypothetical=kaleidoRebuildLayout(params,tiles);
    const added=hypothetical.edges.filter(e=>
     cellSet.has(e.from)||cellSet.has(e.to));
    const seen=new Set(edges.map(e=>e.from+"|"+e.to));
    for(const edge of added){
     const key=edge.from+"|"+edge.to;
     if(!seen.has(key)){seen.add(key);edges.push(edge);}
    }
   }else{
    tiles=tiles.filter(t=>!cellSet.has(t.key));
    edges=edges.filter(e=>!cellSet.has(e.from)&&!cellSet.has(e.to));
   }
   label=command.action==="add"?"Nasce un'orbita":"Scompare un'orbita";
   detail=affectedTiles+" tile · anello "+orbit.ring+
    " · simmetria "+layout.params.symmetry;
   break;
  }
  case "radius":{
   params.radius+=command.delta;
   label="Raggio "+(command.delta>0?"+1":"−1");
   detail="Da "+layout.params.radius+" a "+params.radius+
    " anelli; nessun tile preesistente modificato";
   break;
  }
  case "symmetry":{
   const from=params.symmetry;
   params.symmetry=command.to;
   label="Simmetria "+from+" → "+command.to;
   detail="Cambiano soltanto i vincoli delle mutazioni future; "+
    "tile e collegamenti invariati";
   break;
  }
  case "grammar":{
   const from=params.family;
   params.family=command.to;
   label="Grammatica "+from+" → "+command.to;
   detail="Cambia la tendenza delle mutazioni future; "+
    "composizione e collegamenti invariati";
   break;
  }
 }
 const next=kaleidoRebuildLayout(params,tiles,{edges,visualFamily:heritage});
 const witness=describeKaleidoAtomicDifference(layout,next);
 if(!witness||witness.kind!==command.kind)
  throw Error("Invalid atomic evolution: distance must be exactly one");
 return {
  layout:next,
  mutation:{
   generation:next.params.generation,kind:command.kind,label,detail,
   affectedTiles,distance:1,fromSignature:kaleidoStateSignature(layout),
   toSignature:kaleidoStateSignature(next)
  }
 };
}
function orbitDeltaIsAtomic(
 layout:KaleidoLayout,added:readonly string[]
){
 const active=kaleidoOrbits(layout.cells,layout.params.symmetry)
  .filter(o=>o.ring>0);
 const actual=[...added].sort().join("|");
 return active.some(o=>o.cells.map(c=>c.key).sort().join("|")===actual);
}
function edgesIdentical(a:KaleidoLayout,b:KaleidoLayout){
 return JSON.stringify(a.edges)===JSON.stringify(b.edges);
}
export type KaleidoAtomicWitness={
 kind:KaleidoAtomicKind;affectedTiles:number
};
/**
 * Independent, event-free one-edit check, comparable to Levenshtein's
 * "distance 1" criterion. For arbitrary non-neighbour states, this
 * returns null rather than pretending to solve the full shortest path.
 */
export function describeKaleidoAtomicDifference(
 before:KaleidoLayout,after:KaleidoLayout
):KaleidoAtomicWitness|null{
 if(before.params.seed!==after.params.seed||
  before.params.generation+1!==after.params.generation)
  return null;
 const a=before.params,b=after.params;
 const byBefore=new Map(before.tiles.map(t=>[t.key,t]));
 const byAfter=new Map(after.tiles.map(t=>[t.key,t]));
 const removed=before.tiles.filter(t=>!byAfter.has(t.key));
 const added=after.tiles.filter(t=>!byBefore.has(t.key));
 const retained=before.tiles.filter(t=>byAfter.has(t.key));
 const edited=retained.filter(t=>!attributesEqual(t,byAfter.get(t.key)!));
 const changedParams=[
  a.radius!==b.radius?"radius":null,
  a.family!==b.family?"grammar":null,
  a.symmetry!==b.symmetry?"symmetry":null
 ].filter(Boolean);
 if(changedParams.length>1)return null;
 if(changedParams.length&&
  (added.length||removed.length||edited.length)){
  // A contextual edit may be paired with precisely ONE VISIBLE edit.
  // This is a one-step MACRO edge, not two independent visual changes.
  // Reconstruct a metadata-only intermediate state and independently
  // verify the single visual operator without trusting the event label.
  const context=changedParams[0];
  if(context==="radius"){
   if(Math.abs(a.radius-b.radius)!==1||edited.length||
    (added.length>0&&removed.length>0))return null;
   if(b.radius>a.radius&&added.length&&
    added.every(t=>t.ring===b.radius)){
    const stage=kaleidoRebuildLayout({...a,radius:b.radius},
     before.tiles,{edges:before.edges,visualFamily:before.visualFamily});
    const witness=describeKaleidoAtomicDifference(stage,after);
    return witness?.kind==="orbit"?
     {kind:"radius",affectedTiles:witness.affectedTiles}:null;
   }
   if(b.radius<a.radius&&removed.length&&
    removed.every(t=>t.ring===a.radius)){
    const stage=kaleidoRebuildLayout(a,after.tiles,{
     edges:after.edges,visualFamily:before.visualFamily
    });
    const witness=describeKaleidoAtomicDifference(before,{
     ...stage,params:{...stage.params,generation:b.generation}
    });
    return witness?.kind==="orbit"?
     {kind:"radius",affectedTiles:witness.affectedTiles}:null;
   }
   if(b.radius<a.radius&&added.length){
    const stage=kaleidoRebuildLayout({...a,radius:b.radius},
     before.tiles,{edges:before.edges,visualFamily:before.visualFamily});
    const witness=describeKaleidoAtomicDifference(stage,after);
    return witness?.kind==="orbit"?
     {kind:"radius",affectedTiles:witness.affectedTiles}:null;
   }
   return null;
  }
  if(context==="symmetry"){
   if(!kaleidoAdjacentSymmetries(a.symmetry).includes(b.symmetry)||
    !kaleidoCanAdoptSymmetry(before,b.symmetry))return null;
  }else if(context!=="grammar")return null;
  // Metadata switches preserve the entire pre-existing visual state;
  // the single added orbit or changed attribute comes after adoption.
  const stage=kaleidoRebuildLayout({...a,
   family:b.family,symmetry:b.symmetry},before.tiles,{
   edges:before.edges,visualFamily:before.visualFamily
  });
  const witness=describeKaleidoAtomicDifference(stage,after);
  return witness&&["orbit","palette","period","group"].includes(witness.kind)?
   {kind:context as KaleidoAtomicKind,
    affectedTiles:witness.affectedTiles}:null;
 }
 if(changedParams.length){
  if(added.length||removed.length||edited.length||
   !appearanceEqual(before,after)||!edgesIdentical(before,after))
   return null;
  switch(changedParams[0]){
   case "radius":
    if(Math.abs(a.radius-b.radius)!==1)return null;
    return {kind:"radius",affectedTiles:0};
   case "grammar":
    if(!KALEIDOSCOPE_FAMILIES.includes(b.family))return null;
    return {kind:"grammar",affectedTiles:0};
   case "symmetry":
    if(!kaleidoAdjacentSymmetries(a.symmetry).includes(b.symmetry)||
     !kaleidoCanAdoptSymmetry(before,b.symmetry))return null;
    return {kind:"symmetry",affectedTiles:0};
  }
 }
 if(added.length&&removed.length)return null;
 if(added.length||removed.length){
  if(edited.length||a.radius!==b.radius||a.family!==b.family||
   a.symmetry!==b.symmetry)return null;
  if(removed.length){
   if(after.tiles.length===0||!orbitDeltaIsAtomic(before,
    removed.map(t=>t.key)))return null;
   return {kind:"orbit",affectedTiles:removed.length};
  }
  if(!orbitDeltaIsAtomic(after,added.map(t=>t.key)))return null;
  const first=added[0];
  if(added.some(t=>t.number!==first.number||
   t.paletteRow!==first.paletteRow||t.paletteCol!==first.paletteCol))
   return null;
  return {kind:"orbit",affectedTiles:added.length};
 }
 if(!edited.length)return null;
 if(edited.some(t=>t.angle!==byAfter.get(t.key)!.angle||
  t.mirrored!==byAfter.get(t.key)!.mirrored))return null;
 // A full (number, palette) equivalence class moves one endpoint by ±1.
 // Multiple palette-matched tiles with DIFFERENT numbers are separate edits.
 const first=edited[0],target=byAfter.get(first.key)!;
 const movedColor=first.paletteRow!==target.paletteRow||
  first.paletteCol!==target.paletteCol;
 if(movedColor){
  if(edited.some(t=>t.number!==byAfter.get(t.key)!.number))return null;
  const deltaRow=target.paletteRow-first.paletteRow;
  const deltaCol=target.paletteCol-first.paletteCol;
  // Do not call an endpoint-only metadata change a visible atomic edit.
  if(deltaCol!==0&&!polytronDestinationPaletteVisible(first.number))
   return null;
  if((Math.abs(deltaRow)===1&&deltaCol===0)||
   (Math.abs(deltaCol)===1&&deltaRow===0)){
   const sameClass=before.tiles.filter(t=>
    t.number===first.number&&
    t.paletteRow===first.paletteRow&&t.paletteCol===first.paletteCol);
   // A simultaneous palette change involving different polytronic numbers
   // is NEVER atomic, even if both numbers started with identical colors.
   if(sameClass.length===edited.length&&edited.every(t=>
    t.number===first.number&&
    t.paletteRow===first.paletteRow&&t.paletteCol===first.paletteCol&&
    byAfter.get(t.key)!.paletteRow===target.paletteRow&&
    byAfter.get(t.key)!.paletteCol===target.paletteCol))
    return {kind:"palette",affectedTiles:edited.length};
  }
  return null;
 }
 // A period or group edit modifies every tile sharing the same number,
 // without changing palette, geometry or any other Polytron class.
 const numberDelta=target.number-first.number;
 if(numberDelta!==5&&numberDelta!==-5&&
  numberDelta!==1&&numberDelta!==-1)return null;
 const isPeriod=Math.abs(numberDelta)===5;
 if(isPeriod?groupOf(target.number)!==groupOf(first.number):
  periodOf(target.number)!==periodOf(first.number))return null;
 // As in the Periodic Table's "Earlier equivalents": two different
 // ConwayDNA recipes may describe EXACTLY the same geometry. Such an
 // identity change is never a visible one-edit evolution.
 if(!polytronNumberChangeVisible(first.number,target.number))return null;
 const sameClass=before.tiles.filter(t=>t.number===first.number);
 if(sameClass.length!==edited.length||edited.some(t=>
  t.number!==first.number||
  byAfter.get(t.key)!.number!==target.number||
  t.paletteRow!==byAfter.get(t.key)!.paletteRow||
  t.paletteCol!==byAfter.get(t.key)!.paletteCol))return null;
 return {kind:isPeriod?"period":"group",affectedTiles:edited.length};
}
export function kaleidoAtomicEditDistance(
 before:KaleidoLayout,after:KaleidoLayout
):0|1|null{
 if(kaleidoStateSignature(before)===kaleidoStateSignature(after))
  return 0;
 return describeKaleidoAtomicDifference(before,after)?1:null;
}
function hashWord(input:string){
 let h=2166136261;
 for(const c of input)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return h;
}
/**
 * The primary one-edit API above remains available for primitive algebra
 * and for verifying inverses. The PLAYER-FACING Evolve operates on one
 * VISUAL edit, optionally bundled with a context change (radius, grammar,
 * symmetry). These are explicit macro-edges in the research edit graph.
 *
 * In particular, "radius +1" now always creates a small symmetric motif
 * in the newly revealed annulus. A downward radius move either removes
 * its last occupied outer orbit or plants one visible inner orbit.
 */
function oneEditCount(layout:KaleidoLayout,command:KaleidoAtomicCommand){
 if(command.kind==="orbit"){
  return mutationOrbits(layout).find(o=>o.id===command.orbitId)?.cells.length??999;
 }
 if(command.kind==="palette")return layout.tiles.filter(t=>
  t.number===command.number&&
  t.paletteRow===command.row&&t.paletteCol===command.col).length;
 if(command.kind==="period"||command.kind==="group")
  return layout.tiles.filter(t=>t.number===command.number).length;
 return 999;
}
function selectSmallVisible(
 layout:KaleidoLayout,commands:KaleidoAtomicCommand[],
 salt:string
){
 if(!commands.length)throw Error("No visible one-edit candidate");
 const sorted=[...commands].sort((a,b)=>
  oneEditCount(layout,a)-oneEditCount(layout,b)||
  JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const fewest=oneEditCount(layout,sorted[0]);
 // Keep a little variety without ever selecting a huge orbit when a
 // much smaller symmetric orbit is available.
 const comparable=sorted.filter(c=>oneEditCount(layout,c)<=fewest+2);
 return comparable[hashWord(salt)%comparable.length];
}
function outerOrbits(layout:KaleidoLayout){
 const set=new Set(layout.tiles.map(t=>t.key));
 return mutationOrbits(layout).filter(o=>o.ring===layout.params.radius&&
  set.has(o.cells[0].key));
}
function visibleRadiusShrinkAvailable(
 layout:KaleidoLayout,playerKeys:readonly string[]
){
 const radius=layout.params.radius;
 if(radius<=1||playerKeys.some(key=>
  layout.cells.some(c=>c.key===key&&c.ring===radius)))return false;
 const occupied=outerOrbits(layout);
 if(occupied.length===1)
  return layout.tiles.length>occupied[0].cells.length;
 if(occupied.length>1)return false;
 const inner=kaleidoOrbits(kaleidoPoints(radius-1),
  layout.params.symmetry).filter(o=>o.ring>0);
 const taken=new Set(layout.tiles.map(t=>t.key));
 return inner.some(o=>!taken.has(o.cells[0].key));
}
function perceptibleCommands(
 layout:KaleidoLayout,playerKeys:readonly string[]
){
 const candidates=kaleidoAtomicCandidates(layout,playerKeys)
  .filter(c=>c.kind!=="radius"||c.delta>0);
 if(visibleRadiusShrinkAvailable(layout,playerKeys))
  candidates.push({kind:"radius",delta:-1});
 return candidates;
}
/**
 * The visible editor uses the same primitive transitions underneath,
 * but NEVER exposes a metadata-only Evolve to the player.
 */
export function applyKaleidoPerceptibleMutation(
 layout:KaleidoLayout,command:KaleidoAtomicCommand,
 playerKeys:readonly string[]=[]
):KaleidoMutationResult{
 if(!perceptibleCommands(layout,playerKeys).some(c=>sameCommand(c,command)))
  throw Error("Perceptible mutation is unavailable");
 if(command.kind!=="radius"&&command.kind!=="grammar"&&
  command.kind!=="symmetry")
  return applyKaleidoAtomicMutation(layout,command,playerKeys);
 const salt=kaleidoStateSignature(layout)+"|"+layout.params.generation+
  "|"+JSON.stringify(command);
 let context:KaleidoMutationResult;
 let visible:KaleidoMutationResult;
 if(command.kind==="radius"&&command.delta===-1&&
  outerOrbits(layout).length===1){
  const outer=outerOrbits(layout)[0];
  visible=applyKaleidoAtomicMutation(layout,{
   kind:"orbit",orbitId:outer.id,action:"remove"
  },playerKeys);
  context=applyKaleidoAtomicMutation(visible.layout,command,playerKeys);
 }else{
  context=applyKaleidoAtomicMutation(layout,command,playerKeys);
  const candidates=kaleidoAtomicCandidates(context.layout,playerKeys);
  let visualChoices:KaleidoAtomicCommand[];
  if(command.kind==="radius"){
   // On growth introduce precisely one small orbit of the NEW ring.
   // On shrink with empty old outer ring, plant one free inner orbit.
   visualChoices=candidates.filter(c=>c.kind==="orbit"&&
    c.action==="add"&&
    (command.delta<0||mutationOrbits(context.layout).find(o=>
     o.id===c.orbitId)?.ring===context.layout.params.radius));
  }else{
   // Grammar/symmetry change may free smaller orbits; add one if
   // available, or apply a single compatible +/-1 attribute shift.
   // Pick a small symmetry-consistent class for visible continuity.
   visualChoices=candidates.filter(c=>
    c.kind==="palette"||c.kind==="period"||c.kind==="group"||
    c.kind==="orbit"&&c.action==="add");
  }
  const choice=selectSmallVisible(context.layout,visualChoices,salt);
  visible=applyKaleidoAtomicMutation(context.layout,choice,playerKeys);
 }
 // Primitive chain increments generation twice, yet the user made ONE
 // Evolve. Collapse to generation +1 without recalculating the artwork.
 const completed=command.kind==="radius"&&command.delta===-1&&
  outerOrbits(layout).length===1?context.layout:visible.layout;
 const final=kaleidoRebuildLayout({
  ...completed.params,generation:layout.params.generation+1
 },completed.tiles,{
  edges:completed.edges,
  visualFamily:layout.visualFamily??layout.params.family
 });
 const witness=describeKaleidoAtomicDifference(layout,final);
 if(!witness||witness.kind!==command.kind||
  witness.affectedTiles!==visible.mutation.affectedTiles)
  throw Error("Perceptible evolution must contain exactly one visible edit: "+
   JSON.stringify({command,context:context.mutation.kind,
    visible:visible.mutation.kind,expectedTiles:visible.mutation.affectedTiles,
    witness,paramsBefore:layout.params,paramsAfter:final.params,
    added:final.tiles.filter(t=>!layout.tiles.some(p=>p.key===t.key)).length,
    removed:layout.tiles.filter(t=>!final.tiles.some(p=>p.key===t.key)).length
   }));
 return {
  layout:final,mutation:{
   generation:final.params.generation,
   kind:command.kind,
   label:context.mutation.kind==="radius"&&command.kind==="radius"?
    context.mutation.label+" · "+visible.mutation.label:
    command.kind==="radius"?
     context.mutation.label+" · "+visible.mutation.label:
     context.mutation.label+" · "+visible.mutation.label,
   detail:context.mutation.detail+"; visibile: "+visible.mutation.detail,
   affectedTiles:visible.mutation.affectedTiles,
   distance:1,primitiveEdits:2,
   visualKind:visible.mutation.kind as "orbit"|"palette"|"period"|"group",
   fromSignature:kaleidoStateSignature(layout),
   toSignature:kaleidoStateSignature(final)
  }
 };
}

/**
 * One deterministic operation. All seven classes remain eligible if legal.
 * The weights favor visible local changes over metadata-only transitions,
 * without looking at the response-quality scorer.
 */
export function evolveKaleidoscopeAtomically(
 layout:KaleidoLayout,options?:{
  playerKeys?:readonly string[];
  previousMutation?:KaleidoMutationRecord|null
 }
):KaleidoMutationResult{
 const playerKeys=options?.playerKeys??[];
 const commands=perceptibleCommands(layout,playerKeys);
 if(!commands.length)throw Error("Kaleidoscope has no legal perceptible edits");
 const kinds=KALEIDO_ATOMIC_KINDS.filter(k=>
  commands.some(c=>c.kind===k));
 const seed=layout.params.seed+"|"+layout.params.generation+"|"+
  kaleidoStateSignature(layout);
 const total=kinds.reduce((s,k)=>s+weight(layout.params.family,k),0);
 let roll=hashWord(seed+"|kind")%total;
 let chosenKind:KaleidoAtomicKind=kinds[0];
 for(const kind of kinds){
  roll-=weight(layout.params.family,kind);
  if(roll<0){chosenKind=kind;break;}
 }
 const subset=commands.filter(c=>c.kind===chosenKind);
 // Smallest symmetry orbits are more legible than wholesale motif changes.
 const local=chosenKind==="orbit"?
  subset.filter(c=>oneEditCount(layout,c)<=Math.min(...subset.map(
   p=>oneEditCount(layout,p)))+2):subset;
 let selectedIndex=hashWord(seed+"|choice")%local.length;
 let selected=applyKaleidoPerceptibleMutation(
  layout,local[selectedIndex],playerKeys);
 // A deterministic one-step walk should normally avoid instant backtracking;
 // if another candidate is available, prefer it over reverting last Evolve.
 const previous=options?.previousMutation;
 if(previous&&previous.kind===chosenKind&&local.length>1&&
  selected.mutation.toSignature===previous.fromSignature){
  for(let offset=1;offset<local.length;offset++){
   selectedIndex=(selectedIndex+1)%local.length;
   const alternative=applyKaleidoPerceptibleMutation(
    layout,local[selectedIndex],playerKeys);
   if(alternative.mutation.toSignature!==previous.fromSignature){
    selected=alternative;break;
   }
  }
 }
 return selected;
}
