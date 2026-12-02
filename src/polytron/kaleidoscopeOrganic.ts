/**
 * Organic Kaleidoscope evolution: the selected symmetry is a GENERATIVE
 * GUIDE, while each visible edit can use a rotational subgroup.
 *
 * The exact symmetry of the resulting artwork is measured independently.
 * Strict/Resonance evolution retains its original, closed-orbit algebra.
 */
import {
 KALEIDOSCOPE_FAMILIES,KALEIDOSCOPE_MAX_RADIUS,
 kaleidoOrbits,kaleidoRebuildLayout,kaleidoTransform,
 type KaleidoFamily,type KaleidoLayout,type KaleidoOrbit,
 type KaleidoSymmetry,type KaleidoTile
} from "@/polytron/kaleidoscopeGenerator";
import {
 kaleidoAdjacentSymmetries,kaleidoStateSignature,
 type KaleidoMutationResult,type KaleidoAtomicKind
} from "@/polytron/kaleidoscopeMutations";
import {rcRing} from "@/polytron/rc01Board";
import {groupOf,periodOf} from "@/polytron/mindeleevLife";
import {dnaFromPolitronNumber} from "@/polytron/politronicNumber";
import {polytronDestinationPaletteVisible} from "@/polytron/polytronChromaticaUsage";
import {polytronNumberChangeVisible} from "@/polytron/polytronGeometricVisibility";
import {kaleidoGuideCoherence,kaleidoGuideDebtDelta} from "@/polytron/kaleidoscopeCoherence";

export type KaleidoSymmetryDiscipline="strict"|"organic";
/** Actual global symmetry may be a proper dihedral subgroup, even
 * though only D6/C6/C3/C2 are selectable as generative guides. */
export type KaleidoEffectiveSymmetry=KaleidoSymmetry|"D3"|"D2"|"D1"|"C1";
type OrganicVisualKind="orbit"|"palette"|"period"|"group";
export type KaleidoOrganicCommand=
 | {kind:"orbit";action:"add"|"remove";subgroup:KaleidoSymmetry;orbitId:string}
 | {kind:"palette";axis:"source"|"destination";delta:-1|1;
    subgroup:KaleidoSymmetry;orbitId:string}
 | {kind:"period"|"group";delta:-1|1;
    subgroup:KaleidoSymmetry;orbitId:string}
 | {kind:"radius";delta:-1|1}
 | {kind:"symmetry";to:KaleidoSymmetry}
 | {kind:"grammar";to:KaleidoFamily};

const LOCAL_GROUPS:Record<KaleidoSymmetry,readonly KaleidoSymmetry[]>={
 D6:["C2","C3","C6","D6"],
 C6:["C2","C3","C6"],
 C3:["C3"],C2:["C2"]
};
export function kaleidoLocalSubgroups(guide:KaleidoSymmetry){
 return LOCAL_GROUPS[guide];
}
/** Tests actual occupied positions AND semantic attributes, not the label. */
export function kaleidoRespectsSymmetry(
 layout:KaleidoLayout,symmetry:KaleidoSymmetry
){
 const byKey=new Map(layout.tiles.map(tile=>[tile.key,tile]));
 return kaleidoOrbits(layout.cells,symmetry).filter(o=>o.ring>0)
  .every(o=>{
   const cells=o.cells.map(c=>byKey.get(c.key));
   if(cells.every(t=>!t))return true;
   if(cells.some(t=>!t))return false;
   const first=cells[0]!;
   return cells.every(t=>t!.number===first.number&&
    t!.paletteRow===first.paletteRow&&
    t!.paletteCol===first.paletteCol);
  });
}
/** Detect a mirror axis independently of cyclic rotational symmetry.
 * A rotation of the base reflection enumerates all six possible axes. */
