import {makeRCBoard,rcRing,rcRingCells,rcAxial,rcKey,rcCellCoordinates,type RCBoard}
 from "@/polytron/rc01Board";
import {RC01_SEAL_COUNT,type RCPawn,type RCManifestation} from "@/polytron/rc01Game";
import {LATIN_SOURCES,GREEK_DESTINATIONS,gradientPair} from "@/polytron/gradientPalettes";
import {groupOf} from "@/polytron/mindeleevLife";

export const RC02_RADIUS=2;
export const RC02_CENTER=rcKey(0,0);
export const RC02_VERSION=18;
export const RC02_INITIAL_NUMBERS=[1,2,3,4,5] as const;
export type RC02Tile=RCManifestation&{cellKey:string};
export type RC02Game={pawns:RCPawn[];home:RCPawn[];tiles:RC02Tile[];moves:number;lastAction:string};
export type RC02Assessment={
 allowed:boolean;reason:string;next:RC02Game|null;
 deposited:RC02Tile|null;recovered:RC02Tile|null;
 fusion?:{attacker:RCPawn;defender:RCPawn}
};

/** Reuse the RC01 stage and its exact width, nucleus and outer extent.
 * The radius-2 hull is 8 cell radii wide instead of 17. Inherited Home
 * positions are physical capture destinations; the Home roster is read-only.
 */
export function makeRC02Board(width:number,height:number):RCBoard{
 const original=makeRCBoard(width,height);
 const center=original.cells.find(c=>c.nucleus)!;
 const size=original.size*17/8;
 const cells=Array.from({length:RC02_RADIUS+1},(_,ring)=>
  rcRingCells(ring).map(pos=>{
   const offset=rcAxial(pos.q,pos.r,size);
   return {...pos,ring,nucleus:ring===0,key:rcKey(pos.q,pos.r),
    x:center.x+offset.x,y:center.y+offset.y};
  })).flat();
 return {...original,size,cells};
}
/** Radial tile orientation in the RC01 world frame (north = zero).
 * Clockwise rotation of the cell by 60 degrees rotates the tile by
 * -PI/3, exactly the convention of the artistic C6 generator.
 * The two radius-2 orbits have a 30-degree relative phase.
 */
export function rc02TileAngle(cell:{q:number;r:number}):number{
 if(cell.q===0&&cell.r===0)return 0;
 const p=rcAxial(cell.q,cell.r,1);
 return Math.atan2(-p.x,-p.y);
}
const manifestation=(p:RCManifestation):RCManifestation=>
 ({number:p.number,row:p.row,col:p.col});
const same=(a:RCManifestation,b:RCManifestation)=>
 a.number===b.number&&a.row===b.row&&a.col===b.col;
export const rc02ManifestationKey=(m:RCManifestation)=>[m.number,m.row,m.col].join(":");
// Stack order is top first. Preserve the palette-aware set: re-acquiring
// an already held triple promotes it to the top without creating a copy.
const addManifestation=(table:readonly RCManifestation[],m:RCManifestation)=>
 [manifestation(m),...table.filter(x=>!same(x,m))];

/** Sparse periodic projection, never used to determine move order. */
export function rc02PersonalPeriods(stack:readonly RCManifestation[]){
 const rows=new Map<number,number[][]>();
 stack.forEach((m,index)=>{
  const period=Math.floor((m.number-1)/5)+1,group=(m.number-1)%5;
  let groups=rows.get(period);
  if(!groups){groups=Array.from({length:5},()=>[]);rows.set(period,groups);}
  groups[group].push(index);
 });
 return [...rows].sort(([a],[b])=>a-b).map(([period,groups])=>({
  period,groups,filled:groups.filter(g=>g.length>0).length
 }));
}
const validManifestation=(m:RCManifestation)=>Number.isSafeInteger(m.number)&&m.number>=1&&
 Number.isInteger(m.row)&&m.row>=0&&m.row<LATIN_SOURCES.length&&
 Number.isInteger(m.col)&&m.col>=0&&m.col<GREEK_DESTINATIONS.length;
