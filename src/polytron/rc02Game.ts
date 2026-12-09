import {makeRCBoard,rcRing,rcRingCells,rcAxial,rcKey,rcCellCoordinates,type RCBoard}
 from "@/polytron/rc01Board";
import type {RCPawn,RCManifestation} from "@/polytron/rc01Game";

export const RC02_RADIUS=2;
export const RC02_CENTER=rcKey(0,0);
export const RC02_VERSION=2;
export const RC02_INITIAL_NUMBERS=[1,2,3,4,5] as const;
export type RC02Tile=RCManifestation&{cellKey:string};
export type RC02Game={pawn:RCPawn;tiles:RC02Tile[];moves:number;lastAction:string};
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
export function initialRC02Game():RC02Game{
 const table=RC02_INITIAL_NUMBERS.map(number=>({number,row:2,col:4}));
 return {
  pawn:{seal:1,cellKey:RC02_CENTER,...table[0],manifestations:table},
  tiles:[],moves:0,lastAction:"Move the Polytron from the nucleus to a neighbouring cell."
 };
}
export const rc02TileAt=(game:RC02Game,key:string)=>game.tiles.find(t=>t.cellKey===key);
export function validateRC02Game(game:RC02Game,board:RCBoard):boolean{
 const p=game.pawn,keys=new Set(board.cells.map(c=>c.key));
 if(p.seal!==1||!keys.has(p.cellKey)||
  (p.manifestations.length?!p.manifestations.some(m=>same(m,p)):p.number!==0)||
  (p.cellKey===RC02_CENTER&&(game.moves!==0||game.tiles.length!==0))||
  new Set(game.tiles.map(t=>t.cellKey)).size!==game.tiles.length||
  game.tiles.some(t=>!keys.has(t.cellKey)||t.cellKey===RC02_CENTER))
  return false;
 const all=[...p.manifestations,...game.tiles];
 return all.length===RC02_INITIAL_NUMBERS.length&&
  [...all].sort((a,b)=>a.number-b.number).every((m,i)=>
   m.number===RC02_INITIAL_NUMBERS[i]&&m.row===2&&m.col===4)&&
  p.manifestations.every((m,i)=>i===0||p.manifestations[i-1].number<m.number);
}
/** Destination sowing and harvesting. A move onto an empty cell transfers
 * the explicit manifestation to a tile UNDER the living Polytron, including
 * the first move out of the nucleus. A move onto a tile transfers only that
 * tile back into the personal table. Nothing is deposited at departure.
 * The next held number follows ascending table order, cycling to the first
 * remaining number if necessary. Number 0 is an internal sentinel for the
 * exhausted identity, not a polytronic manifestation. Exhaustion is terminal.
 */
export function assessRC02Move(game:RC02Game,source:string,target:string,board:RCBoard):RC02Assessment{
 const reject=(reason:string):RC02Assessment=>
  ({allowed:false,reason,next:null,deposited:null,recovered:null});
 const from=board.cells.find(c=>c.key===source),to=board.cells.find(c=>c.key===target);
 if(!from||!to||source!==game.pawn.cellKey||rcRing(from.q-to.q,from.r-to.r)!==1)
  return reject("Choose one adjacent cell.");
 if(!validateRC02Game(game,board))return reject("Invalid manifestation state.");
 const p=game.pawn;
 if(to.nucleus)return reject("The nucleus cannot be entered.");
 if(!p.manifestations.length)return reject("No manifestations remain. The Polytron cannot move.");
 const recovered=rc02TileAt(game,target)??null;
 const deposited=recovered?null:{...manifestation(p),cellKey:target};
 const remaining=p.manifestations.filter(m=>!deposited||!same(m,deposited));
 const table=[...remaining,...(recovered?[manifestation(recovered)]:[])]
  .sort((a,b)=>a.number-b.number);
 const current=recovered?manifestation(recovered):
  (table.find(m=>m.number>p.number)??table[0]??{number:0,row:p.row,col:p.col});
 const tiles=game.tiles.filter(t=>t.cellKey!==target);
 if(deposited)tiles.push(deposited);
 const next:RC02Game={
  pawn:{...p,...current,cellKey:target,manifestations:table},
  tiles,moves:game.moves+1,
  lastAction:(deposited?"Deposit #"+deposited.number+" · ":"")+
   (recovered?"Recover #"+recovered.number+" · ":"")+
   (current.number?"Form #"+current.number:"No manifestations remaining")+" at "+rcCellCoordinates(to)
 };
 if(!validateRC02Game(next,board))return reject("Move would violate manifestation conservation.");
 return {allowed:true,reason:next.lastAction,next,deposited,recovered};
}
export function moveRC02Pawn(game:RC02Game,source:string,target:string,board:RCBoard){
 return assessRC02Move(game,source,target,board).next;
}
