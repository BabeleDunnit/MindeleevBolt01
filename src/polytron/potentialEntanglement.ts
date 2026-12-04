/**
 * Potential Laboratory — orbital entanglement.
 *
 * A complete orbit of the currently chosen guide is ONE physical decision:
 * remove, alter, restore or move one member -> all its symmetric twins act.
 * The entangled identity is the intersection of orbit, Polytronic NUMBER and
 * the complete Chromatica palette. No hidden purchases or ENERGY debits.
 *
 * A MOVE uses an equivariant group action (including mirrors for D6).
 * If a source stabilizer maps the requested target in inconsistent ways,
 * the move is refused rather than silently breaking symmetry.
 */
import {
 kaleidoOrbits,kaleidoTransform,type KaleidoLayout,type KaleidoOrbit,
 type KaleidoPoint
} from "@/polytron/kaleidoscopeGenerator";
import {rcKey} from "@/polytron/rc01Board";
import {intrinsicEnergy} from "@/polytron/mindeleevLife";
import {polytronChromaticaColorCount} from "@/polytron/polytronChromaticaUsage";
import type {PotentialPawn} from "@/polytron/potentialLaboratory";

export type PotentialEntangledAction=
 | {kind:"remove"}
 | {kind:"number";number:number}
 | {kind:"palette";row:number;col:number}
 | {kind:"move";destination:string}
 | {kind:"restore";ideal:readonly PotentialPawn[]};
export type PotentialEntangledResult={
 pawns:PotentialPawn[];
 /** Positions whose Polytrons were affected before the action. */
 members:string[];
 /** Positions of those Polytrons after the action, if any. */
 destinations:string[];
 /** Positive = freed ENERGY, negative = more capacity committed. */
 freedEnergy:number;
 groupSize:number;
};
const sameType=(a:PotentialPawn,b:PotentialPawn)=>
 a.number===b.number&&a.paletteRow===b.paletteRow&&
 a.paletteCol===b.paletteCol;