/** RC02 column-major enumeration: primary varies fastest, then secondary.
 * Retained for palette enumeration research; captures no longer increment it. */
const paletteAt=(index:number)=>{
 const rows=LATIN_SOURCES.length,cols=GREEK_DESTINATIONS.length;
 const n=((index%(rows*cols))+rows*cols)%(rows*cols);
 return {row:n%rows,col:Math.floor(n/rows)};
};
export function rc02NextPalette(m:RCManifestation){
 return paletteAt(m.col*LATIN_SOURCES.length+m.row+1);
}
/** Chromatica pairs the twelve primary and secondary color families by
 * index. Keep the original opening primary (Ruber), then cycle the diagonal.
 * Every primary and secondary occurs once in each twelve-Seal cycle. */
export function rc02SpawnPalette(seal:number){
 const count=Math.min(LATIN_SOURCES.length,GREEK_DESTINATIONS.length);
 const index=((2+seal-1)%count+count)%count;
 return {row:index,col:index};
}
function newPawn(seal:number):RCPawn{
 const table=RC02_INITIAL_NUMBERS.map(number=>({number,...rc02SpawnPalette(seal)}));
 return {seal,cellKey:RC02_CENTER,...table[0],manifestations:table};
}
export function initialRC02Game(fusionPlaytest=false):RC02Game{
 if(fusionPlaytest){
  // Explicit optional scenario, not a change to the standard first-period opening.
  const a=newPawn(1),d=newPawn(2);
  return {pawns:[{...a,number:3,cellKey:"1,0",manifestations:addManifestation(a.manifestations,a.manifestations[2])},
   {...d,number:3,cellKey:"2,0",manifestations:addManifestation(d.manifestations,d.manifestations[2])},newPawn(3)],
   home:[],tiles:[],moves:0,
   lastAction:"Fusion playtest · drag #1 (form 3) onto #2 (same number, different palette)."};
 }
 return {pawns:[newPawn(1)],home:[],tiles:[],moves:0,
  lastAction:"Move Polytron #1 from the nucleus to a neighbouring cell."};
}
export const rc02TileAt=(game:RC02Game,key:string)=>game.tiles.find(t=>t.cellKey===key);
export const rc02PawnAt=(game:RC02Game,key:string)=>game.pawns.find(p=>p.cellKey===key);
/** Personal tables are ordered, unique stacks of (number,row,col).
 * The first entry is ALWAYS the actual current manifestation. */
export function validateRC02Game(game:RC02Game,board:RCBoard):boolean{
 const keys=new Set(board.cells.map(c=>c.key));
 const all=[...game.pawns,...game.home];
 if(!game.pawns.length||game.pawns.length>keys.size||all.length>RC01_SEAL_COUNT||
  new Set(game.pawns.map(p=>p.cellKey)).size!==game.pawns.length||
  game.pawns.some(p=>!keys.has(p.cellKey))||game.home.some(p=>p.cellKey!=="")||
  (!rc02PawnAt(game,RC02_CENTER)&&all.length<RC01_SEAL_COUNT)||
  new Set(game.tiles.map(t=>t.cellKey)).size!==game.tiles.length||
  game.tiles.some(t=>!keys.has(t.cellKey)||t.cellKey===RC02_CENTER))
  return false;
 const ordered=all.sort((a,b)=>a.seal-b.seal);
 if(ordered.some((p,i)=>p.seal!==i+1||
  !p.manifestations.length||!same(p.manifestations[0],p)||
  new Set(p.manifestations.map(rc02ManifestationKey)).size!==p.manifestations.length||
  p.manifestations.some(m=>!validManifestation(m))))
  return false;
 const ready=rc02PawnAt(game,RC02_CENTER);
 if(ready){
  const palette=rc02SpawnPalette(ready.seal);
  if(ready.seal!==ordered.length||ready.number!==1||ready.manifestations.length!==5||
   ready.manifestations.some((m,i)=>m.number!==i+1||m.row!==palette.row||m.col!==palette.col))
   return false;
 }
 return game.tiles.every(validManifestation);
}
/** Empty/tiled destinations retain sowing/harvesting. Living destinations
 * require equal explicit Polytronic Numbers, regardless of palette.
 * Attacker occupies the destination, advances one period, and combines
 * its own primary with the defender's pre-capture secondary. Defender
 * moves to Home unchanged, including its entire personal table.
 * The attacker retains its previous entries.
 * The nucleus is excluded from both sides of fusion so it stays a source. */
