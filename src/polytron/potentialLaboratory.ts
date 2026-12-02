/**
 * Potential Laboratory v1 — PURE deterministic hexagonal field experiment.
 *
 * The artistic request is a separate, exactly symmetric source constellation.
 * Its fixed sources generate potentials on EVERY non-nuclear Mutatron cell.
 * A symmetric orbit quantizer converts those fields into ONE ideal response.
 * The ideal is a VIRTUAL projection: budget only constrains the response.
 *
 * This laboratory does not change Resonance scoring or settle ENERGY.
 */
import {
 kaleidoOrbits,type KaleidoLayout,type KaleidoSymmetry,type KaleidoTile
} from "@/polytron/kaleidoscopeGenerator";
import {rcRing} from "@/polytron/rc01Board";
import {intrinsicEnergy,groupOf,periodOf} from "@/polytron/mindeleevLife";
import {LATIN_SOURCES,GREEK_DESTINATIONS,oklab} from "@/polytron/gradientPalettes";
import {polytronChromaticaColorCount} from "@/polytron/polytronChromaticaUsage";
import {polytronGeometricallyEquivalent} from "@/polytron/polytronGeometricVisibility";

export type PotentialPawn={
 key:string;number:number;paletteRow:number;paletteCol:number
};
export type PotentialCell={
 key:string;q:number;r:number;ring:number;
 /** Signed potential after summing ALL other source tiles. */
 potential:number;
 groupScores:readonly number[];
 preferredGroup:number;preferredPeriod:number;
 paletteRow:number;paletteCol:number;
 occupied:boolean;
};
export type PotentialRequest={
 source:KaleidoLayout;
 cells:PotentialCell[];
 ideal:PotentialPawn[];
 idealEnergy:number;
 complexity:number;
 /** Selection threshold applied to the entire symmetry orbit. */
 threshold:number;
};
export type PotentialQuality={
 total:number;local:number;interactions:number;symmetry:number;
 /** 0..1; ideal projection scores exactly 100. */
 fraction:number;
};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const hexDist=(a:{q:number;r:number},b:{q:number;r:number})=>
 rcRing(a.q-b.q,a.r-b.r);
/** Short-distance activation and broader inhibition, D6 invariant. */
export function potentialKernel(distance:number):number{
 if(distance===0)return 0; // OTHER cells; no self-excitation
 if(distance===1)return 1;
 if(distance===2)return -.28;
 if(distance===3)return -.12;
 if(distance===4)return -.045;
 return distance<=6?-.015:0;
}
const sqr=(v:number)=>v*v;
const SOURCE_LABS=LATIN_SOURCES.map(c=>oklab(c.hex));
const DEST_LABS=GREEK_DESTINATIONS.map(c=>oklab(c.hex));
const nearest=(v:readonly number[],colors:readonly (readonly number[])[])=>{
 let best=0,bestDistance=Infinity;
 for(let i=0;i<colors.length;i++){
  const d=colors[i].reduce((sum,x,j)=>sum+sqr(x-v[j]),0);
  if(d<bestDistance-1e-12){bestDistance=d;best=i;}
 }
 return best;
};
function sourceStrength(t:KaleidoTile){
 // Every source property influences intensity, but retains sixfold symmetry.
 const g=groupOf(t.number),p=periodOf(t.number);
 return 1+.06*g+.045*p+.014*Math.abs(t.paletteRow-t.paletteCol);
}
type RawCell={
 cell:KaleidoLayout["cells"][number];potential:number;
 votes:number[];periodWeighted:number;weight:number;
 sourceLab:number[];destLab:number[]
};
function rawField(layout:KaleidoLayout):RawCell[]{
 return layout.cells.filter(c=>c.ring>0).map(cell=>{
  const votes=[0,0,0,0,0],sourceLab=[0,0,0],destLab=[0,0,0];
  let potential=0,periodWeighted=0,weight=0;
  for(const tile of layout.tiles){
   const distance=hexDist(cell,tile);
   const kernel=potentialKernel(distance);
   if(kernel===0)continue;
   const charge=sourceStrength(tile);
   potential+=kernel*charge;
   // Quantization uses the activating contributors. Inhibitors affect
   // occupancy but don't create unstable negative categorical probabilities.
   const influence=Math.max(0,kernel)*charge;
   if(!influence)continue;
   const group=groupOf(tile.number);
   for(let g=1;g<=5;g++)
    votes[g-1]+=influence*(g===group?1:.11/(1+Math.abs(g-group)));
   periodWeighted+=influence*periodOf(tile.number);
   for(let d=0;d<3;d++){
    sourceLab[d]+=influence*SOURCE_LABS[tile.paletteRow][d];
    destLab[d]+=influence*DEST_LABS[tile.paletteCol][d];
   }
   weight+=influence;
  }
  return {cell,potential,votes,periodWeighted,weight,sourceLab,destLab};
 });
}
const average=(arr:RawCell[],name:"sourceLab"|"destLab",weight:number)=>
 [0,1,2].map(d=>arr.reduce((s,c)=>s+c[name][d],0)/Math.max(weight,1e-9));
