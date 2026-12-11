import {useEffect,useMemo,useRef,useState} from "react";
import {rcCellCoordinates} from "@/polytron/rc01Board";
import {pawnDNA,pawnIdentity,pawnName,type RCManifestation,type RCPawn} from "@/polytron/rc01Game";
import {gradientCss,gradientPair} from "@/polytron/gradientPalettes";
import {groupOf,periodOf} from "@/polytron/mindeleevLife";
import {makeRC02Board,initialRC02Game,moveRC02Pawn,rc02TileAt,rc02PawnAt,rc02ManifestationKey,rc02PersonalPeriods,assessRC02Move,RC02_VERSION,RC02_CENTER} from "@/polytron/rc02Game";
import RC02ThreeBoard from "@/experiments/RC02ThreeBoard";
import RC01ThreeInspector from "@/experiments/RC01ThreeInspector";
import type {RCViewMode} from "@/experiments/rc01Camera";
import "./MindeleevRC01.css";
import "./MindeleevRC02.css";

function ManifestationDetails({manifestation,label}:{manifestation:RCManifestation;label:string}){
 const palette=gradientPair(manifestation.row,manifestation.col);
 return <dl className="rc01-details rc02-manifestation-details" aria-label={label}>
  <div><dt>Polytronic Number</dt><dd>{manifestation.number}</dd></div>
  <div><dt>Group / Period</dt><dd>{groupOf(manifestation.number)} / {periodOf(manifestation.number)}</dd></div>
  <div><dt>Conway DNA</dt><dd>{pawnDNA({...manifestation,seal:1,cellKey:"",manifestations:[]})}</dd></div>
  <div className="rc01-palette-detail"><dt>Palette</dt><dd>{palette.name}
   <span className="rc01-palette-continuous" style={{background:gradientCss(palette.primary.hex,palette.secondary.hex)}}/>
  </dd></div>
 </dl>;
}