function hasGlobalMirror(layout:KaleidoLayout){
 const byKey=new Map(layout.tiles.map(tile=>[tile.key,tile]));
 return [0,1,2,3,4,5].some(rotation=>
  layout.tiles.every(tile=>{
   const point=kaleidoTransform(tile,rotation,true);
   const other=byKey.get(point.q+","+point.r);
   return other&&other.number===tile.number&&
    other.paletteRow===tile.paletteRow&&
    other.paletteCol===tile.paletteCol;
  }));
}
export function kaleidoEffectiveSymmetry(
 layout:KaleidoLayout
):KaleidoEffectiveSymmetry{
 // A strict D6 requirement checks both reflections and rotations.
 if(kaleidoRespectsSymmetry(layout,"D6"))return "D6";
 if(kaleidoRespectsSymmetry(layout,"C6"))return "C6";
 const hasC3=kaleidoRespectsSymmetry(layout,"C3");
 const hasC2=kaleidoRespectsSymmetry(layout,"C2");
 const mirror=hasGlobalMirror(layout);
 if(hasC3&&mirror)return "D3";
 if(hasC2&&mirror)return "D2";
 if(hasC3)return "C3";
 if(hasC2)return "C2";
 return mirror?"D1":"C1";
}
const hashWord=(input:string)=>{
 let h=2166136261;
 for(const c of input)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return h;
};
const distance=(a:{q:number;r:number},b:{q:number;r:number})=>
 rcRing(a.q-b.q,a.r-b.r);
const orbitOf=(layout:KaleidoLayout,subgroup:KaleidoSymmetry,id:string)=>
 kaleidoOrbits(layout.cells,subgroup).find(o=>o.id===id&&o.ring>0);
const compatible=(tiles:KaleidoTile[])=>tiles.length>0&&
 tiles.every(t=>t.number===tiles[0].number&&
  t.paletteRow===tiles[0].paletteRow&&
  t.paletteCol===tiles[0].paletteCol);
function visualCommands(layout:KaleidoLayout):VisualCommand[]{
 const byKey=new Map(layout.tiles.map(t=>[t.key,t]));
 const result:VisualCommand[]=[];
 for(const subgroup of kaleidoLocalSubgroups(layout.params.symmetry))
  for(const orbit of kaleidoOrbits(layout.cells,subgroup).filter(o=>o.ring>0)){
   const current=orbit.cells.map(c=>byKey.get(c.key)).filter(
    (t):t is KaleidoTile=>!!t);
   if(current.length===0){
    result.push({kind:"orbit",action:"add",subgroup,orbitId:orbit.id});
    continue;
   }
   if(current.length!==orbit.cells.length)continue;
   if(layout.tiles.length>current.length)
    result.push({kind:"orbit",action:"remove",subgroup,orbitId:orbit.id});
   if(!compatible(current))continue;
   const tile=current[0];
   for(const axis of ["source","destination"] as const)
    for(const delta of [-1,1] as const){
     // With one face colour, Chromatica never samples the final endpoint.
     if(axis==="destination"&&!polytronDestinationPaletteVisible(tile.number))
      continue;
     const n=(axis==="source"?tile.paletteRow:tile.paletteCol)+delta;
     if(n>=0&&n<12)
      result.push({kind:"palette",axis,delta,subgroup,orbitId:orbit.id});
    }
   for(const delta of [-1,1] as const){
    const number=tile.number+5*delta;
    if(number>=1&&number<=500&&
     polytronNumberChangeVisible(tile.number,number))
     result.push({kind:"period",delta,subgroup,orbitId:orbit.id});
    const group=groupOf(tile.number);
    if(group+delta>=1&&group+delta<=5&&
     polytronNumberChangeVisible(tile.number,tile.number+delta))
     result.push({kind:"group",delta,subgroup,orbitId:orbit.id});
   }
  }
 return result;
}
const isAdd=(c:KaleidoOrganicCommand):c is Extract<KaleidoOrganicCommand,{kind:"orbit"}>=>
 c.kind==="orbit"&&c.action==="add";
