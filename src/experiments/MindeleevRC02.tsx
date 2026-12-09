import {useEffect,useMemo,useRef,useState} from "react";
import {rcCellCoordinates} from "@/polytron/rc01Board";
import {pawnDNA,pawnIdentity,pawnPalette,type RCManifestation,type RCPawn} from "@/polytron/rc01Game";
import {gradientCss} from "@/polytron/gradientPalettes";
import {groupOf,periodOf} from "@/polytron/mindeleevLife";
import {makeRC02Board,initialRC02Game,moveRC02Pawn,rc02TileAt,assessRC02Move,RC02_VERSION,RC02_CENTER} from "@/polytron/rc02Game";
import RC02ThreeBoard from "@/experiments/RC02ThreeBoard";
import RC01ThreeInspector from "@/experiments/RC01ThreeInspector";
import type {RCViewMode} from "@/experiments/rc01Camera";
import "./MindeleevRC01.css";
import "./MindeleevRC02.css";

export default function MindeleevRC02(){
 const stage=useRef<HTMLElement>(null),busyRef=useRef(false);
 const measureRef=useRef<()=>void>(()=>{});
 const [viewport,setViewport]=useState({width:390,height:700});
 const board=useMemo(()=>makeRC02Board(viewport.width,viewport.height),[viewport]);
 const [game,setGame]=useState(initialRC02Game);
 const [selected,setSelected]=useState(RC02_CENTER);
 const [sheet,setSheet]=useState(false);
 const [inspectNumber,setInspectNumber]=useState<number|null>(null);
 const [inspectTile,setInspectTile]=useState(false);
 const [busy,setBusy]=useState(false);
 const [mode,setMode]=useState<RCViewMode>("map");
 const [command,setCommand]=useState({id:0,mode:"map" as RCViewMode,key:RC02_CENTER});
 useEffect(()=>{
  const node=stage.current;if(!node)return;
  const measure=()=>{
   if(busyRef.current)return;
   const rect=node.getBoundingClientRect();
   const width=Math.round(rect.width),height=Math.round(rect.height);
   if(width>=240&&height>=260)setViewport(old=>old.width===width&&old.height===height?
    old:{width,height});
  };
  measureRef.current=measure;measure();
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
  observer?.observe(node);window.addEventListener("resize",measure);
  return ()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
 },[]);
 const onBusy=(next:boolean)=>{
  busyRef.current=next;setBusy(next);
  if(!next)requestAnimationFrame(()=>measureRef.current());
 };
 const commit=(from:string,to:string)=>{
  setGame(old=>moveRC02Pawn(old,from,to,board)??old);
  setSelected(to);setInspectNumber(null);setInspectTile(false);
 };
 const select=(key:string)=>{setSelected(key);setInspectNumber(null);setInspectTile(false);};
 const cell=board.cells.find(c=>c.key===selected)!;
 const pawnSelected=game.pawn.cellKey===selected;
 const tile=rc02TileAt(game,selected);
 const cellManifestation=pawnSelected&&!inspectTile?(game.pawn.number?game.pawn:undefined):tile;
 const lens=pawnSelected&&inspectNumber!==null?
  game.pawn.manifestations.find(m=>m.number===inspectNumber):undefined;
 const inspected:RCManifestation|undefined=inspectTile?tile:lens??cellManifestation;
 const model:RCPawn|undefined=inspected?{...game.pawn,...inspected,cellKey:selected}:undefined;
 const move=assessRC02Move(game,game.pawn.cellKey,selected,board);
 const cellLabel=pawnSelected?(game.pawn.number?"Polytron · form "+game.pawn.number:"Polytron · exhausted")+(tile?" · tile "+tile.number:""):
  tile?"Tile · form "+tile.number:cell.nucleus?"Nucleus · empty":"Empty cell";
 const setView=(next:RCViewMode)=>{
  setMode(next);setCommand(old=>({id:old.id+1,mode:next,key:selected}));
 };
 const reset=()=>{
  if(busyRef.current)return;
  setGame(initialRC02Game());setSelected(RC02_CENTER);setSheet(false);
  setInspectNumber(null);setInspectTile(false);setMode("map");
  setCommand(old=>({id:old.id+1,mode:"map",key:RC02_CENTER}));
 };
 return <main className="rc01-page rc02-page">
  <header className="rc01-header">
   <div className="rc01-brand">
    <span className="rc01-brand-mark" aria-hidden="true">✳</span>
    <div><strong>MINDELEEV</strong><small>RELEASE CANDIDATE 02 · v{String(RC02_VERSION).padStart(3,"0")}</small></div>
   </div>
   <div className="rc01-header-actions">
    <a className="rc01-periodic-shortcut" href="?experiment=polytron-periodic"
     target="_blank" rel="noopener noreferrer">TABLE ↗</a>
    <div className="rc01-score" aria-label={game.moves+" moves"}><span>MOVES</span><strong>{game.moves}</strong></div>
    <button className="rc01-reset" type="button" disabled={busy} onClick={reset} aria-label="Reset game">↻</button>
   </div>
  </header>
  <section className="rc01-board-stage" ref={stage} aria-label="Mutatron radius 2">
   <RC02ThreeBoard board={board} game={game} selected={selected}
    command={command} onSelect={select} onCommit={commit} onBusy={onBusy} onMode={setMode}/>
   <div className="rc02-notice" role="status">{busy?"Polytron in motion…":game.lastAction}</div>
   <div className="rc01-camera-controls" role="group" aria-label="Camera navigation">
    {(["map","area","subjective"] as const).map(v=><button type="button" key={v}
     className={"rc01-camera-option"+(mode===v?" is-active":"")}
     aria-pressed={mode===v} disabled={busy} onClick={()=>setView(v)}>
     {v==="map"?"MAP":v==="area"?"AREA":"3D"}</button>)}
   </div>
   <div className="rc02-bottom">
    <div className="rc02-selected">
     <div><small>CELL {rcCellCoordinates(cell)}</small><strong>{cellLabel}</strong></div>
     <button type="button" disabled={busy} onClick={()=>{setInspectNumber(null);setInspectTile(false);setSheet(true);}}>
      Info
     </button>
    </div>
    <div className="rc02-table-strip" aria-label="Personal Mindeleev table">
     <button type="button" className="rc02-identity" disabled={busy} onClick={()=>{
      select(game.pawn.cellKey);setSheet(true);
     }}><small>MINDELEEV TABLE</small><strong>{pawnIdentity(game.pawn)}</strong></button>
     <div className="rc02-manifestation-strip">
      {!game.pawn.manifestations.length&&<small>EMPTY · IMMOBILE</small>}
      {game.pawn.manifestations.map(m=><span key={m.number}
       className={m.number===game.pawn.number?"current":""}
       aria-label={"Form "+m.number+(m.number===game.pawn.number?" · current":"")}>{m.number}</span>)}
     </div>
     <div className="rc02-tile-count"><small>TILES</small><strong>{game.tiles.length}</strong></div>
    </div>
    <p className="rc02-instruction">Drag one cell · tap any cell, then Info.</p>
   </div>
  </section>
  {sheet&&<div className="rc01-modal-layer">
   <button className="rc01-scrim" type="button" aria-label="Close inspector" onClick={()=>setSheet(false)}/>
   <section role="dialog" aria-modal="true" aria-label="Cell inspector" className="rc01-sheet">
    <div className="rc01-sheet-handle"/>
    <button type="button" className="rc01-close" aria-label="Close inspector" onClick={()=>setSheet(false)}>×</button>
    {model&&<RC01ThreeInspector pawn={model}/>}
    <div className="rc01-sheet-kicker">MUTATRON · CELL {rcCellCoordinates(cell)}</div>
    <h2>{pawnSelected?pawnIdentity(game.pawn):tile?"Manifestation tile":cell.nucleus?"Nucleus":"Empty cell"}</h2>
    <dl className="rc01-details">
     <div><dt>Cell (ring, idxInRing)</dt><dd>{rcCellCoordinates(cell)}</dd></div>
     <div><dt>Occupancy</dt><dd>{pawnSelected?(tile?"Polytron + deposited tile":"Living Polytron"):tile?"Deposited tile":"Empty"}</dd></div>
     {model&&<>
      <div><dt>Polytronic Number</dt><dd>{model.number}{pawnSelected&&lens&&lens.number!==game.pawn.number?" · available":""}</dd></div>
      <div><dt>Conway DNA</dt><dd>{pawnDNA(model)}</dd></div>
      <div><dt>Group / Period</dt><dd>{groupOf(model.number)} / {periodOf(model.number)}</dd></div>
      <div className="rc01-palette-detail"><dt>Palette</dt><dd>{pawnPalette(model).name}
       <span className="rc01-palette-continuous" style={{background:gradientCss(
        pawnPalette(model).primary.hex,pawnPalette(model).secondary.hex)}}/></dd></div>
     </>}
     {pawnSelected&&<div><dt>Current manifestation</dt><dd>{game.pawn.number||"None · immobile"}</dd></div>}
     {pawnSelected&&tile&&<>
      <div><dt>Tile beneath Polytron</dt><dd>{tile.number} · {pawnPalette({...game.pawn,...tile}).name}</dd></div>
      <div><dt>Tile group / period</dt><dd>{groupOf(tile.number)} / {periodOf(tile.number)}</dd></div>
      <div><dt>Inspect geometry</dt><dd><button type="button" className="rc02-inspect-toggle" onClick={()=>{setInspectTile(v=>!v);setInspectNumber(null);}}>
       {inspectTile?"Inspect Polytron":"Inspect tile"}</button></dd></div>
     </>}
     {!pawnSelected&&<div><dt>Move from current cell</dt><dd>{move.allowed?move.reason:move.reason}</dd></div>}
    </dl>
    {pawnSelected&&<section className="rc02-table-inspector">
     <h3>Personal Mindeleev Table · {game.pawn.manifestations.length} / 5</h3>
     <p>These are the manifestations currently held by this Polytron, not a chronological history.
      Select a form to inspect its geometry; the current form changes only through a move.</p>
     <div className="rc02-table-entries">
      {game.pawn.manifestations.map(m=>{
       const isCurrent=m.number===game.pawn.number;
       const preview=!inspectTile&&(inspectNumber===m.number||(inspectNumber===null&&isCurrent));
       return <button type="button" key={m.number} aria-pressed={preview}
        onClick={()=>{setInspectTile(false);setInspectNumber(isCurrent?null:m.number);}}>
        <strong>{m.number}</strong><span>{pawnDNA({...game.pawn,...m})}</span>
        <small>{isCurrent?"Current":"Available"}</small>
       </button>;
      })}
     </div>
    </section>}
    {cell.nucleus&&<p className="rc02-rule-note">The first move deposits a tile in the destination. The nucleus cannot be re-entered.</p>}
    {tile&&<p className="rc02-rule-note">{pawnSelected?"This tile stays here when the Polytron leaves. ":""}Entering this cell from another cell recovers form {tile.number} and makes it current, without depositing another tile.</p>}
    {pawnSelected&&!game.pawn.manifestations.length&&<p className="rc02-rule-note">All five manifestations are on the board. The Polytron cannot move.</p>}
   </section>
  </div>}
 </main>;
}
