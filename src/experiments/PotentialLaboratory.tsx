import {useEffect,useMemo,useState} from "react";
import {
 generateKaleidoscope,type KaleidoFamily,type KaleidoSymmetry,
 type KaleidoLayout
} from "@/polytron/kaleidoscopeGenerator";
import {rcAxial,rcPolygon} from "@/polytron/rc01Board";
import {dnaFromPolitronNumber} from "@/polytron/politronicNumber";
import {groupOf,periodOf} from "@/polytron/mindeleevLife";
import {polytronChromaticaColorCount} from "@/polytron/polytronChromaticaUsage";
import {LATIN_SOURCES,GREEK_DESTINATIONS} from "@/polytron/gradientPalettes";
import {
 calculatePotentialRequest,potentialBudget,potentialCommittedEnergy,
 scorePotentialResponse,type PotentialPawn,type PotentialRequest
} from "@/polytron/potentialLaboratory";
import {
 potentialEntangledAction,potentialEntangledGroup,
 potentialEntangledMoveTargets,potentialDecisionCounts
} from "@/polytron/potentialEntanglement";
import "./PotentialLaboratory.css";

const format=(v:number)=>v.toFixed(1).replace(".",",");
const valueOf=(request:PotentialRequest,key:string)=>
 request.cells.find(c=>c.key===key);
