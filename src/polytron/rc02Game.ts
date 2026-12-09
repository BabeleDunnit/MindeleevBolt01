import {makeRCBoard,rcRing,rcRingCells,rcAxial,rcKey,rcCellCoordinates,type RCBoard}
 from "@/polytron/rc01Board";
import {RC01_SEAL_COUNT,type RCPawn,type RCManifestation} from "@/polytron/rc01Game";

export const RC02_RADIUS=2;
export const RC02_CENTER=rcKey(0,0);
export const RC02_VERSION=3;
export const RC02_INITIAL_NUMBERS=[1,2,3,4,5] as const;
export type RC02Tile=RCManifestation&{cellKey:string};
export type RC02Game={pawns:RCPawn[];tiles:RC02Tile[];moves:number;lastAction:string};
export type RC02Assessment={
 allowed:boolean;reason:string;next:RC02Game|null;
 deposited:RC02Tile|null;recovered:RC02Tile|null
};

/** Reuse the RC01 stage and its exact width, nucleus and outer extent.
 * The radius-2 hull is 8 cell radii wide instead of 17. No Home is used.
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
const manifestation=(p:RCManifestation):RCManifestation=>
 ({number:p.number,row:p.row,col:p.col});
const same=(a:RCManifestation,b:RCManifestation)=>
 a.number===b.number&&a.row===b.row&&a.col===b.col;
function newPawn(seal:number):RCPawn{
 const table=RC02_INITIAL_NUMBERS.map(number=>({number,row:2,col:4}));
 return {seal,cellKey:RC02_CENTER,...table[0],manifestations:table};
}
export function initialRC02Game():RC02Game{
 return {pawns:[newPawn(1)],tiles:[],moves:0,
  lastAction:"Move Polytron #1 from the nucleus to a neighbouring cell."};
}
export const rc02TileAt=(game:RC02Game,key:string)=>game.tiles.find(t=>t.cellKey===key);
export const rc02PawnAt=(game:RC02Game,key:string)=>game.pawns.find(p=>p.cellKey===key);
/** A manifestation is an individual transferable token. Identical tokens may
 * coexist in a personal table after harvesting a neutral tile; do not deduplicate. */
export function validateRC02Game(game:RC02Game,board:RCBoard):boolean{
 const keys=new Set(board.cells.map(c=>c.key));
 if(!game.pawns.length||game.pawns.length>Math.min(keys.size,RC01_SEAL_COUNT)||
  new Set(game.pawns.map(p=>p.cellKey)).size!==game.pawns.length||
  !rc02PawnAt(game,RC02_CENTER)||
  new Set(game.tiles.map(t=>t.cellKey)).size!==game.tiles.length||
  game.tiles.some(t=>!keys.has(t.cellKey)||t.cellKey===RC02_CENTER))
  return false;
 const ordered=[...game.pawns].sort((a,b)=>a.seal-b.seal);
 if(ordered.some((p,i)=>p.seal!==i+1||!keys.has(p.cellKey)||
  !p.manifestations.length||!p.manifestations.some(m=>same(m,p))||
  p.manifestations.some((m,j)=>j>0&&p.manifestations[j-1].number>m.number)))
  return false;
 const ready=ordered[ordered.length-1];
 if(ready.cellKey!==RC02_CENTER||ready.number!==1||ready.manifestations.length!==5||
  ready.manifestations.some((m,i)=>m.number!==i+1||m.row!==2||m.col!==4))
  return false;
 const all=[...game.pawns.flatMap(p=>p.manifestations),...game.tiles];
 return all.length===5*game.pawns.length&&all.every(m=>
  Number.isInteger(m.number)&&m.number>=1&&m.number<=5&&m.row===2&&m.col===4)&&
  RC02_INITIAL_NUMBERS.every(n=>all.filter(m=>m.number===n).length===game.pawns.length);
}
/** Only the selected living identity moves. On a free destination sow ONE
 * current token, on a tiled destination harvest ONE neutral token.
 * The last token may not be sown. Living pieces block destinations; no captures.
 * The next permanent identity is supplied at the nucleus on completed departure. */
export function assessRC02Move(game:RC02Game,source:string,target:string,board:RCBoard):RC02Assessment{
 const reject=(reason:string):RC02Assessment=>
  ({allowed:false,reason,next:null,deposited:null,recovered:null});
 const from=board.cells.find(c=>c.key===source),to=board.cells.find(c=>c.key===target);
 const p=rc02PawnAt(game,source);
 if(!from||!to||!p||rcRing(from.q-to.q,from.r-to.r)!==1)
  return reject("Choose one adjacent cell.");
 if(!validateRC02Game(game,board))return reject("Invalid manifestation state.");
 if(to.nucleus)return reject("The nucleus cannot be entered.");
 if(rc02PawnAt(game,target))return reject("Another Polytron occupies this cell.");
 const recovered=rc02TileAt(game,target)??null;
 if(!recovered&&p.manifestations.length===1)
  return reject("Last manifestation: recover a tile instead.");
 const deposited=recovered?null:{...manifestation(p),cellKey:target};
 const table=[...p.manifestations];
 const index=table.findIndex(m=>same(m,p));
 if(deposited)table.splice(index,1);
 if(recovered)table.push(manifestation(recovered));
 table.sort((a,b)=>a.number-b.number);
 const current=recovered?manifestation(recovered):table[index]??table[0];
 const tiles=game.tiles.filter(t=>t.cellKey!==target);
 if(deposited)tiles.push(deposited);
 const pawns=game.pawns.map(q=>q.seal===p.seal?
  {...p,...current,cellKey:target,manifestations:table}:q);
 if(from.nucleus){
  const nextSeal=Math.max(...pawns.map(q=>q.seal))+1;
  if(nextSeal>RC01_SEAL_COUNT)return reject("No further Polytron identities remain.");
  pawns.push(newPawn(nextSeal));
 }
 const next:RC02Game={
  pawns,tiles,moves:game.moves+1,
  lastAction:"Polytron #"+p.seal+" · "+
   (deposited?"Deposit "+deposited.number+" · ":"")+
   (recovered?"Recover "+recovered.number+" · ":"")+
   "Form "+current.number+" at "+rcCellCoordinates(to)
 };
 if(!validateRC02Game(next,board))return reject("Move would violate manifestation conservation.");
 return {allowed:true,reason:next.lastAction,next,deposited,recovered};
}
export function moveRC02Pawn(game:RC02Game,source:string,target:string,board:RCBoard){
 return assessRC02Move(game,source,target,board).next;
}