export function assessRC02Move(game:RC02Game,source:string,target:string,board:RCBoard):RC02Assessment{
 const reject=(reason:string):RC02Assessment=>
  ({allowed:false,reason,next:null,deposited:null,recovered:null});
 const from=board.cells.find(c=>c.key===source),to=board.cells.find(c=>c.key===target);
 const p=rc02PawnAt(game,source);
 if(!from||!to||!p||rcRing(from.q-to.q,from.r-to.r)!==1)
  return reject("Choose one adjacent cell.");
 if(!validateRC02Game(game,board))return reject("Invalid manifestation state.");
 if(to.nucleus)return reject("The nucleus cannot be entered.");
 const defender=rc02PawnAt(game,target);
 if(defender){
  if(from.nucleus)return reject("Move out of the nucleus before a fusion.");
  if(p.number!==defender.number)
   return reject("Fusion requires the same current Polytronic Number.");
  const nextNumber=p.number+5;
  if(!Number.isSafeInteger(nextNumber))return reject("Polytronic number exceeds the safe integer range.");
  const a={number:nextNumber,row:p.row,col:defender.col};
  const attacker:RCPawn={...p,...a,cellKey:target,manifestations:addManifestation(p.manifestations,a)};
  const defended:RCPawn={...defender,cellKey:""};
  const next:RC02Game={...game,
   pawns:game.pawns.filter(q=>q.seal!==defender.seal).map(q=>q.seal===p.seal?attacker:q),
   home:[...game.home,defended],
   moves:game.moves+1,lastAction:"Fusion · G"+groupOf(p.number)+" · #"+p.seal+": "+p.number+" → "+a.number+
    " (+1 period) · "+gradientPair(a.row,a.col).name+" · #"+defender.seal+": "+defender.number+
    " · "+gradientPair(defender.row,defender.col).name+" → Home (unchanged)"};
  if(!validateRC02Game(next,board))return reject("Invalid fusion state.");
  return {allowed:true,reason:next.lastAction,next,deposited:null,recovered:null,fusion:{attacker,defender:defended}};
 }
 const recovered=rc02TileAt(game,target)??null;
 if(!recovered&&p.manifestations.length===1)
  return reject("Last manifestation: recover a tile instead.");
 const deposited=recovered?null:{...manifestation(p),cellKey:target};
 const table=recovered?addManifestation(p.manifestations,recovered):p.manifestations.slice(1);
 const current=table[0];
 const tiles=game.tiles.filter(t=>t.cellKey!==target);
 if(deposited)tiles.push(deposited);
 const pawns=game.pawns.map(q=>q.seal===p.seal?
  {...p,...current,cellKey:target,manifestations:table}:q);
 if(from.nucleus){
  const nextSeal=game.pawns.length+game.home.length+1;
  if(nextSeal<=RC01_SEAL_COUNT)pawns.push(newPawn(nextSeal));
 }
 const next:RC02Game={
  pawns,home:game.home,tiles,moves:game.moves+1,
  lastAction:"Polytron #"+p.seal+" · "+
   (deposited?"Deposit "+deposited.number+" · ":"")+
   (recovered?"Recover "+recovered.number+(p.manifestations.some(m=>same(m,recovered))?" (already held)":"")+" · ":"")+
   "Form "+current.number+" · "+gradientPair(current.row,current.col).name+" at "+rcCellCoordinates(to)
 };
 if(!validateRC02Game(next,board))return reject("Invalid manifestation state after move.");
 return {allowed:true,reason:next.lastAction,next,deposited,recovered};
}
export function moveRC02Pawn(game:RC02Game,source:string,target:string,board:RCBoard){
 return assessRC02Move(game,source,target,board).next;
}