/**
 * Deterministic field -> quantized ideal response.
 * Entire C2/C3/C6/D6 orbits are quantized together: there are no key-based
 * tie breaks that would create a spurious asymmetric ideal.
 */
export function calculatePotentialRequest(
 source:KaleidoLayout,complexity=2
):PotentialRequest{
 if(!Number.isInteger(complexity)||complexity<1||complexity>5)
  throw Error("Potential complexity must be between 1 and 5");
 const symmetry:KaleidoSymmetry=source.params.symmetry;
 const rows=rawField(source);
 const byKey=new Map(rows.map(row=>[row.cell.key,row]));
 const orbits=kaleidoOrbits(source.cells,symmetry).filter(o=>o.ring>0);
 const scored=orbits.map(orbit=>{
  const members=orbit.cells.map(c=>byKey.get(c.key)!);
  const mean=members.reduce((s,c)=>s+c.potential,0)/members.length;
  return {orbit,members,mean};
 }).sort((a,b)=>b.mean-a.mean||a.orbit.id.localeCompare(b.orbit.id));
 const maximum=Math.max(0,...scored.map(x=>x.mean));
 const threshold=Math.max(.16,maximum*.47);
 const capacity=Math.min(18,6+complexity*3);
 const selected=new Set<string>();
 let used=0;
 for(const entry of scored){
  if(entry.mean<threshold&&used>0)continue;
  if(used+entry.orbit.cells.length>capacity&&used>0)continue;
  for(const c of entry.orbit.cells)selected.add(c.key);
  used+=entry.orbit.cells.length;
  if(used>=capacity)break;
 }
 // Even a very inhibitory source constellation yields one nonempty orbit.
 if(!used&&scored.length)for(const c of scored[0].orbit.cells)
  selected.add(c.key);
 const result:PotentialCell[]=[];
 for(const entry of scored){
  const n=entry.members.length;
  const sumWeights=entry.members.reduce((s,c)=>s+c.weight,0);
  const votes=[0,1,2,3,4].map(g=>
   entry.members.reduce((s,c)=>s+c.votes[g],0));
  // Stable deterministic tie-break; all members share the same target.
  let group=1;
  for(let g=2;g<=5;g++)if(votes[g-1]>votes[group-1]+1e-12)group=g;
  const averagePeriod=sumWeights?
   entry.members.reduce((s,c)=>s+c.periodWeighted,0)/sumWeights:2;
  const period=clamp(Math.round(averagePeriod+.85*(complexity-1)),1,15);
  const sourceRow=sumWeights?
   nearest(average(entry.members,"sourceLab",sumWeights),SOURCE_LABS):
   (source.tiles[0]?.paletteRow??4);
  const destRow=sumWeights?
   nearest(average(entry.members,"destLab",sumWeights),DEST_LABS):
   (source.tiles[0]?.paletteCol??4);
  for(const member of entry.members){
   result.push({
    key:member.cell.key,q:member.cell.q,r:member.cell.r,
    ring:member.cell.ring,potential:entry.mean,
    groupScores:votes.map(x=>x/n),
    preferredGroup:group,preferredPeriod:period,
    paletteRow:sourceRow,paletteCol:destRow,
    occupied:selected.has(member.cell.key)
   });
  }
 }
 const cells=result.sort((a,b)=>a.ring-b.ring||a.key.localeCompare(b.key));
 const ideal:PotentialPawn[]=cells.filter(c=>c.occupied).map(c=>({
  key:c.key,number:5*(c.preferredPeriod-1)+c.preferredGroup,
  paletteRow:c.paletteRow,paletteCol:c.paletteCol
 }));
 return {source,cells,ideal,
  idealEnergy:potentialCommittedEnergy(ideal),complexity,threshold};
}
export function potentialCommittedEnergy(pawns:readonly PotentialPawn[]){
 return pawns.reduce((sum,p)=>sum+intrinsicEnergy(p.number,0),0);
}
export function potentialBudget(idealEnergy:number,percent:number){
 if(!Number.isFinite(idealEnergy)||idealEnergy<0||
  !Number.isFinite(percent)||percent<20||percent>100)
  throw Error("Invalid potential budget");
 return Math.floor(idealEnergy*percent/100);
}
const colorAffinity=(axis:"source"|"destination",a:number,b:number)=>{
 if(a===b)return 1;
 const labs=axis==="source"?SOURCE_LABS:DEST_LABS;
 const da=labs[a],db=labs[b];
 return clamp(1-Math.hypot(...da.map((x,i)=>x-db[i]))/.34,0,1);
};
const sameVisualGeometry=(a:number,b:number)=>
 a===b||polytronGeometricallyEquivalent(a,b)===true;