const keySort=(a:PotentialPawn,b:PotentialPawn)=>a.key.localeCompare(b.key);
function orbitFor(layout:KaleidoLayout,key:string):KaleidoOrbit{
 const orbit=kaleidoOrbits(layout.cells,layout.params.symmetry)
  .find(x=>x.ring>0&&x.cells.some(c=>c.key===key));
 if(!orbit)throw Error("La cella non appartiene a un’orbita giocabile");
 return orbit;
}
function twins(layout:KaleidoLayout,pawns:readonly PotentialPawn[],key:string){
 const orbit=orbitFor(layout,key);
 const byKey=new Map(pawns.map(p=>[p.key,p]));
 const base=byKey.get(key);
 if(!base)throw Error("Nessun Polytrone nella cella selezionata");
 const members=orbit.cells.map(c=>byKey.get(c.key));
 // A complete, uniform orbit is required; otherwise an isolated edit could
 // create a visually asymmetric end state and a misleading ENERGY change.
 if(members.some(p=>!p||!sameType(p,base)))
  throw Error("Entanglement non valido: l’orbita non è completa e omogenea");
 return {orbit,members:members as PotentialPawn[]};
}
/** Empty for cells without a pawn or incomplete/nonidentical orbit. */
export function potentialEntangledGroup(
 layout:KaleidoLayout,pawns:readonly PotentialPawn[],key:string
):PotentialPawn[]{
 try{return twins(layout,pawns,key).members.sort(keySort);}
 catch{return [];}
}
function moveMapping(
 layout:KaleidoLayout,pawns:readonly PotentialPawn[],
 key:string,destination:string
):Map<string,string>{
 const {orbit}=twins(layout,pawns,key);
 const dest=layout.cells.find(c=>c.key===destination&&c.ring>0);
 const start=layout.cells.find(c=>c.key===key&&c.ring>0);
 if(!dest||!start)throw Error("Destinazione fuori dal Mutatron");
 if(pawns.some(p=>p.key===destination))
  throw Error("La destinazione è occupata");
 const destOrbit=orbitFor(layout,destination);
 if(destOrbit.cells.length!==orbit.cells.length)
  throw Error("Orbite incompatibili: serve una destinazione simmetrica");
 const occupied=new Set(pawns.map(p=>p.key));
 const possible=new Map<string,Set<string>>();
 for(const cell of orbit.cells)possible.set(cell.key,new Set());
 const mirrors=layout.params.symmetry==="D6"?[false,true]:[false];
 const rotations=layout.params.symmetry==="C2"?[0,3]:
  layout.params.symmetry==="C3"?[0,2,4]:[0,1,2,3,4,5];
 for(const mirror of mirrors)for(const rotation of rotations){
  const a=kaleidoTransform(start,rotation,mirror);
  const targetKey=rcKey(a.q,a.r);
  const destinations=possible.get(targetKey);
  if(!destinations)continue;
  const to=kaleidoTransform(dest,rotation,mirror);
  destinations.add(rcKey(to.q,to.r));
 }
 const result=new Map<string,string>();
 for(const [from,choices] of possible){
  if(choices.size!==1)
   throw Error("Spostamento ambiguo: romperebbe l’entanglement");
  const to=[...choices][0];
  if(occupied.has(to))
   throw Error("Una delle destinazioni simmetriche è occupata");
  result.set(from,to);
 }
 const destKeys=new Set(destOrbit.cells.map(c=>c.key));
 if(new Set(result.values()).size!==orbit.cells.length||
  [...result.values()].some(to=>!destKeys.has(to)))
  throw Error("Lo spostamento non conserva l’orbita simmetrica");
 return result;
}
export function potentialEntangledMoveTargets(
 layout:KaleidoLayout,pawns:readonly PotentialPawn[],key:string
):string[]{
 if(!potentialEntangledGroup(layout,pawns,key).length)return [];
 return layout.cells.filter(c=>c.ring>0&&!pawns.some(p=>p.key===c.key))
  .filter(c=>{
   try{moveMapping(layout,pawns,key,c.key);return true;}
   catch{return false;}
  }).map(c=>c.key);
}
export function potentialEntangledAction(
 layout:KaleidoLayout,pawns:readonly PotentialPawn[],key:string,
 action:PotentialEntangledAction
):PotentialEntangledResult{
 const before=pawns.reduce((n,p)=>n+intrinsicEnergy(p.number,0),0);
 if(new Set(pawns.map(p=>p.key)).size!==pawns.length)
  throw Error("La plancia contiene due Polytroni sulla stessa cella");
 let members:PotentialPawn[];
 let next:PotentialPawn[];
 let destinations:string[];
 if(action.kind==="restore"){
  const wanted=twins(layout,action.ideal,key).members;
  const positions=new Set(wanted.map(p=>p.key));
  const existing=pawns.filter(p=>positions.has(p.key));
  if(existing.length!==0&&existing.length!==wanted.length)
   throw Error("Ripristino parziale incompatibile con l’entanglement");
  if(existing.length===wanted.length&&
   !existing.every(p=>sameType(p,existing[0])))
   throw Error("I Polytroni collegati non sono omogenei");
  members=existing;
  next=pawns.filter(p=>!positions.has(p.key)).concat(wanted.map(p=>({...p})));
  destinations=wanted.map(p=>p.key);
 }else{
  members=twins(layout,pawns,key).members;
  const positions=new Set(members.map(p=>p.key));
  if(action.kind==="remove"){
   next=pawns.filter(p=>!positions.has(p.key));
   destinations=[];
  }else if(action.kind==="move"){
   const mapping=moveMapping(layout,pawns,key,action.destination);
   next=pawns.map(p=>mapping.has(p.key)?
    {...p,key:mapping.get(p.key)!}:p);
   destinations=[...mapping.values()];
  }else if(action.kind==="number"){
   if(!Number.isSafeInteger(action.number)||action.number<1)
    throw Error("Numero polytronico non valido");
   next=pawns.map(p=>positions.has(p.key)?
    {...p,number:action.number}:p);
   destinations=[...positions];
  }else{
   if(!Number.isInteger(action.row)||action.row<0||action.row>11||
    !Number.isInteger(action.col)||action.col<0||action.col>11)
    throw Error("Palette non valida");
   const old=members[0];
   if(old.paletteRow===action.row&&old.paletteCol!==action.col&&
    polytronChromaticaColorCount(old.number)===1)
    throw Error("Il colore finale è invisibile su un Polytrone monocromatico");
   next=pawns.map(p=>positions.has(p.key)?
    {...p,paletteRow:action.row,paletteCol:action.col}:p);
   destinations=[...positions];
  }
 }
 if(new Set(next.map(p=>p.key)).size!==next.length)
  throw Error("L’azione simmetrica sovrappone due Polytroni");
 const after=next.reduce((n,p)=>n+intrinsicEnergy(p.number,0),0);
 return {
  pawns:next.sort(keySort),members:members.map(p=>p.key),
  destinations,freedEnergy:before-after,
  groupSize:members.length||destinations.length
 };
}
/** A/B measurement: initial independent decisions vs orbital entanglement. */
export function potentialDecisionCounts(
 layout:KaleidoLayout,pawns:readonly PotentialPawn[]
){
 const visited=new Set<string>();
 let entangled=0;
 for(const p of pawns){
  if(visited.has(p.key))continue;
  const group=potentialEntangledGroup(layout,pawns,p.key);
  if(group.length){
   entangled++;
   for(const twin of group)visited.add(twin.key);
  }else{
   entangled++;visited.add(p.key);
  }
 }
 return {independent:pawns.length,entangled};
}