function point(q:number,r:number,radius:number){
 const unit=370/(Math.sqrt(3)*radius+1.12);
 const {x,y}=rcAxial(q,r,unit);
 return {x:x+400,y:y+400,size:unit};
}
function LabBoard({
 layout,pawns,request,selectedKey,onSelect,kind,linkedKeys=[],moveTargets=[]
}:{
 layout:KaleidoLayout;pawns:readonly PotentialPawn[];
 request:PotentialRequest;selectedKey:string|null;
 onSelect?:(key:string)=>void;kind:"request"|"response";
 linkedKeys?:readonly string[];moveTargets?:readonly string[]
}){
 const radius=layout.params.radius;
 const width=370/(Math.sqrt(3)*radius+1.12)*1.5/8;
 const tileMap=new Map((kind==="request"?layout.tiles:pawns).map(p=>[p.key,p]));
 const fieldByKey=new Map(request.cells.map(c=>[c.key,c]));
 const preview=kind==="response";
 const linked=new Set(linkedKeys);
 const possibleMoves=new Set(moveTargets);
 return <div className={"potential-board potential-board-"+kind}>
  <svg viewBox="0 0 800 800" aria-label={preview?
   "Risposta polytronica e campo dei potenziali":
   "Richiesta artistica simmetrica"} role="img">
   <defs>
    <radialGradient id={"potential-shade-"+kind}>
     <stop offset="0%" stopColor="#285363"/>
     <stop offset="100%" stopColor="#0a1a28"/>
    </radialGradient>
   </defs>
   <rect width="800" height="800" fill={"url(#potential-shade-"+kind+")"}/>
   {layout.cells.filter(c=>c.ring>0).map(cell=>{
    const loc=point(cell.q,cell.r,radius);
    const field=fieldByKey.get(cell.key);
    const has=tileMap.has(cell.key);
    const intensity=Math.max(0,Math.min(1,(field?.potential??0)/4));
    return <polygon key={cell.key}
     points={rcPolygon(loc.x,loc.y,loc.size*.97)}
     fill={preview?"#5b9eaa":"#244453"}
     fillOpacity={preview?.08+.3*intensity:has?.22:.07}
     stroke={selectedKey===cell.key?"#ffe9ac":
      linked.has(cell.key)?"#e1bd7c":possibleMoves.has(cell.key)?"#8de6bd":
      has?"#8bbaaa":"#40606f"}
     strokeWidth={selectedKey===cell.key?3.5:linked.has(cell.key)?3:possibleMoves.has(cell.key)?2.7:1.6}
     strokeOpacity={selectedKey===cell.key?1:.75}/>;
   })}
   <circle cx="400" cy="400" r="13"
    fill="#e7d5a5" fillOpacity=".85"/>
   <circle cx="400" cy="400" r="23"
    fill="none" stroke="#f4dbae" strokeOpacity=".6"/>
  </svg>
  <div className="potential-poly-layer">
   {(kind==="request"?layout.tiles:pawns).map(pawn=>{
    const cell=layout.cells.find(c=>c.key===pawn.key);
    if(!cell)return null;
    const loc=point(cell.q,cell.r,radius);
    return <div className="potential-polytron" key={pawn.key}
     data-polytron-viewport="" data-view-kind="flat-z"
     data-dna={kind==="request"?
      layout.tiles.find(t=>t.key===pawn.key)?.dna:
      dnaFromPolitronNumber(pawn.number)}
     data-kaleido-row={pawn.paletteRow}
     data-kaleido-col={pawn.paletteCol}
     data-kaleido-angle="0" data-kaleido-mirror="false"
     style={{left:loc.x/8+"%",top:loc.y/8+"%",
      width:width+"%",height:width+"%",
      animationDelay:preview?Math.max(0,pawns.findIndex(p=>p.key===pawn.key))*30+"ms":"0ms"}}/>;
   })}
  </div>
  {preview&&<div className="potential-click-layer">
   {layout.cells.filter(c=>c.ring>0).map(cell=>{
    const loc=point(cell.q,cell.r,radius);
    const target=fieldByKey.get(cell.key);
    const pawn=tileMap.get(cell.key);
    return <button key={cell.key}
     type="button" className={"potential-hit"+
      (selectedKey===cell.key?" selected":"")+
      (linked.has(cell.key)?" entangled":"")+
      (possibleMoves.has(cell.key)?" potential-target":"")}
     style={{left:loc.x/8+"%",top:loc.y/8+"%",
      width:width+"%",height:width+"%"}}
     onClick={()=>onSelect?.(cell.key)}
     title={"Cella "+cell.key+" · potenziale "+format(target?.potential??0)+
      " · ideale "+(target?.occupied?
       "#"+(5*(target.preferredPeriod-1)+target.preferredGroup):"vuota")+
      " · risposta "+(pawn?"#"+pawn.number:"vuota")}
     aria-label={"Seleziona cella "+cell.key+
      (linked.has(cell.key)?" · gemello entangled":"")}/>;
   })}
  </div>}
 </div>;
}
type Phase="dance"|"edit"|"presented";
export default function PotentialLaboratory(){
 const [seed,setSeed]=useState(137);
 const [radius,setRadius]=useState<2|3>(2);
 const [symmetry,setSymmetry]=useState<KaleidoSymmetry>("C6");
 const [family,setFamily]=useState<KaleidoFamily>("metatron");
 const [complexity,setComplexity]=useState(2);
 const [percent,setPercent]=useState(70);
 const source=useMemo(()=>generateKaleidoscope({
  radius,family,symmetry,seed,generation:0
 }),[seed,radius,family,symmetry]);
 const request=useMemo(()=>calculatePotentialRequest(source,complexity),
  [source,complexity]);
 const [pawns,setPawns]=useState<PotentialPawn[]>(request.ideal);
 const [snapshots,setSnapshots]=useState<PotentialPawn[][]>([]);
 const [selectedKey,setSelectedKey]=useState<string|null>(
  request.ideal[0]?.key??null);
 const [phase,setPhase]=useState<Phase>("dance");
 const [shown,setShown]=useState(0);
 const [moveMode,setMoveMode]=useState(false);
 const [message,setMessage]=useState("");
 const budget=potentialBudget(request.idealEnergy,percent);
 const committed=potentialCommittedEnergy(pawns);
 const excess=Math.max(0,committed-budget);
 const quality=useMemo(()=>scorePotentialResponse(request,pawns),
  [request,pawns]);
 const target=new Map(request.ideal.map(p=>[p.key,p]));
 const actual=new Map(pawns.map(p=>[p.key,p]));
 const selected=selectedKey?actual.get(selectedKey):undefined;
 const wanted=selectedKey?target.get(selectedKey):undefined;
 const field=selectedKey?valueOf(request,selectedKey):undefined;
 const canEdit=phase!=="dance";
 // A player chooses ONE individual, but the selected guide orbit is
 // a collective entangled decision, including NUMBER and both palette axes.
 const linked=selectedKey?potentialEntangledGroup(source,pawns,selectedKey):[];
 const idealLinked=selectedKey?
  potentialEntangledGroup(source,request.ideal,selectedKey):[];
 const selectedGroup=linked.length?linked:idealLinked;
 const linkedKeys=selectedGroup.map(p=>p.key);
 const linkedEnergy=potentialCommittedEnergy(linked);
 const actions=potentialDecisionCounts(source,pawns);
 const availableMoveTargets=selectedKey&&linked.length?
  potentialEntangledMoveTargets(source,pawns,selectedKey):[];
 const validMoveTargets=moveMode?availableMoveTargets:[];
 const restorePlan=useMemo(()=>{
  if(!selectedKey||!request.ideal.some(p=>p.key===selectedKey))return null;
  try{return potentialEntangledAction(source,pawns,selectedKey,
   {kind:"restore",ideal:request.ideal});}
  catch{return null;}
 },[source,pawns,selectedKey,request]);
 const affordableRestore=!!restorePlan&&
  potentialCommittedEnergy(restorePlan.pawns)<=budget;
 // A new artistic request begins with an intangible over-budget projection.
 // No ENERGY is spent and the existing Resonance treasury is not modified.
 useEffect(()=>{
  setPawns(request.ideal.map(p=>({...p})));
  setSnapshots([]);
  setSelectedKey(request.ideal[0]?.key??null);
  setShown(0);setPhase("dance");setMoveMode(false);setMessage("");
 },[request]);
 useEffect(()=>{
  if(phase!=="dance")return;
  if(shown>=request.ideal.length){
   setPhase("edit");
   setMessage("Proiezione ideale completata. Riduci l’energia impegnata per confermare.");
   return;
  }
  const timer=window.setTimeout(()=>setShown(v=>v+1),240);
  return ()=>window.clearTimeout(timer);
 },[phase,shown,request.ideal.length]);
 const visible=phase==="dance"?request.ideal.slice(0,shown):pawns;
 const stage=(next:PotentialPawn[],description:string)=>{
  setSnapshots(old=>[...old.slice(-29),pawns.map(p=>({...p}))]);
  setPawns(next);setMoveMode(false);setPhase("edit");setMessage(description);
 };
 const applyEntangled=(operation:Parameters<typeof potentialEntangledAction>[3])=>{
  if(!selectedKey)return;
  try{
   const result=potentialEntangledAction(
    source,pawns,selectedKey,operation);
   stage(result.pawns,
    "Entanglement: "+result.groupSize+" Polytroni collegati · "+
    (result.freedEnergy>=0?"+":"")+
    result.freedEnergy+" E liberate (Δ capacità).");
   if(operation.kind==="move")setSelectedKey(operation.destination);
  }catch(error){
   setMessage(error instanceof Error?error.message:String(error));
  }
 };
 const modify=(number:number,row:number,col:number)=>{
  if(!selected)return;
  if(number!==selected.number)applyEntangled({kind:"number",number});
  else applyEntangled({kind:"palette",row,col});
 };
 const restore=()=>{
  if(!selectedKey||!wanted||!affordableRestore||!restorePlan)return;
  stage(restorePlan.pawns,
   "Ripristino entangled: "+restorePlan.destinations.length+
   " Polytroni ideali ripristinati.");
 };
 const replay=()=>{
  setPawns(request.ideal.map(p=>({...p})));
  setSnapshots([]);setShown(0);setPhase("dance");setMoveMode(false);
  setMessage("");
 };
 const chooseCell=(key:string)=>{
  if(moveMode&&selected&&key!==selected.key){
   if(!validMoveTargets.includes(key)){
    setMessage("Spostamento vietato: le destinazioni devono formare "+
     "un’orbita simmetrica libera e non ambigua.");
    return;
   }
   applyEntangled({kind:"move",destination:key});
   return;
  }
  setSelectedKey(key);setMoveMode(false);
 };
 const presented=phase==="presented";
 return <section className="potential-lab" aria-label="Potential Laboratory">
  <header className="potential-intro">
   <div>
    <p className="potential-eyebrow">MINDELEEV · CAMPI E COMPROMESSI</p>
    <h2>Potential Laboratory</h2>
    <p>La richiesta simmetrica genera potenziali su tutte le celle.
     La <b>Ideal Dance</b> mostra la risposta teorica, anche quando supera
     il budget energetico. <b>Entanglement:</b> ogni modifica, eliminazione
     o spostamento si propaga automaticamente all’intera orbita di Polytroni
     identici per numero e palette. Il compromesso è una scelta collettiva.</p>
   </div>
   <div className="potential-version">Esperimento autonomo · ENERGY virtuale</div>
  </header>
  <div className="potential-settings" aria-label="Parametri del laboratorio">
   <label>Raggio
    <select value={radius} onChange={e=>setRadius(Number(e.target.value) as 2|3)}>
     <option value={2}>2 · 19 celle</option>
     <option value={3}>3 · 37 celle</option>
    </select>
   </label>
   <label>Simmetria
    <select value={symmetry} onChange={e=>
     setSymmetry(e.target.value as KaleidoSymmetry)}>
     <option value="C6">C6 · 6 bracci</option>
     <option value="D6">D6 · 6 bracci + specchi</option>
     <option value="C3">C3 · 3 bracci</option>
     <option value="C2">C2 · 2 bracci</option>
    </select>
   </label>
   <label>Grammatica
    <select value={family} onChange={e=>
     setFamily(e.target.value as KaleidoFamily)}>
     <option value="metatron">Metatron</option>
     <option value="crystal">Cristalli</option>
     <option value="rosette">Rosette</option>
     <option value="roots">Radici</option>
    </select>
   </label>
   <label>Complessità {complexity} / 5
    <input type="range" min="1" max="5" value={complexity}
     onChange={e=>setComplexity(Number(e.target.value))}/>
   </label>
   <button type="button" onClick={()=>setSeed(s=>s+1)}>
    Nuova richiesta · seed {seed+1}
   </button>
  </div>
  <div className="potential-grid">
   <div className="potential-main">
    <div className="potential-two-boards">
     <article className="potential-board-card">
      <div className="potential-board-head">
       <strong>1 · Richiesta del Mutatron</strong>
       <small>{source.params.symmetry} rigorosa · {source.tiles.length} tile</small>
      </div>
      <LabBoard layout={source} pawns={[]} request={request}
       kind="request" selectedKey={null}/>
      <p>Le manifestazioni della richiesta sono sorgenti fisse dei potenziali.
       Non fanno parte della risposta del giocatore.</p>
     </article>
     <article className="potential-board-card">
      <div className="potential-board-head">
       <strong>2 · {phase==="dance"?"Ideal Dance":"Il tuo compromesso"}</strong>
       <small>{phase==="dance"?
        shown+" / "+request.ideal.length+" manifestazioni ideali":
        pawns.length+" Polytroni · "+quality.total+"% risonanza"}</small>
      </div>
      <LabBoard layout={source} pawns={visible} request={request}
       kind="response" selectedKey={selectedKey} onSelect={chooseCell}
       linkedKeys={linkedKeys} moveTargets={validMoveTargets}/>
      <p>{phase==="dance"?
       "Proiezione virtuale: i Polytroni raggiungono il posto ideale. Nessuna ENERGY è impegnata.":
       moveMode?"Spostamento entangled: seleziona una delle celle verdi. Tutti i gemelli si muovono insieme.":
       "Seleziona una cella per vedere il suo potenziale ideale e modificare la risposta."}</p>
     </article>
    </div>
    <div className="potential-economy">
     <div><small>Proiezione ideale</small><strong>{request.idealEnergy} E</strong></div>
     <div><small>ENERGY disponibile</small><strong>{budget} E</strong></div>
     <div><small>ENERGY impegnata</small><strong>{committed} E</strong></div>
     <div><small>{excess?"Deficit da eliminare":"ENERGY libera"}</small>
      <strong className={excess?"potential-danger":"potential-safe"}>
       {excess?excess:budget-committed} E</strong></div>
    </div>
    <div className="potential-budget-track" role="progressbar"
     aria-label="Energia impegnata rispetto al budget"
     aria-valuemin={0} aria-valuemax={budget||1}
     aria-valuenow={committed}>
     <span style={{width:Math.min(100,committed/(budget||1)*100)+"%"}}/>
    </div>
    <div className="potential-budget-control">
     <label htmlFor="potential-budget">Disponibilità energetica:
      <strong> {percent}% della soluzione ideale</strong></label>
     <input id="potential-budget" type="range" min="45" max="90" step="5"
      value={percent} onChange={e=>setPercent(Number(e.target.value))}/>
    </div>
    <div className="potential-entanglement-meter"
     data-potential-rule="orbital-entanglement-v1">
     <div><strong>Entanglement orbitale attivo</strong>
      <span>Ogni scelta agisce sui gemelli dello stesso numero e palette.</span></div>
     <div><small>Interventi individuali (controllo)</small>
      <strong>{actions.independent}</strong></div>
     <div><small>Gruppi di decisione entangled</small>
      <strong>{actions.entangled}</strong></div>
     <small>Il vincolo riduce il numero di decisioni indipendenti, ma non
      dimostra da solo che la strategia sia più difficile. Confronta
      ENERGY e risonanza dopo ciascun compromesso.</small>
    </div>
    <div className="potential-scores">
     <div><span>Risonanza complessiva</span><strong>{format(quality.total)}%</strong></div>
     <div><span>Risposta locale</span><strong>{format(quality.local)}%</strong></div>
     <div><span>Cooperazione</span><strong>{format(quality.interactions)}%</strong></div>
     <div><span>Simmetria della risposta</span><strong>{format(quality.symmetry)}%</strong></div>
    </div>
    <div className="potential-main-actions">
     <button type="button" onClick={replay}>↻ Rivedi Ideal Dance</button>
     <button type="button" disabled={!canEdit||snapshots.length===0}
      onClick={()=>{
       const last=snapshots[snapshots.length-1];
       if(!last)return;
       setPawns(last);setSnapshots(a=>a.slice(0,-1));
       setPhase("edit");setMoveMode(false);setMessage("Ultima decisione annullata.");
      }}>↶ Annulla</button>
     <button type="button" className="potential-present"
      disabled={!canEdit||excess>0||pawns.length===0}
      onClick={()=>{setPhase("presented");
       setMessage("Compromesso realizzabile presentato. "+
        "La risonanza è "+format(quality.total)+"%.");}}>
      {presented?"Configurazione presentata":"Conferma il compromesso"}
     </button>
    </div>
    <p className="potential-message" role="status">
     {phase==="dance"?
      "La soluzione ideale è una proiezione, non una spesa energetica.":
      <>
       {excess>0&&<strong>Deficit: {excess} E. </strong>}
       {message||(excess>0?
        "Riduci il periodo, il gruppo o l’occupazione di intere orbite.":
        "La composizione rientra nel budget; puoi ancora migliorarla.")}
      </>}
    </p>
   </div>
   <aside className="potential-inspector">
    <h3>Spettroscopio della cella</h3>
    {selectedKey&&field?<>
     <div className="potential-entangled-selection">
      <strong>Entanglement · {selectedGroup.length} Polytroni</strong>
      <p>La cella selezionata e tutte le sue copie simmetriche,
       con identico numero e palette, condividono ogni intervento.</p>
      <div className="potential-linked-coordinates">
       {linkedKeys.map(key=><span key={key}
        className={selectedKey===key?"current":""}>{key}</span>)}
      </div>
      {selected&&<p>ENERGY impegnata dal gruppo: <b>{linkedEnergy} E</b>.
       Una riduzione di gruppo o periodo libera
       <b> {linked.length} E</b> in una sola scelta.</p>}
     </div>
     <p>Cella <strong>{selectedKey}</strong> · anello {field.ring}</p>
     <div className="potential-cell-stats">
      <span>Potenziale d’occupazione</span><b>{format(field.potential)}</b>
      <span>Risposta dei campi</span><b>{field.occupied?"Manifestazione":"Cella vuota"}</b>
     </div>
     {wanted?<div className="potential-ideal">
      <small>Polytrone ideale · calcolato dai potenziali</small>
      <strong>#{wanted.number}</strong>
      <span>Gruppo {groupOf(wanted.number)} · periodo {periodOf(wanted.number)}</span>
      <span>{LATIN_SOURCES[wanted.paletteRow].name} →
       {GREEK_DESTINATIONS[wanted.paletteCol].name}</span>
      <b>{potentialCommittedEnergy([wanted])} E per Polytrone ·
       {potentialCommittedEnergy(idealLinked)} E per orbita ideale</b>
     </div>:<p>La quantizzazione prevede una cella vuota.
      Anche eliminare un Polytrone qui può aumentare la risonanza.</p>}
     <div className="potential-cell-stats">
      <span>Manifestazione scelta</span>
      <b>{selected?"#"+selected.number:"Vuota"}</b>
      {selected&&<>
       <span>ENERGY intrinseca</span>
       <b>{potentialCommittedEnergy([selected])} E</b>
       <span>Gruppo e periodo</span>
       <b>{groupOf(selected.number)} / {periodOf(selected.number)}</b>
      </>}
     </div>
     {selected&&<div className="potential-operations">
      <button disabled={!canEdit||periodOf(selected.number)<=1}
       onClick={()=>modify(selected.number-5,
        selected.paletteRow,selected.paletteCol)}>
       − Periodo <small>(libera {linked.length} E)</small>
      </button>
      <button disabled={!canEdit||groupOf(selected.number)<=1}
       onClick={()=>modify(selected.number-1,
        selected.paletteRow,selected.paletteCol)}>
       − Gruppo <small>(libera {linked.length} E)</small>
      </button>
      <button disabled={!canEdit} onClick={()=>
       applyEntangled({kind:"remove"})}>
       Rimuovi gruppo <small>libera {linkedEnergy} E</small>
      </button>
      <button disabled={!canEdit||(!moveMode&&availableMoveTargets.length===0)}
       onClick={()=>setMoveMode(m=>!m)}>
       {moveMode?"Annulla spostamento":"Sposta gruppo simmetrico"}
       {!moveMode&&<small>{availableMoveTargets.length} destinazioni</small>}
      </button>
      <label>Colore iniziale
       <select disabled={!canEdit} value={selected.paletteRow}
        onChange={e=>modify(selected.number,Number(e.target.value),
         selected.paletteCol)}>
        {LATIN_SOURCES.map((c,i)=><option key={i} value={i}>
         {c.name}</option>)}
       </select>
      </label>
      <label>Colore finale {polytronChromaticaColorCount(selected.number)===1?"· invisibile":""}
       <select disabled={!canEdit||polytronChromaticaColorCount(selected.number)===1}
        value={selected.paletteCol}
        onChange={e=>modify(selected.number,selected.paletteRow,
         Number(e.target.value))}>
        {GREEK_DESTINATIONS.map((c,i)=><option key={i} value={i}>
         {c.name}</option>)}
       </select>
      </label>
     </div>}
     {wanted&&<button type="button" className="potential-restore"
      disabled={!canEdit||!affordableRestore||(
       selected?.number===wanted.number&&
       selected?.paletteRow===wanted.paletteRow&&
       selected?.paletteCol===wanted.paletteCol)}
      onClick={restore}>
      Ripristina l’orbita ideale
      {!affordableRestore&&<small> · ENERGY insufficiente o orbita occupata</small>}
     </button>}
    </>:<p>Seleziona una cella del Mutatron di risposta.</p>}
    <section className="potential-explanation">
     <h3>Le leggi sperimentali</h3>
     <p><b>Campo:</b> ogni tile della richiesta influenza le altre celle
      attraverso un kernel esagonale di attivazione vicina e inibizione lontana.
      Numero, gruppo, periodo e palette influenzano le componenti del campo.</p>
     <p><b>Quantizzazione:</b> le orbite della simmetria vengono trattate
      unitariamente, producendo occupazione, numero polytronico e palette ideali.</p>
     <p><b>Compromesso:</b> la risonanza combina corrispondenza locale,
      cooperazione tra coppie e completezza simmetrica. Una riduzione non
      migliora necessariamente il risultato totale.</p>
     <p><b>Entanglement orbitale:</b> tutte le copie simmetriche di uno
      stesso Polytrone (numero e palette) cambiano insieme. Uno spostamento
      è possibile soltanto se esiste un’intera orbita di destinazione
      compatibile e libera. Le mosse non possono spezzare la simmetria.</p>
     <p>Le ricompense e la progressione della Tavola Periodica non sono
      ancora collegate a questo laboratorio. Nessuna ENERGY reale viene
      accreditata o spesa.</p>
    </section>
   </aside>
  </div>
 </section>;
}