function outerOccupation(layout:KaleidoLayout){
 return layout.tiles.filter(t=>t.ring===layout.params.radius);
}
function shrinkRemoval(layout:KaleidoLayout){
 if(layout.params.radius<=1)return null;
 const outer=outerOccupation(layout);
 if(!outer.length)return null;
 const keys=new Set(outer.map(t=>t.key));
 return visualCommands(layout).find(c=>c.kind==="orbit"&&
  c.action==="remove"&&
  orbitOf(layout,c.subgroup,c.orbitId)?.ring===layout.params.radius&&
  orbitOf(layout,c.subgroup,c.orbitId)?.cells.length===keys.size&&
  orbitOf(layout,c.subgroup,c.orbitId)?.cells.every(p=>keys.has(p.key)))??null;
}
function rebuild(layout:KaleidoLayout,
 params:KaleidoLayout["params"],tiles:readonly KaleidoTile[],
 added:readonly string[]=[]){
 const keys=new Set(tiles.map(t=>t.key));
 const addedKeys=new Set(added);
 const prior=layout.edges.filter(e=>keys.has(e.from)||e.from==="0,0")
  .filter(e=>keys.has(e.to)||e.to==="0,0");
 const generated=kaleidoRebuildLayout(params,tiles,{
  allowPartialOrbits:true,visualFamily:layout.visualFamily??layout.params.family
 });
 const seen=new Set(prior.map(e=>e.from+"|"+e.to));
 const edges=[...prior];
 for(const edge of generated.edges){
  if(!addedKeys.has(edge.from)&&!addedKeys.has(edge.to))continue;
  const key=edge.from+"|"+edge.to;
  if(!seen.has(key)){seen.add(key);edges.push(edge);}
 }
 return kaleidoRebuildLayout(params,tiles,{edges,allowPartialOrbits:true,
  visualFamily:layout.visualFamily??layout.params.family});
}
function newborns(layout:KaleidoLayout,orbit:KaleidoOrbit,
 subgroup:KaleidoSymmetry){
 const current=new Map(layout.tiles.map(t=>[t.key,t]));
 const born=new Set(orbit.cells.map(c=>c.key));
 // Deliberately allow an incomplete higher-order motif to be completed
 // with MATCHING attributes: this can spontaneously restore C6/D6.
 const parent=kaleidoOrbits(layout.cells,layout.params.symmetry)
  .find(o=>o.cells.some(c=>born.has(c.key)))!;
 const parentExisting=parent.cells.map(c=>current.get(c.key)).filter(
  (t):t is KaleidoTile=>!!t);
 const restores=parentExisting.length>0&&compatible(parentExisting)&&
  parent.cells.every(c=>born.has(c.key)||current.has(c.key));
 const source=restores?parentExisting[0]:[...layout.tiles].sort((a,b)=>
  distance(a,orbit.cells[0])-distance(b,orbit.cells[0])||
  a.key.localeCompare(b.key))[0];
 if(!source)throw Error("Organic Kaleidoscope cannot grow from an empty scene");
 const salt=hashWord(kaleidoStateSignature(layout)+"|"+orbit.id+"|"+subgroup);
 const usedColors=new Set(layout.tiles.map(t=>t.paletteRow+","+t.paletteCol));
 const options:{row:number;col:number}[]=[];
 if(!restores)for(const step of [1,2,3]){
  for(const [dr,dc] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const row=source.paletteRow+dr,col=source.paletteCol+dc;
   if(row>=0&&row<12&&col>=0&&col<12&&!usedColors.has(row+","+col))
    options.push({row,col});
  }
  if(options.length)break;
 }
 if(!options.length&&!restores)for(let row=0;row<12;row++)
  for(let col=0;col<12;col++)
   if(!usedColors.has(row+","+col))options.push({row,col});
 const color=restores?{row:source.paletteRow,col:source.paletteCol}:
  options[salt%options.length]??{
   row:source.paletteRow,col:source.paletteCol};
 const usedNumbers=new Set(layout.tiles.map(t=>t.number));
 const close=[source.number+1,source.number-1,
  source.number+5,source.number-5].filter(n=>n>0&&n<=500&&
  (Math.abs(n-source.number)===5||
   periodOf(n)===periodOf(source.number))&&!usedNumbers.has(n));
 const number=restores?source.number:
  close.length?close[(salt>>>8)%close.length]:source.number;
 return {restores,tiles:orbit.cells.map(cell=>{
  const transform=orbit.transforms.get(cell.key)!;
  return {...cell,orbit:subgroup+":"+orbit.id,
   number,dna:dnaFromPolitronNumber(number),
   paletteRow:color.row,paletteCol:color.col,
   angle:-transform.rotation*Math.PI/3,mirrored:transform.mirrored};
 })};
}
/**
 * Organic local motifs may deviate slightly from the generative guide.
 * When debt exceeds this budget, only neutral or repairing edits are legal.
 * A change of guide itself may never INCREASE debt relative to the NEW guide.
 */