function localMatch(p:PotentialPawn|undefined,ideal:PotentialPawn){
 if(!p)return 0;
 const ga=groupOf(p.number),gb=groupOf(ideal.number);
 const group=ga===gb?1:.18;
 const period=Math.exp(-.37*Math.abs(periodOf(p.number)-
  periodOf(ideal.number)));
 const geometry=sameVisualGeometry(p.number,ideal.number)?1:
  .55*group+.45*period;
 const initialColor=colorAffinity("source",p.paletteRow,ideal.paletteRow);
 const idealColors=polytronChromaticaColorCount(ideal.number)??2;
 const actualColors=polytronChromaticaColorCount(p.number)??2;
 // A monochrome Polytron never displays its final endpoint. Its score
 // cannot change when the user edits a colour the geometry does not use.
 const finalColor=idealColors<=1?1:actualColors<=1?.35:
  colorAffinity("destination",p.paletteCol,ideal.paletteCol);
 const palette=.6*initialColor+.4*finalColor;
 return .12+.25*group+.21*period+.18*palette+.24*geometry;
}
/**
 * Joint quality: independent local compromises, cooperative pair relations,
 * and group-orbit symmetry. Not a simple cost-sorted knapsack objective.
 * The ideal solution yields exactly 100; off-target pawn placements cost
 * quality and can nonetheless help structural synergies when appropriate.
 */
export function scorePotentialResponse(
 request:PotentialRequest,pawns:readonly PotentialPawn[]
):PotentialQuality{
 const playable=new Set(request.source.cells.filter(c=>c.ring>0).map(c=>c.key));
 if(pawns.some(p=>!playable.has(p.key)||!Number.isInteger(p.number)||
  p.number<1||!Number.isInteger(p.paletteRow)||p.paletteRow<0||
  p.paletteRow>=12||!Number.isInteger(p.paletteCol)||p.paletteCol<0||
  p.paletteCol>=12)||new Set(pawns.map(p=>p.key)).size!==pawns.length)
  throw Error("Invalid potential response");
 const ideal=new Map(request.ideal.map(p=>[p.key,p]));
 const current=new Map(pawns.map(p=>[p.key,p]));
 if(!ideal.size)return {total:0,local:0,interactions:0,symmetry:0,fraction:0};
 let local=0;
 const matching=new Map<string,number>();
 for(const t of request.ideal){
  const match=localMatch(current.get(t.key),t);
  matching.set(t.key,match);local+=match;
 }
 local/=ideal.size;
 // Pair score is nonseparable: losing a partner loses its cooperative gain.
 const idealPairs:[PotentialPawn,PotentialPawn][]=[];
 const cells=new Map(request.source.cells.map(c=>[c.key,c]));
 for(let i=0;i<request.ideal.length;i++)
  for(let j=i+1;j<request.ideal.length;j++){
   const a=request.ideal[i],b=request.ideal[j];
   if(hexDist(cells.get(a.key)!,cells.get(b.key)!)<=2)
    idealPairs.push([a,b]);
  }
 const interactions=idealPairs.length?idealPairs.reduce((sum,[a,b])=>{
  const pa=current.get(a.key),pb=current.get(b.key);
  if(!pa||!pb)return sum;
  const harmony=(groupOf(pa.number)===groupOf(pb.number))===
   (groupOf(a.number)===groupOf(b.number));
  const coupling=harmony?1:.42;
  // Pair quality depends on BOTH participants and their mutual relation.
  return sum+Math.sqrt(matching.get(a.key)!*matching.get(b.key)!)*coupling;
 },0)/idealPairs.length:local;
 let symmetrySum=0,count=0;
 for(const orbit of kaleidoOrbits(request.source.cells,
  request.source.params.symmetry).filter(o=>o.ring>0)){
  const desired=orbit.cells.filter(c=>ideal.has(c.key));
  if(!desired.length)continue;
  const responders=desired.map(c=>current.get(c.key)).filter(
   (p):p is PotentialPawn=>!!p);
  const completion=responders.length/desired.length;
  // Diverse downgraded subgroup choices are strategically more costly
  // than the same downgrade applied consistently to an entire orbit.
  const groups=new Map<string,number>();
  for(const p of responders){
   const k=groupOf(p.number)+":"+
    (Math.abs(p.paletteRow-(ideal.get(p.key)?.paletteRow??0))<2?"matched":"changed");
   groups.set(k,(groups.get(k)??0)+1);
  }
  const coherence=responders.length?
   Math.max(...groups.values())/responders.length:0;
  symmetrySum+=completion*completion*(.45+.55*coherence);
  count++;
 }
 const symmetry=count?symmetrySum/count:0;
 const stray=pawns.filter(p=>!ideal.has(p.key)).length;
 const fraction=clamp(.65*local+.23*interactions+.12*symmetry-
  .035*stray/ideal.size,0,1);
 return {total:Math.round(1000*fraction)/10,
  local:Math.round(1000*local)/10,
  interactions:Math.round(1000*interactions)/10,
  symmetry:Math.round(1000*symmetry)/10,
  fraction};
}
