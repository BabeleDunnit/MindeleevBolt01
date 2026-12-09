import {useEffect,useMemo,useRef,useState} from "react";
import {rcCellCoordinates} from "@/polytron/rc01Board";
import {pawnDNA,pawnIdentity,pawnPalette,type RCManifestation,type RCPawn} from "@/polytron/rc01Game";
import {gradientCss,gradientPair} from "@/polytron/gradientPalettes";
import {groupOf,periodOf} from "@/polytron/mindeleevLife";
import {makeRC02Board,initialRC02Game,moveRC02Pawn,rc02TileAt,rc02PawnAt,rc02ManifestationKey,assessRC02Move,RC02_VERSION,RC02_CENTER} from "@/polytron/rc02Game";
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
 const [fusionPlaytest]=useState(()=>new URLSearchParams(window.location.search).get("setup")==="fusion");
 const [game,setGame]=useState(()=>initialRC02Game(fusionPlaytest));
 const [selected,setSelected]=useState(RC02_CENTER);
 const [activeSeal,setActiveSeal]=useState(1);
 const [sheet,setSheet]=useState(false);
 const [inspectIndex,setInspectIndex]=useState<number|null>(null);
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
  const moving=rc02PawnAt(game,from);
  if(moving)setActiveSeal(moving.seal);
  setGame(old=>moveRC02Pawn(old,from,to,board)??old);
  setSelected(to);setInspectIndex(null);setInspectTile(false);
 };
 const select=(key:string)=>{setSelected(key);setInspectIndex(null);setInspectTile(false);
  const p=rc02PawnAt(game,key);if(p)setActiveSeal(p.seal);};
 const cell=board.cells.find(c=>c.key===selected)!;
 const selectedPawn=rc02PawnAt(game,selected);
 const activePawn=selectedPawn??game.pawns.find(p=>p.seal===activeSeal)??game.pawns[0];
 const pawnSelected=!!selectedPawn;
 const tile=rc02TileAt(game,selected);
 const cellManifestation=selectedPawn&&!inspectTile?selectedPawn:tile;
 const lens=selectedPawn&&inspectIndex!==null?selectedPawn.manifestations[inspectIndex]:undefined;
 const inspected:RCManifestation|undefined=inspectTile?tile:lens??cellManifestation;
 const model:RCPawn|undefined=inspected?{...activePawn,...inspected,cellKey:selected}:undefined;
 const move=assessRC02Move(game,activePawn.cellKey,selected,board);
 const currentIndex=activePawn.manifestations.findIndex(m=>m.number===activePawn.number&&m.row===activePawn.row&&m.col===activePawn.col);
 const cellLabel=selectedPawn?"Polytron #"+selectedPawn.seal+" · form "+selectedPawn.number+(tile?" · tile "+tile.number:""):
  tile?"Tile · form "+tile.number:cell.nucleus?"Nucleus":"Empty cell";
 const setView=(next:RCViewMode)=>{
  setMode(next);setCommand(old=>({id:old.id+1,mode:next,key:selected}));
 };
 const reset=()=>{
  if(busyRef.current)return;
  setGame(initialRC02Game(fusionPlaytest));setSelected(RC02_CENTER);setActiveSeal(1);setSheet(false);
  setInspectIndex(null);setInspectTile(false);setMode("map");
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
     <button type="button" disabled={busy} onClick={()=>{setInspectIndex(null);setInspectTile(false);setSheet(true);}}>
      Info
     </button>
    </div>
    <div className="rc02-table-strip" aria-label="Personal Mindeleev table">
     <button type="button" className="rc02-identity" disabled={busy} onClick={()=>{
      select(activePawn.cellKey);setSheet(true);
     }}><small>MINDELEEV TABLE</small><strong>{pawnIdentity(activePawn)}</strong></button>
     <div className="rc02-manifestation-strip">
      {activePawn.manifestations.map((m,i)=>{
       const palette=gradientPair(m.row,m.col);
       return <span key={rc02ManifestationKey(m)} className={i===currentIndex?"current":""}
        style={{background:gradientCss(palette.primary.hex,palette.secondary.hex)}}
        title={palette.name} aria-label={"Form "+m.number+" · "+palette.name+(i===currentIndex?" · current":"")}>
        <b>{m.number}</b></span>;
      })}
     </div>
     <div className="rc02-tile-count"><small>PAWNS / TILES</small><strong>{game.pawns.length} / {game.tiles.length}</strong></div>
    </div>
    <p className="rc02-instruction">Drag one cell · fusion: same group, adjacent periods.</p>
   </div>
  </section>
  {sheet&&<div className="rc01-modal-layer">
   <button className="rc01-scrim" type="button" aria-label="Close inspector" onClick={()=>setSheet(false)}/>
   <section role="dialog" aria-modal="true" aria-label="Cell inspector" className="rc01-sheet">
    <div className="rc01-sheet-handle"/>
    <button type="button" className="rc01-close" aria-label="Close inspector" onClick={()=>setSheet(false)}>×</button>
    {model&&<RC01ThreeInspector pawn={model}/>}
    <div className="rc01-sheet-kicker">MUTATRON · CELL {rcCellCoordinates(cell)}</div>
    <h2>{pawnSelected?pawnIdentity(activePawn):tile?"Manifestation tile":cell.nucleus?"Nucleus":"Empty cell"}</h2>
    <dl className="rc01-details">
     <div><dt>Cell (ring, idxInRing)</dt><dd>{rcCellCoordinates(cell)}</dd></div>
     <div><dt>Occupancy</dt><dd>{pawnSelected?(tile?"Polytron + deposited tile":"Living Polytron"):tile?"Deposited tile":"Empty"}</dd></div>
     {model&&<>
      <div><dt>Polytronic Number</dt><dd>{model.number}{pawnSelected&&lens&&rc02ManifestationKey(lens)!==rc02ManifestationKey(activePawn)?" · available":""}</dd></div>
      <div><dt>Conway DNA</dt><dd>{pawnDNA(model)}</dd></div>
      <div><dt>Group / Period</dt><dd>{groupOf(model.number)} / {periodOf(model.number)}</dd></div>
      <div className="rc01-palette-detail"><dt>Palette</dt><dd>{pawnPalette(model).name}
       <span className="rc01-palette-continuous" style={{background:gradientCss(
        pawnPalette(model).primary.hex,pawnPalette(model).secondary.hex)}}/></dd></div>
     </>}
     {pawnSelected&&<div><dt>Current manifestation</dt><dd>{activePawn.number} · {gradientPair(activePawn.row,activePawn.col).name}</dd></div>}
     {pawnSelected&&tile&&<>
      <div><dt>Tile beneath Polytron</dt><dd>{tile.number} · {pawnPalette({...activePawn,...tile}).name}</dd></div>
      <div><dt>Tile group / period</dt><dd>{groupOf(tile.number)} / {periodOf(tile.number)}</dd></div>
      <div><dt>Inspect geometry</dt><dd><button type="button" className="rc02-inspect-toggle" onClick={()=>{setInspectTile(v=>!v);setInspectIndex(null);}}>
       {inspectTile?"Inspect Polytron":"Inspect tile"}</button></dd></div>
     </>}
     {!pawnSelected&&<div><dt>Move from current cell</dt><dd>{move.allowed?move.reason:move.reason}</dd></div>}
    </dl>
    {pawnSelected&&<section className="rc02-table-inspector">
     <h3>Personal Mindeleev Table · {activePawn.manifestations.length}</h3>
     <p>Each entry is a unique combination of Polytronic Number and palette. Different palettes of the same number remain separate.
      Select a form to inspect its geometry; the current form changes only through a move.</p>
     <div className="rc02-table-entries">
      {activePawn.manifestations.map((m,i)=>{
       const isCurrent=i===currentIndex;
       const preview=!inspectTile&&(inspectIndex===i||(inspectIndex===null&&isCurrent));
       const palette=gradientPair(m.row,m.col);
       return <button type="button" key={rc02ManifestationKey(m)} aria-pressed={preview}
        aria-label={"Form "+m.number+" · "+palette.name+(isCurrent?" · current":"")}
        onClick={()=>{setInspectTile(false);setInspectIndex(isCurrent?null:i);}}>
        <span className="rc02-manifestation-gradient" style={{background:gradientCss(palette.primary.hex,palette.secondary.hex)}}>
         <strong>{m.number}</strong><small>{isCurrent?"Current":pawnDNA({...activePawn,...m})}</small>
        </span>
        <span className="rc02-manifestation-palette">{palette.name}</span>
       </button>;
      })}
     </div>
    </section>}
    {cell.nucleus&&<p className="rc02-rule-note">The next Polytron is ready here. A new identity appears after it leaves. Fusion cannot involve the nucleus.</p>}
    {tile&&<p className="rc02-rule-note">{pawnSelected?"This tile stays here when the Polytron leaves. ":""}Any Polytron can recover form {tile.number} from this neutral tile when the cell is free of living Polytrons.</p>}
    {pawnSelected&&<p className="rc02-rule-note">Fusion: same group, adjacent periods. Attacker +1 period; defender −1 period and next palette. A period-1 defender cannot regress.</p>}
    {pawnSelected&&activePawn.manifestations.length===1&&<p className="rc02-rule-note">Last manifestation: no sowing onto empty cells. Recovery and compatible fusion remain possible.</p>}
   </section>
  </div>}
 </main>;
}