export const KALEIDO_ORGANIC_COHERENCE_BUDGET=.27;
export const KALEIDO_ORGANIC_MAX_DEBT_STEP=.14;
const COHERENCE_EPS=1e-9;
type VisualCommand=Extract<KaleidoOrganicCommand,{subgroup:KaleidoSymmetry}>;
function previewVisible(layout:KaleidoLayout,command:VisualCommand):KaleidoLayout{
 const orbit=orbitOf(layout,command.subgroup,command.orbitId);
 if(!orbit)throw Error("Missing organic subgroup orbit");
 const keys=new Set(orbit.cells.map(c=>c.key));
 let tiles:KaleidoTile[];
 if(command.kind==="orbit"){
  tiles=command.action==="add"?
   [...layout.tiles,...newborns(layout,orbit,command.subgroup).tiles]:
   layout.tiles.filter(t=>!keys.has(t.key));
 }else{
  tiles=layout.tiles.map(t=>{
   if(!keys.has(t.key))return t;
   if(command.kind==="palette")return command.axis==="source"?
    {...t,paletteRow:t.paletteRow+command.delta}:
    {...t,paletteCol:t.paletteCol+command.delta};
   const number=t.number+command.delta*(command.kind==="period"?5:1);
   return {...t,number,dna:dnaFromPolitronNumber(number)};
  });
 }
 // Only displayed positions, shapes and colours matter to this score.
 return {...layout,tiles};
}
// One Evolve may score the same immutable state several times (candidate
// enumeration, selection and validation, plus deterministic regression twins).
// Memoize actual scores, never the chosen random-looking transition.
const debtScoreCache=new Map<string,Map<string,number>>();
const MAX_SCORING_SCENES=12;
function debtAfter(
 layout:KaleidoLayout,command:VisualCommand,
 baseline=kaleidoGuideCoherence(layout).debt
){
 const signature=kaleidoStateSignature(layout);
 let scores=debtScoreCache.get(signature);
 if(!scores){
  if(debtScoreCache.size>=MAX_SCORING_SCENES){
   const first=debtScoreCache.keys().next().value;
   if(first!==undefined)debtScoreCache.delete(first);
  }
  scores=new Map();
  debtScoreCache.set(signature,scores);
 }else{
  debtScoreCache.delete(signature);
  debtScoreCache.set(signature,scores);
 }
 const key=JSON.stringify(command);
 const cached=scores.get(key);
 if(cached!==undefined)return cached;
 const orbit=orbitOf(layout,command.subgroup,command.orbitId);
 if(!orbit)throw Error("Missing organic subgroup orbit");
 const value=baseline+kaleidoGuideDebtDelta(layout,
  previewVisible(layout,command),orbit.cells.map(c=>c.key));
 scores.set(key,value);
 return value;
}
function isGuidedVisual(
 layout:KaleidoLayout,command:VisualCommand,strictContext=false,
 baseline=kaleidoGuideCoherence(layout).debt
):boolean{
 const after=debtAfter(layout,command,baseline);
 if(after<=baseline+COHERENCE_EPS)return true;
 return !strictContext&&
  after<=KALEIDO_ORGANIC_COHERENCE_BUDGET+COHERENCE_EPS&&
  after-baseline<=KALEIDO_ORGANIC_MAX_DEBT_STEP+COHERENCE_EPS;
}
// Cache the admissible commands as well as their already-measured scores.
const guidedCandidateCache=new Map<string,VisualCommand[]>();
const MAX_CACHED_SCENES=32;
function guidedVisualCommands(layout:KaleidoLayout,strictContext=false){
 const key=kaleidoStateSignature(layout)+"|"+(strictContext?"guide":"organic");
 const cached=guidedCandidateCache.get(key);
 if(cached){
  guidedCandidateCache.delete(key);guidedCandidateCache.set(key,cached);
  return cached;
 }
 const options=visualCommands(layout);
 const baseline=kaleidoGuideCoherence(layout).debt;
 const allowed=options.filter(c=>isGuidedVisual(
  layout,c,strictContext,baseline));
 if(guidedCandidateCache.size>=MAX_CACHED_SCENES){
  const first=guidedCandidateCache.keys().next().value;
  if(first!==undefined)guidedCandidateCache.delete(first);
 }
 guidedCandidateCache.set(key,allowed);
 return allowed;
}
function choose(
 layout:KaleidoLayout,options:KaleidoOrganicCommand[],salt:string,
 strictContext=false
){
 if(!options.length)throw Error("No organic visible edit available");
 const baseline=kaleidoGuideCoherence(layout).debt;
 const scored=options.map(command=>({
  command,after:"subgroup" in command?
   debtAfter(layout,command,baseline):baseline
 }));
 const coherent=scored.filter(({after})=>after<=baseline+COHERENCE_EPS||
  (!strictContext&&after<=KALEIDO_ORGANIC_COHERENCE_BUDGET+COHERENCE_EPS&&
   after-baseline<=KALEIDO_ORGANIC_MAX_DEBT_STEP+COHERENCE_EPS));
 if(!coherent.length)throw Error("No symmetry-coherent visual edit available");
 const best=Math.min(...coherent.map(x=>x.after));
 // A guide change with a possible REPAIR should pick a repairing action,
 // rather than a neutral C2 edit just because small groups are weighted high.
 // The same preference encourages recovery when the art is over budget.
 const mustRepair=(strictContext||
  baseline>KALEIDO_ORGANIC_COHERENCE_BUDGET)&&best<baseline-.0001;
 const selected=mustRepair?
  coherent.filter(x=>x.after<=Math.min(baseline-.0001,best+.012)):
  coherent;
 const byCommand=new Map(selected.map(x=>[JSON.stringify(x.command),x.after]));
 const weight=(c:KaleidoOrganicCommand)=>{
  const subgroup="subgroup" in c?c.subgroup:layout.params.symmetry;
  const groupWeight=subgroup==="C2"||subgroup==="C3"?5:1;
  const kindWeight=c.kind==="orbit"?5:
   c.kind==="palette"?4:3;
  const delta=(byCommand.get(JSON.stringify(c))??baseline)-baseline;
  const preference=delta<-.001?2:delta>.001?1/(1+18*delta):1;
  return Math.max(1,Math.round(groupWeight*kindWeight*preference*10));
 };
 const sorted=selected.map(x=>x.command).sort((a,b)=>
  JSON.stringify(a).localeCompare(JSON.stringify(b)));
 let roll=hashWord(salt)%sorted.reduce((n,c)=>n+weight(c),0);
 for(const command of sorted){
  roll-=weight(command);
  if(roll<0)return command;
 }
 return sorted[sorted.length-1];
}
function applyVisible(layout:KaleidoLayout,
 command:KaleidoOrganicCommand){
 if(!("subgroup" in command))throw Error("Expected an organic visual edit");
 const orbit=orbitOf(layout,command.subgroup,command.orbitId);
 if(!orbit)throw Error("Missing organic subgroup orbit");
 const keys=new Set(orbit.cells.map(c=>c.key));
 const nextParams={...layout.params,generation:layout.params.generation+1};
 let tiles=layout.tiles.map(t=>({...t}));
 let restores=false;
 if(command.kind==="orbit"){
  if(command.action==="add"){
   const born=newborns(layout,orbit,command.subgroup);
   tiles=[...tiles,...born.tiles];restores=born.restores;
  }else tiles=tiles.filter(t=>!keys.has(t.key));
 }else{
  tiles=tiles.map(t=>{
   if(!keys.has(t.key))return t;
   if(command.kind==="palette")
    return {...t,...(command.axis==="source"?
     {paletteRow:t.paletteRow+command.delta}:
     {paletteCol:t.paletteCol+command.delta})};
   const number=t.number+command.delta*(command.kind==="period"?5:1);
   return {...t,number,dna:dnaFromPolitronNumber(number)};
  });
 }
 const next=rebuild(layout,nextParams,tiles,
  command.kind==="orbit"&&command.action==="add"?[...keys]:[]);
 const label=command.kind==="orbit"?
  command.action==="add"?"Nasce un motivo":"Scompare un motivo":
  command.kind==="palette"?"Palette locale":
  command.kind==="period"?"Periodo locale":"Gruppo locale";
 return {layout:next,visualKind:command.kind as OrganicVisualKind,
  affected:keys.size,restores,
  label:label+" "+command.subgroup,
  detail:keys.size+" tile · sottogruppo "+command.subgroup+
   " · anello "+orbit.ring+
   (restores?" · simmetria superiore ricomposta":"")};
}
/** A chosen organic step is deterministic, local, undoable and visible. */
export function applyKaleidoOrganicMutation(
 layout:KaleidoLayout,command:KaleidoOrganicCommand
):KaleidoMutationResult{
 const options=kaleidoOrganicCandidates(layout);
 if(!options.some(c=>JSON.stringify(c)===JSON.stringify(command)))
  throw Error("Organic mutation is unavailable for this composition");
 let visible:ReturnType<typeof applyVisible>;
 let after:KaleidoLayout;
 let contextLabel="";
 if(command.kind==="radius"){
  if(command.delta===-1&&outerOccupation(layout).length){
   const removal=shrinkRemoval(layout)!;
   visible=applyVisible(layout,removal);
   after=rebuild(visible.layout,{
    ...visible.layout.params,radius:layout.params.radius-1
   },visible.layout.tiles);
  }else{
   const stage=rebuild(layout,{...layout.params,
    radius:layout.params.radius+command.delta,
    generation:layout.params.generation+1},layout.tiles);
   const options=guidedVisualCommands(stage).filter(c=>isAdd(c)&&
    (command.delta<0||orbitOf(stage,c.subgroup,c.orbitId)?.ring===
     stage.params.radius));
   visible=applyVisible(stage,choose(stage,options,
    kaleidoStateSignature(layout)+"|radius|"+command.delta));
   after=visible.layout;
  }
  contextLabel="Raggio "+(command.delta>0?"+1":"−1");
 }else if(command.kind==="symmetry"||command.kind==="grammar"){
  const nextParams={...layout.params,generation:layout.params.generation+1,
   ...(command.kind==="symmetry"?{symmetry:command.to}:{family:command.to})};
  const stage=rebuild(layout,nextParams,layout.tiles);
  const options=guidedVisualCommands(stage,true).filter(c=>
   c.kind!=="orbit"||c.action==="add");
  visible=applyVisible(stage,choose(stage,options,
   kaleidoStateSignature(layout)+"|"+JSON.stringify(command),true));
  after=visible.layout;
  contextLabel=command.kind==="symmetry"?
   "Simmetria guida "+layout.params.symmetry+" → "+command.to:
   "Grammatica "+layout.params.family+" → "+command.to;
 }else{
  if(!("subgroup" in command)||!isGuidedVisual(layout,command))
   throw Error("Organic mutation exceeds the visual symmetry coherence budget");
  visible=applyVisible(layout,command);
  after=visible.layout;
 }
 // A context+visual macro-step advances one generation, not two.
 after={...after,params:{...after.params,
  generation:layout.params.generation+1}};
 const fromSignature=kaleidoStateSignature(layout);
 const toSignature=kaleidoStateSignature(after);
 const oldCoherence=kaleidoGuideCoherence(layout,after.params.symmetry);
 const newCoherence=kaleidoGuideCoherence(after);
 if(fromSignature===toSignature||after.tiles.length===0)
  throw Error("Organic evolution must change the visible artwork");
 const contextual=command.kind==="radius"||command.kind==="symmetry"||
  command.kind==="grammar";
 const kind=command.kind as KaleidoAtomicKind;
 return {layout:after,mutation:{
  generation:after.params.generation,kind,
  label:contextual?contextLabel+" · "+visible.label:visible.label,
  detail:(contextual?contextLabel+"; visibile: ":"")+visible.detail+
   " · simmetria effettiva "+kaleidoEffectiveSymmetry(after)+
   " · coerenza guida "+oldCoherence.percent+"% → "+newCoherence.percent+"%",
  affectedTiles:visible.affected,distance:1,
  primitiveEdits:contextual?2:1,visualKind:visible.visualKind,
  fromSignature,toSignature
 }};
}
export function kaleidoOrganicCandidates(layout:KaleidoLayout){
 const result:KaleidoOrganicCommand[]=[...guidedVisualCommands(layout)];
 if(layout.params.radius<KALEIDOSCOPE_MAX_RADIUS)
  result.push({kind:"radius",delta:1});
 if(layout.params.radius>1){
  const outer=outerOccupation(layout);
  if(outer.length?!!shrinkRemoval(layout):
   // Shrinking an empty annulus must still reveal one visible edit.
   guidedVisualCommands(rebuild(layout,{...layout.params,
    radius:layout.params.radius-1},layout.tiles)).some(isAdd))
   result.push({kind:"radius",delta:-1});
 }
 // Only advertise context edits if they can be coupled to a real
 // visible edit. A partially occupied subgroup may block some options.
 const canMakeVisible=(stage:KaleidoLayout)=>
  guidedVisualCommands(stage,true).some(c=>
   c.kind!=="orbit"||c.action==="add");
 for(const to of kaleidoAdjacentSymmetries(layout.params.symmetry)){
  const stage=rebuild(layout,{...layout.params,symmetry:to},layout.tiles);
  if(canMakeVisible(stage))result.push({kind:"symmetry",to});
 }
 if(canMakeVisible(layout))for(const to of KALEIDOSCOPE_FAMILIES)
  if(to!==layout.params.family)result.push({kind:"grammar",to});
 return result;
}
export function evolveKaleidoscopeOrganically(
 layout:KaleidoLayout,previous?:KaleidoMutationResult["mutation"]|null
){
 const candidates=kaleidoOrganicCandidates(layout);
 if(!candidates.length)throw Error("No organic evolution available");
 const seed=kaleidoStateSignature(layout)+"|"+layout.params.generation;
 const kinds=["orbit","palette","period","group","radius",
  "symmetry","grammar"] as const;
 const weights={orbit:7,palette:6,period:4,group:4,radius:2,
  symmetry:2,grammar:2};
 const available=kinds.filter(k=>candidates.some(c=>c.kind===k));
 let roll=hashWord(seed+"|kind")%
  available.reduce((n,k)=>n+weights[k],0);
 let kind:KaleidoAtomicKind=available[0];
 for(const k of available){
  roll-=weights[k];
  if(roll<0){kind=k;break;}
 }
 const subset=candidates.filter(c=>c.kind===kind);
 const selected=choose(layout,subset,seed+"|choice");
 let result=applyKaleidoOrganicMutation(layout,selected);
 if(previous&&subset.length>1&&
  result.mutation.toSignature===previous.fromSignature){
  for(const alternative of subset){
   if(JSON.stringify(alternative)===JSON.stringify(selected))continue;
   const next=applyKaleidoOrganicMutation(layout,alternative);
   if(next.mutation.toSignature!==previous.fromSignature){
    result=next;break;
   }
  }
 }
 return result;
}