type StackPreview={
 isPreview:(index:number)=>boolean;
 enter:(index:number)=>void;leave:(index:number)=>void;
 focus:(index:number)=>void;blur:(index:number)=>void;
 cancel:()=>void;click:(index:number)=>void;
};
function PersonalTable({pawn,preview}:{pawn:RCPawn;preview?:StackPreview}){
 const stack=pawn.manifestations,periods=rc02PersonalPeriods(stack);
 const [view,setView]=useState<"stack"|"periodic">("stack");
 const chip=(i:number,compact=false)=>{
  const m=stack[i],palette=gradientPair(m.row,m.col),isCurrent=i===0;
  const label="Stack "+(i+1)+" · Form "+m.number+" · "+palette.name+(isCurrent?" · current":"");
  const content=<>
   <span className="rc02-manifestation-gradient" style={{background:gradientCss(palette.primary.hex,palette.secondary.hex)}}>
    <strong>{m.number}</strong><small>{isCurrent?"NOW":"#"+(i+1)}</small>
   </span>
   {!compact&&<span className="rc02-manifestation-palette">{palette.name} · {pawnDNA({...pawn,...m})}</span>}
  </>;
  const cls="rc02-stack-card"+(isCurrent?" is-current":"");
  return preview?<button type="button" className={cls} key={rc02ManifestationKey(m)} title={label}
   aria-label={label} aria-pressed={preview.isPreview(i)}
   onPointerEnter={e=>{if(e.pointerType!=="touch")preview.enter(i);}}
   onPointerLeave={()=>preview.leave(i)} onPointerCancel={preview.cancel}
   onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))preview.focus(i);}}
   onBlur={()=>preview.blur(i)} onClick={()=>preview.click(i)}>{content}</button>:
   <div className={cls} key={rc02ManifestationKey(m)} title={label} aria-label={label}>{content}</div>;
 };
 return <div className="rc02-personal-table">
  <div className="rc02-table-tabs" role="group" aria-label="Personal table view">
   <button type="button" aria-pressed={view==="stack"} onClick={()=>{preview?.cancel();setView("stack");}}>Stack · LIFO</button>
   <button type="button" aria-pressed={view==="periodic"} onClick={()=>{preview?.cancel();setView("periodic");}}>Periodic table</button>
  </div>
  {view==="stack"?<>
   <p>Top first · NOW is the current form. On an empty destination it is deposited, revealing #2. Recovery or fusion places its result on top.</p>
   <div className="rc02-stack-list">{stack.map((_,i)=>chip(i))}</div>
  </>:<>
   <p>Five groups per period. Empty slots are missing numbers; multiple palettes share a slot. NOW and # indicate their stack positions. Completion counts distinct numbers currently held (no reward yet).</p>
   <div className="rc02-period-matrix" aria-label="Personal periodic table">
    <div className="rc02-period-row rc02-period-head"><span>Period</span>{["T","C","O","D","I"].map(g=><span key={g}>{g}</span>)}</div>
    {periods.map((r,j)=><div key={r.period}>
     {r.period>(periods[j-1]?.period??0)+1&&<p className="rc02-period-gap">Periods {(periods[j-1]?.period??0)+1}–{r.period-1}: all missing</p>}
     <div className="rc02-period-row">
      <div className="rc02-period-label"><strong>P{r.period}</strong><small>{r.filled}/5</small>{r.filled===5&&<small>Complete</small>}</div>
      {r.groups.map((indices,g)=><div className="rc02-period-slot" key={g}>
       {indices.length?indices.map(i=>chip(i,true)):<span className="rc02-missing" aria-label={"Missing form "+((r.period-1)*5+g+1)}>{(r.period-1)*5+g+1}<small>Missing</small></span>}
      </div>)}
     </div>
    </div>)}
    <p className="rc02-period-gap">Later periods: all missing</p>
   </div>
  </>}
 </div>;
}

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
 const [homeOpen,setHomeOpen]=useState(false);
 const [inspectIndex,setInspectIndex]=useState<number|null>(null);
 const [hoverIndex,setHoverIndex]=useState<number|null>(null);
 const [focusIndex,setFocusIndex]=useState<number|null>(null);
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
  setSelected(to);setInspectIndex(null);setHoverIndex(null);setFocusIndex(null);setInspectTile(false);
 };
 const select=(key:string)=>{setSelected(key);setInspectIndex(null);setHoverIndex(null);setFocusIndex(null);setInspectTile(false);
  const p=rc02PawnAt(game,key);if(p)setActiveSeal(p.seal);};
 const cell=board.cells.find(c=>c.key===selected)!;
 const selectedPawn=rc02PawnAt(game,selected);
 const activePawn=selectedPawn??game.pawns.find(p=>p.seal===activeSeal)??game.pawns[0];
 const pawnSelected=!!selectedPawn;
 const tile=rc02TileAt(game,selected);
 // Temporary preview takes priority over an explicitly chosen preview.
 // Cell occupancy and the actual current manifestation NEVER depend on it.
 const transientIndex=hoverIndex??focusIndex;
 const transient=selectedPawn&&transientIndex!==null?selectedPawn.manifestations[transientIndex]:undefined;
 const pinned=selectedPawn&&inspectIndex!==null?selectedPawn.manifestations[inspectIndex]:undefined;
 const lens=transient??(!inspectTile?pinned:undefined);
 const previewingTile=!transient&&!!tile&&(inspectTile||!selectedPawn);
 const inspected:RCManifestation|undefined=lens??(previewingTile?tile:selectedPawn);
 const model:RCPawn|undefined=inspected?{...activePawn,...inspected,cellKey:selected}:undefined;
 const previewKind=lens?"Manifestation preview":previewingTile?"Tile geometry":"Current Polytron";
 const showCurrent=()=>{setInspectTile(false);setInspectIndex(null);setHoverIndex(null);setFocusIndex(null);};
 const closeInspector=()=>{showCurrent();setSheet(false);};
 const move=assessRC02Move(game,activePawn.cellKey,selected,board);
 const currentIndex=0;

 const setView=(next:RCViewMode)=>{
  setMode(next);setCommand(old=>({id:old.id+1,mode:next,key:selected}));
 };
 const reset=()=>{
  if(busyRef.current)return;
  setGame(initialRC02Game(fusionPlaytest));setSelected(RC02_CENTER);setActiveSeal(1);setSheet(false);setHomeOpen(false);
  setInspectIndex(null);setHoverIndex(null);setFocusIndex(null);setInspectTile(false);setMode("map");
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
     <div className="rc02-cell-summary">
      <small>CELL {rcCellCoordinates(cell)}</small>
      {selectedPawn&&<strong>Polytron: #{selectedPawn.seal} - {pawnName(selectedPawn)}, N: {selectedPawn.number}</strong>}
      {tile&&<strong>Tile: N: {tile.number}</strong>}
      {!selectedPawn&&!tile&&<strong>Empty cell</strong>}
     </div>
     <button type="button" disabled={busy} onClick={()=>{setInspectIndex(null);setHoverIndex(null);setFocusIndex(null);setInspectTile(false);setSheet(true);}}>
      Info
     </button>
    </div>
    <div className="rc02-table-strip" aria-label="Personal Mindeleev table">
     <button type="button" className="rc02-identity" disabled={busy} onClick={()=>{
      select(activePawn.cellKey);setSheet(true);
     }}><small>STACK · NOW → NEXT</small><strong>{pawnIdentity(activePawn)}</strong></button>
     <div className="rc02-manifestation-strip" key={activePawn.seal+":"+game.moves} aria-label="LIFO stack, current first">
      {activePawn.manifestations.map((m,i)=>{
       const palette=gradientPair(m.row,m.col);
       return <span key={rc02ManifestationKey(m)} className={i===currentIndex?"current":""}
        style={{background:gradientCss(palette.primary.hex,palette.secondary.hex)}}
        title={palette.name} aria-label={"Form "+m.number+" · "+palette.name+(i===currentIndex?" · current":"")}>
        <b>{m.number}</b><small>{i===0?"NOW":"#"+(i+1)}</small></span>;
      })}
     </div>
     <div className="rc02-tile-count"><small>PAWNS / TILES</small><strong>{game.pawns.length} / {game.tiles.length}</strong>
      <button type="button" className="rc02-home-button" disabled={busy} onClick={()=>setHomeOpen(true)}
       aria-label={"Home · "+game.home.length+" captured Polytrons"}>HOME {game.home.length}</button>
     </div>
    </div>
    <p className="rc02-instruction">Drag one cell · fusion: same current number.</p>
   </div>
  </section>
  {homeOpen&&<div className="rc01-modal-layer">
   <button className="rc01-scrim" type="button" aria-label="Close Home" onClick={()=>setHomeOpen(false)}/>
   <section role="dialog" aria-modal="true" aria-label="Home roster" className="rc01-sheet rc02-home-sheet">
    <div className="rc01-sheet-handle"/>
    <button type="button" className="rc01-close" aria-label="Close Home" onClick={()=>setHomeOpen(false)}>×</button>
    <div className="rc01-sheet-kicker">CAPTURED POLYTRONS</div>
    <h2>Home · {game.home.length}</h2>
    <p className="rc02-rule-note">Captured identities remain here with their own Mindeleev Tables. Returning to the Mutatron is not available yet.</p>
    {!game.home.length&&<p>No captured Polytrons.</p>}
    {game.home.map(p=><section className="rc02-occupant-card" key={p.seal}>
     <h3>{pawnIdentity(p)}</h3>
     <ManifestationDetails manifestation={p} label="Current Home manifestation"/>
     <PersonalTable pawn={p}/>
    </section>)}
   </section>
  </div>}
  {sheet&&<div className="rc01-modal-layer">
   <button className="rc01-scrim" type="button" aria-label="Close inspector" onClick={closeInspector}/>
   <section role="dialog" aria-modal="true" aria-label="Cell inspector" className="rc01-sheet">
    <div className="rc01-sheet-handle"/>
    <button type="button" className="rc01-close" aria-label="Close inspector" onClick={closeInspector}>×</button>
    {model&&<div className="rc02-preview-dock" aria-label="Temporary geometry preview">
     <RC01ThreeInspector pawn={model}/>
     <div className="rc02-preview-caption">
      <div><small>{previewKind}</small><strong>{model.number} · {gradientPair(model.row,model.col).name}</strong></div>
      {(lens||previewingTile)&&selectedPawn&&<button type="button" className="rc02-inspect-toggle" onClick={showCurrent}>Current</button>}
     </div>
    </div>}
    <div className="rc01-sheet-kicker">MUTATRON · CELL {rcCellCoordinates(cell)}</div>
    <h2>{selectedPawn?pawnIdentity(selectedPawn):tile?"Manifestation tile":cell.nucleus?"Nucleus":"Empty cell"}</h2>
    <dl className="rc01-details">
     <div><dt>Cell (ring, idxInRing)</dt><dd>{rcCellCoordinates(cell)}</dd></div>
     <div><dt>Occupancy</dt><dd>{pawnSelected?(tile?"Polytron + deposited tile":"Living Polytron"):tile?"Deposited tile":"Empty"}</dd></div>
     {!pawnSelected&&<div><dt>Move from current cell</dt><dd>{move.reason}</dd></div>}
    </dl>
    <section className="rc02-occupant-card" aria-label="Polytron in cell">
     <h3>Polytron in cell</h3>
     {selectedPawn?<><div className="rc02-occupant-identity">{pawnIdentity(selectedPawn)}</div>
      <ManifestationDetails manifestation={selectedPawn} label="Actual current Polytron manifestation"/>
      <button type="button" className="rc02-inspect-toggle" onClick={showCurrent}>Inspect current Polytron</button>
     </>:<p>No Polytron in this cell.</p>}
    </section>
    <section className="rc02-occupant-card" aria-label="Tile in cell">
     <h3>Tile in cell</h3>
     {tile?<><ManifestationDetails manifestation={tile} label="Deposited tile manifestation"/>
      {selectedPawn&&<button type="button" className="rc02-inspect-toggle" onClick={()=>{
       showCurrent();setInspectTile(true);
      }}>Inspect tile</button>}
     </>:<p>No tile in this cell.</p>}
    </section>
    {pawnSelected&&<section className="rc02-table-inspector">
     <h3>Personal Mindeleev Table · {activePawn.manifestations.length}</h3>
     <p>Each number and palette pair is unique. Hover, focus or tap to preview; tap again or Current to return. Preview never changes the game.</p>
     <PersonalTable key={activePawn.seal} pawn={activePawn} preview={{
      isPreview:i=>!previewingTile&&(transientIndex!==null?transientIndex===i:inspectIndex===i||(inspectIndex===null&&i===0)),
      enter:setHoverIndex,leave:i=>setHoverIndex(old=>old===i?null:old),
      cancel:()=>{setHoverIndex(null);setFocusIndex(null);},
      focus:setFocusIndex,blur:i=>setFocusIndex(old=>old===i?null:old),
      click:i=>{setInspectTile(false);setInspectIndex(old=>old===i||i===0?null:i);}
     }}/>
    </section>}
    {cell.nucleus&&<p className="rc02-rule-note">The nucleus cycles through the 12 diagonal palettes, matching primary and secondary color families, until all 72 identities have entered. Fusion cannot involve the nucleus.</p>}
    {tile&&<p className="rc02-rule-note">{pawnSelected?"This tile stays here when the Polytron leaves. ":""}Any Polytron can recover form {tile.number} from this neutral tile when the cell is free of living Polytrons.</p>}
    {pawnSelected&&<p className="rc02-rule-note">Fusion: same current Polytronic Number, regardless of palette. Attacker +1 period, its own primary and the defender's secondary; defender returns to Home unchanged.</p>}
    {pawnSelected&&activePawn.manifestations.length===1&&<p className="rc02-rule-note">Last manifestation: no sowing onto empty cells. Recovery and compatible fusion remain possible.</p>}
   </section>
  </div>}
 </main>;
}
